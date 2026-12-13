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
  if (node === null || node === undefined || node.type === 'style') return ''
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

async function mount(remote, dict = mcpSettingsZh, extra = {}) {
  const t = createTranslator(dict)
  let tree
  await act(async () => { tree = renderer.create(h(McpSettingsPage, { remote, t, ...extra })) })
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

test('embedded mode drops the settings header but keeps the server controls', async () => {
  const remote = createRemote({ overview: serverOverview() })
  const tree = await mount(remote, mcpSettingsZh, { embedded: true })
  try {
    const page = tree.root.find(node => node.props.className?.includes?.('dsh-mcp-page'))
    assert.ok(page.props.className.includes('dsh-mcp-page-embedded'))
    assert.equal(pageText(tree).includes('MCP 服务管理'), false, 'the hub already owns the page title')
    assert.match(pageText(tree), /4 个服务 · 2 已连接 · 1 已停用/)
    assert.ok(buttonByText(tree, '添加服务'))
    assert.match(pageText(tree), /firecrawl/)
  } finally {
    await act(async () => { tree.unmount() })
  }
})

test('an inactive embedded page neither reads nor polls until it becomes active', async () => {
  const remote = createRemote({ overview: serverOverview() })
  const tree = await mount(remote, mcpSettingsZh, { embedded: true, active: false })
  try {
    assert.deepEqual(remote.calls, [])
    await act(async () => {
      tree.update(h(McpSettingsPage, {
        remote,
        t: createTranslator(mcpSettingsZh),
        embedded: true,
        active: true,
      }))
    })
    await flush()
    assert.equal(remote.calls.some(call => call.op === 'overview'), true)
    assert.equal(remote.calls.some(call => call.op === 'statuses'), true)
  } finally {
    await act(async () => { tree.unmount() })
  }
})

test('a delayed overview cannot replace a newer status or the next tab visit', async t => {
  let resolveOverview
  const remote = createRemote({
    overview: () => new Promise(resolve => { resolveOverview = resolve }),
    statuses: { servers: [{ name: 'github', status: { state: 'connected', toolCount: 17 } }] },
  })
  const tree = await mount(remote)
  t.after(() => act(async () => { tree.unmount() }))
  const visit = active => act(async () => {
    tree.update(h(McpSettingsPage, { remote, active, t: createTranslator(mcpSettingsZh) }))
  })
  const stale = resolveOverview
  await visit(false)
  await visit(true)
  await act(async () => { resolveOverview(envelope(serverOverview())) })
  assert.match(pageText(tree), /已连接 · 17 个工具/)
  await act(async () => { stale(envelope(serverOverview({ servers: [] }))) })
  assert.match(pageText(tree), /github/)
})

test('an older status response cannot override a restart refresh', async t => {
  let finish
  const remote = createRemote({ overview: serverOverview() })
  remote.mcpStatuses = () => new Promise(resolve => { finish = resolve })
  const tree = await mount(remote)
  t.after(() => act(async () => { tree.unmount() }))
  const old = finish
  await act(async () => { buttonByText(tree, '重启').props.onClick() })
  await act(async () => { finish(envelope({ servers: [{ name: 'firecrawl', status: { state: 'connected', toolCount: 18 } }] })) })
  await act(async () => { old(envelope({ servers: [] })) })
  assert.match(pageText(tree), /已连接 · 18 个工具/)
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

    const backdrop = tree.root.find(node => typeof node.props.className === 'string' && node.props.className.includes('dsh-ct-dialog-backdrop'))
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

test('a new server gets its name from the package even without a blur event', async () => {
  const remote = createRemote({ overview: serverOverview({ servers: [] }) })
  const tree = await mount(remote)
  try {
    await act(async () => { buttonByText(tree, '添加服务').props.onClick() })
    await act(async () => { inputById(tree, 'dsh-mcp-command').props.onChange({ target: { value: 'npx' } }) })
    await act(async () => {
      textareaById(tree, 'dsh-mcp-args').props.onChange({
        target: { value: '-y\n@upstash/context7-mcp' },
      })
    })
    assert.match(pageText(tree), /留空时自动使用「context7」/)
    // Submit without firing onBlur on the name input.
    await act(async () => {
      tree.root.find(node => node.type === 'form').props.onSubmit({ preventDefault() {} })
    })
    await flush()
    const save = remote.calls.find(call => call.op === 'save')
    assert.equal(save.request.name, 'context7')
    assert.equal(save.request.draft.command, 'npx')
    assert.deepEqual(save.request.draft.args, ['-y', '@upstash/context7-mcp'])
  } finally {
    await act(async () => { tree.unmount() })
  }
})

test('blur fills an empty name and avoids an existing name with a suffix', async () => {
  const remote = createRemote({ overview: serverOverview() })
  const tree = await mount(remote)
  try {
    await act(async () => { buttonByText(tree, '添加服务').props.onClick() })
    await act(async () => { inputById(tree, 'dsh-mcp-command').props.onChange({ target: { value: 'npx' } }) })
    await act(async () => {
      textareaById(tree, 'dsh-mcp-args').props.onChange({ target: { value: '-y\nfirecrawl-mcp' } })
    })
    await act(async () => { textareaById(tree, 'dsh-mcp-args').props.onBlur() })
    assert.equal(inputById(tree, 'dsh-mcp-name').props.value, 'firecrawl-2')

    // Editing an existing server never renames it implicitly after clearing.
    await act(async () => { buttonByText(tree, '取消').props.onClick() })
    await act(async () => { buttonByText(tree, '编辑').props.onClick() })
    await act(async () => { inputById(tree, 'dsh-mcp-name').props.onChange({ target: { value: '' } }) })
    await act(async () => { inputById(tree, 'dsh-mcp-name').props.onBlur() })
    assert.equal(inputById(tree, 'dsh-mcp-name').props.value, '')
    assert.match(pageText(tree), /请输入名称/)
  } finally {
    await act(async () => { tree.unmount() })
  }
})

test('a URL pasted into the stdio command field can be moved to HTTP and named', async () => {
  const remote = createRemote({ overview: serverOverview({ servers: [] }) })
  const tree = await mount(remote)
  try {
    await act(async () => { buttonByText(tree, '添加服务').props.onClick() })
    await act(async () => {
      inputById(tree, 'dsh-mcp-command').props.onChange({
        target: { value: 'https://mcp.context7.com/mcp' },
      })
    })
    assert.match(pageText(tree), /这里要填本地启动命令，不是网址/)
    assert.match(pageText(tree), /留空时自动使用「context7」/)

    // Saving the stdio form is refused rather than spawning a URL as a command.
    await act(async () => {
      tree.root.find(node => node.type === 'form').props.onSubmit({ preventDefault() {} })
    })
    await flush()
    assert.equal(remote.calls.some(call => call.op === 'save'), false)
    assert.equal(inputById(tree, 'dsh-mcp-name').props.value, 'context7')

    await act(async () => { buttonByText(tree, '改用 HTTP').props.onClick() })
    assert.equal(inputById(tree, 'dsh-mcp-transport-http').props.checked, true)
    assert.equal(inputById(tree, 'dsh-mcp-url').props.value, 'https://mcp.context7.com/mcp')
    await act(async () => {
      tree.root.find(node => node.type === 'form').props.onSubmit({ preventDefault() {} })
    })
    await flush()
    const save = remote.calls.find(call => call.op === 'save')
    assert.equal(save.request.name, 'context7')
    assert.equal(save.request.draft.transport, 'streamable-http')
    assert.equal(save.request.draft.url, 'https://mcp.context7.com/mcp')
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

test('hidden transport fields cannot block submission and are kept when switching back', async t => {
  const remote = createRemote({ overview: serverOverview({ servers: [] }) })
  const tree = await mount(remote)
  t.after(() => act(async () => { tree.unmount() }))
  await act(async () => { buttonByText(tree, '添加服务').props.onClick() })
  const select = transport => act(async () => { inputById(tree, `dsh-mcp-transport-${transport}`).props.onChange() })
  await act(async () => { textareaById(tree, 'dsh-mcp-env').props.onChange({ target: { value: 'in progress' } }) })
  await select('http')
  await act(async () => { inputById(tree, 'dsh-mcp-url').props.onChange({ target: { value: 'https://mcp.example.com/mcp' } }) })
  await select('stdio')
  assert.equal(textareaById(tree, 'dsh-mcp-env').props.value, 'in progress')
  await select('http')
  await act(async () => { tree.root.find(node => node.type === 'form').props.onSubmit({ preventDefault() {} }) })
  const draft = remote.calls.find(call => call.op === 'save')?.request.draft
  assert.equal(draft?.url, 'https://mcp.example.com/mcp')
  assert.ok(!('env' in draft))
})

test('server names label their switches and duplicate clicks share one update', async t => {
  const server = { ...serverOverview().servers[0], name: 'constructor' }
  const remote = createRemote({ overview: serverOverview({ servers: [server] }) })
  const tree = await mount(remote)
  t.after(() => act(async () => { tree.unmount() }))
  const toggle = inputById(tree, 'dsh-mcp-enabled-constructor')
  assert.equal(toggle.props.disabled, false)
  assert.equal(tree.root.find(node => node.props.id === toggle.props['aria-labelledby']).children[0], 'constructor')
  await act(async () => {
    toggle.props.onChange({ target: { checked: false } })
    toggle.props.onChange({ target: { checked: false } })
  })
  assert.equal(remote.calls.filter(call => call.op === 'save').length, 1)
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

test('delete and restore ask in a dialog that can be cancelled', async () => {
  const remote = createRemote({ overview: serverOverview() })
  const tree = await mount(remote)
  const dialogs = () => tree.root.findAll(node => node.props.role === 'dialog')
  try {
    await act(async () => { buttonByText(tree, '删除').props.onClick() })
    assert.equal(dialogs().length, 1)
    assert.match(pageText(tree), /删除服务「firecrawl」？/)
    assert.match(pageText(tree), /确认删除/)
    assert.equal(remote.calls.some(call => call.op === 'remove'), false)
    await act(async () => { buttonByText(tree, '取消').props.onClick() })
    assert.equal(dialogs().length, 0)
    assert.equal(remote.calls.some(call => call.op === 'remove'), false)

    await act(async () => { buttonByText(tree, '删除').props.onClick() })
    await act(async () => { buttonByText(tree, '确认删除').props.onClick() })
    await flush()
    assert.deepEqual(remote.calls.find(call => call.op === 'remove').request, { name: 'firecrawl' })

    await act(async () => { buttonByText(tree, '恢复继承').props.onClick() })
    assert.match(pageText(tree), /恢复「github」的继承配置？/)
    await act(async () => { buttonByText(tree, '确认恢复').props.onClick() })
    await flush()
    assert.deepEqual(remote.calls.filter(call => call.op === 'remove')[1].request, { name: 'github', restore: true })
  } finally {
    await act(async () => { tree.unmount() })
  }
})

test('a successful probe reports as a toast and restart re-reads the status', async () => {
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

const TWO_SERVER_JSON = JSON.stringify({
  mcpServers: {
    filesystem: { command: 'npx', args: ['-y', '@modelcontextprotocol/server-filesystem'] },
    remote: { type: 'http', url: 'https://remote.invalid/mcp', headers: { Authorization: 'Bearer x' } },
  },
})

test('the JSON tab imports several servers through the normal save path', async () => {
  const remote = createRemote({ overview: serverOverview({ servers: [] }) })
  const tree = await mount(remote)
  try {
    await act(async () => { buttonByText(tree, '添加服务').props.onClick() })
    await act(async () => { inputById(tree, 'dsh-mcp-mode-json').props.onChange() })
    const json = textareaById(tree, 'dsh-mcp-json-text')
    assert.equal(json.props.value, '', 'a blank add form starts empty')
    assert.ok(json.props.placeholder.includes('mcpServers'), 'the example stays in the placeholder')
    await act(async () => { json.props.onChange({ target: { value: TWO_SERVER_JSON } }) })
    assert.match(pageText(tree), /配置有效，可以添加 2 个服务/)

    await act(async () => { buttonByText(tree, '导入并添加').props.onClick() })
    await flush()
    await flush()
    const saves = remote.calls.filter(call => call.op === 'save')
    assert.deepEqual(saves.map(call => call.request.name), ['filesystem', 'remote'])
    assert.equal(saves[0].request.draft.command, 'npx')
    assert.equal(saves[1].request.draft.transport, 'streamable-http')
    assert.equal(tree.root.findAll(node => node.props.role === 'dialog').length, 0)
    assert.match(pageText(tree), /已从 JSON 添加 2 个服务/)
  } finally {
    await act(async () => { tree.unmount() })
  }
})

test('an empty JSON tab returns to the form without parsing the placeholder', async () => {
  const remote = createRemote({ overview: serverOverview() })
  const tree = await mount(remote)
  try {
    await act(async () => { buttonByText(tree, '添加服务').props.onClick() })
    await act(async () => { inputById(tree, 'dsh-mcp-mode-json').props.onChange() })
    assert.equal(textareaById(tree, 'dsh-mcp-json-text').props.value, '')
    await act(async () => { inputById(tree, 'dsh-mcp-mode-form').props.onChange() })
    assert.equal(pageText(tree).includes('Unexpected end of JSON input'), false)
    assert.equal(pageText(tree).includes('JSON 格式有误'), false)

    // Form content survives a round trip through the generated JSON.
    await act(async () => { inputById(tree, 'dsh-mcp-command').props.onChange({ target: { value: 'npx' } }) })
    await act(async () => { inputById(tree, 'dsh-mcp-mode-json').props.onChange() })
    assert.ok(textareaById(tree, 'dsh-mcp-json-text').props.value.includes('"command": "npx"'))
    await act(async () => { inputById(tree, 'dsh-mcp-mode-form').props.onChange() })
    assert.equal(inputById(tree, 'dsh-mcp-command').props.value, 'npx')

    // Whitespace-only text is the same case after the user deletes a paste.
    await act(async () => { inputById(tree, 'dsh-mcp-mode-json').props.onChange() })
    await act(async () => { textareaById(tree, 'dsh-mcp-json-text').props.onChange({ target: { value: '   \n' } }) })
    await act(async () => { inputById(tree, 'dsh-mcp-mode-form').props.onChange() })
    assert.equal(inputById(tree, 'dsh-mcp-command').props.value, 'npx')
    assert.equal(pageText(tree).includes('JSON 格式有误'), false)
  } finally {
    await act(async () => { tree.unmount() })
  }
})

test('JSON problems are listed per server and nothing is saved', async () => {
  const remote = createRemote({ overview: serverOverview() })
  const tree = await mount(remote)
  try {
    await act(async () => { buttonByText(tree, '添加服务').props.onClick() })
    await act(async () => { inputById(tree, 'dsh-mcp-mode-json').props.onChange() })
    const bad = JSON.stringify({
      mcpServers: {
        firecrawl: { command: 'x' },
        sse: { type: 'sse', url: 'https://example.invalid/sse' },
      },
    })
    await act(async () => { textareaById(tree, 'dsh-mcp-json-text').props.onChange({ target: { value: bad } }) })
    await act(async () => { buttonByText(tree, '导入并添加').props.onClick() })
    await flush()
    assert.equal(remote.calls.some(call => call.op === 'save'), false)
    const text = pageText(tree)
    assert.ok(text.includes('firecrawl: 已有同名服务'))
    assert.ok(text.includes('sse: 不支持的传输方式「sse」'))

    // Trying to go back to the form with invalid JSON is refused as well.
    await act(async () => { inputById(tree, 'dsh-mcp-mode-form').props.onChange() })
    assert.equal(textareaById(tree, 'dsh-mcp-json-text') !== undefined, true)

    // Empty text has its own message.
    await act(async () => { textareaById(tree, 'dsh-mcp-json-text').props.onChange({ target: { value: '' } }) })
    await act(async () => { buttonByText(tree, '导入并添加').props.onClick() })
    assert.match(pageText(tree), /先粘贴要导入的 JSON/)
    await act(async () => { textareaById(tree, 'dsh-mcp-json-text').props.onChange({ target: { value: '{oops' } }) })
    await act(async () => { buttonByText(tree, '导入并添加').props.onClick() })
    assert.match(pageText(tree), /JSON 格式有误/)
  } finally {
    await act(async () => { tree.unmount() })
  }
})

test('editing from JSON applies one entry to the form before the normal save', async () => {
  const remote = createRemote({ overview: serverOverview() })
  const tree = await mount(remote)
  try {
    await act(async () => { buttonByText(tree, '编辑').props.onClick() })
    await act(async () => { inputById(tree, 'dsh-mcp-mode-json').props.onChange() })
    const edited = JSON.stringify({
      mcpServers: { firecrawl: { type: 'http', url: 'https://changed.invalid/mcp' } },
    })
    await act(async () => { textareaById(tree, 'dsh-mcp-json-text').props.onChange({ target: { value: edited } }) })
    await act(async () => { buttonByText(tree, '应用到表单').props.onClick() })
    assert.equal(inputById(tree, 'dsh-mcp-url').props.value, 'https://changed.invalid/mcp')
    assert.equal(inputById(tree, 'dsh-mcp-name').props.value, 'firecrawl')

    await act(async () => {
      tree.root.find(node => node.type === 'form').props.onSubmit({ preventDefault() {} })
    })
    await flush()
    const save = remote.calls.find(call => call.op === 'save')
    assert.equal(save.request.originalName, 'firecrawl')
    assert.equal(save.request.draft.url, 'https://changed.invalid/mcp')
  } finally {
    await act(async () => { tree.unmount() })
  }
})

test('editing from JSON refuses a document with several servers', async () => {
  const remote = createRemote({ overview: serverOverview() })
  const tree = await mount(remote)
  try {
    await act(async () => { buttonByText(tree, '编辑').props.onClick() })
    await act(async () => { inputById(tree, 'dsh-mcp-mode-json').props.onChange() })
    await act(async () => { textareaById(tree, 'dsh-mcp-json-text').props.onChange({ target: { value: TWO_SERVER_JSON } }) })
    await act(async () => { buttonByText(tree, '应用到表单').props.onClick() })
    assert.match(pageText(tree), /编辑时只能放一个服务/)
    assert.equal(textareaById(tree, 'dsh-mcp-json-text') !== undefined, true)
  } finally {
    await act(async () => { tree.unmount() })
  }
})

test('a failure after some imports keeps the saved entries and reports the rest', async () => {
  const remote = createRemote({ overview: serverOverview({ servers: [] }) })
  const originalSave = remote.mcpSaveServer.bind(remote)
  let calls = 0
  remote.mcpSaveServer = async (...args) => {
    calls += 1
    if (calls === 2) return failure('manager rejected remote')
    return originalSave(...args)
  }
  const tree = await mount(remote)
  try {
    await act(async () => { buttonByText(tree, '添加服务').props.onClick() })
    await act(async () => { inputById(tree, 'dsh-mcp-mode-json').props.onChange() })
    await act(async () => { textareaById(tree, 'dsh-mcp-json-text').props.onChange({ target: { value: TWO_SERVER_JSON } }) })
    await act(async () => { buttonByText(tree, '导入并添加').props.onClick() })
    await flush()
    await flush()
    assert.equal(tree.root.findAll(node => node.props.role === 'dialog').length, 0)
    const text = pageText(tree)
    assert.match(text, /已保存 1 个服务；其余没有保存/)
    assert.match(text, /manager rejected remote/)
  } finally {
    await act(async () => { tree.unmount() })
  }
})

test('the JSON export copies only configured servers in the common shape', async () => {
  const written = []
  const original = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  Object.defineProperty(globalThis, 'navigator', {
    value: { clipboard: { writeText: async text => { written.push(text) } } },
    configurable: true,
    writable: true,
  })
  try {
    const tree = await mount(createRemote({ overview: serverOverview() }))
    await act(async () => { buttonByText(tree, '复制 JSON').props.onClick() })
    assert.equal(written.length, 1)
    const document = JSON.parse(written[0])
    assert.deepEqual(Object.keys(document.mcpServers), ['firecrawl', 'github'])
    assert.equal(document.mcpServers.firecrawl.type, 'http')
    await act(async () => { tree.unmount() })
  } finally {
    if (original === undefined) delete globalThis.navigator
    else Object.defineProperty(globalThis, 'navigator', original)
  }
})

test('the server list filters by name, command, or URL and can be cleared', async () => {
  const tree = await mount(createRemote({ overview: serverOverview() }))
  try {
    const search = tree.root.find(node => node.props['aria-label'] === '搜索名称、命令或地址')
    await act(async () => { search.props.onChange({ target: { value: 'firecrawl.dev' } }) })
    assert.match(pageText(tree), /firecrawl/)
    assert.equal(pageText(tree).includes('github'), false)
    await act(async () => { search.props.onChange({ target: { value: 'npx' } }) })
    assert.equal(pageText(tree).includes('github'), true)
    assert.equal(pageText(tree).includes('firecrawl'), false)
    await act(async () => { search.props.onChange({ target: { value: 'zzz' } }) })
    assert.match(pageText(tree), /没有匹配的 MCP 服务/)
    await act(async () => { buttonByText(tree, '清空').props.onClick() })
    assert.match(pageText(tree), /4 个服务/)
    assert.match(pageText(tree), /plugin-server/)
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

test('an empty list offers the add action inside its placeholder', async () => {
  const remote = createRemote({ overview: serverOverview({ servers: [] }) })
  const tree = await mount(remote)
  try {
    const add = buttons(tree).filter(node => textOfNode(node.children).includes('添加服务'))
    assert.equal(add.length, 2)
    await act(async () => { add[1].props.onClick() })
    assert.equal(tree.root.findAll(node => node.props.role === 'dialog').length, 1)
  } finally {
    await act(async () => { tree.unmount() })
  }
})

test('the first read shows placeholders and the refresh button reports its work', async () => {
  const remote = createRemote({ overview: () => new Promise(() => {}) })
  const tree = await mount(remote)
  try {
    assert.match(pageText(tree), /正在读取 MCP 服务/)
    assert.equal(tree.root.findAll(node => typeof node.props.className === 'string'
      && node.props.className.split(' ').includes('dsh-ct-skeleton')).length, 3)
    assert.ok(buttonByText(tree, '刷新中…'))
  } finally {
    await act(async () => { tree.unmount() })
  }
})
