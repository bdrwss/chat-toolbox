import test from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import renderer from 'react-test-renderer'
import {
  UNGROUPED_VIEW,
  WORKSPACE_MENU_KIND,
  WorkspaceSwitcherIcon,
  createWorkspaceSwitcher,
  createSearchResolver,
  currentMainSessionId,
  recentUngroupedSession,
  hasUngroupedSessions,
  navigationTarget,
  nextWorkspaceId,
  reconcileWorkspaceView,
  recentSessionForWorkspace,
  rowVisibleForView,
  searchResultOwner,
  sessionWorkspaceMap,
  wheelDirection,
  workspaceDisplayName,
  workspaceOrder,
} from '../../src/sidebar/workspace-switcher.js'

function workspace(id, sessionIds, extra = {}) {
  return {
    workspaceId: id,
    title: id,
    path: `C:\\work\\${id}`,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-12T00:00:00.000Z',
    sessionIds,
    ...extra,
  }
}

function session(id, workspaceId, extra = {}) {
  return {
    id,
    title: `title-${id}`,
    blank: false,
    origin: 'user',
    updatedAt: 100,
    ...(workspaceId === undefined ? {} : {}),
    ...extra,
  }
}

function sessions(rows, mainId) {
  const byId = {}
  for (const row of rows) byId[row.id] = row
  if (mainId && byId[mainId]) {
    byId[mainId] = { ...byId[mainId], retainedBy: { mainView: 1 } }
  }
  return { ids: rows.map(row => row.id), byId, phase: 'ready' }
}

function t(key, params = {}) {
  return ({
    'workspace.ungrouped': '未分组',
    'workspace.defaultName': '默认工作区',
    'workspace.switch': '切换工作区',
  })[key]?.replaceAll('{name}', params.name ?? '') ?? key
}

test('workspace order follows Host order and cycles both directions', () => {
  const items = [workspace('a', []), workspace('b', []), workspace('c', [])]
  const list = sessions([])
  assert.deepEqual(workspaceOrder(items, list), ['a', 'b', 'c'])
  assert.equal(nextWorkspaceId(['a', 'b', 'c'], 'a', -1), 'c')
  assert.equal(nextWorkspaceId(['a', 'b', 'c'], 'c', 1), 'a')
  assert.equal(nextWorkspaceId(['a', 'b', 'c'], 'b', 1), 'c')
  assert.equal(nextWorkspaceId(['a'], 'a', 1), 'a')
})

test('malformed workspace rows are ignored by every selector', () => {
  const items = [null, workspace('a', ['s-a'], { title: 'Alpha' }), {}, undefined, workspace('b', [])]
  const list = sessions([session('s-a', 'a', { title: 'title-a' })], 's-a')
  assert.deepEqual(workspaceOrder(items, list), ['a', 'b'])
  assert.equal(workspaceDisplayName(items, 'a', t), 'Alpha')
  assert.equal(reconcileWorkspaceView(undefined, items, list).view, 'a')
  assert.deepEqual(navigationTarget('a', { workspaces: items, sessions: list, archivedIds: [] }), {
    kind: 'session', sessionId: 's-a',
  })
  assert.equal(searchResultOwner(['Alpha'], { workspaces: items, sessions: list, t }), 'a')
})

test('ungrouped is offered only when a known loose Session exists', () => {
  const items = [workspace('a', ['s-a'])]
  const empty = sessions([session('s-a', 'a')])
  assert.deepEqual(workspaceOrder(items, empty), ['a'])
  const loose = sessions([session('s-a', 'a'), session('s-loose', undefined)])
  assert.deepEqual(workspaceOrder(items, loose), ['a', UNGROUPED_VIEW])
  const unknown = { ids: ['missing'], byId: {}, phase: 'ready' }
  assert.deepEqual(workspaceOrder(items, unknown), ['a'])
  const archivedOnly = sessions([session('s-a', 'a'), session('s-loose', undefined)])
  assert.equal(hasUngroupedSessions(items, archivedOnly, ['s-loose']), false)
  assert.deepEqual(workspaceOrder(items, archivedOnly, ['s-loose']), ['a'],
    'an archived loose Session has no visible row under the default filter')
  assert.deepEqual(workspaceOrder(items, loose, ['s-a']), ['a', UNGROUPED_VIEW],
    'archiving an accounted Session does not hide a different loose Session')
})

test('reconcile drops Ungrouped when its only loose Session becomes archived', () => {
  const a = workspace('a', ['s-a'])
  const loose = sessions([session('s-a', 'a'), session('s-loose', undefined)], 's-loose')
  const state = reconcileWorkspaceView(undefined, [a], loose)
  assert.equal(state.view, UNGROUPED_VIEW)
  const archived = reconcileWorkspaceView(state, [a], loose, undefined, ['s-loose'])
  assert.equal(archived.view, 'a')
})

test('wheel accumulates small deltas, locks after a step and ignores the lock window', () => {
  let state = { accumulated: 0 }
  state = wheelDirection(state, 20, 0)
  assert.equal(state.direction, 0)
  assert.equal(state.accumulated, 20)
  state = wheelDirection(state, 35, 10)
  assert.equal(state.direction, 1)
  assert.equal(state.accumulated, 0)
  assert.equal(wheelDirection(state, 100, 20).direction, 0)
  assert.equal(wheelDirection(state, -100, 300).direction, -1)
})

test('recent Session selection skips blanks, subagents and archived rows', () => {
  const ws = workspace('a', ['blank', 'old', 'new', 'child', 'archived'])
  const list = sessions([
    session('blank', 'a', { blank: true, updatedAt: 900 }),
    session('old', 'a', { updatedAt: 100 }),
    session('new', 'a', { updatedAt: 300 }),
    session('child', 'a', { origin: 'subagent', updatedAt: 800 }),
    session('archived', 'a', { updatedAt: 700 }),
  ])
  assert.equal(recentSessionForWorkspace(ws, list, ['archived']), 'new')
  assert.deepEqual(navigationTarget('a', {
    workspaces: [ws], sessions: list, archivedIds: ['archived', 'new', 'old'],
  }), { kind: 'workspace', workspaceId: 'a' })
})

test('view follows the main Session and falls back safely when its Workspace is deleted', () => {
  const a = workspace('a', ['s-a'])
  const b = workspace('b', ['s-b'])
  const list = sessions([session('s-a', 'a'), session('s-b', 'b')], 's-a')
  const initial = reconcileWorkspaceView(undefined, [a, b], list)
  assert.equal(initial.view, 'a')
  assert.equal(initial.lastMainId, 's-a')

  const switched = reconcileWorkspaceView(initial, [a, b], sessions([
    session('s-a', 'a'), session('s-b', 'b'),
  ], 's-b'))
  assert.equal(switched.view, 'b')
  assert.equal(switched.lastMainId, 's-b')

  const removed = reconcileWorkspaceView({ ...switched, order: ['a', 'b'] }, [a], sessions([
    session('s-a', 'a'), session('s-b', 'b'),
  ], 's-b'))
  assert.equal(removed.view, UNGROUPED_VIEW)

  const navigatedAway = reconcileWorkspaceView({ ...removed, lastMainId: 's-b' }, [a], sessions([
    session('s-a', 'a'), session('s-b', 'b'),
  ], 's-a'))
  assert.equal(navigatedAway.view, 'a')
})

test('removing multiple workspaces keeps the nearest survivor, preferring the next on a tie', () => {
  const state = { initialized: true, view: 'gone', order: ['a', 'b', 'gone', 'c', 'd'] }
  const fallback = (...ids) => reconcileWorkspaceView(state, ids.map(id => workspace(id, [])), sessions([])).view
  assert.equal(fallback('a', 'd'), 'd')
  assert.equal(fallback('a', 'b', 'd'), 'b')
  assert.equal(fallback('x'), 'x')
})

test('a pending fast switch is not pulled back by a late previous main Session', () => {
  const a = workspace('a', ['s-a'])
  const b = workspace('b', ['s-b'])
  const c = workspace('c', ['s-c'])
  const rows = [session('s-a', 'a'), session('s-b', 'b'), session('s-c', 'c')]
  let state = reconcileWorkspaceView(undefined, [a, b, c], sessions(rows, 's-a'))
  state = { ...state, view: 'c', pendingView: 'c', pendingSince: 100 }
  const lateB = reconcileWorkspaceView(state, [a, b, c], sessions(rows, 's-b'), 200)
  assert.equal(lateB.view, 'c')
  assert.equal(lateB.pendingView, 'c')
  const landedC = reconcileWorkspaceView(lateB, [a, b, c], sessions(rows, 's-c'), 300)
  assert.equal(landedC.view, 'c')
  assert.equal(landedC.pendingView, undefined)
  assert.equal(landedC.lastMainId, 's-c')
})

test('landing in Ungrouped releases pending navigation before the next external switch', () => {
  const items = [workspace('a', ['s-a'])]
  const rows = [session('s-a', 'a'), session('loose')]
  const initial = reconcileWorkspaceView(undefined, items, sessions(rows, 's-a'))
  const pending = { ...initial, pendingView: UNGROUPED_VIEW, view: UNGROUPED_VIEW, pendingSince: 100 }
  const clearing = reconcileWorkspaceView(pending, items, sessions(rows), 101)
  assert.equal(clearing.pendingView, UNGROUPED_VIEW)
  const landed = reconcileWorkspaceView(clearing, items, sessions(rows, 'loose'), 102)
  assert.equal(landed.pendingView, undefined)
  assert.equal(landed.lastMainId, 'loose')
  assert.equal(reconcileWorkspaceView(landed, items, sessions(rows, 's-a'), 103).view, 'a')
})

test('workspace rows and Session rows filter by Host membership without deleting them', () => {
  const membership = new Map([['s-a', 'a'], ['s-b', 'b']])
  assert.equal(rowVisibleForView('workspace:a', 'a', membership), false)
  assert.equal(rowVisibleForView('session:s-a', 'a', membership), true)
  assert.equal(rowVisibleForView('session:s-b', 'a', membership), false)
  assert.equal(rowVisibleForView('session:s-loose', UNGROUPED_VIEW, membership), true)
  assert.equal(rowVisibleForView('overflow:a', 'a', membership), true)
  assert.equal(rowVisibleForView('overflow:', UNGROUPED_VIEW, membership), true)
  assert.equal(rowVisibleForView('overflow:b', 'a', membership), false)
})

test('search ownership uses exact workspace and title text and fails closed when ambiguous', () => {
  const a = workspace('a', ['s-a'], { title: 'Alpha' })
  const b = workspace('b', ['s-b', 's-c'], { title: 'Beta' })
  const list = sessions([
    session('s-a', 'a', { title: 'Shared title' }),
    session('s-b', 'b', { title: 'Shared title' }),
    session('s-c', 'b', { title: 'Beta-specific' }),
  ])
  assert.equal(searchResultOwner(['Alpha', 'Anything'], { workspaces: [a, b], sessions: list, t }), 'a')
  assert.equal(searchResultOwner(['Beta-specific'], { workspaces: [a, b], sessions: list, t }), 'b')
  assert.equal(searchResultOwner(['Shared title'], { workspaces: [a, b], sessions: list, t }), undefined)
  assert.equal(searchResultOwner(['Unknown workspace'], { workspaces: [a, b], sessions: list, t }), undefined)
})

test('one search pass shares the index without narrowing later rows or reusing stale titles', () => {
  const list = sessions([session('x', 'a'), session('y', 'b'), session('loose', undefined, { cwd: '/tmp/other' })])
  let reads = 0
  const a = workspace('a', [], { title: 'Same' })
  Object.defineProperty(a, 'sessionIds', { get() { reads++; return ['x'] } })
  const catalog = { sessions: list, workspaces: [a, workspace('b', ['x', 'y'], { title: 'Same' })], t }
  const resolve = createSearchResolver(catalog)
  assert.equal(resolve(['Same', 'title-x']), 'a')
  assert.equal(resolve(['Same', 'title-y']), 'b')
  assert.equal(resolve(['Same']), undefined)
  assert.equal(resolve(['other', 'title-x']), UNGROUPED_VIEW)
  assert.equal(reads, 1)
  list.byId.x.title = 'Renamed'
  assert.equal(createSearchResolver(catalog)(['title-x']), undefined)
  assert.equal(createSearchResolver(catalog)(['Renamed']), 'a')
})

test('most recent picks the lexically first tie in either view', () => {
  const list = sessions([session('b'), session('a'), session('z', undefined, { updatedAt: 500 })])
  assert.equal(recentSessionForWorkspace(workspace('ws', ['b', 'a']), list), 'a')
  assert.equal(recentUngroupedSession([workspace('ws', ['z'])], list), 'a')
})

function createSource(initial) {
  let state = initial
  const listeners = new Set()
  return {
    getSnapshot: () => state,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
    set(next) { state = next; for (const fn of [...listeners]) fn() },
  }
}

function menuWithResolver(onResolve) {
  return {
    active: createSource(null),
    register(definition) {
      if (definition.target === WORKSPACE_MENU_KIND) onResolve(definition.resolve)
      return () => {}
    },
    close() {}, open() {},
  }
}

function fakeDocument() {
  const element = () => ({
    style: {},
    children: [],
    setAttribute() {},
    removeAttribute() {},
    hasAttribute() { return false },
    addEventListener() {},
    removeEventListener() {},
    appendChild() {},
    querySelector() { return null },
    querySelectorAll() { return [] },
    remove() {},
  })
  return {
    head: { appendChild() {} },
    body: {},
    documentElement: element(),
    createElement: element,
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener() {},
    removeEventListener() {},
  }
}

test('the controller keeps working when the Host list contains malformed rows', async () => {
  const list = sessions([session('s-a', 'a')])
  const workspaceSource = createSource({ items: [null, workspace('a', ['s-a']), {}], archivedSessionIds: [], pinnedSessionIds: [] })
  const errors = []
  let resolveMenu
  const dispose = createWorkspaceSwitcher({
    workspaces: { list: workspaceSource }, sessions: { list: createSource(list) },
    uiWorkspace: { openSession() {}, openWorkspace() { return Promise.resolve() }, startSession() {} },
    contextMenus: menuWithResolver(resolve => { resolveMenu = resolve }),
    onError: (message, error) => errors.push(error.message), t,
    document: fakeDocument(), window: {},
  })
  assert.deepEqual(resolveMenu().map(action => action.id), ['workspace:a'])
  await assert.doesNotReject(async () => {
    workspaceSource.set({ items: [null, workspace('a', ['s-a']), undefined], archivedSessionIds: [], pinnedSessionIds: [] })
    await new Promise(resolve => setImmediate(resolve))
  })
  assert.deepEqual(errors, [])
  dispose()
})

test('the switcher menu omits Ungrouped when its only loose Session is archived', () => {
  const a = workspace('a', ['s-a'])
  const list = sessions([session('s-a', 'a'), session('s-loose', undefined)], 's-a')
  const workspaceSource = createSource({ items: [a], archivedSessionIds: ['s-loose'], pinnedSessionIds: [] })
  const sessionSource = createSource(list)
  let resolveMenu
  const contextMenus = menuWithResolver(resolve => { resolveMenu = resolve })
  const dispose = createWorkspaceSwitcher({
    workspaces: { list: workspaceSource }, sessions: { list: sessionSource },
    uiWorkspace: { openSession() {}, openWorkspace() { return Promise.resolve() }, startSession() {} },
    contextMenus, t, document: fakeDocument(), window: {},
  })
  assert.deepEqual(resolveMenu().map(action => action.id), ['workspace:a'])
  dispose()
})

test('menu-driven A→B navigation only opens B and never controls or releases A', async () => {
  const a = workspace('a', ['s-a'])
  const b = workspace('b', ['s-b'])
  const list = sessions([session('s-a', 'a'), session('s-b', 'b')], 's-a')
  const workspaceSource = createSource({ items: [a, b], archivedSessionIds: [], pinnedSessionIds: [] })
  const sessionSource = createSource(list)
  const calls = []
  let resolveMenu
  const contextMenus = menuWithResolver(resolve => { resolveMenu = resolve })
  const forbidden = ['cancel', 'stop', 'archive', 'delete', 'release', 'prompt']
  const uiWorkspace = {
    openSession(id) { calls.push(['openSession', id]) },
    openWorkspace(id) { calls.push(['openWorkspace', id]); return Promise.resolve() },
    startSession(id) { calls.push(['startSession', id]) },
    archiveSession() { calls.push(['archiveSession']); throw new Error('must not archive') },
  }
  const dispose = createWorkspaceSwitcher({
    workspaces: { list: workspaceSource },
    sessions: { list: sessionSource },
    uiWorkspace,
    contextMenus,
    t,
    document: fakeDocument(),
    window: {},
  })
  const actions = resolveMenu()
  const chooseB = actions.find(action => action.id === 'workspace:b')
  assert.ok(chooseB)
  chooseB.run()
  assert.deepEqual(calls, [['openSession', 's-b']])
  for (const [method] of calls) assert.equal(forbidden.includes(method), false)

  // A late update retaining A must not issue any additional navigation or
  // cancellation while B is pending.
  sessionSource.set(sessions([session('s-a', 'a'), session('s-b', 'b')], 's-a'))
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(calls, [['openSession', 's-b']])
  dispose()
})

test('a failed async session navigation can be retried without changing the source session', async tcase => {
  let menu
  const calls = []
  const errors = []
  const items = [workspace('a', ['one']), workspace('b', ['two'])]
  const dispose = createWorkspaceSwitcher({
    workspaces: { list: createSource({ items }) },
    sessions: { list: createSource(sessions([session('one', 'a'), session('two', 'b')], 'one')) },
    uiWorkspace: { async openSession(id) { calls.push(id); if (calls.length === 1) throw new Error('busy') } },
    contextMenus: { active: createSource(null), register(def) { menu = def.resolve } },
    onError: (message, error) => errors.push(error.message), t, document: fakeDocument(), window: {},
  })
  tcase.after(dispose)
  const chooseB = () => menu().find(item => item.id === 'workspace:b').run()
  chooseB()
  await new Promise(resolve => setImmediate(resolve))
  chooseB()
  assert.deepEqual(calls, ['two', 'two'])
  assert.deepEqual(errors, ['busy'])
})

test('switching away leaves the running source Session snapshot and reference untouched', () => {
  const a = workspace('a', ['s-a'])
  const b = workspace('b', ['s-b'])
  const runningA = session('s-a', 'a', { running: true, retainedBy: { mainView: 1 } })
  const source = createSource({ items: [a, b], archivedSessionIds: [], pinnedSessionIds: [] })
  const sessionSource = createSource({
    ids: ['s-a', 's-b'],
    byId: { 's-a': runningA, 's-b': session('s-b', 'b') },
    phase: 'ready',
  })
  const before = sessionSource.getSnapshot().byId['s-a']
  const calls = []
  let resolveMenu
  const contextMenus = menuWithResolver(resolve => { resolveMenu = resolve })
  const dispose = createWorkspaceSwitcher({
    workspaces: { list: source },
    sessions: { list: sessionSource },
    uiWorkspace: {
      openSession(id) { calls.push(id) },
      openWorkspace() { return Promise.resolve() },
      startSession() {},
      archiveSession() { throw new Error('archive must not be called') },
    },
    contextMenus,
    t,
    document: fakeDocument(),
    window: {},
  })
  resolveMenu().find(action => action.id === 'workspace:b').run()
  const after = sessionSource.getSnapshot().byId['s-a']
  assert.equal(after, before, 'the controller must not rewrite or replace A summary state')
  assert.equal(after.running, true)
  assert.equal(after.retainedBy.mainView, 1, 'the test snapshot is owned by Host; the controller does not release it')
  assert.deepEqual(calls, ['s-b'])
  dispose()
})

test('expanded sidebar width is raised to the five-control floor without reopening collapse', async () => {
  const a = workspace('a', ['s-a'])
  const workspaceSource = createSource({ items: [a], archivedSessionIds: [], pinnedSessionIds: [] })
  const sessionSource = createSource(sessions([session('s-a', 'a')], 's-a'))
  const layout = createSource({ layoutInfo: { sidebar: 264 } })
  const widthWrites = []
  layout.actions = {
    setSidebar(width) {
      widthWrites.push(width)
      layout.set({ layoutInfo: { sidebar: width } })
    },
  }
  const slots = {
    entries(name) {
      return name === 'root' ? [{ store: { create: () => layout } }] : []
    },
  }
  const contextMenus = {
    active: createSource(null),
    register() { return () => {} },
    close() {}, open() {},
  }
  const dispose = createWorkspaceSwitcher({
    workspaces: { list: workspaceSource }, sessions: { list: sessionSource },
    uiWorkspace: { openSession() {}, openWorkspace() { return Promise.resolve() }, startSession() {} },
    contextMenus, slots, t, document: fakeDocument(), window: {},
  })
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(widthWrites, [300])

  layout.set({ layoutInfo: { sidebar: 0 } })
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(widthWrites, [300], 'collapsed width zero must not be reopened')

  layout.set({ layoutInfo: { sidebar: 320 } })
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(widthWrites, [300], 'wide sidebars are untouched')
  dispose()
})

test('layout and menu signals share a frame without reading either catalog, and disposal cancels pending work', () => {
  const workspaces = createSource({ items: [workspace('a', ['s-a'])] })
  const catalog = createSource(sessions([session('s-a', 'a')], 's-a'))
  const layout = createSource({ layoutInfo: { sidebar: 320 } })
  layout.actions = { setSidebar() { assert.fail('unexpected width write') } }
  const menu = menuWithResolver(() => {})
  const frames = new Map()
  let reads = 0, id = 0
  for (const source of [workspaces, catalog]) {
    const read = source.getSnapshot
    source.getSnapshot = () => { reads++; return read() }
  }
  const dispose = createWorkspaceSwitcher({
    workspaces: { list: workspaces }, sessions: { list: catalog }, contextMenus: menu,
    slots: { entries: () => [{ store: { create: () => layout } }] }, document: fakeDocument(),
    window: {
      requestAnimationFrame(fn) { frames.set(++id, fn); return id },
      cancelAnimationFrame(key) { frames.delete(key) },
    },
  })
  assert.equal(reads, 2)
  reads = 0
  for (let i = 0; i < 20; i++) {
    menu.active.set(i % 2 ? null : { kind: WORKSPACE_MENU_KIND })
    layout.set({ layoutInfo: { sidebar: 320 + i } })
  }
  assert.equal(frames.size, 1)
  const run = frames.get(id)
  frames.delete(id)
  run()
  assert.equal(reads, 0)
  catalog.set({ ids: [], byId: {} })
  assert.equal(reads, 1) // Capture task transitions even when the frame never runs.
  reads = 0
  assert.equal(frames.size, 1)
  dispose()
  menu.active.set(null)
  assert.equal(frames.size, 0)
  assert.equal(reads, 0)
})

test('open menu tracks concurrent tasks per workspace until the last one stops', async () => {
  const list = sessions([session('x'), session('y'), session('z'), session('loose')], 'x')
  list.byId.y.running = list.byId.z.running = true
  const source = createSource(list)
  let resolveMenu, tree
  const dispose = createWorkspaceSwitcher({
    workspaces: { list: createSource({ items: [workspace('a', ['x', 'y']), workspace('b', ['z'])] }) },
    sessions: { list: source }, document: fakeDocument(), window: {},
    contextMenus: menuWithResolver(resolve => { resolveMenu = resolve }),
  })
  const actions = resolveMenu()
  renderer.act(() => {
    tree = renderer.create(actions.map(({ id, icon }) => React.createElement(WorkspaceSwitcherIcon, { key: id, icon })))
  })
  const states = () => tree.root.findAllByType('span').map(node => !node.props.hidden)
  assert.deepEqual(states(), [true, true, false])
  async function update(...ids) {
    await renderer.act(async () => {
      for (const id of list.ids) list.byId[id].running = ids.includes(id)
      source.set(list)
      await Promise.resolve()
    })
  }
  await update('x', 'y', 'loose')
  assert.deepEqual(states(), [true, false, true])
  await update('x')
  assert.deepEqual(states(), [true, false, false])
  await update()
  assert.deepEqual(states(), [false, false, false])
  renderer.act(() => tree.unmount())
  dispose()
})

test('unseen completions survive remount and failed navigation, then clear independently', async () => {
  const list = sessions([session('x'), session('y'), session('z'), session('other')], 'x')
  const source = createSource(list)
  const saved = new Map()
  const localStorage = {
    getItem: key => saved.get(key), setItem: (key, value) => saved.set(key, value), removeItem: key => saved.delete(key),
  }
  let menu, success = false
  const mount = () => createWorkspaceSwitcher({
    workspaces: { list: createSource({ items: [workspace('a', ['x']), workspace('b', ['y', 'other']), workspace('c', ['z'])] }) },
    sessions: { list: source }, document: fakeDocument(), window: { localStorage },
    contextMenus: menuWithResolver(resolve => { menu = resolve }),
    uiWorkspace: { openSession: () => success }, onError() {},
  })
  const dispose = mount()
  const states = () => menu().map(item => item.icon.activity.getSnapshot())
  assert.deepEqual(states(), [0, 0, 0])
  for (const row of Object.values(list.byId)) row.running = true
  source.set(list)
  for (const id of ['x', 'y', 'z']) list.byId[id].running = false
  source.set(list)
  assert.deepEqual(states(), [0, 3, 2])
  let tree
  renderer.act(() => { tree = renderer.create(React.createElement(WorkspaceSwitcherIcon, { icon: menu()[1].icon })) })
  assert.equal(tree.root.findByType('i').props.title, 'workspace.unread')
  assert.equal(tree.root.findByType('span').props.hidden, false)
  renderer.act(() => tree.unmount())
  dispose()
  const cleanup = mount()
  assert.deepEqual(states(), [0, 3, 2])
  menu()[1].run()
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(states(), [0, 3, 2])
  success = true
  menu()[1].run()
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(states(), [0, 1, 2])
  delete list.byId.x.retainedBy
  list.byId.z.retainedBy = { mainView: 1 }
  source.set(list)
  assert.deepEqual(states(), [0, 1, 0])
  assert.equal(saved.size, 0)
  cleanup()
})

test('shared menu icon renders the same inline glyph for folder and current keys', () => {
  let tree
  renderer.act(() => {
    tree = renderer.create(React.createElement(WorkspaceSwitcherIcon, {
      icon: { key: 'chat-toolbox.workspace-switcher-current' },
    }))
  })
  assert.equal(tree.root.findByType('svg').props.viewBox, '0 0 16 16')
  renderer.act(() => tree.unmount())
})

test('currentMainSessionId follows own-key order and ignores inherited rows', () => {
  const inherited = session('inherited', 'z', { retainedBy: { mainView: 1 } })
  const byId = Object.create({ inherited })
  byId.first = session('s1', 'a', { retainedBy: { mainView: 1 } })
  byId.second = session('s2', 'b', { retainedBy: { mainView: 1 } })
  assert.equal(currentMainSessionId({ byId }), 's1')
  delete byId.first
  assert.equal(currentMainSessionId({ byId }), 's2')
  delete byId.second
  assert.equal(currentMainSessionId({ byId }), undefined)
})

test('a row without workspaceId cannot steal ownership or hide a visible session', () => {
  const broken = { title: 'Alpha', path: 'C:\\work\\bad', sessionIds: ['s-a'] }
  const good = workspace('a', ['s-a'], { title: 'Alpha' })
  const items = [broken, good]
  const membership = sessionWorkspaceMap(items)
  assert.equal(membership.get('s-a'), 'a')
  assert.equal(rowVisibleForView('session:s-a', 'a', membership), true)
  assert.equal(rowVisibleForView('session:s-a', UNGROUPED_VIEW, membership), false)
  const list = sessions([session('s-a', 'a', { title: 'Only title' })])
  assert.equal(hasUngroupedSessions(items, list, [], membership), false)
  assert.equal(searchResultOwner(['Alpha'], { workspaces: items, sessions: list, t }), 'a')
})

test('search intersects every text and never returns an early unique owner', () => {
  const a = workspace('a', [], { title: 'Alpha' })
  const b = workspace('b', [], { title: 'Beta' })
  const catalog = { workspaces: [a, b], sessions: sessions([]), t }
  assert.equal(searchResultOwner(['Alpha', 'Beta'], catalog), undefined)
  assert.equal(searchResultOwner(['Beta', 'Alpha'], catalog), undefined)
  assert.equal(searchResultOwner(['Alpha'], catalog), 'a')
  const shared = workspace('shared', [], { title: 'Ambiguous' })
  const other = workspace('other', [], { title: 'Ambiguous' })
  const both = { workspaces: [shared, other], sessions: sessions([]), t }
  assert.equal(searchResultOwner(['Ambiguous', 'C:\\work\\shared'], both), 'shared')
})
