import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Context, Service } from '@deepseek-ai/cordis'
import { scratch } from '../isolated-home.js'
import { backupExperts, parseBackup } from '../../src/hub/expert-transfer.js'
import {
  EXPERT_ID_PREFIX,
  applyPersona,
  cloneComposition,
  createExpertStore,
  normalizeStored,
  validateExpert,
} from '../../src/hub/experts.js'

/**
 * The expert store is the one place that turns a persona prompt into a real
 * preset. Its failures must stay visible: a base preset that cannot be read or
 * a composition that will not mount leaves the expert stored and explained.
 */

const VALID = { id: 'legal-reviewer', name: '法律审阅', description: '审阅合同', base: 'standard', prompt: '你是法律审阅专家。' }

function baseRow(plugins) {
  return {
    entry: {
      fiber: {},
      options: {
        id: 'preset-standard',
        name: '@deepseek-ai/dsh-agent-preset',
        config: { id: 'standard', plugins },
      },
    },
  }
}

const STANDARD_PLUGINS = () => [
  { id: 'persona', name: '@deepseek-ai/dsh-persona', config: { prefix: 'You are a coding agent.' } },
  { id: 'tool-bash', name: '@deepseek-ai/dsh-tool-bash', disabled: { __jsExpr: "process.platform === 'win32'" } },
]

function createPresets({ host = [{ id: 'standard', name: 'Standard', order: 1 }], fail = false, broken = false } = {}) {
  const definitions = new Map()
  const disposed = []
  return {
    definitions,
    disposed,
    defaultId: 'standard',
    async list() {
      const mine = [...definitions.values()].map(definition => ({
        id: definition.id,
        name: definition.name,
        ...(definition.description === undefined ? {} : { description: definition.description }),
        ...(broken ? { broken: 'persona (@deepseek-ai/dsh-persona): activation failed' } : {}),
      }))
      return [...host, ...mine]
    },
    async register(definition) {
      if (fail) throw new Error('mount rejected')
      if (definitions.has(definition.id)) throw new Error(`Duplicate agent preset: ${definition.id}`)
      definitions.set(definition.id, definition)
      return async () => {
        definitions.delete(definition.id)
        disposed.push(definition.id)
      }
    },
    async readDocument(id) {
      if (!host.some(row => row.id === id)) throw new Error(`Unknown agent preset: ${id}`)
      return { agentPreset: id, name: 'Standard', content: '- id: persona\n  name: "@deepseek-ai/dsh-persona"\n' }
    },
    async resolve(id) { return { id } },
  }
}

function createEditor(rows) {
  return { configuration: () => rows }
}

async function fixture(overrides = {}) {
  const file = join(await scratch('experts-'), 'experts.json')
  const options = { presets: createPresets(), editor: createEditor([baseRow(STANDARD_PLUGINS())]), experts: [VALID], ...overrides }
  if (options.experts) await writeFile(file, JSON.stringify({ experts: options.experts }))
  const store = createExpertStore({ file, presets: () => options.presets, editor: () => options.editor })
  return { store, file, presets: options.presets, options }
}

async function settledOverview(store) {
  const overview = await store.overview()
  assert.ok(overview.experts.every(expert => expert.status !== 'pending'))
  return overview
}

test('JSON backup migrates between stores and registers the original personas', async () => {
  const experts = [VALID, { id: 'standard', name: '同名 ID', base: 'standard', prompt: '第一行\n\n"第二行" 🧰' }]
  const source = await fixture({ experts })
  const target = await fixture({ experts: [] })
  const backup = await backupExperts({
    expertsOverview: source.store.overview,
    expertsRead: ({ id, kind }) => source.store.read(id, kind),
  })
  assert.deepEqual(JSON.parse(backup), { experts })
  const rows = parseBackup('\uFEFF' + backup, (await target.store.overview()).presets, key => key)
  for (const expert of rows) {
    const saved = await target.store.save({ expert })
    assert.equal(saved.expert.status, 'registered')
    assert.equal(target.presets.definitions.get(saved.expert.presetId).plugins[0].config.prefix, expert.prompt)
  }
  assert.deepEqual(JSON.parse(await readFile(target.file, 'utf8')), { experts })
})

test('invalid imports are rejected before saving and denied reads never produce partial backups', async () => {
  const parse = experts => parseBackup(JSON.stringify({ experts }), [{ id: 'standard' }], key => key)
  for (const extra of [VALID, null, { ...VALID, id: 'other', prompt: '' }, { ...VALID, id: 'other', extra: true }]) {
    assert.throws(() => parse([VALID, extra]), /hubTransferInvalid/)
  }
  assert.throws(() => parse([{ ...VALID, base: 'missing' }]), /hubExpertErrorBaseUnknown/)
  await assert.rejects(backupExperts({
    expertsOverview: () => ({ experts: [VALID, { id: 'other' }] }),
    expertsRead: ({ id }) => id === VALID.id ? { ...VALID, kind: 'expert' } : { ok: false, error: { code: 'denied' } },
  }), /denied/)
})

test('a valid expert is accepted and trimmed', () => {
  const result = validateExpert({ ...VALID, name: '  法律审阅  ', description: '  ' })
  assert.equal(result.ok, true)
  assert.deepEqual(result.expert, { id: 'legal-reviewer', name: '法律审阅', base: 'standard', prompt: '你是法律审阅专家。' })
})

test('invalid fields come back as per-field codes', () => {
  const result = validateExpert({ id: 'Legal Reviewer!', name: '', description: 'x'.repeat(201), base: '', prompt: '' })
  assert.equal(result.ok, false)
  assert.deepEqual(result.errors, { id: 'pattern', name: 'required', description: 'too-long', base: 'required', prompt: 'required' })
})

test('a long prompt is refused before it reaches the registry', () => {
  const result = validateExpert({ ...VALID, prompt: 'x'.repeat(8001) })
  assert.equal(result.ok, false)
  assert.deepEqual(result.errors, { prompt: 'too-long' })
})

test('a malformed or duplicate stored entry is dropped, not fatal', () => {
  const experts = normalizeStored({
    experts: [VALID, { ...VALID, id: 'other', name: '' }, { ...VALID }, null, 'text'],
  })
  assert.deepEqual(experts.map(expert => expert.id), ['legal-reviewer'])
})

test('a composition copy keeps platform conditions and refuses functions', () => {
  const source = STANDARD_PLUGINS()
  const copy = cloneComposition(source)
  assert.deepEqual(copy, source)
  assert.notEqual(copy, source)
  assert.notEqual(copy[1].disabled, source[1].disabled)
  assert.throws(() => cloneComposition({ config: { run: () => {} } }), /cannot copy/)
})

test('composition copies preserve literal configuration keys and refuse non-data objects', () => {
  const source = JSON.parse('{"__proto__":{"label":"literal"},"constructor":4}')
  const copy = cloneComposition(source)
  assert.deepEqual(copy, source)
  assert.equal(copy.label, undefined)
  assert.notEqual(copy.__proto__, source.__proto__)
  assert.throws(() => cloneComposition(new Map()), /cannot copy/)
})

test('the expert prompt replaces the base persona prefix', () => {
  const plugins = STANDARD_PLUGINS()
  assert.equal(applyPersona(plugins, '你是法律审阅专家。'), 'replaced')
  assert.equal(plugins[0].config.prefix, '你是法律审阅专家。')
  assert.equal(plugins[1].disabled.__jsExpr, "process.platform === 'win32'")
})

test('a base without a persona row gets one in front', () => {
  const plugins = [{ id: 'tool-bash', name: '@deepseek-ai/dsh-tool-bash' }]
  assert.equal(applyPersona(plugins, '你是法律审阅专家。'), 'inserted')
  assert.deepEqual(plugins[0], { id: 'persona', name: '@deepseek-ai/dsh-persona', config: { prefix: '你是法律审阅专家。' } })
})

test('an unreadable persona config is refused instead of overwritten', () => {
  assert.throws(() => applyPersona([{ name: '@deepseek-ai/dsh-persona', config: 'text' }], 'x'), /cannot edit/)
  assert.throws(() => applyPersona('not a list', 'x'), /not a plugin row list/)
})

test('a stored expert is registered as a real preset over the base composition', async () => {
  const { store, presets } = await fixture()
  const overview = await settledOverview(store)
  assert.equal(overview.available, true)
  assert.deepEqual(overview.presets.map(row => row.id), ['standard'])
  assert.equal(overview.presetCount, 2, 'the header counts the Host preset and the registered expert')
  assert.deepEqual(overview.experts, [{
    id: 'legal-reviewer',
    name: '法律审阅',
    description: '审阅合同',
    base: 'standard',
    promptLength: '你是法律审阅专家。'.length,
    presetId: `${EXPERT_ID_PREFIX}legal-reviewer`,
    status: 'registered',
  }])
  const definition = presets.definitions.get(`${EXPERT_ID_PREFIX}legal-reviewer`)
  assert.equal(definition.name, '法律审阅')
  assert.equal(definition.plugins[0].config.prefix, '你是法律审阅专家。')
  assert.equal(definition.plugins[1].disabled.__jsExpr, "process.platform === 'win32'")
})

test('the start disposer withdraws every registration', async () => {
  const { store, presets } = await fixture()
  const dispose = store.start()
  await settledOverview(store)
  assert.equal(presets.definitions.size, 1)
  dispose()
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.equal(presets.definitions.size, 0)
  assert.deepEqual(presets.disposed, [`${EXPERT_ID_PREFIX}legal-reviewer`])
})

test('reloading stored edits updates changed presets and withdraws removed ones without remounting the rest', async () => {
  const other = { ...VALID, id: 'copy' }
  const { store, presets, file } = await fixture({ experts: [VALID, other] })
  const key = `${EXPERT_ID_PREFIX}${VALID.id}`
  await settledOverview(store)
  await writeFile(file, JSON.stringify({ experts: [{ ...VALID, prompt: 'updated outside' }, other] }))
  assert.equal((await store.read(VALID.id)).prompt, 'updated outside')
  assert.equal(presets.definitions.get(key).plugins[0].config.prefix, 'updated outside')
  await writeFile(file, '{')
  await store.overview()
  assert.equal(presets.definitions.size, 2, 'a failed read is not a deletion')
  await writeFile(file, JSON.stringify({ experts: [other, {}] }))
  await store.overview()
  assert.equal(presets.definitions.size, 2, 'partial records cannot prove deletion')
  await writeFile(file, JSON.stringify({ experts: [other] }))
  await settledOverview(store)
  assert.deepEqual(presets.disposed, [key, key])
  assert.equal(presets.definitions.size, 1)
})

test('a base preset that is not in the profile leaves the expert unregistered', async () => {
  const { store, presets } = await fixture({ editor: createEditor([]) })
  const overview = await settledOverview(store)
  assert.equal(overview.experts[0].status, 'unregistered')
  assert.equal(overview.experts[0].detail, undefined)
  assert.equal(presets.definitions.size, 0)
})

test('a missing configuration editor is reported as such', async () => {
  const { store } = await fixture({ editor: undefined })
  const overview = await settledOverview(store)
  assert.equal(overview.experts[0].status, 'unregistered')
})

test('a mount failure keeps the expert and shows the registry message', async () => {
  const { store } = await fixture({ presets: createPresets({ fail: true }) })
  const overview = await settledOverview(store)
  assert.equal(overview.experts[0].status, 'unregistered')
  assert.equal(overview.experts[0].detail, 'mount rejected')
})

test('a preset the registry reports as broken is shown as broken', async () => {
  const { store } = await fixture({ presets: createPresets({ broken: true }) })
  const overview = await settledOverview(store)
  assert.equal(overview.experts[0].status, 'broken')
  assert.match(overview.experts[0].detail, /activation failed/)
})

test('a malformed expert file stays intact across save and delete attempts', async () => {
  const { store, file } = await fixture({ experts: null, editor: undefined, presets: undefined })
  for (const raw of ['{', '{"other":true}', JSON.stringify({ experts: [VALID, {}] })]) {
    await writeFile(file, raw)
    await store.overview()
    await assert.rejects(store.save({ expert: VALID }), { code: 'expert-failed' })
    await assert.rejects(store.remove(VALID.id), { code: 'expert-failed' })
    assert.equal(await readFile(file, 'utf8'), raw)
  }
})

test('saving persists the expert and withdraws the previous registration', async () => {
  const { store, presets, file } = await fixture({ experts: null })
  const created = await store.save({ expert: VALID })
  assert.equal(created.expert.status, 'registered')
  assert.deepEqual(JSON.parse(await readFile(file, 'utf8')), { experts: [VALID] })

  const updated = await store.save({ expert: { ...VALID, name: '合同审阅', prompt: '你是合同审阅专家。' } })
  assert.equal(updated.expert.name, '合同审阅')
  assert.deepEqual(presets.disposed, [`${EXPERT_ID_PREFIX}legal-reviewer`])
  assert.equal(presets.definitions.get(`${EXPERT_ID_PREFIX}legal-reviewer`).plugins[0].config.prefix, '你是合同审阅专家。')
})

test('save reads back external changes made during registration even when the file size matches', async () => {
  const { store, presets, file } = await fixture({ experts: null })
  const register = presets.register
  presets.register = async definition => {
    presets.register = register
    const raw = await readFile(file, 'utf8')
    await writeFile(file, raw.replace(VALID.name, '外部更新'))
    return register(definition)
  }
  const { expert } = await store.save({ expert: VALID })
  assert.equal(expert.name, '外部更新')
  assert.equal(presets.definitions.get(expert.presetId).name, expert.name)
})

test('registration retries missing services and restarts after disposal', async () => {
  const { store, options } = await fixture({ presets: null, editor: null })
  const status = async () => (await store.overview()).experts[0].status
  assert.equal(await status(), 'unregistered')
  options.presets = createPresets()
  assert.equal(await status(), 'unregistered')
  options.editor = createEditor([baseRow(STANDARD_PLUGINS())])
  assert.equal(await status(), 'registered')
  store.start()()
  const stop = store.start()
  assert.equal(await status(), 'registered')
  stop()
  assert.equal(options.presets.disposed.length, 2)
})

test('a new registry takes over unchanged experts without remounting on each Cordis lookup', async () => {
  const ctx = new Context()
  const first = Object.assign(new Service(ctx, 'agentPresets'), createPresets())
  const { file, options } = await fixture()
  let replacement
  const store = createExpertStore({ file, presets: () => replacement ?? ctx.get('agentPresets'), editor: () => options.editor })
  for (let i = 0; i < 2; i++) assert.equal((await store.read(VALID.id)).status, 'registered')
  assert.equal(first.disposed.length, 0)
  replacement = createPresets()
  assert.equal((await store.read(VALID.id)).status, 'registered')
  assert.deepEqual([first.definitions.size, replacement.definitions.size], [0, 1])
})

test('an immediate restart waits for an asynchronous withdrawal', async () => {
  const { store, presets } = await fixture()
  const register = presets.register
  let release
  const pending = new Promise(resolve => { release = resolve })
  presets.register = async definition => {
    const dispose = await register(definition)
    return async () => { await pending; await dispose() }
  }
  const stop = store.start()
  await store.overview()
  stop()
  const finish = store.start()
  const reading = store.read(VALID.id)
  await new Promise(resolve => setImmediate(resolve))
  release()
  assert.equal((await reading).status, 'registered')
  assert.equal(presets.definitions.size, 1)
  finish()
})

test('remove during a slow background registration withdraws the late preset', async () => {
  const { store, presets } = await fixture()
  const original = presets.register
  let notify, release
  const started = new Promise(resolve => { notify = resolve })
  const gate = new Promise(resolve => { release = resolve })
  presets.register = async definition => { notify(); await gate; return original(definition) }
  const overview = store.overview()
  await started
  const removal = store.remove(VALID.id)
  release()
  await Promise.all([overview, removal])
  assert.equal(presets.definitions.size, 0)
  assert.equal((await store.overview()).experts.length, 0)
})

test('saving an unknown base preset is refused before anything is written', async () => {
  const { store, file } = await fixture({ experts: null })
  await assert.rejects(
    () => store.save({ expert: { ...VALID, base: 'missing' } }),
    error => error.code === 'expert-base-unknown',
  )
  await assert.rejects(() => readFile(file, 'utf8'))
})

test('saving an expert on top of another expert is refused', async () => {
  const { store } = await fixture({ experts: null })
  await assert.rejects(
    () => store.save({ expert: { ...VALID, base: `${EXPERT_ID_PREFIX}other` } }),
    error => error.code === 'expert-base',
  )
})

test('saving invalid input answers with per-field errors', async () => {
  const { store } = await fixture({ experts: null })
  await assert.rejects(
    () => store.save({ expert: { id: '', name: '', base: '', prompt: '' } }),
    error => error.code === 'expert-invalid' && error.details.errors.id === 'required',
  )
})

test('removing deletes the stored expert and withdraws its registration', async () => {
  const { store, file, presets } = await fixture()
  await settledOverview(store)
  assert.deepEqual(await store.remove('legal-reviewer'), { removed: true })
  assert.deepEqual(JSON.parse(await readFile(file, 'utf8')), { experts: [] })
  assert.equal(presets.definitions.size, 0)
  await assert.rejects(() => store.remove('legal-reviewer'), error => error.code === 'expert-not-found')
})

test('reading a host preset answers its YAML, reading an expert answers its prompt', async () => {
  const { store } = await fixture()
  await settledOverview(store)
  const preset = await store.read('standard')
  assert.equal(preset.kind, 'preset')
  assert.match(preset.content, /dsh-persona/)
  const expert = await store.read('legal-reviewer')
  assert.equal(expert.kind, 'expert')
  assert.equal(expert.prompt, '你是法律审阅专家。')
  assert.equal(expert.presetId, `${EXPERT_ID_PREFIX}legal-reviewer`)
})

test('a custom expert and its base can share an id without hiding the base document', async () => {
  const { store } = await fixture({ experts: [{ ...VALID, id: 'standard' }], editor: undefined })
  assert.equal((await store.read('standard')).prompt, VALID.prompt)
  assert.match((await store.read('standard', 'preset')).content, /dsh-persona/)
  assert.equal((await store.read('standard', 'expert')).prompt, VALID.prompt)
  await store.remove('standard')
  await assert.rejects(store.read('standard', 'expert'), { code: 'expert-not-found' })
  assert.equal((await store.read('standard')).kind, 'preset')
})

for (const change of ['save', 'remove']) test(`an expert read finishes consistently after a concurrent ${change}`, async () => {
  const { store, presets } = await fixture()
  const list = presets.list
  let notify, release
  const started = new Promise(resolve => { notify = resolve })
  presets.list = () => new Promise(resolve => { notify(); release = resolve })
  const pending = store.read(VALID.id)
  await started
  presets.list = list
  if (change === 'save') await store.save({ expert: { ...VALID, name: 'updated', prompt: 'new' } })
  else await store.remove(VALID.id)
  release([{ id: `${EXPERT_ID_PREFIX}${VALID.id}`, broken: 'previous revision' }])
  if (change === 'remove') return assert.rejects(pending, { code: 'expert-not-found' })
  const value = await pending
  assert.deepEqual([value.name, value.prompt, value.promptLength], ['updated', 'new', 3])
  assert.equal(value.status, 'registered')
})

test('continuous file edits cannot trigger an endless registry read or a stale failure', async () => {
  const { store, presets, file } = await fixture()
  let reads = 0
  presets.list = async () => {
    const prompt = 'revision'.repeat(++reads)
    await writeFile(file, JSON.stringify({ experts: [{ ...VALID, prompt }] }))
    return [{ id: `${EXPERT_ID_PREFIX}${VALID.id}`, broken: 'old' }]
  }
  const value = await store.read(VALID.id)
  assert.deepEqual([reads, value.prompt, value.status], [2, 'revisionrevision', 'pending'])
})

test('an incomplete registry preserves usable presets and stored experts', async () => {
  const presets = createPresets({ host: [null, {}, { id: 4 }, { id: 'standard', name: {}, broken: 0 }] })
  const { store } = await fixture({ presets, editor: undefined })
  assert.deepEqual((await store.overview()).presets, [{ id: 'standard', isDefault: true }])
  presets.list = () => Array(2)
  assert.deepEqual((await store.overview()).presets, [])
  presets.list = () => ({})
  const failed = await store.overview()
  assert.equal(failed.reason, 'presets-failed')
  assert.equal(failed.experts[0].name, VALID.name)
})

test('a profile without the preset registry reports every expert as unregistered', async () => {
  const { store } = await fixture({ presets: undefined })
  const overview = await settledOverview(store)
  assert.equal(overview.available, false)
  assert.equal(overview.reason, 'presets-missing')
  assert.deepEqual(overview.presets, [])
  assert.equal(overview.experts[0].status, 'unregistered')
  await assert.rejects(() => store.read('standard'), error => error.code === 'presets-missing')
})
