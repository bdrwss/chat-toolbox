/**
 * Single-workspace sidebar view.
 *
 * The stock Workspace browser keeps ownership of the Session list, ordering
 * store, search, row actions and Workspace dialogs. This controller derives
 * one active account from the public Workspace/Session snapshots, narrows
 * rows through their stable `data-row-key` anchors, and supplies the title
 * selector plus the active Workspace's ellipsis/new-session actions.
 *
 * Navigation is view selection only. Switching Workspaces never cancels,
 * stops, archives, releases or prompts the previous Session: running work is
 * Host-owned and keeps running while the main-view selection changes.
 */

import React from 'react'
import { createWorkspaceActivity } from './workspace-activity.js'
import { elementOf } from '../shared/utils.js'
import {
  buttonHint, HEADER_SELECTOR, LIST_AREA_SELECTOR, observeAncestorPath, PROJECT_ROW_SELECTOR, ROW_KEY_SELECTOR,
  SIDEBAR_FRAME, SIDEBAR_SEAT, TREE_ITEM_SELECTOR,
} from '../shared/dom-probes.js'
import {
  UNGROUPED_VIEW, createSearchResolver, hasUngroupedSessions, navigationTarget,
  nextWorkspaceId, normalizeWorkspaceTitle, reconcileWorkspaceView, rowVisibleForView,
  sessionWorkspaceMap, workspaceDisplayName, workspaceOrder, workspaceRows,
} from './workspace-model.js'
export * from './workspace-model.js'

export const WORKSPACE_MENU_KIND = 'chatToolboxWorkspaceSwitcher'
export const WORKSPACE_MENU_ID = 'chat-toolbox/workspace-switcher'
export const WORKSPACE_MENU_ICON_KEY = 'chat-toolbox.workspace-switcher'
export const WORKSPACE_CURRENT_ICON_KEY = 'chat-toolbox.workspace-switcher-current'

export const SWITCHER_ATTR = 'data-chat-toolbox-workspace-switcher'
export const VIEW_ATTR = 'data-chat-toolbox-workspace-view'
export const HIDDEN_ATTR = 'data-chat-toolbox-workspace-hidden'
export const NAME_ATTR = 'data-chat-toolbox-workspace-name'
export const MORE_BUTTON_ATTR = 'data-chat-toolbox-workspace-more'
export const PLUS_BUTTON_ATTR = 'data-chat-toolbox-workspace-plus'
export const SEARCH_RESULT_ATTR = 'data-chat-toolbox-search-result'
export const STYLE_ATTR = 'data-chat-toolbox-workspace-switcher-styles'
/** Shared header rhythm: the stock search/view/add cluster uses 4px. */
export const HEADER_CONTROL_GAP = 4
/** Five 28px controls plus four 4px gaps = 156px. */
export const HEADER_ACTIONS_WIDTH = 5 * 28 + 4 * HEADER_CONTROL_GAP
/** Expanded sidebar floor including the 46px activity rail. */
export const SIDEBAR_MIN_WIDTH = 300

export { HEADER_SELECTOR, ROW_KEY_SELECTOR, PROJECT_ROW_SELECTOR }

const WHEEL_STEP = 48
const WHEEL_COOLDOWN_MS = 260
const WHEEL_RESET_MS = 180

const FOLDER_ICON = React.createElement('svg', {
  viewBox: '0 0 16 16', width: 16, height: 16, fill: 'none', 'aria-hidden': true,
}, React.createElement('path', {
  d: 'M2.2 4.4C2.2 3.63 2.83 3 3.6 3h3.1l1.5 1.6h4.2c.77 0 1.4.63 1.4 1.4v5.4c0 .77-.63 1.4-1.4 1.4H3.6c-.77 0-1.4-.63-1.4-1.4V4.4Z',
  stroke: 'currentColor', strokeWidth: 1.25, strokeLinejoin: 'round',
}))

const CHECK_ICON = React.createElement('svg', {
  viewBox: '0 0 16 16', width: 16, height: 16, fill: 'none', 'aria-hidden': true,
}, React.createElement('path', {
  d: 'm3.4 8.2 3 3 6.2-6.4',
  stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round',
}))

/** Keyed shared-menu icon: folder for accounts, check for the current one. */
export function WorkspaceSwitcherIcon({ icon }) {
  const glyph = icon?.key === WORKSPACE_CURRENT_ICON_KEY ? CHECK_ICON : FOLDER_ICON
  if (!icon?.activity) return glyph
  return React.createElement(React.Fragment, null, glyph, React.createElement(WorkspaceActivity, icon.activity))
}

function WorkspaceActivity({ subscribe, getSnapshot, label, unreadLabel }) {
  const state = React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
  return React.createElement(React.Fragment, null,
    React.createElement('span', {
      className: 'dsh-mr-ws-activity', hidden: !(state & 1),
      role: 'img', 'aria-label': label, title: label,
    }),
    (state & 2) !== 0 && React.createElement('i', {
      className: 'dsh-mr-ws-unread', role: 'img', 'aria-label': unreadLabel, title: unreadLabel,
    }))
}

/** Pure wheel state machine; returns a direction only after one full step. */
export function wheelDirection(state, deltaY, now = Date.now()) {
  if (!Number.isFinite(deltaY) || deltaY === 0) {
    return { direction: 0, accumulated: 0, resetAt: now + WHEEL_RESET_MS }
  }
  if (now < (state?.lockedUntil ?? 0)) return { direction: 0, accumulated: 0 }
  const accumulated = (state?.accumulated ?? 0) + deltaY
  if (Math.abs(accumulated) < WHEEL_STEP) {
    return { direction: 0, accumulated, resetAt: now + WHEEL_RESET_MS }
  }
  return {
    direction: accumulated > 0 ? 1 : -1,
    accumulated: 0,
    lockedUntil: now + WHEEL_COOLDOWN_MS,
    resetAt: now + WHEEL_RESET_MS,
  }
}

function observableSnapshot(source) {
  try {
    return source?.getSnapshot?.()
  } catch {
    return undefined
  }
}

function clickElement(element) {
  if (!element || typeof element.click !== 'function') return false
  element.click()
  return true
}

const ELLIPSIS_SVG = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><circle cx="3" cy="8" r="1.25" fill="currentColor"/><circle cx="8" cy="8" r="1.25" fill="currentColor"/><circle cx="13" cy="8" r="1.25" fill="currentColor"/></svg>'
const NEW_SESSION_SVG = '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true"><path d="M8 3.2v9.6M3.2 8h9.6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>'

export function createWorkspaceSwitcher(options) {
  const {
    workspaces,
    sessions,
    uiWorkspace,
    contextMenus,
    remoteAccess,
    slots,
    minSidebarWidth = SIDEBAR_MIN_WIDTH,
    t = key => key,
    document: doc = globalThis.document,
    window: win = globalThis.window,
    onError = (message, error) => console.warn(`chat-toolbox: ${message}`, error),
  } = options

  if (!doc || typeof doc.querySelector !== 'function') return () => {}

  let disposed = false
  let viewState = { view: undefined, lastMainId: undefined, initialized: false, order: [] }
  let root = null
  let header = null
  let nameButton = null
  let moreButton = null
  let plusButton = null
  let observer = null
  let scheduled = false
  let wheel = { accumulated: 0, lockedUntil: 0, resetAt: 0 }
  let wheelResetTimer = null
  // Snapshot objects are mutable. Invalidate by source signal, never by identity.
  let pending = new Set()
  let frameHandle
  let membership
  let currentList
  let renderedView
  let searchInput
  let resolver
  let searching = false
  const searchRows = new Map()
  const editedResults = new Set()
  let filteredRows = new Set()
  let tooltipTimer = null
  let tooltipNode = null
  let tooltipAnchor = null
  let retryView = undefined
  let flashTimer = null
  let layoutStoreInstance = undefined
  let lastRaisedLayoutWidth = undefined

  const getWorkspaceSnapshot = () => observableSnapshot(workspaces?.list) ?? {}
  const getWorkspaces = () => getWorkspaceSnapshot().items ?? []
  const getSessions = () => observableSnapshot(sessions?.list) ?? { byId: {}, ids: [] }
  function catalog() {
    const snapshot = getWorkspaceSnapshot()
    return { workspaces: snapshot.items ?? [], sessions: getSessions(), archivedIds: snapshot.archivedSessionIds ?? [] }
  }
  function readOrder() {
    const { workspaces, sessions, archivedIds } = catalog()
    return workspaceOrder(workspaces, sessions, archivedIds)
  }
  const getMenuTarget = () => observableSnapshot(contextMenus?.active)
  const layoutStore = () => {
    if (layoutStoreInstance) return layoutStoreInstance
    try {
      for (const entry of slots?.entries?.('root') ?? []) {
        if (typeof entry?.store?.create !== 'function') continue
        const instance = entry.store.create()
        if (typeof instance?.actions?.setSidebar === 'function') {
          layoutStoreInstance = instance
          return instance
        }
      }
    } catch { /* unsupported shell: keep the stock 264px floor */ }
    return undefined
  }
  const currentWorkspace = () => workspaceRows(getWorkspaces()).find(item => item.workspaceId === viewState.view)
  const currentTitle = () => workspaceDisplayName(getWorkspaces(), viewState.view, t)

  let navigation = 0
  async function navigateTo(view) {
    const attempt = ++navigation
    const target = navigationTarget(view, catalog())
    viewState = { ...viewState, pendingView: target ? view : undefined, pendingSince: target ? Date.now() : 0 }
    if (!target) return
    try {
      const opened = target.kind === 'session'
        ? await uiWorkspace?.openSession?.(target.sessionId)
        : await uiWorkspace?.openWorkspace?.(target.workspaceId)
      if (opened === false) throw new Error('Navigation declined')
      if (!disposed && attempt === navigation && isVisible()) activity.visit(view)
    } catch (error) {
      if (disposed || attempt !== navigation) return
      // Keep the selection usable for a manual retry.
      retryView = view
      onError('workspace switch navigation failed', error)
    }
  }

  function flashName() {
    if (!nameButton || !win || typeof win.requestAnimationFrame !== 'function') return
    nameButton.setAttribute('data-switching', '')
    if (flashTimer !== null) clearTimeout(flashTimer)
    flashTimer = setTimeout(() => nameButton?.removeAttribute('data-switching'), 180)
  }

  function activate(view, order = readOrder()) {
    if (!order.includes(view)) return
    if (view === viewState.view && view !== retryView) {
      if (!viewState.pendingView) activity.visit(view)
      contextMenus?.close?.()
      return
    }
    retryView = undefined
    viewState = { ...viewState, view, order }
    if (getMenuTarget()?.kind === WORKSPACE_MENU_KIND) contextMenus?.close?.()
    void navigateTo(view)
    flashName()
    scheduleSync('selection')
  }

  function cycle(direction) {
    const order = readOrder()
    if (order.length < 2) return
    const next = nextWorkspaceId(order, viewState.view, direction)
    if (next && next !== viewState.view) activate(next, order)
  }

  function onWheel(event) {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return
    if (getMenuTarget() !== null) return
    if (!elementOf(event.target)?.closest(`[${NAME_ATTR}]`)) return
    if (Math.abs(Number(event.deltaX ?? 0)) > Math.abs(Number(event.deltaY ?? 0))) return
    const rawDelta = Number(event.deltaY ?? 0)
    if (!Number.isFinite(rawDelta) || rawDelta === 0) return
    // DOM_DELTA_LINE (1) and DOM_DELTA_PAGE (2) need a pixel-equivalent step;
    // Chromium/Windows normally reports pixels (0).
    const deltaY = event.deltaMode === 1 ? rawDelta * 16 : event.deltaMode === 2 ? rawDelta * 400 : rawDelta
    event.preventDefault()
    event.stopPropagation()
    const result = wheelDirection(wheel, deltaY, Date.now())
    wheel = { ...wheel, ...result }
    if (wheelResetTimer !== null) clearTimeout(wheelResetTimer)
    wheelResetTimer = setTimeout(() => { wheel.accumulated = 0 }, WHEEL_RESET_MS)
    if (result.direction !== 0) cycle(result.direction)
  }

  function openSwitcherMenu() {
    if (!contextMenus || typeof contextMenus.open !== 'function' || !nameButton) return
    const rect = nameButton.getBoundingClientRect()
    contextMenus.open(
      { kind: WORKSPACE_MENU_KIND, value: { workspaceId: viewState.view } },
      { x: rect.left, y: rect.bottom },
    )
  }

  function accessAllowed(action) {
    const id = viewState.view
    if (!id || id === UNGROUPED_VIEW) return false
    try {
      const source = remoteAccess?.source?.('workspace', id, action)
      const value = source?.getSnapshot?.()
      return typeof value === 'boolean' ? value : true
    } catch {
      return true
    }
  }

  function setIcon(button, original, fallback) {
    if (!button || button.querySelector('svg')) return
    const svg = original?.querySelector?.('svg')
    if (svg) button.replaceChildren(svg.cloneNode(true))
    else button.innerHTML = fallback
  }

  function setAttr(node, key, value) {
    if (!node) return
    if (value == null) {
      if (node.hasAttribute(key)) node.removeAttribute(key)
    } else if (node.getAttribute(key) !== value) node.setAttribute(key, value)
  }

  function syncMenu() {
    const active = getMenuTarget()
    setAttr(nameButton, 'aria-expanded', active?.kind === WORKSPACE_MENU_KIND ? 'true' : null)
    const expanded = active?.kind === 'workspace' && active.value?.workspaceId === viewState.view
    setAttr(moreButton, 'aria-expanded', expanded ? 'true' : null)
  }

  function syncActionButton(button, kind, allowed, label, original) {
    if (!button) return
    const display = allowed ? '' : 'none'
    if (button.style.display !== display) button.style.display = display
    if (!allowed) return
    setAttr(button, 'aria-label', label)
    setAttr(button, 'data-tooltip', buttonHint(original, label))
    setIcon(button, original, kind === 'more' ? ELLIPSIS_SVG : NEW_SESSION_SVG)
  }

  function openCurrentWorkspaceMenu() {
    const workspace = currentWorkspace()
    if (!workspace || !contextMenus || !moreButton) return
    const rect = moreButton.getBoundingClientRect()
    contextMenus.open({
      kind: 'workspace',
      value: { workspaceId: workspace.workspaceId, path: workspace.path, displayTitle: currentTitle() },
    }, { x: rect.left, y: rect.bottom })
  }

  async function onCreate(event) {
    event?.stopPropagation?.()
    const workspace = currentWorkspace()
    if (!workspace) return
    // Call the same navigation service as the stock row. Do not depend on
    // that row being mounted: a collapsed group (and flat mode) has no row
    // button in the DOM even though the header action must stay available.
    try { await uiWorkspace?.startSession?.(workspace.workspaceId) } catch (error) {
      if (!disposed) onError('workspace session creation failed', error)
    }
  }

  function onMore(event) {
    event?.stopPropagation?.()
    openCurrentWorkspaceMenu()
  }

  function hideOriginalTitle(nextHeader) {
    for (const child of nextHeader.children ?? []) {
      if (child !== root && child.tagName === 'SPAN') setHidden(child, true)
    }
  }

  function destroyTooltip() {
    clearTimeout(tooltipTimer)
    tooltipTimer = null
    tooltipNode?.remove?.()
    tooltipNode = null
    tooltipAnchor = null
  }

  function showTooltip(button) {
    destroyTooltip()
    if (!doc.body) return
    tooltipAnchor = button
    tooltipTimer = setTimeout(() => {
      if (disposed || button !== tooltipAnchor || !button.isConnected) return
      const label = button.getAttribute('data-tooltip')
      if (!label || button.style.display === 'none') return
      const rect = button.getBoundingClientRect()
      const node = doc.createElement('div')
      node.className = 'dsh-mr-tooltip'
      node.setAttribute('role', 'tooltip')
      node.textContent = label
      node.style.left = '8px'
      node.style.boxSizing = 'border-box'
      node.style.overflowWrap = 'anywhere'
      node.style.top = `${rect.bottom + 8}px`
      doc.body.appendChild(node)
      const width = node.getBoundingClientRect().width
      const centered = rect.left + (rect.width - width) / 2
      node.style.left = `${Math.max(8, Math.min(centered, doc.documentElement.clientWidth - width - 8))}px`
      tooltipNode = node
    }, 500)
  }

  function bindTooltip(button) {
    if (!button) return
    const enter = () => showTooltip(button)
    const leave = () => { if (tooltipAnchor === button) destroyTooltip() }
    button.addEventListener('pointerenter', enter)
    button.addEventListener('focus', enter)
    button.addEventListener('pointerleave', leave)
    button.addEventListener('blur', leave)
    button.addEventListener('click', destroyTooltip)
  }

  function removeHeader() {
    restoreOriginalTitle()
    destroyTooltip()
    root?.remove?.()
    root = null
    nameButton = null
    moreButton = null
    plusButton = null
    header = null
  }

  function restoreOriginalTitle() {
    if (!header) return
    for (const child of header.children ?? []) {
      if (child !== root && child.tagName === 'SPAN') child.removeAttribute(HIDDEN_ATTR)
    }
  }

  function ensureHeader(nextHeader, items) {
    searchInput = nextHeader?.querySelector('input[type="text"]')
    if (!searchInput || !items.length) {
      removeHeader()
      return false
    }
    if (header === nextHeader && root?.isConnected) {
      hideOriginalTitle(nextHeader)
      return true
    }
    if (root) removeHeader()
    header = nextHeader
    hideOriginalTitle(nextHeader)
    root = doc.createElement('div')
    root.setAttribute(SWITCHER_ATTR, '')
    root.innerHTML = `
      <button type="button" data-chat-toolbox-workspace-name aria-haspopup="menu"></button>
      <span class="dsh-mr-ws-actions">
        <button type="button" data-chat-toolbox-workspace-more aria-haspopup="menu" aria-label=""></button>
        <button type="button" data-chat-toolbox-workspace-plus aria-label=""></button>
      </span>`
    nameButton = root.querySelector(`[${NAME_ATTR}]`)
    moreButton = root.querySelector(`[${MORE_BUTTON_ATTR}]`)
    plusButton = root.querySelector(`[${PLUS_BUTTON_ATTR}]`)
    // The shared context menu ignores pointerdown outside its popup for nodes
    // marked as menu triggers; without this it closes on pointerdown and the
    // subsequent click reopens the same menu instead of toggling it shut.
    nameButton.setAttribute('data-context-menu-trigger', '')
    moreButton.setAttribute('data-context-menu-trigger', '')
    const text = doc.createElement('span')
    text.className = 'dsh-mr-ws-name'
    nameButton.appendChild(text)
    const chevron = doc.createElement('span')
    chevron.className = 'dsh-mr-ws-chevron'
    chevron.setAttribute('aria-hidden', 'true')
    chevron.innerHTML = '<svg viewBox="0 0 12 12" width="10" height="10"><path d="M3 4.5L6 7.5L9 4.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    nameButton.appendChild(chevron)
    nameButton.addEventListener('click', openSwitcherMenu)
    nameButton.addEventListener('wheel', onWheel, { passive: false })
    moreButton.addEventListener('click', onMore)
    plusButton.addEventListener('click', onCreate)
    bindTooltip(moreButton)
    bindTooltip(plusButton)
    nextHeader.insertBefore(root, nextHeader.firstChild)
    return true
  }

  function setHidden(node, hidden) {
    if (node.hasAttribute(HIDDEN_ATTR) === hidden) return
    if (hidden) node.setAttribute(HIDDEN_ATTR, '')
    else node.removeAttribute(HIDDEN_ATTR)
  }

  function clearSearchRow(row) {
    searchRows.delete(row)
    row.removeAttribute(SEARCH_RESULT_ATTR)
    // Virtualized results can become keyed rows within the same frame.
    if (!filteredRows.has(row)) setHidden(row, false)
  }

  function clearRowFilters() {
    for (const row of filteredRows) setHidden(row, false)
    filteredRows.clear()
    for (const row of searchRows.keys()) clearSearchRow(row)
    editedResults.clear()
    searching = false
    resolver = currentList = renderedView = undefined
    doc.documentElement?.removeAttribute?.(VIEW_ATTR)
  }

  function syncRows(list) {
    const previous = filteredRows
    filteredRows = new Set()
    const filter = (row, hidden) => {
      if (hidden) filteredRows.add(row)
      setHidden(row, hidden)
    }
    const projects = []
    let active
    const activeKey = 'workspace:' + (viewState.view === UNGROUPED_VIEW ? '' : viewState.view)
    for (const row of list.querySelectorAll(ROW_KEY_SELECTOR)) {
      const key = row.getAttribute?.('data-row-key')
      if (!key) continue
      // A recycled search result now belongs to the keyed tree. Clearing the
      // search must leave its workspace visibility intact.
      if (searchRows.has(row)) searchRows.delete(row)
      if (row.hasAttribute(SEARCH_RESULT_ATTR)) row.removeAttribute(SEARCH_RESULT_ATTR)
      filter(row, !rowVisibleForView(key, viewState.view, membership))
      if (!key.startsWith('workspace:')) continue
      projects.push(row)
      if (key === activeKey) active ??= row
    }
    // One ancestor walk replaces a subtree query for every group. Keep the
    // selected row and all its parent groups expanded, without changing peers.
    const ancestors = new Set()
    for (let node = active?.parentElement; node; node = node.parentElement) ancestors.add(node)
    if (active && active.getAttribute('aria-expanded') !== 'true') clickElement(active)
    for (const row of projects) {
      const group = row.parentElement
      if (!group) continue
      const containsActive = ancestors.has(group)
      filter(group, row !== active && (viewState.view === UNGROUPED_VIEW || !containsActive))
      if (containsActive && row !== active && row.getAttribute('aria-expanded') !== 'true') clickElement(row)
    }
    for (const row of previous) if (!filteredRows.has(row)) setHidden(row, false)
    return active
  }

  function syncSearchResults(structural, refreshOwners, snapshot) {
    const enabled = Boolean(searchInput?.value?.trim())
    if (!enabled) {
      if (searching) for (const row of searchRows.keys()) clearSearchRow(row)
      searching = false
      resolver = undefined
      editedResults.clear()
      return
    }
    if (structural || !searching) {
      for (const row of searchRows.keys()) {
        if (!currentList.contains(row) || !row.matches(TREE_ITEM_SELECTOR) || row.hasAttribute('data-row-key')) clearSearchRow(row)
      }
      for (const row of currentList.querySelectorAll(TREE_ITEM_SELECTOR)) {
        if (!row.hasAttribute('data-row-key') && !searchRows.has(row)) editedResults.add(row)
      }
    }
    searching = true
    for (const row of editedResults) {
      if (!currentList.contains(row) || row.hasAttribute('data-row-key') || !row.matches(TREE_ITEM_SELECTOR)) continue
      setAttr(row, SEARCH_RESULT_ATTR, '')
      const texts = [...row.querySelectorAll('span')].filter(span => !span.children.length).map(span => span.textContent ?? '')
      searchRows.set(row, texts)
    }
    for (const row of refreshOwners ? searchRows.keys() : editedResults) {
      const texts = searchRows.get(row)
      if (!texts) continue
      resolver ??= createSearchResolver({ ...(snapshot ?? catalog()), t }, membership)
      setHidden(row, resolver(texts) !== viewState.view)
    }
    editedResults.clear()
  }

  function enforceMinimumSidebarWidth() {
    if (!Number.isFinite(minSidebarWidth) || minSidebarWidth <= 0) return
    const store = layoutStore()
    if (!store) return
    const width = Number(observableSnapshot(store)?.layoutInfo?.sidebar)
    // Zero is the explicit collapsed state. Drawer mode sizes the overlay to
    // the viewport and must not be forced to a desktop drag width either.
    if (!Number.isFinite(width) || width === 0 || width >= minSidebarWidth) {
      lastRaisedLayoutWidth = undefined
      return
    }
    const frame = doc.querySelector?.(SIDEBAR_FRAME)
    if (frame?.getAttribute?.('data-sidebar-collapsed') === 'true'
      || frame?.hasAttribute?.('data-sidebar-drawer')) return
    // During a drag the stock store clamps at 264. Raise once at the crossing
    // point; subsequent pointer deltas have the 300px base and can widen again.
    if (lastRaisedLayoutWidth === width) return
    lastRaisedLayoutWidth = width
    try { store.actions.setSidebar(minSidebarWidth) } catch { /* stock floor remains */ }
  }

  // Menu actions are captured on open. Share one activity index across mounted icons.
  const activity = createWorkspaceActivity(win)
  let activityArchivedIds
  const isVisible = () => !doc.hidden && doc.hasFocus?.() !== false
  function refreshActivity() {
    if (disposed) return
    if (!membership || pending.has('workspaces')) {
      const snapshot = getWorkspaceSnapshot()
      membership = sessionWorkspaceMap(snapshot.items)
      activityArchivedIds = snapshot.archivedSessionIds
    }
    activity.update(getSessions(), membership, activityArchivedIds, isVisible())
  }

  function menuIcon(id) {
    return {
      key: id === viewState.view ? WORKSPACE_CURRENT_ICON_KEY : WORKSPACE_MENU_ICON_KEY,
      activity: {
        label: t('workspace.running'),
        unreadLabel: t('workspace.unread'),
        getSnapshot: () => activity.snapshot(id),
        subscribe: activity.subscribe,
      },
    }
  }

  function sync(changes) {
    if (disposed) return
    const structural = changes.has('tree')
    if (structural || changes.has('layout')) enforceMinimumSidebarWidth()
    const workspaceChange = changes.has('workspaces') || !membership
    const catalogChange = workspaceChange || changes.has('sessions')
    let snapshot
    if (catalogChange || changes.has('selection') || viewState.pendingView) {
      snapshot = catalog()
      if (workspaceChange) {
        membership = sessionWorkspaceMap(snapshot.workspaces)
        activityArchivedIds = snapshot.archivedIds
        activity.update(snapshot.sessions, membership, activityArchivedIds, isVisible())
      }
      if (catalogChange) resolver = undefined
      viewState = reconcileWorkspaceView(viewState, snapshot.workspaces, snapshot.sessions, undefined, snapshot.archivedIds, membership)
    }
    const viewChanged = renderedView !== viewState.view
    const render = structural || workspaceChange || viewChanged
    if (!render) {
      if (changes.has('menu')) syncMenu()
      if (currentList && (catalogChange || changes.has('search') || changes.has('result'))) {
        syncSearchResults(false, catalogChange, snapshot)
      }
      return
    }
    const items = snapshot?.workspaces ?? getWorkspaces()
    const nextHeader = doc.querySelector(HEADER_SELECTOR)
    if (!ensureHeader(nextHeader, items)) {
      clearRowFilters()
      renderedView = viewState.view
      return
    }
    const sidebar = nextHeader.closest?.(SIDEBAR_SEAT) ?? doc
    const list = sidebar.querySelector?.(LIST_AREA_SELECTOR) ?? sidebar
    const newList = list !== currentList
    currentList = list
    renderedView = viewState.view
    const project = syncRows(list)
    syncSearchResults(structural || newList, catalogChange || viewChanged, snapshot)
    const buttons = [...(project?.querySelectorAll?.('button') ?? [])]
    const more = buttons.find(button => button.hasAttribute?.('data-context-menu-trigger')) ?? buttons[0]
    const title = workspaceDisplayName(items, viewState.view, t)
    setAttr(doc.documentElement, VIEW_ATTR, viewState.view)
    if (nameButton) {
      const name = nameButton.querySelector('.dsh-mr-ws-name')
      if (name && name.textContent !== title) name.textContent = title
      setAttr(nameButton, 'aria-label', `${t('workspace.switch')}: ${title}`)
      const workspace = workspaceRows(items).find(item => item.workspaceId === viewState.view)
      setAttr(nameButton, 'data-tooltip', workspace?.path ?? title)
    }
    syncMenu()
    syncActionButton(
      moreButton, 'more', accessAllowed('workspace/rename') || accessAllowed('workspace/delete') || Boolean(more),
      t('workspace.moreActions', { name: title }), more,
    )
    syncActionButton(
      plusButton, 'plus', accessAllowed('session/create'),
      t('workspace.newSessionIn', { name: title }), buttons.at(-1),
    )
  }

  function scheduleSync(reason) {
    if (disposed) return
    pending.add(reason)
    if (scheduled) return
    scheduled = true
    const run = () => {
      scheduled = false
      frameHandle = undefined
      const changes = pending
      pending = new Set()
      sync(changes)
    }
    if (typeof win?.requestAnimationFrame === 'function') frameHandle = win.requestAnimationFrame(run)
    else queueMicrotask(run)
  }

  function cleanupDom() {
    observer?.disconnect()
    observer = null
    removeHeader()
    clearRowFilters()
    style?.remove?.()
    style = null
  }

  let unregisterMenu = null
  try {
    unregisterMenu = contextMenus?.register?.({
      id: WORKSPACE_MENU_ID,
      target: WORKSPACE_MENU_KIND,
      order: 10,
      resolve: () => {
        const snapshot = catalog()
        const { workspaces, sessions, archivedIds } = snapshot
        const owners = sessionWorkspaceMap(workspaces)
        return workspaceRows(workspaces)
          .filter(workspace => typeof workspace.workspaceId === 'string' && workspace.workspaceId !== '')
          .map(workspace => ({
            id: `workspace:${workspace.workspaceId}`,
            label: normalizeWorkspaceTitle(workspace, t),
            icon: menuIcon(workspace.workspaceId),
            run: () => activate(workspace.workspaceId),
          })).concat(hasUngroupedSessions(workspaces, sessions, archivedIds, owners) ? [{
            id: `workspace:${UNGROUPED_VIEW}`,
            label: t('workspace.ungrouped'),
            icon: menuIcon(UNGROUPED_VIEW),
            run: () => activate(UNGROUPED_VIEW),
          }] : [])
      },
    })
  } catch (error) {
    onError('workspace switcher menu registration failed', error)
  }

  let style = null
  if (doc.head) {
    style = doc.createElement('style')
    style.setAttribute(STYLE_ATTR, '')
    style.textContent = WORKSPACE_SWITCHER_STYLES
    doc.head.appendChild(style)
  }
  const onSearchInput = (event) => {
    const target = elementOf(event.target)
    if (!target?.matches?.(`${HEADER_SELECTOR} input[type="text"]`)) return
    scheduleSync('search')
  }
  doc.addEventListener?.('input', onSearchInput, true)
  const unsubscribeWorkspaces = workspaces?.list?.subscribe?.(() => scheduleSync('workspaces'))
  // Running and finished signals can arrive in one frame, especially in a hidden window.
  const unsubscribeSessions = sessions?.list?.subscribe?.(() => {
    refreshActivity()
    scheduleSync('sessions')
  })
  win?.addEventListener?.('focus', refreshActivity)
  doc.addEventListener?.('visibilitychange', refreshActivity)
  const unsubscribeMenus = contextMenus?.active?.subscribe?.(() => scheduleSync('menu'))
  const layout = layoutStore()
  const unsubscribeLayout = layout?.subscribe?.(() => scheduleSync('layout'))

  if (typeof MutationObserver === 'function' && doc.body) {
    const selector = [HEADER_SELECTOR, ROW_KEY_SELECTOR, TREE_ITEM_SELECTOR, LIST_AREA_SELECTOR, '[' + SWITCHER_ATTR + ']', 'input'].join(', ')
    let sidebar, pathChanged
    function observeSidebar() {
      observer.disconnect()
      sidebar = doc.querySelector(SIDEBAR_SEAT) ?? doc.body
      observer.observe(sidebar, {
        childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['data-row-key', 'role'],
      })
      // Observe only direct replacements along the path to the shell. Streaming
      // chat text in sibling subtrees must not trigger sidebar work.
      pathChanged = observeAncestorPath(observer, sidebar, { childList: true })
    }
    observer = new MutationObserver((records) => {
      const replaced = !sidebar.isConnected || pathChanged() || (sidebar === doc.body && doc.querySelector(SIDEBAR_SEAT))
      if (replaced) {
        observeSidebar()
        for (const row of searchRows.keys()) editedResults.add(row)
        scheduleSync('tree')
      }
      for (const record of records) {
        const target = record.type === 'characterData' ? record.target.parentElement : record.target
        if (!target || !sidebar.contains(target) || root?.contains(target)) continue
        const row = target.closest?.(TREE_ITEM_SELECTOR)
        if (record.type === 'attributes') {
          if (record.attributeName === 'data-row-key' || row || searchRows.has(target)) scheduleSync('tree')
          continue
        }
        if (row && !row.hasAttribute('data-row-key') && currentList?.contains(row)) {
          editedResults.add(row)
          scheduleSync('result')
        }
        if (record.type === 'characterData') continue
        if (row?.matches(PROJECT_ROW_SELECTOR)) scheduleSync('tree')
        for (const nodes of [record.addedNodes, record.removedNodes]) {
          for (const node of nodes ?? []) {
            if (node.nodeType !== 1 || (node === root && node.isConnected)) continue
            // Detached rows can change after the removal record was delivered.
            // Re-read only cached results in the returning branch, once per frame.
            if (searchRows.size && nodes === record.addedNodes) {
              if (searchRows.has(node)) editedResults.add(node)
              if (node.childElementCount) {
                for (const item of node.querySelectorAll(TREE_ITEM_SELECTOR)) {
                  if (searchRows.has(item)) editedResults.add(item)
                }
              }
            }
            if (target === header || node.matches(selector) || (node.childElementCount && node.querySelector(selector))) scheduleSync('tree')
          }
        }
      }
    })
    observeSidebar()
  }

  sync(new Set(['tree', 'workspaces']))

  return function dispose() {
    if (disposed) return
    disposed = true
    if (frameHandle !== undefined) win?.cancelAnimationFrame?.(frameHandle)
    pending.clear()
    activity.dispose()
    win?.removeEventListener?.('focus', refreshActivity)
    doc.removeEventListener?.('visibilitychange', refreshActivity)
    membership = undefined
    if (wheelResetTimer !== null) clearTimeout(wheelResetTimer)
    if (flashTimer !== null) clearTimeout(flashTimer)
    unsubscribeWorkspaces?.()
    unsubscribeSessions?.()
    unsubscribeMenus?.()
    unsubscribeLayout?.()
    unregisterMenu?.()
    doc.removeEventListener?.('input', onSearchInput, true)
    cleanupDom()
  }
}

export const WORKSPACE_SWITCHER_STYLES = `
:is(button, [role="menuitem"]):has(.dsh-mr-ws-activity) {
  position: relative;
  padding-inline-end: 30px;
}

.dsh-mr-ws-unread {
  position: absolute;
  inset-inline-end: 11px;
  top: calc(50% - 4px);
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--dsw-alias-state-success-primary, #16a34a);
}

:is(button, [role="menuitem"]):has(.dsh-mr-ws-unread) { font-weight: 600; }
:is(button, [role="menuitem"]):has(.dsh-mr-ws-activity:not([hidden]) + .dsh-mr-ws-unread) {
  padding-inline-end: 44px;
}
.dsh-mr-ws-activity:not([hidden]) + .dsh-mr-ws-unread { inset-inline-end: 28px; }

.dsh-mr-ws-activity:not([hidden]) {
  position: absolute;
  inset-inline-end: 9px;
  top: calc(50% - 6px);
  box-sizing: border-box;
  width: 12px;
  height: 12px;
  border: 1.5px solid var(--dsw-alias-state-business-primary, Highlight);
  border-right-color: transparent;
  border-radius: 50%;
}

@keyframes dsh-mr-ws-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: no-preference) {
  .dsh-mr-ws-activity:not([hidden]) { animation: dsh-mr-ws-spin .8s linear infinite; }
}

[${SWITCHER_ATTR}] {
  display: contents;
}

[${SWITCHER_ATTR}] button {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  height: 28px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm, 8px);
  background: transparent;
  color: var(--dsw-alias-label-secondary,GrayText);
  font: inherit;
  cursor: pointer;
  transition: background-color 120ms var(--ds-ease-in-out, ease), color 120ms ease;
}

[${NAME_ATTR}] {
  flex: 0 0 100% !important;
  min-width: 24px;
  max-width: none;
  justify-content: flex-start !important;
  gap: 4px;
  padding: 0 4px !important;
  color: var(--dsw-alias-label-tertiary,GrayText) !important;
  text-align: start;
}

.dsh-mr-ws-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 14px;
  line-height: 20px;
}

.dsh-mr-ws-chevron {
  display: inline-flex;
  flex: none;
  margin-inline-start: auto;
  opacity: 0.72;
  transition: transform 150ms var(--ds-ease-in-out, ease);
}

[${NAME_ATTR}][aria-expanded='true'] .dsh-mr-ws-chevron {
  transform: rotate(180deg);
}

[${NAME_ATTR}][data-switching] .dsh-mr-ws-name {
  color: var(--dsw-alias-label-secondary,GrayText);
}

.dsh-mr-ws-actions {
  display: inline-flex;
  align-items: center;
  flex: none;
  gap: ${HEADER_CONTROL_GAP}px;
}

/* Normalize all five controls (our two plus the stock search/view/add) to the
   same 28px box and one 4px rhythm. The stock search wrapper and header-action
   cluster otherwise add different gaps/margins around their children. */
[data-sidebar-workspace-header]:has(> [${SWITCHER_ATTR}]) {
  flex-wrap: wrap;
  justify-content: flex-start;
  height: auto !important;
  flex-shrink: 0;
  gap: ${HEADER_CONTROL_GAP}px;
}

[data-sidebar-workspace-header] > .dsh-mr-ws-actions,
[data-sidebar-workspace-header] > [class*='headerActions'] {
  gap: ${HEADER_CONTROL_GAP}px;
}

/* Collapsed search: flatten the stock searchSlot > search wrappers and the
   view/add cluster so all five buttons are direct flex items of the header.
   Their own widths/margins can no longer introduce extra gaps. Once search
   expands, the :has() selector stops matching and the stock layout returns. */
[data-sidebar-workspace-header]:not(:has(input[tabindex='0'])) > [class*='searchSlot'],
[data-sidebar-workspace-header]:not(:has(input[tabindex='0'])) > [class*='headerActions'] {
  display: contents !important;
}

[data-sidebar-workspace-header] > [class*='searchSlot'] {
  margin-left: 0;
}

[data-sidebar-workspace-header]:not(:has(input[tabindex='0'])) [class*='search']:has(> input[type='text']) {
  display: flex;
  align-items: center;
  flex: none;
  width: 28px;
  height: 28px;
  margin: 0;
  padding: 0;
}

[data-sidebar-workspace-header] [class*='searchSlot'] input[tabindex='-1'] {
  position: absolute;
}

[data-sidebar-workspace-header] [class*='searchButton'],
[data-sidebar-workspace-header] [class*='iconButton'],
[${MORE_BUTTON_ATTR}],
[${PLUS_BUTTON_ATTR}] {
  width: 28px;
  min-width: 28px;
  height: 28px;
  min-height: 28px;
  margin: 0;
  padding: 0;
}

[data-sidebar-workspace-header] > [class*='headerActions'] {
  max-width: none;
  overflow: visible;
}

[${SWITCHER_ATTR}] button:hover:not([aria-disabled='true']),
[${SWITCHER_ATTR}] button[aria-expanded='true'] {
  background: var(--dsw-alias-interactive-bg-hover,color-mix(in srgb,CanvasText 7%,transparent));
  color: var(--dsw-alias-label-primary,CanvasText);
}

[${SWITCHER_ATTR}] button:active:not(:disabled):not([aria-disabled='true']) {
  background: var(--dsw-alias-interactive-bg-hover-solid,color-mix(in srgb,CanvasText 12%,transparent));
}

@media (forced-colors: active) {
  [${SWITCHER_ATTR}] button[aria-expanded='true'] { outline: 1px solid Highlight; outline-offset: -2px; }
}

[${SWITCHER_ATTR}] button:focus-visible {
  outline: var(--dsw-focus-ring-width, 1.5px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary,Highlight));
  outline-offset: -2px;
}

[${SWITCHER_ATTR}] button[aria-disabled='true'] {
  opacity: 0.4;
  cursor: default;
}

[${HIDDEN_ATTR}] {
  display: none !important;
}

/* The wide search input receives tabindex=0 only while expanded. Hide the
   account chrome then, matching the stock title/actions collapse. */
[data-sidebar-workspace-header]:has(input[tabindex='0']) [${NAME_ATTR}],
[data-sidebar-workspace-header]:has(input[tabindex='0']) .dsh-mr-ws-actions {
  display: none !important;
}

@media (prefers-reduced-motion: reduce) {
  [${SWITCHER_ATTR}] button,
  .dsh-mr-ws-chevron { transition: none; }
}
`
