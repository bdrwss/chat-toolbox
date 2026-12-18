import test from 'node:test'
import assert from 'node:assert/strict'
import { Context } from '@deepseek-ai/cordis'
import { mountMultimodalModelMenu, setMultimodalEnabled } from '../src/multimodal-model.js'

test('multimodal switch writes only its own config field', async () => {
  const writes = []
  const form = { mutate: async ops => { writes.push(ops); return true } }
  assert.equal(await setMultimodalEnabled(form, false), true)
  assert.deepEqual(writes, [[{ op: 'set', path: ['multimodalMenuEnabled'], value: false }]])
  await setMultimodalEnabled(form, true)
  assert.equal(writes[1][0].value, true)
})

test('multimodal model menu mounts after agent team without a composer button', async t => {
  const root = new Context()
  const slots = new Map()
  root.provide('slots', {
    [Symbol.for('cordis.tracker')]: { property: 'ctx' },
    inject(name, run) { return this.ctx.effect(run, name) },
    register(options) {
      const key = options.name + '/' + (options.id ?? options.key)
      slots.set(key, options)
      return () => slots.delete(key)
    },
    entries() { return [] },
    entriesOfSlot() { return [] },
  })
  root.provide('configForms', { get: () => ({
    getSnapshot: () => ({ value: { tools: {} }, writable: true }),
    subscribe: () => () => {},
    mutate: async () => true,
  }) })
  root.provide('locale', { bind: () => key => key })
  t.after(() => root.fiber.dispose())
  const scope = root.inject(['slots'], ctx => mountMultimodalModelMenu(ctx, { sections: ['image', 'audio', 'video'] }))
  await scope
  const row = slots.get('conversation.input.model.options/chat-toolbox-multimodal')
  assert.ok(row, 'multimodal row mounted')
  assert.equal(row.order, 10)
  assert.deepEqual(row.inject().sections, ['image', 'audio', 'video'])
  assert.equal(slots.has('conversation.input.right/mo-anything-model-seat'), false)
})
