import test from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import renderer from 'react-test-renderer'
import { registerRetentionSettings, RetentionSettingsPage, settingsZh, useModelRoutes } from '../src/settings-page.js'
import { collectModelRoutes, ModelRouteSelect, parseModelRoute, SETTINGS_STYLES } from '../src/shared/settings-ui.js'
import { AdvisorPane, AdvisorSummary, createAdvisorStore } from '../src/advisor-model.js'
import { commonZh } from '../src/locale/toolbox.js'
import { SWITCHES } from '../src/config/domains.js'

const { act } = renderer
const h = React.createElement

function createTranslator(dict) {
  return (key, params = {}) => {
    let text = dict[key] ?? key
    for (const [k, v] of Object.entries(params)) text = text.replaceAll('{' + k + '}', String(v))
    return text
  }
}

function createStore(initial) {
  let state = initial
  const listeners = new Set()
  return {
    getSnapshot: () => state,
    subscribe(fn) { listeners.add(fn); return () => { listeners.delete(fn) } },
    set(next) { state = next; for (const fn of [...listeners]) fn() },
  }
}

function directoryState(groups) {
  return createStore({ current: { provider: 'test', model: 'm' }, groups })
}

const GROUPS = [
  { id: 'openai', models: [{ id: 'gpt-6', name: 'GPT-6' }, { id: 'gpt-6-mini', name: 'GPT-6 Mini' }] },
  { id: 'custom', models: [{ id: 'advisor-model', name: 'Advisor Model' }, { id: 'reviewer', name: 'Reviewer' }] },
]

test('parseModelRoute mirrors the Host route rules', () => {
  assert.deepEqual(parseModelRoute('custom/advisor-model'), { provider: 'custom', model: 'advisor-model' })
  assert.equal(parseModelRoute(''), undefined)
  assert.equal(parseModelRoute('custom/'), undefined)
  assert.equal(parseModelRoute('/model'), undefined)
  assert.equal(parseModelRoute(undefined), undefined)
})

test('collectModelRoutes mirrors the composer directory and deduplicates', () => {
  const store = directoryState([...GROUPS, { id: 'custom', models: [{ id: 'advisor-model', name: 'Duplicate' }] }])
  assert.deepEqual(collectModelRoutes({ store }), [
    { value: 'openai/gpt-6', label: 'GPT-6', provider: 'openai' },
    { value: 'openai/gpt-6-mini', label: 'GPT-6 Mini', provider: 'openai' },
    { value: 'custom/advisor-model', label: 'Advisor Model', provider: 'custom' },
    { value: 'custom/reviewer', label: 'Reviewer', provider: 'custom' },
  ])
  assert.deepEqual(collectModelRoutes({ store: directoryState([]) }), [])
  assert.deepEqual(collectModelRoutes(undefined), [])
})

test('ModelRouteSelect keeps follow-session and an unknown saved route visible', () => {
  const routes = collectModelRoutes({ store: directoryState(GROUPS) })
  let tree
  act(() => { tree = renderer.create(h(ModelRouteSelect, {
    inputId: 'advisor', value: 'legacy/custom-model', routes, followLabel: 'Follow session', disabled: false,
    describedById: 'hint', onChange() {},
  })) })
  const options = tree.root.findAllByType('option')
  assert.equal(options[0].props.value, '')
  assert.equal(options[0].children[0], 'Follow session')
  assert.equal(options.at(-1).props.value, 'legacy/custom-model')
  assert.equal(options.at(-1).props.disabled, true)
  assert.equal(tree.root.findAllByType('optgroup').length, 2)
  assert.equal(options.filter(o => o.props.value === 'custom/advisor-model').length, 1)
  act(() => tree.unmount())
})

test('settings model pickers share the same directory routes and save independently', async () => {
  const calls = []
  const formStore = createStore({ value: { advisorModel: '', reviewModel: 'custom/reviewer' }, status: 'ready', writable: true })
  const form = { getSnapshot: formStore.getSnapshot, subscribe: formStore.subscribe, async mutate(ops) { calls.push(ops); return true } }
  const store = directoryState(GROUPS)
  const sessions = { list: createStore({ ids: ['s-1'], byId: { 's-1': { id: 's-1', retainedBy: { mainView: 1 } } } }) }
  const modelDirectories = { directoryFor: id => { assert.equal(id, 's-1'); return { store } } }
  let tree
  await act(async () => {
    tree = renderer.create(h(RetentionSettingsPage, {
      form, t: createTranslator(settingsZh), sessions, modelDirectories,
    }))
  })
  const advisor = tree.root.findByProps({ id: 'dsh-mr-advisorModel' })
  const review = tree.root.findByProps({ id: 'dsh-mr-reviewModel' })
  const optionValues = select => select.findAllByType('option').map(option => option.props.value)
  assert.deepEqual(optionValues(advisor), optionValues(review))
  assert.equal(optionValues(advisor)[1], 'openai/gpt-6')
  assert.equal(advisor.props.value, '')
  assert.equal(review.props.value, 'custom/reviewer')
  await act(async () => { advisor.props.onChange({ target: { value: 'custom/advisor-model' } }) })
  assert.deepEqual(calls.at(-1), [{ op: 'set', path: ['advisorModel'], value: 'custom/advisor-model' }])
  await act(async () => { review.props.onChange({ target: { value: 'openai/gpt-6' } }) })
  assert.deepEqual(calls.at(-1), [{ op: 'set', path: ['reviewModel'], value: 'openai/gpt-6' }])
  act(() => tree.unmount())
})

test('advisor picker respects permissions, handles missing routes and retries a failed save without selecting a session model', async () => {
  const writes = [], opened = [], failed = []
  const state = createStore({ value: { advisorModel: 'gone/old', advisorSmartEnabled: true }, writable: false })
  const directory = directoryState([...GROUPS, ...GROUPS, null, { id: 'invalid', models: [{}, null] }])
  const pending = Promise.withResolvers()
  const store = createAdvisorStore({ ...state, async mutate(ops) {
    writes.push(ops)
    if (writes.length === 1) return pending.promise
    if (writes.length === 2) throw new Error('private')
    state.set({ value: { advisorModel: ops[0].value, advisorSmartEnabled: true } })
    return true
  } }, { store: directory, select: () => assert.fail('session model changed') })
  const t = createTranslator({ ...commonZh, ...settingsZh })
  const view = reportFailure => h(React.Fragment, null,
    h(AdvisorSummary, { store, t, openPane: pane => opened.push(pane) }), h(AdvisorPane, { store, t, reportFailure }))
  let tree
  act(() => { tree = renderer.create(view()) })
  const options = () => tree.root.findAllByProps({ role: 'menuitemradio' })
  const summary = () => tree.root.findByProps({ 'data-model-menu-pane': 'advisor-model' })
  const pick = () => tree.root.findByProps({ role: 'menuitemradio', title: 'Advisor Model' }).props.onClick()
  const hint = () => tree.root.findByProps({ className: 'dsh-mr-setting-hint' }).props['aria-label']
  assert.equal(summary().props.title, 'gone/old')
  summary().props.onClick()
  assert.deepEqual(opened, [{ key: 'advisor-model', title: commonZh['advisorModel.menuTitle'] }])
  assert.equal(options().length, 6)
  assert.ok(options().every(item => item.props.disabled))
  assert.equal(tree.root.findByProps({ role: 'status' }).children[0], settingsZh.readOnly)
  assert.equal(await store.select('custom/advisor-model'), false)
  assert.equal(writes.length, 0)
  act(() => state.set({ value: { advisorModel: 'gone/old' } }))
  assert.equal(hint(), commonZh['advisorModel.description'] + ' ' + settingsZh.advisorManualOnly)
  assert.ok(options()[1].props.disabled && options()[1].props['aria-checked'])
  assert.equal(await store.select('unknown/model'), false)
  act(() => { pick() })
  assert.ok(options().every(item => item.props.disabled))
  assert.equal(await store.select(''), false)
  await act(async () => pending.resolve(false))
  assert.equal(tree.root.findByProps({ role: 'alert' }).children[0], commonZh['advisorModel.saveFailed'])
  assert.equal(summary().props.title, 'gone/old')
  act(() => tree.update(view(text => failed.push(text))))
  await act(async () => { pick() })
  assert.deepEqual(failed, [commonZh['advisorModel.saveFailed']])
  await act(async () => { pick() })
  assert.deepEqual(writes[2], [{ op: 'set', path: ['advisorModel'], value: 'custom/advisor-model' }])
  assert.equal(summary().props.title, 'Advisor Model')
  assert.equal(hint(), commonZh['advisorModel.description'] + ' ' + settingsZh.advisorSmartOn)
  assert.equal(options().length, 5)
  act(() => { pick() })
  assert.equal(writes.length, 3)
  await act(async () => { options()[0].props.onClick() })
  assert.equal(summary().props.title, commonZh['advisorModel.followSession'])
  assert.equal(hint(), commonZh['advisorModel.description'] + ' ' + settingsZh.advisorPaused)
  assert.equal(directory.getSnapshot().current.model, 'm')
  act(() => tree.unmount())
  store.dispose()
  assert.equal(await store.select('custom/reviewer'), false)
})

test('switches persist separate opt-ins and communicate active modes, dependencies and a numeric call budget', async () => {
  const form = createStore({ value: {}, writable: true, status: 'ready' })
  const saved = []
  form.mutate = async ops => {
    const { path: [key], value } = ops[0]
    saved.push([key, value])
    form.set({ value: { ...form.getSnapshot().value, [key]: value }, writable: true, status: 'ready' })
    return true
  }
  let tree
  await act(async () => { tree = renderer.create(h(RetentionSettingsPage, { form, t: createTranslator(settingsZh) })) })
  const byId = key => tree.root.findByProps({ id: 'dsh-mr-' + key })
  const toggle = (key, checked) => act(async () => byId('all-' + key).props.onChange({ target: { checked } }))
  const hasHint = key => assert.ok(byId('advisorModel-hint').children.join('').includes(settingsZh[key]), key)
  const count = () => tree.root.findAllByProps({ id: 'dsh-mr-advisorMaxCalls' }).length
  hasHint('advisorManualOnly')
  assert.equal(count(), 0)
  act(() => byId('more-switches').props.onClick())
  for (const key of ['advisorSmartEnabled', 'advisorRequiredEnabled', 'advisorManualFeedbackEnabled']) {
    assert.equal(byId('all-' + key).props.checked, false)
  }
  for (const key of ['advisorDiffEnabled', 'advisorErrorsEnabled', 'advisorSourceEnabled', 'advisorUntrackedEnabled']) {
    assert.equal(byId('all-' + key).props.checked, false)
    await toggle(key, true)
    assert.deepEqual(saved.at(-1), [key, true])
    assert.ok(tree.root.findAllByProps({ role: 'status' }).some(node => node.children.join('').includes(settingsZh[key])))
    await toggle(key, false)
  }
  await toggle('advisorSmartEnabled', true)
  assert.equal(byId('advisorMaxCalls').props.value, 2)
  assert.deepEqual(byId('advisorMaxCalls').findAllByType('option').map(node => node.props.value), [1, 2, 3, 4, 5])
  hasHint('advisorPaused')
  await act(async () => byId('advisorModel').props.onChange({ target: { value: 'custom/reader' } }))
  hasHint('advisorSmartOn')
  await toggle('advisorRequiredEnabled', true)
  hasHint('advisorCombined')
  await toggle('advisorSmartEnabled', false)
  hasHint('advisorRequiredOn')
  await act(async () => byId('advisorMaxCalls').props.onChange({ target: { value: '1' } }))
  assert.deepEqual(saved.at(-1), ['advisorMaxCalls', 1])
  await toggle('advisorManualEnabled', false)
  assert.ok(byId('all-advisorManualFeedbackEnabled').props.disabled)
  assert.ok(!byId('all-advisorRequiredEnabled').props.disabled)
  await toggle('advisorContextEnabled', false)
  hasHint('advisorPaused')
  await toggle('advisorRequiredEnabled', false)
  hasHint('advisorOff')
  await toggle('advisorEnabled', false)
  assert.equal(count(), 0)
  assert.ok(byId('all-advisorSmartEnabled').props.disabled)
  assert.equal(tree.root.findAllByProps({ id: 'dsh-mr-advisorModel' }).length, 0)
  await toggle('advisorEnabled', true)
  assert.equal(byId('advisorModel').props.value, 'custom/reader')
  act(() => tree.unmount())
})

test('switch search includes group names, labels and hints and clearing restores expanded sections', async t => {
  const form = createStore({ value: {}, writable: true, status: 'ready' })
  let tree
  await act(async () => { tree = renderer.create(h(RetentionSettingsPage, { form, t: createTranslator(settingsZh) })) })
  t.after(() => act(() => tree.unmount()))
  act(() => tree.root.findByProps({ id: 'dsh-mr-more-switches' }).props.onClick())
  const dialog = tree.root.findByProps({ role: 'dialog' })
  assert.ok(dialog.findByProps({ id: 'dsh-mr-all-switches-title' }).findByProps({ className: 'dsh-mr-setting-hint' }))
  for (const row of dialog.findAllByProps({ className: 'dsh-mr-row-text' })) {
    const hint = row.findByProps({ className: 'dsh-mr-row-hint dsh-mr-sr-only' })
    assert.match(hint.props.className, /dsh-mr-sr-only/)
    assert.equal(row.findByProps({ className: 'dsh-mr-setting-hint' }).props['aria-label'], hint.children.join(''))
  }
  const groups = () => dialog.findAllByProps({ className: 'dct-switch-group' })
  const expanded = () => groups().map(g => g.props['aria-expanded'])
  const search = value => act(() => dialog.findByProps({ type: 'search' }).props.onChange({ target: { value } }))
  const keys = () => dialog.findAllByProps({ type: 'checkbox' }).map(node => node.props.id.slice('dsh-mr-all-'.length))
  assert.deepEqual(groups().map(g => g.props['data-count']), [7, 6, 9, 10, 15, 7, 4, 5])
  assert.deepEqual(keys().sort(), [...SWITCHES].sort())
  act(() => groups()[4].props.onClick())
  const before = expanded()
  assert.deepEqual(before, [true, false, false, false, true, false, false, false])
  search('  验收  ')
  assert.deepEqual(keys(), SWITCHES.filter(key => key.startsWith('acceptance')))
  assert.deepEqual(expanded(), [true])
  search('promptcraft')
  assert.deepEqual(keys(), ['enhancerEnabled'])
  search('在主菜单直接显示媒体模型')
  assert.deepEqual(keys(), ['multimodalMenuInlineEnabled'])
  search('输入框媒体功能选择')
  assert.deepEqual(keys(), ['composerMediaModeEnabled'])
  search('gh/GLAB')
  assert.deepEqual(keys(), ['reviewDiagnosticsEnabled'])
  search('non-existent-switch')
  assert.equal(keys().length, 0)
  assert.ok(JSON.stringify(tree.toJSON()).includes(settingsZh.switchEmpty))
  act(() => dialog.findByProps({ 'aria-label': settingsZh.switchClear }).props.onClick())
  assert.deepEqual(expanded(), before)
})

test('switch dependency hints preserve children, and a failed save can be retried without stale or duplicate writes', async t => {
  const form = createStore({ value: { advisorDiffEnabled: true, advisorContextEnabled: false }, writable: true, status: 'ready' })
  const writes = []
  let done, tree
  form.mutate = ops => {
    writes.push(ops)
    if (writes.length === 1) return new Promise(resolve => { done = resolve })
    if (writes.length === 2) throw Error('fixture private data')
    const { path: [key], value } = ops[0]
    form.set({ ...form.getSnapshot(), value: { ...form.getSnapshot().value, [key]: value } })
    return true
  }
  await act(async () => { tree = renderer.create(h(RetentionSettingsPage, { form, t: createTranslator(settingsZh) })) })
  t.after(() => act(() => tree.unmount()))
  act(() => tree.root.findByProps({ id: 'dsh-mr-more-switches' }).props.onClick())
  const dialog = tree.root.findByProps({ role: 'dialog' })
  const byKey = key => dialog.findByProps({ id: 'dsh-mr-all-' + key })
  const toggle = (key, checked) => byKey(key).props.onChange({ target: { checked } })
  const retry = () => dialog.findByProps({ id: 'dct-switch-retry' }).props.onClick()
  act(() => { toggle('modelMenuEnabled', false); toggle('modelMenuEnabled', false) })
  assert.equal(writes.length, 1)
  assert.ok(dialog.findByProps({ 'aria-busy': true }))
  assert.equal(byKey('modelMenuEnabled').props.checked, true)
  await act(async () => done(false))
  assert.ok(dialog.findByProps({ role: 'alert' }))
  assert.equal(byKey('modelMenuEnabled').props.checked, true)
  await act(async () => retry())
  assert.equal(JSON.stringify(tree.toJSON()).includes('fixture private data'), false)
  await act(async () => retry())
  assert.equal(writes.length, 3)
  for (const ops of writes) assert.deepEqual(ops, [{ op: 'set', path: ['modelMenuEnabled'], value: false }])
  assert.equal(byKey('modelMenuEnabled').props.checked, false)
  for (const key of ['effortSliderEnabled', 'modelLabelEnabled', 'agentTeamEnabled', 'multimodalMenuEnabled', 'multimodalMenuInlineEnabled', 'advisorModelMenuEnabled']) {
    assert.equal(byKey(key).props.disabled, true)
    assert.ok(byKey(key + '-hint').children.join('').includes(settingsZh.modelMenuEnabled))
  }
  assert.equal(byKey('modelLabelEnabled').props.checked, true)
  await act(async () => toggle('modelMenuEnabled', true))
  assert.equal(byKey('modelLabelEnabled').props.disabled, false)
  assert.equal(byKey('multimodalMenuInlineEnabled').props.checked, false)
  await act(async () => toggle('multimodalMenuInlineEnabled', true))
  assert.deepEqual(writes.at(-1), [{ op: 'set', path: ['multimodalMenuInlineEnabled'], value: true }])
  await act(async () => toggle('multimodalMenuEnabled', true))
  assert.equal(byKey('multimodalMenuInlineEnabled').props.checked, true)
  assert.equal(byKey('advisorDiffEnabled').props.disabled, false)
  await act(async () => toggle('advisorDiffEnabled', false))
  assert.equal(byKey('advisorDiffEnabled').props.disabled, true)
})

test('directory updates reach both selectors live', async () => {
  const formStore = createStore({ value: {}, status: 'ready', writable: true })
  const form = { getSnapshot: formStore.getSnapshot, subscribe: formStore.subscribe, async mutate() { return true } }
  const store = directoryState(GROUPS)
  const sessions = { list: createStore({ ids: ['s-1'], byId: { 's-1': { id: 's-1', retainedBy: { mainView: 1 } } } }) }
  const modelDirectories = { directoryFor: () => ({ store }) }
  let tree
  await act(async () => {
    tree = renderer.create(h(RetentionSettingsPage, { form, t: createTranslator(settingsZh), sessions, modelDirectories }))
  })

  assert.equal(tree.root.findAllByType('option').some(o => o.props.value === 'custom/reviewer'), true)
  await act(async () => { store.set({ current: { provider: 'new', model: 'latest' }, groups: [{ id: 'new', models: [{ id: 'latest', name: 'Latest' }] }] }) })
  assert.equal(tree.root.findAllByType('option').some(o => o.props.value === 'new/latest'), true)
  assert.equal(tree.root.findAllByType('option').some(o => o.props.value === 'custom/reviewer'), false)
  act(() => tree.unmount())
})

test('marked setting descriptions use hover, focus and click tooltips without losing accessible text', async () => {
  const previousWindow = globalThis.window
  const listeners = new Map()
  globalThis.window = {
    innerWidth: 800, innerHeight: 600,
    addEventListener(type, fn) { listeners.set(type, fn) },
    removeEventListener(type, fn) { if (listeners.get(type) === fn) listeners.delete(type) },
  }
  const form = createStore({ value: { advisorSmartEnabled: true, reviewEnabled: true }, writable: true, status: 'ready' })
  let tree
  try {
    await act(async () => {
      tree = renderer.create(h(RetentionSettingsPage, { form, t: createTranslator(settingsZh) }))
    })
    const hintIds = [
      'dsh-mr-slashMenuZh-card-hint', 'dsh-mr-maxMessages-hint', 'dsh-mr-maxRedo-hint',
      'dsh-mr-maxAgeDays-hint', 'dsh-mr-persist-hint', 'dsh-mr-pruneOnLimit-hint', 'dsh-mr-pruneOnStartup-hint',
      'dsh-mr-pruneIntervalMinutes-hint', 'dsh-mr-settings-summary', 'dsh-mr-features-hint', 'dsh-mr-advisorModel-hint',
      'dsh-mr-advisorMaxCalls-hint', 'dsh-mr-advisorTriggerPolicy-hint', 'dsh-mr-reviewModel-hint',
      'dsh-mr-translator-hint', 'dsh-mr-chatZh-card-hint', 'dsh-mr-chatZhTarget-hint',
    ]
    const icons = tree.root.findAllByProps({ className: 'dsh-mr-setting-hint' })
    for (const key of ['settingsDescription', 'diagnosticHint', 'chatZhDictHint']) {
      assert.ok(icons.some(icon => icon.props['aria-label'].includes(settingsZh[key])), key)
    }
    assert.equal(icons.length, hintIds.length + 3)
    for (const id of hintIds) {
      const hint = tree.root.findByProps({ id })
      assert.match(hint.props.className, /(?:^|\s)dsh-mr-sr-only(?:\s|$)/, id)
      assert.ok(icons.some(icon => icon.props['aria-label'] === hint.children.join('')), `${id} has a matching icon`)
      assert.equal(icons.find(icon => icon.props['aria-label'] === hint.children.join('')).props.type, 'button')
    }
    const tooltip = () => tree.root.findAll(node => node.type?.name === 'PortaledTooltip')
      .find(node => node.props.label === settingsZh.reviewModelHint)
    assert.equal(tooltip().props.position, null)

    const event = { currentTarget: { getBoundingClientRect: () => ({ left: 40, top: 80, bottom: 100, width: 20 }) } }
    const target = icons.find(icon => icon.props['aria-label'] === settingsZh.reviewModelHint)
    act(() => target.props.onMouseEnter(event))
    assert.equal(tooltip().props.position.left, 50)
    assert.equal(target.props['aria-describedby'], undefined)
    act(() => target.props.onMouseLeave())
    assert.equal(tooltip().props.position, null)
    act(() => target.props.onFocus(event))
    assert.equal(tooltip().props.position.left, 50)
    act(() => listeners.get('keydown')({ key: 'Escape' }))
    assert.equal(tooltip().props.position, null)
    act(() => target.props.onClick(event))
    assert.equal(tooltip().props.position.left, 50)
    act(() => target.props.onMouseLeave({ nativeEvent: { sourceCapabilities: { firesTouchEvents: true } } }))
    assert.equal(tooltip().props.position.left, 50)
    act(() => target.props.onBlur())
    assert.equal(tooltip().props.position, null)
  } finally {
    if (tree) act(() => tree.unmount())
    if (previousWindow === undefined) delete globalThis.window
    else globalThis.window = previousWindow
  }
})

test('settings stylesheet ships compact route-row rules', () => {
  assert.match(SETTINGS_STYLES, /\.dsh-mr-row-input \.dsh-mr-row-text\{flex:1 1 auto/)
  assert.match(SETTINGS_STYLES, /\.dsh-mr-route-select\{[^}]*width:100%/)
  assert.match(SETTINGS_STYLES, /@container \(max-width:420px\)/ )
})

test('settings section inject does not read undeclared services directly (blank page regression)', async () => {
  // A real Cordis context throws on `ctx.modelDirectories` without inject;
  // only `ctx.get(name)` may read an optional service safely.
  const { Context } = await import('@deepseek-ai/cordis')
  const root = new Context()
  const registered = []
  root.provide('slots', {
    [Symbol.for('cordis.tracker')]: { property: 'ctx' },
    inject(name, run) { return this.ctx.effect(run, name) },
    register(options) { registered.push(options); return () => {} },
    entries() { return [] },
  })
  root.provide('locale', { bind: () => key => key, resolveText: text => text })
  root.provide('sessions', { list: createStore({ ids: [], byId: {} }) })
  root.provide('uiWorkspace', {})
  const form = { getSnapshot: () => ({ value: {} }), subscribe: () => () => {}, async mutate() { return true } }
  let threw = null
  try { registerRetentionSettings(root, form) } catch (error) { threw = error }
  assert.equal(threw, null)
  await new Promise(resolve => setTimeout(resolve, 30))
  const section = registered.find(r => r.name === 'settings.section')
  assert.ok(section, 'settings section registered')
  let injected
  assert.doesNotThrow(() => { injected = section.inject() })
  assert.equal(typeof injected, 'object')
  assert.ok('form' in injected && 'sessions' in injected)
  await root.fiber.dispose()
})

test('useModelRoutes rebinds to the newly selected session catalog', async () => {
  const selection = createStore({ sessionId: 's-1' })
  const sessions = { list: createStore({ ids: ['s-1', 's-2'], byId: {
    's-1': { id: 's-1' }, 's-2': { id: 's-2' },
  } }) }
  const stores = {
    's-1': directoryState([{ id: 'openai', models: [{ id: 'gpt-6', name: 'GPT-6' }] }]),
    's-2': directoryState([{ id: 'custom', models: [{ id: 'reviewer', name: 'Reviewer' }] }]),
  }
  const modelDirectories = { directoryFor: id => ({ store: stores[id] }) }
  const seen = []
  function Probe() { seen.push(useModelRoutes(modelDirectories, sessions, { selection })); return null }
  let tree
  await act(async () => { tree = renderer.create(h(Probe)) })
  assert.deepEqual(seen.at(-1).map(route => route.value), ['openai/gpt-6'])
  await act(async () => { selection.set({ sessionId: 's-2' }) })
  assert.deepEqual(seen.at(-1).map(route => route.value), ['custom/reviewer'])
  await act(async () => { stores['s-2'].set({ groups: [{ id: 'custom', models: [{ id: 'new', name: 'New' }] }] }) })
  assert.deepEqual(seen.at(-1).map(route => route.value), ['custom/new'])
  act(() => tree.unmount())
})

test('useModelRoutes is empty when the directory is unavailable', async () => {
  const seen = []
  function Probe() { seen.push(useModelRoutes(undefined, undefined, undefined)); return null }
  await act(async () => { renderer.create(h(Probe)) })
  assert.deepEqual(seen.at(-1), [])
})
