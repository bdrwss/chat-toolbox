import test from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import TestRenderer from 'react-test-renderer'
import { COMBINED_STYLES as styles } from '../../src/client/stylesheet.js'
import { EnhancePromptButton } from '../../src/enhancer/client/composer/button.js'
import { createRulePickerController } from '../../src/enhancer/client/composer/rule-picker.js'
import { zh } from '../../src/enhancer/client/locale.js'
import { copyFailureCode, enhancementFailureDetail } from '../../src/enhancer/client/composer/error-detail.js'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
// react-test-renderer renders portals inline but commits them through the
// portal container's `children` array and requires a valid nodeType.
if (globalThis.document === undefined) globalThis.document = { body: { nodeType: 1, children: [] } }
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

function renderButton({ harness, enhance, useContextMenu, collectImages, collectDocuments }) {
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
    }))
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

test('the sparkle renders only while the draft has editable text', async () => {
  const visible = await renderButton({
    harness: createHarness(),
    enhance: async () => ({ ok: true, value: { text: 'x' } }),
  })
  assert.ok(findMainButton(visible.renderer.root))
  assert.equal(visible.renderer.root.findAllByProps({ 'data-dsh-pe-rule-trigger': 'true' }).length, 1)
  await act(async () => { visible.renderer.unmount() })

  const hidden = await renderButton({
    harness: createHarness({ draft: '' }),
    enhance: async () => ({ ok: true, value: { text: 'x' } }),
  })
  assert.equal(hidden.renderer.root.findAll(node => node.type === 'button').length, 0)
  await act(async () => { hidden.renderer.unmount() })
})

test('the rule shortcut opens a menu with no draft, then releases its keyboard listener', () => {
  const harness = createHarness({ draft: '' })
  const picker = harness.rulePicker = createRulePickerController()
  const { renderer } = renderButton({ harness })
  try {
    act(() => { assert.ok(picker.openFromShortcut()) })
    assert.equal(findMainButton(renderer.root), undefined)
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
  assert.equal(queryBadge().length, 0)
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
  assert.equal(harness.state.input.draft, '改进后的内容')
  assert.equal(harness.actions, harness.actions)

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
  assert.ok(styles.includes('.dsh-pe-button--undo{color:var(--dsw-alias-state-success-primary)}'))
  assert.ok(styles.includes('.dsh-pe-toast-success .dsh-pe-toast-icon{color:var(--dsw-alias-state-success-primary)}'))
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
  assert.equal(harness.state.input.draft, '改进后的内容')
  const successToast = renderer.root.findAll(node => String(node.props?.className ?? '').includes('dsh-pe-toast-success'))
  assert.equal(successToast.length, 1)
  await act(async () => { findMainButton(renderer.root).props.onClick() })
  assert.equal(harness.state.input.draft, '请改进这句话')
  // The success toast promised an undo entry that no longer exists.
  assert.equal(renderer.root.findAll(node => String(node.props?.className ?? '').includes('dsh-pe-toast-success')).length, 0)
  await act(async () => { renderer.unmount() })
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
    assert.equal(badge().props.title, 'First')
    const initial = reads
    act(() => badge().props.onClick({}))
    assert.equal(renderer.root.findAllByProps({ role: 'option' }).length, 5)
    assert.deepEqual([reads, subscriptions], [initial, 1])
    act(() => harness.updateConfig({ profiles: [{ id: 'rule', name: 'Second' }] }))
    assert.equal(badge().props.title, 'Second')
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
  harness.snapshot.value = { activeProfile: 'default', contextEnabled: false }
  let called = false
  const enhance = async request => {
    assert.equal(request.attachments, undefined)
    return { ok: true, value: { text: '改进后的内容' } }
  }
  const { renderer } = await renderButton({
    harness,
    enhance,
    collectImages: () => { called = true; return [] },
  })
  await act(async () => { findMainButton(renderer.root).props.onClick() })
  assert.equal(called, false)
  // An explicit image switch can re-enable images while the legacy master remains off.
  harness.snapshot.value = { activeProfile: 'default', contextEnabled: false, referenceImages: true }
  const enabled = await renderButton({
    harness,
    enhance,
    collectImages: () => { called = true; return [{ type: 'image', mediaType: 'image/png', data: 'AAAA' }] },
  })
  await act(async () => { findMainButton(enabled.renderer.root).props.onClick() })
  assert.equal(called, true)
  await act(async () => { enabled.renderer.unmount() })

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
  const toast = renderer.root.findAll(node => String(node.props?.className ?? '').includes('dsh-pe-toast-success'))[0]
  assert.equal(textOf(toast).trim(), t('applied'))
  await act(async () => { renderer.unmount() })
})

function textOf(node) {
  if (node === null || node === undefined) return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  return textOf(node.children)
}
