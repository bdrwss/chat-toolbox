import test, { afterEach } from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import TestRenderer from 'react-test-renderer'
import { ShortcutPreference } from '../../src/enhancer/client/settings/shortcut-controls.js'
import { ChangelogPanel } from '../../src/enhancer/client/settings/changelog-panel.js'
import { settingsZh as zh } from '../../src/enhancer/client/locale.js'
import { textOf } from '../ui-fixtures.js'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
if (globalThis.document === undefined) {
  const listeners = new Map()
  globalThis.document = {
    body: { nodeType: 1, children: [] },
    addEventListener(type, listener, capture) { listeners.set(`${type}:${capture}`, listener) },
    removeEventListener(type, listener, capture) {
      if (listeners.get(`${type}:${capture}`) === listener) listeners.delete(`${type}:${capture}`)
    },
    listeners,
  }
}

const { act } = TestRenderer
const t = (key, params) => {
  const template = zh[key] ?? key
  return params === undefined
    ? template
    : template.replace(/\{(\w+)\}/gu, (match, name) => name in params ? String(params[name]) : match)
}
const mounted = new Set()
afterEach(async () => {
  for (const renderer of [...mounted]) {
    mounted.delete(renderer)
    await act(async () => { try { renderer.unmount() } catch {} })
  }
})

function buttonById(root, id) {
  return root.findByProps({ id })
}

function store(value) {
  const listeners = new Set()
  let current = value
  return {
    getSnapshot: () => current,
    subscribe(listener) { listeners.add(listener); return () => { listeners.delete(listener) } },
    set(next) { current = next; for (const listener of listeners) listener() },
  }
}

function shortcutHarness({ describe, edit } = {}) {
  const catalog = store([
    {
      id: 'prompt-enhancer.enhance', label: t('enhanceShortcutLabel'), keys: ['Ctrl', 'E'],
      binding: { code: 'KeyE', modifiers: ['control'] },
    },
    { id: 'other.command', label: 'Other command', keys: ['Ctrl', 'K'], binding: { code: 'KeyK', modifiers: ['control'] } },
  ])
  const config = store({ revision: 'rev-1', status: 'ready' })
  const calls = []
  const recording = []
  const shortcuts = {
    catalog,
    config,
    describeBinding: describe ?? (binding => ({ binding, keys: [], issue: null, conflicts: [] })),
    edit: edit ?? (async (operation, revision) => {
      calls.push({ operation, revision })
      return { status: 'saved', snapshot: config.getSnapshot() }
    }),
    recording: async active => { recording.push(active) },
  }
  return { shortcuts, calls, recording, config }
}

async function renderShortcut(harness, { commandId = 'prompt-enhancer.enhance', disabled = false, onChange = () => {} } = {}) {
  let renderer
  await act(async () => {
    renderer = TestRenderer.create(React.createElement(ShortcutPreference, {
      commandId,
      shortcuts: harness.shortcuts,
      t,
      inputId: 'dsh-pe-enhance-shortcut-enabled',
      titleId: 'shortcut-title',
      hintId: 'shortcut-hint',
      title: t('enhanceShortcutTitle'),
      hint: t('enhanceShortcutHint'),
      checked: true,
      disabled,
      onChange,
    }))
  })
  mounted.add(renderer)
  return renderer
}

function keyEvent(init) {
  return {
    isComposing: false,
    repeat: false,
    ctrlKey: false,
    altKey: false,
    shiftKey: false,
    metaKey: false,
    preventDefault() {},
    stopPropagation() {},
    ...init,
  }
}

test('shortcut switch, current keycaps, reset and clear use the DSH service', async () => {
  const harness = shortcutHarness()
  const changes = []
  const renderer = await renderShortcut(harness, { onChange: value => changes.push(value) })
  const root = renderer.root
  assert.equal(buttonById(root, 'dsh-pe-enhance-shortcut-enabled').props.checked, true)
  assert.ok(textOf(root).includes('CtrlE'))

  await act(async () => {
    buttonById(root, 'dsh-pe-enhance-shortcut-enabled').props.onChange({ target: { checked: false } })
  })
  assert.deepEqual(changes, [false])

  await act(async () => { buttonById(root, 'dsh-pe-enhance-shortcut-enabled-reset').props.onClick() })
  await act(async () => { await Promise.resolve() })
  assert.deepEqual(harness.calls[0], {
    operation: { type: 'reset', id: 'prompt-enhancer.enhance' }, revision: 'rev-1',
  })

  await act(async () => { buttonById(root, 'dsh-pe-enhance-shortcut-enabled-unbind').props.onClick() })
  await act(async () => { await Promise.resolve() })
  assert.deepEqual(harness.calls[1].operation, {
    type: 'set', id: 'prompt-enhancer.enhance', binding: null,
  })
  assert.ok(textOf(root).includes(t('shortcutSaved')))
})

test('recording saves a physical combination and Escape only cancels', async () => {
  const harness = shortcutHarness()
  const renderer = await renderShortcut(harness)
  const record = buttonById(renderer.root, 'dsh-pe-enhance-shortcut-enabled-record')
  await act(async () => { record.props.onClick() })
  await act(async () => { await Promise.resolve() })
  assert.deepEqual(harness.recording, [true])

  await act(async () => {
    globalThis.document.listeners.get('keydown:true')(keyEvent({ code: 'KeyK', ctrlKey: true, altKey: true }))
    await Promise.resolve()
  })
  assert.deepEqual(harness.calls[0].operation, {
    type: 'set',
    id: 'prompt-enhancer.enhance',
    binding: { code: 'KeyK', modifiers: ['control', 'alt'] },
  })
  assert.deepEqual(harness.recording, [true, false])

  await act(async () => { buttonById(renderer.root, 'dsh-pe-enhance-shortcut-enabled-record').props.onClick() })
  await act(async () => {
    globalThis.document.listeners.get('keydown:true')(keyEvent({ code: 'Escape', key: 'Escape' }))
  })
  assert.equal(buttonById(renderer.root, 'dsh-pe-enhance-shortcut-enabled-record').props['aria-pressed'], false)
  assert.equal(harness.calls.length, 1)
})

test('reserved keys and conflicts are not saved; stale and failed writes explain themselves', async () => {
  const conflict = shortcutHarness({
    describe: binding => ({ binding, keys: [], issue: null, conflicts: ['other.command'] }),
  })
  const renderer = await renderShortcut(conflict)
  await act(async () => { buttonById(renderer.root, 'dsh-pe-enhance-shortcut-enabled-record').props.onClick() })
  await act(async () => {
    globalThis.document.listeners.get('keydown:true')(keyEvent({ code: 'KeyK', ctrlKey: true }))
    await Promise.resolve()
  })
  assert.equal(conflict.calls.length, 0)
  assert.ok(textOf(renderer.root).includes('Other command'))
  assert.ok(textOf(renderer.root).includes(t('shortcutConflictSave', { commands: 'Other command' })))
  const catalog = conflict.shortcuts.catalog
  const listener = globalThis.document.listeners.get('keydown:true')
  await act(async () => { catalog.set([catalog.getSnapshot()[0], { id: 'other.command', label: 'Renamed' }]) })
  assert.equal(globalThis.document.listeners.get('keydown:true'), listener)
  await act(async () => { listener(keyEvent({ code: 'KeyK', ctrlKey: true })) })
  assert.ok(textOf(renderer.root).includes(t('shortcutConflictSave', { commands: 'Renamed' })))
  assert.equal(conflict.calls.length, 0)
  await act(async () => { renderer.unmount() })
  mounted.delete(renderer)

  const stale = shortcutHarness({ edit: async () => ({ status: 'stale' }) })
  const staleRenderer = await renderShortcut(stale)
  await act(async () => { buttonById(staleRenderer.root, 'dsh-pe-enhance-shortcut-enabled-reset').props.onClick() })
  await act(async () => { await Promise.resolve() })
  assert.ok(textOf(staleRenderer.root).includes(t('shortcutSaveStale')))

  const issue = shortcutHarness({
    describe: () => ({ binding: null, keys: [], issue: 'unsupported-browser', conflicts: [] }),
  })
  const issueRenderer = await renderShortcut(issue)
  await act(async () => { buttonById(issueRenderer.root, 'dsh-pe-enhance-shortcut-enabled-record').props.onClick() })
  await act(async () => {
    globalThis.document.listeners.get('keydown:true')(keyEvent({ code: 'KeyE', ctrlKey: true }))
  })
  assert.ok(textOf(issueRenderer.root).includes(t('shortcutIssueUnsupportedBrowser')))
  assert.equal(issue.calls.length, 0)
})

test('unmount ends native recording and a missing catalog entry hides rebinding controls', async () => {
  const harness = shortcutHarness()
  const renderer = await renderShortcut(harness, { commandId: 'unregistered.command' })
  assert.equal(renderer.root.findAllByProps({ id: 'dsh-pe-enhance-shortcut-enabled-record' }).length, 0)
  await act(async () => { renderer.unmount() })
  mounted.delete(renderer)

  const recordingRenderer = await renderShortcut(harness)
  await act(async () => { buttonById(recordingRenderer.root, 'dsh-pe-enhance-shortcut-enabled-record').props.onClick() })
  await act(async () => { await Promise.resolve() })
  await act(async () => { recordingRenderer.unmount() })
  mounted.delete(recordingRenderer)
  assert.equal(harness.recording.at(-1), false)
})

async function renderChangelog(changelog) {
  let renderer
  await act(async () => {
    renderer = TestRenderer.create(React.createElement(ChangelogPanel, { changelog, t }))
  })
  mounted.add(renderer)
  return renderer
}

test('changelog loads once on expand, renders plain text, and keeps truncation notice', async () => {
  let calls = 0
  const renderer = await renderChangelog(async signal => {
    assert.ok(signal instanceof AbortSignal)
    calls += 1
    return { ok: true, value: { text: '# 4.2.0\n<script>alert(1)</script>', truncated: true } }
  })
  assert.equal(calls, 0)
  assert.equal(renderer.root.findAllByType('pre').length, 0)
  await act(async () => { buttonById(renderer.root, 'dsh-pe-changelog-toggle').props.onClick() })
  await act(async () => { await Promise.resolve() })
  const pre = renderer.root.findByType('pre')
  assert.equal(pre.props.children, '# 4.2.0\n<script>alert(1)</script>')
  assert.equal(renderer.root.findAllByType('script').length, 0)
  assert.ok(textOf(renderer.root).includes(t('changelogTruncated')))

  await act(async () => { buttonById(renderer.root, 'dsh-pe-changelog-toggle').props.onClick() })
  await act(async () => { buttonById(renderer.root, 'dsh-pe-changelog-toggle').props.onClick() })
  assert.equal(calls, 1)
})

test('changelog failure can be retried and an empty file has a distinct state', async () => {
  let calls = 0
  const renderer = await renderChangelog(async () => {
    calls += 1
    if (calls === 1) return { ok: false, error: { code: 'failed' } }
    return { text: 'Release notes', truncated: false }
  })
  await act(async () => { buttonById(renderer.root, 'dsh-pe-changelog-toggle').props.onClick() })
  await act(async () => { await Promise.resolve() })
  assert.ok(textOf(renderer.root).includes(t('changelogFailed')))
  await act(async () => { buttonById(renderer.root, 'dsh-pe-changelog-retry').props.onClick() })
  await act(async () => { await Promise.resolve() })
  assert.equal(calls, 2)
  assert.ok(textOf(renderer.root).includes('Release notes'))

  const empty = await renderChangelog(async () => ({ value: { text: '', truncated: false } }))
  await act(async () => { buttonById(empty.root, 'dsh-pe-changelog-toggle').props.onClick() })
  await act(async () => { await Promise.resolve() })
  assert.ok(textOf(empty.root).includes(t('changelogEmpty')))
})
