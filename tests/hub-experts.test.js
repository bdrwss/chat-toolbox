import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  EXPERT_ID_PREFIX,
  applyPersona,
  cloneComposition,
  createExpertStore,
  normalizeStored,
  validateExpert,
} from '../src/hub/experts.js'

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

async function withStore(options, run) {
  const dir = await mkdtemp(join(tmpdir(), 'chat-toolbox-experts-'))
  const file = join(dir, 'experts.json')
  if (options.stored !== undefined) await writeFile(file, JSON.stringify(options.stored), 'utf8')
  const store = createExpertStore({
    file,
    presets: () => options.presets,
    editor: () => options.editor,
  })
  try {
    await run(store, file)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

/** Wait until no expert is still registering. */
async function settle(store) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const overview = await store.overview()
    if (overview.experts.every(expert => expert.status !== 'pending')) return overview
    await new Promise(resolve => setTimeout(resolve, 5))
  }
  throw new Error('the experts never settled')
}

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
  const presets = createPresets()
  await withStore({ presets, editor: createEditor([baseRow(STANDARD_PLUGINS())]), stored: { experts: [VALID] } }, async (store) => {
    const overview = await settle(store)
    assert.equal(overview.available, true)
    assert.deepEqual(overview.presets.map(row => row.id), ['standard'])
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
})

test('the start disposer withdraws every registration', async () => {
  const presets = createPresets()
  await withStore({ presets, editor: createEditor([baseRow(STANDARD_PLUGINS())]), stored: { experts: [VALID] } }, async (store) => {
    const dispose = store.start()
    await settle(store)
    assert.equal(presets.definitions.size, 1)
    dispose()
    await new Promise(resolve => setTimeout(resolve, 0))
    assert.equal(presets.definitions.size, 0)
    assert.deepEqual(presets.disposed, [`${EXPERT_ID_PREFIX}legal-reviewer`])
  })
})

test('a base preset that is not in the profile leaves the expert unregistered', async () => {
  const presets = createPresets()
  await withStore({ presets, editor: createEditor([]), stored: { experts: [VALID] } }, async (store) => {
    const overview = await settle(store)
    assert.equal(overview.experts[0].status, 'unregistered')
    assert.equal(overview.experts[0].detail, undefined)
    assert.equal(presets.definitions.size, 0)
  })
})

test('a missing configuration editor is reported as such', async () => {
  const presets = createPresets()
  await withStore({ presets, editor: undefined, stored: { experts: [VALID] } }, async (store) => {
    const overview = await settle(store)
    assert.equal(overview.experts[0].status, 'unregistered')
  })
})

test('a mount failure keeps the expert and shows the registry message', async () => {
  const presets = createPresets({ fail: true })
  await withStore({ presets, editor: createEditor([baseRow(STANDARD_PLUGINS())]), stored: { experts: [VALID] } }, async (store) => {
    const overview = await settle(store)
    assert.equal(overview.experts[0].status, 'unregistered')
    assert.equal(overview.experts[0].detail, 'mount rejected')
  })
})

test('a preset the registry reports as broken is shown as broken', async () => {
  const presets = createPresets({ broken: true })
  await withStore({ presets, editor: createEditor([baseRow(STANDARD_PLUGINS())]), stored: { experts: [VALID] } }, async (store) => {
    const overview = await settle(store)
    assert.equal(overview.experts[0].status, 'broken')
    assert.match(overview.experts[0].detail, /activation failed/)
  })
})

test('a malformed expert file stays intact across save and delete attempts', async () => {
  await withStore({}, async (store, file) => {
    for (const raw of ['{', '{"other":true}', JSON.stringify({ experts: [VALID, {}] })]) {
      await writeFile(file, raw)
      await store.overview()
      await assert.rejects(store.save({ expert: VALID }), { code: 'expert-failed' })
      await assert.rejects(store.remove(VALID.id), { code: 'expert-failed' })
      assert.equal(await readFile(file, 'utf8'), raw)
    }
  })
})

test('saving persists the expert and withdraws the previous registration', async () => {
  const presets = createPresets()
  await withStore({ presets, editor: createEditor([baseRow(STANDARD_PLUGINS())]) }, async (store, file) => {
    const created = await store.save({ expert: VALID })
    assert.equal(created.expert.status, 'registered')
    assert.deepEqual(JSON.parse(await readFile(file, 'utf8')), { experts: [VALID] })

    const updated = await store.save({ expert: { ...VALID, name: '合同审阅', prompt: '你是合同审阅专家。' } })
    assert.equal(updated.expert.name, '合同审阅')
    assert.deepEqual(presets.disposed, [`${EXPERT_ID_PREFIX}legal-reviewer`])
    assert.equal(presets.definitions.get(`${EXPERT_ID_PREFIX}legal-reviewer`).plugins[0].config.prefix, '你是合同审阅专家。')
  })
})

test('remove during a slow background registration withdraws the late preset', async () => {
  const presets = createPresets()
  const original = presets.register
  let notify, release
  const started = new Promise(resolve => { notify = resolve })
  const gate = new Promise(resolve => { release = resolve })
  presets.register = async definition => { notify(); await gate; return original(definition) }
  await withStore({ presets, editor: createEditor([baseRow(STANDARD_PLUGINS())]), stored: { experts: [VALID] } }, async store => {
    const overview = store.overview()
    await started
    const removal = store.remove(VALID.id)
    release()
    await Promise.all([overview, removal])
    assert.equal(presets.definitions.size, 0)
    assert.equal((await store.overview()).experts.length, 0)
  })
})

test('saving an unknown base preset is refused before anything is written', async () => {
  const presets = createPresets()
  await withStore({ presets, editor: createEditor([baseRow(STANDARD_PLUGINS())]) }, async (store, file) => {
    await assert.rejects(
      () => store.save({ expert: { ...VALID, base: 'missing' } }),
      error => error.code === 'expert-base-unknown',
    )
    await assert.rejects(() => readFile(file, 'utf8'))
  })
})

test('saving an expert on top of another expert is refused', async () => {
  const presets = createPresets()
  await withStore({ presets, editor: createEditor([baseRow(STANDARD_PLUGINS())]) }, async (store) => {
    await assert.rejects(
      () => store.save({ expert: { ...VALID, base: `${EXPERT_ID_PREFIX}other` } }),
      error => error.code === 'expert-base',
    )
  })
})

test('saving invalid input answers with per-field errors', async () => {
  const presets = createPresets()
  await withStore({ presets, editor: createEditor([baseRow(STANDARD_PLUGINS())]) }, async (store) => {
    await assert.rejects(
      () => store.save({ expert: { id: '', name: '', base: '', prompt: '' } }),
      error => error.code === 'expert-invalid' && error.details.errors.id === 'required',
    )
  })
})

test('removing deletes the stored expert and withdraws its registration', async () => {
  const presets = createPresets()
  await withStore({ presets, editor: createEditor([baseRow(STANDARD_PLUGINS())]), stored: { experts: [VALID] } }, async (store, file) => {
    await settle(store)
    assert.deepEqual(await store.remove('legal-reviewer'), { removed: true })
    assert.deepEqual(JSON.parse(await readFile(file, 'utf8')), { experts: [] })
    assert.equal(presets.definitions.size, 0)
    await assert.rejects(() => store.remove('legal-reviewer'), error => error.code === 'expert-not-found')
  })
})

test('reading a host preset answers its YAML, reading an expert answers its prompt', async () => {
  const presets = createPresets()
  await withStore({ presets, editor: createEditor([baseRow(STANDARD_PLUGINS())]), stored: { experts: [VALID] } }, async (store) => {
    await settle(store)
    const preset = await store.read('standard')
    assert.equal(preset.kind, 'preset')
    assert.match(preset.content, /dsh-persona/)
    const expert = await store.read('legal-reviewer')
    assert.equal(expert.kind, 'expert')
    assert.equal(expert.prompt, '你是法律审阅专家。')
    assert.equal(expert.presetId, `${EXPERT_ID_PREFIX}legal-reviewer`)
  })
})

test('a profile without the preset registry reports every expert as unregistered', async () => {
  await withStore({ presets: undefined, editor: createEditor([baseRow(STANDARD_PLUGINS())]), stored: { experts: [VALID] } }, async (store) => {
    const overview = await settle(store)
    assert.equal(overview.available, false)
    assert.equal(overview.reason, 'presets-missing')
    assert.deepEqual(overview.presets, [])
    assert.equal(overview.experts[0].status, 'unregistered')
    await assert.rejects(() => store.read('standard'), error => error.code === 'presets-missing')
  })
})
