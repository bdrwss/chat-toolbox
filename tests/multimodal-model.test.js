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
  assert.ok(slots.has('conversation.input.model.pane/chat-toolbox-multimodal'))
  for (const kind of row.inject().sections) {
    const pane = slots.get('conversation.input.model.pane/chat-toolbox-multimodal-' + kind).inject()
    assert.equal(pane.initialKind, kind)
    assert.equal(pane.catalogs, row.inject().catalogs)
  }
  assert.equal(slots.has('shell.overlay/chat-toolbox-dsh-media-picker'), false)
})

test('only the two enabled switches replace the summary with directly accessible media rows', async t => {
  const original = globalThis.window
  globalThis.window = new EventTarget()
  t.mock.method(globalThis, 'fetch', async () => Response.json({ config: {}, presets: {} }))
  let state, tree, pane
  const form = { getSnapshot: () => state, subscribe: () => () => {} }
  const sections = ['image', 'audio', 'video']
  const render = (value, { locked = false, writable = true, status = 'ready' } = {}) => {
    state = { value, writable, status }
    return React.createElement(MultimodalSummary, {
      form, locked, t: key => key, tMedia: key => key, sections, openPane: next => { pane = next },
    })
  }
  await act(async () => { tree = create(render({ multimodalMenuEnabled: true, anythingDshProviders: false })) })
  t.after(() => {
    act(() => tree.unmount())
    if (original === undefined) delete globalThis.window
    else globalThis.window = original
  })
  assert.deepEqual(tree.root.findByProps({ role: 'status' }).children, ['menu.mediaDisabled'])
  assert.equal(globalThis.fetch.mock.callCount(), 0)
  const rows = () => tree.root.findAllByType('button')
  for (const multimodalMenuEnabled of [false, true]) {
    for (const multimodalMenuInlineEnabled of [false, true, undefined]) {
      await act(async () => tree.update(render({ multimodalMenuEnabled, multimodalMenuInlineEnabled })))
      if (!multimodalMenuEnabled || multimodalMenuInlineEnabled === false) {
        assert.equal(rows().length, 1)
        assert.equal(rows()[0].props['data-model-menu-pane'], 'chat-toolbox-multimodal')
        assert.equal(rows()[0].props.title, multimodalMenuEnabled ? sections.map(k => 'media.category.' + k).join(' / ') : 'menu.hidden')
        continue
      }
      assert.deepEqual(rows().map(row => row.props['data-model-menu-media']), sections)
      for (const row of rows()) {
        const kind = row.props['data-model-menu-media']
        row.props.onClick()
        assert.deepEqual(pane, { key: 'chat-toolbox-multimodal-' + kind, title: 'media.category.' + kind })
        assert.equal(row.props['data-model-menu-pane'], pane.key)
      }
    }
  }
  for (const guard of [{ writable: false }, { locked: true }, { status: 'loading' }]) {
    await act(async () => tree.update(render({ multimodalMenuEnabled: true }, guard)))
    assert.equal(rows().filter(row => row.props.disabled).length, sections.length)
  }
  await act(async () => tree.update(render({ multimodalMenuEnabled: true }, { status: 'error' })))
  assert.equal(rows()[0].props.title, 'unavailable')
  assert.ok(globalThis.fetch.mock.calls.every(call => !call.arguments[0].includes('dsh-models')))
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
  assert.deepEqual(pane, { key: 'chat-toolbox-multimodal', title: 'menu.multimodal' })
  const button = () => tree.root.findByProps({ role: 'switch' }).props
  const retry = () => tree.root.findAllByProps({ role: 'menuitem' }).find(b => b.children.includes('switchRetry')).props.onClick()
  const categories = () => tree.root.findAllByProps({ role: 'menuitem' }).map(row => row.props['data-model-menu-media']).filter(Boolean)
  act(() => tree.update(render()))
  assert.equal(tree.root.findByProps({ className: 'dsh-mr-setting-hint' }).props['aria-label'], 'menu.mediaHint')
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

test('only the first visit to an enabled media category loads its list, including after closing the menu', async t => {
  const original = globalThis.window
  globalThis.window = new EventTarget()
  const settings = reuse => ({ status: 'ready', writable: true, value: {
    tools: { multimodalMenuEnabled: true, anythingDshProviders: reuse },
  } })
  let snapshot = settings(false)
  const form = { getSnapshot: () => snapshot, subscribe: () => () => {} }
  const panes = new Map()
  const scope = new Context()
  const events = new Map()
  scope.provide('remote', { $on(name, handle) {
    events.set(name, handle)
    return () => events.delete(name)
  } })
  scope.provide('configForms', { get: () => form })
  scope.provide('locale', { bind: () => key => key })
  scope.provide('slots', {
    inject: (_, fn) => fn(),
    register(slot) { if (slot.name.endsWith('.pane')) panes.set(slot.key, slot.inject) },
  })
  const mount = scope.inject(['slots', 'configForms', 'locale'], ctx => mountMultimodalModelMenu(ctx, { sections: ['image'] }))
  await mount
  t.after(() => scope.fiber.dispose())
  const render = (key = 'chat-toolbox-multimodal') => React.createElement(MultimodalSwitch, panes.get(key)())
  const calls = []
  t.mock.method(globalThis, 'fetch', async url => {
    if (url.includes('dsh-models')) {
      calls.push(url)
      return Response.json({ ok: true, models: [{ id: 'render', protocol: 'openai-images' }] })
    }
    return Response.json({ config: { providers: [] }, dshProviders: [{ id: 'source', models: [] }] })
  })
  let tree
  t.after(() => {
    act(() => tree.unmount())
    if (original === undefined) delete globalThis.window
    else globalThis.window = original
  })
  await act(async () => { tree = create(render()) })
  assert.deepEqual(tree.root.findByProps({ role: 'status' }).children, ['menu.mediaDisabled'])
  assert.equal(globalThis.fetch.mock.callCount(), 0)
  snapshot = settings(true)
  await act(async () => tree.update(render()))
  assert.deepEqual(calls, [])
  await act(async () => tree.root.findByProps({ 'data-model-menu-media': 'image' }).props.onClick())
  assert.deepEqual(calls, ['/api/mo-image/dsh-models?kind=image&provider=source'])
  assert.equal(tree.root.findAllByType('dialog').length, 0)
  assert.equal(tree.root.findByProps({ 'data-dsh-media-picker': 'image' }).findAllByProps({ role: 'menuitemradio' }).length, 1)
  await act(async () => tree.update(null))
  const before = globalThis.fetch.mock.callCount()
  await act(async () => tree.update(render('chat-toolbox-multimodal-image')))
  assert.equal(tree.root.findAllByProps({ role: 'switch' }).length, 0)
  assert.equal(tree.root.findAllByProps({ role: 'menuitemradio' }).length, 1)
  assert.equal(globalThis.fetch.mock.callCount() - before, 0, 'reopening must reuse the list')
  await act(async () => events.get('settings/document-updated')('chat-toolbox'))
  assert.equal(calls.length, 1, 'toolbox settings do not change the provider directory')
  await act(async () => {
    events.get('settings/document-updated')('llm-pi-ai')
    events.get('llm/models-updated')('source')
  })
  assert.equal(calls.length, 2, 'coalesce simultaneous provider notifications')
  await act(async () => tree.update(null))
  await act(async () => events.get('credentials/reference-updated')())
  assert.equal(calls.length, 2, 'closed lists stay idle')
  await act(async () => tree.update(render()))
  await act(async () => tree.root.findByProps({ 'data-model-menu-media': 'image' }).props.onClick())
  assert.equal(calls.length, 3, 'new credentials invalidate the previous list')
  await act(async () => tree.update(null))
  await mount.dispose()
  assert.equal(events.size, 0)
})
