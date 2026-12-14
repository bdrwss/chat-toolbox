/**
 * Host side of the 专家 tab.
 *
 * Two lists live behind it. The Host's own agent presets are read-only: the
 * page lists them, shows the YAML a preset composes, and starts a session with
 * one. "My experts" are the plugin's own: each is a persona prompt on top of a
 * base preset, stored in `experts.json` and registered as a real preset through
 * `ctx.agentPresets.register()`, so DSH's own preset picker sees it too.
 *
 * Nothing here writes the profile document. An expert whose base preset cannot
 * be read, or whose composition fails to mount, stays stored and reports why.
 */
import { symbols } from '@deepseek-ai/cordis'
import { readJson, writeJson } from '../shared/json-store.js'
import { EXPERT_LIMITS, message, storeError as expertError, text, validateFields } from './fields.js'
import { readPresets } from './status.js'

export { EXPERT_LIMITS }

/** Preset id prefix that keeps a plugin expert apart from every Host preset. */
export const EXPERT_ID_PREFIX = 'chat-toolbox-expert-'
const PRESET_ROW = '@deepseek-ai/dsh-agent-preset'
const PERSONA_ROW = '@deepseek-ai/dsh-persona'
// Cordis can wrap a service on each lookup. Compare its identity only, and
// keep calling the wrapper so registrations belong to the plugin's context.
const registryOf = service => service?.[symbols.original] ?? service
// Preserve the order of fields on disk. The base id comes from the Host.
const { id, name, description, prompt } = EXPERT_LIMITS
const FIELDS = Object.entries({ id, name, description, base: Infinity, prompt })

export function validateExpert(input) {
  const result = validateFields(input, FIELDS, 'id', 'description')
  return result.ok ? { ok: true, expert: result.values } : result
}

/** Preserve file order and the first valid entry per id. */
function indexStored(list) {
  const items = new Map()
  for (const item of list) {
    const { expert } = validateExpert(item)
    if (expert && !items.has(expert.id)) items.set(expert.id, expert)
  }
  return items
}

export function normalizeStored(raw) {
  return Array.isArray(raw?.experts) ? [...indexStored(raw.experts).values()] : []
}

function sameExpert(a, b) {
  return a === b || (a?.name === b.name && a.base === b.base && a.prompt === b.prompt && a.description === b.description)
}

/**
 * Deep-copy a preset composition. A `!!js` node is a plain `{ __jsExpr }`
 * object, so platform conditions survive the copy; anything that is not plain
 * data is refused instead of being silently flattened.
 * @param {unknown} value Parsed composition node.
 * @returns {unknown}
 */
export function cloneComposition(value) {
  if (value === null || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return value
  if (Array.isArray(value)) return value.map(cloneComposition)
  if (typeof value === 'object') {
    const prototype = Object.getPrototypeOf(value)
    if (prototype === Object.prototype || prototype === null) {
      const copy = {}
      for (const key of Object.keys(value)) {
        const item = value[key]
        if (item === undefined) continue
        if (key === '__proto__') Object.defineProperty(copy, key, { value: cloneComposition(item), writable: true, enumerable: true, configurable: true })
        else copy[key] = cloneComposition(item)
      }
      return copy
    }
  }
  throw new Error('the base composition holds a value this plugin cannot copy')
}

/**
 * Put the expert prompt into a cloned composition's persona row. The expert
 * prompt replaces the base persona prefix: that prefix is the role statement an
 * expert is meant to change.
 * @param {unknown[]} plugins Cloned composition rows.
 * @param {string} prompt Expert persona prompt.
 * @returns {'replaced' | 'inserted'}
 */
export function applyPersona(plugins, prompt) {
  if (!Array.isArray(plugins)) throw new Error('the base composition is not a plugin row list')
  const persona = plugins.find(row => row?.name === PERSONA_ROW)
  if (persona === undefined) {
    plugins.unshift({ id: 'persona', name: PERSONA_ROW, config: { prefix: prompt } })
    return 'inserted'
  }
  if (persona.config === undefined || persona.config === null) persona.config = {}
  if (typeof persona.config !== 'object' || Array.isArray(persona.config)) {
    throw new Error('the base persona row has a config this plugin cannot edit')
  }
  persona.config.prefix = prompt
  return 'replaced'
}

/**
 * Build the expert store over one JSON file and the live Host services.
 * @param {{ file: string | (() => string), presets: () => unknown, editor: () => unknown, logger?: object }} options
 * @returns {object} The store used by the Host service methods.
 */
export function createExpertStore({ file, presets, editor, logger }) {
  let cache = null
  let stopped = false
  /** expertId -> { expert, dispose?, error?, detail? } */
  const registered = new Map()
  /** expertId -> in-flight registration, so two reads cannot mount one preset twice. */
  const inFlight = new Map()

  const filePath = typeof file === 'function' ? file : () => file

  // Writes get an independent, fully validated copy. Reads can still display
  // usable rows of a damaged file without inferring deletions from the gaps.
  function load(forWrite = false) {
    const record = readJson(filePath(), forWrite ? null : cache, raw => {
      if (!Array.isArray(raw?.experts)) throw new Error('Expected an experts array')
      const items = indexStored(raw.experts)
      return { items, partial: items.size !== raw.experts.length }
    })
    if (!forWrite) cache = record
    else if (record.error) throw expertError('expert-failed', message(record.error))
    else if (record.value?.partial) throw expertError('expert-failed', 'Invalid or duplicate expert record')
    return record.value?.items ?? new Map()
  }

  function persist(items) {
    const path = filePath()
    const text = writeJson(path, { experts: [...items.values()] })
    cache = { path, text, value: { items } }
  }

  /** The active profile row that declares one base preset. */
  function baseRow(baseId) {
    const ed = editor?.()
    if (typeof ed?.configuration !== 'function') return { error: 'editor-missing' }
    let rows
    try {
      rows = ed.configuration()
    } catch (error) {
      return { error: 'base-unreadable', detail: message(error) }
    }
    if (!Array.isArray(rows)) return { error: 'base-unreadable', detail: 'the configuration editor returned no rows' }
    const row = rows.find(candidate => candidate?.entry?.options?.name === PRESET_ROW
      && candidate.entry.fiber !== undefined
      && candidate.entry.options.config?.id === baseId)
    return row === undefined ? { error: 'base-missing' } : { row }
  }

  async function unregisterOne(id) {
    const state = registered.get(id)
    registered.delete(id)
    if (typeof state?.dispose !== 'function') return
    try {
      await state.dispose()
    } catch (error) {
      logger?.warn?.('chat-toolbox: withdrawing expert %s failed: %s', id, message(error))
    }
  }

  async function registerOne(id, expert, service) {
    await unregisterOne(id)
    if (stopped || !expert) return
    const registry = registryOf(service)
    const base = typeof service?.register === 'function' ? baseRow(expert.base) : { error: 'presets-missing' }
    if (base.error) {
      registered.set(id, { registry, expert, ...base })
      return
    }
    try {
      const plugins = cloneComposition(base.row.entry.options.config.plugins)
      applyPersona(plugins, expert.prompt)
      const dispose = await service.register({
        id: `${EXPERT_ID_PREFIX}${id}`,
        name: expert.name,
        ...(expert.description === undefined ? {} : { description: expert.description }),
        plugins,
      })
      if (stopped) await dispose?.()
      else registered.set(id, { registry, expert, dispose })
    } catch (error) {
      if (!stopped) registered.set(id, { registry, expert, error: 'register-failed', detail: message(error) })
    }
  }

  // An explicit save or removal follows any older mount for this id. Reads
  // join its promise and cannot start a second registration in the meantime.
  function updateRegistration(id, expert, service) {
    const run = () => registerOne(id, expert, service)
    const previous = inFlight.get(id)
    const task = (previous ? previous.then(run, run) : run()).finally(() => {
      if (inFlight.get(id) === task) inFlight.delete(id)
    })
    inFlight.set(id, task)
    return task
  }

  // Reconcile each file revision once. A missing Host service can become
  // available later, so those entries are retried on the next read.
  async function registerAll(items = load(), service = presets?.()) {
    const doc = cache?.value, registry = registryOf(service)
    if (!doc || stopped || (registry && doc.ready === registry)) return
    doc.ready = undefined
    const stale = () => stopped || cache?.value !== doc
    if (!doc.partial) {
      for (const id of [...registered.keys(), ...inFlight.keys()]) {
        if (stale()) return
        if (!items.has(id)) await updateRegistration(id)
      }
    }
    let ready = true
    for (const [id, expert] of items) {
      if (stale()) return
      // Another reader can start a new mount as soon as a withdrawal ends.
      const joined = inFlight.has(id)
      while (inFlight.has(id)) {
        await inFlight.get(id)
        if (stale()) return
      }
      const state = registered.get(id)
      if (state?.registry !== registry || !sameExpert(state?.expert, expert) || (!joined && retry(state))) {
        await updateRegistration(id, expert, service)
      }
      if (retry(registered.get(id))) ready = false
    }
    doc.ready = ready ? registry : undefined
  }

  function retry(state) {
    return state?.error === 'presets-missing' || state?.error === 'editor-missing'
  }

  /**
   * Begin registering the stored experts without blocking plugin activation.
   * @returns {() => void} Disposer that withdraws every registration.
   */
  function start() {
    stopped = false
    void registerAll().catch(error => logger?.warn?.('chat-toolbox: registering experts failed: %s', message(error)))
    return () => {
      stopped = true
      cache = null
      for (const id of new Set([...registered.keys(), ...inFlight.keys()])) void updateRegistration(id)
    }
  }

  function expertView(expert, row) {
    const state = registered.get(expert.id)
    let status = 'pending', detail
    if (sameExpert(state?.expert, expert)) {
      if (state.error) {
        status = 'unregistered'
        detail = state.detail
      } else if (typeof row?.broken === 'string') {
        status = 'broken'
        detail = row.broken
      } else if (row) status = 'registered'
    }
    return {
      id: expert.id,
      name: expert.name,
      ...(expert.description === undefined ? {} : { description: expert.description }),
      base: expert.base,
      promptLength: expert.prompt.length,
      presetId: `${EXPERT_ID_PREFIX}${expert.id}`,
      status,
      ...(detail === undefined ? {} : { detail }),
    }
  }

  // A save can replace the registered preset while the Host is listing it.
  // Retry one overlapping read. Under sustained edits leave status pending
  // rather than attaching an earlier registration failure to a new prompt.
  async function roster(items = load(), retry = true) {
    const doc = cache?.value, service = presets?.()
    await registerAll(items, service)
    const source = await readPresets(service)
    const current = load()
    const fresh = cache?.value === doc && registryOf(presets?.()) === registryOf(service)
    if (!fresh && retry) return roster(current, false)
    return { ...source, items: current, fresh }
  }

  async function overview() {
    const { rows, items, fresh, ...status } = await roster()
    const mine = new Map(), host = []
    for (const row of rows) {
      if (row.id.startsWith(EXPERT_ID_PREFIX)) mine.set(row.id.slice(EXPERT_ID_PREFIX.length), row)
      else {
        const view = { id: row.id, isDefault: row.id === status.defaultId }
        if (typeof row.name === 'string') view.name = row.name
        if (typeof row.description === 'string') view.description = row.description
        if (Number.isFinite(row.order)) view.order = row.order
        if (typeof row.broken === 'string') view.broken = row.broken
        host.push(view)
      }
    }
    const experts = []
    for (const [id, expert] of items) experts.push(expertView(expert, fresh && mine.get(id)))
    return { ...status, presetCount: rows.length, presets: host, experts }
  }

  // Resolve the stored fields together after the last await. An intervening
  // save must never combine an old prompt with a new name or length.
  async function currentExpert(id, initial) {
    const { rows, items, fresh } = await roster(initial)
    const expert = items.get(id)
    if (!expert) throw expertError('expert-not-found', `Unknown expert: ${id}`, { id })
    const presetId = `${EXPERT_ID_PREFIX}${id}`
    return { view: expertView(expert, fresh && rows.find(row => row.id === presetId)), prompt: expert.prompt }
  }

  /** An id-only request keeps the original expert-first lookup order. */
  async function read(id, kind) {
    const wanted = text(id)
    const items = kind === 'preset' ? undefined : load()
    if (kind === 'expert' || items?.has(wanted)) {
      const { view, prompt } = await currentExpert(wanted, items)
      return { kind: 'expert', ...view, prompt }
    }
    const service = presets?.()
    if (typeof service?.readDocument !== 'function') {
      throw expertError('presets-missing', 'This DSH exposes no agent preset registry')
    }
    const document = await service.readDocument(wanted)
    let broken
    if (typeof service.resolve === 'function') {
      try {
        broken = (await service.resolve(wanted)).broken
      } catch { /* the document read already proved the preset exists */ }
    }
    return {
      kind: 'preset',
      id: document.agentPreset,
      ...(document.name === undefined ? {} : { name: document.name }),
      ...(document.description === undefined ? {} : { description: document.description }),
      content: document.content,
      ...(broken === undefined ? {} : { broken }),
    }
  }

  /** Create or replace one expert, persist it, and re-register it. */
  async function save(input) {
    const result = validateExpert(input?.expert)
    if (!result.ok) throw expertError('expert-invalid', 'The expert is not valid', { errors: result.errors })
    const expert = result.expert
    if (expert.base.startsWith(EXPERT_ID_PREFIX)) {
      throw expertError('expert-base', 'An expert must build on a Host preset', { base: expert.base })
    }
    const { available, rows } = await readPresets(presets?.())
    if (available && !rows.some(row => row.id === expert.base)) {
      throw expertError('expert-base-unknown', `Unknown base preset: ${expert.base}`, { base: expert.base })
    }
    persist(load(true).set(expert.id, expert))
    await updateRegistration(expert.id, expert, presets?.())
    return { expert: (await currentExpert(expert.id)).view }
  }

  /** Delete one expert and withdraw its registration. */
  async function remove(id) {
    const wanted = text(id)
    const experts = load(true)
    if (!experts.delete(wanted)) throw expertError('expert-not-found', `Unknown expert: ${wanted}`, { id: wanted })
    persist(experts)
    await updateRegistration(wanted)
    return { removed: true }
  }

  return { start, overview, read, save, remove }
}
