#!/usr/bin/env node
/** Synthetic workload, local source trees only. Pass an optional baseline root.
 * This measures synchronous controller/observer work, not time waiting for a display frame. */
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { evaluate, loadBrowserModule, withIsolatedPage } from './lib/cdp.mjs'

const current = process.cwd()
const standalone = resolve(process.argv[1]) === fileURLToPath(import.meta.url)
const baseline = standalone && process.argv[2] && resolve(process.argv[2])
const roots = baseline ? { before: baseline, after: current } : { after: current }
const rounds = 3
const output = { node: process.version, rounds, samplesPerRound: 9, warmup: 3, runs: [] }

async function workload() {
  const W = globalThis.Switcher
  const css = globalThis.Activity.SIDEBAR_ACTIVITY_BAR_STYLES
  const doc = document
  const source = value => {
    const listeners = new Set()
    return { getSnapshot: () => value, subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
      emit(next = value) { value = next; for (const fn of listeners) fn() } }
  }
  const ids = Array.from({ length: 2400 }, (_, i) => 's' + i)
  const items = Array.from({ length: 120 }, (_, i) => ({ workspaceId: 'w' + i, title: 'Folder ' + i,
    path: '/fixture/' + i, sessionIds: ids.slice(20 * i, 20 * (i + 1)) }))
  const byId = Object.fromEntries(ids.map((id, i) => [id, { id, title: 'Title ' + i, updatedAt: i }]))
  byId.s0.retainedBy = { mainView: 1 }
  const sessions = source({ ids, byId }), workspaces = source({ items }), menu = source(null)
  const layout = source({ layoutInfo: { sidebar: 320 } })
  layout.actions = { setSidebar() {} }
  doc.body.innerHTML = '<div id="frame" style="display:grid;grid-template-columns:320px 1fr;height:820px">'
    + '<div><div data-slot="sidebar" style="display:contents"><div style="box-sizing:border-box"><div><div data-sidebar-scrollport><nav></nav>'
    + '<div data-sidebar-workspace-header><span>Workspaces</span><input type="text"></div>'
    + '<div data-sidebar-list-area></div></div></div><div><div><div data-slot="sidebar.settings"><div>'
    + '<button aria-haspopup="menu">Account</button></div></div></div></div></div></div></div>'
    + '<div id="center"><div><main data-slot="main"></main></div></div></div>'
  const list = doc.querySelector('[data-sidebar-list-area]'), input = doc.querySelector('input'), main = doc.querySelector('main')
  list.innerHTML = items.slice(0, 30).map(w => '<section><div data-row-key="workspace:' + w.workspaceId + '" aria-expanded="true" role="treeitem"><button></button></div>'
    + w.sessionIds.map(id => '<div data-row-key="session:' + id + '" role="treeitem">' + id + '</div>').join('') + '</section>').join('')
  const results = doc.createElement('div')
  results.innerHTML = Array.from({ length: 120 }, (_, i) => '<div role="treeitem"><span>Title ' + i + '</span></div>').join('')
  list.append(results)
  const frames = []
  const flush = async () => {
    await Promise.resolve()
    let count = 0
    while (frames.length) {
      if (++count > 10) throw new Error('unbounded feedback')
      frames.shift()()
      await Promise.resolve()
    }
  }
  const dispose = W.createWorkspaceSwitcher({ workspaces: { list: workspaces }, sessions: { list: sessions },
    contextMenus: { active: menu }, slots: { entries: () => [{ store: { create: () => layout } }] },
    window: { requestAnimationFrame: fn => frames.push(fn) } })
  const release = globalThis.Dock.mountSidebarEntryDock()
  await flush()
  const measurements = {}
  let counts
  const saved = []
  function watch(proto, key, track) {
    const original = proto[key]
    saved.push(() => { proto[key] = original })
    proto[key] = function (first, ...rest) { if (counts) track(this, first); return original.call(this, first, ...rest) }
  }
  watch(Element.prototype, 'querySelectorAll', (node, selector) => {
    if (node === list) counts.list++
    if (selector === 'span') counts.spans++
    if (node === doc.body) counts.global++
  })
  watch(Document.prototype, 'querySelectorAll', () => { counts.global++ })
  watch(Element.prototype, 'querySelector', (node, selector) => {
    if (selector.includes('sidebar.footer.action') || selector.includes('bt-title-toggle')) counts.probes++
  })
  watch(Element.prototype, 'setAttribute', (node, key) => {
    if (key.startsWith('data-chat-toolbox') || key.startsWith('aria-') || key === 'data-tooltip') counts.writes++
  })
  async function bench(name, cycles, run) {
    const samples = []
    for (let trial = -3; trial < 9; trial++) {
      counts = { list: 0, spans: 0, global: 0, probes: 0, writes: 0 }
      const start = performance.now()
      for (let i = 0; i < cycles; i++) await run(i)
      const elapsed = performance.now() - start
      if (trial >= 0) samples.push(+elapsed.toFixed(3))
    }
    measurements[name] = { cycles, samples, callsLastSample: counts }
    counts = null
  }
  const style = new CSSStyleSheet()
  await bench('parseCSS', 10, () => { style.replaceSync(css) })
  doc.adoptedStyleSheets = [style]
  const rail = doc.querySelector('[data-slot="sidebar"] > div')
  const scrollport = doc.querySelector('[data-sidebar-scrollport]')
  doc.documentElement.setAttribute('data-windows-titlebar', '')
  const frame = doc.querySelector('#frame'), center = doc.querySelector('#center')
  function toggle(collapsed) {
    if (collapsed) frame.setAttribute('data-sidebar-collapsed', 'true')
    else frame.removeAttribute('data-sidebar-collapsed')
    frame.style.gridTemplateColumns = collapsed ? '0 1fr' : '320px 1fr'
    scrollport.toggleAttribute('data-sidebar-scrollport', !collapsed)
    return rail.offsetWidth
  }
  const collapsed = toggle(true), inset = parseFloat(getComputedStyle(center).marginInlineStart)
  const expanded = toggle(false)
  if (collapsed !== 46 || expanded !== 320 || inset !== 46) throw new Error('rail geometry ' + [collapsed, expanded, inset])
  await bench('toggleLayout', 12, i => toggle(i % 2 === 0))
  await bench('layout', 20, async () => { layout.emit(); await flush() })
  await bench('menu', 20, async i => { menu.emit(i % 2 ? null : { kind: W.WORKSPACE_MENU_KIND, value: { workspaceId: 'w0' } }); await flush() })
  await bench('catalog', 20, async i => { byId.s1.updatedAt = i; sessions.emit(); await flush() })
  await bench('stream', 100, async () => { main.replaceChildren(doc.createElement('span')); await flush() })
  function search(value) { input.value = value; input.dispatchEvent(new Event('input', { bubbles: true })) }
  search('Title')
  await flush()
  const result = results.firstElementChild
  const row = result.firstElementChild.firstChild
  const visible = () => !result.hasAttribute(W.HIDDEN_ATTR)
  if (!visible()) throw new Error('wrong initial result')
  await bench('search', 12, async i => { search('Title ' + i); await flush() })
  await bench('recycle', 12, async i => {
    row.nodeValue = i % 2 ? 'Title 0' : 'Title 40'
    await flush()
    if (visible() !== Boolean(i % 2)) throw new Error('stale search result')
  })
  await bench('searchCatalog', 8, async i => {
    byId.s0.title = i % 2 ? 'Title 0' : 'Renamed'
    sessions.emit(); await flush()
    if (visible() !== Boolean(i % 2)) throw new Error('stale title')
  })
  search(''); await flush()
  await bench('switchView', 10, async i => {
    byId.s0.retainedBy.mainView = i % 2
    byId.s20.retainedBy = { mainView: 1 - i % 2 }
    sessions.emit(); await flush()
    if (doc.documentElement.getAttribute(W.VIEW_ATTR) !== (i % 2 ? 'w0' : 'w1')) throw new Error('lost workspace transition')
  })
  dispose(); release()
  for (const restore of saved) restore()
  // Count real MutationObserver deliveries separately from elapsed controller work.
  // Local dictionary only. No translator, network or user conversation is involved.
  main.innerHTML = '<div data-variant="tool" data-state="done"><span data-disclosure-header>Read</span><div>body</div></div>'.repeat(32)
  const dictionary = { Read: '读取', Running: '运行中' }
  const releaseZh = globalThis.ChatZh.mountChatZhGuard({ getState: () => ({ ready: true, mode: 'zh', translator: false, dict: dictionary }) })
  const active = main.firstElementChild, summary = active.firstElementChild.firstChild, body = active.lastElementChild.firstChild
  const settle = async () => {
    await Promise.resolve()
    await new Promise(resolve => setTimeout(resolve, 12))
  }
  await settle()
  if (summary.nodeValue !== dictionary.Read) throw new Error('initial dictionary miss')
  const all = doc.body.querySelectorAll, query = Element.prototype.querySelector
  let scans = 0, headers = 0
  doc.body.querySelectorAll = function (s) { scans++; return all.call(this, s) }
  Element.prototype.querySelector = function (s) {
    if (s === '[data-disclosure-header]') headers++
    return query.call(this, s)
  }
  for (let i = 0; i < 4; i++) { body.nodeValue = 'body ' + i; await settle() }
  const expandedBody = { scans, headers }
  scans = headers = 0
  for (const word of ['Running', 'Read', 'Running', 'Read']) {
    summary.nodeValue = word
    await settle()
    if (summary.nodeValue !== dictionary[word]) throw new Error('stale streamed header')
  }
  const changedHeader = { scans, headers }
  delete doc.body.querySelectorAll
  Element.prototype.querySelector = query
  releaseZh()
  if (summary.nodeValue !== 'Read' || body.nodeValue !== 'body 3') throw new Error('failed to restore host content')
  doc.adoptedStyleSheets = []
  doc.documentElement.removeAttribute('data-windows-titlebar')
  doc.body.replaceChildren()
  return { cssBytes: new TextEncoder().encode(css).length, has: css.split(':has(').length - 1,
    geometry: { collapsed, expanded, inset }, chat: { expandedBody, changedHeader },
    eventLength: globalThis.Activity.ACTIVITY_BAR_BUTTON_SELECTOR_EXPORT.length, measurements }
}

await withIsolatedPage(1280, 820, async cdp => {
  output.browser = (await cdp.send('Browser.getVersion')).product
  for (let round = 1; round <= rounds; round++) {
    const order = Object.keys(roots)
    if (round % 2 === 0) order.reverse()
    for (const label of order) {
      const root = roots[label]
      for (const [entry, name] of [['sidebar/workspace-switcher', 'Switcher'], ['sidebar/sidebar-entry', 'Dock'], ['styles/activity-bar', 'Activity'], ['zh/chat/guard', 'ChatZh']]) {
        await loadBrowserModule(cdp, resolve(root, 'src/' + entry + '.js'), name)
      }
      const result = await evaluate(cdp, workload)
      output.runs.push({ round, label, ...result })
      if (label === 'after') {
        assert.deepEqual(result.chat.expandedBody, { scans: 0, headers: 0 })
        assert.deepEqual(result.chat.changedHeader, { scans: 0, headers: 4 })
        const calls = name => result.measurements[name].callsLastSample
        for (const key of ['layout', 'menu', 'catalog', 'search', 'recycle']) assert.equal(calls(key).list, 0, key)
        assert.equal(calls('stream').probes, 0)
        assert.equal(calls('search').spans + calls('searchCatalog').spans, 0)
        assert.equal(calls('menu').global, 0)
        assert.equal(calls('menu').writes, 10)
        assert.equal(calls('recycle').spans, 12)
        assert.equal(calls('layout').writes + calls('catalog').writes, 0)
      }
    }
  }
})
if (standalone) console.log(JSON.stringify(output))
else console.log('PASS sidebar geometry, query counts, local translation and restoration')
