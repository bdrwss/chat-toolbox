import { UNGROUPED_VIEW } from './workspace-model.js'

export function createWorkspaceActivity(win) {
  const listeners = new Set()
  const unread = new Map()
  const key = id => `chat-toolbox.workspace-unread.v1:${id}`
  let running = new Set()
  let previous = new Set()

  function hasUnread(id) {
    if (!unread.has(id)) {
      let saved = false
      try { saved = win?.localStorage?.getItem(key(id)) === '1' } catch { /* memory only */ }
      unread.set(id, saved)
    }
    return unread.get(id)
  }

  function setUnread(id, value) {
    if (hasUnread(id) === value) return
    unread.set(id, value)
    try {
      if (value) win?.localStorage?.setItem(key(id), '1')
      else win?.localStorage?.removeItem(key(id))
    } catch { /* Keep the in-memory state when storage is unavailable. */ }
  }

  function notify() {
    for (const listener of listeners) listener()
  }

  return {
    update(sessions, owners, archivedIds, visible) {
      const archived = new Set(Array.isArray(archivedIds) ? archivedIds : [])
      const next = new Set()
      running = new Set()
      let viewing
      for (const id of Array.isArray(sessions.ids) ? sessions.ids : []) {
        const row = sessions.byId?.[id]
        if (!row || row.origin === 'subagent' || archived.has(id)) continue
        const owner = owners.get(id) ?? UNGROUPED_VIEW
        if (visible && row.retainedBy?.mainView > 0) viewing = owner
        if (row.running === true) {
          next.add(id)
          running.add(owner)
        } else if (row.running === false && previous.has(id)) {
          setUnread(owner, true)
        }
      }
      previous = next
      if (viewing) setUnread(viewing, false)
      notify()
    },
    visit(id) {
      setUnread(id, false)
      notify()
    },
    snapshot: id => (running.has(id) ? 1 : 0) | (hasUnread(id) ? 2 : 0),
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    dispose: () => listeners.clear(),
  }
}
