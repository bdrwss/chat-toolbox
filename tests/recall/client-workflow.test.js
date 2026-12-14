import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createRecallController,
  waitForSessionInList,
} from '../../src/recall/client-workflow.js'

function createObservable(initial) {
  let value = initial
  const listeners = new Set()
  return {
    getSnapshot: () => value,
    set(next) {
      value = next
      for (const fn of [...listeners]) fn()
    },
    subscribe(fn) {
      listeners.add(fn)
      return () => { listeners.delete(fn) }
    },
  }
}

/** One successful replacement reply; each case supplies only its own differences. */
function replacedRecall(value = {}) {
  return {
    ok: true,
    value: {
      mode: 'replaced',
      originalSessionId: 's-1',
      newSessionId: 's-2',
      strategy: 'fork',
      recalledText: 'Prompt',
      attachmentCount: 0,
      hadToolCalls: false,
      removedMessageCount: 1,
      ...value,
    },
  }
}

/** Publish the replacement in the catalog; callers keep their own timing. */
function showReplacement(sessionsList) {
  sessionsList.set({
    ids: ['s-1', 's-2'],
    byId: { 's-1': { id: 's-1' }, 's-2': { id: 's-2' } },
  })
}

function createHarness(options = {}) {
  const log = []
  const sessionsList = createObservable({
    ids: ['s-1'],
    byId: { 's-1': { id: 's-1' } },
  })
  const workspacesList = createObservable({
    items: [{ workspaceId: 'ws-1', sessionIds: ['s-1'] }],
    archivedSessionIds: [],
    pinnedSessionIds: [],
  })

  const facades = new Map()
  const bindings = new Map()

  const ensureSessionSurface = (sessionId, initialDraft = '', initialAttachmentIds = []) => {
    if (facades.has(sessionId)) return facades.get(sessionId)
    let draft = initialDraft
    const attachmentIds = [...initialAttachmentIds]
    const sessionSnap = createObservable({ running: false, pendingSubmissions: [] })
    const eventSource = createObservable({ change: { kind: 'idle', entries: [] } })
    const facade = {
      state: { getSnapshot: () => ({ draft, attachmentIds }) },
      setDraft(text) {
        log.push({ op: 'setDraft', sessionId, text })
        draft = text
      },
      focus() {
        log.push({ op: 'focus', sessionId })
      },
    }
    const actx = { sessionId }
    facades.set(sessionId, facade)
    bindings.set(sessionId, {
      sessionId,
      ctx: actx,
      session: sessionSnap,
      eventSource,
    })
    return facade
  }

  ensureSessionSurface('s-1', options.initialDraft ?? '', options.initialAttachmentIds ?? [])

  const sessions = {
    list: sessionsList,
    refresh: async () => {
      log.push({ op: 'sessions.refresh' })
      options.onRefresh?.()
    },
    scope: id => bindings.get(id)?.ctx,
    binding: id => bindings.get(id),
  }

  const workspaces = { list: workspacesList }

  const uiWorkspace = {
    openSession(sessionId) {
      log.push({ op: 'openSession', sessionId })
      ensureSessionSurface(sessionId, '')
      return options.openSession?.(sessionId)
    },
  }

  const conversation = {
    input: {
      for(actx) {
        return facades.get(actx.sessionId)
      },
      requestDraftInitialization(binding, opts) {
        log.push({ op: 'requestDraftInitialization', sessionId: binding.sessionId, opts })
        return 'applied'
      },
    },
  }

  const remote = {
    recall: options.recall ?? (async () => replacedRecall({
      recalledText: 'Recalled text', hadToolCalls: true, removedMessageCount: 2, wasPinned: true,
    })),
    finalizeArchive: options.finalizeArchive ?? (async (req) => {
      log.push({ op: 'finalizeArchive', sessionId: req.sessionId })
      workspacesList.set({
        ...workspacesList.getSnapshot(),
        archivedSessionIds: [...workspacesList.getSnapshot().archivedSessionIds, req.sessionId],
      })
      return { ok: true, value: { archived: true } }
    }),
    undoRecall: options.undoRecall ?? (async (req) => {
      log.push({ op: 'undoRecall', req })
      workspacesList.set({
        ...workspacesList.getSnapshot(),
        archivedSessionIds: workspacesList.getSnapshot().archivedSessionIds.filter(id => id !== req.originalSessionId),
      })
      return { ok: true, value: { restored: true } }
    }),
    archiveChild: options.archiveChild ?? (async (req) => {
      log.push({ op: 'archiveChild', sessionId: req.sessionId })
      return { ok: true, value: { archived: true } }
    }),
    purgeResidues: options.purgeResidues ?? (async (req) => {
      log.push({ op: 'purgeResidues', req })
      return { ok: true, value: { removed: req.paths, failed: [] } }
    }),
  }

  const controller = createRecallController({
    remote,
    sessions,
    workspaces,
    uiWorkspace,
    conversation,
  })

  return { log, sessionsList, workspacesList, facades, bindings, sessions, controller }
}

test('waitForSessionInList resolves immediately when present and awaits delayed arrival', async () => {
  const list = createObservable({ ids: ['s-1'], byId: { 's-1': { id: 's-1' } } })
  const sessions = { list }

  assert.equal(await waitForSessionInList(sessions, 's-1'), true)

  const waiting = waitForSessionInList(sessions, 's-late', { timeoutMs: 500, nudgeMs: 20 })
  setTimeout(() => {
    list.set({ ids: ['s-1', 's-late'], byId: { 's-1': { id: 's-1' }, 's-late': { id: 's-late' } } })
  }, 15)
  assert.equal(await waiting, true)
})

test('durable recall opens replacement session BEFORE archiving original and backfills empty composer', async () => {
  const harness = createHarness({
    recall: async () => {
      // Simulate session catalog arrival shortly after Host creates s-2.
      setTimeout(() => showReplacement(harness.sessionsList), 10)
      return replacedRecall({
        recalledText: 'Fix bug in auth', attachmentCount: 1, hadToolCalls: true,
        removedMessageCount: 2, wasPinned: true,
      })
    },
  })

  const ok = await harness.controller.recallMessage('s-1', 8)
  assert.equal(ok, true)

  const openIndex = harness.log.findIndex(e => e.op === 'openSession' && e.sessionId === 's-2')
  const draftIndex = harness.log.findIndex(e => e.op === 'setDraft' && e.sessionId === 's-2' && e.text === 'Fix bug in auth')
  const archiveIndex = harness.log.findIndex(e => e.op === 'finalizeArchive' && e.sessionId === 's-1')

  assert.ok(openIndex >= 0, 'should open replacement session')
  assert.ok(draftIndex > openIndex, 'should backfill draft after opening')
  assert.ok(archiveIndex > openIndex, 'should archive original strictly AFTER switching to new session')

  const snap = harness.controller.store.getSnapshot()
  assert.equal(snap.toast.kind, 'replaced-recalled')
  assert.equal(snap.toast.tone, 'warning')
  assert.equal(snap.toast.draftStatus, 'filled')
  assert.equal(snap.toast.hadToolCalls, true)
  assert.equal(snap.toast.attachmentCount, 1)
  assert.equal(snap.toast.canUndo, true)
  assert.equal(snap.toast.durationMs, 2000)
  assert.deepEqual(snap.pendingUndo, {
    originalSessionId: 's-1',
    newSessionId: 's-2',
    restorePinned: true,
  })

  harness.controller.dispose()
})

// The replacement becomes visible during recall, before the Host replies.
function replacementHarness(value, options) {
  const harness = createHarness({
    ...options,
    async recall() {
      showReplacement(harness.sessionsList)
      return replacedRecall(value)
    },
  })
  return harness
}

function readyHarness(t, options) {
  const harness = createHarness(options)
  t.after(() => harness.controller.dispose())
  showReplacement(harness.sessionsList)
  return harness
}

test('opening a history version waits for unarchive, retires the old undo and never replays file operations', async t => {
  const h = readyHarness(t)
  assert.equal(await h.controller.recallLatest('s-1'), true)
  const count = h.log.length
  const opening = h.controller.openVersionSession('s-1', new AbortController().signal)
  await Promise.resolve()
  assert.equal(h.log.length, count, 'waits while the restored session is marked archived')
  h.workspacesList.set({ archivedSessionIds: [] })
  assert.equal(await opening, true)
  assert.deepEqual(h.log.slice(count), [{ op: 'openSession', sessionId: 's-1' }])
  assert.equal(h.controller.store.getSnapshot().pendingUndo, null)
  assert.equal(h.controller.store.getSnapshot().toast, null)
})

test('version navigation respects cancellation, disposal and host refusal', async t => {
  const h = readyHarness(t, { openSession: () => false })
  const pending = new AbortController()
  const opening = h.controller.openVersionSession('s-3', pending.signal)
  pending.abort()
  assert.equal(await opening, false)
  assert.equal(await h.controller.openVersionSession('s-2', pending.signal), false)
  assert.equal(await h.controller.openVersionSession('s-2'), false)
  const disposed = h.controller.openVersionSession('s-4')
  h.controller.dispose()
  assert.equal(await disposed, false)
  assert.deepEqual(h.log, [{ op: 'openSession', sessionId: 's-2' }])
})

test('navigation refusal, rejection or disposal leaves the original session unarchived', async t => {
  for (const outcome of ['refuse', 'reject', 'dispose']) {
    const h = readyHarness(t, { async openSession() {
      await Promise.resolve()
      if (outcome === 'reject') throw new Error('unavailable')
      if (outcome === 'dispose') h.controller.dispose()
      else return false
    } })
    assert.equal(await h.controller.recallLatest('s-1'), false)
    assert.ok(!h.log.some(entry => entry.op === 'finalizeArchive' || entry.op === 'setDraft'))
  }
})

test('a detached catalog cannot lose the undo record after the Host restores files', async t => {
  for (const method of ['getSnapshot', 'subscribe']) {
    const h = createHarness()
    t.after(() => h.controller.dispose())
    h.sessionsList[method] = () => { throw new Error('detached') }
    assert.equal(await h.controller.recallLatest('s-1'), false)
    assert.equal(h.controller.store.getSnapshot().toast.canUndo, true)
    assert.equal(h.controller.store.getSnapshot().pendingUndo.newSessionId, 's-2')
    assert.deepEqual(h.log, [])
  }
})

test('failed navigation leaves a usable undo for files the Host already restored', async t => {
  const h = readyHarness(t, { openSession: id => id !== 's-2' })
  assert.equal(await h.controller.recallLatest('s-1'), false)
  assert.equal(h.controller.store.getSnapshot().toast.canUndo, true)
  assert.equal(await h.controller.undoRecall(), true)
  assert.deepEqual(h.log.map(item => item.op), ['openSession', 'undoRecall', 'openSession', 'archiveChild'])
})

test('draft edits made while waiting for the Host follow the user into the replacement', async t => {
  const h = readyHarness(t, { initialDraft: 'first version' })
  const recall = h.controller.recallLatest('s-1')
  h.facades.get('s-1').setDraft('last version')
  assert.ok(await recall)
  assert.equal(h.facades.get('s-2').state.getSnapshot().draft, 'last version')
  assert.equal(h.controller.store.getSnapshot().toast.draftStatus, 'preserved')
})

test('failed undo can be retried unless the child has received new input', async t => {
  let attempts = 0
  const h = readyHarness(t, {
    finalizeArchive: async () => ({ ok: true }),
    undoRecall: async () => ++attempts === 1 ? { ok: false, error: { code: 'chatToolbox/undo-failed' } } : { ok: true },
  })
  assert.ok(await h.controller.recallLatest('s-1'))
  assert.equal(await h.controller.undoRecall(), false)
  assert.equal(h.controller.store.getSnapshot().toast.canUndo, true)
  assert.equal(h.controller.store.getSnapshot().toast.errorKey, 'error.undoFailed')
  assert.equal(await h.controller.undoRecall(), true)
  assert.equal(h.log.filter(item => item.op === 'archiveChild').length, 1)
})

test('new input committed before navigation resolves also expires undo', async t => {
  const h = readyHarness(t, { async openSession(id) {
    h.bindings.get(id).eventSource.set({ change: { kind: 'append', entries: [
      { event: { type: 'user/message', seq: 10, data: { source: { kind: 'user' } } } },
    ] } })
  } })
  assert.ok(await h.controller.recallLatest('s-1'))
  assert.equal(h.controller.store.getSnapshot().toast.canUndo, false)
  assert.equal(await h.controller.undoRecall(), false)
  assert.ok(!h.log.some(entry => entry.op === 'archiveChild'))
})

test('synchronous input delivery unsubscribes both watchers exactly once', async t => {
  const stops = []
  const h = readyHarness(t, { openSession(id) {
    const { session, eventSource } = h.bindings.get(id)
    session.subscribe = () => () => stops.push('session')
    eventSource.subscribe = check => {
      eventSource.set({ change: { kind: 'append', entries: [
        { event: { type: 'user/message', seq: 1, data: { source: { kind: 'user' } } } },
      ] } })
      check()
      return () => stops.push('event')
    }
  } })
  assert.ok(await h.controller.recallLatest('s-1'))
  assert.equal(h.controller.store.getSnapshot().toast.canUndo, false)
  h.controller.dismissToast()
  assert.deepEqual(stops, ['session', 'event'])
})

test('new input during finalization or undo never gets archived as a temporary child', async t => {
  for (const stage of ['finalizeArchive', 'undoRecall']) {
    const h = readyHarness(t, { [stage]: async () => {
      h.bindings.get('s-2').session.set({ running: true })
      return { ok: true }
    } })
    assert.ok(await h.controller.recallLatest('s-1'))
    assert.equal(await h.controller.undoRecall(), false)
    assert.equal(h.controller.store.getSnapshot().toast.canUndo, false)
    assert.ok(!h.log.some(entry => entry.op === 'archiveChild'))
  }
})

test('disposing while waiting for catalog arrival releases the subscription immediately', async () => {
  const h = createHarness()
  let unsubscribeCount = 0
  h.sessionsList.subscribe = () => () => { unsubscribeCount++ }
  const work = h.controller.recallLatest('s-1')
  await Promise.resolve()
  h.controller.dispose()
  assert.equal(await work, false)
  assert.equal(unsubscribeCount, 1)
})

test('preserves non-empty existing draft and lets user replace it explicitly from toast', async () => {
  const harness = replacementHarness({ recalledText: 'Old sent prompt', wasPinned: false }, {
    initialDraft: 'My unfinished notes',
  })

  await harness.controller.recallMessage('s-1', 4)
  assert.equal(harness.facades.get('s-2').state.getSnapshot().draft, 'My unfinished notes')

  const snapBefore = harness.controller.store.getSnapshot()
  assert.equal(snapBefore.toast.draftStatus, 'preserved')
  assert.equal(snapBefore.toast.pendingDraftText, 'Old sent prompt')

  harness.controller.replaceDraftFromToast()
  assert.equal(harness.facades.get('s-2').state.getSnapshot().draft, 'Old sent prompt')
  assert.equal(harness.controller.store.getSnapshot().toast.draftStatus, 'filled')

  harness.controller.dispose()
})

test('replace keeps new input during navigation and reports attachments refused by the composer', async t => {
  const h = createHarness({
    initialDraft: 'notes',
    openSession(id) { h.facades.get(id).setDraft('new input') },
    recall: async () => ({ ok: true, value: {
      mode: 'pending', recalledText: 'old prompt', attachmentCount: 2,
      recalledAttachments: [{ type: 'file', data: 'YQ==' }, { error: 'missing' }],
    } }),
  })
  t.after(() => h.controller.dispose())
  await h.controller.recallPending('s-1', 'item')
  const toast = () => h.controller.store.getSnapshot().toast
  assert.equal(toast().attachmentCount, 1)
  const scope = h.sessions.scope
  h.sessions.scope = () => { h.sessions.scope = scope }
  await h.controller.replaceDraftFromToast()
  assert.equal(h.facades.get('s-1').state.getSnapshot().draft, 'new input')
  assert.equal(toast().draftStatus, 'preserved')
  await h.controller.replaceDraftFromToast()
  assert.equal(h.facades.get('s-1').state.getSnapshot().draft, 'old prompt')
  assert.equal(toast().attachmentCount, 2)
})

test('sending a new message in replacement session expires the undo offer automatically', async () => {
  const harness = replacementHarness()

  await harness.controller.recallMessage('s-1', 2)
  assert.equal(harness.controller.store.getSnapshot().toast.canUndo, true)

  // Simulate user submitting a new message in s-2.
  harness.bindings.get('s-2').session.set({
    running: true,
    pendingSubmissions: [{ requestId: 'req-1' }],
  })

  const after = harness.controller.store.getSnapshot()
  assert.equal(after.pendingUndo, null)
  assert.equal(after.toast.canUndo, false)

  harness.controller.dispose()
})

test('undoRecall restores original session, navigates back, and archives temporary child', async () => {
  const harness = replacementHarness({ wasPinned: true })

  await harness.controller.recallMessage('s-1', 2)
  const undone = await harness.controller.undoRecall()
  assert.equal(undone, true)

  const undoIdx = harness.log.findIndex(e => e.op === 'undoRecall')
  const openOrigIdx = harness.log.findIndex(e => e.op === 'openSession' && e.sessionId === 's-1')
  const archiveChildIdx = harness.log.findIndex(e => e.op === 'archiveChild' && e.sessionId === 's-2')

  assert.ok(undoIdx >= 0)
  assert.ok(openOrigIdx > undoIdx)
  assert.ok(archiveChildIdx > openOrigIdx)
  assert.equal(harness.controller.store.getSnapshot().toast.kind, 'restored')

  harness.controller.dispose()
})

test('pending recall updates composer in place without switching or archiving', async () => {
  const harness = createHarness({
    recall: async () => ({
      ok: true,
      value: {
        mode: 'pending',
        originalSessionId: 's-1',
        strategy: 'pending',
        recalledText: 'Pending steering note',
        attachmentCount: 0,
        hadToolCalls: false,
        removedMessageCount: 1,
      },
    }),
  })

  const ok = await harness.controller.recallPending('s-1', 'item-1')
  assert.equal(ok, true)
  assert.equal(harness.facades.get('s-1').state.getSnapshot().draft, 'Pending steering note')
  assert.equal(harness.log.some(e => e.op === 'openSession'), false)
  assert.equal(harness.log.some(e => e.op === 'finalizeArchive'), false)
  assert.equal(harness.controller.store.getSnapshot().toast.kind, 'pending-recalled')

  harness.controller.dispose()
})

test('fork history hydration <= boundarySeq does not expire Undo, while new user message > boundarySeq does', async () => {
  const harness = replacementHarness({ boundarySeq: 5, recalledText: 'Prompt 2' })

  await harness.controller.recallMessage('s-1', 8)
  assert.equal(harness.controller.store.getSnapshot().toast.canUndo, true)

  // Async hydration replays historical Turn 1 message at seq 2 (<= boundarySeq 5).
  harness.bindings.get('s-2').eventSource.set({
    change: {
      kind: 'append',
      entries: [{ event: { seq: 2, type: 'user/message', surfaceOp: 'append', data: { source: { kind: 'user' } } } }],
    },
  })
  assert.equal(harness.controller.store.getSnapshot().toast.canUndo, true)

  // New user message at seq 7 (> boundarySeq 5) expires Undo.
  harness.bindings.get('s-2').eventSource.set({
    change: {
      kind: 'append',
      entries: [{ event: { seq: 7, type: 'user/message', surfaceOp: 'append', data: { source: { kind: 'user' } } } }],
    },
  })
  assert.equal(harness.controller.store.getSnapshot().toast.canUndo, false)
  assert.equal(harness.controller.store.getSnapshot().pendingUndo, null)

  harness.controller.dispose()
})

test('attachment-only existing draft is preserved instead of silently overwritten and notes untransferred attachments', async () => {
  const harness = replacementHarness({ boundarySeq: 3, recalledText: 'Old prompt' }, {
    initialDraft: '',
    initialAttachmentIds: ['att-1', 'att-2'],
  })

  await harness.controller.recallMessage('s-1', 5)
  assert.equal(harness.facades.get('s-2').state.getSnapshot().draft, '')
  const snap = harness.controller.store.getSnapshot()
  assert.equal(snap.toast.draftStatus, 'preserved')
  assert.equal(snap.toast.pendingDraftText, 'Old prompt')
  assert.equal(snap.toast.lostDraftAttachmentCount, 2)

  harness.controller.dispose()
})

test('recall toast carries cleaned/untracked info and purgeResidues clears listed created files', async () => {
  const harness = createHarness({
    recall: async () => {
      setTimeout(() => showReplacement(harness.sessionsList), 10)
      return replacedRecall({
        boundarySeq: 3,
        recalledText: 'x',
        hadToolCalls: true,
        cleanedCount: 2,
        untracked: { created: ['C:\\ws\\left.png'], modified: ['C:\\ws\\edited.txt'], deleted: [] },
      })
    },
  })

  assert.equal(await harness.controller.recallMessage('s-1', 6), true)
  const snap = harness.controller.store.getSnapshot()
  assert.equal(snap.toast.cleanedCount, 2)
  assert.deepEqual(snap.toast.untracked.created, ['C:\\ws\\left.png'])
  assert.deepEqual(snap.toast.untracked.modified, ['C:\\ws\\edited.txt'])

  assert.equal(await harness.controller.purgeResidues(), true)
  const after = harness.controller.store.getSnapshot().toast
  assert.deepEqual(after.untracked.created, [], 'removed paths drop out of the toast')
  assert.equal(after.purgedCount, 1)
  const logEntry = harness.log.find(entry => entry.op === 'purgeResidues')
  assert.ok(logEntry, 'should call remote.purgeResidues')
  assert.equal(logEntry.req.sessionId, 's-2')
  assert.deepEqual(logEntry.req.paths, ['C:\\ws\\left.png'])

  harness.controller.dispose()
})

test('a failed navigation after Host undo retries without spending redo twice', async t => {
  let originalOpens = 0
  const h = readyHarness(t, {
    recall: async () => ({ ok: true, value: {
      mode: 'replaced', originalSessionId: 's-1', newSessionId: 's-2',
      strategy: 'fork', recalledText: 'x', requiresFileUndo: true,
    } }),
    openSession: id => id !== 's-1' || ++originalOpens !== 1,
  })
  await h.controller.recallMessage('s-1', 2)
  assert.equal(h.controller.store.getSnapshot().pendingUndo.requiresFileUndo, true)
  assert.equal(await h.controller.undoRecall(), false, 'first navigation fails after Host undo')
  assert.equal(await h.controller.undoRecall(), true, 'retry navigates and restores')
  const undos = h.log.filter(item => item.op === 'undoRecall')
  assert.equal(undos.length, 1, 'retry must not consume redo again')
  assert.equal(undos[0].req.requiresFileUndo, true, 'client echoes the flag to the Host')
  assert.equal(originalOpens, 2)
  assert.equal(h.controller.store.getSnapshot().toast.kind, 'restored')
})
