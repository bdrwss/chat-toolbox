#!/usr/bin/env node
/**
 * Sidebar and history-switch performance baseline (isolated Chromium, no DSH).
 *
 * The 4.1.0 diagnosis attributed the extra cost of a history switch to style
 * recalculation and layout, and isolated the activity-bar stylesheet as one
 * independently measurable source. This harness reproduces that shape without a
 * running host: one page holds a host-shaped sidebar (the exact anchors the
 * activity bar targets), the real workspace controller and a synthetic
 * conversation, and it measures the same phases the diagnosis used.
 *
 * Every condition renders the same DOM and the same data. Only the condition
 * under test differs, so a difference is attributable to it:
 *
 *   native            no activity-bar stylesheet at all
 *   sheet             the shipped 4.1.0 stylesheet
 *   sheet-dsbot       the same sheet with a DS Bot shell present (all rules inert)
 *   sheet-noguard     the same sheet with the document-wide DS Bot :has() guard
 *                     stripped, everything else byte-identical
 *   sheet-contained   the same sheet plus the host's own size/layout containment
 *                     restored on the scroll region
 *   sheet-isolated    the same sheet plus paint containment on the sidebar root
 *
 * Usage:
 *   node e2e/nav-performance.mjs                       # all conditions, 12 samples
 *   node e2e/nav-performance.mjs --samples 20 --json out.json
 *   node e2e/nav-performance.mjs --condition sheet --scenario wheel
 */
import { readFileSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { createHash } from 'node:crypto'
import { evaluate, loadBrowserModule, withIsolatedPage } from './lib/cdp.mjs'
import { SIDEBAR_ACTIVITY_BAR_STYLES } from '../src/client/styles/activity-bar.js'

/**
 * The preserved 4.1.0 stylesheet. Point BENCH_BEFORE at a copy of the tree taken
 * before the optimization so the harness reports a real before/after pair on the
 * same page, the same data and the same browser. Without it the run still works
 * and simply omits the comparison conditions.
 */
const BEFORE_PATH = process.env.BENCH_BEFORE
  ?? 'C:/Users/ASUS/AppData/Local/Temp/toolbox-opt-baseline/src/client/styles/activity-bar.js'

/**
 * Read the preserved sheet without installing anything: esbuild bundles it and
 * `nodePaths` resolves the bare `react` import from this checkout, which the
 * snapshot copy outside the repository cannot do on its own.
 */
async function loadBeforeSheet() {
  try {
    const { build } = await import('esbuild')
    const { outputFiles } = await build({
      entryPoints: [BEFORE_PATH], bundle: true, format: 'cjs', platform: 'node', write: false,
      nodePaths: [join(process.cwd(), 'node_modules')],
    })
    const loaded = { exports: {} }
    new Function('module', 'exports', outputFiles[0].text)(loaded, loaded.exports)
    return loaded.exports.SIDEBAR_ACTIVITY_BAR_STYLES ?? null
  } catch (error) {
    console.error('before sheet unavailable: ' + String(error.message).split('\n')[0])
    return null
  }
}
const beforeSheet = await loadBeforeSheet()
let beforeGuard = ''
if (beforeSheet) {
  const beforeText = readFileSync(BEFORE_PATH, 'utf8')
  const TICK = String.fromCharCode(96)
  const markIndex = beforeText.indexOf('const NOT_DS_BOT_GUARD = ')
  if (markIndex !== -1) {
    const open = beforeText.indexOf(TICK, markIndex) + 1
    beforeGuard = beforeText.slice(open, beforeText.indexOf(TICK, open))
  }
}

const afterSheet = SIDEBAR_ACTIVITY_BAR_STYLES
const SCROLLPORT_RULE = [
  '[data-slot=\'sidebar\'] > div [data-sidebar-scrollport] {',
  '  container-type: size;',
  '  position: relative;',
  '}',
].join('\n')

const CONDITIONS = { native: '' }
if (beforeSheet) {
  CONDITIONS.before = beforeSheet
  CONDITIONS['before-dsbot'] = beforeSheet
  CONDITIONS['before-contained'] = beforeSheet + '\n' + SCROLLPORT_RULE
  CONDITIONS['before-isolated'] = beforeSheet + '\n[data-slot=\'sidebar\'] > div { contain: paint; }\n'
  if (beforeGuard) CONDITIONS['before-noguard'] = beforeSheet.replaceAll(beforeGuard, '')
}
CONDITIONS.after = afterSheet
CONDITIONS['after-dsbot'] = afterSheet

/**
 * Two synthetic sheets that differ in exactly one property: the ancestor chain
 * uses a document-wide :has() guard and structural :has() anchors, or flat
 * marker attributes. Every other part of the rule is identical, so a difference
 * between the two probes is attributable to that one property.
 */
const PROBE_RULES = 60
const probeTarget = index => Math.round((index % 4) + 1)
const probeRules = anchor => Array.from({ length: PROBE_RULES }, (_, index) => anchor(index)
  + ' nav button:nth-of-type(' + probeTarget(index) + ') { padding: initial !important; }').join('\n')
const GUARDED_ANCHOR = () => 'html:not(:has(.bt-title-toggle, .bt-leftcol, .bt-foot-account, [data-bt-layout], [data-bt-motion]))'
  + " [data-slot='sidebar'] > div:has([data-sidebar-scrollport])"
  + ' > div:has(> [data-sidebar-scrollport])'
const FLAT_ANCHOR = () => '[data-mr-probe-root][data-mr-probe-wide] > [data-mr-probe-region]'
CONDITIONS['probe-guarded'] = probeRules(GUARDED_ANCHOR)
CONDITIONS['probe-flat'] = probeRules(FLAT_ANCHOR)

const DSBOT_CONDITIONS = new Set(['before-dsbot', 'after-dsbot'])
const PROBE_FLAT_CONDITIONS = new Set(['probe-flat'])

const args = process.argv.slice(2)
const flag = (name, fallback) => {
  const index = args.indexOf('--' + name)
  return index === -1 ? fallback : args[index + 1]
}
const samples = Number(flag('samples', '12'))
const onlyCondition = flag('condition')
const scenario = flag('scenario', 'all')
const jsonPath = flag('json')
const shotDir = flag('shots')
const assertMode = args.includes('--assert')
const intervalMs = Number(flag('interval', '100'))

const conditions = onlyCondition ? [onlyCondition] : Object.keys(CONDITIONS)
for (const name of conditions) {
  if (!(name in CONDITIONS)) throw new Error('Unknown condition: ' + name + ' (choose ' + Object.keys(CONDITIONS).join(', ') + ')')
}

const stats = values => {
  const sorted = [...values].sort((a, b) => a - b)
  const at = q => sorted[Math.min(sorted.length - 1, Math.max(0, Math.round((sorted.length - 1) * q)))]
  return { p50: Number(at(0.5).toFixed(2)), p95: Number(at(0.95).toFixed(2)), max: Number(sorted.at(-1).toFixed(2)) }
}
const PHASES = ['handled', 'syncFrame', 'inDom', 'laidOut', 'settled', 'frameGap']

/** Page-side: build the host-shaped shell, the controller and the fixtures. */
function setup(config) {
  const state = {
    workspaces: { items: [], archivedSessionIds: [], pinnedSessionIds: [] },
    sessions: { ids: [], byId: {}, phase: 'ready' },
    menu: null,
  }
  const listeners = new Map()
  const sourceOf = key => ({
    getSnapshot: () => state[key],
    subscribe(fn) {
      const set = listeners.get(key) ?? new Set()
      set.add(fn)
      listeners.set(key, set)
      return () => set.delete(fn)
    },
  })
  const emit = key => { for (const fn of listeners.get(key) ?? []) fn() }

  const workspaces = []
  const byId = {}
  const ids = []
  for (let w = 0; w < config.workspaces; w++) {
    const workspaceId = 'w' + w
    const sessionIds = []
    for (let s = 0; s < config.sessionsPerWorkspace; s++) {
      const id = 'w' + w + '-s' + s
      sessionIds.push(id)
      ids.push(id)
      byId[id] = { id, title: 'Session ' + w + '.' + s, blank: false, origin: 'user', updatedAt: 1000 + w * 100 + s }
    }
    workspaces.push({ workspaceId, title: 'Project ' + w, path: 'C:/work/project-' + w, sessionIds })
  }
  state.workspaces = { items: workspaces, archivedSessionIds: [], pinnedSessionIds: [] }
  state.sessions = { ids, byId, phase: 'ready' }

  const calls = []
  const root = document.createElement('div')
  root.id = 'app'
  root.innerHTML = [
    '<div id="sidebarCol">',
    '<aside data-slot="sidebar">',
    '<div id="sbRoot">',
    '<div id="logoRow"><div data-slot="sidebar.brand.name"><span>DSH</span></div>'
      + '<button data-sidebar-toggle aria-label="收起侧栏"><svg viewBox="0 0 16 16"></svg></button></div>',
    '<div id="newSessionRow"><div data-slot="sidebar.session.action">'
      + '<button aria-label="新建会话"><span>+</span></button></div></div>',
    '<div id="region">',
    '<div data-sidebar-scrollport>',
    '<div data-sidebar-workspace-header>',
    '<span class="stock-title">工作区</span>',
    '<div class="searchSlot"><div class="search">',
    '<input type="text" tabindex="-1" aria-label="搜索会话">',
    '<button class="searchButton" aria-label="搜索会话">S</button>',
    '</div></div>',
    '<div class="headerActions">',
    '<button class="iconButton" aria-label="视图选项">V</button>',
    '<button class="iconButton" aria-label="添加工作区">+</button>',
    '</div></div>',
    '<nav aria-label="panel nav">',
    '<div><button aria-label="聊天" aria-current="page"><span>chat</span><span class="label">聊天</span></button></div>',
    '<div><button aria-label="插件"><span>puzzle</span><span class="label">插件</span></button></div>',
    '<div><button aria-label="Bots"><span>bot</span><span class="label">Bots</span></button></div>',
    '<div><button aria-label="设置"><span>gear</span><span class="label">设置</span></button></div>',
    '</nav>',
    '<div data-slot="sidebar.workspaces"><div data-sidebar-list-area></div></div>',
    '</div>',
    '</div>',
    '<div id="footRow"><div id="footInner"><div data-slot="sidebar.settings"><div>'
      + '<button aria-haspopup="menu" aria-label="账号"><span>avatar</span></button></div></div></div></div>',
    '</div>',
    '</aside>',
    '</div>',
    '<div id="centerCol"><div id="centerWrap"><div data-slot="main">',
    '<div id="conversation"></div>',
    '<div id="composer"><div class="box"><textarea aria-label="composer"></textarea></div>'
      + '<div class="hint"><span>Enter 发送</span></div></div>',
    '</div></div></div>',
  ].join('')
  document.body.replaceChildren(root)

  const list = root.querySelector('[data-sidebar-list-area]')
  const rows = new Map()
  for (const workspace of workspaces) {
    const group = document.createElement('div')
    group.className = 'group'
    const header = document.createElement('div')
    header.dataset.rowKey = 'workspace:' + workspace.workspaceId
    header.setAttribute('role', 'treeitem')
    header.setAttribute('aria-expanded', 'true')
    header.innerHTML = '<button data-context-menu-trigger aria-label="' + workspace.workspaceId + ' 操作">…</button>'
      + '<button aria-label="在 ' + workspace.workspaceId + ' 中新建会话">＋</button>'
      + '<span class="name">' + workspace.title + '</span>'
    group.appendChild(header)
    for (const id of workspace.sessionIds) {
      const row = document.createElement('div')
      row.dataset.rowKey = 'session:' + id
      row.setAttribute('role', 'treeitem')
      row.setAttribute('aria-current', 'false')
      row.innerHTML = '<span class="status"><svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="3"></circle></svg></span>'
        + '<span class="title">' + byId[id].title + '</span>'
        + '<button aria-label="会话操作">…</button>'
      group.appendChild(row)
      rows.set(id, row)
    }
    list.appendChild(group)
  }

  function renderConversation(sessionId) {
    const conversation = document.getElementById('conversation')
    const fragment = document.createDocumentFragment()
    for (let index = 0; index < config.messages; index++) {
      const article = document.createElement('article')
      article.dataset.messageRole = index % 3 === 0 ? 'assistant' : 'user'
      article.dataset.seq = String(index)
      const code = index % 7 === 0
        ? '<pre class="code"><code><span class="line">const value = ' + index + '</span>'
          + '<span class="line">console.log(value)</span></code></pre>'
        : ''
      const tools = index % 11 === 0
        ? '<div class="tool" data-tool="read"><div class="tool-head"><span class="tool-name">read</span>'
          + '<span class="tool-state">完成</span></div><pre class="tool-body">' + 'x'.repeat(120) + '</pre></div>'
        : ''
      article.innerHTML = '<div class="avatar"><svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="7"></circle></svg></div>'
        + '<div class="body"><div class="meta"><span class="who">' + (index % 3 === 0 ? 'DeepSeek' : 'You') + '</span>'
        + '<span class="time">12:' + String(index).padStart(2, '0') + '</span></div>'
        + '<div class="text"><p>' + (sessionId ?? 'draft') + ' message ' + index + '</p>'
        + '<p class="second">第二段：历史消息的正文，包含代码块与工具输出。</p></div>'
        + code + tools + '</div>'
      fragment.appendChild(article)
    }
    conversation.replaceChildren(fragment)
  }
  renderConversation(null)

  const contextMenus = {
    active: {
      getSnapshot: () => state.menu,
      subscribe(fn) {
        const set = listeners.get('menu') ?? new Set()
        set.add(fn)
        listeners.set('menu', set)
        return () => set.delete(fn)
      },
    },
    register() { return () => {} },
    open(target) { state.menu = target; emit('menu') },
    close() { if (state.menu !== null) { state.menu = null; emit('menu') } },
  }
  const uiWorkspace = {
    openSession(id) { calls.push(['openSession', id]); return Promise.resolve() },
    openWorkspace(id) { calls.push(['openWorkspace', id]); return Promise.resolve() },
    startSession(id) { calls.push(['startSession', id]) },
  }
  const layout = {
    getSnapshot: () => ({ layoutInfo: { sidebar: 320 } }),
    subscribe: () => () => {},
    actions: { setSidebar() {} },
  }
  let disposeSwitcher = null
  function mountSwitcher() {
    disposeSwitcher = globalThis.WorkspaceSwitcherBench.createWorkspaceSwitcher({
      workspaces: { list: sourceOf('workspaces') },
    sessions: { list: sourceOf('sessions') },
    uiWorkspace,
    contextMenus,
      slots: { entries: name => name === 'root' ? [{ store: { create: () => layout } }] : [] },
      t: (key, params = {}) => ({
        'workspace.switch': '切换工作区',
        'workspace.ungrouped': '未分组',
        'workspace.defaultName': '默认工作区',
        'workspace.moreActions': '工作区“{name}”的操作',
        'workspace.newSessionIn': '在“{name}”中新建会话',
      })[key]?.replaceAll('{name}', params.name ?? '') ?? key,
    })
  }
  mountSwitcher()

  function openSession(id) {
    for (const row of rows.values()) row.setAttribute('aria-current', 'false')
    rows.get(id)?.setAttribute('aria-current', 'true')
    for (const sessionId of ids) {
      const summary = byId[sessionId]
      if (summary.retainedBy) delete summary.retainedBy
    }
    byId[id].retainedBy = { mainView: 1 }
    renderConversation(id)
    emit('sessions')
  }
  for (const [id, row] of rows) row.addEventListener('click', () => openSession(id))

  globalThis.__frameGap = 0
  let last = performance.now()
  let running = true
  const tick = now => {
    const gap = now - last
    last = now
    if (gap > globalThis.__frameGap) globalThis.__frameGap = gap
    if (running) requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
  globalThis.__stopFrames = () => { running = false }

  globalThis.__bench = {
    remount() {
      // A fresh controller per condition: no pending timer or held selection
      // can leak into the next measurement.
      disposeSwitcher?.()
      disposeSwitcher = null
      document.querySelector('[data-chat-toolbox-workspace-switcher]')?.remove()
      mountSwitcher()
    },
    state,
    emit,
    calls,
    ids,
    rows,
    openSession,
    renderConversation,
    reset(index) { calls.length = 0; openSession(ids[index % ids.length]) },
    click(id) { rows.get(id).dispatchEvent(new MouseEvent('click', { bubbles: true })) },
  }
  return { rows: document.querySelectorAll('[data-row-key]').length, nodes: document.getElementsByTagName('*').length }
}

/** Page-side: set the condition stylesheet and the optional DS Bot shell marker. */
function applyCondition(css, dsbot, probeFlat) {
  const existing = document.getElementById('bench-activity-bar')
  if (existing) existing.remove()
  document.querySelector('[data-bench-dsbot]')?.remove()
  const root = document.getElementById('sbRoot')
  const region = document.getElementById('region')
  for (const [node, name, on] of [[root, 'data-mr-probe-root', probeFlat], [root, 'data-mr-probe-wide', probeFlat],
    [region, 'data-mr-probe-region', probeFlat]]) {
    if (on) node.setAttribute(name, '')
    else node.removeAttribute(name)
  }
  if (dsbot) {
    const shell = document.createElement('div')
    shell.className = 'bt-leftcol'
    shell.setAttribute('data-bench-dsbot', '')
    document.body.appendChild(shell)
  }
  globalThis.__bench?.remount?.()
  if (!css) return 0
  const style = document.createElement('style')
  style.id = 'bench-activity-bar'
  style.textContent = css
  document.head.appendChild(style)
  return css.length
}

/** Page-side: the history-switch scenario, mirroring the diagnosis phases. */
async function runHistory(config) {
  const bench = globalThis.__bench
  const nextFrame = () => new Promise(resolve => {
    const timer = setTimeout(resolve, 250)
    requestAnimationFrame(() => { clearTimeout(timer); resolve() })
  })
  const samplesOut = []
  for (let index = 0; index < config.cycles; index++) {
    bench.reset(index + config.bias)
    await nextFrame()
    await nextFrame()
    globalThis.__frameGap = 0
    const id = bench.ids[index % bench.ids.length]
    const started = performance.now()
    bench.click(id)
    const handled = performance.now() - started
    const conversation = document.getElementById('conversation')
    const lastMessage = conversation.lastElementChild
    const inDom = performance.now() - started
    void lastMessage.getBoundingClientRect()
    void document.body.offsetHeight
    const laidOut = performance.now() - started
    await nextFrame()
    const syncFrame = performance.now() - started
    await nextFrame()
    await nextFrame()
    const settled = performance.now() - started
    samplesOut.push({
      index,
      handled: Number(handled.toFixed(2)),
      syncFrame: Number(syncFrame.toFixed(2)),
      inDom: Number(inDom.toFixed(2)),
      laidOut: Number(laidOut.toFixed(2)),
      settled: Number(settled.toFixed(2)),
      frameGap: Number(globalThis.__frameGap.toFixed(2)),
    })
  }
  return samplesOut
}

/** Page-side: a wheel delta sequence at a fixed interval; count switches and navigations. */
async function runWheel(config) {
  const bench = globalThis.__bench
  const nameOf = () => document.querySelector('[data-chat-toolbox-workspace-name]')
  if (!nameOf()) return { fatal: 'switcher name control missing' }
  const nextFrame = () => new Promise(resolve => {
    const timer = setTimeout(resolve, 250)
    requestAnimationFrame(() => { clearTimeout(timer); resolve() })
  })
  // Each run starts from a fresh controller so no timer from the previous run
  // can move the main Session while this one is being measured.
  bench.remount()
  await nextFrame()
  bench.reset(0)
  await nextFrame()
  // Re-read after the remount: the old node is detached and keeps its last text.
  const name = nameOf()
  const before = bench.calls.length
  const deltas = config.deltas ?? Array.from({ length: config.notches }, () => config.delta)
  const titles = [name.textContent]
  const started = performance.now()
  for (const [i, delta] of deltas.entries()) {
    if (i > 0) {
      const wait = config.intervalMs - (performance.now() - started - i * config.intervalMs)
      if (wait > 0) await new Promise(resolve => setTimeout(resolve, wait))
    }
    name.dispatchEvent(new WheelEvent('wheel', {
      deltaY: delta, deltaMode: 0, bubbles: true, cancelable: true,
    }))
    titles.push(name.textContent)
  }
  const observedAt = performance.now() - started
  await new Promise(resolve => setTimeout(resolve, config.settleMs))
  const opens = bench.calls.slice(before)
  return {
    notches: deltas.length,
    distinctNames: new Set(titles).size,
    names: titles,
    opens: opens.map(entry => entry[0] + ':' + entry[1]),
    navigations: opens.length,
    finalName: name.textContent,
    startName: titles[0],
    observedAt: Number(observedAt.toFixed(2)),
  }
}
const report = { generatedAt: new Date().toISOString(), samples, scenario, conditions: {} }

await withIsolatedPage(1360, 900, async (cdp, resize) => {
  await resize(1360, 900)
  await cdp.send('Performance.enable')
  const baseline = {
    workspaces: 6, sessionsPerWorkspace: 4, messages: 50, cycles: samples, bias: 3,
    notches: 6, delta: 100, intervalMs, settleMs: 500,
  }
  const metricNames = ['RecalcStyleDuration', 'LayoutDuration', 'ScriptDuration', 'TaskDuration', 'RecalcStyleCount', 'LayoutCount']
  const readMetrics = async () => {
    const { metrics } = await cdp.send('Performance.getMetrics')
    return Object.fromEntries(metrics.filter(metric => metricNames.includes(metric.name)).map(metric => [metric.name, metric.value]))
  }
  const diff = (before, after) => Object.fromEntries(metricNames.map(name => {
    const raw = (after[name] ?? 0) - (before[name] ?? 0)
    return [name, Number((raw * (name.endsWith('Duration') ? 1000 : 1)).toFixed(2))]
  }))

  // BENCH_SWITCHER points at a preserved controller (for example the 4.1.0
  // copy) to prove these assertions fail on the old behaviour.
  await loadBrowserModule(cdp, process.env.BENCH_SWITCHER ?? 'src/client/workspace-switcher.js', 'WorkspaceSwitcherBench')
  // The optimized sheet matches on the markers this module maintains, so the
  // harness mounts the real one and re-runs a pass after each condition change.
  await loadBrowserModule(cdp, 'src/client/sidebar-markers.js', 'SidebarMarkersBench')
  await evaluate(cdp, () => {
    document.documentElement.setAttribute('data-windows-titlebar', '')
    document.documentElement.style.setProperty('--dsw-alias-label-secondary', '#666')
    document.documentElement.style.setProperty('--dsw-alias-label-tertiary', '#8a8a8a')
    document.documentElement.style.setProperty('--dsw-alias-label-primary', '#222')
    document.documentElement.style.setProperty('--dsw-alias-interactive-bg-hover', '#ececec')
    document.documentElement.style.setProperty('--dsw-alias-border-l3', '#e3e3e3')
    document.documentElement.style.setProperty('--dsw-specific-sidebar-fill', '#f7f8fa')
    const css = document.createElement('style')
    css.textContent = [
      '* { box-sizing: border-box; }',
      'html, body { margin: 0; height: 100%; font: 13px/1.5 system-ui, "Segoe UI", sans-serif; }',
      '#app { display: flex; height: 100vh; align-items: stretch; }',
      '#sidebarCol { flex: none; width: 320px; }',
      '[data-slot="sidebar"] { height: 100%; }',
      '#sbRoot { display: flex; flex-direction: column; height: 100%; position: relative; }',
      '#logoRow { display: flex; align-items: center; gap: 8px; height: 44px; padding: 0 8px; }',
      '#logoRow > div { flex: 1; }',
      '#logoRow button { width: 28px; height: 28px; }',
      '#newSessionRow { padding: 0 8px; }',
      '#newSessionRow button { width: 100%; height: 34px; }',
      '#region { flex: 1; min-height: 0; }',
      '[data-sidebar-scrollport] { display: flex; flex-direction: column; height: 100%;'
        + ' position: relative; container-type: size; overflow: hidden; }',
      '[data-sidebar-workspace-header] { display: flex; align-items: center; gap: 4px; height: 36px; padding: 0 8px; }',
      '[data-sidebar-workspace-header] .stock-title { flex: 1; color: #8a8a8a; white-space: nowrap; }',
      '[data-sidebar-workspace-header] .searchSlot { display: flex; }',
      '[data-sidebar-workspace-header] .search { display: flex; align-items: center; }',
      '[data-sidebar-workspace-header] input { width: 0; min-width: 0; opacity: 0; border: 0; }',
      '[data-sidebar-workspace-header] .headerActions { display: flex; gap: 4px; }',
      '[data-sidebar-workspace-header] button { width: 28px; height: 28px; border: 0; background: transparent; }',
      'nav { display: flex; flex-direction: column; gap: 2px; width: 100%; }',
      'nav div { display: flex; }',
      'nav button { display: flex; align-items: center; gap: 8px; width: 100%; height: 32px; border: 0; background: transparent; }',
      '[data-slot="sidebar.workspaces"] { min-height: 0; overflow: hidden; }',
      '[data-sidebar-list-area] { height: 100%; overflow-y: auto; padding: 4px 8px; }',
      '[data-row-key] { display: flex; align-items: center; gap: 6px; height: 28px; padding: 0 6px; border-radius: 6px; }',
      '[data-row-key^="workspace:"] { font-weight: 600; margin-top: 6px; }',
      '[data-row-key][aria-current="true"] { background: #e8f0fe; }',
      '[data-row-key] .title { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
      '#footRow { padding: 8px; }',
      '[data-slot="sidebar.settings"] > div { display: flex; }',
      '[data-slot="sidebar.settings"] button { display: flex; gap: 8px; width: 100%; height: 36px; border: 0; background: transparent; }',
      '#centerCol { flex: 1; min-width: 0; }',
      '#centerWrap { height: 100%; }',
      '[data-slot="main"] { display: flex; flex-direction: column; height: 100%; }',
      '#conversation { flex: 1; min-height: 0; overflow-y: auto; padding: 16px 24px; }',
      '#conversation article { display: flex; gap: 10px; padding: 6px 0; }',
      '#conversation .avatar { flex: none; width: 28px; height: 28px; }',
      '#conversation .avatar svg { width: 28px; height: 28px; }',
      '#conversation .body { flex: 1; min-width: 0; }',
      '#conversation .meta { display: flex; gap: 8px; color: #666; }',
      '#conversation p { margin: 2px 0; }',
      '#conversation pre { margin: 4px 0; padding: 6px 8px; background: #f2f3f5; border-radius: 6px; font: 12px/1.4 ui-monospace, monospace; }',
      '#conversation .line { display: block; }',
      '#conversation .tool { border: 1px solid #e3e3e3; border-radius: 6px; padding: 4px 8px; margin: 4px 0; }',
      '#conversation .tool-head { display: flex; gap: 8px; color: #666; }',
      '#conversation .tool-body { white-space: pre-wrap; }',
      '#composer { flex: none; padding: 12px 24px 20px; }',
      '#composer .box { border: 1px solid #ddd; border-radius: 10px; padding: 8px; }',
      '#composer textarea { width: 100%; height: 48px; resize: none; border: 0; font: inherit; }',
    ].join('\n')
    document.head.appendChild(css)
  })

  report.dom = await evaluate(cdp, setup, baseline)
  report.before = { path: beforeSheet ? BEFORE_PATH : null, cssBytes: beforeSheet?.length ?? 0, guard: beforeGuard.length }
  await evaluate(cdp, (attr) => {
    const api = globalThis.SidebarMarkersBench
    let marks = { previous: new Map(), agentMode: undefined }
    globalThis.__markNow = () => { marks = api.applySidebarMarks(document, marks).state }
    globalThis.__markNow()
    return { agent: document.documentElement.hasAttribute(attr), marked: marks.previous.size }
  }, 'data-ctb-agent').then(result => { report.markers = result })

  for (const condition of conditions) {
    await evaluate(cdp, applyCondition, CONDITIONS[condition], DSBOT_CONDITIONS.has(condition), PROBE_FLAT_CONDITIONS.has(condition))
    await evaluate(cdp, () => { globalThis.__markNow?.(); return 0 })
    const entry = { cssBytes: CONDITIONS[condition].length, history: null, wheel: null }
    if (scenario === 'all' || scenario === 'history') {
      await evaluate(cdp, runHistory, { ...baseline, cycles: 4, bias: 0 })
      const before = await readMetrics()
      const history = await evaluate(cdp, runHistory, baseline)
      const after = await readMetrics()
      entry.history = {
        samples: history,
        p50: Object.fromEntries(PHASES.map(key => [key, stats(history.map(sample => sample[key])).p50])),
        p95: Object.fromEntries(PHASES.map(key => [key, stats(history.map(sample => sample[key])).p95])),
        max: Object.fromEntries(PHASES.map(key => [key, stats(history.map(sample => sample[key])).max])),
        counters: diff(before, after),
      }
    }
    if (scenario === 'all' || scenario === 'wheel') {
      entry.wheel = await evaluate(cdp, runWheel, baseline)
      // The extra wheel runs are the acceptance gate, not a timing measurement,
      // so they only execute when the run is asked to assert.
      if (assertMode && !condition.startsWith('probe-')) {
        entry.single = await evaluate(cdp, runWheel, { ...baseline, deltas: [baseline.delta] })
        entry.intervals = {}
        for (const interval of [60, 100, 200, 300]) {
          entry.intervals[interval] = await evaluate(cdp, runWheel, { ...baseline, intervalMs: interval })
        }
        entry.reverse = await evaluate(cdp, runWheel, {
          ...baseline,
          deltas: [100, 100, 100, -100, -100, -100],
        })
      }
    }
    // Deterministic frame for the pixel comparison: same view, same scroll.
    await evaluate(cdp, () => {
      globalThis.__bench.reset(0)
      globalThis.__frameGap = 0
      document.getElementById('conversation').scrollTop = 0
      document.getElementById('app').scrollTop = 0
      if (document.activeElement?.blur) document.activeElement.blur()
      return 0
    })
    await new Promise(resolve => setTimeout(resolve, 260))
    const shot = await cdp.send('Page.captureScreenshot', { format: 'png' })
    const png = Buffer.from(shot.data, 'base64')
    entry.screenshot = createHash('sha256').update(png).digest('hex').slice(0, 16)
    if (shotDir) {
      await mkdir(shotDir, { recursive: true })
      await writeFile(join(shotDir, condition + '.png'), png)
    }
    report.conditions[condition] = entry
  }
})

const pad = (text, width) => String(text).padEnd(width)
const lines = []
const header = ['condition', 'cssKB', 'sync p50', 'inDOM p50', 'layout p50', 'gap max', 'style ms', 'layout ms', 'script ms']
lines.push(header.map((cell, index) => pad(cell, index === 0 ? 18 : 11)).join(''))
for (const [name, entry] of Object.entries(report.conditions)) {
  const history = entry.history
  const row = history
    ? [name, (entry.cssBytes / 1024).toFixed(1), history.p50.syncFrame, history.p50.inDom, history.p50.laidOut,
      history.max.frameGap, history.counters.RecalcStyleDuration, history.counters.LayoutDuration, history.counters.ScriptDuration]
    : [name, (entry.cssBytes / 1024).toFixed(1), '-', '-', '-', '-', '-', '-', '-']
  lines.push(row.map((cell, index) => pad(cell, index === 0 ? 18 : 11)).join(''))
}

console.log('\n== history switch (plugin-attributable, isolated page, ms) ==')
console.log(lines.join('\n'))

if (scenario !== 'history') {
  console.log('\n== wheel switcher (6 notches per run) ==')
  for (const [name, entry] of Object.entries(report.conditions)) {
    if (!entry.wheel || entry.wheel.fatal) {
      console.log(pad(name, 18) + (entry.wheel?.fatal ?? 'not measured'))
      continue
    }
    const line = intervals => Object.entries(intervals ?? {}).map(([gap, run]) =>
      gap + 'ms:' + run.navigations + '/' + run.distinctNames).join('  ')
    console.log(pad(name, 18) + 'notches ' + entry.wheel.notches + ' | names ' + entry.wheel.distinctNames
      + ' | navigations ' + entry.wheel.navigations + ' | final ' + entry.wheel.finalName)
    if (entry.intervals) console.log(pad('', 18) + 'nav/names by gap  ' + line(entry.intervals))
    if (entry.single) console.log(pad('', 18) + 'single ' + entry.single.navigations + ' nav | reverse '
      + entry.reverse.distinctNames + ' names, ' + entry.reverse.navigations + ' nav, final '
      + entry.reverse.finalName)
  }
}

const after = report.conditions.after
const before = report.conditions.before
if (before && after) {
  console.log('\n== rendering equivalence (same page, same data) ==')
  console.log('before ' + before.screenshot + '   after ' + after.screenshot
    + (before.screenshot === after.screenshot ? '   pixel-identical' : '   DIFFERENT'))
  if (before.history && after.history) {
    const saved = before.history.counters.RecalcStyleDuration - after.history.counters.RecalcStyleDuration
    const percent = (saved / before.history.counters.RecalcStyleDuration) * 100
    console.log('style recalculation ' + before.history.counters.RecalcStyleDuration + ' -> '
      + after.history.counters.RecalcStyleDuration + ' ms (' + percent.toFixed(1) + '% less)'
      + ' · native ' + (report.conditions.native?.history?.counters.RecalcStyleDuration ?? 'n/a'))
  }
}

console.log('\nDOM ' + report.dom.nodes + ' elements / ' + report.dom.rows + ' rows · samples ' + samples
  + ' · 1360x900 DPR 1 · gpu disabled\n')

if (assertMode) {
  const failures = []
  const check = (condition, message) => { if (!condition) failures.push(message) }
  for (const [name, entry] of Object.entries(report.conditions)) {
    if (!entry.wheel || entry.wheel.fatal) {
      if (name === 'after') failures.push(name + ': ' + (entry.wheel?.fatal ?? 'no wheel data'))
      continue
    }
    // The probe conditions exist to price the mechanism, not to gate behaviour:
    // they run last in a long-lived page and their rAF timing is not stable.
    if (!entry.intervals || name.startsWith('probe-')) continue
    for (const [gap, run] of Object.entries(entry.intervals)) {
      // Every discrete notch is one intent: the visible name must advance six
      // times at every input rate, which 4.1.0 failed at 60-200ms.
      check(run.distinctNames === 6, name + ' ' + gap + 'ms: ' + run.distinctNames + '/6 names')

      if (Number(gap) <= 100) {
        check(run.navigations <= 2, name + ' ' + gap + 'ms: ' + run.navigations + ' navigations, expected <= 2')
      }
    }
    check(entry.single.navigations === 1, name + ' single notch: ' + entry.single.navigations + ' navigations')
    check(entry.reverse.distinctNames === 4, name + ' reverse: ' + entry.reverse.distinctNames + '/4 names')
    check(entry.reverse.finalName === entry.reverse.startName, name + ' reverse returned to ' + entry.reverse.finalName)
    check(entry.reverse.navigations <= 3, name + ' reverse: ' + entry.reverse.navigations + ' navigations, expected <= 3')
  }
  if (before && after) check(before.screenshot === after.screenshot, 'rendering differs between before and after')
  if (failures.length) {
    console.error('\nFAILED')
    for (const failure of failures) console.error(' - ' + failure)
    process.exitCode = 1
  } else {
    console.log('\nall wheel and rendering assertions passed\n')
  }
}

if (jsonPath) {
  await mkdir(dirname(jsonPath), { recursive: true })
  await writeFile(jsonPath, JSON.stringify(report, null, 2))
  console.log('wrote ' + jsonPath)
}
