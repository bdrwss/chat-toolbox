import test from 'node:test'
import assert from 'node:assert/strict'
import { collectDiagnostics, isDsBotActive, buttonHint } from '../../src/shared/dom-probes.js'
import { mountActivityBarTitles } from '../../src/sidebar/guards.js'

const root = (entries = {}) => ({
  querySelector: selector => entries[selector] ?? null,
  querySelectorAll: selector => entries[selector] ?? [],
})
const states = body => Object.fromEntries(collectDiagnostics({ body }).map(({ id, state }) => [id, state]))

test('the diagnostic contract separates an absent sidebar from dependent surfaces and a collapsed rail', () => {
  const controls = {
    "[data-slot='sidebar.settings']": {},
    '[data-sidebar-workspace-header]': {},
    '[data-sidebar-list-area]': {},
  }
  const entries = {
    "[data-slot='sidebar']": root(controls),
    "[data-slot='sidebar'] [data-sidebar-scrollport] > nav": {},
  }
  const body = root(entries)
  assert.deepEqual(states(body), {
    sidebar: 'ok', sidebarNav: 'ok', sidebarSettings: 'ok', workspace: 'ok',
    slashMenu: 'inactive', chatRows: 'inactive',
  })
  delete controls['[data-sidebar-list-area]']
  delete entries["[data-slot='sidebar'] [data-sidebar-scrollport] > nav"]
  assert.equal(states(body).workspace, 'missing')
  assert.equal(states(body).sidebarNav, 'missing')
  entries['[data-sidebar-collapsed], [data-sidebar-drawer]'] = { getAttribute: () => 'true' }
  assert.equal(states(body).workspace, 'inactive')
  assert.equal(states(body).sidebarNav, 'inactive')
  assert.equal(states(root()).sidebar, 'missing')
  assert.equal(states(root()).sidebarSettings, 'inactive')
  assert.ok(collectDiagnostics(null).every(item => item.state === 'inactive'))
})

test('DS Bot excludes the sidebar without treating its shared Classic Agent settings row as a conflict', () => {
  const body = root({ "[data-slot='sidebar']": root() })
  body.matches = selector => selector.includes('.bt-settings-row')
  assert.equal(isDsBotActive({ body }), false)
  body.matches = selector => selector.includes('[data-bt-layout]')
  assert.equal(isDsBotActive({ body }), true)
  assert.ok(collectDiagnostics({ body }).slice(0, 4).every(item => item.state === 'inactive'))
})

test('a closed trigger menu and reference rows are inactive, while broken slash anchors are missing', () => {
  const rows = []
  const menu = root({ 'button[role="option"]': rows })
  const body = root({ '[data-trigger-menu]': menu })
  assert.equal(states(root()).slashMenu, 'inactive')
  assert.equal(states(body).slashMenu, 'missing')
  rows.push({ id: 'dsh-slash-option-file-0' })
  assert.equal(states(body).slashMenu, 'inactive')
  rows.push({ id: 'dsh-slash-option-command-1', children: [{ tagName: 'SPAN' }] })
  assert.equal(states(body).slashMenu, 'ok')
  rows[1].children = [{ tagName: 'DIV' }]
  assert.equal(states(body).slashMenu, 'missing')
  rows[1].id = 'changed-option-1'
  assert.equal(states(body).slashMenu, 'missing')
  menu.hidden = true
  assert.equal(states(body).slashMenu, 'inactive')
  assert.equal(states(root({ '[id^="dsh-slash-option-"]': {} })).slashMenu, 'missing')
})

test('chat diagnostics inspect structural anchors without reading the transcript', () => {
  const row = { get textContent() { throw new Error('private chat text') } }
  const body = { querySelector: selector => selector.includes('[data-variant][data-state]') ? row : null }
  assert.equal(states(body).chatRows, 'ok')
  body.querySelector = selector => selector.includes('[data-disclosure-header]') ? row : null
  assert.equal(states(body).chatRows, 'missing')
  assert.equal(states(root({ '[data-chat-flow]': row })).chatRows, 'inactive')
})

test('sidebar hints preserve host titles, show advertised shortcuts and dismiss on Escape', t => {
  const previous = globalThis.document
  t.after(() => {
    if (previous === undefined) delete globalThis.document
    else globalThis.document = previous
  })
  const handlers = new Map()
  const attrs = new Map([['aria-label', '插件'], ['aria-keyshortcuts', 'Alt+P'], ['title', '插件']])
  let tip
  const doc = {
    body: { appendChild(node) { tip = node } },
    documentElement: { clientWidth: 800, clientHeight: 600 },
    createElement: () => ({ style: {}, offsetWidth: 80, offsetHeight: 20, setAttribute() {}, remove() { tip = null } }),
    addEventListener: (name, fn) => handlers.set(name, fn),
    removeEventListener: name => handlers.delete(name),
  }
  const button = {
    nodeType: 1, isConnected: true, ownerDocument: doc, closest() { return this }, matches: () => true,
    contains: node => node === button, getBoundingClientRect: () => ({ right: 40, top: 100 }),
    addEventListener() {}, removeEventListener() {},
    getAttribute: name => attrs.get(name) ?? null, hasAttribute: name => attrs.has(name),
    setAttribute: (name, value) => attrs.set(name, value), removeAttribute: name => attrs.delete(name),
  }
  globalThis.document = doc
  doc.activeElement = button
  const dispose = mountActivityBarTitles()
  try {
    handlers.get('focusin')({ type: 'focusin', target: button })
    assert.equal(attrs.get('title'), '插件 · Alt+P')
    assert.equal(tip.textContent, '插件 · Alt+P')
    handlers.get('keydown')({ key: 'Escape' })
    assert.equal(tip, null)
    handlers.get('focusout')({ type: 'focusout', target: button })
    assert.equal(attrs.get('title'), '插件')
    assert.equal(buttonHint(button, '插件 · Alt+P'), '插件 · Alt+P')
    assert.equal(buttonHint({ querySelector: () => ({ textContent: '⌘P' }) }, '插件'), '插件 · ⌘P')
  } finally { dispose() }
  assert.equal(handlers.size, 0)
})
