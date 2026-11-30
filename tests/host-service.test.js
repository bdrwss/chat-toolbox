import test from 'node:test'
import assert from 'node:assert/strict'
import { Context } from '@deepseek-ai/cordis'
import { RemoteError } from '@deepseek-ai/dsh-typert-protocol'
import ChatToolboxService, { createHostManifest, markRemote } from '../index.js'
import TYPERT_REMOTE from '../remote.js'

function makeEvents(specs) {
  return specs.map((spec, seq) => ({
    seq,
    time: 1_700_000_000_000 + seq * 1000,
    ...spec,
  }))
}

function userMsg(id, text, extraBlocks = []) {
  return {
    type: 'user/message',
    surfaceOp: 'append',
    data: {
      id,
      source: { kind: 'user' },
      content: [{ type: 'text', text }, ...extraBlocks],
    },
  }
}

function createMockAgent(id, session, { status = 'idle', model = null, nextStep = [], nextTurn = [], calls = [] } = {}) {
  let currentModel = model
  const inbox = {
    nextStep: [...nextStep],
    nextTurn: [...nextTurn],
    clear() {
      calls.push({ op: 'inbox.clear', sessionId: id })
      inbox.nextStep.length = 0
      inbox.nextTurn.length = 0
    },
  }
  return {
    id,
    session,
    status,
    inbox,
    model: {
      current: () => currentModel,
      select: (next) => {
        calls.push({ op: 'model.select', sessionId: id, next })
        currentModel = next
      },
    },
    cancel(cause, options) {
      calls.push({ op: 'agent.cancel', sessionId: id, cause, options })
    },
  }
}

async function createMockHost(overrides = {}) {
  const calls = []
  const sessionsMap = new Map()
  const agentsMap = new Map()
  const observations = new Map()
  const titles = new Map()
  const pinned = new Set(overrides.pinned ?? [])
  const archived = new Set(overrides.archived ?? [])
  const workspaces = overrides.workspaces ?? [{
    id: 'ws-1',
    path: '/repo',
    sessionIds: ['s-1'],
    async insertSessionBefore(sessionId, beforeSessionId) {
      calls.push({ op: 'insertSessionBefore', sessionId, beforeSessionId })
    },
  }]

  const ctx = new Context()
  const services = {
    logger: { warn: () => {}, error: () => {}, info: () => {} },
    typert: {
      register(manifest) {
        calls.push({ op: 'typert.register', package: manifest.package, invocations: manifest.invocations.length })
        return () => {}
      },
    },
    remoteAccess: {
      allows: overrides.allows ?? (() => true),
    },
    sessions: {
      get: id => sessionsMap.get(id),
    },
    agents: {
      get: id => agentsMap.get(id),
    },
    agentDefaultModel: {
      currentSelection: () => overrides.defaultModel ?? { provider: 'deepseek', model: 'deepseek-chat' },
    },
    sessionQuery: {
      async observeSession(sessionId) {
        const obs = observations.get(sessionId)
        if (!obs) {
          const err = new Error('not found')
          err.code = 'SESSION_QUERY_SESSION_NOT_FOUND'
          throw err
        }
        return {
          ...obs,
          [Symbol.dispose]() {
            calls.push({ op: 'observation.dispose', sessionId })
          },
        }
      },
    },
    sessionController: {
      async updateQueue(req) {
        calls.push({ op: 'updateQueue', req })
        if (overrides.onUpdateQueue) return await overrides.onUpdateQueue(req)
        return { accepted: true }
      },
      async create(req) {
        calls.push({ op: 'sessionController.create', req })
        if (overrides.onCreate) return await overrides.onCreate(req)
        const childId = overrides.nextChildId ?? 's-blank-2'
        const childSession = { id: childId, header: { id: childId, cwd: '/repo' } }
        const childAgent = createMockAgent(childId, childSession, {
          model: { provider: 'deepseek', model: 'deepseek-chat' },
          calls,
        })
        sessionsMap.set(childId, childSession)
        agentsMap.set(childId, childAgent)
        return { sessionId: childId }
      },
      async fork(req) {
        calls.push({ op: 'sessionController.fork', req })
        const childId = overrides.nextChildId ?? 's-fork-2'
        const childSession = { id: childId, header: { id: childId, cwd: '/repo' } }
        const childAgent = createMockAgent(childId, childSession, {
          model: { provider: 'deepseek', model: 'deepseek-chat' },
          nextStep: overrides.childInheritedNextStep ?? [],
          calls,
        })
        sessionsMap.set(childId, childSession)
        agentsMap.set(childId, childAgent)
        if (overrides.childInheritedTitle) titles.set(childId, overrides.childInheritedTitle)
        return { sessionId: childId }
      },
    },
    workspaceRegistry: {
      list: () => workspaces,
      get pinnedSessionIds() { return [...pinned] },
      get archivedSessionIds() { return [...archived] },
      async pinSession(sessionId) {
        calls.push({ op: 'pinSession', sessionId })
        pinned.add(sessionId)
      },
      async archiveSession(sessionId, options) {
        calls.push({ op: 'archiveSession', sessionId, options })
        archived.add(sessionId)
        pinned.delete(sessionId)
      },
      async unarchiveSession(sessionId) {
        calls.push({ op: 'unarchiveSession', sessionId })
        archived.delete(sessionId)
      },
    },
    sessionTitle: {
      get: session => titles.get(session.id),
      rename: (session, title) => {
        calls.push({ op: 'sessionTitle.rename', sessionId: session.id, title })
        const snap = { title, source: { kind: 'user' } }
        titles.set(session.id, snap)
        return snap
      },
    },
    agentPresets: {
      presetForSession: overrides.presetForSession ?? (() => 'default'),
    },
  }

  for (const [name, impl] of Object.entries(services)) {
    ctx.provide(name)
    ctx[name] = impl
  }

  const fork = ctx.plugin(ChatToolboxService)
  await fork
  const service = ctx.get('chatToolbox')
  assert.ok(service, 'chatToolbox service should be registered on Cordis context')

  return {
    ctx,
    service,
    calls,
    sessionsMap,
    agentsMap,
    observations,
    titles,
    pinned,
    archived,
    async dispose() {
      await fork.dispose()
    },
  }
}

test('plain JS Remote decoration and createHostManifest align with TYPERT_REMOTE descriptors', () => {
  const instance = Object.create(ChatToolboxService.prototype)
  markRemote(instance, 'recall')
  markRemote(instance, 'finalizeArchive')
  markRemote(instance, 'undoRecall')
  markRemote(instance, 'archiveChild')
  markRemote(instance, 'uiOptions')

  const descriptor = ChatToolboxService.prototype['@deepseek-ai/dsh-typert-protocol/remote-methods']
  assert.equal(descriptor.version, 1)
  assert.deepEqual(
    descriptor.methods.map(m => m.method).sort(),
    ['archiveChild', 'finalizeArchive', 'recall', 'uiOptions', 'undoRecall'],
  )

  const manifest = createHostManifest()
  assert.equal(manifest.package, '@local/chat-toolbox')
  assert.equal(manifest.face, 'host')
  assert.equal(manifest.invocations.length, 5)
  assert.deepEqual(
    Object.keys(TYPERT_REMOTE.methods).sort(),
    [
      'chatToolbox/archiveChild',
      'chatToolbox/finalizeArchive',
      'chatToolbox/recall',
      'chatToolbox/uiOptions',
      'chatToolbox/undoRecall',
    ],
  )
  const recallInput = TYPERT_REMOTE.methods['chatToolbox/recall'].input({ strict: true }).create()
  assert.ok(recallInput.parse({ request: { sessionId: 's-1', targetSeq: 2 } }))
})

test('uiOptions reports the live sidebarActivityBar toggle', async () => {
  const host = await createMockHost()
  try {
    assert.equal((await host.service.uiOptions()).sidebarActivityBar, true)

    let toggle = { get: () => false }
    host.service.config = { sidebarActivityBar: toggle }
    assert.equal((await host.service.uiOptions()).sidebarActivityBar, false)

    toggle = { get: () => true }
    host.service.config = { sidebarActivityBar: toggle }
    assert.equal((await host.service.uiOptions()).sidebarActivityBar, true)
  } finally {
    await host.dispose()
  }
})

test('recall removes pending next-step steering message in place without forking', async () => {
  const host = await createMockHost()
  try {
    assert.equal(host.calls.some(c => c.op === 'typert.register' && c.invocations === 5), true)
    const session = { id: 's-1', header: { id: 's-1', cwd: '/repo' } }
    host.sessionsMap.set('s-1', session)
    host.observations.set('s-1', { header: session.header, events: makeEvents([]) })
    host.agentsMap.set('s-1', createMockAgent('s-1', session, {
      status: 'running',
      nextStep: [{ id: 'steer-1', source: { kind: 'user' }, content: [{ type: 'text', text: 'Hold on' }] }],
      calls: host.calls,
    }))

    const result = await host.service.recall({ sessionId: 's-1', itemId: 'steer-1' })

    assert.equal(result.mode, 'pending')
    assert.equal(result.strategy, 'pending')
    assert.equal(result.recalledText, 'Hold on')
    assert.equal(host.calls.some(c => c.op === 'updateQueue' && c.req.itemId === 'steer-1' && c.req.action.kind === 'remove'), true)
    assert.equal(host.calls.some(c => c.op === 'sessionController.fork'), false)
    assert.equal(host.calls.some(c => c.op === 'observation.dispose' && c.sessionId === 's-1'), true)
  } finally {
    await host.dispose()
  }
})

test('recall falls back to durable recall when pending item was claimed before updateQueue ran', async () => {
  const events = makeEvents([
    { type: 'turn/start', data: { turn: 1 } },
    { type: 'step/start', data: { turn: 1, step: 1 } },
    userMsg('u1', 'First'),
    { type: 'step/end', data: { turn: 1, step: 1 } },
    { type: 'step/start', data: { turn: 1, step: 2 } },
    userMsg('steer-claimed', 'Just claimed'),
  ])
  const host = await createMockHost({
    onUpdateQueue: async () => {
      throw new RemoteError('session/queue-item-not-found', 'gone', {})
    },
  })
  try {
    const session = { id: 's-1', header: { id: 's-1', cwd: '/repo' } }
    host.sessionsMap.set('s-1', session)
    host.observations.set('s-1', { header: session.header, events })
    host.agentsMap.set('s-1', createMockAgent('s-1', session, {
      status: 'running',
      nextStep: [{ id: 'steer-claimed', source: { kind: 'user' }, content: [{ type: 'text', text: 'Just claimed' }] }],
      calls: host.calls,
    }))

    const result = await host.service.recall({ sessionId: 's-1', itemId: 'steer-claimed' })

    assert.equal(result.mode, 'replaced')
    assert.equal(result.strategy, 'fork')
    assert.equal(result.recalledText, 'Just claimed')
    assert.equal(host.calls.some(c => c.op === 'sessionController.fork' && c.req.atSeq === 3), true)
  } finally {
    await host.dispose()
  }
})

test('recall on Turn 2 forks, cancels running turn, clears child inbox, preserves model/title/position/pin, and defers archive', async () => {
  const events = makeEvents([
    { type: 'turn/start', data: { turn: 1 } },
    { type: 'step/start', data: { turn: 1, step: 1 } },
    userMsg('u1', 'First'),
    { type: 'assistant/message', data: { turn: 1, step: 1 } },
    { type: 'step/end', data: { turn: 1, step: 1 } },
    { type: 'turn/end', data: { turn: 1, reason: { kind: 'stop' } } },
    { type: 'turn/start', data: { turn: 2 } },
    { type: 'step/start', data: { turn: 2, step: 1 } },
    userMsg('u2', 'Oops wrong question'),
    { type: 'tool/call', data: { callId: 'c1' } },
  ])
  const host = await createMockHost({
    pinned: ['s-1'],
    childInheritedNextStep: [{ id: 'stale-1', source: { kind: 'user' }, content: [] }],
  })
  try {
    const session = { id: 's-1', header: { id: 's-1', cwd: '/repo' } }
    host.sessionsMap.set('s-1', session)
    host.titles.set('s-1', { title: 'Pinned work', source: { kind: 'user' } })
    host.observations.set('s-1', { header: session.header, events })
    host.agentsMap.set('s-1', createMockAgent('s-1', session, {
      status: 'running',
      model: { provider: 'deepseek', model: 'deepseek-reasoner', reasoningEffort: 'high' },
      calls: host.calls,
    }))

    const result = await host.service.recall({ sessionId: 's-1', targetSeq: 8 })

    assert.equal(result.mode, 'replaced')
    assert.equal(result.strategy, 'fork')
    assert.equal(result.newSessionId, 's-fork-2')
    assert.equal(result.recalledText, 'Oops wrong question')
    assert.equal(result.hadToolCalls, true)
    assert.equal(result.wasPinned, true)

    assert.equal(host.calls.some(c => c.op === 'agent.cancel' && c.options?.keepInbox === false), true)
    assert.equal(host.calls.some(c => c.op === 'sessionController.fork' && c.req.atSeq === 5), true)
    assert.equal(host.calls.some(c => c.op === 'inbox.clear' && c.sessionId === 's-fork-2'), true)
    assert.equal(host.calls.some(c => c.op === 'model.select' && c.sessionId === 's-fork-2' && c.next.model === 'deepseek-reasoner'), true)
    assert.equal(host.calls.some(c => c.op === 'sessionTitle.rename' && c.sessionId === 's-fork-2' && c.title === 'Pinned work'), true)
    assert.equal(host.calls.some(c => c.op === 'insertSessionBefore' && c.sessionId === 's-fork-2' && c.beforeSessionId === 's-1'), true)
    assert.equal(host.calls.some(c => c.op === 'pinSession' && c.sessionId === 's-fork-2'), true)
    // Original session must NOT be archived inside recall() 鈥?deferred to finalizeArchive().
    assert.equal(host.calls.some(c => c.op === 'archiveSession'), false)
  } finally {
    await host.dispose()
  }
})

test('recall on Turn 1 creates fresh-blank session without pinning fallback title', async () => {
  const events = makeEvents([
    { type: 'turn/start', data: { turn: 1 } },
    { type: 'step/start', data: { turn: 1, step: 1 } },
    userMsg('u1', 'Typo first prompt'),
  ])
  const host = await createMockHost({
    presetForSession: () => 'cordis',
  })
  try {
    const session = { id: 's-1', header: { id: 's-1', cwd: '/repo', agentPreset: 'cordis' } }
    host.sessionsMap.set('s-1', session)
    host.titles.set('s-1', { title: 'Typo first prompt', source: { kind: 'fallback' } })
    host.observations.set('s-1', { header: session.header, events })
    host.agentsMap.set('s-1', createMockAgent('s-1', session, {
      status: 'idle',
      model: { provider: 'deepseek', model: 'deepseek-reasoner' },
      calls: host.calls,
    }))

    const result = await host.service.recall({ sessionId: 's-1', targetSeq: 2 })

    assert.equal(result.mode, 'replaced')
    assert.equal(result.strategy, 'fresh-blank')
    assert.equal(result.newSessionId, 's-blank-2')
    const createCall = host.calls.find(c => c.op === 'sessionController.create')
    assert.ok(createCall)
    assert.equal(createCall.req.workspaceId, 'ws-1')
    assert.equal(createCall.req.cwd, undefined) // never pass both workspaceId and cwd
    assert.equal(createCall.req.agentPreset, 'cordis')
    // Auto-generated fallback title must NOT be pinned onto the blank session.
    assert.equal(host.calls.some(c => c.op === 'sessionTitle.rename'), false)
  } finally {
    await host.dispose()
  }
})

test('rejects subagent sessions, forbidden sessions, and concurrent recalls', async () => {
  const host = await createMockHost()
  try {
    host.observations.set('sub-1', {
      header: { id: 'sub-1', origin: 'subagent', cwd: '/repo' },
      events: makeEvents([userMsg('u1', 'hi')]),
    })

    await assert.rejects(
      () => host.service.recall({ sessionId: 'sub-1', targetSeq: 0 }),
      error => error instanceof RemoteError && error.code === 'chatToolbox/subagent-unsupported',
    )
  } finally {
    await host.dispose()
  }

  const forbiddenHost = await createMockHost({ allows: () => false })
  try {
    await assert.rejects(
      () => forbiddenHost.service.recall({ sessionId: 's-1', latest: true }),
      error => error instanceof RemoteError && error.code === 'chatToolbox/forbidden',
    )
  } finally {
    await forbiddenHost.dispose()
  }

  // Concurrency guard: lock rejects a second in-flight call on the same session.
  // Wait until the first recall actually reaches create() instead of sleeping a fixed
  // amount: snapshot restore runs real file I/O first and can take well over 10ms.
  let releaseCreate
  let markCreateEntered
  const createEntered = new Promise(resolve => { markCreateEntered = resolve })
  const slowHost = await createMockHost({
    onCreate: async () => {
      const released = new Promise(resolve => { releaseCreate = resolve })
      markCreateEntered()
      await released
      return { sessionId: 's-blank-2' }
    },
  })
  try {
    slowHost.observations.set('s-1', {
      header: { id: 's-1', cwd: '/repo' },
      events: makeEvents([userMsg('u1', 'slow')]),
    })
    const first = slowHost.service.recall({ sessionId: 's-1', targetSeq: 0 })
    // Surface the first recall's own failure instead of hanging on createEntered.
    await Promise.race([createEntered, first.then(() => { throw new Error('first recall finished before create()') })])
    await assert.rejects(
      () => slowHost.service.recall({ sessionId: 's-1', targetSeq: 0 }),
      error => error instanceof RemoteError && error.code === 'chatToolbox/busy',
    )
    releaseCreate()
    await first
  } finally {
    await slowHost.dispose()
  }
})

test('finalizeArchive, undoRecall, and archiveChild delegate to workspaceRegistry', async () => {
  const host = await createMockHost()
  try {
    const archived = await host.service.finalizeArchive({ sessionId: 's-1' })
    assert.deepEqual(archived, { archived: true })
    assert.equal(host.archived.has('s-1'), true)

    const restored = await host.service.undoRecall({
      originalSessionId: 's-1',
      newSessionId: 's-fork-2',
      restorePinned: true,
    })
    assert.deepEqual(restored, { restored: true })
    assert.equal(host.archived.has('s-1'), false)
    assert.equal(host.pinned.has('s-1'), true)

    const childArchived = await host.service.archiveChild({ sessionId: 's-fork-2' })
    assert.deepEqual(childArchived, { archived: true })
    assert.equal(host.archived.has('s-fork-2'), true)
  } finally {
    await host.dispose()
  }
})
