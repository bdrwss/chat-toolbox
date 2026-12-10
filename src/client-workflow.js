/**
 * Client-side orchestration for message recall, zero-flicker session switching,
 * draft-preserving composer backfill, and cross-session undo.
 */

const SESSION_WAIT_TIMEOUT_MS = 6000
const SESSION_REFRESH_NUDGE_MS = 250
const WORKSPACE_UNARCHIVE_WAIT_MS = 3000
const TOAST_DURATION_MS = 2000

/**
 * Wait until `sessionId` appears in the client Session catalog so `uiWorkspace.openSession`
 * never throws `sessions.retain: unknown session`.
 */
export function waitForSessionInList(sessions, sessionId, options = {}) {
  const timeoutMs = options.timeoutMs ?? SESSION_WAIT_TIMEOUT_MS
  const nudgeMs = options.nudgeMs ?? SESSION_REFRESH_NUDGE_MS
  const hasSession = () => Boolean(sessions?.list?.getSnapshot?.()?.byId?.[sessionId])
  if (hasSession()) return Promise.resolve(true)
  if (typeof sessions?.list?.subscribe !== 'function') return Promise.resolve(false)

  return new Promise((resolve) => {
    let settled = false
    let unsubscribe = () => {}
    let timeoutTimer = null
    let nudgeTimer = null

    const finish = (found) => {
      if (settled) return
      settled = true
      if (timeoutTimer !== null) clearTimeout(timeoutTimer)
      if (nudgeTimer !== null) clearTimeout(nudgeTimer)
      unsubscribe()
      resolve(found)
    }

    unsubscribe = sessions.list.subscribe(() => {
      if (hasSession()) finish(true)
    })

    if (hasSession()) {
      finish(true)
      return
    }

    if (typeof sessions.refresh === 'function') {
      nudgeTimer = setTimeout(() => {
        if (settled || hasSession()) return
        void Promise.resolve(sessions.refresh()).then(() => {
          if (hasSession()) finish(true)
        }, () => {})
      }, nudgeMs)
    }

    timeoutTimer = setTimeout(() => {
      finish(hasSession())
    }, timeoutMs)
  })
}

/**
 * Wait briefly until `sessionId` is no longer listed in `workspaces.list.archivedSessionIds`,
 * so `openSession` is not immediately cleared by `clearArchivedCurrent`.
 */
export function waitForSessionUnarchived(workspaces, sessionId, timeoutMs = WORKSPACE_UNARCHIVE_WAIT_MS) {
  const isUnarchived = () => {
    const archived = workspaces?.list?.getSnapshot?.()?.archivedSessionIds
    return !Array.isArray(archived) || !archived.includes(sessionId)
  }
  if (isUnarchived()) return Promise.resolve(true)
  if (typeof workspaces?.list?.subscribe !== 'function') return Promise.resolve(true)

  return new Promise((resolve) => {
    let settled = false
    let unsubscribe = () => {}
    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      unsubscribe()
      resolve(isUnarchived())
    }, timeoutMs)

    unsubscribe = workspaces.list.subscribe(() => {
      if (isUnarchived() && !settled) {
        settled = true
        clearTimeout(timer)
        unsubscribe()
        resolve(true)
      }
    })
    if (isUnarchived() && !settled) {
      settled = true
      clearTimeout(timer)
      unsubscribe()
      resolve(true)
    }
  })
}

function scheduleComposerFocus(facade) {
  if (typeof facade?.focus !== 'function') return
  try { facade.focus() } catch { /* ignore focus errors */ }
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        try { facade.focus() } catch { /* ignore late focus errors */ }
      })
    })
  } else {
    setTimeout(() => {
      try { facade.focus() } catch { /* ignore late focus errors */ }
    }, 0)
  }
}

/**
 * Read the current composer draft snapshot of a retained session without mutating it.
 */
export function readSessionDraft(sessions, conversation, sessionId) {
  try {
    const actx = sessions?.scope?.(sessionId)
    if (!actx || !conversation?.input?.for) return { text: '', attachmentCount: 0, hasContent: false }
    const facade = conversation.input.for(actx)
    const state = facade?.state?.getSnapshot?.()
    if (!state) return { text: '', attachmentCount: 0, hasContent: false }
    const text = typeof state.draft === 'string' ? state.draft : ''
    const attachmentCount = Array.isArray(state.attachmentIds) ? state.attachmentIds.length : 0
    const hasContent = text.trim() !== '' || attachmentCount > 0
    return { text, attachmentCount, hasContent }
  } catch {
    return { text: '', attachmentCount: 0, hasContent: false }
  }
}

/**
 * Write or preserve composer draft text on `targetSessionId`.
 * Returns `'filled'`, `'preserved'`, `'empty'`, or `'unavailable'`.
 */
const IMAGE_MEDIA_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif'])

function base64ToBytes(data) {
  const binary = atob(data)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return bytes
}

/**
 * Convert Host-loaded recalled attachments (base64 payloads, original order) into browser Files.
 * Entries the Host could not read are skipped; the caller reports them through the toast.
 */
export function recalledAttachmentsToFiles(recalledAttachments) {
  const list = Array.isArray(recalledAttachments) ? recalledAttachments : []
  const files = []
  for (const item of list) {
    if (!item || item.error || typeof item.data !== 'string') continue
    try {
      const bytes = base64ToBytes(item.data)
      if (item.type === 'image') {
        const mediaType = IMAGE_MEDIA_TYPES.has(item.mediaType) ? item.mediaType : 'image/png'
        const ext = mediaType.split('/')[1] === 'jpeg' ? 'jpg' : mediaType.split('/')[1]
        files.push(new File([bytes], item.name || `image.${ext}`, { type: mediaType }))
      } else {
        // Empty MIME keeps the composer from reclassifying a non-image file as an image draft.
        files.push(new File([bytes], item.name || 'file', { type: '' }))
      }
    } catch {
      // Undecodable payload: skip, counted as unrestored.
    }
  }
  return files
}

/** Number of recalled attachments that carry restorable bytes. */
export function countRestorableAttachments(recalledAttachments) {
  return Array.isArray(recalledAttachments)
    ? recalledAttachments.filter(item => item && !item.error && typeof item.data === 'string').length
    : 0
}

/**
 * Register recalled attachments as composer drafts of `targetSessionId`, in original order,
 * using the same intake path as a drop/paste (createDrafts + addAttachments).
 * @returns number of attachments placed into the composer.
 */
export function restoreDraftAttachments(sessions, conversation, targetSessionId, facade, recalledAttachments) {
  const files = recalledAttachmentsToFiles(recalledAttachments)
  if (files.length === 0) return 0
  if (!facade || typeof facade.addAttachments !== 'function' || typeof conversation?.createDrafts !== 'function') return 0
  try {
    const ordinary = sessions?.binding?.(targetSessionId)?.session?.getSnapshot?.()?.subagent === null
    const drafts = conversation.createDrafts(targetSessionId, files, ordinary)
    const ids = drafts.map(draft => draft.id)
    if (facade.addAttachments(ids)) return ids.length
    conversation.releaseDraftAttachments?.(drafts)
  } catch {
    // Fall through: attachments not restored.
  }
  return 0
}

export function applyComposerBackfill(sessions, conversation, targetSessionId, recalledText, options = {}) {
  const { force = false, preservedOriginalDraft = '', preservedAttachmentCount = 0, recalledAttachments = [] } = options
  const hasRecalledAttachments = countRestorableAttachments(recalledAttachments) > 0
  const hasRecalledText = typeof recalledText === 'string' && recalledText !== ''
  const hasPreservedText = typeof preservedOriginalDraft === 'string' && preservedOriginalDraft.trim() !== ''
  const hasPreservedContent = hasPreservedText || preservedAttachmentCount > 0

  try {
    const actx = sessions?.scope?.(targetSessionId)
    const facade = actx && conversation?.input?.for ? conversation.input.for(actx) : null
    const binding = sessions?.binding?.(targetSessionId)

    // When the original session already had an unsent draft (text or attachments) and we are not
    // forcing replacement, preserve any text and offer an explicit Replace button instead of overwriting.
    if (!force && hasPreservedContent) {
      if (hasPreservedText) {
        if (facade && typeof facade.setDraft === 'function') {
          const current = facade.state?.getSnapshot?.()
          if (!current || (current.draft === '' && (current.attachmentIds?.length ?? 0) === 0)) {
            facade.setDraft(preservedOriginalDraft)
          }
        } else if (binding && typeof conversation?.input?.requestDraftInitialization === 'function') {
          conversation.input.requestDraftInitialization(binding, {
            prompt: preservedOriginalDraft,
            whenDraftExists: 'keep',
          })
        }
      }
      return (hasRecalledText || hasRecalledAttachments) ? 'preserved' : 'empty'
    }

    if (!hasRecalledText && !hasRecalledAttachments) return 'empty'

    if (facade && typeof facade.setDraft === 'function') {
      const current = facade.state?.getSnapshot?.()
      const currentHasContent = current
        && ((typeof current.draft === 'string' && current.draft.trim() !== '')
          || (Array.isArray(current.attachmentIds) && current.attachmentIds.length > 0))
      if (!force && currentHasContent) {
        return 'preserved'
      }
      if (force && Array.isArray(current?.attachmentIds) && typeof facade.removeAttachment === 'function') {
        // Replace means replace everything: drop current draft attachments before restoring the recalled ones.
        for (const id of current.attachmentIds) {
          if (facade.removeAttachment(id)) conversation?.releaseDraftAttachment?.(id)
        }
      }
      facade.setDraft(hasRecalledText ? recalledText : '')
      const restored = restoreDraftAttachments(sessions, conversation, targetSessionId, facade, recalledAttachments)
      if (options.report && typeof options.report === 'object') options.report.restoredAttachmentCount = restored
      scheduleComposerFocus(facade)
      return 'filled'
    }

    if (binding && typeof conversation?.input?.requestDraftInitialization === 'function') {
      const outcome = conversation.input.requestDraftInitialization(binding, {
        prompt: recalledText,
        whenDraftExists: force ? 'replace' : 'keep',
      })
      if (outcome === 'applied') return 'filled'
      if (outcome === 'preserved') return 'preserved'
    }
    return 'unavailable'
  } catch {
    return 'unavailable'
  }
}

/**
 * Attachments the user must still re-add by hand. Filled: original count minus restored.
 * Preserved: the Replace button will restore them, so only unreadable ones count.
 * Older Hosts without `recalledAttachments` keep the original count behaviour.
 */
export function unrestoredAttachmentCount(value, draftStatus, report) {
  const total = value?.attachmentCount ?? 0
  if (!Array.isArray(value?.recalledAttachments)) return total
  if (draftStatus === 'filled') return Math.max(0, total - (report?.restoredAttachmentCount ?? 0))
  if (draftStatus === 'preserved') return Math.max(0, total - countRestorableAttachments(value.recalledAttachments))
  return total
}

export function mapRecallErrorKey(error) {
  const code = typeof error?.code === 'string' ? error.code : ''
  switch (code) {
    case 'chatToolbox/busy': return 'error.busy'
    case 'chatToolbox/forbidden': return 'error.forbidden'
    case 'chatToolbox/subagent-unsupported': return 'error.subagentUnsupported'
    case 'chatToolbox/target-not-found':
    case 'chatToolbox/not-found': return 'error.targetNotFound'
    case 'chatToolbox/invalid-target': return 'error.invalidTarget'
    case 'chatToolbox/undo-failed': return 'error.undoFailed'
    default: return 'error.failed'
  }
}

/**
 * Create the root-scoped client recall controller managing busy state,
 * cross-session Undo Toast, draft replacement, and new-message undo expiry.
 */
export function createRecallController({ remote, sessions, workspaces, uiWorkspace, conversation }) {
  let toastSeq = 0
  let undoWatcherCleanup = null
  const listeners = new Set()

  let state = {
    busySessionId: null,
    busyTargetKey: null,
    undoing: false,
    purging: false,
    toast: null,
    pendingUndo: null,
  }

  const notify = () => {
    for (const listener of [...listeners]) {
      try { listener() } catch { /* ignore subscriber error */ }
    }
  }

  const setState = (patch) => {
    state = { ...state, ...patch }
    notify()
  }

  const clearUndoWatcher = () => {
    if (undoWatcherCleanup !== null) {
      const cleanup = undoWatcherCleanup
      undoWatcherCleanup = null
      try { cleanup() } catch { /* ignore cleanup error */ }
    }
  }

  const clearUndoOffer = () => {
    clearUndoWatcher()
    if (state.pendingUndo === null && !state.toast?.canUndo) return
    setState({
      pendingUndo: null,
      toast: state.toast
        ? { ...state.toast, canUndo: false }
        : null,
    })
  }

  /**
   * Watch the newly opened replacement session; as soon as the user sends a new
   * message in it, expire the Undo offer so they cannot accidentally discard new work.
   * Ignores historical events at or below `boundarySeq` so async fork hydration never
   * prematurely expires Undo.
   */
  const watchReplacementForNewInput = (newSessionId, boundarySeq = null) => {
    clearUndoWatcher()
    const cleanups = []
    const binding = sessions?.binding?.(newSessionId)
    const minNewSeq = typeof boundarySeq === 'number' && Number.isSafeInteger(boundarySeq) ? boundarySeq : -1
    if (binding?.session?.subscribe) {
      const initialRunning = Boolean(binding.session.getSnapshot?.()?.running)
      const initialPendingCount = binding.session.getSnapshot?.()?.pendingSubmissions?.length ?? 0
      cleanups.push(binding.session.subscribe(() => {
        const snap = binding.session.getSnapshot?.()
        if (!snap) return
        if ((!initialRunning && snap.running) || (snap.pendingSubmissions?.length ?? 0) > initialPendingCount) {
          clearUndoOffer()
        }
      }))
    }
    if (binding?.eventSource?.subscribe) {
      cleanups.push(binding.eventSource.subscribe(() => {
        const change = binding.eventSource.getSnapshot?.()?.change
        if (change?.kind !== 'append') return
        const hasNewUserMsg = change.entries?.some((entry) => {
          const event = entry?.event
          if (!event || event.type !== 'user/message' || event.surfaceOp === 'replace') return false
          if (event.data?.source?.kind !== 'user') return false
          if (typeof event.seq === 'number' && event.seq <= minNewSeq) return false
          return true
        })
        if (hasNewUserMsg) clearUndoOffer()
      }))
    }
    if (cleanups.length > 0) {
      undoWatcherCleanup = () => {
        for (const fn of cleanups) fn()
      }
    }
  }

  const showToast = (payload) => {
    toastSeq += 1
    setState({
      toast: {
        id: toastSeq,
        ...payload,
      },
    })
  }

  const dismissToast = () => {
    if (state.undoing) return
    clearUndoWatcher()
    setState({
      toast: null,
      pendingUndo: null,
    })
  }

  const replaceDraftFromToast = () => {
    const toast = state.toast
    const pendingAttachments = Array.isArray(toast?.pendingAttachments) ? toast.pendingAttachments : []
    if (!toast || (!toast.pendingDraftText && pendingAttachments.length === 0) || !toast.targetSessionId) return
    if (!sessions?.scope?.(toast.targetSessionId) && sessions?.list?.getSnapshot?.()?.byId?.[toast.targetSessionId]) {
      try { uiWorkspace.openSession(toast.targetSessionId) } catch { /* fall through to unavailable */ }
    }
    const result = applyComposerBackfill(
      sessions,
      conversation,
      toast.targetSessionId,
      toast.pendingDraftText,
      { force: true, recalledAttachments: pendingAttachments },
    )
    if (result === 'filled') {
      setState({
        toast: {
          ...toast,
          draftStatus: 'filled',
          pendingDraftText: '',
          pendingAttachments: [],
        },
      })
    } else {
      setState({
        toast: {
          ...toast,
          pendingDraftText: '',
          pendingAttachments: [],
        },
      })
    }
  }

  const executeRecall = async (sessionId, request, targetKey) => {
    if (!sessionId || state.busySessionId !== null || state.undoing) return false

    // Capture any existing unsent draft BEFORE calling Host / switching sessions.
    const existingDraft = readSessionDraft(sessions, conversation, sessionId)

    setState({
      busySessionId: sessionId,
      busyTargetKey: targetKey,
    })

    try {
      const response = await remote.recall({ sessionId, ...request })
      if (!response?.ok) {
        showToast({
          tone: 'error',
          kind: 'error',
          errorKey: mapRecallErrorKey(response?.error),
          canUndo: false,
          durationMs: TOAST_DURATION_MS,
        })
        return false
      }

      const value = response.value

      // Case 1: In-place pending inbox removal.
      if (value.mode === 'pending') {
        clearUndoWatcher()
        const pendingReport = {}
        const draftStatus = applyComposerBackfill(
          sessions,
          conversation,
          sessionId,
          value.recalledText,
          { force: false, recalledAttachments: value.recalledAttachments, report: pendingReport },
        )
        showToast({
          tone: 'success',
          kind: 'pending-recalled',
          targetSessionId: sessionId,
          recalledText: value.recalledText,
          draftStatus,
          pendingDraftText: draftStatus === 'preserved' ? value.recalledText : '',
          pendingAttachments: draftStatus === 'preserved' ? (value.recalledAttachments ?? []) : [],
          attachmentCount: unrestoredAttachmentCount(value, draftStatus, pendingReport),
          hadToolCalls: false,
          removedMessageCount: value.removedMessageCount ?? 1,
          archiveWarning: false,
          canUndo: false,
          durationMs: TOAST_DURATION_MS,
        })
        setState({ pendingUndo: null })
        return true
      }

      // Case 2: Seamless session replacement.
      const newSessionId = value.newSessionId
      if (!newSessionId) {
        showToast({
          tone: 'error',
          kind: 'error',
          errorKey: 'error.failed',
          canUndo: false,
          durationMs: TOAST_DURATION_MS,
        })
        return false
      }

      // Wait for the new session to appear in the client Session catalog before calling openSession.
      const catalogReady = await waitForSessionInList(sessions, newSessionId)
      if (!catalogReady) {
        showToast({
          tone: 'error',
          kind: 'error',
          errorKey: 'error.sessionUnavailable',
          canUndo: false,
          durationMs: TOAST_DURATION_MS,
        })
        return false
      }

      // Switch main view FIRST so archiving the original session never flashes an empty screen.
      uiWorkspace.openSession(newSessionId)

      const replaceReport = {}
      const draftStatus = applyComposerBackfill(
        sessions,
        conversation,
        newSessionId,
        value.recalledText,
        {
          force: false,
          preservedOriginalDraft: existingDraft.hasContent ? existingDraft.text : '',
          preservedAttachmentCount: existingDraft.attachmentCount ?? 0,
          recalledAttachments: value.recalledAttachments,
          report: replaceReport,
        },
      )

      // Now archive the original session cleanly on Host.
      let archiveWarning = false
      try {
        const archiveRes = await remote.finalizeArchive({ sessionId: value.originalSessionId })
        if (!archiveRes?.ok) archiveWarning = true
      } catch {
        archiveWarning = true
      }

      const undoRecord = {
        originalSessionId: value.originalSessionId,
        newSessionId,
        restorePinned: Boolean(value.wasPinned),
      }
      setState({ pendingUndo: undoRecord })
      watchReplacementForNewInput(newSessionId, value.boundarySeq ?? null)

      const hadToolCalls = Boolean(value.hadToolCalls)
      const lostDraftAttachmentCount = existingDraft.attachmentCount ?? 0
      showToast({
        tone: (archiveWarning || hadToolCalls) ? 'warning' : 'success',
        kind: 'replaced-recalled',
        targetSessionId: newSessionId,
        recalledText: value.recalledText,
        draftStatus,
        pendingDraftText: draftStatus === 'preserved' ? value.recalledText : '',
        pendingAttachments: draftStatus === 'preserved' ? (value.recalledAttachments ?? []) : [],
        attachmentCount: unrestoredAttachmentCount(value, draftStatus, replaceReport),
        lostDraftAttachmentCount,
        hadToolCalls,
        removedMessageCount: value.removedMessageCount ?? 1,
        cleanedCount: value.cleanedCount ?? 0,
        untracked: value.untracked ?? null,
        archiveWarning,
        canUndo: true,
        durationMs: TOAST_DURATION_MS,
      })
      return true
    } catch (error) {
      showToast({
        tone: 'error',
        kind: 'error',
        errorKey: mapRecallErrorKey(error),
        canUndo: false,
        durationMs: TOAST_DURATION_MS,
      })
      return false
    } finally {
      setState({
        busySessionId: null,
        busyTargetKey: null,
      })
    }
  }

  const undoRecall = async () => {
    const pendingUndo = state.pendingUndo
    if (!pendingUndo || state.undoing || state.busySessionId !== null) return false

    clearUndoWatcher()
    setState({ undoing: true })
    try {
      const response = await remote.undoRecall({
        originalSessionId: pendingUndo.originalSessionId,
        newSessionId: pendingUndo.newSessionId,
        restorePinned: pendingUndo.restorePinned,
      })
      if (!response?.ok) {
        showToast({
          tone: 'error',
          kind: 'error',
          errorKey: mapRecallErrorKey(response?.error),
          canUndo: false,
          durationMs: TOAST_DURATION_MS,
        })
        setState({ pendingUndo: null })
        return false
      }

      const [listed] = await Promise.all([
        waitForSessionInList(sessions, pendingUndo.originalSessionId),
        waitForSessionUnarchived(workspaces, pendingUndo.originalSessionId),
      ])
      if (!listed) {
        showToast({
          tone: 'error',
          kind: 'error',
          errorKey: 'error.undoFailed',
          canUndo: false,
          durationMs: TOAST_DURATION_MS,
        })
        setState({ pendingUndo: null })
        return false
      }

      uiWorkspace.openSession(pendingUndo.originalSessionId)

      try {
        await remote.archiveChild({ sessionId: pendingUndo.newSessionId })
      } catch {
        // Best-effort cleanup of the temporary replacement session.
      }

      setState({ pendingUndo: null })
      showToast({
        tone: 'success',
        kind: 'restored',
        canUndo: false,
        durationMs: TOAST_DURATION_MS,
      })
      return true
    } catch (error) {
      showToast({
        tone: 'error',
        kind: 'error',
        errorKey: mapRecallErrorKey(error),
        canUndo: false,
        durationMs: TOAST_DURATION_MS,
      })
      setState({ pendingUndo: null })
      return false
    } finally {
      setState({ undoing: false })
    }
  }

  /**
   * Delete the untracked files the recall toast is listing (created files the
   * automatic rollback could not remove). The Toast's cleanup button calls this;
   * the removed paths drop out of the toast and the count folds into its note.
   */
  const purgeResidues = async () => {
    const toast = state.toast
    const sessionId = toast?.targetSessionId
    const paths = Array.isArray(toast?.untracked?.created)
      ? toast.untracked.created.filter(path => typeof path === 'string' && path !== '')
      : []
    if (paths.length === 0 || state.purging || state.undoing || !sessionId) return false
    setState({ purging: true })
    try {
      const response = await remote.purgeResidues({ sessionId, paths })
      const removed = Array.isArray(response?.value?.removed) ? response.value.removed : []
      const removedSet = new Set(removed)
      const current = state.toast
      setState({
        purging: false,
        toast: current
          ? {
            ...current,
            purgedCount: (current.purgedCount ?? 0) + removedSet.size,
            untracked: {
              ...(current.untracked ?? { created: [], modified: [], deleted: [] }),
              created: (current.untracked?.created ?? []).filter(path => !removedSet.has(path)),
            },
          }
          : null,
      })
      return removedSet.size > 0
    } catch {
      setState({ purging: false })
      return false
    }
  }

  const dispose = () => {
    clearUndoWatcher()
    listeners.clear()
  }

  return {
    store: {
      getSnapshot: () => state,
      subscribe(listener) {
        listeners.add(listener)
        return () => { listeners.delete(listener) }
      },
    },
    recallMessage: (sessionId, seq) => executeRecall(sessionId, { targetSeq: seq }, `seq:${seq}`),
    recallPending: (sessionId, itemId) => executeRecall(sessionId, { itemId }, `item:${itemId}`),
    recallLatest: (sessionId) => executeRecall(sessionId, { latest: true }, 'latest'),
    undoRecall,
    replaceDraftFromToast,
    purgeResidues,
    dismissToast,
    dispose,
  }
}
