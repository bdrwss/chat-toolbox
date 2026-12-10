import test from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import renderer from 'react-test-renderer'
import { McpSettingsPage, mcpSettingsZh } from '../src/mcp/page.js'

const { act } = renderer
const h = React.createElement

function createTranslator(dict) {
  return (key, params = {}) => {
    let text = dict[key] ?? key
    for (const [name, value] of Object.entries(params)) text = text.replaceAll(`{${name}}`, String(value))
    return text
  }
}

/** Concatenated text of one rendered node, instances included. */
function textOfNode(node) {
  if (node === null || node === undefined) return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOfNode).join(' ')
  if (Array.isArray(node.children)) return textOfNode(node.children)
  return ''
}

function envelope(value) {
  return { ok: true, value }
}

function failure(message) {
  return { ok: false, error: { message } }
}

function createRemote({ overview, statuses, save, remove, probe, restart } = {}) {
  const calls = []
  return {
    calls,
    async mcpOverview(request, signal) {
      calls.push({ op: 'overview', request, signal, argCount: arguments.length })
      return typeof overview === 'function' ? overview() : envelope(overview)
    },
    async mcpStatuses(request, signal) {
      calls.push({ op: 'statuses', request, signal, argCount: arguments.length })
      return envelope(statuses ?? { servers: [] })
    },
    async mcpSaveServer(request, signal) {
      calls.push({ op: 'save', request, signal })
      if (save instanceof Error) return failure(save.message)
      return envelope(save ?? { name: request.name, entryId: 'mcp-manager' })
    },
    async mcpRemoveServer(request, signal) {
      calls.push({ op: 'remove', request, signal })
      if (remove instanceof Error) return failure(remove.message)
      return envelope(remove ?? { removed: true })
    },
    async mcpProbeServer(request, signal) {
      calls.push({ op: 'probe', request, signal })
      if (probe instanceof Error) return failure(probe.message)
      return envelope(probe ?? { ok: true, durationMs: 12, toolNames: ['a', 'b'], truncated: false, closeConfirmed: true })
    },
    async mcpRestartServer(request, signal) {
      calls.push({ op: 'restart', request, signal })
      if (restart instanceof Error) return failure(restart.message)
      return envelope(restart ?? { restarted: true })
    },
  }
}

async function flush() {
  await act(async () => { await Promise.resolve() })
}

async function mount(remote, dict = mcpSettingsZh) {
  const t = createTranslator(dict)
  let tree
  await act(async () => { tree = renderer.create(h(McpSettingsPage, { remote, t })) })
  await flush()
  return tree
}

function pageText(tree) {
  return textOfNode(tree.toJSON())
}

function buttons(tree) {
  return tree.root.findAll(node => node.type === 'button')
}

function buttonByText(tree, label) {
  return buttons(tree).find(node => textOfNode(node.children).includes(label))
}

function inputById(tree, id) {
  return tree.root.findAll(node => node.type === 'input' && node.props.id === id)[0]
}

function textareaById(tree, id) {
  return tree.root.findAll(node => node.type === 'textarea' && node.props.id === id)[0]
}

function serverOverview(overrides = {}) {
  return {
    available: true,
    writable: true,
    entryId: 'mcp-manager',
    documentPath: '/home/.dsh/profiles/desktop/cordis.patch.yml',
    servers: [
      {
        name: 'firecrawl',
        source: 'configured',
        origin: 'user',
        toolNamespace: 'mcp__firecrawl__',
        draft: { transport: 'streamable-http', url: 'https://mcp.firecrawl.dev/v2/mcp', enabled: true },
        status: { state: 'connected', toolCount: 3 },
      },
      {
        name: 'github',
        source: 'configured',
        origin: 'inherited',
        overridden: true,
        toolNamespace: 'mcp__github__',
        draft: { transport: 'stdio', command: 'npx', args: ['-y'], env: {}, cwd: '', enabled: false },
        status: { state: 'disabled' },
      },
      {
        name: 'plugin-server',
        source: 'registered',
        toolNamespace: 'mcp__plugin-server__',
        status: { state: 'connected', toolCount: 1 },
      },
      {
        name: 'ghost',
        source: 'retained',
        toolNamespace: 'mcp__ghost__',
        status: { state: 'failed', reason: 'cleanup', closeConfirmed: false },
      },
    ],
    ...overrides,
  }
}

test('the page lists managed, inherited, registered, and retained servers', async () => {
  const remote = createRemote({ overview: serverOverview(), statuses: { servers: [{ name: 'github', configured: true, status: { state: 'reconnecting', attempt: 2, maxAttempts: 10, nextRetryAtMs: 5 } }] } })
  const tree = await mount(remote)
  try {
    const text = pageText(tree)
    assert.match(text, /MCP 服务/)
    assert.match(text, /4 个服务 · 2 已连接 · 0 已停用/)
    assert.match(text, /firecrawl/)
    assert.match(text, /已连接 · 3 个工具/)
    assert.match(text, /用户添加/)
    assert.match(text, /继承/)
    assert.match(text, /已覆盖/)
    assert.match(text, /重连中 · 第 2\/10 次/)
    assert.match(text, /插件注册/)
    assert.match(text, /清理未完成/)
    assert.match(text, /保存位置：\/home\/\.dsh\/profiles\/desktop\/cordis\.patch\.yml/)
    assert.equal(remote.calls[0].op, 'overview')
    assert.equal(remote.calls[0].argCount, 1, 'a zero-parameter method receives only the optional signal')
    assert.equal(remote.calls[1].op, 'statuses')
    assert.equal(remote.calls[1].argCount, 1)
  } finally {
    await act(async () => { tree.unmount() })
  }
})

test('a Gateway-style arity check accepts the no-argument calls', async () => {
  // Reject exactly what DSH's client Gateway rejects: a method with zero
  // business parameters may take only an optional AbortSignal.
  const remote = createRemote({
    overview: serverOverview(),
    statuses: { servers: [] },
  })
  const guarded = {
    ...remote,
    async mcpOverview(...args) {
      if (args.length > 1) throw new Error('client api: chatToolbox/mcpOverview expected 0 business argument(s) plus optional AbortSignal, got 2')
      return remote.mcpOverview(...args)
    },
    async mcpStatuses(...args) {
      if (args.length > 1) throw new Error('client api: chatToolbox/mcpStatuses expected 0 business argument(s) plus optional AbortSignal, got 2')
      return remote.mcpStatuses(...args)
    },
  }
  const tree = await mount(guarded)
  try {
    assert.match(pageText(tree), /firecrawl/)
    assert.equal(pageText(tree).includes('读取 MCP 服务失败'), false)
  } finally {
    await act(async () => { tree.unmount() })
  }
})

test('an unavailable manager or editor explains itself and keeps the page read-only', async () => {
  const managerMissing = await mount(createRemote({
    overview: { available: false, writable: false, unavailableReason: 'manager-missing', servers: [] },
  }))
  try {
    assert.match(pageText(managerMissing), /没有可用的 MCP 管理器/)
    assert.equal(buttonByText(managerMissing, '添加服务').props.disabled, true)
    assert.match(pageText(managerMissing), /还没有 MCP 服务/)
  } finally {
    await act(async () => { managerMissing.unmount() })
  }

  const entryMissing = await mount(createRemote({
    overview: { available: true, writable: false, unavailableReason: 'entry-missing', servers: [] },
  }))
  try {
    assert.match(pageText(entryMissing), /没有找到 MCP 管理器的配置行/)
  } finally {
    await act(async () => { entryMissing.unmount() })
  }
})

test('add and edit run inside a cancellable modal dialog', async () => {
  const remote = createRemote({ overview: serverOverview() })
  const tree = await mount(remote)
  const dialogs = () => tree.root.findAll(node => node.props.role === 'dialog')
  try {
    assert.equal(dialogs().length, 0)
    await act(async () => { buttonByText(tree, '添加服务').props.onClick() })
    assert.equal(dialogs().length, 1)
    assert.equal(dialogs()[0].props['aria-modal'], 'true')
    assert.ok(dialogs()[0].props['aria-labelledby'])
    assert.match(pageText(tree), /添加 MCP 服务/)

    const closeButton = tree.root.findAll(node => node.type === 'button' && node.props['aria-label'] === '关闭弹窗')[0]
    assert.ok(closeButton, 'the dialog has an accessible close button')
    await act(async () => { closeButton.props.onClick() })
    assert.equal(dialogs().length, 0)

    await act(async () => { buttonByText(tree, '编辑').props.onClick() })
    assert.equal(dialogs().length, 1)
    assert.match(pageText(tree), /编辑 firecrawl/)

    const backdrop = tree.root.find(node => typeof node.props.className === 'string' && node.props.className.includes('dsh-mcp-dialog-backdrop'))
    assert.ok(backdrop)
    await act(async () => { backdrop.props.onMouseDown({ target: backdrop, currentTarget: backdrop }) })
    assert.equal(dialogs().length, 0)
  } finally {
    await act(async () => { tree.unmount() })
  }
})

test('the editor validates a draft and saves the transport-shaped entry', async () => {
  const overview = serverOverview({ servers: [] })
  const remote = createRemote({ overview, save: { name: 'demo', entryId: 'mcp-manager' } })
  const tree = await mount(remote)
  try {
    await act(async () => { buttonByText(tree, '添加服务').props.onClick() })
    await act(async () => {
      tree.root.find(node => node.type === 'form').props.onSubmit({ preventDefault() {} })
    })
    await flush()
    assert.match(pageText(tree), /请输入名称/)

    await act(async () => { inputById(tree, 'dsh-mcp-name').props.onChange({ target: { value: 'demo' } }) })
    await act(async () => { inputById(tree, 'dsh-mcp-command').props.onChange({ target: { value: 'npx' } }) })
    await act(async () => { textareaById(tree, 'dsh-mcp-args').props.onChange({ target: { value: '-y\n@modelcontextprotocol/server-demo' } }) })
    await act(async () => { textareaById(tree, 'dsh-mcp-env').props.onChange({ target: { value: 'TOKEN=!!js process.env.TOKEN' } }) })
    await act(async () => {
      tree.root.find(node => node.type === 'form').props.onSubmit({ preventDefault() {} })
    })
    await flush()

    const save = remote.calls.find(call => call.op === 'save')
    assert.deepEqual(save.request, {
      name: 'demo',
      originalName: undefined,
      draft: {
        transport: 'stdio',
        enabled: true,
        startupTimeoutMs: undefined,
        toolCallTimeoutMs: undefined,
        closeTimeoutMs: undefined,
        command: 'npx',
        args: ['-y', '@modelcontextprotocol/server-demo'],
        env: { TOKEN: { js: 'process.env.TOKEN' } },
        cwd: '',
      },
    })
    assert.match(pageText(tree), /已保存；该服务会重建/)
  } finally {
    await act(async () => { tree.unmount() })
  }
})

test('the editor switches to HTTP fields and shows a host failure', async () => {
  const remote = createRemote({ overview: serverOverview({ servers: [] }), save: new Error('overridden by a home patch') })
  const tree = await mount(remote)
  try {
    await act(async () => { buttonByText(tree, '添加服务').props.onClick() })
    await act(async () => { inputById(tree, 'dsh-mcp-name').props.onChange({ target: { value: 'remote' } }) })
    await act(async () => { inputById(tree, 'dsh-mcp-transport-http').props.onChange() })
    assert.equal(textareaById(tree, 'dsh-mcp-headers') !== undefined, true)
    await act(async () => { inputById(tree, 'dsh-mcp-url').props.onChange({ target: { value: 'https://mcp.example.com/mcp' } }) })
    await act(async () => { textareaById(tree, 'dsh-mcp-headers').props.onChange({ target: { value: 'Authorization: Bearer x' } }) })
    await act(async () => {
      tree.root.find(node => node.type === 'form').props.onSubmit({ preventDefault() {} })
    })
    await flush()
    assert.match(pageText(tree), /overridden by a home patch/)
    const save = remote.calls.find(call => call.op === 'save')
    assert.equal(save.request.draft.transport, 'streamable-http')
    assert.deepEqual(save.request.draft.headers, { Authorization: 'Bearer x' })
  } finally {
    await act(async () => { tree.unmount() })
  }
})

test('the enabled switch saves the same entry with the new intent', async () => {
  const remote = createRemote({ overview: serverOverview() })
  const tree = await mount(remote)
  try {
    const toggle = inputById(tree, 'dsh-mcp-enabled-firecrawl')
    await act(async () => { toggle.props.onChange({ target: { checked: false } }) })
    await flush()
    const save = remote.calls.find(call => call.op === 'save')
    assert.equal(save.request.name, 'firecrawl')
    assert.equal(save.request.originalName, 'firecrawl')
    assert.equal(save.request.draft.enabled, false)
    assert.equal(save.request.draft.url, 'https://mcp.firecrawl.dev/v2/mcp')
  } finally {
    await act(async () => { tree.unmount() })
  }
})

test('delete needs a second click, and an inherited server offers restore instead', async () => {
  const remote = createRemote({ overview: serverOverview() })
  const tree = await mount(remote)
  try {
    await act(async () => { buttonByText(tree, '删除').props.onClick() })
    assert.match(pageText(tree), /确认删除/)
    assert.equal(remote.calls.some(call => call.op === 'remove'), false)
    await act(async () => { buttonByText(tree, '确认删除').props.onClick() })
    await flush()
    assert.deepEqual(remote.calls.find(call => call.op === 'remove').request, { name: 'firecrawl' })

    await act(async () => { buttonByText(tree, '恢复继承').props.onClick() })
    await act(async () => { buttonByText(tree, '确认恢复').props.onClick() })
    await flush()
    assert.deepEqual(remote.calls.filter(call => call.op === 'remove')[1].request, { name: 'github', restore: true })
  } finally {
    await act(async () => { tree.unmount() })
  }
})

test('probe and restart report their results on the card', async () => {
  const remote = createRemote({
    overview: serverOverview(),
    probe: { ok: true, serverInfo: { name: 'demo', version: '1.0.0' }, durationMs: 42, toolNames: ['a', 'b', 'c'], truncated: false, closeConfirmed: true },
  })
  const tree = await mount(remote)
  try {
    await act(async () => { buttonByText(tree, '测试连接').props.onClick() })
    await flush()
    assert.match(pageText(tree), /连接成功 · demo 1\.0\.0 · 3 个工具 · 42 ms/)
    await act(async () => { buttonByText(tree, '重启').props.onClick() })
    await flush()
    assert.equal(remote.calls.some(call => call.op === 'restart'), true)
  } finally {
    await act(async () => { tree.unmount() })
  }
})

test('a failed probe shows its stage and message', async () => {
  const remote = createRemote({
    overview: serverOverview(),
    probe: { ok: false, stage: 'list', message: 'tools/list failed', durationMs: 8, toolNames: [], truncated: false, closeConfirmed: true },
  })
  const tree = await mount(remote)
  try {
    await act(async () => { buttonByText(tree, '测试连接').props.onClick() })
    await flush()
    assert.match(pageText(tree), /测试失败（列工具）· tools\/list failed · 8 ms/)
  } finally {
    await act(async () => { tree.unmount() })
  }
})

test('a read-only page disables every write control but keeps test and restart', async () => {
  const remote = createRemote({ overview: serverOverview({ writable: false }) })
  const tree = await mount(remote)
  try {
    assert.equal(buttonByText(tree, '添加服务').props.disabled, true)
    assert.equal(buttonByText(tree, '编辑'), undefined)
    assert.equal(buttonByText(tree, '删除'), undefined)
    assert.equal(inputById(tree, 'dsh-mcp-enabled-firecrawl'), undefined, 'the write switch is not rendered')
    assert.equal(buttonByText(tree, '测试连接').props.disabled, false)
    assert.equal(buttonByText(tree, '重启').props.disabled, false)
  } finally {
    await act(async () => { tree.unmount() })
  }
})

test('a load failure is shown instead of an endless loading line', async () => {
  const remote = createRemote({
    overview: () => failure('profile unavailable'),
  })
  const tree = await mount(remote)
  try {
    assert.match(pageText(tree), /profile unavailable/)
  } finally {
    await act(async () => { tree.unmount() })
  }
})
