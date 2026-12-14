/**
 * Client-side orchestration for message recall, zero-flicker session switching,
 * draft-preserving composer backfill, and cross-session undo.
 */

const SESSION_WAIT_TIMEOUT_MS = 6000
const SESSION_REFRESH_NUDGE_MS = 250
const WORKSPACE_UNARCHIVE_WAIT_MS = 3000
const TOAST_DURATION_MS = 2000

/** A catalog may deliver a snapshot synchronously while subscribing. */
function waitForSnapshot(source, ready, { timeoutMs, nudgeMs, refresh, signal }) {
  if (signal?.aborted) return Promise.resolve(false)
  return new Promise(resolve => {
    let settled = false
    let unsubscribe, timeout, nudge
    const finish = found => {
      if (settled) return
      settled = true
      clearTimeout(timeout)
      clearTimeout(nudge)
      signal?.removeEventListener('abort', cancel)
      try { unsubscribe?.() } catch { /* The source may already be disposed. */ }
      resolve(found)
    }
    const cancel = () => finish(false)
    const check = () => {
      if (settled) return
      try { if (ready()) finish(true) } catch { cancel() }
    }
    check()
    if (settled) return
    if (typeof source?.subscribe !== 'function' || signal?.aborted) return cancel()
    signal?.addEventListener('abort', cancel, { once: true })
    try { unsubscribe = source.subscribe(check) } catch { return cancel() }
    if (settled) return unsubscribe?.()
    check()
    if (settled) return
    timeout = setTimeout(() => { check(); cancel() }, timeoutMs)
    if (refresh) nudge = setTimeout(() => {
      if (!settled) void Promise.resolve().then(refresh).then(check, () => {})
    }, nudgeMs)
  })
}

/** Wait for a known session before attempting to retain it. */
export function waitForSessionInList(sessions, sessionId, options = {}) {
  return waitForSnapshot(sessions?.list, () => Boolean(sessions?.list?.getSnapshot?.()?.byId?.[sessionId]), {
    timeoutMs: options.timeoutMs ?? SESSION_WAIT_TIMEOUT_MS,
    nudgeMs: options.nudgeMs ?? SESSION_REFRESH_NUDGE_MS,
    refresh: typeof sessions?.refresh === 'function' ? () => sessions.refresh() : undefined,
    signal: options.signal,
  })
}

/** A stale archive flag can immediately clear a newly opened selection. */
export function waitForSessionUnarchived(workspaces, sessionId, timeoutMs = WORKSPACE_UNARCHIVE_WAIT_MS, signal) {
  const list = workspaces?.list
  if (typeof list?.subscribe !== 'function') return Promise.resolve(true)
  return waitForSnapshot(list, () => {
    const archived = list.getSnapshot?.()?.archivedSessionIds
    return !Array.isArray(archived) || !archived.includes(sessionId)
  }, { timeoutMs, signal })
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
export function readSessionDraft(sessions, conversation, sessionId, fallback = { text: '', attachmentCount: 0, hasContent: false }) {
  try {
    const actx = sessions?.scope?.(sessionId)
    if (!actx || !conversation?.input?.for) return fallback
    const facade = conversation.input.for(actx)
    const state = facade?.state?.getSnapshot?.()
    if (!state) return fallback
    const text = typeof state.draft === 'string' ? state.draft : ''
    const attachmentCount = Array.isArray(state.attachmentIds) ? state.attachmentIds.length : 0
    const hasContent = text.trim() !== '' || attachmentCount > 0
    return { text, attachmentCount, hasContent }
  } catch {
    return fallback
  }
}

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
  let drafts
  try {
    const ordinary = sessions?.binding?.(targetSessionId)?.session?.getSnapshot?.()?.subagent === null
    drafts = conversation.createDrafts(targetSessionId, files, ordinary)
    const ids = drafts.map(draft => draft.id)
    if (facade.addAttachments(ids)) return ids.length
  } catch { /* The composer may have been detached. */ }
  if (drafts) {
    try { conversation.releaseDraftAttachments?.(drafts) } catch { /* Best effort. */ }
  }
  return 0
}

/** Return 'filled', 'preserved', 'empty' or 'unavailable' for the target composer. */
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
        for (const id of [...current.attachmentIds]) {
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
  const lifetime = new AbortController()
  const { signal } = lifetime
  let toastSeq = 0
  let undoWatcherCleanup = null
  let appliedUndo = null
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
    if (signal.aborted) return
    state = { ...state, ...patch }
    notify()
  }

  const clearUndoWatcher = () => {
    appliedUndo = null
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
    const binding = sessions?.binding?.(newSessionId)
    const minNewSeq = Number.isSafeInteger(boundarySeq) ? boundarySeq : -1
    const cleanups = []
    const cleanup = () => {
      for (const fn of cleanups) {
        try { fn() } catch { /* Continue unsubscribing the other source. */ }
      }
    }
    undoWatcherCleanup = cleanup
    function watch(source, hasInput) {
      if (!source?.subscribe || undoWatcherCleanup !== cleanup) return
      const check = () => {
        if (undoWatcherCleanup === cleanup && hasInput(source.getSnapshot?.())) clearUndoOffer()
      }
      // A new message can already be in the snapshot by the time openSession resolves.
      check()
      if (undoWatcherCleanup !== cleanup) return
      const stop = source.subscribe(check)
      if (undoWatcherCleanup === cleanup) cleanups.push(stop)
      else stop?.()
    }
    watch(binding?.session, snap => snap?.running || snap?.pendingSubmissions?.length)
    watch(binding?.eventSource, snap => snap?.change?.kind === 'append' && snap.change.entries?.some(({ event }) =>
      event?.type === 'user/message' && event.surfaceOp !== 'replace' && event.data?.source?.kind === 'user'
      && !(typeof event.seq === 'number' && event.seq <= minNewSeq)))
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

  function showFailure(errorKey, canUndo = false) {
    showToast({ tone: 'error', kind: 'error', errorKey, canUndo, durationMs: TOAST_DURATION_MS })
    return false
  }

  const dismissToast = () => {
    if (state.undoing || state.purging) return
    clearUndoWatcher()
    setState({
      toast: null,
      pendingUndo: null,
    })
  }

  const replaceDraftFromToast = async () => {
    if (signal.aborted || state.busySessionId !== null || state.undoing || state.purging) return
    const toast = state.toast
    const pendingAttachments = Array.isArray(toast?.pendingAttachments) ? toast.pendingAttachments : []
    if (!toast || (!toast.pendingDraftText && pendingAttachments.length === 0) || !toast.targetSessionId) return
    if (!sessions?.scope?.(toast.targetSessionId) && sessions?.list?.getSnapshot?.()?.byId?.[toast.targetSessionId]) {
      try { if (await uiWorkspace.openSession(toast.targetSessionId) === false) return } catch { return }
      if (signal.aborted || state.toast !== toast || state.busySessionId !== null || state.undoing || state.purging) return
      // A newly attached composer can already contain input typed during navigation.
      if (readSessionDraft(sessions, conversation, toast.targetSessionId).hasContent) return
    }
    const report = {}
    const result = applyComposerBackfill(
      sessions,
      conversation,
      toast.targetSessionId,
      toast.pendingDraftText,
      { force: true, recalledAttachments: pendingAttachments, report },
    )
    if (result === 'filled' && state.toast?.id === toast.id) {
      const lost = countRestorableAttachments(pendingAttachments) - (report.restoredAttachmentCount ?? 0)
      setState({ toast: { ...state.toast, draftStatus: 'filled', pendingDraftText: '', pendingAttachments: [],
        attachmentCount: (toast.attachmentCount ?? 0) + Math.max(0, lost) } })
    }
  }

  const executeRecall = async (sessionId, request, targetKey) => {
    if (signal.aborted || !sessionId || state.busySessionId !== null || state.undoing || state.purging) return false
    clearUndoOffer()

    // Capture any existing unsent draft BEFORE calling Host / switching sessions.
    const initialDraft = readSessionDraft(sessions, conversation, sessionId)

    setState({
      busySessionId: sessionId,
      busyTargetKey: targetKey,
    })

    try {
      const response = await remote.recall({ sessionId, ...request })
      if (signal.aborted) return false
      if (!response?.ok) return showFailure(mapRecallErrorKey(response?.error))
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
      if (!newSessionId) return showFailure('error.failed')
      const ready = await waitForSessionInList(sessions, newSessionId, { signal })
      if (signal.aborted) return false
      // The Host may have restored files already. Keep undo available when
      // navigation fails, without archiving the visible original.
      const existingDraft = readSessionDraft(sessions, conversation, sessionId, initialDraft)
      let opened = false
      if (ready) {
        try { opened = await uiWorkspace.openSession(newSessionId) !== false } catch { /* Offer undo below. */ }
      }
      if (signal.aborted) return false
      const undoRecord = {
        originalSessionId: value.originalSessionId,
        newSessionId,
        restorePinned: Boolean(value.wasPinned),
        ...(value.requiresFileUndo === true && { requiresFileUndo: true }),
      }
      setState({ pendingUndo: undoRecord, toast: null })
      watchReplacementForNewInput(newSessionId, value.boundarySeq ?? null)
      if (!opened) return showFailure('error.sessionUnavailable', state.pendingUndo === undoRecord)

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

      let archiveWarning = false
      try {
        const archiveRes = await remote.finalizeArchive({ sessionId: value.originalSessionId })
        archiveWarning = !archiveRes?.ok
      } catch { archiveWarning = true }
      if (signal.aborted) return false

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
        canUndo: state.pendingUndo === undoRecord,
        durationMs: TOAST_DURATION_MS,
      })
      return true
    } catch (error) {
      return showFailure(mapRecallErrorKey(error), state.pendingUndo !== null)
    } finally {
      setState({ busySessionId: null, busyTargetKey: null })
    }
  }

  // Version restore only changes the visible session. Never replay file undo or
  // archive the outgoing branch, even if an earlier recall still offers Undo.
  const openVersionSession = async (id, requestSignal) => {
    if (!id || signal.aborted || requestSignal?.aborted) return false
    const active = requestSignal ? AbortSignal.any([signal, requestSignal]) : signal
    const [listed, visible] = await Promise.all([
      waitForSessionInList(sessions, id, { signal: active }),
      waitForSessionUnarchived(workspaces, id, undefined, active),
    ])
    if (!listed || !visible || active.aborted || state.busySessionId !== null || state.undoing || state.purging) return false
    if (await uiWorkspace.openSession(id) === false) return false
    dismissToast()
    return true
  }

  const undoRecall = async () => {
    const pendingUndo = state.pendingUndo
    if (signal.aborted || !pendingUndo || state.undoing || state.purging || state.busySessionId !== null) return false
    const current = () => !signal.aborted && state.pendingUndo === pendingUndo
    setState({ undoing: true })
    try {
      // A successful Host call consumes the file data. If opening the session
      // fails afterwards, retry navigation alone for this exact undo offer.
      if (appliedUndo !== pendingUndo) {
        const response = await remote.undoRecall({ ...pendingUndo })
        if (!current()) return false
        if (!response?.ok) return showFailure(mapRecallErrorKey(response?.error), true)
        appliedUndo = pendingUndo
      }
      const id = pendingUndo.originalSessionId
      const [listed, visible] = await Promise.all([
        waitForSessionInList(sessions, id, { signal }),
        waitForSessionUnarchived(workspaces, id, undefined, signal),
      ])
      if (!current()) return false
      if (!listed || !visible || await uiWorkspace.openSession(id) === false) return showFailure('error.undoFailed', current())
      if (!current()) return false
      clearUndoWatcher()
      setState({ pendingUndo: null })
      try {
        await remote.archiveChild({ sessionId: pendingUndo.newSessionId })
      } catch { /* Best-effort cleanup of the temporary replacement session. */ }
      showToast({ tone: 'success', kind: 'restored', canUndo: false, durationMs: TOAST_DURATION_MS })
      return true
    } catch {
      return showFailure('error.undoFailed', current())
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
    if (signal.aborted || !paths.length || state.busySessionId !== null || state.purging || state.undoing || !sessionId) return false
    setState({ purging: true })
    try {
      const response = await remote.purgeResidues({ sessionId, paths })
      if (!response?.ok || state.toast?.id !== toast.id || signal.aborted) return false
      const removed = new Set(response.value?.removed ?? [])
      const created = paths.filter(path => !removed.has(path))
      const current = state.toast
      setState({ toast: {
        ...current,
        purgedCount: (current.purgedCount ?? 0) + paths.length - created.length,
        untracked: { ...current.untracked, created },
      } })
      return created.length < paths.length
    } catch {
      return false
    } finally {
      setState({ purging: false })
    }
  }

  const dispose = () => {
    lifetime.abort()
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
    openVersionSession,
    replaceDraftFromToast,
    purgeResidues,
    dismissToast,
    dispose,
  }
}
