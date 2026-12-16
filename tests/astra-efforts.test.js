import './isolated-home.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Context } from '@deepseek-ai/cordis'
import { mountAstraEfforts } from '../src/host/astra-efforts.js'
import { effortScale } from '../src/effort-slider.js'

const standard = ['low', 'medium', 'high', 'xhigh', 'max']
const seven = [...standard, 'ultra', 'persistent']
const id = 'gpt-6.3-astra'
const model = {
  id, provider: 'lab', api: 'openai-responses', baseUrl: 'https://example.invalid/v1', reasoning: true,
  thinkingLevelMap: Object.freeze(Object.fromEntries(standard.map(key => [key, key]))),
}
const ids = info => info.reasoning?.efforts.map(item => item.id)

// Minimal rc.2 contract. e2e/astra-wire.mjs also covers the published adapter.
class PiAiAdapter {
  constructor(changes = {}, levels = standard) {
    const raw = Object.freeze({ ...model, ...changes })
    const efforts = levels.map(key => Object.freeze({ id: key, name: key }))
    const reasoning = raw.reasoning && Object.freeze({ defaultEffort: 'medium', efforts: Object.freeze(efforts) })
    this.info = Object.freeze({ provider: raw.provider, id: raw.id, reasoning: reasoning || undefined })
    this.snapshot = Object.freeze({ models: Object.freeze({
      getModel: (provider, name) => provider === raw.provider && name === raw.id ? raw : undefined,
      getModels: () => [raw],
      streamSimple: (descriptor, context, options) => {
        const effort = descriptor.thinkingLevelMap[options.reasoning]
        const payload = descriptor.api === 'openai-responses' ? { reasoning: { effort } } : { reasoning_effort: effort }
        return { context, options, payload: options.onPayload?.(payload) ?? payload }
      },
    }) })
  }
  current() { return this.snapshot }
  async resolveModel() { return this.info }
  async prepareCall() {
    const snapshot = this.current()
    return { model: this.info, stream: options => this.streamWithSnapshot(options, snapshot) }
  }
  streamWithSnapshot(options, snapshot) {
    const descriptor = snapshot.models.getModel(options.provider, options.model)
    return snapshot.models.streamSimple(descriptor, options.messages, { reasoning: options.reasoningEffort, signal: options.signal })
  }
}

async function install(t, ...routes) {
  const ctx = new Context()
  const adapters = new Map(routes.map((adapter, i) => [i === 0 ? 'lab' : 'route' + i, { adapter }]))
  ctx.provide('llm', { adapters })
  const events = []
  ctx.on('llm/models-updated', provider => events.push(provider))
  const fiber = ctx.plugin({ name: 'astra-test', inject: ['llm'], apply: mountAstraEfforts })
  t.after(() => ctx.fiber.dispose())
  await fiber
  return { ctx, adapters, events, fiber }
}

test('Astra adds two independent selectable modes, preserving ordinary levels and defaults', async t => {
  const original = ['off', 'minimal', ...standard]
  const pi = new PiAiAdapter({}, original)
  const { events, fiber } = await install(t, pi, pi)
  const info = await pi.resolveModel('lab', id)
  assert.deepEqual(ids(info), [...original, 'ultra', 'persistent'])
  assert.deepEqual(ids(pi.info), original)
  assert.equal(info.reasoning.defaultEffort, 'medium')
  for (const [reasoningEffort, label] of [['ultra', 'Ultra'], ['persistent', 'Persistent']]) {
    const current = { provider: 'lab', model: id, reasoningEffort }
    const scale = effortScale({ current, groups: [{ id: 'lab', models: [info] }] })
    assert.equal(scale.levels[scale.index].name, label)
  }
  assert.deepEqual(events, ['lab', 'route1'])
  await fiber.dispose()
  assert.deepEqual(events, ['lab', 'route1', 'lab', 'route1'])
  assert.equal(await pi.resolveModel('lab', id), pi.info)
  assert.equal(pi.prepareCall, PiAiAdapter.prototype.prepareCall)
})

test('only recognized custom Astra routes extend, including qualified ids and plain Chat Completions', async t => {
  const skip = [
    { id: 'gpt-6.3-astra-mini' }, { id: 'other-gpt-6.3-astra' }, { id: 'other', name: 'GPT-6.3 Astra' },
    { api: 'anthropic-messages' }, { api: 'openai-codex-responses' }, { reasoning: false },
    { compat: { supportsMidConvoEffort: true } }, { baseUrl: 'https://api.openai.com/v1' },
    { baseUrl: 'https://chatgpt.com/backend-api' }, { baseUrl: 'invalid' },
    { thinkingLevelMap: { ...model.thinkingLevelMap, max: 'custom' } },
    { api: 'openai-completions', compat: { supportsReasoningEffort: false } },
    { api: 'openai-completions', compat: { thinkingFormat: 'openrouter' } },
  ].map(changes => new PiAiAdapter(changes))
  const qualified = new PiAiAdapter({ id: 'codex~' + id, api: 'openai-completions' })
  const native = new PiAiAdapter({}, seven)
  const partial = new PiAiAdapter({}, [...standard, 'ultra'])
  await install(t, qualified, native, partial, ...skip)
  for (const adapter of skip) {
    assert.equal(await adapter.resolveModel('lab', adapter.info.id), adapter.info)
    assert.equal((await adapter.prepareCall('lab', adapter.info.id)).model, adapter.info)
  }
  assert.equal(await native.resolveModel('lab', id), native.info)
  assert.deepEqual(ids(await partial.resolveModel('lab', id)), seven)
  assert.deepEqual(ids(await qualified.resolveModel('lab', qualified.info.id)), seven)
  const prepared = await qualified.prepareCall('lab', qualified.info.id)
  const result = prepared.stream({ provider: 'lab', model: qualified.info.id, reasoningEffort: 'persistent' })
  assert.deepEqual(result.payload, { reasoning_effort: 'persistent' })
})

test('per-call maps preserve the signal, input and frozen snapshot and reject accidental downgrades', async t => {
  const pi = new PiAiAdapter()
  const { fiber } = await install(t, pi)
  const oldSnapshot = pi.current()
  const pending = pi.prepareCall('lab', id)
  pi.snapshot = new PiAiAdapter({ api: 'openai-completions' }).current()
  const call = await pending
  await fiber.dispose()
  const signal = new AbortController().signal
  const messages = Object.freeze([])
  for (const reasoningEffort of ['high', 'ultra', 'persistent', 'max', 'high']) {
    const options = Object.freeze({ provider: 'lab', model: id, reasoningEffort, signal, messages })
    const result = call.stream(options)
    assert.deepEqual(result.payload, { reasoning: { effort: reasoningEffort } })
    assert.equal(result.options.signal, signal)
    assert.equal(result.context, messages)
    if (['ultra', 'persistent'].includes(reasoningEffort)) {
      assert.throws(() => result.options.onPayload({ reasoning: { effort: 'high' } }), /could not be encoded/)
    }
  }
  assert.equal(oldSnapshot.models.getModel('lab', id).thinkingLevelMap.high, 'high')
})

test('late registration, repeated notifications, replacements and foreign overrides clean up safely', async t => {
  const { ctx, adapters, fiber } = await install(t, {}, Object.freeze(new PiAiAdapter()))
  const first = new PiAiAdapter()
  adapters.set('lab', { adapter: first })
  ctx.emit('llm/adapters-updated')
  const wrapper = first.prepareCall
  ctx.emit('llm/adapters-updated')
  assert.equal(first.prepareCall, wrapper)
  assert.deepEqual(ids(await first.resolveModel('lab', id)), seven)
  const second = new PiAiAdapter()
  adapters.set('lab', { adapter: second })
  ctx.emit('llm/adapters-updated')
  assert.equal(first.prepareCall, PiAiAdapter.prototype.prepareCall)
  assert.deepEqual(ids(await second.resolveModel('lab', id)), seven)
  const foreign = async () => second.info
  second.resolveModel = foreign
  await fiber.dispose()
  assert.equal(second.resolveModel, foreign)
  assert.equal(second.prepareCall, PiAiAdapter.prototype.prepareCall)
  adapters.set('lab', { adapter: first })
  ctx.emit('llm/adapters-updated')
  assert.equal(first.prepareCall, PiAiAdapter.prototype.prepareCall)
})
