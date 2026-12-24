import { home as scratchDir, scratch } from './isolated-home.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, readdir, readFile, rm, unlink, writeFile } from 'node:fs/promises'
import { existsSync, statSync, utimesSync } from 'node:fs'
import { delimiter, join } from 'node:path'
import { Context } from '@deepseek-ai/cordis'
import { RemoteError } from '@deepseek-ai/dsh-typert-protocol'
import ChatToolboxService, { createHostManifest, markRemote, normalizeChatZhTarget } from '../index.js'
import TYPERT_REMOTE from '../remote.js'

/** Name of the environment variable that opts `translateChat` into writing its diagnostics log. */
const TRANSLATE_LOG_ENV = 'DSH_CHAT_TOOLBOX_TRANSLATE_LOG'

/** Run `run` with one environment variable temporarily replaced (`undefined` unsets it). */
async function withEnv(name, value, run) {
  const previous = process.env[name]
  if (value === undefined) delete process.env[name]
  else process.env[name] = value
  try {
    return await run()
  } finally {
    if (previous === undefined) delete process.env[name]
    else process.env[name] = previous
  }
}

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

async function createMockHost(t, overrides = {}) {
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
    // The merged plugin also hosts prompt enhancement, which injects the LLM
    // service. These recall tests never call it, so a throwing stub is enough.
    llm: {
      async listProviders() { throw new Error('llm.listProviders is not part of the recall fixture') },
      async listModels() { throw new Error('llm.listModels is not part of the recall fixture') },
      async prepareCall() { throw new Error('llm.prepareCall is not part of the recall fixture') },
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

  const fork = ctx.plugin(ChatToolboxService, { pruneOnStartup: false, persist: false, ...(overrides.serviceConfig ?? {}) })
  await fork
  async function dispose() {
    await fork.dispose()
    await Promise.all([service.snapshots.saving, service.baselines.saving])
  }
  // The unload tests control the precise point at which disposal starts.
  t?.after(dispose)
  const service = ctx.get('chatToolbox')
  assert.ok(service, 'chatToolbox service should be registered on Cordis context')
  // Tests replace the entire live config, which may implicitly re-enable persistence.
  // Route every store and dictionary to a private path before making any calls.
  const state = await scratch('host-')
  service.history.path = join(state, 'session-versions.json')
  service.snapshots.statePath = join(state, 'file-snapshots.json')
  service.baselines.statePath = join(state, 'workspace-baselines.json')
  service.slashZhOverridesPath = join(state, 'slash-zh.json')
  service.chatZhDictPath = join(state, 'chat-zh.json')
  service.chatZhLogPath = join(state, 'translate-chat.log')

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
    dispose,
  }
}

test('reviewTools exposes only two presence flags and never executes PATH candidates', async () => {
  const method = TYPERT_REMOTE.methods['chatToolbox/reviewTools']
  assert.deepEqual(method.parameters, [])
  assert.equal(method.input({ strict: true }).create().safeParse({ command: 'other' }).success, false)
  assert.equal(method.result.create().safeParse({ gh: true, glab: 'yes' }).success, false)
  const service = Object.create(ChatToolboxService.prototype)
  const windows = process.platform === 'win32'
  const dir = await scratch('review tools-')
  const marker = join(dir, 'executed')
  const script = windows ? `@echo ran > "${marker}"` : `#!/bin/sh\n: > "${marker}"`
  const extension = windows ? '.cmd' : ''
  await withEnv('PATH', undefined, async () => {
    assert.deepEqual(await service.reviewTools(), { gh: false, glab: false })
  })
  const path = [join(dir, 'missing'), windows ? `"${dir}"` : dir].join(delimiter)
  await withEnv('PATHEXT', '.EXE;.CMD', () => withEnv('PATH', path, async () => {
    await mkdir(join(dir, `glab${extension}`))
    await writeFile(join(dir, `gh${extension}`), script, { mode: 0o755 })
    assert.deepEqual(await service.reviewTools(), { gh: true, glab: false })
    await rm(join(dir, `glab${extension}`), { recursive: true })
    await writeFile(join(dir, `glab${extension}`), script, { mode: 0o755 })
    assert.deepEqual(await service.reviewTools(), { gh: true, glab: true })
    assert.equal(existsSync(marker), false)
    await assert.rejects(service.reviewTools(AbortSignal.abort()), { name: 'AbortError' })
  }))
})

test('plain JS Remote decoration and createHostManifest align with TYPERT_REMOTE descriptors', () => {
  const instance = Object.create(ChatToolboxService.prototype)
  // Pin this list independently of both generated Remote descriptions.
  const methods = [
    'acceptanceReport', 'advisorReview', 'archiveChild', 'codeReview', 'codingReport', 'continuityReport', 'expertsOverview', 'expertsRead', 'expertsRemove', 'expertsSave', 'finalizeArchive', 'generateMedia',
    'hubStatus', 'mediaModels', 'purgeResidues', 'recall', 'restoreVersion',
    'reviewFeedback', 'reviewTools', 'saveSlashOverrides', 'scanSlash', 'skillsOverview', 'skillsRead', 'skillsRemove', 'skillsSave', 'translateChat',
    'translateSlash', 'uiOptions', 'undoRecall', 'versions',
  ]
  for (const method of methods) markRemote(instance, method)
  const descriptor = ChatToolboxService.prototype['@deepseek-ai/dsh-typert-protocol/remote-methods']
  assert.equal(descriptor.version, 1)
  assert.deepEqual(descriptor.methods.map(m => m.method).sort(), methods)

  const manifest = createHostManifest()
  assert.equal(manifest.package, 'dsh-chat-toolbox')
  assert.equal(manifest.face, 'host')
  // The merged bundle publishes one contribution for both services.
  assert.deepEqual(manifest.model.services.map(service => service.key), ['chatToolbox', 'promptEnhancer'])
  assert.equal(manifest.invocations.length, methods.length + 3)
  assert.deepEqual(Object.keys(TYPERT_REMOTE.methods).sort(), [
    ...methods.map(method => `chatToolbox/${method}`),
    'promptEnhancer/enhance', 'promptEnhancer/listModels', 'promptEnhancer/preview',
  ])
  const recallInput = TYPERT_REMOTE.methods['chatToolbox/recall'].input({ strict: true }).create()
  assert.ok(recallInput.parse({ request: { sessionId: 's-1', targetSeq: 2 } }))

  const uiOptionsResult = TYPERT_REMOTE.methods['chatToolbox/uiOptions'].result.create()
  assert.ok(uiOptionsResult.parse({
    sidebarActivityBar: true,
    slashMenuZh: false,
    slashZhOverrides: { 'skill:office': '中文说明' },
    chatZh: true,
    chatZhMode: 'bilingual',
    chatZhTarget: 'zh-CN',
    chatZhTranslator: true,
    chatZhDict: { 'runtime-context': '运行时上下文' },
  }))
  assert.ok(uiOptionsResult.parse({
    sidebarActivityBar: true,
    slashMenuZh: false,
    slashZhOverrides: {},
    chatZhTranslator: false,
  }), 'the chat fields stay optional for older clients')
  assert.ok(uiOptionsResult.parse({
    sidebarActivityBar: true,
    slashMenuZh: false,
    slashZhOverrides: {},
  }), 'a Host that predates chatZhTranslator still parses')
  assert.equal(uiOptionsResult.safeParse({
    sidebarActivityBar: true,
    slashMenuZh: false,
    slashZhOverrides: {},
    chatZhTranslator: 'yes',
  }).success, false, 'chatZhTranslator must be a boolean when present')

  // Drift guard: every Remote method must have a manifest member in its own
  // service entry and its result typeSymbol declared there, so schema, manifest,
  // and client cannot diverge across either merged namespace.
  const servicesByKey = new Map(manifest.model.services.map(service => [service.key, service]))
  for (const [endpoint, method] of Object.entries(TYPERT_REMOTE.methods)) {
    const [serviceKey, name] = endpoint.split('/')
    const service = servicesByKey.get(serviceKey)
    assert.ok(service, `manifest missing service ${serviceKey}`)
    assert.ok(service.members.some(member => member.name === name), `manifest missing member ${name}`)
    const symbol = method.result.typeSymbol.split('#')[1]
    assert.ok(service.types.some(type => type.name === symbol), `manifest missing type ${symbol}`)
  }
  // The Host always reports chatZhTranslator, so the manifest type must carry it.
  const uiOptionsType = servicesByKey.get('chatToolbox').types.find(type => type.name === 'UiOptionsResult')
  assert.match(uiOptionsType.declaration, /chatZhTarget: string; chatZhTranslator: boolean; translatorMode: "host" \| "dictionary"; chatZhDict: Record<string, string>/)
})

test('expert reads preserve old requests and carry the optional kind all the way to the store', async () => {
  const overview = TYPERT_REMOTE.methods['chatToolbox/expertsOverview'].result.create()
  const legacy = { available: true, experts: [], presets: [] }
  assert.deepEqual(overview.parse(legacy), legacy)
  assert.equal(overview.parse({ ...legacy, presetCount: 3 }).presetCount, 3)
  const method = TYPERT_REMOTE.methods['chatToolbox/expertsRead']
  const schema = method.input({ strict: true }).create()
  const service = Object.create(ChatToolboxService.prototype)
  service.experts = { read: (id, kind) => [id, kind] }
  for (const request of [{ id: 'x' }, { id: 'x', kind: 'preset' }, { id: 'x', kind: 'expert' }]) {
    const args = schema.parse({ request })
    assert.deepEqual(args.request, request)
    assert.deepEqual(await method.invoke({ chatToolbox: service }, args), ['x', request.kind])
  }
  assert.throws(() => schema.parse({ request: { id: 'x', kind: 'skill' } }))
  const remove = TYPERT_REMOTE.methods['chatToolbox/expertsRemove'].input({ strict: true }).create()
  assert.throws(() => remove.parse({ request: { id: 'x', kind: 'preset' } }))
})

test('history reopens only known branches, omits inaccessible sessions and leaves the workspace alone', async t => {
  const host = await createMockHost(t, { archived: ['a'], allows: target => target.id !== 'hidden' })
  const { service, observations, archived } = host
  for (const id of ['a', 'b', 'c', 'hidden']) observations.set(id, { header: {}, events: makeEvents([userMsg('msg', id)]) })
  service.history.record('a', 'b', 123)
  service.history.record('a', 'c', 456)
  service.history.record('c', 'hidden', 789)
  const snapshot = await service.versions({ sessionId: 'b' })
  assert.equal(snapshot.currentId, 'b')
  assert.deepEqual(snapshot.versions.map(row => row.id).sort(), ['a', 'b', 'c'])
  assert.equal(snapshot.versions.find(row => row.id === 'a').preview, 'a')
  await assert.rejects(service.restoreVersion({ sessionId: 'b', versionId: 'hidden' }), /unavailable/)
  await assert.rejects(service.restoreVersion({ sessionId: 'b', versionId: 'stranger' }), /unavailable/)
  assert.deepEqual(await service.restoreVersion({ sessionId: 'b', versionId: 'a' }), { sessionId: 'a' })
  assert.equal(archived.size, 0)
  assert.equal(host.calls.some(x => x.op === 'archiveSession'), false)
  const signal = AbortSignal.abort(new Error('cancelled'))
  await assert.rejects(service.versions({ sessionId: 'b' }, signal), /cancelled/)
  await assert.rejects(service.restoreVersion({ sessionId: 'b', versionId: 'c' }, signal), /cancelled/)
  assert.equal(service.inFlight.size, 0)
})

test('a durable recall links its blank child to the original, with a session-only restore', async t => {
  const { service, observations, archived, calls } = await createMockHost(t)
  observations.set('s-1', { header: { cwd: '/repo' }, events: makeEvents([userMsg('m1', 'First version')]) })
  const result = await service.recall({ sessionId: 's-1', targetSeq: 0 })
  const sessionId = result.newSessionId
  observations.set(sessionId, { header: { cwd: '/repo' }, events: [] })
  await service.finalizeArchive({ sessionId: 's-1' })
  const { versions } = await service.versions({ sessionId })
  assert.equal(versions.find(row => row.id === sessionId).parentId, 's-1')
  assert.equal(versions.find(row => row.archived).preview, 'First version')
  await service.restoreVersion({ sessionId, versionId: 's-1' })
  assert.equal(archived.size, 0)
  assert.equal(calls.filter(row => row.op === 'archiveSession').length, 1)
})

test('disabled services reject direct calls before touching stores and can resume', async t => {
  const { service } = await createMockHost(t)
  let registrations = 0, releases = 0
  service.config = { recallEnabled: false, hubEnabled: false, zhEnabled: false }
  const options = await service.uiOptions()
  assert.equal(options.chatZh, false)
  assert.equal(options.slashMenuZh, false)
  assert.equal(options.chatZhTranslator, false)
  for (const method of ['versions', 'restoreVersion', 'recall', 'archiveChild', 'finalizeArchive', 'undoRecall',
    'purgeResidues', 'scanSlash', 'translateSlash', 'saveSlashOverrides',
    'expertsSave', 'expertsRead', 'expertsRemove', 'skillsSave', 'skillsRemove',
    'skillsRead', 'skillsOverview']) {
    await assert.rejects(service[method]({}), { code: 'chatToolbox/disabled' }, method)
  }
  await assert.rejects(service.expertsOverview(), { code: 'chatToolbox/disabled' })
  assert.equal(Object.hasOwn(await service.hubStatus(), 'connectors'), false)
  service.experts = { start() { registrations++; return () => { releases++ } } }
  service.config = { zhEnabled: true, translatorMode: 'dictionary' }
  assert.deepEqual(await service.translateChat({ texts: ['Hello'] }), { translations: [], skipped: 1 })
  await service.uiOptions()
  await service.uiOptions()
  assert.equal(registrations, 1)
  service.config.hubEnabled = false
  await service.uiOptions()
  assert.equal(releases, 1)
})

test('uiOptions reports the live sidebarActivityBar toggle', async t => {
  const host = await createMockHost(t)
  assert.equal((await host.service.uiOptions()).sidebarActivityBar, true)

  let toggle = { get: () => false }
  host.service.config = { sidebarActivityBar: toggle }
  assert.equal((await host.service.uiOptions()).sidebarActivityBar, false)

  toggle = { get: () => true }
  host.service.config = { sidebarActivityBar: toggle }
  assert.equal((await host.service.uiOptions()).sidebarActivityBar, true)
})

test('reading UI settings cannot change persistence, and explicit toggles update both stores', async t => {
  const host = await createMockHost(t)
  const { service } = host
  const stores = [service.snapshots, service.baselines]
  service.config = { persist: true, sidebarActivityBar: { get() { throw new Error('unavailable') } } }
  assert.equal((await service.uiOptions()).sidebarActivityBar, true)
  assert.ok(stores.every(store => !store.persisting && !existsSync(store.statePath)))
  for (const persist of [true, false]) {
    service.config = { persist, maxMessages: 8 }
    service.refreshSettings()
    for (const store of stores) {
      await store.saving
      assert.equal(store.maxMessages, 8)
      assert.equal(existsSync(store.statePath), persist)
    }
  }
})

test('a completed turn no longer pins snapshots or receives later edits while another session runs', async t => {
  const host = await createMockHost(t, { workspaces: [], serviceConfig: { maxMessages: 1 } })
  const { ctx, service } = host
  const { snapshots } = service
  const claim = id => ctx.emit('agent/inbox/claimed', { agent: { id }, message: userMsg(`m-${id}`, 'work').data })
  claim('a')
  claim('b')
  ctx.emit('session/event', { id: 'a' }, { type: 'step/end' })
  assert.equal(snapshots.byMessage.size, 2, 'both active messages are protected')
  ctx.emit('session/event', { id: 'a' }, { type: 'turn/end' })
  assert.deepEqual([...snapshots.byMessage.keys()], ['m-b'])
  assert.deepEqual([...snapshots.activeMessage], [['b', 'm-b']])
  ctx.emit('session/event', { id: 'b' }, { type: 'turn/end' })
  assert.equal(await snapshots.capture('b', join(scratchDir, 'unrelated')), false)
  assert.equal(snapshots.byMessage.has('m-b'), true, 'the last completed turn remains recallable')
})

test('turn completion before the first persistence load supersedes stale disk activity', async t => {
  const host = await createMockHost(t, { workspaces: [] })
  const { ctx, service } = host
  const { snapshots } = service
  const disk = { activeMessage: { s: 'earlier', other: 'in-progress' }, byMessage: { earlier: {}, 'in-progress': {} } }
  await writeFile(snapshots.statePath, JSON.stringify(disk))
  snapshots.setActiveMessage('s', 'recent')
  ctx.emit('session/event', { id: 's' }, { type: 'turn/end' })
  service.config = { persist: true }
  service.refreshSettings()
  await snapshots.saving
  assert.deepEqual(JSON.parse(await readFile(snapshots.statePath, 'utf8')).activeMessage, { other: 'in-progress' })
  ctx.emit('session/event', { id: 'other' }, { type: 'turn/end' })
  await snapshots.saving
  assert.deepEqual(JSON.parse(await readFile(snapshots.statePath, 'utf8')).activeMessage, {})
})

test('enabling persistence after a memory-only startup preserves prior records and newer in-memory turns', async t => {
  const host = await createMockHost(t)
  const { service } = host
  const { snapshots, baselines } = service
  const old = { order: 12, files: { remembered: 'QQ==' } }
  await writeFile(snapshots.statePath, JSON.stringify({ byMessage: { old }, activeMessage: { s: 'old' }, redo: { previous: { f: null } } }))
  const prior = { root: scratchDir, entries: {}, dirs: [] }
  await writeFile(baselines.statePath, JSON.stringify({ baselines: { old: prior } }))
  snapshots.setActiveMessage('s', 'new')
  baselines.set('new', { root: scratchDir, entries: new Map(), dirs: new Set(), content: new Map() })
  const current = snapshots.byMessage.get('new')
  assert.equal(snapshots.byMessage.has('old'), false)
  assert.equal(baselines.get('old'), undefined)
  service.config = { persist: true }
  service.refreshSettings()
  await Promise.all([snapshots.saving, baselines.saving])
  const disk = JSON.parse(await readFile(snapshots.statePath, 'utf8'))
  assert.equal(disk.byMessage.old?.files.remembered, 'QQ==')
  assert.equal(disk.activeMessage.s, 'new')
  assert.ok(disk.byMessage.new.order > disk.byMessage.old.order)
  assert.equal(disk.counter, disk.byMessage.new.order)
  assert.equal(disk.redo.previous.files.f, null)
  assert.equal(snapshots.byMessage.get('new'), current)
  assert.deepEqual(Object.keys(JSON.parse(await readFile(baselines.statePath, 'utf8')).baselines), ['old', 'new'])
})

test('a recall waits for the first manifest even when a second claim arrives during the scan', async t => {
  const dir = await scratch('scanning-')
  const host = await createMockHost(t, { workspaces: [{ id: 'ws-1', path: dir, sessionIds: ['s-1'] }] })
  const { service } = host
  const file = join(dir, 'existing.png')
  await writeFile(file, 'original')
  service.snapshots.setActiveMessage('s-1', 'm')
  let scans = 0
  service.snapshots.now = () => { scans++; return Date.now() }
  const first = service.recordBaseline('s-1', 'm')
  const second = service.recordBaseline('s-1', 'm')
  // A later file tool saw the path missing. An earlier manifest can disprove creation.
  service.snapshots.addCreated('m', [file])
  const recall = service.restoreFilesForRecall(makeEvents([userMsg('m', 'work')]), 0)
  const [result] = await Promise.all([recall, first, second])
  assert.equal(existsSync(file), true, 'an uncertain binary must stay on disk')
  assert.deepEqual(result.untracked.modified, [file])
  assert.equal(result.baselines.length, 1)
  assert.equal(scans, 1)
})

test('a failed scan can retry and cancellation before restore preserves the files and snapshots', async t => {
  const dir = join(await scratch('scan-retry-'), 'workspace')
  const host = await createMockHost(t, { workspaces: [{ path: dir, sessionIds: ['s'] }] })
  const { service } = host
  const file = join(dir, 'output')
  service.snapshots.setActiveMessage('s', 'm')
  await service.recordBaseline('s', 'm')
  assert.equal(service.baselines.get('m'), undefined)
  await mkdir(dir)
  service.snapshots.addCreated('m', [file])
  await writeFile(file, 'keep')
  const scan = service.recordBaseline('s', 'm')
  const controller = new AbortController()
  const result = service.restoreFilesForRecall(makeEvents([userMsg('m', 'work')]), 0, 'child', controller.signal)
  controller.abort(new Error('cancelled'))
  await assert.rejects(result, /cancelled/)
  await scan
  assert.ok(service.baselines.get('m') && service.snapshots.byMessage.has('m'))
  assert.equal(await readFile(file, 'utf8'), 'keep')
  service.snapshots.setActiveMessage('s', 'later')
  const late = service.recordBaseline('s', 'later')
  await service.baselines.close()
  await late
  assert.equal(service.baselines.get('later'), undefined)
})

for (const undo of [false, true]) test(`unloading drains an active ${undo ? 'undo' : 'recall'} before closing both stores`, async t => {
  const host = await createMockHost(null, { workspaces: [] })
  const { service } = host
  const { snapshots } = service
  const file = join(scratchDir, `drain-${undo}.txt`)
  let entered, release, closing
  const started = new Promise(resolve => { entered = resolve })
  const ready = new Promise(resolve => { release = resolve })
  t.after(() => { release(); return closing ?? host.dispose() })
  service.config = { persist: true }
  service.refreshSettings()
  if (undo) await snapshots.setRedo('child', new Map([[file, null]]))
  else {
    snapshots.setActiveMessage('s', 'm')
    await snapshots.capture('s', file)
  }
  await writeFile(file, 'new')
  const io = snapshots.io
  snapshots.io = { ...io, async unlink(path) { entered(); await ready; return io.unlink(path) } }
  const recall = () => service.restoreFilesForRecall(makeEvents([userMsg('m', 'work')]), 0, 'child')
  const task = undo ? service.undoRecall({ originalSessionId: 's', newSessionId: 'child' }) : recall()
  await Promise.race([started, task.then(() => { throw new Error('restore never reached unlink') })])
  closing = host.dispose()
  await new Promise(resolve => setImmediate(resolve))
  release()
  await Promise.all([closing, task])
  const saved = JSON.parse(await readFile(snapshots.statePath, 'utf8'))
  if (undo) assert.equal(saved.redo.child, undefined)
  else assert.equal(saved.redo.child?.files[file], Buffer.from('new').toString('base64'))
  assert.equal(saved.byMessage.m, undefined)
  assert.equal(existsSync(file), false)
  await assert.rejects(recall, { code: 'chatToolbox/busy' })
})

for (const inFlight of [false, true]) test(`a resumed turn keeps its first manifest when a newer scan is ${inFlight ? 'in progress' : 'complete'}`, async t => {
  const dir = await scratch('resumed-')
  const host = await createMockHost(t, { workspaces: [{ id: 'ws-1', path: dir, sessionIds: ['s-1'] }] })
  const { service } = host
  const prior = { root: dir, entries: { 'original.png': [1, 1] }, dirs: [], startedAt: 1 }
  await writeFile(service.baselines.statePath, JSON.stringify({ baselines: { m: prior } }))
  service.snapshots.setActiveMessage('s-1', 'm')
  const scan = service.recordBaseline('s-1', 'm')
  if (!inFlight) await scan
  service.config = { persist: true }
  service.refreshSettings()
  await scan
  const original = join(dir, 'original.png')
  await writeFile(original, 'recreated')
  const result = await service.restoreFilesForRecall(makeEvents([userMsg('m', 'resume')]), 0, 'child')
  assert.equal(existsSync(original), true)
  assert.deepEqual(result.untracked.modified, [original])
  assert.equal(result.cleanedCount, 0)
})

test('uiOptions reports slashMenuZh and reads description overrides from a user file', async t => {
  const host = await createMockHost(t)
  const file = host.service.slashZhOverridesPath
  const initial = await host.service.uiOptions()
  assert.equal(initial.slashMenuZh, true, 'the slash-menu tool is on by default')
  assert.deepEqual(initial.slashZhOverrides, {}, 'a missing override file yields {}')

  host.service.config = { slashMenuZh: { get: () => false } }
  assert.equal((await host.service.uiOptions()).slashMenuZh, false)
  host.service.config = { slashMenuZh: false }
  assert.equal((await host.service.uiOptions()).slashMenuZh, false)
  host.service.config = {}

  await writeFile(file, JSON.stringify({ 'skill:office': '自定义说明', 'command:x': 'X 说明', bad: 42, '': 'empty key' }))
  assert.deepEqual((await host.service.uiOptions()).slashZhOverrides, {
    'skill:office': '自定义说明',
    'command:x': 'X 说明',
  }, 'only non-empty string entries survive')

  await writeFile(file, JSON.stringify({ 'skill:office': '新说明' }))
  utimesSync(file, new Date(), new Date(Date.now() + 1000))
  assert.deepEqual((await host.service.uiOptions()).slashZhOverrides, { 'skill:office': '新说明' }, 'mtime changes refresh the cache')

  await writeFile(file, '{not json')
  utimesSync(file, new Date(), new Date(Date.now() + 2000))
  assert.deepEqual((await host.service.uiOptions()).slashZhOverrides, {}, 'a malformed file falls back to {}')
})

test('scanSlash lists command and skill rows for a session', async t => {
  const host = await createMockHost(t)
  host.agentsMap.set('s-1', { id: 's-1' })
  host.ctx.provide('commands')
  host.ctx.commands = { list: () => [{ name: 'compact', description: 'Summarize' }, { name: 'bots', description: 'Open the Bots panel' }] }
  host.ctx.provide('skills')
  host.ctx.skills = { list: async () => [{ name: 'office', description: 'Create or edit Office files' }] }
  const res = await host.service.scanSlash({ sessionId: 's-1' })
  assert.deepEqual(res.rows, [
    { source: 'command', name: 'compact', description: 'Summarize' },
    { source: 'command', name: 'bots', description: 'Open the Bots panel' },
    { source: 'skill', name: 'office', description: 'Create or edit Office files' },
  ])
  assert.deepEqual(res.overrides, {}, 'scan carries the persisted dictionary for client reconcile')
  assert.equal(res.incomplete, false, 'a readable command catalog is a complete scan')
})

test('scanSlash includes global commands when the session has no live agent', async t => {
  // Regression: DSH registers /timeline in the global command layer via
  // ctx.inject(['commands']). The old agent-only guard skipped every command
  // whenever agents.get(sessionId) was undefined (cold/archived session), so the
  // menu showed an English /timeline row that the scan never counted.
  const host = await createMockHost(t)
  host.ctx.provide('commands')
  host.ctx.commands = {
    list: agent => {
      assert.equal(agent, undefined, 'global view is read when no live agent exists')
      return [
        { name: 'bots', description: 'Open the Bots panel' },
        { name: 'timeline', description: 'Open Timeline or import a task-tree checkpoint' },
      ]
    },
  }
  host.ctx.provide('skills')
  host.ctx.skills = { list: async () => [] }
  const res = await host.service.scanSlash({ sessionId: 's-cold' })
  assert.deepEqual(res.rows, [
    { source: 'command', name: 'bots', description: 'Open the Bots panel' },
    { source: 'command', name: 'timeline', description: 'Open Timeline or import a task-tree checkpoint' },
  ])
  assert.equal(res.incomplete, false)
})

test('scanSlash passes the exact agent for a live session so scoped shadows match the menu', async t => {
  const host = await createMockHost(t)
  const agent = { id: 's-1' }
  host.agentsMap.set('s-1', agent)
  host.ctx.provide('commands')
  let listedWith
  host.ctx.commands = { list: a => { listedWith = a; return [{ name: 'timeline', description: 'Open Timeline' }] } }
  host.ctx.provide('skills')
  host.ctx.skills = { list: async () => [] }
  await host.service.scanSlash({ sessionId: 's-1' })
  assert.equal(listedWith, agent, 'the exact receiving agent is used when present')
})

test('scanSlash flags an incomplete scan instead of silently dropping commands', async t => {
  const host = await createMockHost(t)
  host.agentsMap.set('s-1', { id: 's-1' })
  host.ctx.provide('commands')
  host.ctx.commands = { list: () => { throw new Error('catalog unavailable') } }
  host.ctx.provide('skills')
  host.ctx.skills = { list: async () => [{ name: 'office', description: 'Create or edit Office files' }] }
  const res = await host.service.scanSlash({ sessionId: 's-1' })
  assert.equal(res.incomplete, true, 'a failed command catalog is reported, not hidden')
  assert.deepEqual(res.rows, [{ source: 'skill', name: 'office', description: 'Create or edit Office files' }])
})

test('scanSlash reads the Session-addressed skill catalog the slash menu uses', async t => {
  const host = await createMockHost(t)
  host.ctx.provide('commands')
  host.ctx.commands = { list: () => [] }
  // The root registry sees only host-plane runtime skills in the Web composition;
  // a scan that reads it disagrees with the open menu, so it must not be consulted
  // while the Session catalog answers.
  host.ctx.provide('skills')
  host.ctx.skills = { list: async () => { throw new Error('host registry must not be read') } }
  host.ctx.provide('sessionSkillCatalog')
  const requested = []
  host.ctx.sessionSkillCatalog = {
    async list(request) {
      requested.push(request.sessionId)
      return {
        skills: [
          { name: 'find-skills', description: 'Helps users discover and install agent skills' },
          { name: 'bailian-cli', description: 'Aliyun Bailian resource management' },
        ],
      }
    },
  }
  const res = await host.service.scanSlash({ sessionId: 's-1' })
  assert.deepEqual(requested, ['s-1'], 'the session skill catalog is asked for the scanned session')
  assert.deepEqual(res.rows, [
    { source: 'skill', name: 'find-skills', description: 'Helps users discover and install agent skills' },
    { source: 'skill', name: 'bailian-cli', description: 'Aliyun Bailian resource management' },
  ])
})

test('scanSlash falls back to the host registry when the Session catalog rejects', async t => {
  const host = await createMockHost(t)
  host.ctx.provide('skills')
  host.ctx.skills = { list: async () => [{ name: 'office', description: 'Create or edit Office files' }] }
  host.ctx.provide('sessionSkillCatalog')
  host.ctx.sessionSkillCatalog = {
    async list() { throw new Error('session is cold') },
  }
  const res = await host.service.scanSlash({ sessionId: 's-1' })
  assert.deepEqual(res.rows, [
    { source: 'skill', name: 'office', description: 'Create or edit Office files' },
  ])
})

test('translateSlash uses the translator service and rejects when unavailable', async t => {
  const host = await createMockHost(t)
  await assert.rejects(
    () => host.service.translateSlash({ items: [{ source: 'command', name: 'bots', description: 'Open the Bots panel' }] }),
    /not available/,
  )
  host.ctx.provide('translator')
  host.ctx.translator = { resolve: spec => spec, translate: async spec => `中文:${spec.text}` }
  const res = await host.service.translateSlash({ items: [{ source: 'command', name: 'bots', description: 'Open the Bots panel' }] })
  assert.deepEqual(res.translations, [{ source: 'command', name: 'bots', zh: '中文:Open the Bots panel' }])

  const withSkipped = await host.service.translateSlash({ items: [
    { source: 'command', name: 'ok', description: 'Translate me' },
    { source: 'command', name: 'blank', description: '' },
    { source: 'command', description: 'no name' },
  ] })
  assert.equal(withSkipped.translations.length, 1)
  assert.equal(withSkipped.skipped, 2, 'empty and nameless rows are reported as skipped, not silently dropped')
})

test('uiOptions reports the conversation Chinese layer and reads its user dictionary', async t => {
  const host = await createMockHost(t)
  const file = host.service.chatZhDictPath
  const initial = await host.service.uiOptions()
  assert.equal(initial.chatZh, true, 'the conversation layer is on by default')
  assert.equal(initial.chatZhMode, 'bilingual')
  assert.equal(initial.chatZhTarget, 'zh-CN')
  assert.deepEqual(initial.chatZhDict, {}, 'a missing dictionary file yields {}')

  host.service.config = { chatZh: { get: () => false }, chatZhMode: { get: () => 'zh' }, chatZhTarget: { get: () => 'zh-TW' } }
  const toggled = await host.service.uiOptions()
  assert.equal(toggled.chatZh, false)
  assert.equal(toggled.chatZhMode, 'zh')
  assert.equal(toggled.chatZhTarget, 'zh-TW')
  host.service.config = { chatZhMode: 'nonsense', chatZhTarget: '  ' }
  const invalid = await host.service.uiOptions()
  assert.equal(invalid.chatZhMode, 'bilingual', 'an unknown mode falls back')
  assert.equal(invalid.chatZhTarget, 'zh-CN', 'a blank target falls back')
  host.service.config = {}

  await writeFile(file, JSON.stringify({ 'runtime-context': '运行时上下文', bad: 42, '': 'empty key', empty: '' }))
  assert.deepEqual((await host.service.uiOptions()).chatZhDict, { 'runtime-context': '运行时上下文' })
  await writeFile(file, JSON.stringify({ 'desk-figurine': '桌面手办' }))
  utimesSync(file, new Date(), new Date(Date.now() + 1000))
  assert.deepEqual((await host.service.uiOptions()).chatZhDict, { 'desk-figurine': '桌面手办' }, 'mtime changes refresh the cache')
  await writeFile(file, '{not json')
  utimesSync(file, new Date(), new Date(Date.now() + 2000))
  assert.deepEqual((await host.service.uiOptions()).chatZhDict, {}, 'a malformed file falls back to {}')
})

test('translateChat translates each fragment and isolates per-item failures', async t => {
  const host = await createMockHost(t)
  await assert.rejects(
    () => host.service.translateChat({ texts: ['Let me check the files.'] }),
    /not available/,
  )
  host.ctx.provide('translator')
  host.ctx.translator = {
    resolve: spec => spec,
    translate: async (spec) => {
      if (spec.text.includes('timeout')) {
        const error = new Error('timed out')
        error.code = 'TRANSLATION_TIMEOUT'
        throw error
      }
      if (spec.text.includes('offline')) {
        const error = new Error('no provider')
        error.code = 'TRANSLATION_UNAVAILABLE'
        throw error
      }
      return `中文:${spec.text}`
    },
  }
  const res = await host.service.translateChat({
    texts: ['Let me check the files.', 'timeout here', 'offline here'],
  })
  assert.deepEqual(res.translations, [
    { text: 'Let me check the files.', zh: '中文:Let me check the files.' },
    { text: 'timeout here', zh: null, error: 'timeout' },
    { text: 'offline here', zh: null, error: 'unavailable' },
  ])
  assert.equal(res.skipped, 0)
})

test('translateChat adds an active session only when the translator requires it', async t => {
  const host = await createMockHost(t)
  const specs = []
  let requiresSession = true
  host.agentsMap.set('session-1', { id: 'session-1' })
  host.ctx.provide('translator')
  host.ctx.translator = {
    resolve: (spec) => {
      specs.push(spec)
      if (requiresSession && spec.sessionId === undefined) {
        const error = new Error('paid route needs a session')
        error.code = 'TRANSLATION_SESSION_REQUIRED'
        throw error
      }
      return spec
    },
    translate: async spec => `中文:${spec.text}`,
  }
  const result = await host.service.translateChat({
    texts: ['First error', 'Second error'], sessionId: 'session-1',
  })
  assert.equal(result.translations.length, 2)
  assert.equal(specs[0].sessionId, undefined, 'anonymous/stateless resolution is tried first')
  assert.equal(specs[1].sessionId, 'session-1', 'the same batch reuses the active session')
  assert.equal(specs.at(-1).sessionId, 'session-1')

  requiresSession = false
  specs.length = 0
  await host.service.translateChat({ texts: ['Stateless again'] })
  assert.equal(specs[0].sessionId, undefined, 'no session is guessed or attached without a request')

  requiresSession = false
  const cold = await host.service.translateChat({ texts: ['Cold session anonymous'], sessionId: 'missing-session' })
  assert.equal(cold.translations[0].zh, '中文:Cold session anonymous', 'anonymous translation does not require an active agent')
  requiresSession = true
  const inactive = await host.service.translateChat({ texts: ['No active session'], sessionId: 'missing-session' })
  assert.equal(inactive.translations[0].error, 'session', 'a required durable session reports the session error')
  // A supplied but unnecessary Session stays omitted on anonymous routes.
  requiresSession = false
  host.agentsMap.set('session/with spaces', { id: 'session/with spaces' })
  await host.service.translateChat({ texts: ['Arbitrary session id'], sessionId: ' session/with spaces ' })
  assert.equal(specs.at(-1).sessionId, undefined, 'stateless routes still omit a supplied but unnecessary session')
  requiresSession = true
  await host.service.translateChat({ texts: ['Needs opaque session'], sessionId: ' session/with spaces ' })
  assert.equal(specs.at(-1).sessionId, 'session/with spaces', 'session ids are opaque strings, trimmed but not restricted to slug syntax')
})

test('translateChat protects quoted paths and variables before calling the provider', async t => {
  const host = await createMockHost(t)
  const sent = []
  host.ctx.provide('translator')
  host.ctx.translator = {
    resolve: spec => spec,
    translate: async (spec) => {
      sent.push(spec.text)
      return spec.text.replace('Cannot find module', '找不到模块')
    },
  }
  const original = 'Cannot find module "foo" in C:\\work\\app.js with $PATH'
  const result = await host.service.translateChat({ texts: [original] })
  assert.equal(sent[0].includes('C:\\work\\app.js'), false)
  assert.equal(sent[0].includes('$PATH'), false)
  assert.equal(result.translations[0].zh, '找不到模块 "foo" in C:\\work\\app.js with $PATH')
})

test('translateChat caps the batch, skips long and duplicate fragments, and honours the configured target', async t => {
  const host = await createMockHost(t)
  const targets = []
  host.ctx.provide('translator')
  host.ctx.translator = {
    resolve: (spec) => { targets.push(spec.targetLanguage); return spec },
    translate: async spec => `中文:${spec.text}`,
  }
  host.service.config = { chatZhTarget: { get: () => 'zh-TW' } }
  const texts = Array.from({ length: 23 }, (_, i) => `Sentence number ${i}.`)
  const res = await host.service.translateChat({ texts: [...texts, texts[0], 'x'.repeat(1300)] })
  assert.equal(res.translations.length, 20, 'at most 20 fragments per batch')
  assert.equal(res.skipped, 5, 'the rest plus the over-long fragment are reported as skipped')
  assert.equal(targets[0], 'zh-TW', 'the configured target is the default')

  const explicit = await host.service.translateChat({ texts: ['Explicit target'], target: 'zh-HK' })
  assert.equal(explicit.translations[0].zh, '中文:Explicit target')
  assert.equal(targets[targets.length - 1], 'zh-HK')
})

test('translateChat uses the request target, then the setting, then zh-CN, ignoring invalid tags', async t => {
  const host = await createMockHost(t)
  const targets = []
  host.ctx.provide('translator')
  host.ctx.translator = {
    resolve: (spec) => { targets.push(spec.targetLanguage); return spec },
    translate: async spec => `中文:${spec.text}`,
  }
  const last = () => targets[targets.length - 1]
  await host.service.translateChat({ texts: ['One'], target: ' ja ' })
  assert.equal(last(), 'ja', 'a valid request target is trimmed and wins')
  await host.service.translateChat({ texts: ['Two'], target: 'zh-CN <script>' })
  assert.equal(last(), 'zh-CN', 'an invalid request target falls back to the default')
  host.service.config = { chatZhTarget: { get: () => 'zh-TW' } }
  await host.service.translateChat({ texts: ['Three'], target: '中文' })
  assert.equal(last(), 'zh-TW', 'an invalid request target falls back to a valid setting')
  await host.service.translateChat({ texts: ['Four'] })
  assert.equal(last(), 'zh-TW', 'without a request target the setting applies')
  host.service.config = { chatZhTarget: { get: () => { throw new Error('ref exploded') } } }
  await host.service.translateChat({ texts: ['Five'], target: 'x'.repeat(40) })
  assert.equal(last(), 'zh-CN', 'a broken setting and an invalid request target fall back to zh-CN')
  host.service.config = { chatZhTarget: 42 }
  await host.service.translateChat({ texts: ['Six'] })
  assert.equal(last(), 'zh-CN', 'a non-string setting falls back to zh-CN')
})

test('translateChat answers with an empty result while chatZh is off and never calls the translator', async t => {
  const host = await createMockHost(t)
  const dir = await scratch('chat-toolbox-chat-zh-off-')
  host.service.chatZhLogPath = join(dir, 'translate-chat.log')
  let asked = 0
  host.ctx.provide('translator')
  host.ctx.translator = {
    resolve: (spec) => { asked += 1; return spec },
    translate: async spec => `中文:${spec.text}`,
  }
  // Only the string entries are counted; the translator is not consulted to find that out.
  const texts = ['Let me check the files.', 'Second fragment', 42, null, { text: 'not a string' }]
  for (const [label, chatZh] of [['a plain false', false], ['a schemastery ref reading false', { get: () => false }]]) {
    host.service.config = { chatZh }
    assert.deepEqual(await host.service.translateChat({ texts }), { translations: [], skipped: 2 }, 'chatZh is off through ' + label)
  }
  host.service.config = {}
  assert.equal(asked, 0, 'the translator is never asked while the layer is off')

  // Opting into diagnostics changes nothing: the off switch writes no log line.
  await withEnv(TRANSLATE_LOG_ENV, '1', async () => {
    host.service.config = { chatZh: false }
    assert.deepEqual(await host.service.translateChat({ texts }), { translations: [], skipped: 2 })
    assert.deepEqual(await readdir(dir), [], 'nothing is logged while chatZh is off')
    assert.equal(asked, 0, 'the translator is still never asked')
  })

  // The same switch uiOptions reports: a ref that reads on keeps translating.
  host.service.config = { chatZh: { get: () => true } }
  const on = await host.service.translateChat({ texts: ['Let me check the files.'] })
  assert.equal(on.translations.length, 1, 'a schemastery ref reading on keeps the layer on')
  host.service.config = {}
})

test('translateChat strips probe frames and still translates the fragments sent beside them', async t => {
  const host = await createMockHost(t)
  const asked = []
  const probe = payload => '\u0001probe:' + payload
  // A probe-only request answers with an empty result and needs no translator at all.
  assert.deepEqual(
    await host.service.translateChat({ texts: [probe('{"event":"poll-failed"}'), probe('second')] }),
    { translations: [], skipped: 0 },
  )

  host.ctx.provide('translator')
  host.ctx.translator = {
    resolve: (spec) => { asked.push(spec.text); return spec },
    translate: async spec => `中文:${spec.text}`,
  }
  const mixed = await host.service.translateChat({
    texts: [probe('{"event":"poll-failed"}'), 'Let me check the files.', probe('second'), 'Second fragment', probe('third')],
  })
  assert.deepEqual(mixed, {
    translations: [
      { text: 'Let me check the files.', zh: '中文:Let me check the files.' },
      { text: 'Second fragment', zh: '中文:Second fragment' },
    ],
    skipped: 0,
  }, 'probe frames are control traffic: the real fragments are translated and nothing is counted as skipped')
  assert.deepEqual(asked, ['Let me check the files.', 'Second fragment'], 'a probe frame never reaches the translator')

  const only = await host.service.translateChat({ texts: [probe('{"event":"poll-failed"}')] })
  assert.deepEqual(only, { translations: [], skipped: 0 })
  assert.equal(asked.length, 2, 'a probe-only request does not call a mounted translator')
})

test('translateChat writes no log by default and only metadata when the opt-in variable is 1', async t => {
  const host = await createMockHost(t)
  const dir = await scratch('chat-toolbox-translate-log-')
  const log = join(dir, 'translate-chat.log')
  host.service.chatZhLogPath = log
  // Words that appear nowhere else, so finding one in the log would prove a leak.
  const fragment = 'quokkapine lumostrix'
  const probePayload = 'zephyrite-cobaltmark'
  const probe = '\u0001probe:' + probePayload
  // Whatever the suite was started with must be handed back unchanged.
  const ambient = process.env[TRANSLATE_LOG_ENV]
  host.ctx.provide('translator')
  host.ctx.translator = { resolve: spec => spec, translate: async spec => `中文:${spec.text}` }

  // Default: the opt-in variable is absent, so no file is created at all.
  await withEnv(TRANSLATE_LOG_ENV, undefined, async () => {
    await host.service.translateChat({ texts: [fragment, probe] })
  })
  assert.deepEqual(await readdir(dir), [], 'no log file is created by default')
  // Any value other than exactly "1" keeps logging off.
  for (const value of ['', 'true', '01', ' 1', '1 ']) {
    await withEnv(TRANSLATE_LOG_ENV, value, async () => {
      await host.service.translateChat({ texts: [fragment] })
    })
  }
  assert.deepEqual(await readdir(dir), [], 'only the exact value "1" opts in')

  // Opted in: the event names are unchanged and every entry carries metadata only.
  const entries = await withEnv(TRANSLATE_LOG_ENV, '1', async () => {
    await host.service.translateChat({ texts: [fragment, probe], target: 'ja' })
    await host.service.translateChat({ texts: [probe] })
    // A missing translator reports itself through the same log.
    const bare = await createMockHost(t)
    bare.service.chatZhLogPath = log
    await assert.rejects(() => bare.service.translateChat({ texts: [fragment] }), /not available/)
    const lines = (await readFile(log, 'utf8')).split('\n').filter(line => line !== '')
    return lines.map(line => JSON.parse(line))
  })
  assert.deepEqual(
    entries.map(entry => entry.event),
    ['enter', 'probe', 'call', 'done', 'enter', 'probe', 'enter', 'unavailable'],
    'enter / probe / call / done / unavailable are the only events',
  )
  const metadataKeys = ['at', 'event', 'raw', 'bytes', 'count', 'target', 'ok', 'failed']
  for (const entry of entries) {
    assert.equal(typeof entry.at, 'number', 'every entry is timestamped')
    for (const key of Object.keys(entry)) {
      assert.ok(metadataKeys.includes(key), 'unexpected log field "' + key + '"')
    }
  }
  const at = index => entries[index].at
  assert.deepEqual(entries[0], { at: at(0), event: 'enter', raw: 2 })
  assert.deepEqual(entries[1], { at: at(1), event: 'probe', bytes: Buffer.byteLength(probePayload, 'utf8') }, 'a probe records its payload size and nothing else')
  assert.deepEqual(entries[2], { at: at(2), event: 'call', count: 1, target: 'ja' })
  assert.deepEqual(entries[3], { at: at(3), event: 'done', ok: 1, failed: 0 })
  assert.deepEqual(entries[7], { at: at(7), event: 'unavailable' })

  const text = await readFile(log, 'utf8')
  for (const word of ['quokkapine', 'lumostrix', 'zephyrite', 'cobaltmark', '中文']) {
    assert.equal(text.includes(word), false, '"' + word + '" must never reach the log')
  }
  assert.equal(process.env[TRANSLATE_LOG_ENV], ambient, 'the environment variable is restored after the run')
})

test('translateChat keeps translating when the diagnostics log cannot be written', async t => {
  const host = await createMockHost(t)
  const dir = await scratch('chat-toolbox-translate-log-unwritable-')
  const blocker = join(dir, 'blocker')
  await writeFile(blocker, 'not a directory')
  // A log path below a regular file: creating its directory fails on every platform.
  host.service.chatZhLogPath = join(blocker, 'translate-chat.log')
  host.ctx.provide('translator')
  host.ctx.translator = { resolve: spec => spec, translate: async spec => `中文:${spec.text}` }
  const res = await withEnv(TRANSLATE_LOG_ENV, '1', () => host.service.translateChat({ texts: ['Let me check the files.'] }))
  assert.deepEqual(res, {
    translations: [{ text: 'Let me check the files.', zh: '中文:Let me check the files.' }],
    skipped: 0,
  }, 'a failed log write is not a failed translation')
  assert.equal(existsSync(host.service.chatZhLogPath), false)
})

test('normalizeChatZhTarget accepts plain language tags and rejects everything else', () => {
  // Well-formed tags at, and just over, the length limit (every subtag is 8 characters).
  const longest = 'en-xxxxxxxx-xxxxxxxx-xxxxxxxx-xxxxx'
  const overlong = 'zh-'.concat('abcdefgh-'.repeat(4), 'abcdefgh')
  assert.equal(longest.length, 35)
  assert.equal(overlong.length, 47)
  assert.match(overlong, /^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/, 'the over-long tag is well-formed, so only its length rejects it')
  for (const [value, expected] of [
    ['zh-CN', 'zh-CN'],
    ['zh-TW', 'zh-TW'],
    ['ja', 'ja'],
    [' en ', 'en'],
    ['zh-Hans-CN', 'zh-Hans-CN'],
    // Valid under the rule: 24 characters and every subtag at most 8 characters long.
    ['zh-CN-extra-long-part-12', 'zh-CN-extra-long-part-12'],
    [longest, longest],
    // Not a tag.
    ['中文', null],
    ['zh-CN <script>', null],
    ['', null],
    ['   ', null],
    ['e', null],
    ['en-', null],
    ['en--US', null],
    ['zh_CN', null],
    ['en-' + 'x'.repeat(9), null],
    // Well-formed, but longer than 35 characters.
    [overlong, null],
    [longest + 'x', null],
    // Not a string.
    [42, null],
    [null, null],
    [undefined, null],
    [{ get: () => 'zh-CN' }, null],
    [['zh-CN'], null],
  ]) {
    const shown = typeof value === 'string' ? JSON.stringify(value) : String(value)
    assert.equal(normalizeChatZhTarget(value), expected, 'normalizeChatZhTarget(' + shown + ')')
  }
})

test('uiOptions reports whether the translator is mounted and falls back from an invalid target', async t => {
  const host = await createMockHost(t)
  assert.equal((await host.service.uiOptions()).chatZhTranslator, false, 'no translator service is mounted')
  host.ctx.provide('translator')
  host.ctx.translator = { resolve: spec => spec }
  assert.equal((await host.service.uiOptions()).chatZhTranslator, false, 'a translator without translate() cannot serve the layer')
  host.ctx.translator = { resolve: spec => spec, translate: async spec => spec.text }
  assert.equal((await host.service.uiOptions()).chatZhTranslator, true, 'a mounted translator is reported')
  assert.equal((await host.service.uiOptions()).chatZhTarget, 'zh-CN', 'no setting means the default target')

  for (const [label, chatZhTarget] of [
    ['non-ASCII text', '中文'],
    ['an injected string', 'zh-CN <script>'],
    ['an over-long tag', 'x'.repeat(36)],
    ['a blank string', '  '],
    ['a non-string', 42],
    ['a throwing ref', { get: () => { throw new Error('ref exploded') } }],
  ]) {
    host.service.config = { chatZhTarget }
    assert.equal((await host.service.uiOptions()).chatZhTarget, 'zh-CN', 'an invalid target (' + label + ') falls back to zh-CN')
  }
  host.service.config = { chatZhTarget: { get: () => ' zh-TW ' } }
  assert.equal((await host.service.uiOptions()).chatZhTarget, 'zh-TW', 'a valid configured target is trimmed and kept')
})

test('the conversation dictionary cache refreshes when the file size changes but the mtime does not', async t => {
  const host = await createMockHost(t)
  const file = host.service.chatZhDictPath
  const stamped = new Date(1_700_000_000_000)
  await writeFile(file, JSON.stringify({ alpha: '一' }))
  utimesSync(file, stamped, stamped)
  const first = host.service.readChatZhDict()
  assert.deepEqual(first, { alpha: '一' })
  assert.equal(host.service.readChatZhDict(), first, 'an unchanged file is served from the cache')

  // Rewrite with a different size, then put the timestamp back.
  await writeFile(file, JSON.stringify({ alpha: '一', beta: '二三' }))
  utimesSync(file, stamped, stamped)
  const stat = statSync(file)
  assert.equal(stat.mtimeMs, stamped.getTime(), 'the rewritten file keeps its timestamp')
  assert.notEqual(stat.size, Buffer.byteLength(JSON.stringify({ alpha: '一' })), 'but not its size')
  const refreshed = host.service.readChatZhDict()
  assert.notEqual(refreshed, first, 'the stale entry is not reused')
  assert.deepEqual(refreshed, { alpha: '一', beta: '二三' }, 'a size change with an identical mtime refreshes the cache')
  assert.deepEqual((await host.service.uiOptions()).chatZhDict, { alpha: '一', beta: '二三' })
})

test('the translateChat request schema caps a batch at 40 fragments of 1200 characters', () => {
  const descriptor = TYPERT_REMOTE.methods['chatToolbox/translateChat']
  // The request codec lives in `codec` (there is no separate `strictCodec`), which
  // is the input mode without the strict flag.
  const input = descriptor.input({})
  const schema = input.create()
  const accepted = texts => schema.safeParse({ request: { texts } }).success
  assert.equal(accepted(Array.from({ length: 40 }, (_, i) => 'Row ' + i)), true, '40 fragments are accepted')
  assert.equal(accepted(Array.from({ length: 41 }, (_, i) => 'Row ' + i)), false, 'the 41st fragment is rejected')
  assert.equal(accepted(['x'.repeat(1200)]), true, 'a 1200-character fragment is accepted')
  assert.equal(accepted(['x'.repeat(1201)]), false, 'a 1201-character fragment is rejected')
  assert.equal(accepted(['ok', 'x'.repeat(1201)]), false, 'one over-long fragment rejects the request')
  // The published JSON Schema carries the same ceiling for clients that validate without zod.
  assert.deepEqual(input.jsonSchema.properties.request.properties.texts, {
    type: 'array',
    maxItems: 40,
    items: { type: 'string', maxLength: 1200 },
  })
})

test('saveSlashOverrides merges and persists the dictionary', async t => {
  const host = await createMockHost(t)
  const file = host.service.slashZhOverridesPath
  const res = await host.service.saveSlashOverrides({ entries: { 'command:bots': '打开 Bots 面板', bad: 42 } })
  assert.deepEqual(res.overrides, { 'command:bots': '打开 Bots 面板' })
  assert.deepEqual((await host.service.uiOptions()).slashZhOverrides, { 'command:bots': '打开 Bots 面板' })
  const again = await host.service.saveSlashOverrides({ entries: { 'skill:office': '办公' } })
  assert.deepEqual(again.overrides, { 'command:bots': '打开 Bots 面板', 'skill:office': '办公' })
  await writeFile(file, '{"unfinished":')
  assert.deepEqual(host.service.readSlashZhOverrides(), {})
  await assert.rejects(host.service.saveSlashOverrides({ entries: { key: 'value' } }), { code: 'chatToolbox/save-failed' })
  assert.equal(await readFile(file, 'utf8'), '{"unfinished":')
})

test('recall removes pending next-step steering message in place without forking', async t => {
  const host = await createMockHost(t)
  assert.equal(host.calls.some(c => c.op === 'typert.register' && c.invocations === 33), true)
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
})

test('latest follows the claimed queue item, never a previous message or a newer submission', async t => {
  const host = await createMockHost(t, {
    onUpdateQueue() {
      host.observations.set('s-1', { events: makeEvents([userMsg('old', 'First'), userMsg('queued', 'Mine'), userMsg('next', 'Next')]) })
      throw new RemoteError('session/queue-item-not-found', 'claimed', {})
    },
  })
  host.observations.set('s-1', { events: makeEvents([userMsg('old', 'First')]) })
  host.agentsMap.set('s-1', createMockAgent('s-1', { id: 's-1' }, {
    nextStep: [{ id: 'queued', source: { kind: 'user' }, content: [{ type: 'text', text: 'Mine' }] }], calls: host.calls,
  }))
  const result = await host.service.recall({ sessionId: 's-1', latest: true })
  assert.equal(result.recalledText, 'Mine')
  assert.equal(host.calls.filter(c => c.op === 'observation.dispose').length, 2)
})

test('overlapping undo and recall requests cannot race a file reapply', async t => {
  const host = await createMockHost(t)
  let release
  const gate = new Promise(resolve => { release = resolve })
  const request = { originalSessionId: 's-1', newSessionId: 's-child' }
  host.service.snapshots.restoreRedo = async () => { await gate; return [] }
  const undo = host.service.undoRecall(request)
  try {
    await assert.rejects(host.service.undoRecall(request), { code: 'chatToolbox/busy' })
    for (const sessionId of ['s-1', 's-child']) {
      await assert.rejects(host.service.recall({ sessionId, latest: true }), { code: 'chatToolbox/busy' })
    }
  } finally { release() }
  assert.deepEqual(await undo, { restored: true })
  assert.equal(host.service.inFlight.size, 0)
})

test('partial undo rejects and retries only failed writes, preserving later edits', async t => {
  const host = await createMockHost(t)
  const { snapshots } = host.service
  const writes = []
  let locked = true
  snapshots.io = { async mkdir() {}, async writeFile(path) {
    writes.push(path)
    if (locked && path === 'second') throw new Error('locked')
  } }
  await snapshots.setRedo('s-child', new Map([['first', Buffer.from('1')], ['second', Buffer.from('2')]]))
  const undo = () => host.service.undoRecall({ originalSessionId: 's-1', newSessionId: 's-child' })
  await assert.rejects(undo, { code: 'chatToolbox/undo-failed' })
  assert.deepEqual([...snapshots.peekRedo('s-child').keys()], ['second'])
  locked = false
  assert.deepEqual(await undo(), { restored: true })
  assert.deepEqual(writes, ['first', 'second', 'second'])
  assert.equal(snapshots.peekRedo('s-child'), undefined)
})

test('recall falls back to durable recall when pending item was claimed before updateQueue ran', async t => {
  const events = makeEvents([
    { type: 'turn/start', data: { turn: 1 } },
    { type: 'step/start', data: { turn: 1, step: 1 } },
    userMsg('u1', 'First'),
    { type: 'step/end', data: { turn: 1, step: 1 } },
    { type: 'step/start', data: { turn: 1, step: 2 } },
    userMsg('steer-claimed', 'Just claimed'),
  ])
  const host = await createMockHost(t, {
    onUpdateQueue: async () => {
      throw new RemoteError('session/queue-item-not-found', 'gone', {})
    },
  })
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
})

test('recall on Turn 2 forks, cancels running turn, clears child inbox, preserves model/title/position/pin, and defers archive', async t => {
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
  const host = await createMockHost(t, {
    pinned: ['s-1'],
    childInheritedNextStep: [{ id: 'stale-1', source: { kind: 'user' }, content: [] }],
  })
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
  // Only finalizeArchive() may archive the original after navigation.
  assert.equal(host.calls.some(c => c.op === 'archiveSession'), false)
})

test('a failed replacement keeps files and originals, and a successful retry supports recall → undo → recall', async t => {
  const dir = await scratch('recall-retry-')
  let fails = true
  const host = await createMockHost(t, {
    workspaces: [{ id: 'ws-1', path: dir, sessionIds: ['s-1'], async insertSessionBefore() {} }],
    onCreate() {
      if (fails) throw new Error('create failed')
      return { sessionId: 's-new' }
    },
  })
  host.observations.set('s-1', { events: makeEvents([userMsg('m', 'test')]) })
  const file = join(dir, 'original.txt')
  const outputs = join(dir, 'results')
  const generated = join(outputs, 'generated.txt')
  const { service } = host
  await writeFile(file, 'original')
  service.snapshots.setActiveMessage('s-1', 'm')
  await service.recordBaseline('s-1', 'm')
  await service.snapshots.capture('s-1', file)
  await writeFile(file, 'edited')
  await mkdir(outputs)
  await writeFile(generated, 'new')
  const recall = () => service.recall({ sessionId: 's-1', latest: true })
  await assert.rejects(recall, /create failed/)
  assert.equal(await readFile(file, 'utf8'), 'edited')
  assert.ok(existsSync(generated))
  assert.ok(service.snapshots.byMessage.has('m') && service.baselines.get('m'))
  fails = false
  assert.equal((await recall()).cleanedCount, 1)
  assert.equal(await readFile(file, 'utf8'), 'original')
  assert.ok(!existsSync(outputs))
  await service.undoRecall({ originalSessionId: 's-1', newSessionId: 's-new' })
  assert.equal(await readFile(file, 'utf8'), 'edited')
  assert.ok(existsSync(generated))
  assert.equal((await recall()).cleanedCount, 1, 'the next scan still recognizes the untracked file')
  assert.equal(await readFile(file, 'utf8'), 'original')
  assert.ok(!existsSync(outputs))
})

test('recall on Turn 1 creates fresh-blank session without pinning fallback title', async t => {
  const events = makeEvents([
    { type: 'turn/start', data: { turn: 1 } },
    { type: 'step/start', data: { turn: 1, step: 1 } },
    userMsg('u1', 'Typo first prompt'),
  ])
  const host = await createMockHost(t, {
    presetForSession: () => 'cordis',
  })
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
})

test('rejects subagent sessions, forbidden sessions, and concurrent recalls', async t => {
  const host = await createMockHost(t)
  host.observations.set('sub-1', {
    header: { id: 'sub-1', origin: 'subagent', cwd: '/repo' },
    events: makeEvents([userMsg('u1', 'hi')]),
  })

  await assert.rejects(
    () => host.service.recall({ sessionId: 'sub-1', targetSeq: 0 }),
    error => error instanceof RemoteError && error.code === 'chatToolbox/subagent-unsupported',
  )

  const forbiddenHost = await createMockHost(t, { allows: () => false })
  await assert.rejects(
    () => forbiddenHost.service.recall({ sessionId: 's-1', latest: true }),
    error => error instanceof RemoteError && error.code === 'chatToolbox/forbidden',
  )

  // Concurrency guard: lock rejects a second in-flight call on the same session.
  // Hold create() open so the second call overlaps deterministically.
  let releaseCreate
  let markCreateEntered
  const createEntered = new Promise(resolve => { markCreateEntered = resolve })
  const slowHost = await createMockHost(t, {
    onCreate: async () => {
      const released = new Promise(resolve => { releaseCreate = resolve })
      markCreateEntered()
      await released
      return { sessionId: 's-blank-2' }
    },
  })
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
})

test('finalizeArchive, undoRecall, and archiveChild delegate to workspaceRegistry', async t => {
  const host = await createMockHost(t)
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
})

test('undoRecall restores the baselines a recall removed so a later recall can clean up again', async t => {
  const host = await createMockHost(t)
  const record = { root: 'C:/ws', startedAt: 1, entries: new Map(), dirs: new Set(), content: new Map() }
  host.service.baselineRedoBySession.set('s-fork', [{ id: 'm-1', record }])
  assert.equal(host.service.baselines.get('m-1'), undefined)
  await host.service.undoRecall({ originalSessionId: 's-1', newSessionId: 's-fork' })
  assert.equal(host.service.baselines.get('m-1'), record, 'the recalled message baseline is available again')
  assert.equal(host.service.baselineRedoBySession.has('s-fork'), false)
})

test('recall restores untracked content edits/deletes from pre-images, removes created files, and reports the rest', async t => {
  const dir = await scratch('chat-toolbox-baseline-')
  const keep = join(dir, 'keep.txt')
  const edited = join(dir, 'edited.txt')
  const removed = join(dir, 'removed.txt')
  const logo = join(dir, 'logo.png')
  await writeFile(keep, 'orig')
  await writeFile(edited, 'v1')
  await writeFile(removed, 'keep me')
  // Binary extension: excluded from content pre-images, so an edit to it is only reported.
  await writeFile(logo, 'A')
  const host = await createMockHost(t, {
    workspaces: [{ id: 'ws-1', path: dir, sessionIds: ['s-1'], async insertSessionBefore() {} }],
  })
  const sessionId = 's-1'
  const msgId = 'm-1'
  host.service.snapshots.setActiveMessage(sessionId, msgId)
  // Baseline captures the workspace (with content pre-images for small text files).
  await host.service.recordBaseline(sessionId, msgId)
  // A tracked file-tool edit (captured as before-bytes).
  await host.service.snapshots.capture(sessionId, keep)
  await writeFile(keep, 'changed')
  // In-place edits and a deletion made outside the file tools.
  await writeFile(edited, 'v2-changed') // restorable from the content pre-image
  await writeFile(logo, 'BB')           // binary: no pre-image, only reported
  await unlink(removed)                 // deletion restorable from the content pre-image
  // Files created outside the file tools inside a brand-new directory.
  const png = join(dir, 'shot.png')
  await writeFile(png, 'PNG')
  const gameDir = join(dir, 'game')
  await mkdir(gameDir)
  const icon = join(gameDir, 'icons.svg')
  await writeFile(icon, '<svg/>')

  const events = makeEvents([userMsg(msgId, 'make a game')])
  const res = await host.service.restoreFilesForRecall(events, 0)

  assert.equal(await readFile(keep, 'utf8'), 'orig', 'tracked edit should be restored')
  assert.equal(await readFile(edited, 'utf8'), 'v1', 'untracked in-place edit restored from its pre-image')
  assert.equal(await readFile(removed, 'utf8'), 'keep me', 'untracked deletion recreated from its pre-image')
  assert.equal(await readFile(logo, 'utf8'), 'BB', 'binary edit has no pre-image and stays')
  assert.equal(existsSync(png), false, 'shell-created file should be removed')
  assert.equal(existsSync(icon), false, 'design-tool-created file should be removed')
  assert.equal(existsSync(gameDir), false, 'created directory should be pruned')
  assert.equal(res.cleanedCount, 2, 'both auto-created files are counted as cleaned')
  assert.deepEqual(res.untracked.created, [], 'nothing created is left behind')
  assert.deepEqual(res.untracked.deleted, [], 'the restorable deletion is not reported')
  assert.deepEqual(res.untracked.modified, [logo], 'only the binary edit remains untracked')
})

for (const sameTurn of [true, false]) test(`re-creation ${sameTurn ? 'in the same turn' : 'in a later turn'} cannot erase a pre-existing file`, async t => {
  const dir = await scratch('chat-toolbox-recreate-')
  const host = await createMockHost(t, { workspaces: [{ id: 'ws-1', path: dir, sessionIds: ['s-1'] }] })
  const { snapshots } = host.service
  const paths = ['tool.png', 'external.png', 'note.txt'].map(name => join(dir, name))
  for (const path of paths) await writeFile(path, 'old')
  snapshots.setActiveMessage('s-1', 'm1')
  await host.service.recordBaseline('s-1', 'm1')
  for (const path of paths) await rm(path)
  const messages = [userMsg('m1', 'delete')]
  if (!sameTurn) {
    snapshots.setActiveMessage('s-1', 'm2')
    await host.service.recordBaseline('s-1', 'm2')
    messages.push(userMsg('m2', 'create'))
  }
  for (const path of [paths[0], paths[2]]) await snapshots.capture('s-1', path)
  for (const path of paths) await writeFile(path, 'replacement')
  const events = makeEvents(messages)
  const result = await host.service.restoreFilesForRecall(events, 0, 's-child')
  assert.deepEqual(await Promise.all(paths.map(path => readFile(path, 'utf8'))), ['replacement', 'replacement', 'old'])
  assert.deepEqual(result.untracked.created, [])
  assert.deepEqual(result.untracked.modified.sort(), paths.slice(0, 2).sort())
  assert.equal(result.cleanedCount, 0)
})

test('a newer baseline cannot offer an older tool original for manual deletion', async t => {
  const dir = await scratch('recall-missing-first-')
  const host = await createMockHost(t, { workspaces: [{ id: 'ws-1', path: dir, sessionIds: ['s-1'] }] })
  const { snapshots } = host.service
  const file = join(dir, 'original.txt')
  const busy = join(dir, 'busy.txt')
  snapshots.setActiveMessage('s-1', 'm1')
  for (const path of [file, busy]) {
    await writeFile(path, 'before')
    await snapshots.capture('s-1', path)
    await rm(path)
  }
  snapshots.setActiveMessage('s-1', 'm2')
  await host.service.recordBaseline('s-1', 'm2')
  for (const path of [file, busy, join(dir, 'generated.txt')]) await writeFile(path, 'after')
  snapshots.io = { ...snapshots.io, async writeFile(path, bytes) {
    if (path === busy) throw new Error('busy')
    await writeFile(path, bytes)
  } }
  const events = makeEvents([userMsg('m1', 'delete'), userMsg('m2', 'create')])
  const result = await host.service.restoreFilesForRecall(events, 0, 's-child')
  assert.equal(await readFile(file, 'utf8'), 'before')
  assert.equal(await readFile(busy, 'utf8'), 'after')
  assert.deepEqual(result.untracked.modified, [busy])
  assert.deepEqual(result.untracked.created, [])
  assert.equal(result.cleanedCount, 1)
})

for (const source of ['live', 'disk', 'disk with later tool']) test(`recall respects evidence for a root file called __proto__ from ${source}`, async t => {
  const root = await scratch()
  const { service } = await createMockHost(t, { workspaces: [{ path: root, sessionIds: ['s'] }] })
  const file = join(root, '__proto__')
  const { snapshots, baselines } = service
  snapshots.setActiveMessage('s', 'm')
  if (source === 'live') await service.recordBaseline('s', 'm')
  else {
    // Older writers omitted this name even when it was present in the original scan.
    await writeFile(baselines.statePath, JSON.stringify({ version: 1, baselines: { m: { root, entries: {}, startedAt: 1 } } }))
    service.config = { persist: true }
    service.refreshSettings()
    if (source === 'disk with later tool') snapshots.addCreated('m', [file])
  }
  await writeFile(file, 'current')
  const result = await service.restoreFilesForRecall(makeEvents([userMsg('m', 'work')]), 0, 'child')
  assert.equal(existsSync(file), source !== 'live')
  assert.deepEqual(result.untracked.modified, source === 'live' ? [] : [file])
  assert.deepEqual(result.untracked.created, [])
})

test('failed restores reach the warning list even for a file captured by a tool', async t => {
  const host = await createMockHost(t)
  const { snapshots } = host.service
  snapshots.setActiveMessage('s-1', 'm1')
  for (const path of ['busy', 'missing']) snapshots.addOriginal('m1', path, Buffer.from('old'))
  snapshots.io = {
    async readFile(path) { throw Object.assign(new Error(path), { code: path === 'missing' ? 'ENOENT' : 'EBUSY' }) },
    async mkdir() {},
    async writeFile() { throw new Error('busy') },
  }
  const result = await host.service.restoreFilesForRecall(makeEvents([userMsg('m1', 'edit')]), 0, 'child')
  assert.deepEqual(result.untracked.modified, ['busy'])
  assert.deepEqual(result.untracked.deleted, ['missing'])
  assert.equal(snapshots.peekRedo('child'), undefined)
  assert.ok(snapshots.byMessage.has('m1'))
})

test('undo leaves later edits alone when a captured path already matched its original', async t => {
  const dir = await scratch()
  const { service } = await createMockHost(t, { workspaces: [{ path: dir, sessionIds: ['s'] }] })
  const { snapshots, baselines } = service
  const paths = [join(dir, 'unchanged'), join(dir, 'never-created')]
  const locked = join(dir, 'locked')
  await writeFile(paths[0], 'original')
  await writeFile(locked, 'before')
  snapshots.setActiveMessage('s', 'm')
  await service.recordBaseline('s', 'm')
  for (const path of [...paths, locked]) await snapshots.capture('s', path)
  await writeFile(locked, 'after')
  const io = snapshots.io
  snapshots.io = { ...io, async writeFile() { throw new Error('busy') } }
  const recall = () => service.restoreFilesForRecall(makeEvents([userMsg('m', 'work')]), 0, 'child')
  assert.deepEqual((await recall()).untracked.modified, [locked])
  assert.equal(snapshots.peekRedo('child'), undefined)
  assert.equal(baselines.get('m'), undefined)
  for (const path of paths) await writeFile(path, 'later edit')
  snapshots.io = io
  assert.deepEqual((await recall()).restored, [locked])
  assert.equal(await readFile(locked, 'utf8'), 'before')
  await snapshots.restoreRedo('child')
  assert.equal(await readFile(locked, 'utf8'), 'after')
  for (const path of paths) assert.equal(await readFile(path, 'utf8'), 'later edit')
})

test('retry keeps created files distinct, prunes only new directories and supports Undo', async t => {
  const root = await scratch()
  const { service } = await createMockHost(t, { workspaces: [{ path: root, sessionIds: ['s'] }] })
  const { snapshots, baselines } = service
  const dirs = ['existing', 'new'].map(name => join(root, name))
  const paths = dirs.map(dir => join(dir, 'output'))
  await mkdir(dirs[0])
  snapshots.setActiveMessage('s', 'm')
  await service.recordBaseline('s', 'm')
  await snapshots.capture('s', join(root, 'unchanged'))
  await mkdir(dirs[1])
  const manual = join(dirs[1], 'removed-by-user')
  const all = [...paths, manual].sort()
  for (const path of all) await writeFile(path, 'generated')
  const io = snapshots.io
  snapshots.io = { ...io, async unlink() { throw new Error('busy') } }
  const recall = () => service.restoreFilesForRecall(makeEvents([userMsg('m', 'work')]), 0, 'child')
  for (let attempt = 0; attempt < 2; attempt++) {
    const { untracked, cleanedCount } = await recall()
    assert.deepEqual(untracked.created.sort(), all)
    assert.deepEqual([untracked.modified, untracked.deleted], [[], []])
    assert.equal(baselines.get('m'), undefined)
    assert.equal(cleanedCount, 0)
  }
  snapshots.io = io
  await unlink(manual)
  assert.equal((await recall()).cleanedCount, 2)
  assert.deepEqual(dirs.map(existsSync), [true, false])
  await snapshots.restoreRedo('child')
  assert.equal(existsSync(manual), false)
  for (const path of paths) assert.equal(await readFile(path, 'utf8'), 'generated')
})

test('recall removes Python __pycache__ bytecode created during the turn', async t => {
  const dir = await scratch('chat-toolbox-pycache-')
  const host = await createMockHost(t, {
    workspaces: [{ id: 'ws-1', path: dir, sessionIds: ['s-1'], async insertSessionBefore() {} }],
  })
  const sessionId = 's-1'
  const msgId = 'm-1'
  host.service.snapshots.setActiveMessage(sessionId, msgId)
  await host.service.recordBaseline(sessionId, msgId)
  // A `pip --target` install plus Python bytecode, all created outside the file tools.
  const pkg = join(dir, 'pkg')
  await mkdir(join(pkg, '__pycache__'), { recursive: true })
  await writeFile(join(pkg, 'a.py'), 'print(1)')
  await writeFile(join(pkg, '__pycache__', 'a.cpython-312.pyc'), 'PYC')

  const events = makeEvents([userMsg(msgId, 'convert to pdf')])
  await host.service.restoreFilesForRecall(events, 0)

  assert.equal(existsSync(join(pkg, '__pycache__', 'a.cpython-312.pyc')), false, 'pycache bytecode removed')
  assert.equal(existsSync(join(pkg, 'a.py')), false, 'library file removed')
  assert.equal(existsSync(pkg), false, 'created package dir pruned once pycache is gone')
})

test('purgeResidues removes in-workspace files and refuses paths outside it', async t => {
  const dir = await scratch('chat-toolbox-purge-')
  const outside = await scratch('chat-toolbox-outside-')
  const keep = join(dir, 'keep.txt')
  const a = join(dir, 'shot.png')
  const icon = join(dir, 'nested', 'icons.svg')
  const dotted = join(dir, '..cache', 'residue.txt')
  const outFile = join(outside, 'secret.txt')
  await writeFile(keep, 'keep')
  await writeFile(a, 'x')
  await mkdir(join(dir, 'nested'))
  await mkdir(join(dir, '..cache'))
  await writeFile(icon, '<svg/>')
  await writeFile(dotted, 'residue')
  await writeFile(outFile, 'secret')
  const host = await createMockHost(t, {
    workspaces: [{ id: 'ws-1', path: dir, sessionIds: ['s-1'], async insertSessionBefore() {} }],
  })
  const res = await host.service.purgeResidues({ sessionId: 's-1', paths: [a, icon, dotted, outFile] })
  assert.deepEqual([...res.removed].sort(), [a, icon, dotted].sort())
  assert.equal(res.failed.length, 1)
  assert.equal(res.failed[0].path, outFile)
  assert.equal(existsSync(a), false)
  assert.equal(existsSync(icon), false)
  assert.equal(existsSync(dotted), false, 'a first segment beginning with ".." is still inside the workspace')
  assert.equal(existsSync(keep), true)
  assert.equal(existsSync(outFile), true, 'a path outside the workspace is never touched')

  // Empty request is a no-op.
  assert.deepEqual(await host.service.purgeResidues({ sessionId: 's-1', paths: [] }), { removed: [], failed: [] })
})

test('the baseline mtime guard never deletes a pre-existing file the scan missed', async t => {
  const dir = await scratch('chat-toolbox-baseline-guard-')
  const oldFile = join(dir, 'old.txt')
  await writeFile(oldFile, 'old')
  utimesSync(oldFile, new Date('2000-01-01T00:00:00Z'), new Date('2000-01-01T00:00:00Z'))
  const host = await createMockHost(t, {
    workspaces: [{ id: 'ws-1', path: dir, sessionIds: ['s-1'], async insertSessionBefore() {} }],
  })
  const sessionId = 's-1'
  const msgId = 'm-1'
  host.service.snapshots.setActiveMessage(sessionId, msgId)
  await host.service.recordBaseline(sessionId, msgId)
  // Simulate the baseline having missed old.txt (e.g. an unreadable directory at scan time).
  host.service.baselines.get(msgId).entries.delete('old.txt')
  const fresh = join(dir, 'new.png')
  await writeFile(fresh, 'x')

  const events = makeEvents([userMsg(msgId, 'go')])
  await host.service.restoreFilesForRecall(events, 0)

  assert.equal(existsSync(oldFile), true, 'old file missed by the baseline must survive the mtime guard')
  assert.equal(existsSync(fresh), false, 'freshly created file is still removed')
})

test('requiresFileUndo flags a real file recall and refuses an evicted redo', async t => {
  const dirs = [await scratch('r1-'), await scratch('r2-')]
  let child = 0
  const host = await createMockHost(t, {
    serviceConfig: { maxRedo: 1 },
    workspaces: dirs.map((path, i) => ({ id: `ws-${i}`, path, sessionIds: [`s-${i + 1}`], async insertSessionBefore() {} })),
    onCreate: () => ({ sessionId: `s-child-${++child}` }),
  })
  const { service } = host
  for (const [i, dir] of dirs.entries()) {
    const file = join(dir, 'a.txt')
    await writeFile(file, 'original')
    const id = `s-${i + 1}`
    host.observations.set(id, { events: makeEvents([userMsg('m', 'x')]) })
    service.snapshots.setActiveMessage(id, 'm')
    await service.recordBaseline(id, 'm')
    await service.snapshots.capture(id, file)
    await writeFile(file, 'edited')
    const result = await service.recall({ sessionId: id, latest: true })
    if (i === 0) assert.equal(result.requiresFileUndo, true, 'restored files must be flagged')
  }
  assert.equal(service.snapshots.peekRedo('s-child-1'), undefined, 'maxRedo evicted the first redo')
  await assert.rejects(
    service.undoRecall({ originalSessionId: 's-1', newSessionId: 's-child-1', requiresFileUndo: true }),
    { code: 'chatToolbox/undo-failed' },
  )
})

test('a partial file restore retries only the failed path and keeps later edits to restored files', async t => {
  const dir = await scratch('retry-partial-')
  const host = await createMockHost(t, { workspaces: [{ id: 'ws-1', path: dir, sessionIds: ['s-1'], async insertSessionBefore() {} }] })
  const { snapshots } = host.service
  const a = join(dir, 'a.txt')
  const b = join(dir, 'b.txt')
  await writeFile(a, 'old')
  await writeFile(b, 'old')
  snapshots.setActiveMessage('s-1', 'm')
  await host.service.recordBaseline('s-1', 'm')
  await snapshots.capture('s-1', a)
  await snapshots.capture('s-1', b)
  await writeFile(a, 'edited')
  await writeFile(b, 'edited')
  let busy = true
  snapshots.io = { ...snapshots.io, async writeFile(path, bytes) {
    if (busy && path === b) throw new Error('busy')
    await writeFile(path, bytes)
  } }
  const events = makeEvents([userMsg('m', 'work')])
  const first = await host.service.restoreFilesForRecall(events, 0, 's-child')
  assert.equal(await readFile(a, 'utf8'), 'old')
  assert.equal(await readFile(b, 'utf8'), 'edited')
  assert.ok(first.failed.some(item => item.path === b))

  await writeFile(a, 'new edit')
  busy = false
  await host.service.restoreFilesForRecall(events, 0, 's-child')
  assert.equal(await readFile(b, 'utf8'), 'old', 'the failed file is restored on retry')
  assert.equal(await readFile(a, 'utf8'), 'new edit', 'a later edit to an already restored file survives')
})
