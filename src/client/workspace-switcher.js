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
import { elementOf } from './utils.js'
import {
  UNGROUPED_VIEW, createSearchResolver, currentMainSessionId, hasUngroupedSessions, navigationTarget,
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
/** Expanded floor with the 46px activity rail: five controls + readable name. */
export const SIDEBAR_MIN_WIDTH = 300

/** Stable host anchors from WorkspaceBrowser/Rows. */
export const HEADER_SELECTOR = '[data-sidebar-workspace-header]'
export const ROW_KEY_SELECTOR = '[data-row-key]'
export const PROJECT_ROW_SELECTOR = '[data-row-key^="workspace:"]'

/** Pixel-equivalent travel that counts as one step. */
const WHEEL_STEP = 48
/**
 * A real mouse notch is 100px on Chromium/Windows, 3 lines or 1 page
 * elsewhere. A two-finger trackpad delta stays well below 64px per event, so
 * this boundary separates a deliberate notch from a fine delta without
 * identifying the device.
 */
const WHEEL_NOTCH_MIN = 64
/** Silence that ends a fine-delta gesture. */
const WHEEL_RESET_MS = 180
/** Two steps this close together belong to one scroll gesture. */
const WHEEL_BURST_MS = 240
/** Floor and ceiling for how long the newest step of a gesture waits. */
const WHEEL_SETTLE_MS = 90
const WHEEL_SETTLE_MAX_MS = 180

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
  return icon?.key === WORKSPACE_CURRENT_ICON_KEY ? CHECK_ICON : FOLDER_ICON
}

/**
 * Pure wheel state machine. Returns one direction per accepted step and never
 * swallows a discrete notch.
 *
 * A mouse notch is one deliberate step and always yields a direction, however
 * fast the notches arrive: 4.1.0 dropped every notch inside a 260ms lock, which
 * is why six quick notches moved twice. A fine delta (trackpad, high-resolution
 * wheel) accumulates to one step per gesture instead, so a decaying momentum
 * tail cannot ratchet through the remaining Workspaces. Reversing direction
 * discards travel that belongs to the other way, so a reverse notch is
 * immediate.
 *
 * The previous return value is the next call's state; deltaMode follows
 * WheelEvent and is normalized here so the machine stays pure.
 */
export function wheelDirection(state, deltaY, now = Date.now(), deltaMode = 0) {
  const previous = state ?? {}
  const raw = Number(deltaY)
  if (!Number.isFinite(raw) || raw === 0) {
    return { direction: 0, accumulated: 0, lastAt: now, burst: 0 }
  }
  // DOM_DELTA_LINE (1) and DOM_DELTA_PAGE (2) need a pixel-equivalent step;
  // Chromium/Windows normally reports pixels (0).
  const mode = Number(deltaMode)
  const delta = mode === 1 ? raw * 16 : mode === 2 ? raw * 400 : raw
  const notch = mode !== 0 || Math.abs(delta) >= WHEEL_NOTCH_MIN
  const continuing = now - (previous.lastAt ?? 0) <= WHEEL_RESET_MS
  const burst = continuing ? previous.burst ?? 0 : 0
  let accumulated = continuing ? previous.accumulated ?? 0 : 0
  // Residue from the other direction would otherwise cancel a deliberate reversal.
  if (accumulated !== 0 && Math.sign(delta) !== Math.sign(accumulated)) accumulated = 0
  if (notch) {
    return { direction: Math.sign(delta), accumulated: 0, lastAt: now, burst: burst + 1 }
  }
  accumulated += delta
  // One step per fine gesture: momentum keeps arriving after the fingers lift,
  // and the burst counter is what stops it from ratcheting.
  if (Math.abs(accumulated) < WHEEL_STEP || burst > 0) {
    return { direction: 0, accumulated, lastAt: now, burst }
  }
  return { direction: Math.sign(accumulated), accumulated: 0, lastAt: now, burst: burst + 1 }
}

/** Value equality for the sync signature: snapshots are replaced, not edited. */
function sameSignature(next, previous) {
  if (next === previous) return true
  if (!Array.isArray(next) || !Array.isArray(previous) || next.length !== previous.length) return false
  for (let index = 0; index < next.length; index++) if (next[index] !== previous[index]) return false
  return true
}

/** A write that does not change the value still invalidates style: skip it. */
function setAttributeIfChanged(node, name, value) {
  if (!node || node.getAttribute?.(name) === value) return false
  node.setAttribute(name, value)
  return true
}


/** `aria-expanded` carries the literal text 'true'; absence means collapsed. */
function setExpanded(node, on) {
  if (!node) return false
  return on
    ? setAttributeIfChanged(node, 'aria-expanded', 'true')
    : (node.hasAttribute?.('aria-expanded') ? (node.removeAttribute('aria-expanded'), true) : false)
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
  let wheel = { accumulated: 0, lastAt: 0, burst: 0 }
  let lastSignature = ''
  // Two cached derivations of the current snapshot. A store replaces its array
  // when the catalog changes, so identity plus length is enough to invalidate
  // them without rebuilding the map on every mutation.
  let rowsMemo = { source: undefined, rows: [] }
  let membershipMemo = { source: undefined, length: -1, map: new Map() }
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
  const getArchivedIds = () => getWorkspaceSnapshot().archivedSessionIds ?? []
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
  const workspaceRowsOf = source => {
    if (rowsMemo.source !== source) rowsMemo = { source, rows: workspaceRows(source) }
    return rowsMemo.rows
  }
  const membershipOf = source => {
    const length = Array.isArray(source) ? source.length : -1
    if (membershipMemo.source !== source || membershipMemo.length !== length) {
      membershipMemo = { source, length, map: sessionWorkspaceMap(source) }
    }
    return membershipMemo.map
  }
  const currentWorkspace = () => workspaceRowsOf(getWorkspaces()).find(item => item.workspaceId === viewState.view)
  const currentTitle = () => workspaceDisplayName(getWorkspaces(), viewState.view, t)

  let navigation = 0
  let inFlight = null
  let inFlightKey = null
  let pendingNavigation = null
  let lastSwitchAt = 0

  function releasePendingView() {
    if (viewState.pendingView === undefined) return
    viewState = { ...viewState, pendingView: undefined, pendingSince: 0 }
  }

  /**
   * Drop a switch that has not been handed to the host yet. An issued
   * navigation cannot be recalled: the host owns it from that point.
   */
  function cancelPendingNavigation({ release = true } = {}) {
    if (pendingNavigation !== null) {
      if (pendingNavigation.timer !== null) clearTimeout(pendingNavigation.timer)
      pendingNavigation = null
    }
    if (release) releasePendingView()
  }

  const navigationBusy = () => pendingNavigation !== null || inFlight !== null

  /**
   * Selection is immediate; only the expensive history navigation waits, and
   * only while a scroll gesture is still running. A single notch passes 0 and
   * reaches the host in the same task.
   */
  function scheduleNavigation(view, settle) {
    cancelPendingNavigation({ release: false })
    if (!(settle > 0)) {
      void navigateTo(view)
      return
    }
    const timer = setTimeout(() => {
      pendingNavigation = null
      if (!disposed) void navigateTo(view)
    }, settle)
    pendingNavigation = { view, timer }
  }

  async function navigateTo(view) {
    const attempt = ++navigation
    const target = navigationTarget(view, {
      workspaces: getWorkspaces(), sessions: getSessions(), archivedIds: getArchivedIds(),
    })
    if (!target) {
      if (viewState.pendingView === view) releasePendingView()
      return
    }
    // Already the main Session: opening it again would only re-read history.
    if (target.kind === 'session' && target.sessionId === currentMainSessionId(getSessions())) {
      if (!navigationBusy() && viewState.pendingView === view) releasePendingView()
      return
    }
    // The same target already loading must not start a second read of the same
    // persisted log. A different target still supersedes it: the host decides
    // which one lands last.
    const key = target.kind === 'session' ? 'session:' + target.sessionId : 'workspace:' + target.workspaceId
    if (inFlightKey === key) return
    viewState = { ...viewState, pendingView: view, pendingSince: Date.now() }
    inFlightKey = key
    const call = target.kind === 'session'
      ? Promise.resolve(uiWorkspace?.openSession?.(target.sessionId))
      : Promise.resolve(uiWorkspace?.openWorkspace?.(target.workspaceId))
    inFlight = call.then(() => undefined, () => undefined)
    try {
      const opened = await call
      if (opened === false) throw new Error('Navigation declined')
    } catch (error) {
      if (disposed || attempt !== navigation) return
      // Keep the selection usable for a manual retry.
      retryView = view
      onError('workspace switch navigation failed', error)
    } finally {
      if (attempt === navigation) {
        inFlight = null
        inFlightKey = null
      }
    }
  }

  function flashName() {
    if (!nameButton || !win || typeof win.requestAnimationFrame !== 'function') return
    nameButton.setAttribute('data-switching', '')
    if (flashTimer !== null) clearTimeout(flashTimer)
    flashTimer = setTimeout(() => nameButton?.removeAttribute('data-switching'), 180)
  }

  function activate(view, order = workspaceOrder(getWorkspaces(), getSessions(), getArchivedIds()), immediate = false) {
    if (!order.includes(view)) return
    if (view === viewState.view && view !== retryView) {
      // Scrolling back onto the current account cancels a switch that is
      // still waiting, so an intermediate Workspace never loads.
      cancelPendingNavigation()
      contextMenus?.close?.()
      return
    }
    retryView = undefined
    const now = Date.now()
    const gap = now - lastSwitchAt
    // Only wheel steps define a gesture: an explicit menu choice must not make
    // the next notch look like part of one.
    const gesture = !immediate && gap <= WHEEL_BURST_MS
    if (!immediate) lastSwitchAt = now
    // A gesture merge must outlast the gap it is merging: 1.3x the observed
    // interval, floored at 90ms so slow input cannot feel delayed and capped
    // at 180ms so a deliberate 200ms rhythm still reaches the host each step.
    const settle = gesture ? Math.min(WHEEL_SETTLE_MAX_MS, Math.max(WHEEL_SETTLE_MS, Math.round(gap * 1.3))) : 0
    // The title, the selection and the row visibility are local state and land
    // on the next frame; the host navigation may be merged behind the gesture.
    viewState = { ...viewState, view, order, pendingView: view, pendingSince: now }
    if (getMenuTarget()?.kind === WORKSPACE_MENU_KIND) contextMenus?.close?.()
    scheduleNavigation(view, settle)
    flashName()
    scheduleSync()
  }

  function cycle(direction) {
    const order = workspaceOrder(getWorkspaces(), getSessions(), getArchivedIds())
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
    event.preventDefault()
    event.stopPropagation()
    // No timer: the machine measures the gap between events itself, so a
    // pending reset cannot swallow the notch that follows it.
    wheel = wheelDirection(wheel, rawDelta, Date.now(), event.deltaMode ?? 0)
    if (wheel.direction !== 0) cycle(wheel.direction)
  }

  function openSwitcherMenu() {
    if (!contextMenus || typeof contextMenus.open !== 'function' || !nameButton) return
    const rect = nameButton.getBoundingClientRect()
    // Reflect the open state now: the chevron must answer the click, not the
    // next reconciliation frame.
    setExpanded(nameButton, true)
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

  function syncActionButton(button, kind, allowed, label, original) {
    if (!button) return
    const display = allowed ? '' : 'none'
    if (button.style.display !== display) button.style.display = display
    if (!allowed) return
    setAttributeIfChanged(button, 'aria-label', label)
    setAttributeIfChanged(button, 'data-tooltip', label)
    if (kind === 'more') {
      const active = getMenuTarget()
      const expanded = active?.kind === 'workspace' && active.value?.workspaceId === viewState.view
      if (expanded) button.setAttribute('aria-expanded', 'true')
      else button.removeAttribute('aria-expanded')
    }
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
      if (child !== root && child.tagName === 'SPAN') child.setAttribute(HIDDEN_ATTR, '')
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
      node.style.left = `${Math.max(8, rect.left + rect.width / 2)}px`
      node.style.top = `${rect.bottom + 8}px`
      node.style.transform = 'translateX(-50%)'
      doc.body.appendChild(node)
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

  function ensureHeader(nextHeader) {
    const hasSearchInput = Boolean(nextHeader.querySelector('input[type="text"]'))
    if (!hasSearchInput || getWorkspaces().length === 0) {
      // Collapsed rail has no wide title; with zero Workspaces the stock
      // Ungrouped browser remains unchanged.
      restoreOriginalTitle()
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

  function clearRowFilters() {
    for (const node of doc.querySelectorAll?.(`[${HIDDEN_ATTR}], [${SEARCH_RESULT_ATTR}]`) ?? []) {
      node.removeAttribute(HIDDEN_ATTR)
      node.removeAttribute(SEARCH_RESULT_ATTR)
    }
    doc.documentElement?.removeAttribute?.(VIEW_ATTR)
  }

  function syncRows(list, membership) {
    if (!viewState.view || !list?.querySelectorAll) return
    const projects = []
    let active
    const activeKey = 'workspace:' + (viewState.view === UNGROUPED_VIEW ? '' : viewState.view)
    for (const row of list.querySelectorAll(ROW_KEY_SELECTOR)) {
      const key = row.getAttribute?.('data-row-key')
      if (!key) continue
      // A recycled search result now belongs to the keyed tree. Clearing the
      // search must leave its workspace visibility intact.
      if (row.hasAttribute(SEARCH_RESULT_ATTR)) row.removeAttribute(SEARCH_RESULT_ATTR)
      setHidden(row, !rowVisibleForView(key, viewState.view, membership))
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
      setHidden(group, row !== active && (viewState.view === UNGROUPED_VIEW || !containsActive))
      if (containsActive && row !== active && row.getAttribute('aria-expanded') !== 'true') clickElement(row)
    }
    return active
  }

  function syncSearchResults(list, workspaces, sessions, membership, query) {
    if (!query) {
      for (const row of doc.querySelectorAll?.(`[${SEARCH_RESULT_ATTR}]`) ?? []) {
        row.removeAttribute(HIDDEN_ATTR)
        row.removeAttribute(SEARCH_RESULT_ATTR)
      }
      return
    }
    let resolveOwner
    for (const row of list.querySelectorAll?.('[role="treeitem"]') ?? []) {
      if (row.hasAttribute?.('data-row-key')) continue
      if (!row.hasAttribute(SEARCH_RESULT_ATTR)) row.setAttribute(SEARCH_RESULT_ATTR, '')
      const texts = [...(row.querySelectorAll?.('span') ?? [])]
        .filter(span => span.children?.length === 0)
        .map(span => span.textContent ?? '')
      resolveOwner ??= createSearchResolver({ workspaces, sessions, t }, membership)
      const owner = resolveOwner(texts)
      setHidden(row, owner !== viewState.view)
    }
  }

  function enforceMinimumSidebarWidth() {
    if (!Number.isFinite(minSidebarWidth) || minSidebarWidth <= 0) return
    const store = layoutStore()
    if (!store) return
    const width = Number(observableSnapshot(store)?.layoutInfo?.sidebar)
    if (!Number.isFinite(width) || width >= minSidebarWidth) {
      lastRaisedLayoutWidth = undefined
      return
    }
    // Zero is the explicit collapsed state. Drawer mode sizes the overlay to
    // the viewport and must not be forced to a desktop drag width either.
    const frame = doc.querySelector?.('[data-sidebar-collapsed], [data-sidebar-drawer]')
    if (width === 0
      || frame?.hasAttribute?.('data-sidebar-collapsed')
      || frame?.hasAttribute?.('data-sidebar-drawer')) return
    // During a drag the stock store clamps at 264. Raise once at the crossing
    // point; subsequent pointer deltas have the 300px base and can widen again.
    if (lastRaisedLayoutWidth === width) return
    lastRaisedLayoutWidth = width
    try { store.actions.setSidebar(minSidebarWidth) } catch { /* stock floor remains */ }
  }

  function sync({ force = false } = {}) {
    if (disposed) return
    enforceMinimumSidebarWidth()
    const snapshot = getWorkspaceSnapshot()
    const workspaces = snapshot.items ?? []
    const sessions = getSessions()
    const archivedIds = snapshot.archivedSessionIds ?? []
    const membership = membershipOf(workspaces)
    // A pending selection is only authoritative while a navigation of ours is
    // running. Once the host has moved the main Session somewhere else with
    // nothing in flight (a superseded open landing late, for example), the
    // snapshot wins so the title and the list cannot stay out of step.
    if (!navigationBusy() && viewState.pendingView !== undefined) {
      const observed = currentMainSessionId(sessions)
      if (observed !== undefined && observed !== viewState.lastMainId
        && (membership.get(observed) ?? UNGROUPED_VIEW) !== viewState.pendingView) {
        releasePendingView()
      }
    }
    viewState = reconcileWorkspaceView(viewState, workspaces, sessions, undefined, archivedIds, membership)
    const menu = getMenuTarget()
    const searchQuery = doc.querySelector?.(`${HEADER_SELECTOR} input[type="text"]`)?.value?.trim() ?? ''
    // Identity comparison instead of serializing the whole catalog on every
    // mutation. A store that replaces its snapshot arrays changes the
    // reference; a length check covers an in-place append.
    const signature = searchQuery ? '' : [
      viewState.view,
      viewState.lastMainId,
      workspaces,
      workspaceRowsOf(workspaces).length,
      archivedIds,
      snapshot.pinnedSessionIds,
      sessions.ids,
      menu?.kind,
      menu?.value?.workspaceId,
    ]
    // Search ownership can change on a title, cwd or blank-state update
    // without the catalog IDs changing. Re-resolve only while searching.
    if (!force && !searchQuery && sameSignature(signature, lastSignature)) {
      if (root?.isConnected) return
    }
    lastSignature = signature
    const nextHeader = doc.querySelector?.(HEADER_SELECTOR)
    if (!nextHeader || !ensureHeader(nextHeader)) {
      if (!nextHeader && root) removeHeader()
      clearRowFilters()
      return
    }
    const sidebar = nextHeader.closest?.('[data-slot="sidebar"]') ?? doc
    const list = sidebar.querySelector?.('[data-sidebar-list-area]') ?? sidebar
    const project = syncRows(list, membership)
    syncSearchResults(list, workspaces, sessions, membership, searchQuery)
    const buttons = [...(project?.querySelectorAll?.('button') ?? [])]
    const more = buttons.find(button => button.hasAttribute?.('data-context-menu-trigger')) ?? buttons[0]
    const title = workspaceDisplayName(workspaces, viewState.view, t)
    // Document-level attributes invalidate the whole tree, so the view flag and
    // the button labels are only written when they actually change.
    if (doc.documentElement?.getAttribute?.(VIEW_ATTR) !== viewState.view) {
      doc.documentElement?.setAttribute?.(VIEW_ATTR, viewState.view)
    }
    if (nameButton) {
      const name = nameButton.querySelector('.dsh-mr-ws-name')
      if (name && name.textContent !== title) name.textContent = title
      setAttributeIfChanged(nameButton, 'aria-label', `${t('workspace.switch')}: ${title}`)
      setAttributeIfChanged(nameButton, 'data-tooltip', currentWorkspace()?.path ?? title)
      setExpanded(nameButton, menu?.kind === WORKSPACE_MENU_KIND)
    }
    syncActionButton(
      moreButton, 'more', accessAllowed('workspace/rename') || accessAllowed('workspace/delete') || Boolean(more),
      t('workspace.moreActions', { name: title }), more,
    )
    syncActionButton(
      plusButton, 'plus', accessAllowed('session/create'),
      t('workspace.newSessionIn', { name: title }), buttons.at(-1),
    )
  }

  function scheduleSync() {
    if (scheduled || disposed) return
    scheduled = true
    const run = () => { scheduled = false; sync() }
    if (win && typeof win.requestAnimationFrame === 'function') win.requestAnimationFrame(run)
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
      resolve: () => workspaceRows(getWorkspaces())
        .filter(workspace => typeof workspace.workspaceId === 'string' && workspace.workspaceId !== '')
        .map(workspace => ({
          id: `workspace:${workspace.workspaceId}`,
          label: normalizeWorkspaceTitle(workspace, t),
          icon: {
            key: workspace.workspaceId === viewState.view ? WORKSPACE_CURRENT_ICON_KEY : WORKSPACE_MENU_ICON_KEY,
          },
          run: () => activate(workspace.workspaceId, undefined, true),
        })).concat(hasUngroupedSessions(getWorkspaces(), getSessions(), getArchivedIds()) ? [{
        id: `workspace:${UNGROUPED_VIEW}`,
        label: t('workspace.ungrouped'),
        icon: { key: viewState.view === UNGROUPED_VIEW ? WORKSPACE_CURRENT_ICON_KEY : WORKSPACE_MENU_ICON_KEY },
        run: () => activate(UNGROUPED_VIEW, undefined, true),
      }] : []),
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
    scheduleSync()
  }
  doc.addEventListener?.('input', onSearchInput, true)
  // A pointer press on any Workspace or Session row is a deliberate choice:
  // a wheel switch still waiting behind the gesture must not follow it.
  const onSelectIntent = (event) => {
    if (!elementOf(event.target)?.closest?.('[data-row-key]')) return
    cancelPendingNavigation()
  }
  doc.addEventListener?.('pointerdown', onSelectIntent, true)
  const unsubscribeWorkspaces = workspaces?.list?.subscribe?.(() => {
    if (getWorkspaces().length === 0) clearRowFilters()
    scheduleSync()
  })
  const unsubscribeSessions = sessions?.list?.subscribe?.(scheduleSync)
  const unsubscribeMenus = contextMenus?.active?.subscribe?.(scheduleSync)
  const layout = layoutStore()
  const unsubscribeLayout = layout?.subscribe?.(scheduleSync)

  if (typeof MutationObserver === 'function' && doc.body) {
    const selector = `${HEADER_SELECTOR}, ${ROW_KEY_SELECTOR}, [role="treeitem"], [${SWITCHER_ATTR}], ${HEADER_SELECTOR} input`
    let sidebar
    function observeSidebar() {
      observer.disconnect()
      sidebar = doc.querySelector("[data-slot='sidebar']") ?? doc.body
      observer.observe(sidebar, {
        childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['data-row-key'],
      })
      // Observe only direct replacements along the path to the shell. Streaming
      // chat text in sibling subtrees must not trigger sidebar work.
      for (let parent = sidebar.parentElement; parent; parent = parent.parentElement) {
        observer.observe(parent, { childList: true })
      }
    }
    observer = new MutationObserver((records) => {
      const replaced = !sidebar.isConnected || (sidebar === doc.body && doc.querySelector("[data-slot='sidebar']"))
      if (replaced) observeSidebar()
      const relevant = replaced || records.some(record => {
        if (!sidebar.contains(record.target)) return false
        if (record.type === 'attributes') return true
        if (record.type === 'characterData') return record.target.parentElement?.closest?.('[role="treeitem"]') != null
        if (record.target.closest?.('[role="treeitem"]') || record.target.matches?.(HEADER_SELECTOR)) return true
        for (const nodes of [record.addedNodes, record.removedNodes]) {
          for (const node of nodes ?? []) {
            if (node.nodeType === 1 && (node.matches?.(selector) || node.querySelector?.(selector))) return true
          }
        }
        return false
      })
      if (!relevant) return
      lastSignature = ''
      scheduleSync()
    })
    observeSidebar()
  }

  sync({ force: true })

  return function dispose() {
    if (disposed) return
    disposed = true
    cancelPendingNavigation({ release: false })
    if (flashTimer !== null) clearTimeout(flashTimer)
    doc.removeEventListener?.('pointerdown', onSelectIntent, true)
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
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  cursor: pointer;
  transition: background-color 120ms var(--ds-ease-in-out, ease), color 120ms ease;
}

[${NAME_ATTR}] {
  /* The name owns every pixel left by the five fixed action controls. It can
     shrink to a chevron-only width instead of pushing them under the
     header's overflow clip; long names ellipsize inside their own span. */
  flex: 1 1 0 !important;
  min-width: 24px;
  max-width: none;
  justify-content: flex-start !important;
  gap: 4px;
  padding: 0 4px !important;
  color: var(--dsw-alias-label-tertiary) !important;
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
  opacity: 0.72;
  transition: transform 150ms var(--ds-ease-in-out, ease);
}

[${NAME_ATTR}][aria-expanded='true'] .dsh-mr-ws-chevron {
  transform: rotate(180deg);
}

[${NAME_ATTR}][data-switching] .dsh-mr-ws-name {
  color: var(--dsw-alias-label-secondary);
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
[data-sidebar-workspace-header] {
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
  flex: none;
  width: 28px;
  height: 28px;
  margin: 0;
  padding: 0;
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
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}

[${SWITCHER_ATTR}] button:focus-visible {
  outline: var(--dsw-focus-ring-width, 1.5px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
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
