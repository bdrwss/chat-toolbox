import test from 'node:test'
import assert from 'node:assert/strict'
import { createMcpConsole } from '../../src/mcp/console.js'
import { createRow, createEditor as createFakeEditor, createConsoleManager as createFakeManager } from '../fixtures/mcp-fixtures.js'

function createCtx({ manager, editor } = {}) {
  const services = new Map()
  if (manager !== undefined) services.set('mcpManager', manager)
  if (editor !== undefined) services.set('configEditor', editor)
  return { get: name => services.get(name) }
}

test('overview reports a missing manager or editor instead of throwing', () => {
  const none = createMcpConsole(createCtx()).overview()
  assert.deepEqual(none, { available: false, writable: false, unavailableReason: 'manager-missing', servers: [] })

  const managerOnly = createMcpConsole(createCtx({ manager: createFakeManager() })).overview()
  assert.deepEqual(managerOnly, { available: true, writable: false, unavailableReason: 'editor-missing', servers: [] })

  const editorOnly = createMcpConsole(createCtx({ editor: createFakeEditor(createRow()) })).overview()
  assert.equal(editorOnly.available, false)
  assert.equal(editorOnly.writable, true)
  assert.deepEqual(editorOnly.servers, [])
})

test('one overview uses one consistent manager snapshot', () => {
  const row = createRow({ config: { servers: { saved: { command: 'local' } } } })
  let calls = 0
  const manager = { list() {
    calls++
    return [{ name: 'saved', status: { state: 'disabled' } }, { name: `runtime-${calls}` }]
  } }
  const result = createMcpConsole(createCtx({ editor: createFakeEditor(row), manager })).overview()
  assert.deepEqual(result.servers.map(server => server.name), ['saved', 'runtime-1'])
  assert.equal(calls, 1)
})

test('overview reports an editor without the manager row', () => {
  const overview = createMcpConsole(createCtx({ editor: createFakeEditor(undefined), manager: createFakeManager() })).overview()
  assert.deepEqual(overview, {
    available: true,
    writable: false,
    unavailableReason: 'entry-missing',
    servers: [],
  })
})

test('overview classifies configured, inherited, overridden, registered, and retained servers', () => {
  const row = createRow({
    config: {
      servers: {
        firecrawl: { transport: 'streamable-http', url: 'https://mcp.firecrawl.dev/v2/mcp', enabled: true },
        github: { transport: 'stdio', command: 'npx', args: ['-y'], enabled: false },
      },
    },
    inherited: {
      servers: { github: { transport: 'stdio', command: 'npx', args: ['-y'], enabled: true } },
    },
  })
  const manager = createFakeManager({
    views: [
      { name: 'firecrawl', configured: true, status: { state: 'connected', toolCount: 3, connectedAt: 1 } },
      { name: 'github', configured: true, status: { state: 'disabled' } },
      { name: 'plugin-server', configured: true, status: { state: 'connected', toolCount: 1 } },
      { name: 'ghost', configured: false, status: { state: 'failed', reason: 'cleanup', result: { closeConfirmed: false } } },
    ],
  })
  const overview = createMcpConsole(createCtx({ editor: createFakeEditor(row), manager })).overview()

  assert.equal(overview.available, true)
  assert.equal(overview.writable, true)
  assert.equal(overview.entryId, 'mcp-manager')
  assert.equal(overview.documentPath, '/home/.dsh/profiles/desktop/cordis.patch.yml')
  assert.deepEqual(overview.servers.map(server => [server.name, server.source, server.origin]), [
    ['firecrawl', 'configured', 'user'],
    ['github', 'configured', 'inherited'],
    ['plugin-server', 'registered', undefined],
    ['ghost', 'retained', undefined],
  ])
  const [firecrawl, github, pluginServer, ghost] = overview.servers
  assert.equal(firecrawl.overridden, undefined)
  assert.equal(firecrawl.toolNamespace, 'mcp__firecrawl__')
  assert.deepEqual(firecrawl.status, { state: 'connected', toolCount: 3 })
  assert.equal(github.overridden, true, 'the profile override differs from the inherited entry')
  assert.deepEqual(github.draft, {
    transport: 'stdio',
    enabled: false,
    command: 'npx',
    args: ['-y'],
    env: {},
    cwd: '',
  })
  assert.equal(pluginServer.draft, undefined)
  assert.deepEqual(ghost.status, { state: 'failed', reason: 'cleanup', closeConfirmed: false })
})

test('overview falls back to a synthetic status when the manager has not listed a server yet', () => {
  const row = createRow({ config: { servers: { on: { transport: 'stdio', command: 'x' }, off: { transport: 'stdio', command: 'x', enabled: false } } } })
  const withManager = createMcpConsole(createCtx({ editor: createFakeEditor(row), manager: createFakeManager() })).overview()
  assert.deepEqual(withManager.servers.map(server => server.status.state), ['connecting', 'disabled'])

  const rowWithoutManager = createRow({ config: { servers: { on: { transport: 'stdio', command: 'x' } } } })
  const withoutManager = createMcpConsole(createCtx({ editor: createFakeEditor(rowWithoutManager) })).overview()
  assert.deepEqual(withoutManager.servers.map(server => server.status.state), ['unknown'])
})

test('overview turns a throwing configuration read into a readable entry-missing state', () => {
  const editor = createFakeEditor(undefined)
  editor.configuration = () => { throw new Error('profile unavailable') }
  const overview = createMcpConsole(createCtx({ editor, manager: createFakeManager() })).overview()
  assert.equal(overview.writable, false)
  assert.equal(overview.unavailableReason, 'entry-missing')
  assert.equal(overview.detail, 'profile unavailable')
})

test('statuses reads the manager only and normalizes each status', () => {
  const manager = createFakeManager({
    views: [
      { name: 'a', configured: true, status: { state: 'connected', toolCount: 2 } },
      { name: 'b', configured: false, status: { state: 'closed', result: { closeConfirmed: true } } },
      { nope: true },
    ],
  })
  assert.deepEqual(createMcpConsole(createCtx({ manager })).statuses(), {
    servers: [
      { name: 'a', configured: true, status: { state: 'connected', toolCount: 2 } },
      { name: 'b', configured: false, status: { state: 'closed', closeConfirmed: true } },
    ],
  })
  assert.deepEqual(createMcpConsole(createCtx()).statuses(), { servers: [] })
})

test('overview and polls expose only real, valid invocation counters and sanitized errors', () => {
  const manager = createFakeManager({ views: [
    { name: 'zero', status: { state: 'connected', toolCount: 11, toolCallCount: 0 } },
    { name: 'calls', toolCallCount: 25, status: { state: 'connected', toolCount: 1 } },
    { name: 'unknown', status: { state: 'failed', toolCount: 9, lastError: 'HTTP 403 Authorization: Bearer HIDDEN' } },
    ...[-1, 1.5, Infinity, Number.MAX_SAFE_INTEGER + 1, '5'].map((toolCallCount, index) => ({
      name: 'bad' + index, status: { state: 'closed', toolCount: 5, toolCallCount },
    })),
  ] })
  const api = createMcpConsole(createCtx({ manager, editor: createFakeEditor(createRow()) }))
  for (const { servers } of [api.overview(), api.statuses()]) {
    assert.equal(servers[0].status.toolCallCount, 0)
    assert.equal(servers[1].status.toolCallCount, 25)
    assert.ok(servers.slice(2).every(({ status }) => !Object.hasOwn(status, 'toolCallCount')))
    assert.match(servers[2].status.lastError, /HTTP 403/)
    assert.doesNotMatch(servers[2].status.lastError, /HIDDEN/)
  }
  assert.deepEqual(manager.calls, [])
})

test('first write is checked under the editor lock even when inherited entries are unchanged', async () => {
  const base = { servers: { shared: { command: 'base' } } }
  const row = createRow({ config: base, inherited: base, override: { other: 42 } })
  const api = createMcpConsole(createCtx({ editor: createFakeEditor(row) }))
  const request = { name: 'new', draft: { transport: 'stdio', command: 'demo' } }
  assert.equal(api.overview().requiresInheritanceConfirmation, true)
  await assert.rejects(api.save(request), { code: 'mcp-confirm-inheritance' })
  await assert.rejects(api.remove({ name: 'shared', restore: true }), { code: 'mcp-confirm-inheritance' })
  assert.deepEqual(row.override, { other: 42 })
  await api.save({ ...request, confirmInheritance: true })
  assert.equal(api.overview().requiresInheritanceConfirmation, false)
  assert.equal(row.override.servers.shared.command, 'base')
  await api.save({ ...request, originalName: 'new' })
  assert.deepEqual(Object.keys(row.override.servers), ['shared', 'new'])
  assert.equal(createMcpConsole(createCtx({ editor: createFakeEditor(createRow({
    config: base, inherited: base, override: base,
  })) })).overview().requiresInheritanceConfirmation, false)
})

test('probe uses a measured fallback, respects cancellation, and bounds failure details', async t => {
  const now = t.mock.method(performance, 'now', () => 10)
  const manager = createFakeManager({ probeResult: {
    ok: false, message: 'failed https://user:HIDDEN@local.invalid/path?sig=HIDDEN',
    durationMs: -1, cleanupError: 'cleanup API_KEY=HIDDEN',
  } })
  const api = createMcpConsole(createCtx({ manager }))
  const pending = api.probe({ name: 'demo' })
  now.mock.mockImplementation(() => 27.5)
  const result = await pending
  assert.equal(result.durationMs, 17.5)
  assert.doesNotMatch(result.message + result.cleanupError, /HIDDEN/)
  const controller = new AbortController()
  const aborted = api.probe({ name: 'demo' }, controller.signal)
  controller.abort()
  await assert.rejects(aborted, { name: 'AbortError' })
  await assert.rejects(api.probe({ name: 'demo' }, controller.signal), { name: 'AbortError' })
  assert.equal(manager.calls.length, 2)
  const failing = createMcpConsole(createCtx({ manager: { list() { throw new Error('bad Bearer HIDDEN') } } }))
  assert.throws(() => failing.statuses(), error => error.code === 'mcp-failed' && !error.message.includes('HIDDEN'))
})

test('save adds one server and preserves the rest of the config', async () => {
  const row = createRow({
    config: {
      servers: { firecrawl: { transport: 'streamable-http', url: 'https://mcp.firecrawl.dev/v2/mcp', enabled: true } },
      other: { keep: true },
    },
  })
  const editor = createFakeEditor(row)
  const console = createMcpConsole(createCtx({ editor, manager: createFakeManager() }))
  const result = await console.save({
    name: 'github',
    draft: { transport: 'stdio', command: 'npx', args: ['-y', 'server'], env: { TOKEN: { js: 'process.env.TOKEN' } }, enabled: true },
  })
  assert.deepEqual(result, { name: 'github', entryId: 'mcp-manager' })
  assert.deepEqual(editor.calls[0].entry, row.entry)
  assert.deepEqual(row.entry.options.config, {
    servers: {
      firecrawl: { transport: 'streamable-http', url: 'https://mcp.firecrawl.dev/v2/mcp', enabled: true },
      github: { transport: 'stdio', command: 'npx', args: ['-y', 'server'], env: { TOKEN: { __jsExpr: 'process.env.TOKEN' } }, enabled: true },
    },
    other: { keep: true },
  })
})

test('an edit cannot silently recreate a server removed while waiting for the profile lock', async () => {
  const row = createRow({ config: { servers: { old: { command: 'a' } } } })
  const current = { servers: {} }
  const editor = createFakeEditor(row, { current })
  const api = createMcpConsole(createCtx({ editor }))
  await assert.rejects(api.save({ name: 'old', originalName: 'old', draft: { command: 'b' } }), { code: 'mcp-unknown-server' })
  assert.deepEqual(current.servers, {})
})

test('save renames one server in the same write', async () => {
  const row = createRow({ config: { servers: { old: { transport: 'stdio', command: 'a', enabled: true } } } })
  const editor = createFakeEditor(row)
  const console = createMcpConsole(createCtx({ editor }))
  await console.save({ name: 'new', originalName: 'old', draft: { transport: 'stdio', command: 'b', enabled: true } })
  assert.deepEqual(Object.keys(row.entry.options.config.servers), ['new'])
  assert.equal(row.entry.options.config.servers.new.command, 'b')
})

test('save refuses a taken name, an unknown rename source, and an invalid draft', async () => {
  const row = createRow({ config: { servers: { taken: { transport: 'stdio', command: 'a' } } } })
  const manager = createFakeManager({ views: [{ name: 'registered', configured: true, status: { state: 'connected', toolCount: 0 } }] })
  const console = createMcpConsole(createCtx({ editor: createFakeEditor(row), manager }))

  await assert.rejects(
    console.save({ name: 'taken', draft: { transport: 'stdio', command: 'x' } }),
    error => error.code === 'mcp-invalid' && error.details.errors.name === 'mcpErrorNameTaken',
  )
  await assert.rejects(
    console.save({ name: 'registered', draft: { transport: 'stdio', command: 'x' } }),
    error => error.code === 'mcp-invalid' && error.details.errors.name === 'mcpErrorNameTaken',
  )
  await assert.rejects(
    console.save({ name: 'new', originalName: 'missing', draft: { transport: 'stdio', command: 'x' } }),
    error => error.code === 'mcp-unknown-server',
  )
  await assert.rejects(
    console.save({ name: 'bad name', draft: { transport: 'stdio', command: 'x' } }),
    error => error.code === 'mcp-invalid' && error.details.errors.name === 'mcpErrorNamePattern',
  )
  await assert.rejects(console.save({ name: 'x' }), error => error.code === 'mcp-invalid')

  // A concurrent writer can add the name between validation and the write; the
  // change function refuses it instead of overwriting the other entry.
  const racing = createMcpConsole(createCtx({
    editor: createFakeEditor(createRow(), { current: { servers: { taken: { transport: 'stdio', command: 'x' } } } }),
  }))
  await assert.rejects(
    racing.save({ name: 'taken', draft: { transport: 'stdio', command: 'x' } }),
    error => error.code === 'mcp-name-taken',
  )
})

test('save wraps a generic ConfigEditor failure and keeps a coded one', async () => {
  const row = createRow()
  const generic = createMcpConsole(createCtx({ editor: createFakeEditor(row, { editError: new Error('overridden by a home patch') }) }))
  await assert.rejects(
    generic.save({ name: 'x', draft: { transport: 'stdio', command: 'x' } }),
    error => error.code === 'mcp-save-failed' && /home patch/.test(error.message),
  )

  const coded = createMcpConsole(createCtx({
    editor: createFakeEditor(row, { editError: Object.assign(new Error('coded'), { code: 'mcp-name-taken' }) }),
  }))
  await assert.rejects(coded.save({ name: 'x', draft: { transport: 'stdio', command: 'x' } }), error => error.code === 'mcp-name-taken')
})

test('remove deletes a user server, refuses an inherited one, and restores it on request', async () => {
  const inheritedEntry = { transport: 'stdio', command: 'base', enabled: true }
  const row = createRow({
    config: { servers: { mine: { transport: 'stdio', command: 'mine' }, base: { transport: 'stdio', command: 'edited' } } },
    inherited: { servers: { base: inheritedEntry } },
  })
  const console = createMcpConsole(createCtx({ editor: createFakeEditor(row) }))

  await assert.rejects(console.remove({ name: 'missing' }), error => error.code === 'mcp-unknown-server')
  await assert.rejects(console.remove({ name: 'base' }), error => error.code === 'mcp-inherited')
  await assert.rejects(console.remove({ name: 'mine', restore: true }), error => error.code === 'mcp-inherited')
  assert.deepEqual(await console.remove({ name: 'mine' }), { removed: true })
  assert.deepEqual(Object.keys(row.entry.options.config.servers), ['base'])
  assert.deepEqual(await console.remove({ name: 'base', restore: true }), { removed: true })
  assert.deepEqual(row.entry.options.config.servers.base, inheritedEntry)
})

test('remove wraps a generic ConfigEditor failure', async () => {
  const console = createMcpConsole(createCtx({
    editor: createFakeEditor(createRow(), { editError: new Error('locked') }),
  }))
  await assert.rejects(console.remove({ name: 'x' }), error => error.code === 'mcp-save-failed' && /locked/.test(error.message))
})

test('probe normalizes success and failure and passes the caller signal', async () => {
  const signal = new AbortController().signal
  const manager = createFakeManager({
    probeResult: {
      ok: true,
      serverInfo: { name: 'demo', version: '1.0.0' },
      toolNames: ['a', 'b'],
      truncated: false,
      durationMs: 12,
      closeConfirmed: true,
      cleanupError: 'late',
    },
  })
  const console = createMcpConsole(createCtx({ manager }))
  assert.deepEqual(await console.probe({ name: 'demo' }, signal), {
    ok: true,
    serverInfo: { name: 'demo', version: '1.0.0' },
    durationMs: 12,
    toolNames: ['a', 'b'],
    truncated: false,
    closeConfirmed: true,
    cleanupError: 'late',
  })
  assert.equal(manager.calls[0].name, 'demo')
  assert.equal(manager.calls[0].options.signal, signal)
  assert.equal(manager.calls[0].options.timeoutMs, 30_000)

  const failing = createMcpConsole(createCtx({
    manager: createFakeManager({ probeResult: { ok: false, stage: 'list', message: 'tools/list failed', durationMs: 8, closeConfirmed: true } }),
  }))
  assert.deepEqual(await failing.probe({ name: 'demo' }), {
    ok: false,
    stage: 'list',
    message: 'tools/list failed',
    durationMs: 8,
    toolNames: [],
    truncated: false,
    closeConfirmed: true,
  })
})

test('probe and restart report a missing manager, invalid names, and failures', async () => {
  await assert.rejects(createMcpConsole(createCtx()).probe({ name: 'x' }), error => error.code === 'mcp-unavailable')
  await assert.rejects(createMcpConsole(createCtx()).restart({ name: 'x' }), error => error.code === 'mcp-unavailable')
  await assert.rejects(
    createMcpConsole(createCtx({ manager: createFakeManager() })).probe({}),
    error => error.code === 'mcp-invalid',
  )
  await assert.rejects(
    createMcpConsole(createCtx({ manager: createFakeManager({ probeError: new Error('configuration is changing') }) })).probe({ name: 'x' }),
    error => error.code === 'mcp-probe-failed' && /changing/.test(error.message),
  )
  assert.deepEqual(
    await createMcpConsole(createCtx({ manager: createFakeManager() })).restart({ name: 'x' }),
    { restarted: true },
  )
  await assert.rejects(
    createMcpConsole(createCtx({ manager: createFakeManager({ restartError: new Error('cleanup incomplete') }) })).restart({ name: 'x' }),
    error => error.code === 'mcp-restart-failed' && /cleanup/.test(error.message),
  )
})

test('save and remove require the configuration editor', async () => {
  const console = createMcpConsole(createCtx({ manager: createFakeManager() }))
  await assert.rejects(console.save({ name: 'x', draft: { transport: 'stdio', command: 'x' } }), error => error.code === 'mcp-unavailable')
  await assert.rejects(console.remove({ name: 'x' }), error => error.code === 'mcp-unavailable')
})

test('save and overview keep a __proto__ server name and env key', async () => {
  const row = createRow({ config: { servers: {} } })
  const console = createMcpConsole(createCtx({ editor: createFakeEditor(row) }))
  await console.save({
    name: '__proto__',
    draft: { transport: 'stdio', command: 'npx', args: [], env: { ['__proto__']: 'v' }, cwd: '', enabled: true },
  })
  const servers = row.entry.options.config.servers
  assert.deepEqual(Object.keys(servers), ['__proto__'])
  assert.equal(Object.getPrototypeOf(servers), Object.prototype)
  assert.deepEqual(servers['__proto__'].env, { ['__proto__']: 'v' })
  assert.deepEqual(
    console.overview().servers.map(server => [server.name, server.draft.env]),
    [['__proto__', { ['__proto__']: 'v' }]],
  )

  const inherited = createRow({
    config: { servers: { ['__proto__']: { transport: 'stdio', command: 'edited' } } },
    inherited: { servers: { ['__proto__']: { transport: 'stdio', command: 'base' } } },
  })
  await createMcpConsole(createCtx({ editor: createFakeEditor(inherited) })).remove({ name: '__proto__', restore: true })
  assert.deepEqual(inherited.entry.options.config.servers['__proto__'], { transport: 'stdio', command: 'base' })
})

test('a servers map stored as a !!js expression is opaque and refused', async () => {
  const row = createRow({ config: { servers: { __jsExpr: 'makeServers()' } } })
  const console = createMcpConsole(createCtx({ editor: createFakeEditor(row), manager: createFakeManager() }))
  assert.deepEqual(console.overview().servers, [])
  await assert.rejects(
    console.save({ name: 'x', draft: { transport: 'stdio', command: 'x' } }),
    error => error.code === 'mcp-invalid' && /expression/.test(error.message),
  )
  await assert.rejects(
    console.remove({ name: 'x' }),
    error => error.code === 'mcp-invalid' && /expression/.test(error.message),
  )
})
