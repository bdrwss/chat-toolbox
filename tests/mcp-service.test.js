import './isolated-home.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Context } from '@deepseek-ai/cordis'
import { RemoteError } from '@deepseek-ai/dsh-typert-protocol'
import ChatToolboxService, { createHostManifest } from '../index.js'
import TYPERT_REMOTE from '../remote.js'

function createRow({ id = 'mcp-manager', config = {}, inherited = {} } = {}) {
  return {
    entry: { options: { id, name: '@deepseek-ai/dsh-mcp-manager', config }, fiber: { state: 'active' } },
    inherited,
    override: config,
  }
}

function createEditor(row, { editError, onEdit } = {}) {
  return {
    documentPath: '/home/.dsh/profiles/desktop/cordis.patch.yml',
    configuration: () => (row === undefined ? [] : [row]),
    async edit(entry, change) {
      if (editError !== undefined) throw editError
      const next = change(entry.options.config ?? {}, row?.inherited ?? {})
      entry.options.config = next
      if (row !== undefined) row.override = next
      onEdit?.(next)
    },
  }
}

function createManager({ views = [], probeResult, probeError, restartError } = {}) {
  const calls = []
  return {
    list: () => views,
    async probe(name, options) {
      calls.push({ op: 'probe', name, options })
      if (probeError !== undefined) throw probeError
      return probeResult ?? { ok: true, toolNames: ['a'], truncated: false, durationMs: 1, closeConfirmed: true }
    },
    async restart(name) {
      calls.push({ op: 'restart', name })
      if (restartError !== undefined) throw restartError
    },
    calls,
  }
}

async function createService({ manager, editor } = {}) {
  const ctx = new Context()
  const services = {
    typert: { register: () => () => {} },
    sessions: {},
    sessionController: {},
    sessionQuery: {},
    agents: {},
    agentDefaultModel: {},
    workspaceRegistry: {},
    remoteAccess: { allows: () => true },
    llm: {},
  }
  if (manager !== undefined) services.mcpManager = manager
  if (editor !== undefined) services.configEditor = editor
  for (const [name, impl] of Object.entries(services)) {
    ctx.provide(name)
    ctx[name] = impl
  }
  const fork = ctx.plugin(ChatToolboxService, { pruneOnStartup: false, persist: false })
  await fork
  const service = ctx.get('chatToolbox')
  assert.ok(service, 'chatToolbox service is registered')
  return {
    service,
    async dispose() {
      await fork.dispose()
      await ctx.fiber.dispose()
    },
  }
}

test('the service exposes the MCP console through the chatToolbox namespace', async () => {
  const row = createRow({ config: { servers: { demo: { transport: 'stdio', command: 'npx', enabled: true } } } })
  const manager = createManager({ views: [{ name: 'demo', configured: true, status: { state: 'connected', toolCount: 2 } }] })
  const host = await createService({ manager, editor: createEditor(row) })
  try {
    const overview = await host.service.mcpOverview()
    assert.equal(overview.writable, true)
    assert.equal(overview.entryId, 'mcp-manager')
    assert.equal(overview.servers[0].name, 'demo')
    assert.deepEqual(overview.servers[0].status, { state: 'connected', toolCount: 2 })

    assert.deepEqual(await host.service.mcpStatuses(), {
      servers: [{ name: 'demo', configured: true, status: { state: 'connected', toolCount: 2 } }],
    })

    assert.deepEqual(
      await host.service.mcpSaveServer({
        name: 'other',
        draft: { transport: 'streamable-http', url: 'https://mcp.example.com/mcp', enabled: true },
      }),
      { name: 'other', entryId: 'mcp-manager' },
    )
    assert.equal(row.entry.options.config.servers.other.url, 'https://mcp.example.com/mcp')

    assert.deepEqual(await host.service.mcpRemoveServer({ name: 'other' }), { removed: true })
    assert.equal(row.entry.options.config.servers.other, undefined)

    assert.deepEqual(await host.service.mcpProbeServer({ name: 'demo' }), {
      ok: true,
      durationMs: 1,
      toolNames: ['a'],
      truncated: false,
      closeConfirmed: true,
    })
    assert.deepEqual(await host.service.mcpRestartServer({ name: 'demo' }), { restarted: true })
    assert.deepEqual(manager.calls.map(call => call.op), ['probe', 'restart'])
  } finally {
    await host.dispose()
  }
})

test('the service reports console failures as chatToolbox/mcp-* RemoteErrors', async () => {
  const manager = createManager({ restartError: new Error('cleanup incomplete') })
  const host = await createService({ manager })
  try {
    await assert.rejects(
      () => host.service.mcpSaveServer({ name: 'x', draft: { transport: 'stdio', command: 'x' } }),
      error => error instanceof RemoteError && error.code === 'chatToolbox/mcp-unavailable',
    )
    await assert.rejects(
      () => host.service.mcpRestartServer({ name: 'x' }),
      error => error instanceof RemoteError && error.code === 'chatToolbox/mcp-restart-failed' && /cleanup/.test(error.message),
    )
  } finally {
    await host.dispose()
  }
})

test('a manager failure inside a status read becomes mcp-failed instead of leaking', async () => {
  const manager = {
    list() { throw new Error('manager exploded') },
    async probe() { throw new Error('unused') },
    async restart() {},
  }
  const host = await createService({ manager, editor: createEditor(createRow()) })
  try {
    await assert.rejects(
      () => host.service.mcpStatuses(),
      error => error instanceof RemoteError && error.code === 'chatToolbox/mcp-failed' && /exploded/.test(error.message),
    )
  } finally {
    await host.dispose()
  }
})

test('an aborted signal stops an MCP call before it reaches the console', async () => {
  const host = await createService({ manager: createManager() })
  try {
    const controller = new AbortController()
    controller.abort()
    await assert.rejects(() => host.service.mcpOverview(controller.signal), error => error.name === 'AbortError')
    await assert.rejects(
      () => host.service.mcpSaveServer({ name: 'x', draft: { transport: 'stdio', command: 'x' } }, controller.signal),
      error => error.name === 'AbortError',
    )
  } finally {
    await host.dispose()
  }
})

test('MCP Remote descriptors validate input, results, and invocation arity', () => {
  const overview = TYPERT_REMOTE.methods['chatToolbox/mcpOverview']
  assert.deepEqual(overview.parameters, [])
  assert.deepEqual(overview.cancellation, { parameter: 'signal' })
  const overviewResult = overview.result.create().parse({
    available: true,
    writable: true,
    entryId: 'mcp-manager',
    unavailableReason: undefined,
    servers: [{
      name: 'demo',
      source: 'configured',
      origin: 'user',
      toolNamespace: 'mcp__demo__',
      draft: { transport: 'stdio', command: { js: 'process.env.MCP_CMD' }, enabled: true },
      status: { state: 'connected', toolCount: 1 },
    }],
  })
  assert.equal(overviewResult.servers[0].draft.command.js, 'process.env.MCP_CMD')

  const save = TYPERT_REMOTE.methods['chatToolbox/mcpSaveServer']
  const saveInput = save.input({ strict: true }).create()
  const request = { name: 'demo', draft: { transport: 'stdio', command: 'npx', enabled: true } }
  assert.deepEqual(saveInput.parse({ request }), { request })
  assert.throws(() => saveInput.parse({ request: { ...request, extra: true } }))
  assert.throws(() => saveInput.parse({ request: { name: '', draft: request.draft } }))
  assert.throws(() => saveInput.parse({ request: { name: 'demo', draft: { transport: 'grpc' } } }))

  const probe = TYPERT_REMOTE.methods['chatToolbox/mcpProbeServer']
  assert.deepEqual(
    probe.result.create().parse({ ok: false, stage: 'connect', message: 'boom', durationMs: 3, toolNames: [], truncated: false, closeConfirmed: true }),
    { ok: false, stage: 'connect', message: 'boom', durationMs: 3, toolNames: [], truncated: false, closeConfirmed: true },
  )
  assert.throws(() => probe.result.create().parse({ ok: true }))

  // A no-parameter method receives only the signal; a request method receives the
  // request and the signal, exactly like the other chatToolbox endpoints.
  const signal = new AbortController().signal
  const calls = []
  overview.invoke({ chatToolbox: { mcpOverview(...args) { calls.push(args); return 'overview' } } }, {}, signal)
  assert.deepEqual(calls[0], [signal])
  save.invoke({ chatToolbox: { mcpSaveServer(...args) { calls.push(args); return 'saved' } } }, { request }, signal)
  assert.deepEqual(calls[1], [request, signal])
})

test('the host manifest declares every MCP method and its types', () => {
  const manifest = createHostManifest()
  const members = manifest.model.services[0].members.map(member => member.name)
  for (const name of ['mcpOverview', 'mcpStatuses', 'mcpSaveServer', 'mcpRemoveServer', 'mcpProbeServer', 'mcpRestartServer']) {
    assert.ok(members.includes(name), `missing manifest member: ${name}`)
  }
  const types = manifest.model.services[0].types.map(type => type.name)
  for (const name of ['McpOverview', 'McpStatusesResult', 'McpSaveRequest', 'McpRemoveRequest', 'McpProbeResultView', 'McpRestartResult']) {
    assert.ok(types.includes(name), `missing manifest type: ${name}`)
  }
})
