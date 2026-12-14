import test from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import TestRenderer from 'react-test-renderer'
import { COMBINED_STYLES as styles } from '../../src/styles/stylesheet.js'
import { EnhancePromptButton } from '../../src/enhancer/client/composer/button.js'
import { createRulePickerController } from '../../src/enhancer/client/composer/rule-picker.js'
import { createRewriteController } from '../../src/enhancer/client/composer/rewrite.js'
import { createEnhanceShortcutController } from '../../src/enhancer/client/composer/enhance-shortcut.js'
import { ENHANCEMENT_LIMITS } from '../../src/enhancer/workflow.js'
import { zh } from '../../src/enhancer/client/locale.js'
import { copyFailureCode, enhancementFailureDetail } from '../../src/enhancer/client/composer/error-detail.js'
import { textOf } from '../fixtures/ui-fixtures.js'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
// react-test-renderer renders portals inline but commits them through the
// portal container's `children` array and requires a valid nodeType.
if (globalThis.document === undefined) globalThis.document = { body: { nodeType: 1, children: [], style: {}, createNodeMock: () => null } }
if (globalThis.document.listeners === undefined) globalThis.document.listeners = new Map()
if (globalThis.document.addEventListener === undefined) {
  globalThis.document.addEventListener = (type, listener) => { globalThis.document.listeners.set(type, listener) }
  globalThis.document.removeEventListener = type => { globalThis.document.listeners.delete(type) }
}
if (globalThis.document.getElementById === undefined) {
  globalThis.document.getElementById = () => ({ getBoundingClientRect: () => ({ width: 80, height: 28 }) })
}
if (globalThis.window === undefined) {
  globalThis.window = {
    innerWidth: 1024,
    listeners: new Map(),
    addEventListener(type, listener) { this.listeners.set(type, listener) },
    removeEventListener(type) { this.listeners.delete(type) },
  }
}

const { act } = TestRenderer
/** The DSH locale interpolates `{name}` placeholders in a template. */
const t = (key, params) => {
  const template = zh[key] ?? key
  return params === undefined
    ? template
    : template.replace(/\{(\w+)\}/gu, (match, name) => (name in params ? String(params[name]) : match))
}

function createHarness({ draft = '请改进这句话', sessionId = 's1' } = {}) {
  const state = {
    sessionId,
    input: { draft, draftRev: 1, phase: 'plain', claim: undefined, occurrences: [] },
    removed: false,
  }
  const actions = {
    insertText(text, { start, end }) {
      state.input.draft = state.input.draft.slice(0, start) + text + state.input.draft.slice(end)
      state.input.draftRev += 1
      return true
    },
    captureInsertion() { return { draftRev: state.input.draftRev } },
    persistDraft() {},
  }
  const listeners = new Set()
  // Each published config snapshot carries the current form value, matching
  // the real ConfigForm's external-store contract.
  let snapshot = { value: { activeProfile: 'default' } }
  const profileForm = {
    getSnapshot: () => snapshot,
    subscribe(listener) { listeners.add(listener); return () => { listeners.delete(listener) } },
  }
  const updateConfig = value => {
    snapshot = { ...snapshot, value: { ...snapshot.value, ...value } }
    for (const listener of [...listeners]) listener()
  }
  return {
    state, actions, profileForm, updateConfig,
    get snapshot() { return snapshot },
  }
}

function renderButton({ harness, enhance, useContextMenu, collectImages, collectDocuments, createNodeMock, ...extra }) {
  let renderer
  act(() => {
    renderer = TestRenderer.create(React.createElement(EnhancePromptButton, {
      sessionId: harness.state.sessionId,
      useSession: select => select(harness.state),
      useInput: select => select(harness.state.input),
      inputActions: harness.actions,
      enhance,
      profileForm: harness.profileForm,
      rulePicker: harness.rulePicker,
      useContextMenu: useContextMenu ?? (() => ({ getTriggerProps: () => () => ({}) })),
      t,
      collectImages,
      collectDocuments,
      ...extra,
    }), { createNodeMock })
  })
  return { renderer }
}

function findToast(root) {
  return root.findAll(node => typeof node.type === 'string' && String(node.props?.className ?? '').includes('dsh-pe-toast'))
}

function findMainButton(root) {
  return root.findAllByType('button')
    .find(button => String(button.props?.className ?? '').split(/\s+/)[0] === 'dsh-pe-button')
}

async function acceptAll(root) {
  await act(async () => { root.findByProps({ 'data-review': 'all' }).props.onClick() })
}

test('controls appear only for editable prose and clear an anchored picker without leaving a gap', () => {
  const harness = createHarness({ draft: '' })
  const picker = harness.rulePicker = createRulePickerController()
  const shortcut = createEnhanceShortcutController()
  const { renderer } = renderButton({ harness, enhanceShortcut: shortcut })
  const update = (draft, occurrences = []) => act(() => {
    Object.assign(harness.state.input, { draft, occurrences, draftRev: harness.state.input.draftRev + 1 })
    harness.updateConfig({})
  })
  const hidden = () => {
    assert.equal(findMainButton(renderer.root), undefined)
    assert.equal(renderer.root.findAllByProps({ className: 'dsh-pe-control' }).length, 0)
    assert.equal(renderer.root.findAllByProps({ 'data-dsh-pe-rule-trigger': 'true' }).length, 0)
    assert.equal(renderer.root.findAllByProps({ className: 'dsh-pe-disabled-anchor' }).length, 0)
    assert.equal(shortcut.trigger(), false)
  }
  try {
    hidden()
    update('  \n  ')
    hidden()
    update('/rewrite ')
    hidden()
    update('@file', [{ offset: 0, source: 'file', ref: 'file', clipboardText: '@file', label: 'file' }])
    hidden()
    update('改')
    assert.equal(findMainButton(renderer.root).props.disabled, false)
    const badge = renderer.root.findByProps({ 'data-dsh-pe-rule-trigger': 'true' })
    assert.equal(badge.findAllByType('svg').length, 0)
    assert.equal(textOf(badge), t('badgeDefault'))
    const currentTarget = { getBoundingClientRect: () => ({ left: 48, right: 63, top: 80, bottom: 95, width: 15 }) }
    act(() => badge.props.onFocus({ currentTarget }))
    assert.ok(textOf(renderer.root.findByProps({ role: 'tooltip' })).includes(t('switchRules')))
    act(() => badge.props.onClick({ currentTarget }))
    assert.equal(picker.getSnapshot().open, true)
    update('')
    hidden()
    assert.equal(picker.getSnapshot().open, false)
    assert.equal(renderer.root.findAllByProps({ role: 'tooltip' }).length, 0)
    update('重新输入')
    assert.ok(findMainButton(renderer.root))
    assert.equal(renderer.root.findAllByProps({ role: 'listbox' }).length, 0)
    assert.equal(renderer.root.findAllByProps({ 'data-dsh-pe-rule-trigger': 'true' }).length, 1)
  } finally { act(() => renderer.unmount()) }
})

test('unavailable enhancement still has a keyboard accessible explanation for a nonempty draft', () => {
  const harness = createHarness()
  harness.state.removed = true
  const { renderer } = renderButton({ harness })
  try {
    const disabled = findMainButton(renderer.root)
    assert.equal(disabled.props.disabled, true)
    assert.equal(disabled.props.onClick, undefined)
    const anchor = renderer.root.findByProps({ className: 'dsh-pe-disabled-anchor' })
    assert.equal(anchor.props.tabIndex, 0)
    act(() => anchor.props.onFocus({ currentTarget: { getBoundingClientRect: () => ({ left: 90, width: 16, top: 80, bottom: 96 }) } }))
    assert.equal(textOf(renderer.root.findByProps({ role: 'tooltip' })), t('unavailable'))
  } finally { act(() => renderer.unmount()) }
})

test('the rule shortcut opens a menu with no draft, then releases its keyboard listener', () => {
  const harness = createHarness({ draft: '' })
  const picker = harness.rulePicker = createRulePickerController()
  const { renderer } = renderButton({ harness })
  try {
    act(() => { assert.ok(picker.openFromShortcut()) })
    assert.equal(findMainButton(renderer.root), undefined)
    assert.equal(renderer.root.findAllByProps({ 'data-dsh-pe-rule-trigger': 'true' }).length, 0)
    assert.equal(renderer.root.findAllByProps({ role: 'listbox' }).length, 1)
    act(() => document.listeners.get('keydown')({ key: 'Escape', preventDefault() {}, stopPropagation() {} }))
    assert.equal(document.listeners.has('keydown'), false)
    assert.equal(renderer.root.findAllByProps({ role: 'listbox' }).length, 0)
  } finally { act(() => renderer.unmount()) }
  assert.equal(picker.openFromShortcut(), false)
})

test('the rule visibility preference hides and restores the badge without removing enhance', async () => {
  const harness = createHarness()
  const mutations = []
  harness.profileForm.mutate = async operations => {
    mutations.push(operations)
    for (const op of operations) harness.snapshot.value[op.path[0]] = op.value
    return true
  }
  const { renderer } = await renderButton({
    harness,
    enhance: async () => ({ ok: true, value: { text: 'x' } }),
  })
  const queryBadge = () => renderer.root.findAllByProps({ 'data-dsh-pe-rule-trigger': 'true' })
  assert.equal(queryBadge().length, 1, 'an absent preference inherits the visible default')

  await act(async () => { harness.updateConfig({ ruleBadgeVisible: false }) })
  assert.equal(queryBadge().length, 0, 'no empty trigger remains when the badge is hidden')
  assert.equal(renderer.root.findAllByProps({ className: 'dsh-pe-rule-corner' }).length, 0)
  assert.equal(renderer.root.findAllByProps({ className: 'dsh-pe-active-rule' }).length, 0)
  assert.ok(findMainButton(renderer.root), 'the enhancement button is unaffected')

  await act(async () => { harness.updateConfig({ ruleBadgeVisible: true }) })
  assert.equal(queryBadge().length, 1)
  await act(async () => { queryBadge()[0].props.onClick({ preventDefault() {}, stopPropagation() {} }) })
  assert.equal(renderer.root.findAllByProps({ role: 'listbox' }).length, 1)
  const legacy = renderer.root.findAllByType('button')
    .find(button => button.props.role === 'option' && textOf(button).includes(t('legacyProfile')))
  await act(async () => { legacy.props.onClick() })
  assert.deepEqual(mutations, [[{ op: 'set', path: ['activeProfile'], value: 'builtin:legacy' }]])
  assert.equal(harness.snapshot.value.activeProfile, 'builtin:legacy')
  await act(async () => { renderer.unmount() })
})

test('a successful enhancement applies the draft and shows a success toast with the undo button', async () => {
  const harness = createHarness()
  const calls = []
  const enhance = async request => {
    calls.push(request)
    return { ok: true, value: { text: '改进后的内容' } }
  }
  const { renderer } = await renderButton({ harness, enhance })

  await act(async () => {
    findMainButton(renderer.root).props.onClick()
  })
  assert.equal(calls.length, 1)
  assert.equal(calls[0].prompt, '请改进这句话')
  assert.equal(calls[0].sessionId, 's1')
  assert.equal(harness.state.input.draft, '请改进这句话')
  const review = renderer.root.findByProps({ role: 'dialog' })
  assert.ok(textOf(review).includes('请改进这句话'))
  assert.ok(textOf(review).includes('改进后的内容'))
  await acceptAll(renderer.root)
  assert.equal(harness.state.input.draft, '改进后的内容')

  // Success toast, undo affordance, and the button's undo styling.
  const toast = renderer.root.findAll(node => node.props?.role === 'status')
  assert.ok(toast.length >= 1)
  const successToast = toast.find(node => String(node.props.className).includes('dsh-pe-toast-success'))
  assert.ok(successToast)
  assert.match(textOf(successToast), new RegExp(t('applied')))
  const button = findMainButton(renderer.root)
  assert.equal(button.props['aria-label'], t('undo'))
  assert.ok(String(button.props.className).includes('dsh-pe-button--undo'))

  // The stylesheet drives the new state colors from theme tokens.
  assert.equal(renderer.root.findAllByType('style').length, 0)
  assert.ok(styles.includes('.dsh-pe-button--undo{color:var(--dsw-alias-state-success-primary,SeaGreen)}'))
  assert.ok(styles.includes('.dsh-pe-toast-success .dsh-pe-toast-icon{color:var(--dsw-alias-state-success-primary,SeaGreen)}'))
  // The toast is buttonless: it expires by itself.
  assert.equal(styles.includes('.dsh-pe-toast-close'), false)
  await act(async () => { renderer.unmount() })
})

test('undo restores the original draft and clears the success toast', async () => {
  const harness = createHarness()
  const { renderer } = await renderButton({
    harness,
    enhance: async () => ({ ok: true, value: { text: '改进后的内容' } }),
  })
  await act(async () => { findMainButton(renderer.root).props.onClick() })
  await acceptAll(renderer.root)
  assert.equal(harness.state.input.draft, '改进后的内容')
  const successToast = renderer.root.findAll(node => String(node.props?.className ?? '').includes('dsh-pe-toast-success'))
  assert.equal(successToast.length, 1)
  await act(async () => { findMainButton(renderer.root).props.onClick() })
  assert.equal(harness.state.input.draft, '请改进这句话')
  // The success toast promised an undo entry that no longer exists.
  assert.equal(renderer.root.findAll(node => String(node.props?.className ?? '').includes('dsh-pe-toast-success')).length, 0)
  await act(async () => { renderer.unmount() })
})

test('keyboard navigation and mixed decisions edit only confirmed paragraphs and undo them together', async () => {
  const original = '第一段\r\n保持\r\n第三段'
  const harness = createHarness({ draft: original })
  const enhanceShortcut = createEnhanceShortcutController()
  const { renderer } = renderButton({
    harness, enhanceShortcut,
    enhance: async () => ({ ok: true, value: { text: '甲\r\n保持\r\n丙' } }),
  })
  try {
    await act(async () => { assert.equal(enhanceShortcut.trigger(), true) })
    const selected = () => renderer.root.findByProps({ 'data-review': 'selected' })
    const accept = renderer.root.findAllByProps({ 'data-choice': 'accept' })
    const reject = renderer.root.findAllByProps({ 'data-choice': 'reject' })
    assert.equal(accept.length, 2)
    assert.equal(reject.length, 2)
    assert.equal(selected().props.disabled, true)
    const focused = []
    const choices = [reject[0], accept[0], reject[1], accept[1]].map((button, i) => ({
      dataset: { choice: button.props['data-choice'] }, focus() { focused.push(i) },
    }))
    const navigate = renderer.root.findByProps({ className: 'dsh-pe-diff' }).props.onKeyDown
    const key = (index, name) => navigate({
      key: name, target: choices[index], currentTarget: { querySelectorAll: () => choices },
      preventDefault() {}, stopPropagation() {},
    })
    key(1, 'ArrowDown')
    key(3, 'ArrowLeft')
    assert.deepEqual(focused, [3, 2])
    act(() => { accept[0].props.onClick(); accept[1].props.onClick(); reject[1].props.onClick() })
    assert.equal(accept[0].props['aria-pressed'], true)
    assert.equal(reject[1].props['aria-pressed'], true)
    assert.equal(accept[1].props['aria-pressed'], false)
    assert.equal(selected().props.disabled, false)
    assert.equal(textOf(selected()), t('diffApply', { n: 1 }))
    assert.equal(harness.state.input.draft, original)
    act(() => selected().props.onClick())
    assert.equal(harness.state.input.draft, '甲\r\n保持\r\n第三段')
    assert.equal(renderer.root.findAllByProps({ role: 'dialog' }).length, 0)
    act(() => { assert.equal(enhanceShortcut.trigger(), true) })
    assert.equal(harness.state.input.draft, original)
  } finally { act(() => renderer.unmount()) }
  assert.equal(enhanceShortcut.trigger(), false)
})

test('Escape abandons a pending review, and confirmation rechecks the live revision', async () => {
  const harness = createHarness()
  const { renderer } = renderButton({ harness, enhance: async () => ({ ok: true, value: { text: '候选稿' } }) })
  try {
    const start = () => act(async () => { findMainButton(renderer.root).props.onClick() })
    await start()
    act(() => window.listeners.get('keydown')({ key: 'Escape', preventDefault() {}, stopImmediatePropagation() {} }))
    assert.equal(harness.state.input.draftRev, 1)
    assert.equal(document.body.style.overflow, undefined)
    assert.equal(renderer.root.findAllByProps({ role: 'dialog' }).length, 0)
    await start()
    harness.state.input.draftRev++
    await acceptAll(renderer.root)
    assert.equal(harness.state.input.draft, '请改进这句话')
    assert.equal(harness.state.input.draftRev, 2)
    assert.equal(textOf(findToast(renderer.root)[0]), t('conflict'))
  } finally { act(() => renderer.unmount()) }
})

test('a hidden composer defers its review portal until its own session is visible', async () => {
  const harness = createHarness()
  const previous = globalThis.ResizeObserver
  let notify, disconnected = false, visible = true, release
  const anchor = { getBoundingClientRect: () => ({ width: visible ? 32 : 0, height: visible ? 32 : 0 }) }
  globalThis.ResizeObserver = class {
    constructor(listener) { notify = listener }
    observe(node) { assert.equal(node, anchor) }
    disconnect() { disconnected = true }
  }
  const { renderer } = renderButton({
    harness, createNodeMock: node => node.props.className === 'dsh-pe-owner-anchor' ? anchor : null,
    enhance: () => new Promise(resolve => { release = resolve }),
  })
  try {
    await act(async () => { findMainButton(renderer.root).props.onClick() })
    visible = false
    await act(async () => { release({ ok: true, value: { text: '仅本会话可见' } }) })
    assert.equal(renderer.root.findAllByProps({ role: 'dialog' }).length, 0)
    visible = true
    act(() => notify())
    assert.ok(textOf(renderer.root.findByProps({ role: 'dialog' })).includes('仅本会话可见'))
    assert.equal(harness.state.input.draftRev, 1)
  } finally {
    act(() => renderer.unmount())
    if (previous === undefined) delete globalThis.ResizeObserver
    else globalThis.ResizeObserver = previous
  }
  assert.equal(disconnected, true)
})

test('/rewrite, button and shortcut share cancellation, stale-response protection, review and undo', async () => {
  const original = '/rewrite 正文'
  const harness = createHarness({ draft: original })
  const enhanceShortcut = createEnhanceShortcutController()
  const facade = { state: { getSnapshot: () => harness.state.input }, actions: harness.actions }
  const calls = []
  const rewrite = createRewriteController({
    t, profileForm: harness.profileForm, inputFor: () => facade,
    enhance: (request, signal) => new Promise(resolve => { calls.push({ request, signal, resolve }) }),
  })
  const { renderer } = renderButton({ harness, rewrite, enhanceShortcut })
  const enter = () => act(async () => { assert.equal(await rewrite.matchEnter(harness.state, original), 'handled') })
  try {
    await enter()
    assert.equal(calls[0].request.prompt, '正文')
    assert.equal(findMainButton(renderer.root).props['aria-label'], t('cancel'))
    await act(async () => { findMainButton(renderer.root).props.onClick() })
    assert.equal(calls[0].signal.aborted, true)
    await enter()
    await act(async () => { calls[0].resolve({ ok: true, value: { text: '失效的结果' } }) })
    assert.equal(renderer.root.findAllByProps({ role: 'dialog' }).length, 0)
    assert.equal(findMainButton(renderer.root).props['aria-busy'], true)
    await act(async () => { calls[1].resolve({ ok: true, value: { text: '新结果' } }) })
    assert.equal(harness.state.input.draft, original)
    await acceptAll(renderer.root)
    assert.equal(harness.state.input.draft, '新结果')
    assert.equal(findMainButton(renderer.root).props['aria-label'], t('undo'))
    act(() => { assert.equal(enhanceShortcut.trigger(), true) })
    assert.equal(harness.state.input.draft, original)
  } finally { act(() => renderer.unmount()) }
})

test('attachment timeout and slow-model progress stay cancellable even when providers ignore abort', async context => {
  context.mock.timers.enable({ apis: ['setTimeout'] })
  const harness = createHarness()
  harness.state.input.attachmentIds = ['sample']
  let materialSignal, modelSignal
  const { renderer } = renderButton({
    harness,
    collectImages: (_ids, signal) => { materialSignal = signal; return new Promise(() => {}) },
    enhance: (_request, signal) => { modelSignal = signal; return new Promise(() => {}) },
  })
  const progress = () => textOf(renderer.root.findByProps({ className: 'dsh-pe-progress' }))
  try {
    await act(async () => { findMainButton(renderer.root).props.onClick() })
    assert.equal(progress(), t('progressMaterial'))
    await act(async () => { context.mock.timers.tick(ENHANCEMENT_LIMITS.material) })
    assert.equal(materialSignal.aborted, true)
    assert.equal(modelSignal, undefined)
    assert.equal(textOf(findToast(renderer.root)[0]), t('error.timeout'))
    harness.state.input.attachmentIds = []
    await act(async () => { findMainButton(renderer.root).props.onClick() })
    assert.equal(progress(), t('progressModel'))
    act(() => { context.mock.timers.tick(ENHANCEMENT_LIMITS.slow) })
    assert.equal(progress(), t('progressSlow'))
    await act(async () => { window.listeners.get('keydown')({ key: 'Escape', preventDefault() {}, stopPropagation() {} }) })
    assert.equal(modelSignal.aborted, true)
    assert.equal(findMainButton(renderer.root).props['aria-busy'], false)
    assert.equal(harness.state.input.draftRev, 1)
  } finally { act(() => renderer.unmount()) }
})

test('the rule picker has one settings row and leaves Enter on that row to the native button', async () => {
  const harness = createHarness()
  const picker = harness.rulePicker = createRulePickerController()
  let opens = 0
  const { renderer } = renderButton({ harness, openSettings: () => { opens++; return true } })
  try {
    act(() => { picker.openFromShortcut() })
    const footer = renderer.root.findByProps({ className: 'dsh-pe-rule-actions' })
    const buttons = footer.findAllByType('button')
    assert.equal(buttons.length, 1)
    assert.equal(buttons[0].props['data-pe-settings'], 'open')
    assert.equal(textOf(buttons[0]), t('settingsRow'))
    assert.equal(renderer.root.findAllByProps({ 'data-pe-settings': 'configure' }).length, 0)
    act(() => document.listeners.get('keydown')({
      key: 'Enter', target: { closest: selector => selector === '[data-pe-settings]' },
      preventDefault: () => assert.fail('settings must not activate the highlighted rule'),
    }))
    assert.equal(picker.getSnapshot().open, true)
    await act(async () => { await buttons[0].props.onClick() })
    assert.equal(opens, 1)
    assert.equal(picker.getSnapshot().open, false)
  } finally { act(() => renderer.unmount()) }
})

test('shortcut hints reflect the current binding and the popover explains a foreign settings shell', async () => {
  const harness = createHarness()
  const catalog = [{ id: 'prompt-enhancer.enhance', keys: ['Ctrl', '+', 'Shift', '+', 'P'] }]
  let attempts = 0
  const { renderer } = renderButton({
    harness, shortcuts: { catalog: { getSnapshot: () => catalog } },
    openSettings: async () => {
      if (++attempts === 1) throw Object.assign(new Error(), { code: 'foreign-shell' })
      return attempts > 2
    },
  })
  try {
    const button = findMainButton(renderer.root)
    act(() => button.props.onFocus({ currentTarget: { getBoundingClientRect: () => ({ left: 90, width: 16, top: 80, bottom: 96 }) } }))
    assert.ok(textOf(renderer.root.findByProps({ role: 'tooltip' })).includes('Ctrl+Shift+P'))
    act(() => harness.updateConfig({ enhanceShortcutEnabled: false, activeProfile: 'custom-1' }))
    assert.equal(textOf(renderer.root.findByProps({ role: 'tooltip' })), t('enhance'))
    act(() => { button.props.onBlur(); renderer.root.findByProps({ 'data-dsh-pe-rule-trigger': 'true' }).props.onClick() })
    const settings = renderer.root.findByProps({ 'data-pe-settings': 'open' })
    await act(async () => { await settings.props.onClick() })
    assert.equal(textOf(renderer.root.findByProps({ role: 'alert' })), t('foreignShell'))
    await act(async () => { await settings.props.onClick() })
    assert.equal(textOf(renderer.root.findByProps({ role: 'alert' })), t('openFailed'))
    await act(async () => { await settings.props.onClick() })
    assert.equal(attempts, 3)
    assert.equal(renderer.root.findAllByProps({ role: 'dialog' }).length, 0)
  } finally { act(() => renderer.unmount()) }
})

test('a business error maps to a stable key and renders an error toast', async () => {
  const { renderer } = await renderButton({
    harness: createHarness(),
    enhance: async () => ({ ok: false, error: { code: 'promptEnhancer/timeout' } }),
  })
  await act(async () => { findMainButton(renderer.root).props.onClick() })
  const errorToast = renderer.root.findAll(node => node.props?.role === 'alert')
    .find(node => String(node.props.className).includes('dsh-pe-toast-error'))
  assert.ok(errorToast)
  assert.match(textOf(errorToast), new RegExp(t('error.timeout')))
  assert.equal(findMainButton(renderer.root).props['aria-label'], t('enhance'))
  await act(async () => { renderer.unmount() })
})

test('a rejected request surfaces the generic failure key without provider details', async () => {
  const { renderer } = await renderButton({
    harness: createHarness(),
    enhance: async () => { throw new Error('AUTH secret-account provider detail') },
  })
  await act(async () => { findMainButton(renderer.root).props.onClick() })
  const toast = findToast(renderer.root)[0]
  assert.match(textOf(toast), new RegExp(t('error.failed')))
  assert.equal(textOf(toast).includes('secret-account'), false)
  await act(async () => { renderer.unmount() })
})

test('error details expose only the stable code and can be expanded and copied', async () => {
  const copied = []
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { clipboard: { writeText: async code => { copied.push(code) } } },
  })
  const { renderer } = await renderButton({
    harness: createHarness(),
    enhance: async () => ({
      ok: false,
      error: { code: 'promptEnhancer/timeout', message: 'https://account.example/internal?token=secret' },
    }),
  })
  await act(async () => { findMainButton(renderer.root).props.onClick() })
  const toggle = renderer.root.findByProps({ className: 'dsh-pe-toast-text dsh-pe-toast-toggle' })
  assert.equal(toggle.props['aria-expanded'], false)
  assert.equal(findToast(renderer.root).some(node => String(node.props.className).includes('is-expanded')), false)

  await act(async () => { toggle.props.onClick() })
  assert.equal(toggle.props['aria-expanded'], true)
  const expanded = findToast(renderer.root).find(node => String(node.props.className).includes('is-expanded'))
  assert.ok(expanded)
  assert.match(textOf(expanded), /promptEnhancer\/timeout/u)
  assert.ok(textOf(expanded).includes(t('errorDetailHint')))
  assert.equal(textOf(expanded).includes('account.example'), false)
  assert.equal(textOf(expanded).includes('token=secret'), false)

  await act(async () => {
    renderer.root.findByProps({ className: 'dsh-pe-toast-copy' }).props.onClick()
    await Promise.resolve()
  })
  assert.deepEqual(copied, ['promptEnhancer/timeout'])
  assert.ok(findToast(renderer.root).some(node => textOf(node).includes(t('errorCodeCopied'))))
  await act(async () => { renderer.unmount() })
  delete globalThis.navigator
})

test('failure codes are allow-listed and clipboard absence is reported as false', async () => {
  const detail = enhancementFailureDetail({ code: 'promptEnhancer/timeout' }, 'visible', t)
  assert.equal(detail.code, 'promptEnhancer/timeout')
  for (const error of [
    undefined,
    {},
    { code: 'provider/raw-secret' },
    { code: 'promptEnhancer/timeout?message=secret' },
    { code: 42 },
  ]) {
    assert.equal(enhancementFailureDetail(error, 'visible', t).code, 'promptEnhancer/failed')
  }
  assert.equal(await copyFailureCode('promptEnhancer/failed'), false)
  assert.equal(await copyFailureCode('promptEnhancer/failed', {}), false)
  await assert.rejects(copyFailureCode('promptEnhancer/failed', {
    writeText: async () => { throw new Error('denied') },
  }), /denied/u)
})

test('clicking while busy aborts the in-flight request', async () => {
  const harness = createHarness()
  let aborted = false
  const enhance = (_request, signal) => new Promise((_resolve, reject) => {
    signal.addEventListener('abort', () => {
      aborted = true
      reject(new DOMException('Aborted', 'AbortError'))
    })
  })
  const { renderer } = await renderButton({ harness, enhance })
  await act(async () => { findMainButton(renderer.root).props.onClick() })
  assert.equal(findMainButton(renderer.root).props['aria-label'], t('cancel'))
  assert.ok(String(findMainButton(renderer.root).props.className).includes('dsh-pe-button--busy'))
  const corner = renderer.root.findByProps({ className: 'dsh-pe-rule-corner' })
  assert.equal(corner.findByProps({ className: 'dsh-pe-disabled-anchor' }).props.tabIndex, 0)
  assert.equal(corner.findByType('button').props.disabled, true)
  await act(async () => { findMainButton(renderer.root).props.onClick() })
  assert.equal(aborted, true)
  assert.equal(findMainButton(renderer.root).props['aria-label'], t('enhance'))
  // Cancelling reports itself instead of failing silently.
  const infoToast = renderer.root.findAll(node => String(node.props?.className ?? '').includes('dsh-pe-toast-info'))
  assert.equal(infoToast.length, 1)
  assert.match(textOf(infoToast[0]), new RegExp(t('cancelled')))
  await act(async () => { renderer.unmount() })
})

test('the composer button shows a delayed tooltip and hides it on scroll', async () => {
  const { renderer } = await renderButton({
    harness: createHarness(),
    enhance: async () => ({ ok: true, value: { text: 'x' } }),
  })
  const button = () => findMainButton(renderer.root)
  const rect = { left: 100, top: 50, bottom: 70, width: 20, height: 20 }
  await act(async () => {
    button().props.onFocus({ currentTarget: { getBoundingClientRect: () => rect } })
  })
  assert.equal(renderer.root.findAll(node => node.props?.role === 'tooltip').length, 1)
  // A scroll under the anchor hides the stale tooltip.
  await act(async () => { globalThis.window.listeners.get('scroll')() })
  assert.equal(renderer.root.findAll(node => node.props?.role === 'tooltip').length, 0)
  // Hover opens it after the 400ms delay, and leaving hides it again.
  await act(async () => {
    button().props.onMouseEnter({ currentTarget: { getBoundingClientRect: () => rect } })
    await new Promise(resolve => setTimeout(resolve, 450))
  })
  assert.equal(renderer.root.findAll(node => node.props?.role === 'tooltip').length, 1)
  await act(async () => { button().props.onMouseLeave() })
  assert.equal(renderer.root.findAll(node => node.props?.role === 'tooltip').length, 0)
  await act(async () => { renderer.unmount() })
})

test('the badge and menu share profile rows and one form subscription until the config changes', () => {
  const harness = createHarness()
  const { subscribe } = harness.profileForm
  let reads = 0, subscriptions = 0
  harness.profileForm.subscribe = listener => { subscriptions++; return subscribe(listener) }
  harness.updateConfig({ activeProfile: 'rule', profiles: [{ id: 'rule', get name() { reads++; return 'First' } }] })
  const { renderer } = renderButton({ harness })
  try {
    const badge = () => renderer.root.findByProps({ 'data-dsh-pe-rule-trigger': 'true' })
    assert.ok(textOf(badge()).includes('F'))
    const initial = reads
    act(() => badge().props.onClick({}))
    assert.equal(renderer.root.findAllByProps({ role: 'option' }).length, 5)
    assert.deepEqual([reads, subscriptions], [initial, 1])
    act(() => harness.updateConfig({ profiles: [{ id: 'rule', name: 'Second' }] }))
    assert.ok(textOf(badge()).includes('S'))
    assert.match(textOf(renderer.root.findByProps({ role: 'listbox' })), /Second/)
  } finally { act(() => renderer.unmount()) }
})

test('the context menu target resolves the current profile at gesture time', async () => {
  let resolveTarget
  const useContextMenu = () => ({
    getTriggerProps(resolver) {
      resolveTarget = resolver
      return () => ({})
    },
  })
  const harness = createHarness()
  harness.snapshot.value = { activeProfile: 'custom-1' }
  const { renderer } = await renderButton({
    harness,
    enhance: async () => ({ ok: true, value: { text: 'x' } }),
    useContextMenu,
  })
  assert.deepEqual(resolveTarget(), { kind: 'prompt-enhancer.button', value: { profileId: 'custom-1' } })
  await act(async () => { renderer.unmount() })
})

test('the rule badge opens a keyboard-navigable picker that persists the chosen built-in', async () => {
  const harness = createHarness()
  const mutations = []
  harness.profileForm.mutate = async operations => {
    mutations.push(operations)
    for (const op of operations) harness.snapshot.value[op.path[0]] = op.value
    return true
  }
  const { renderer } = await renderButton({
    harness,
    enhance: async () => ({ ok: true, value: { text: 'x' } }),
  })
  const badge = renderer.root.findByProps({ 'data-dsh-pe-rule-trigger': 'true' })
  assert.equal(textOf(badge), t('badgeDefault'))
  await act(async () => { badge.props.onClick({ preventDefault() {}, stopPropagation() {} }) })
  assert.equal(renderer.root.findAllByProps({ role: 'listbox' }).length, 1)
  const options = renderer.root.findAllByType('button').filter(button => button.props.role === 'option')
  assert.equal(options.length, 4)
  assert.match(textOf(options[1]), new RegExp(t('legacyProfile')))

  const picker = renderer.root.findAll(node => node.props?.className === 'dsh-pe-rule-picker')[0]
  assert.ok(picker)
  const keydown = () => globalThis.document.listeners.get('keydown')
  assert.equal(typeof keydown(), 'function')
  await act(async () => {
    keydown()({ key: 'ArrowDown', preventDefault() {}, stopPropagation() {} })
  })
  await act(async () => {
    keydown()({ key: 'Enter', preventDefault() {}, stopPropagation() {} })
  })
  assert.equal(harness.snapshot.value.activeProfile, 'builtin:legacy')
  assert.deepEqual(mutations[0], [{ op: 'set', path: ['activeProfile'], value: 'builtin:legacy' }])
  await act(async () => { renderer.unmount() })
})

test('a refused write-back reports a conflict instead of claiming success', async () => {
  const harness = createHarness()
  harness.actions.insertText = () => false
  const { renderer } = await renderButton({
    harness,
    enhance: async () => ({ ok: true, value: { text: '改进后的内容' } }),
  })
  await act(async () => { findMainButton(renderer.root).props.onClick() })
  await acceptAll(renderer.root)
  assert.match(textOf(findToast(renderer.root)[0]), new RegExp(t('conflict')))
  await act(async () => { renderer.unmount() })
})

test('composer images ride the request and a context summary joins the success toast', async () => {
  const harness = createHarness()
  harness.state.input.attachmentIds = ['img-1', 'img-2']
  const collected = []
  const enhance = async request => {
    collected.push(request)
    return {
      ok: true,
      value: {
        text: '改进后的内容',
        notes: {
          historyMessages: 5,
          files: [
            { label: 'a.ts', chars: 42, truncated: true },
            { label: 'missing.ts', chars: 0, truncated: false, reason: 'not-found' },
            { label: 'b.ts', chars: 0, truncated: false, reason: 'not-found' },
          ],
          images: { read: 1, skipped: 0 },
        },
      },
    }
  }
  const { renderer } = await renderButton({
    harness,
    enhance,
    collectImages: async (ids, signal) => {
      collected.push({ ids, signal })
      return ids.length > 1
        ? [{ type: 'image', mediaType: 'image/png', data: 'AAAA' }]
        : []
    },
  })
  await act(async () => { findMainButton(renderer.root).props.onClick() })
  assert.equal(collected[0].ids.length, 2)
  assert.equal(collected[1].attachments.length, 1)
  assert.equal(collected[1].attachments[0].mediaType, 'image/png')
  await acceptAll(renderer.root)

  const successToast = renderer.root.findAll(node => String(node.props?.className ?? '').includes('dsh-pe-toast-success'))[0]
  const text = textOf(successToast)
  assert.match(text, new RegExp(t('applied')))
  assert.match(text, new RegExp(t('contextFiles', { n: 1 })))
  assert.match(text, new RegExp(t('contextHistory', { n: 5 })))
  assert.match(text, new RegExp(t('contextImages', { n: 1 })))
  assert.match(text, new RegExp(t('contextTruncated', { label: 'a.ts', n: 42 })))
  assert.match(text, new RegExp(t('contextMissing', { label: 'missing.ts', reason: t('contextReason.not-found') })))
  assert.match(text, new RegExp(t('contextReason.not-found')))
  // Two listed problems cap the line; the third collapses into a count.
  assert.match(text, new RegExp(t('contextMore', { n: 1 })))
  await act(async () => { renderer.unmount() })
})

test('the context switch decides whether the composer images are collected at all', async () => {
  const harness = createHarness()
  harness.state.input.attachmentIds = ['img-1']
  harness.snapshot.value = { activeProfile: 'default', referenceImages: false }
  let called = false
  const requests = []
  const enhance = async request => {
    requests.push(request)
    return { ok: true, value: { text: '改进后的内容' } }
  }
  const { renderer } = await renderButton({
    harness,
    enhance,
    collectImages: () => { called = true; return [] },
  })
  await act(async () => { findMainButton(renderer.root).props.onClick() })
  assert.equal(called, false)
  assert.equal(requests[0].attachments, undefined)
  // An old master field must not suppress the default-on image source.
  harness.snapshot.value = { activeProfile: 'default', contextEnabled: false }
  const enabled = await renderButton({
    harness,
    enhance,
    collectImages: () => { called = true; return [{ type: 'image', mediaType: 'image/png', data: 'AAAA' }] },
  })
  await act(async () => { findMainButton(enabled.renderer.root).props.onClick() })
  assert.equal(called, true)
  assert.equal(requests[1].attachments.length, 1)
  await act(async () => { enabled.renderer.unmount() })
  called = false

  // With the switch unknown (still loading), the collector still runs and the
  // Host owns the decision.
  harness.snapshot.value = { activeProfile: 'default' }
  const second = await renderButton({
    harness,
    enhance,
    collectImages: () => { called = true; return [{ type: 'image', mediaType: 'image/png', data: 'AAAA' }] },
  })
  await act(async () => { findMainButton(second.renderer.root).props.onClick() })
  assert.equal(called, true)
  await act(async () => { renderer.unmount() })
  await act(async () => { second.renderer.unmount() })
})

test('composer documents follow the file switch and ride only when collected', async () => {
  const harness = createHarness()
  harness.state.input.attachmentIds = ['doc-1', 'doc-2']
  const requests = []
  let collectCalls = 0
  let collectedLimit
  const enhance = async request => {
    requests.push(request)
    return { ok: true, value: { text: '改进后的内容' } }
  }
  const collectDocuments = async (_ids, _signal, maxChars) => {
    collectCalls += 1
    collectedLimit = maxChars
    return { documents: [{ name: 'notes.txt', text: 'document facts' }], skipped: 1 }
  }
  const { renderer } = await renderButton({ harness, enhance, collectDocuments })
  await act(async () => { findMainButton(renderer.root).props.onClick() })
  assert.equal(collectCalls, 1)
  assert.equal(collectedLimit, undefined)
  assert.deepEqual(requests[0].documents, [{ name: 'notes.txt', text: 'document facts' }])
  assert.equal(requests[0].documentSkipped, 1)
  await act(async () => { renderer.unmount() })

  const offHarness = createHarness()
  offHarness.state.input.attachmentIds = ['doc-1']
  offHarness.snapshot.value = { activeProfile: 'default', referenceFiles: false }
  const off = await renderButton({ harness: offHarness, enhance, collectDocuments })
  await act(async () => { findMainButton(off.renderer.root).props.onClick() })
  assert.equal(collectCalls, 1, 'no file read when the file switch is off')
  assert.equal(requests[1].documents, undefined)
  assert.equal(requests[1].documentSkipped, undefined)
  await act(async () => { off.renderer.unmount() })

  const sizedHarness = createHarness()
  sizedHarness.state.input.attachmentIds = ['doc-1']
  sizedHarness.snapshot.value = { activeProfile: 'default', documentMaxChars: 20000 }
  const sized = await renderButton({ harness: sizedHarness, enhance, collectDocuments })
  await act(async () => { findMainButton(sized.renderer.root).props.onClick() })
  assert.equal(collectedLimit, 20000)
  await act(async () => { sized.renderer.unmount() })
})

test('an empty context report leaves the success toast exactly as it was', async () => {
  const harness = createHarness()
  const { renderer } = await renderButton({
    harness,
    enhance: async () => ({ ok: true, value: { text: '改进后的内容', notes: { historyMessages: 0, files: [], images: { read: 0, skipped: 0 }, documents: { read: 0, skipped: 0, truncated: [] } } } }),
  })
  await act(async () => { findMainButton(renderer.root).props.onClick() })
  await acceptAll(renderer.root)
  const toast = renderer.root.findAll(node => String(node.props?.className ?? '').includes('dsh-pe-toast-success'))[0]
  assert.equal(textOf(toast).trim(), t('applied'))
  await act(async () => { renderer.unmount() })
})
