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
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

/** Preset id prefix that keeps a plugin expert apart from every Host preset. */
export const EXPERT_ID_PREFIX = 'chat-toolbox-expert-'
const PRESET_ROW = '@deepseek-ai/dsh-agent-preset'
const PERSONA_ROW = '@deepseek-ai/dsh-persona'
const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const LIMITS = Object.freeze({ id: 48, name: 60, description: 200, prompt: 8000 })
/** The same limits, so the client can count characters against them. */
export const EXPERT_LIMITS = LIMITS

function text(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function message(error) {
  return error instanceof Error ? error.message : String(error)
}

/** One coded failure the service layer turns into a `RemoteError`. */
function expertError(code, text_, details = {}) {
  const error = new Error(text_)
  error.code = code
  error.details = details
  return error
}

/**
 * Validate one expert input.
 * @param {unknown} input Raw request field.
 * @returns {{ ok: true, expert: object } | { ok: false, errors: Record<string, string> }}
 */
export function validateExpert(input) {
  const errors = {}
  const id = text(input?.id)
  const name = text(input?.name)
  const description = text(input?.description)
  const base = text(input?.base)
  const prompt = typeof input?.prompt === 'string' ? input.prompt.trim() : ''
  if (id === '') errors.id = 'required'
  else if (!ID_PATTERN.test(id) || id.length > LIMITS.id) errors.id = 'pattern'
  if (name === '') errors.name = 'required'
  else if (name.length > LIMITS.name) errors.name = 'too-long'
  if (description.length > LIMITS.description) errors.description = 'too-long'
  if (base === '') errors.base = 'required'
  if (prompt === '') errors.prompt = 'required'
  else if (prompt.length > LIMITS.prompt) errors.prompt = 'too-long'
  if (Object.keys(errors).length > 0) return { ok: false, errors }
  return { ok: true, expert: { id, name, ...(description === '' ? {} : { description }), base, prompt } }
}

/**
 * Keep the stored experts that still validate; a malformed or duplicate entry
 * is dropped instead of failing the whole file.
 * @param {unknown} raw Parsed `experts.json`.
 * @returns {object[]}
 */
export function normalizeStored(raw) {
  const list = Array.isArray(raw?.experts) ? raw.experts : []
  const seen = new Set()
  const experts = []
  for (const item of list) {
    const result = validateExpert(item)
    if (!result.ok || seen.has(result.expert.id)) continue
    seen.add(result.expert.id)
    experts.push(result.expert)
  }
  return experts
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
    const out = {}
    for (const [key, item] of Object.entries(value)) {
      if (item === undefined) continue
      out[key] = cloneComposition(item)
    }
    return out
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
  /** expertId -> { presetId, dispose?, error?, detail? } */
  const registered = new Map()
  /** expertId -> in-flight registration, so two reads cannot mount one preset twice. */
  const inFlight = new Map()

  /** The store file, re-read on every access so a test can redirect the path. */
  function filePath() {
    return typeof file === 'function' ? file() : file
  }

  function load() {
    try {
      const stat = statSync(filePath())
      if (cache !== null && cache.mtimeMs === stat.mtimeMs && cache.size === stat.size) return cache.experts
      const parsed = JSON.parse(readFileSync(filePath(), 'utf8'))
      cache = { mtimeMs: stat.mtimeMs, size: stat.size, experts: normalizeStored(parsed) }
      return cache.experts
    } catch {
      cache = null
      return []
    }
  }

  function persist(experts) {
    const target = filePath()
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, `${JSON.stringify({ experts }, null, 2)}\n`, 'utf8')
    cache = null
  }

  /** The active profile row that declares one base preset. */
  function baseRow(baseId) {
    const ed = editor?.()
    if (ed === undefined || typeof ed.configuration !== 'function') return { error: 'editor-missing' }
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

  async function registerOne(expert) {
    const presetId = `${EXPERT_ID_PREFIX}${expert.id}`
    await unregisterOne(expert.id)
    const service = presets?.()
    if (service === undefined || typeof service.register !== 'function') {
      registered.set(expert.id, { presetId, error: 'presets-missing' })
      return
    }
    const base = baseRow(expert.base)
    if (base.error !== undefined) {
      registered.set(expert.id, { presetId, error: base.error, ...(base.detail === undefined ? {} : { detail: base.detail }) })
      return
    }
    let plugins
    try {
      plugins = cloneComposition(base.row.entry.options.config.plugins)
      applyPersona(plugins, expert.prompt)
    } catch (error) {
      registered.set(expert.id, { presetId, error: 'base-unreadable', detail: message(error) })
      return
    }
    try {
      const dispose = await service.register({
        id: presetId,
        name: expert.name,
        ...(expert.description === undefined ? {} : { description: expert.description }),
        plugins,
      })
      if (stopped) {
        await Promise.resolve(dispose?.()).catch(() => {})
        return
      }
      registered.set(expert.id, { presetId, dispose })
    } catch (error) {
      registered.set(expert.id, { presetId, error: 'register-failed', detail: message(error) })
    }
  }

  async function registerAll() {
    for (const expert of load()) {
      if (stopped) return
      await ensureRegistered(expert)
    }
  }

  /**
   * Register one expert unless an earlier attempt already settled it. A source
   * that was simply not there yet (registry or configuration editor missing) is
   * retried on the next read; a composition that failed to mount is not,
   * because mounting it again would be expensive and would fail the same way.
   * @param {object} expert Stored expert.
   * @returns {Promise<void>}
   */
  async function ensureRegistered(expert) {
    const state = registered.get(expert.id)
    if (state !== undefined && state.error !== 'presets-missing' && state.error !== 'editor-missing') return
    const running = inFlight.get(expert.id)
    if (running !== undefined) {
      await running
      return
    }
    const task = registerOne(expert).finally(() => { inFlight.delete(expert.id) })
    inFlight.set(expert.id, task)
    await task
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
      for (const [id, state] of [...registered]) {
        registered.delete(id)
        void Promise.resolve(state.dispose?.()).catch(() => {})
      }
    }
  }

  function expertView(expert, rosterById) {
    const state = registered.get(expert.id)
    const row = state === undefined || rosterById === undefined ? undefined : rosterById.get(state.presetId)
    let status = 'pending'
    let detail
    if (state?.error !== undefined) {
      status = 'unregistered'
      detail = state.detail
    } else if (row !== undefined) {
      if (row.broken !== undefined) {
        status = 'broken'
        detail = row.broken
      } else status = 'registered'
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

  /** Host presets plus the plugin's own experts, each with its current state. */
  async function overview() {
    // Register first, so the roster read below already contains this read's
    // newly mounted experts.
    for (const expert of load()) {
      if (stopped) break
      await ensureRegistered(expert)
    }
    const service = presets?.()
    const available = service !== undefined && typeof service.list === 'function'
    let roster
    if (available) {
      try {
        roster = await service.list()
      } catch (error) {
        return {
          available: false,
          reason: 'presets-failed',
          detail: message(error),
          presets: [],
          experts: load().map(expert => expertView(expert, undefined)),
        }
      }
    }
    const rows = roster ?? []
    const defaultId = typeof service?.defaultId === 'string' && service.defaultId !== '' ? service.defaultId : undefined
    const rosterById = new Map(rows.map(row => [row.id, row]))
    return {
      available,
      ...(available ? {} : { reason: 'presets-missing' }),
      ...(defaultId === undefined ? {} : { defaultId }),
      presets: rows
        .filter(row => !row.id.startsWith(EXPERT_ID_PREFIX))
        .map(row => ({
          id: row.id,
          ...(row.name === undefined ? {} : { name: row.name }),
          ...(row.description === undefined ? {} : { description: row.description }),
          ...(row.order === undefined ? {} : { order: row.order }),
          ...(row.broken === undefined ? {} : { broken: row.broken }),
          isDefault: defaultId !== undefined && row.id === defaultId,
        })),
      experts: load().map(expert => expertView(expert, rosterById)),
    }
  }

  /** One preset's YAML, or one stored expert with its prompt. */
  async function read(id) {
    const wanted = text(id)
    const expert = load().find(item => item.id === wanted)
    if (expert !== undefined) {
      const view = (await overview()).experts.find(item => item.id === wanted)
      return { kind: 'expert', ...view, prompt: expert.prompt }
    }
    const service = presets?.()
    if (service === undefined || typeof service.readDocument !== 'function') {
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
    const service = presets?.()
    if (service !== undefined && typeof service.list === 'function') {
      let roster
      try {
        roster = await service.list()
      } catch { roster = undefined }
      if (roster !== undefined && !roster.some(row => row.id === expert.base)) {
        throw expertError('expert-base-unknown', `Unknown base preset: ${expert.base}`, { base: expert.base })
      }
    }
    const experts = load()
    const index = experts.findIndex(item => item.id === expert.id)
    persist(index === -1 ? [...experts, expert] : experts.map((item, at) => (at === index ? expert : item)))
    await registerOne(expert)
    const view = (await overview()).experts.find(item => item.id === expert.id)
    if (view === undefined) throw expertError('expert-failed', 'The expert was stored but could not be read back')
    return { expert: view }
  }

  /** Delete one expert and withdraw its registration. */
  async function remove(id) {
    const wanted = text(id)
    const experts = load()
    if (!experts.some(item => item.id === wanted)) {
      throw expertError('expert-not-found', `Unknown expert: ${wanted}`, { id: wanted })
    }
    persist(experts.filter(item => item.id !== wanted))
    await unregisterOne(wanted)
    return { removed: true }
  }

  return { start, overview, read, save, remove }
}
