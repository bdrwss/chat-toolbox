/** Pure selectors over one Host workspace and session snapshot. */
export const UNGROUPED_VIEW = '__chat-toolbox-ungrouped__'
const NAVIGATION_PENDING_MS = 15000

function asArray(value) {
  return Array.isArray(value) ? value : []
}

/** A Host row must carry a usable id before it can own a Session or a search key. */
function validWorkspaceId(id) {
  return typeof id === 'string' && id !== ''
}

/** One malformed Host row must not take down every selector built on the snapshot. */
export function workspaceRows(workspaces) {
  return asArray(workspaces).filter(workspace => workspace !== null
    && typeof workspace === 'object' && !Array.isArray(workspace))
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
  const workspace = workspaceRows(workspaces).find(item => item.workspaceId === id)
  if (!workspace) return ''
  return normalizeWorkspaceTitle(workspace, t) || workspace.path || String(id)
}

/** Session currently retained by the main conversation, if any. */
export function currentMainSessionId(sessions) {
  const byId = sessions?.byId
  if (!byId || typeof byId !== 'object') return undefined
  // Object.keys visits own enumerable keys in the same order as for...in
  // filtered by hasOwn, without touching inherited rows.
  for (const id of Object.keys(byId)) {
    const summary = byId[id]
    if ((summary?.retainedBy?.mainView ?? 0) > 0) return summary.id
  }
  return undefined
}

/** Map each listed Session to its owning Workspace; first account wins. */
export function sessionWorkspaceMap(workspaces) {
  const owner = new Map()
  for (const workspace of asArray(workspaces)) {
    const id = workspace?.workspaceId
    if (!validWorkspaceId(id)) continue
    for (const sessionId of asArray(workspace?.sessionIds)) {
      if (!owner.has(sessionId)) owner.set(sessionId, id)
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
export function hasUngroupedSessions(workspaces, sessions, archivedIds = [], membership = sessionWorkspaceMap(workspaces), mainId = currentMainSessionId(sessions)) {
  const archived = new Set(asArray(archivedIds))
  return asArray(sessions?.ids).some(id => {
    if (membership.has(id) || archived.has(id)) return false
    const summary = sessions?.byId?.[id]
    if (!summary || summary.origin === 'subagent') return false
    // Match the stock tree: among blank placeholders only the selected one
    // is visible, so hidden blanks must not create an Ungrouped menu entry.
    return !summary.blank || id === mainId
  })
}

/** Selector order in Host registry order, with Ungrouped only when populated. */
export function workspaceOrder(workspaces, sessions, archivedIds = [], membership, mainId) {
  const ids = workspaceRows(workspaces)
    .map(workspace => workspace.workspaceId)
    .filter(validWorkspaceId)
  if (hasUngroupedSessions(workspaces, sessions, archivedIds, membership, mainId)) ids.push(UNGROUPED_VIEW)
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
    const available = new Set(order)
    for (let offset = 1; offset < previousOrder.length; offset++) {
      const after = previousOrder[oldIndex + offset]
      if (available.has(after)) return after
      const before = previousOrder[oldIndex - offset]
      if (available.has(before)) return before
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
export function reconcileWorkspaceView(state, workspaces, sessions, now = Date.now(), archivedIds = [], membership = sessionWorkspaceMap(workspaces)) {
  const mainId = currentMainSessionId(sessions)
  // A missing main session has already been checked. Avoid scanning again
  // through the default argument of hasUngroupedSessions.
  const order = workspaceOrder(workspaces, sessions, archivedIds, membership, mainId ?? null)
  const owner = mainId === undefined ? undefined : membership.get(mainId)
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
    else if (mainId !== undefined && (owner ?? UNGROUPED_VIEW) === pendingView) pendingView = undefined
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

/** Select the newest openable session, using ID as the stable tie-breaker. */
function mostRecent(ids, sessions, archivedIds, excluded) {
  const archived = new Set(asArray(archivedIds))
  let best
  let newest = -Infinity
  for (const id of asArray(ids)) {
    const summary = sessions?.byId?.[id]
    if (!summary || summary.blank || summary.origin === 'subagent' || archived.has(id) || excluded?.has(id)) continue
    const updated = Number(summary.updatedAt) || 0
    if (best === undefined || updated > newest || (updated === newest && id < best)) {
      best = id
      newest = updated
    }
  }
  return best
}

export function recentSessionForWorkspace(workspace, sessions, archivedIds = []) {
  if (!workspace || workspace.workspaceId === UNGROUPED_VIEW) return undefined
  return mostRecent(workspace.sessionIds, sessions, archivedIds)
}

export function recentUngroupedSession(workspaces, sessions, archivedIds = []) {
  return mostRecent(sessions?.ids, sessions, archivedIds, sessionWorkspaceMap(workspaces))
}

export function navigationTarget(view, { workspaces, sessions, archivedIds }) {
  if (view === UNGROUPED_VIEW) {
    const sessionId = recentUngroupedSession(workspaces, sessions, archivedIds)
    return sessionId ? { kind: 'session', sessionId } : null
  }
  const workspace = workspaceRows(workspaces).find(item => item.workspaceId === view)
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

/** One index per sidebar refresh. A later catalog cannot reuse stale ownership. */
export function createSearchResolver({ workspaces, sessions, t }, membership = sessionWorkspaceMap(workspaces)) {
  const labels = new Map()
  const titles = new Map()
  // One owner is stored as a bare string; only a genuine conflict allocates a Set.
  function add(index, key, owner) {
    if (typeof key !== 'string' || !key) return
    const current = index.get(key)
    if (current === undefined) index.set(key, owner)
    else if (current instanceof Set) current.add(owner)
    else if (current !== owner) index.set(key, new Set([current, owner]))
  }
  function addPath(path, owner) {
    if (typeof path !== 'string') return
    add(labels, path, owner)
    add(labels, path.split(/[\\/]/).filter(Boolean).pop(), owner)
  }
  for (const workspace of workspaceRows(workspaces)) {
    const id = workspace.workspaceId
    if (!validWorkspaceId(id)) continue
    add(labels, normalizeWorkspaceTitle(workspace, t), id)
    add(labels, workspace.title, id)
    addPath(workspace.path, id)
  }
  add(labels, t?.('workspace.ungrouped'), UNGROUPED_VIEW)
  for (const [id, summary] of Object.entries(sessions?.byId ?? {})) {
    const grouped = membership.has(id)
    if (!grouped) addPath(summary?.cwd, UNGROUPED_VIEW)
    const owner = grouped ? membership.get(id) : UNGROUPED_VIEW
    if (validWorkspaceId(owner) && !summary?.blank && typeof summary?.title === 'string') {
      add(titles, summary.title.trim(), owner)
    }
  }

  return texts => {
    const values = asArray(texts).filter(value => typeof value === 'string').map(value => value.trim())
    let candidates
    // A unique workspace subtitle still wins over a snippet title. Convert
    // only matched keys to Sets; a later conflicting text empties the result.
    for (const index of [labels, titles]) {
      for (const value of values) {
        const found = index.get(value)
        if (found === undefined) continue
        const matches = found instanceof Set ? found : new Set([found])
        candidates = candidates ? new Set([...candidates].filter(owner => matches.has(owner))) : matches
        if (!candidates.size) return undefined
      }
      if (candidates?.size === 1) return candidates.values().next().value
    }
    return undefined
  }
}

export function searchResultOwner(texts, catalog) {
  return createSearchResolver(catalog)(texts)
}
