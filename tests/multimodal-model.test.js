import test from 'node:test'
import assert from 'node:assert/strict'
import { Context } from '@deepseek-ai/cordis'
import React from 'react'
import { act, create } from 'react-test-renderer'
import { mountMultimodalModelMenu, MultimodalSummary, MultimodalSwitch, setMultimodalEnabled } from '../src/multimodal-model.js'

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

test('media detail guards pending changes, reports rejected writes and retries without touching model choices', async t => {
  const writes = []
  let state = { status: 'ready', writable: false, value: { multimodalMenuEnabled: false, advisorModel: 'custom/model' } }
  const wait = Promise.withResolvers()
  const form = {
    getSnapshot: () => state, subscribe: () => () => {},
    mutate(ops) {
      writes.push(ops)
      if (writes.length === 1) return wait.promise
      if (writes.length === 2) throw Error('fixture private error')
      state = { ...state, value: { ...state.value, multimodalMenuEnabled: ops[0].value } }
      return true
    },
  }
  const original = globalThis.window
  globalThis.window = new EventTarget()
  t.mock.method(globalThis, 'fetch', async () => Response.json({ config: {}, presets: {} }))
  let pane, tree
  const props = { form, t: key => key, tMedia: key => key, sections: ['image', 'audio'], openPane: value => { pane = value } }
  const render = (locked = false) => React.createElement(MultimodalSwitch, { ...props, locked })
  await act(async () => { tree = create(React.createElement(MultimodalSummary, props)) })
  t.after(() => {
    act(() => tree.unmount())
    if (original === undefined) delete globalThis.window
    else globalThis.window = original
  })
  tree.root.findByType('button').props.onClick()
  assert.deepEqual(pane, { key: 'chat-toolbox-multimodal', title: 'multimodalMenuEnabled' })
  const button = () => tree.root.findByProps({ role: 'switch' }).props
  const retry = () => tree.root.findAllByProps({ role: 'menuitem' }).find(b => b.children.includes('switchRetry')).props.onClick()
  const categories = () => tree.root.findAllByProps({ role: 'menuitem' }).map(row => row.props['data-model-menu-media']).filter(Boolean)
  act(() => tree.update(render()))
  assert.equal(button().disabled, true)
  await act(async () => button().onClick())
  state = { ...state, writable: true }
  act(() => tree.update(render(true)))
  assert.equal(button().disabled, true)
  act(() => tree.update(render()))
  act(() => { void button().onClick(); void button().onClick() })
  assert.equal(button()['aria-busy'], true)
  assert.equal(writes.length, 1)
  await act(async () => wait.resolve(false))
  assert.equal(button()['aria-checked'], false)
  assert.deepEqual(tree.root.findByProps({ role: 'alert' }).children, ['saveFailed'])
  await act(async () => retry())
  assert.doesNotMatch(JSON.stringify(tree.toJSON()), /fixture private error/)
  await act(async () => retry())
  assert.equal(button()['aria-checked'], true)
  assert.deepEqual(categories(), props.sections)
  await act(async () => button().onClick())
  assert.equal(categories().length, 0)
  assert.deepEqual(state.value, { multimodalMenuEnabled: false, advisorModel: 'custom/model' })
  assert.deepEqual(writes.map(ops => ops[0].value), [true, true, true, false])
  assert.ok(writes.every(ops => ops.length === 1 && ops[0].path.join('.') === 'multimodalMenuEnabled'))
})
