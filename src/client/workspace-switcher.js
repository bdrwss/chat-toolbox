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

export const UNGROUPED_VIEW = '__chat-toolbox-ungrouped__'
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

const WHEEL_STEP = 48
const WHEEL_COOLDOWN_MS = 260
const WHEEL_RESET_MS = 180
const NAVIGATION_PENDING_MS = 15000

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

function asArray(value) {
  return Array.isArray(value) ? value : []
}

export function normalizeWorkspaceTitle(workspace, t) {
  const stored = typeof workspace?.title === 'string' ? workspace.title.trim() : ''
  if (stored && stored !== 'default-workspace') return stored
  const fallback = typeof t === 'function' ? t('workspace.defaultName') : ''
  return fallback || stored || workspace?.path || ''
}

export function workspaceDisplayName(workspaces, id, t) {
  if (id === UNGROUPED_VIEW) {
    return typeof t === 'function' ? t('workspace.ungrouped') : 'Ungrouped'
  }
  const workspace = asArray(workspaces).find(item => item.workspaceId === id)
  if (!workspace) return ''
  return normalizeWorkspaceTitle(workspace, t) || workspace.path || String(id)
}

/** Session currently retained by the main conversation, if any. */
export function currentMainSessionId(sessions) {
  const byId = sessions?.byId
  if (!byId || typeof byId !== 'object') return undefined
  for (const summary of Object.values(byId)) {
    if ((summary?.retainedBy?.mainView ?? 0) > 0) return summary.id
  }
  return undefined
}

/** Map each listed Session to its owning Workspace; first account wins. */
export function sessionWorkspaceMap(workspaces) {
  const owner = new Map()
  for (const workspace of asArray(workspaces)) {
    for (const sessionId of asArray(workspace?.sessionIds)) {
      if (!owner.has(sessionId)) owner.set(sessionId, workspace.workspaceId)
    }
  }
  return owner
}

/**
 * Whether the Ungrouped account has a row the stock tree would show.
 * Archived rows are hidden by the default filter, so an archived loose Session
 * must not create a menu entry that opens onto an empty view — the same rule
 * recentUngroupedSession uses when it picks a Session to open.
 */
export function hasUngroupedSessions(workspaces, sessions, archivedIds = []) {
  const accounted = new Set(asArray(workspaces).flatMap(workspace => asArray(workspace.sessionIds)))
  const archived = new Set(asArray(archivedIds))
  const mainId = currentMainSessionId(sessions)
  return asArray(sessions?.ids).some((id) => {
    const summary = sessions?.byId?.[id]
    if (!summary || accounted.has(id) || summary.origin === 'subagent' || archived.has(id)) return false
    // Match the stock tree: among blank placeholders only the selected one
    // is visible, so hidden blanks must not create an Ungrouped menu entry.
    return !summary.blank || id === mainId
  })
}

/** Selector order in Host registry order, with Ungrouped only when populated. */
export function workspaceOrder(workspaces, sessions, archivedIds = []) {
  const ids = asArray(workspaces)
    .map(workspace => workspace.workspaceId)
    .filter(id => typeof id === 'string' && id !== '')
  if (hasUngroupedSessions(workspaces, sessions, archivedIds)) ids.push(UNGROUPED_VIEW)
  return ids
}

export function nextWorkspaceId(order, current, direction) {
  if (!Array.isArray(order) || order.length === 0) return undefined
  if (order.length === 1) return order[0]
  const index = order.indexOf(current)
  if (index === -1) return order[0]
  const delta = direction > 0 ? 1 : -1
  return order[(index + delta + order.length) % order.length]
}

function fallbackView(order, previousOrder, removedView) {
  if (order.length === 0) return UNGROUPED_VIEW
  const oldIndex = previousOrder.indexOf(removedView)
  if (oldIndex >= 0) {
    for (let offset = 1; offset <= previousOrder.length; offset += 1) {
      const after = previousOrder[oldIndex + offset]
      if (after && order.includes(after)) return after
      const before = previousOrder[oldIndex - offset]
      if (before && order.includes(before)) return before
    }
  }
  return order[0]
}

/**
 * Pure view-state reconciliation. While a requested Workspace is opening,
 * its selection stays authoritative even if the old main Session is still
 * retained or an earlier navigation lands late. Once the requested account
 * owns the main Session, ordinary external-navigation following resumes.
 * `archivedIds` filters the Ungrouped account the same way the stock tree's
 * default view does; `now` stays a test seam for the pending-navigation clock.
 */
export function reconcileWorkspaceView(state, workspaces, sessions, now = Date.now(), archivedIds = []) {
  const items = asArray(workspaces)
  const order = workspaceOrder(items, sessions, archivedIds)
  const mainId = currentMainSessionId(sessions)
  const owner = mainId === undefined ? undefined : sessionWorkspaceMap(items).get(mainId)
  let view = state?.view
  let lastMainId = state?.lastMainId
  let initialized = state?.initialized === true
  let pendingView = state?.pendingView
  let pendingSince = state?.pendingSince ?? 0

  if (!initialized) {
    view = owner ?? (mainId !== undefined ? UNGROUPED_VIEW : order[0] ?? UNGROUPED_VIEW)
    lastMainId = mainId
    initialized = true
  }

  if (pendingView) {
    if (!order.includes(pendingView)) pendingView = undefined
    else if (owner === pendingView) pendingView = undefined
    else if (now - pendingSince > NAVIGATION_PENDING_MS) pendingView = undefined
    else view = pendingView
  }

  if (!pendingView && mainId !== lastMainId) {
    // Clearing the main selection (for example after archiving the current
    // Session) keeps the current account; switching to a real Session follows
    // its owner even when that navigation came from outside this controller.
    if (mainId !== undefined) view = owner ?? UNGROUPED_VIEW
    lastMainId = mainId
  }

  if (!order.includes(view)) {
    // When the Workspace baseline arrives after the Session catalog, an
    // "ungrouped" startup guess resolves to the main Session's real owner.
    if (mainId !== undefined && owner === undefined && order.includes(UNGROUPED_VIEW)) {
      view = UNGROUPED_VIEW
    } else if (owner !== undefined && order.includes(owner)) view = owner
    else view = fallbackView(order, asArray(state?.order), view)
  } else if (view === UNGROUPED_VIEW && owner !== undefined
    && asArray(state?.order).every(id => id === UNGROUPED_VIEW)) {
    view = owner
  }
  return { view, lastMainId, initialized, order, pendingView, pendingSince }
}

/** Most recent openable Session in one Workspace, or undefined for blank/new. */
export function recentSessionForWorkspace(workspace, sessions, archivedIds = []) {
  if (!workspace || workspace.workspaceId === UNGROUPED_VIEW) return undefined
  const archived = new Set(asArray(archivedIds))
  const candidates = asArray(workspace.sessionIds).flatMap((id) => {
    const summary = sessions?.byId?.[id]
    if (!summary || summary.blank || summary.origin === 'subagent' || archived.has(id)) return []
    return [{ id, updatedAt: Number(summary.updatedAt) || 0 }]
  })
  candidates.sort((a, b) => b.updatedAt - a.updatedAt || (a.id < b.id ? -1 : 1))
  return candidates[0]?.id
}

export function recentUngroupedSession(workspaces, sessions, archivedIds = []) {
  const accounted = new Set(asArray(workspaces).flatMap(workspace => asArray(workspace.sessionIds)))
  const archived = new Set(asArray(archivedIds))
  const candidates = asArray(sessions?.ids).flatMap((id) => {
    const summary = sessions?.byId?.[id]
    if (!summary || accounted.has(id) || summary.blank || summary.origin === 'subagent' || archived.has(id)) return []
    return [{ id, updatedAt: Number(summary.updatedAt) || 0 }]
  })
  candidates.sort((a, b) => b.updatedAt - a.updatedAt || (a.id < b.id ? -1 : 1))
  return candidates[0]?.id
}

export function navigationTarget(view, { workspaces, sessions, archivedIds }) {
  if (view === UNGROUPED_VIEW) {
    const sessionId = recentUngroupedSession(workspaces, sessions, archivedIds)
    return sessionId ? { kind: 'session', sessionId } : null
  }
  const workspace = asArray(workspaces).find(item => item.workspaceId === view)
  if (!workspace) return null
  const sessionId = recentSessionForWorkspace(workspace, sessions, archivedIds)
  return sessionId ? { kind: 'session', sessionId } : { kind: 'workspace', workspaceId: view }
}

/** Stable host row visibility; group key '' is the Ungrouped account. */
function groupViewKey(key) {
  return key === '' ? UNGROUPED_VIEW : key
}

export function rowVisibleForView(rowKey, view, membership) {
  if (typeof rowKey !== 'string') return true
  if (rowKey.startsWith('workspace:')) return false
  if (rowKey.startsWith('session:')) {
    const id = rowKey.slice('session:'.length)
    const owner = membership.get(id)
    return view === UNGROUPED_VIEW ? owner === undefined : owner === view
  }
  if (rowKey.startsWith('overflow:')) {
    return groupViewKey(rowKey.slice('overflow:'.length)) === view
  }
  return true
}

/**
 * Resolve a search result from exact leaf texts. Workspace subtitles and
 * Session titles disambiguate same-named Workspaces. Unknown/ambiguous rows
 * fail closed and are hidden rather than leaking another account's history.
 */
export function searchResultOwner(texts, { workspaces, sessions, t }) {
  const values = new Set(asArray(texts).filter(value => typeof value === 'string').map(value => value.trim()).filter(Boolean))
  if (values.size === 0) return undefined
  const ownersByLabel = new Map()
  const accounted = new Set(asArray(workspaces).flatMap(workspace => asArray(workspace.sessionIds)))
  const addLabelOwner = (label, owner) => {
    if (typeof label !== 'string' || label === '') return
    if (!ownersByLabel.has(label)) ownersByLabel.set(label, new Set())
    ownersByLabel.get(label).add(owner)
  }
  for (const workspace of asArray(workspaces)) {
    const labels = new Set([
      normalizeWorkspaceTitle(workspace, t),
      workspace.title,
      workspace.path,
      workspace.path?.split(/[\\/]/).filter(Boolean).pop(),
    ].filter(value => typeof value === 'string' && value !== ''))
    for (const label of labels) addLabelOwner(label, workspace.workspaceId)
  }
  addLabelOwner(t('workspace.ungrouped'), UNGROUPED_VIEW)
  for (const [id, summary] of Object.entries(sessions?.byId ?? {})) {
    if (accounted.has(id)) continue
    addLabelOwner(summary?.cwd, UNGROUPED_VIEW)
    const leaf = typeof summary?.cwd === 'string' ? summary.cwd.split(/[\\/]/).filter(Boolean).pop() : ''
    addLabelOwner(leaf, UNGROUPED_VIEW)
  }
  const ownersByTitle = new Map()
  for (const [id, summary] of Object.entries(sessions?.byId ?? {})) {
    const title = typeof summary?.title === 'string' ? summary.title.trim() : ''
    if (!title || summary.blank) continue
    const owner = sessionWorkspaceMap(workspaces).get(id) ?? (accounted.has(id) ? undefined : UNGROUPED_VIEW)
    if (owner === undefined) continue
    if (!ownersByTitle.has(title)) ownersByTitle.set(title, new Set())
    ownersByTitle.get(title).add(owner)
  }

  const intersect = (previous, owners) => previous === null
    ? new Set(owners)
    : new Set([...previous].filter(owner => owners.has(owner)))

  // Workspace/path labels are the authoritative subtitle. Do not feed the
  // content snippet into this intersection: a snippet may equal another
  // Session's title without indicating the result's account.
  let labelCandidates = null
  for (const text of values) {
    if (ownersByLabel.has(text)) labelCandidates = intersect(labelCandidates, ownersByLabel.get(text))
  }
  if (labelCandidates?.size === 1) return [...labelCandidates][0]

  let titleCandidates = null
  for (const text of values) {
    if (ownersByTitle.has(text)) titleCandidates = intersect(titleCandidates, ownersByTitle.get(text))
  }
  const candidates = labelCandidates === null
    ? titleCandidates
    : titleCandidates === null
      ? labelCandidates
      : new Set([...labelCandidates].filter(owner => titleCandidates.has(owner)))
  if (!candidates || candidates.size !== 1) return undefined
  return [...candidates][0]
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

function elementOf(node) {
  if (!node || typeof node !== 'object') return null
  return typeof node.closest === 'function' ? node : node.parentElement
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
  let lastSignature = ''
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
  const currentWorkspace = () => getWorkspaces().find(item => item.workspaceId === viewState.view)
  const currentTitle = () => workspaceDisplayName(getWorkspaces(), viewState.view, t)

  function navigateTo(view, { force = false } = {}) {
    if (!force && view !== UNGROUPED_VIEW) {
      const mainId = currentMainSessionId(getSessions())
      const owner = sessionWorkspaceMap(getWorkspaces()).get(mainId)
      if (owner === view) return
    }
    const target = navigationTarget(view, {
      workspaces: getWorkspaces(),
      sessions: getSessions(),
      archivedIds: getArchivedIds(),
    })
    if (!target) return
    viewState = {
      ...viewState,
      pendingView: view,
      pendingSince: Date.now(),
    }
    try {
      if (target.kind === 'session') uiWorkspace?.openSession?.(target.sessionId)
      else {
        const opening = uiWorkspace?.openWorkspace?.(target.workspaceId)
        if (opening && typeof opening.catch === 'function') {
          opening.catch((error) => {
            if (!disposed) retryView = view
            onError('workspace switch navigation failed', error)
          })
        }
      }
    } catch (error) {
      // Keep the selected account visible. Its rows and actions remain usable
      // for a manual retry; nothing here cancels the previous Session.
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

  function activate(view) {
    const order = workspaceOrder(getWorkspaces(), getSessions(), getArchivedIds())
    if (!order.includes(view)) return
    if (view === viewState.view && view !== retryView) {
      contextMenus?.close?.()
      return
    }
    retryView = undefined
    viewState = { ...viewState, view, order }
    if (getMenuTarget()?.kind === WORKSPACE_MENU_KIND) contextMenus?.close?.()
    navigateTo(view, { force: true })
    flashName()
    scheduleSync()
  }

  function cycle(direction) {
    const order = workspaceOrder(getWorkspaces(), getSessions(), getArchivedIds())
    if (order.length < 2) return
    const next = nextWorkspaceId(order, viewState.view, direction)
    if (next && next !== viewState.view) activate(next)
  }

  function onWheel(event) {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return
    if (getMenuTarget() !== null) return
    const target = elementOf(event.target)
    if (!target || !target.closest?.(`[${NAME_ATTR}]`)) return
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

  function findProjectRow(id = viewState.view) {
    if (!id) return null
    const rowKey = id === UNGROUPED_VIEW ? 'workspace:' : `workspace:${id}`
    for (const row of doc.querySelectorAll?.(PROJECT_ROW_SELECTOR) ?? []) {
      if (row.getAttribute?.('data-row-key') === rowKey) return row
    }
    return null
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

  function originalButton(kind) {
    const row = findProjectRow()
    if (!row) return null
    const buttons = [...(row.querySelectorAll?.('button') ?? [])]
    if (kind === 'more') {
      return buttons.find(button => button.hasAttribute?.('data-context-menu-trigger')) ?? buttons[0] ?? null
    }
    return buttons[buttons.length - 1] ?? null
  }

  function setIcon(button, original, fallback) {
    if (!button || button.querySelector('svg')) return
    const svg = original?.querySelector?.('svg')
    if (svg) button.replaceChildren(svg.cloneNode(true))
    else button.innerHTML = fallback
  }

  function syncActionButton(button, kind, allowed, label, original) {
    if (!button) return
    button.style.display = allowed ? '' : 'none'
    if (!allowed) return
    button.setAttribute('aria-label', label)
    button.setAttribute('data-tooltip', label)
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

  function onCreate(event) {
    event?.stopPropagation?.()
    const workspace = currentWorkspace()
    if (!workspace) return
    // Call the same navigation service as the stock row. Do not depend on
    // that row being mounted: a collapsed group (and flat mode) has no row
    // button in the DOM even though the header action must stay available.
    uiWorkspace?.startSession?.(workspace.workspaceId)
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
    const label = button?.getAttribute?.('data-tooltip')
    if (!label || !doc.body) return
    tooltipTimer = setTimeout(() => {
      if (disposed || button !== tooltipAnchor || !button.isConnected) return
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
    const enter = () => { tooltipAnchor = button; showTooltip(button) }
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
    if (root) root.remove()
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

  function ensureCurrentGroupExpanded() {
    if (!viewState.view) return
    const row = findProjectRow()
    if (!row) return
    const expanded = row.getAttribute('aria-expanded') === 'true'
    // The active group's own header is replaced by the top selector, so a
    // persisted folded state would leave no visible way to reveal its
    // Sessions. Keep only the active account expanded; other groups stay
    // hidden and their saved expansion state is untouched.
    if (!expanded) clickElement(row)
    for (const candidate of doc.querySelectorAll?.(PROJECT_ROW_SELECTOR) ?? []) {
      if (candidate === row || candidate.getAttribute('aria-expanded') === 'true') continue
      if (candidate.parentElement?.contains?.(row)) clickElement(candidate)
    }
  }

  function clearRowFilters() {
    for (const node of doc.querySelectorAll?.(`[${HIDDEN_ATTR}]`) ?? []) {
      node.removeAttribute(HIDDEN_ATTR)
    }
  }

  function syncRows() {
    if (!viewState.view || !doc.querySelectorAll) return
    if (getWorkspaces().length === 0) {
      clearRowFilters()
      return
    }
    const membership = sessionWorkspaceMap(getWorkspaces())
    for (const row of doc.querySelectorAll(ROW_KEY_SELECTOR)) {
      const key = row.getAttribute?.('data-row-key')
      if (!key) continue
      const visible = rowVisibleForView(key, viewState.view, membership)
      if (visible) row.removeAttribute(HIDDEN_ATTR)
      else row.setAttribute(HIDDEN_ATTR, '')
    }
    // Hide a non-current group's wrapper when it owns no nested Workspace.
    // The current wrapper stays so its empty state and expansion anchor keep
    // their layout; nested tree parents are never hidden wholesale.
    for (const row of doc.querySelectorAll(PROJECT_ROW_SELECTOR)) {
      const rawId = row.getAttribute('data-row-key')?.slice('workspace:'.length)
      const id = rawId === '' ? UNGROUPED_VIEW : rawId
      const group = row.parentElement
      if (!group) continue
      const containsActive = viewState.view !== UNGROUPED_VIEW
        && [...group.querySelectorAll(PROJECT_ROW_SELECTOR)]
          .some(candidate => candidate.getAttribute('data-row-key') === `workspace:${viewState.view}`)
      if (containsActive) {
        group.removeAttribute(HIDDEN_ATTR)
        continue
      }
      if (id !== viewState.view) group.setAttribute(HIDDEN_ATTR, '')
      else group.removeAttribute(HIDDEN_ATTR)
    }
    ensureCurrentGroupExpanded()
  }

  function syncSearchResults() {
    const input = doc.querySelector?.(`${HEADER_SELECTOR} input[type="text"]`)
    const query = input?.value?.trim?.() ?? ''
    const rows = doc.querySelectorAll?.('[role="treeitem"]') ?? []
    if (!query) {
      for (const row of doc.querySelectorAll?.(`[${SEARCH_RESULT_ATTR}]`) ?? []) {
        row.removeAttribute(HIDDEN_ATTR)
        row.removeAttribute(SEARCH_RESULT_ATTR)
      }
      return
    }
    for (const row of rows) {
      if (row.hasAttribute?.('data-row-key')) continue
      row.setAttribute(SEARCH_RESULT_ATTR, '')
      const texts = [...(row.querySelectorAll?.('span') ?? [])]
        .filter(span => span.children?.length === 0)
        .map(span => span.textContent ?? '')
      const owner = searchResultOwner(texts, {
        workspaces: getWorkspaces(), sessions: getSessions(), t,
      })
      if (owner === viewState.view) row.removeAttribute(HIDDEN_ATTR)
      else row.setAttribute(HIDDEN_ATTR, '')
    }
  }

  function enforceMinimumSidebarWidth() {
    if (!Number.isFinite(minSidebarWidth) || minSidebarWidth <= 0) return
    const store = layoutStore()
    if (!store) return
    const width = Number(observableSnapshot(store)?.layoutInfo?.sidebar)
    // Zero is the explicit collapsed state. Drawer mode sizes the overlay to
    // the viewport and must not be forced to a desktop drag width either.
    const frame = doc.querySelector?.('[data-sidebar-collapsed], [data-sidebar-drawer]')
    if (width === 0
      || frame?.hasAttribute?.('data-sidebar-collapsed')
      || frame?.hasAttribute?.('data-sidebar-drawer')) return
    if (!Number.isFinite(width) || width >= minSidebarWidth) {
      lastRaisedLayoutWidth = undefined
      return
    }
    // During a drag the stock store clamps at 264. Raise once at the crossing
    // point; subsequent pointer deltas have the 300px base and can widen again.
    if (lastRaisedLayoutWidth === width) return
    lastRaisedLayoutWidth = width
    try { store.actions.setSidebar(minSidebarWidth) } catch { /* stock floor remains */ }
  }

  function sync({ force = false } = {}) {
    if (disposed) return
    enforceMinimumSidebarWidth()
    const workspaces = getWorkspaces()
    const sessions = getSessions()
    const archivedIds = getArchivedIds()
    viewState = reconcileWorkspaceView(viewState, workspaces, sessions, undefined, archivedIds)
    const menu = getMenuTarget()
    const searchQuery = doc.querySelector?.(`${HEADER_SELECTOR} input[type="text"]`)?.value ?? ''
    const signature = JSON.stringify([
      viewState.view,
      viewState.lastMainId,
      workspaces.map(item => [item.workspaceId, item.title, item.sessionIds]),
      archivedIds,
      getWorkspaceSnapshot().pinnedSessionIds ?? [],
      sessions.ids,
      searchQuery,
      menu?.kind,
      menu?.value?.workspaceId,
    ])
    if (!force && signature === lastSignature && root?.isConnected) return
    lastSignature = signature
    const headerReady = syncHeader()
    if (!headerReady) return
    syncRows()
    syncSearchResults()
    doc.documentElement?.setAttribute?.(VIEW_ATTR, viewState.view)
    if (nameButton) {
      const name = nameButton.querySelector('.dsh-mr-ws-name')
      if (name && name.textContent !== currentTitle()) name.textContent = currentTitle()
      nameButton.setAttribute('aria-label', `${t('workspace.switch')}: ${currentTitle()}`)
      nameButton.setAttribute('data-tooltip', currentWorkspace()?.path ?? currentTitle())
      const open = menu?.kind === WORKSPACE_MENU_KIND
      if (open) nameButton.setAttribute('aria-expanded', 'true')
      else nameButton.removeAttribute('aria-expanded')
    }
    syncActionButton(
      moreButton, 'more', accessAllowed('workspace/rename') || accessAllowed('workspace/delete') || Boolean(originalButton('more')),
      t('workspace.moreActions', { name: currentTitle() }), originalButton('more'),
    )
    syncActionButton(
      plusButton, 'plus', accessAllowed('session/create'),
      t('workspace.newSessionIn', { name: currentTitle() }), originalButton('plus'),
    )
  }

  function syncHeader() {
    const nextHeader = doc.querySelector?.(HEADER_SELECTOR)
    if (!nextHeader) return false
    if (!ensureHeader(nextHeader)) return false
    return true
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
    destroyTooltip()
    root?.remove?.()
    root = null
    nameButton = null
    moreButton = null
    plusButton = null
    header = null
    for (const node of doc.querySelectorAll?.(`[${HIDDEN_ATTR}]`) ?? []) {
      node.removeAttribute(HIDDEN_ATTR)
    }
    doc.documentElement?.removeAttribute?.(VIEW_ATTR)
    style?.remove?.()
    style = null
  }

  let unregisterMenu = null
  try {
    unregisterMenu = contextMenus?.register?.({
      id: WORKSPACE_MENU_ID,
      target: WORKSPACE_MENU_KIND,
      order: 10,
      resolve: () => getWorkspaces().map(workspace => ({
        id: `workspace:${workspace.workspaceId}`,
        label: normalizeWorkspaceTitle(workspace, t),
        icon: {
          key: workspace.workspaceId === viewState.view ? WORKSPACE_CURRENT_ICON_KEY : WORKSPACE_MENU_ICON_KEY,
        },
        run: () => activate(workspace.workspaceId),
      })).concat(hasUngroupedSessions(getWorkspaces(), getSessions(), getArchivedIds()) ? [{
        id: `workspace:${UNGROUPED_VIEW}`,
        label: t('workspace.ungrouped'),
        icon: { key: viewState.view === UNGROUPED_VIEW ? WORKSPACE_CURRENT_ICON_KEY : WORKSPACE_MENU_ICON_KEY },
        run: () => activate(UNGROUPED_VIEW),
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
  const unsubscribeWorkspaces = workspaces?.list?.subscribe?.(() => {
    if (getWorkspaces().length === 0) clearRowFilters()
    scheduleSync()
  })
  const unsubscribeSessions = sessions?.list?.subscribe?.(scheduleSync)
  const unsubscribeMenus = contextMenus?.active?.subscribe?.(scheduleSync)
  const layout = layoutStore()
  const unsubscribeLayout = layout?.subscribe?.(scheduleSync)

  const sidebar = doc.querySelector?.("[data-slot='sidebar']") ?? doc.body
  if (typeof MutationObserver === 'function' && sidebar) {
    observer = new MutationObserver((records) => {
      const relevant = records.some(record => [...(record.addedNodes ?? []), ...(record.removedNodes ?? [])]
        .some(node => node?.nodeType === 1 && (
          node.matches?.(HEADER_SELECTOR)
          || node.querySelector?.(HEADER_SELECTOR)
          || node.matches?.(ROW_KEY_SELECTOR)
          || node.querySelector?.(ROW_KEY_SELECTOR)
          || node.matches?.('[role="treeitem"]')
          || node.querySelector?.('[role="treeitem"]')
          || node.hasAttribute?.(SWITCHER_ATTR)
          || node.querySelector?.(`[${SWITCHER_ATTR}]`)
          || record.target?.hasAttribute?.(SWITCHER_ATTR)
          || record.target?.closest?.(`[${SWITCHER_ATTR}]`)
        )))
      if (!relevant) return
      lastSignature = ''
      scheduleSync()
    })
    observer.observe(sidebar, { childList: true, subtree: true })
  }

  sync({ force: true })

  return function dispose() {
    if (disposed) return
    disposed = true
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

[${NAME_ATTR}[aria-expanded='true']] .dsh-mr-ws-chevron {
  transform: rotate(180deg);
}

[${NAME_ATTR}[data-switching]] .dsh-mr-ws-name {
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
