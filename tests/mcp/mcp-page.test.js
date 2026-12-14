import test from 'node:test'
import assert from 'node:assert/strict'
import { act, buttons, envelope, flush, h, pageText, mockRemote, renderPage, textOf as textOfNode, translator as createTranslator, withClipboard } from '../fixtures/hub-ui.js'
import { McpSettingsPage, mcpSettingsZh } from '../../src/mcp/page.js'

function failure(message) {
  return { ok: false, error: { message } }
}

function createRemote({ overview, statuses, save, remove, probe, restart } = {}) {
  return mockRemote({
    mcpOverview: ['overview', overview],
    mcpStatuses: ['statuses', statuses ?? { servers: [] }],
    mcpSaveServer: ['save', save ?? (request => ({ name: request.name, entryId: 'mcp-manager' }))],
    mcpRemoveServer: ['remove', remove ?? { removed: true }],
    mcpProbeServer: ['probe', probe ?? { ok: true, durationMs: 12, toolNames: ['a', 'b'], truncated: false, closeConfirmed: true }],
    mcpRestartServer: ['restart', restart ?? { restarted: true }],
  })
}

const mount = (remote, dict = mcpSettingsZh, extra) => renderPage(McpSettingsPage, dict, { remote, ...extra })

function buttonByText(tree, label) {
  return buttons(tree).find(node => textOfNode(node.children).includes(label))
}

const press = (tree, label) => act(async () => { buttonByText(tree, label).props.onClick() })

async function submit(tree) {
  await act(async () => { tree.root.find(node => node.type === 'form').props.onSubmit({ preventDefault() {} }) })
  await flush()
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
    requiresInheritanceConfirmation: false,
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
})

test('embedded mode drops the settings header but keeps the server controls', async () => {
  const remote = createRemote({ overview: serverOverview() })
  const tree = await mount(remote, mcpSettingsZh, { embedded: true })
  const page = tree.root.find(node => node.props.className?.includes?.('dsh-mcp-page'))
  assert.ok(page.props.className.includes('dsh-mcp-page-embedded'))
  assert.equal(pageText(tree).includes('MCP 服务管理'), false, 'the hub already owns the page title')
  assert.match(pageText(tree), /4 个服务 · 2 已连接 · 1 已停用/)
  assert.ok(buttonByText(tree, '添加服务'))
  assert.match(pageText(tree), /firecrawl/)
})

test('an inactive embedded page neither reads nor polls until it becomes active', async () => {
  const remote = createRemote({ overview: serverOverview() })
  const tree = await mount(remote, mcpSettingsZh, { embedded: true, active: false })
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
})

test('a delayed overview cannot replace a newer status or the next tab visit', async () => {
  let resolveOverview
  const remote = createRemote({
    overview: () => new Promise(resolve => { resolveOverview = resolve }),
    statuses: { servers: [{ name: 'github', status: { state: 'connected', toolCount: 17 } }] },
  })
  const tree = await mount(remote)
  const visit = active => act(async () => {
    tree.update(h(McpSettingsPage, { remote, active, t: createTranslator(mcpSettingsZh) }))
  })
  const stale = resolveOverview
  await visit(false)
  await visit(true)
  await act(async () => { resolveOverview(serverOverview()) })
  assert.match(pageText(tree), /已连接 · 17 个工具/)
  await act(async () => { stale(serverOverview({ servers: [] })) })
  assert.match(pageText(tree), /github/)
})

test('a new Host cannot reuse the old Host’s writable connector draft during loading', async () => {
  const tree = await mount(createRemote({ overview: serverOverview() }))
  await press(tree, '编辑')
  const dialogs = () => tree.root.findAllByProps({ role: 'dialog' }).length
  assert.equal(dialogs(), 1)
  const remote = createRemote({ overview: () => new Promise(() => {}) })
  await act(async () => { tree.update(h(McpSettingsPage, { remote, t: createTranslator(mcpSettingsZh) })) })
  assert.equal(dialogs(), 0)
  assert.equal(pageText(tree).includes('firecrawl'), false)
  assert.equal(buttonByText(tree, '添加服务').props['aria-disabled'], true)
})

test('an older status response cannot override a restart refresh', async () => {
  let finish
  const remote = createRemote({ overview: serverOverview() })
  remote.mcpStatuses = () => new Promise(resolve => { finish = resolve })
  const tree = await mount(remote)
  const old = finish
  await press(tree, '重启')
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
  assert.match(pageText(tree), /firecrawl/)
  assert.equal(pageText(tree).includes('读取 MCP 服务失败'), false)
})

test('an unavailable manager or editor explains itself and keeps the page read-only', async () => {
  const managerMissing = await mount(createRemote({
    overview: { available: false, writable: false, unavailableReason: 'manager-missing', servers: [] },
  }))
  assert.match(pageText(managerMissing), /没有可用的 MCP 管理器/)
  assert.equal(buttonByText(managerMissing, '添加服务').props['aria-disabled'], true)
  assert.match(pageText(managerMissing), /还没有 MCP 服务/)

  const entryMissing = await mount(createRemote({
    overview: { available: true, writable: false, unavailableReason: 'entry-missing', servers: [] },
  }))
  assert.match(pageText(entryMissing), /没有找到 MCP 管理器的配置行/)
})

test('add and edit run inside a cancellable modal dialog', async () => {
  const remote = createRemote({ overview: serverOverview() })
  const tree = await mount(remote)
  const dialogs = () => tree.root.findAll(node => node.props.role === 'dialog')
  assert.equal(dialogs().length, 0)
  await press(tree, '添加服务')
  assert.equal(dialogs().length, 1)
  assert.equal(dialogs()[0].props['aria-modal'], 'true')
  assert.ok(dialogs()[0].props['aria-labelledby'])
  assert.match(pageText(tree), /添加 MCP 服务/)

  const closeButton = tree.root.findAll(node => node.type === 'button' && node.props['aria-label'] === '关闭弹窗')[0]
  assert.ok(closeButton, 'the dialog has an accessible close button')
  await act(async () => { closeButton.props.onClick() })
  assert.equal(dialogs().length, 0)

  await press(tree, '编辑')
  assert.equal(dialogs().length, 1)
  assert.match(pageText(tree), /编辑 firecrawl/)

  const backdrop = tree.root.find(node => typeof node.props.className === 'string' && node.props.className.includes('dsh-ct-dialog-backdrop'))
  assert.ok(backdrop)
  await act(async () => { backdrop.props.onMouseDown({ target: backdrop, currentTarget: backdrop }) })
  assert.equal(dialogs().length, 0)
})

test('the editor validates a draft and saves the transport-shaped entry', async () => {
  const overview = serverOverview({ servers: [] })
  const remote = createRemote({ overview, save: { name: 'demo', entryId: 'mcp-manager' } })
  const tree = await mount(remote)
  await press(tree, '添加服务')
  await submit(tree)
  assert.match(pageText(tree), /请输入名称/)

  await act(async () => { inputById(tree, 'dsh-mcp-name').props.onChange({ target: { value: 'demo' } }) })
  await act(async () => { inputById(tree, 'dsh-mcp-command').props.onChange({ target: { value: 'npx' } }) })
  await act(async () => { textareaById(tree, 'dsh-mcp-args').props.onChange({ target: { value: '-y\n@modelcontextprotocol/server-demo' } }) })
  await act(async () => { textareaById(tree, 'dsh-mcp-env').props.onChange({ target: { value: 'TOKEN=!!js process.env.TOKEN' } }) })
  await submit(tree)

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
})

test('a new server gets its name from the package even without a blur event', async () => {
  const remote = createRemote({ overview: serverOverview({ servers: [] }) })
  const tree = await mount(remote)
  await press(tree, '添加服务')
  await act(async () => { inputById(tree, 'dsh-mcp-command').props.onChange({ target: { value: 'npx' } }) })
  await act(async () => {
    textareaById(tree, 'dsh-mcp-args').props.onChange({
      target: { value: '-y\n@upstash/context7-mcp' },
    })
  })
  assert.match(pageText(tree), /留空时自动使用「context7」/)
  // Submit without firing onBlur on the name input.
  await submit(tree)
  const save = remote.calls.find(call => call.op === 'save')
  assert.equal(save.request.name, 'context7')
  assert.equal(save.request.draft.command, 'npx')
  assert.deepEqual(save.request.draft.args, ['-y', '@upstash/context7-mcp'])
})

test('blur fills an empty name and avoids an existing name with a suffix', async () => {
  const remote = createRemote({ overview: serverOverview() })
  const tree = await mount(remote)
  await press(tree, '添加服务')
  await act(async () => { inputById(tree, 'dsh-mcp-command').props.onChange({ target: { value: 'npx' } }) })
  await act(async () => {
    textareaById(tree, 'dsh-mcp-args').props.onChange({ target: { value: '-y\nfirecrawl-mcp' } })
  })
  await act(async () => { textareaById(tree, 'dsh-mcp-args').props.onBlur() })
  assert.equal(inputById(tree, 'dsh-mcp-name').props.value, 'firecrawl-2')

  // Editing an existing server never renames it implicitly after clearing.
  await press(tree, '取消')
  await press(tree, '编辑')
  await act(async () => { inputById(tree, 'dsh-mcp-name').props.onChange({ target: { value: '' } }) })
  await act(async () => { inputById(tree, 'dsh-mcp-name').props.onBlur() })
  assert.equal(inputById(tree, 'dsh-mcp-name').props.value, '')
  assert.match(pageText(tree), /请输入名称/)
})

test('a URL pasted into the stdio command field can be moved to HTTP and named', async () => {
  const remote = createRemote({ overview: serverOverview({ servers: [] }) })
  const tree = await mount(remote)
  await press(tree, '添加服务')
  await act(async () => {
    inputById(tree, 'dsh-mcp-command').props.onChange({
      target: { value: 'https://mcp.context7.com/mcp' },
    })
  })
  assert.match(pageText(tree), /这里要填本地启动命令，不是网址/)
  assert.match(pageText(tree), /留空时自动使用「context7」/)

  // Saving the stdio form is refused rather than spawning a URL as a command.
  await submit(tree)
  assert.equal(remote.calls.some(call => call.op === 'save'), false)
  assert.equal(inputById(tree, 'dsh-mcp-name').props.value, 'context7')

  await press(tree, '改用 HTTP')
  assert.equal(inputById(tree, 'dsh-mcp-transport-http').props.checked, true)
  assert.equal(inputById(tree, 'dsh-mcp-url').props.value, 'https://mcp.context7.com/mcp')
  await submit(tree)
  const save = remote.calls.find(call => call.op === 'save')
  assert.equal(save.request.name, 'context7')
  assert.equal(save.request.draft.transport, 'streamable-http')
  assert.equal(save.request.draft.url, 'https://mcp.context7.com/mcp')
})

test('the editor switches to HTTP fields and shows a host failure', async () => {
  const remote = createRemote({ overview: serverOverview({ servers: [] }), save: new Error('overridden by a home patch') })
  const tree = await mount(remote)
  await press(tree, '添加服务')
  await act(async () => { inputById(tree, 'dsh-mcp-name').props.onChange({ target: { value: 'remote' } }) })
  await act(async () => { inputById(tree, 'dsh-mcp-transport-http').props.onChange() })
  assert.equal(textareaById(tree, 'dsh-mcp-headers') !== undefined, true)
  await act(async () => { inputById(tree, 'dsh-mcp-url').props.onChange({ target: { value: 'https://mcp.example.com/mcp' } }) })
  await act(async () => { textareaById(tree, 'dsh-mcp-headers').props.onChange({ target: { value: 'Authorization: Bearer x' } }) })
  await submit(tree)
  assert.match(pageText(tree), /overridden by a home patch/)
  const save = remote.calls.find(call => call.op === 'save')
  assert.equal(save.request.draft.transport, 'streamable-http')
  assert.deepEqual(save.request.draft.headers, { Authorization: 'Bearer x' })
})

test('hidden transport fields cannot block submission and are kept when switching back', async () => {
  const remote = createRemote({ overview: serverOverview({ servers: [] }) })
  const tree = await mount(remote)
  await press(tree, '添加服务')
  const select = transport => act(async () => { inputById(tree, `dsh-mcp-transport-${transport}`).props.onChange() })
  await act(async () => { textareaById(tree, 'dsh-mcp-env').props.onChange({ target: { value: 'in progress' } }) })
  await select('http')
  await act(async () => { inputById(tree, 'dsh-mcp-url').props.onChange({ target: { value: 'https://mcp.example.com/mcp' } }) })
  await select('stdio')
  assert.match(textareaById(tree, 'dsh-mcp-env').props.value, /^•+$/)
  await press(tree, '显示环境变量')
  assert.equal(textareaById(tree, 'dsh-mcp-env').props.value, 'in progress')
  await select('http')
  await act(async () => { tree.root.find(node => node.type === 'form').props.onSubmit({ preventDefault() {} }) })
  const draft = remote.calls.find(call => call.op === 'save')?.request.draft
  assert.equal(draft?.url, 'https://mcp.example.com/mcp')
  assert.ok(!('env' in draft))
})

test('duplicate save submissions share one write', async () => {
  const remote = createRemote({ overview: serverOverview({ servers: [] }) })
  const tree = await mount(remote)
  await press(tree, '添加服务')
  await act(async () => { inputById(tree, 'dsh-mcp-name').props.onChange({ target: { value: 'demo' } }) })
  await act(async () => { inputById(tree, 'dsh-mcp-command').props.onChange({ target: { value: 'npx' } }) })
  const form = tree.root.find(node => node.type === 'form')
  await act(async () => {
    form.props.onSubmit({ preventDefault() {} })
    form.props.onSubmit({ preventDefault() {} })
  })
  await flush()
  assert.equal(remote.calls.filter(call => call.op === 'save').length, 1)
})

test('server names label their switches and duplicate clicks share one update', async () => {
  const server = { ...serverOverview().servers[0], name: 'constructor' }
  const remote = createRemote({ overview: serverOverview({ servers: [server] }) })
  const tree = await mount(remote)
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
  const toggle = inputById(tree, 'dsh-mcp-enabled-firecrawl')
  await act(async () => { toggle.props.onChange({ target: { checked: false } }) })
  await flush()
  const save = remote.calls.find(call => call.op === 'save')
  assert.equal(save.request.name, 'firecrawl')
  assert.equal(save.request.originalName, 'firecrawl')
  assert.equal(save.request.draft.enabled, false)
  assert.equal(save.request.draft.url, 'https://mcp.firecrawl.dev/v2/mcp')
})

test('delete and restore ask in a dialog that can be cancelled', async () => {
  const remote = createRemote({ overview: serverOverview() })
  const tree = await mount(remote)
  const dialogs = () => tree.root.findAll(node => node.props.role === 'dialog')
  await press(tree, '删除')
  assert.equal(dialogs().length, 1)
  assert.match(pageText(tree), /删除服务「firecrawl」？/)
  assert.match(pageText(tree), /确认删除/)
  assert.equal(remote.calls.some(call => call.op === 'remove'), false)
  await press(tree, '取消')
  assert.equal(dialogs().length, 0)
  assert.equal(remote.calls.some(call => call.op === 'remove'), false)

  await press(tree, '删除')
  await press(tree, '确认删除')
  await flush()
  assert.deepEqual(remote.calls.find(call => call.op === 'remove').request, { name: 'firecrawl' })

  await press(tree, '更多操作')
  await press(tree, '恢复继承')
  assert.match(pageText(tree), /恢复「github」的继承配置？/)
  await press(tree, '确认恢复')
  await flush()
  assert.deepEqual(remote.calls.filter(call => call.op === 'remove')[1].request, { name: 'github', restore: true })
})

test('a successful probe reports as a toast and restart re-reads the status', async () => {
  const remote = createRemote({
    overview: serverOverview(),
    probe: { ok: true, serverInfo: { name: 'demo', version: '1.0.0' }, durationMs: 42, toolNames: ['a', 'b', 'c'], truncated: false, closeConfirmed: true },
  })
  const tree = await mount(remote)
  await press(tree, '测试连接')
  await flush()
  assert.match(pageText(tree), /连接成功 · demo 1\.0\.0 · 3 个工具 · 42 ms/)
  await press(tree, '重启')
  await flush()
  assert.equal(remote.calls.some(call => call.op === 'restart'), true)
})

test('duplicate probe clicks share one connection test', async () => {
  const remote = createRemote({ overview: serverOverview() })
  const tree = await mount(remote)
  const probe = buttonByText(tree, '测试连接')
  await act(async () => {
    probe.props.onClick()
    probe.props.onClick()
  })
  await flush()
  assert.equal(remote.calls.filter(call => call.op === 'probe').length, 1)
})

test('a failed probe shows its stage and message', async () => {
  const remote = createRemote({
    overview: serverOverview(),
    probe: { ok: false, stage: 'list', message: 'tools/list failed', durationMs: 8, toolNames: [], truncated: false, closeConfirmed: true },
  })
  const tree = await mount(remote)
  await press(tree, '测试连接')
  await flush()
  assert.match(pageText(tree), /测试失败（列工具）· tools\/list failed · 8 ms/)
})

test('health keeps measured latency after success, distinguishes zero from missing usage, and retains errors', async t => {
  const server = serverOverview().servers[0]
  const overview = serverOverview({ servers: [server] })
  const status = { state: 'connected', toolCount: 8, toolCallCount: 0 }
  let tick
  t.mock.method(globalThis, 'setInterval', callback => { tick = callback; return 123 })
  const remote = createRemote({ overview, statuses: () => ({ servers: [{ name: server.name, status: { ...status } }] }) })
  const tree = await mount(remote)
  const metrics = () => tree.root.findAllByType('dd').map(node => textOfNode(node.children))
  assert.deepEqual(metrics(), ['尚未测试', '0'])
  assert.match(pageText(tree), /已连接 · 8 个工具/)
  await press(tree, '测试连接')
  assert.deepEqual(metrics(), ['12 ms', '0'])
  Object.assign(status, { state: 'failed', toolCallCount: 19, lastError: 'HTTP 401 token=PRIVATE' })
  await act(async () => { tick() })
  assert.deepEqual(metrics(), ['12 ms', '19'])
  assert.match(pageText(tree), /最近错误：HTTP 401/)
  assert.doesNotMatch(pageText(tree), /PRIVATE/)
  Object.assign(status, { state: 'connected', lastError: undefined, toolCallCount: undefined })
  await act(async () => { tick() })
  assert.deepEqual(metrics(), ['12 ms', 'Host 未提供'])
  assert.match(pageText(tree), /最近错误：HTTP 401/)
  assert.equal(remote.calls.filter(call => call.op === 'probe').length, 1)
  assert.equal(remote.calls.filter(call => call.op === 'overview').length, 1)
  remote.mcpStatuses = async () => failure('secret=PRIVATE')
  await act(async () => { tick() })
  assert.match(pageText(tree), /状态更新失败/)
  assert.doesNotMatch(pageText(tree), /PRIVATE/)
  remote.mcpStatuses = async () => envelope({ servers: [] })
  await act(async () => { tick() })
  assert.doesNotMatch(pageText(tree), /状态更新失败/)
  assert.match(pageText(tree), /状态未知/)
  assert.doesNotMatch(pageText(tree), /已连接 · 3 个工具/)
})

test('non-overlapping polling, cancellation, focusable busy controls and late replies stay isolated', async t => {
  let tick, resolveProbe
  const timer = {}
  t.mock.method(globalThis, 'setInterval', callback => { tick = callback; return timer })
  const clear = t.mock.method(globalThis, 'clearInterval', () => {})
  const remote = createRemote({
    overview: serverOverview({ servers: [serverOverview().servers[0]] }),
    statuses: () => new Promise(() => {}),
    probe: () => new Promise(resolve => { resolveProbe = resolve }),
  })
  const tree = await mount(remote)
  await act(async () => { tick(); tick() })
  assert.equal(remote.calls.filter(call => call.op === 'statuses').length, 1)
  assert.equal(remote.calls.filter(call => call.op === 'probe').length, 0)
  const button = label => buttonByText(tree, label).props
  for (const label of ['测试连接', '编辑', '删除', '重启']) {
    assert.equal(button(label)['aria-label'], label)
    assert.equal(typeof button(label).onFocus, 'function')
    assert.equal(typeof button(label).onBlur, 'function')
    assert.equal(typeof button(label).onMouseEnter, 'function')
  }
  await press(tree, '测试连接')
  const pending = button('测试中…')
  assert.equal(pending['aria-busy'], true)
  assert.equal(pending['aria-disabled'], true)
  assert.equal(pending.onClick, undefined)
  assert.equal(typeof pending.onFocus, 'function')
  const signal = remote.calls.at(-1).signal
  const cancelled = resolveProbe
  await press(tree, '取消测试')
  assert.equal(signal.aborted, true)
  await press(tree, '测试连接')
  await act(async () => { cancelled({ ok: true, durationMs: 888 }) })
  assert.doesNotMatch(pageText(tree), /888 ms/)
  assert.equal(button('测试中…')['aria-busy'], true)
  await act(async () => { tree.update(h(McpSettingsPage, { remote, active: false, t: createTranslator(mcpSettingsZh) })) })
  assert.equal(remote.calls.at(-1).signal.aborted, true)
  assert.equal(remote.calls.find(call => call.op === 'statuses').signal.aborted, true)
  assert.equal(clear.mock.calls[0].arguments[0], timer)
  await act(async () => { resolveProbe({ ok: false, message: 'late response' }); tick() })
  assert.doesNotMatch(pageText(tree), /late response/)
  assert.equal(remote.calls.filter(call => call.op === 'statuses').length, 1)
})

test('masked headers and JSON can be revealed independently and masked edits preserve the original values', async () => {
  const server = serverOverview().servers[0]
  server.draft.url = 'https://user:PRIVATE@local.invalid/PRIVATE?key=PRIVATE'
  server.draft.headers = { Authorization: 'Bearer PRIVATE', Other: 'kept' }
  server.status.lastError = 'HTTP failed PRIVATE'
  const remote = createRemote({
    overview: serverOverview({ servers: [server] }),
    probe: { ok: false, stage: 'list', message: '401 Authorization: Bearer PRIVATE', durationMs: 2.5 },
  })
  const tree = await mount(remote)
  assert.doesNotMatch(pageText(tree), /PRIVATE/)
  await press(tree, '测试连接')
  assert.match(pageText(tree), /2.5 ms/)
  assert.doesNotMatch(pageText(tree), /PRIVATE/)
  await press(tree, '编辑')
  const headers = () => textareaById(tree, 'dsh-mcp-headers').props
  assert.equal(inputById(tree, 'dsh-mcp-url').props.type, 'password')
  assert.match(headers().value, /^•+\n•+$/)
  await press(tree, '显示请求头')
  assert.match(headers().value, /Bearer PRIVATE/)
  assert.equal(inputById(tree, 'dsh-mcp-url').props.type, 'password')
  await press(tree, '隐藏请求头')
  const masked = headers().value
  const position = masked.indexOf('\n')
  await act(async () => { headers().onChange({ target: {
    value: masked.slice(0, position) + '2' + masked.slice(position), selectionStart: position + 1,
  } }) })
  await act(async () => { inputById(tree, 'dsh-mcp-mode-json').props.onChange() })
  assert.doesNotMatch(textareaById(tree, 'dsh-mcp-json-text').props.value, /PRIVATE/)
  await press(tree, '应用到表单')
  assert.match(headers().value, /^•+\n•+$/)
  await submit(tree)
  assert.deepEqual(remote.calls.find(call => call.op === 'save').request.draft.headers,
    { Authorization: 'Bearer PRIVATE2', Other: 'kept' })
})

test('a legacy Host asks about inherited servers without receiving unknown request keys', async () => {
  const remote = createRemote({ overview: serverOverview({ requiresInheritanceConfirmation: undefined }) })
  const tree = await mount(remote)
  await press(tree, '编辑')
  await submit(tree)
  assert.equal(remote.calls.some(call => call.op === 'save'), false)
  await act(async () => { inputById(tree, 'dsh-mcp-confirm-inheritance').props.onChange({ target: { checked: true } }) })
  await submit(tree)
  assert.equal(Object.hasOwn(remote.calls.find(call => call.op === 'save').request, 'confirmInheritance'), false)
})

test('first-write consent gates form submission, toggling, restore, deletion, and the import batch', async () => {
  const remote = createRemote({ overview: serverOverview({ requiresInheritanceConfirmation: true }) })
  const tree = await mount(remote)
  const writes = () => remote.calls.filter(call => ['save', 'remove'].includes(call.op))
  const consent = () => act(async () => {
    inputById(tree, 'dsh-mcp-confirm-inheritance').props.onChange({ target: { checked: true } })
  })
  await press(tree, '编辑')
  assert.match(pageText(tree), /整份继承列表/)
  await submit(tree)
  assert.equal(writes().length, 0)
  await consent()
  await submit(tree)
  assert.equal(writes().length, 1)
  const toggle = () => act(async () => {
    inputById(tree, 'dsh-mcp-enabled-github').props.onChange({ target: { checked: true } })
  })
  await toggle()
  assert.match(pageText(tree), /整份继承列表/)
  await press(tree, '取消')
  assert.equal(writes().length, 1)
  await toggle()
  await press(tree, '确认更改并写入列表')
  assert.equal(writes().length, 2)
  await press(tree, '更多操作')
  await press(tree, '恢复继承')
  assert.match(pageText(tree), /整份继承列表/)
  await press(tree, '确认恢复')
  await press(tree, '删除')
  assert.match(pageText(tree), /整份继承列表/)
  assert.equal(writes().length, 3)
  await press(tree, '确认删除')
  await press(tree, '更多操作')
  await press(tree, '导入 JSON')
  await act(async () => { textareaById(tree, 'dsh-mcp-json-text').props.onChange({ target: { value: TWO_SERVER_JSON } }) })
  assert.equal(buttonByText(tree, '导入并添加').props.disabled, true)
  await press(tree, '导入并添加')
  assert.equal(writes().length, 4)
  await consent()
  await press(tree, '导入并添加')
  assert.equal(writes().length, 6)
  assert.ok(writes().every(call => call.request.confirmInheritance === true))
})

test('a read-only page disables every write control but keeps test and restart', async () => {
  const remote = createRemote({ overview: serverOverview({ writable: false }) })
  const tree = await mount(remote)
  assert.equal(buttonByText(tree, '添加服务').props['aria-disabled'], true)
  assert.equal(buttonByText(tree, '编辑'), undefined)
  assert.equal(buttonByText(tree, '删除'), undefined)
  assert.equal(inputById(tree, 'dsh-mcp-enabled-firecrawl'), undefined, 'the write switch is not rendered')
  for (const label of ['测试连接', '重启']) {
    const button = buttonByText(tree, label)
    assert.equal(button.props['aria-disabled'], undefined)
    assert.equal(typeof button.props.onClick, 'function')
  }
})

const TWO_SERVER_JSON = JSON.stringify({
  mcpServers: {
    filesystem: { command: 'npx', args: ['-y', '@modelcontextprotocol/server-filesystem'] },
    remote: { type: 'http', url: 'https://remote.invalid/mcp', headers: { Authorization: 'Bearer x' } },
  },
})

test('duplicate import clicks share one batch of writes', async () => {
  const remote = createRemote({ overview: serverOverview({ servers: [] }) })
  const tree = await mount(remote)
  await press(tree, '添加服务')
  await act(async () => { inputById(tree, 'dsh-mcp-mode-json').props.onChange() })
  await act(async () => {
    textareaById(tree, 'dsh-mcp-json-text').props.onChange({ target: { value: TWO_SERVER_JSON } })
  })
  await act(async () => {
    const run = buttonByText(tree, '导入并添加')
    run.props.onClick()
    run.props.onClick()
  })
  await flush()
  await flush()
  assert.deepEqual(remote.calls.filter(call => call.op === 'save').map(call => call.request.name),
    ['filesystem', 'remote'])
})

test('a Host replacement stops a multi-entry import after the write in flight', async () => {
  const remote = createRemote({ overview: serverOverview({ servers: [] }) })
  let finishFirst
  remote.mcpSaveServer = async request => {
    remote.calls.push({ op: 'save', request })
    const reply = { ok: true, value: { name: request.name, entryId: 'mcp-manager' } }
    if (finishFirst !== undefined) return reply
    return new Promise(resolve => { finishFirst = () => resolve(reply) })
  }
  const tree = await mount(remote)
  await press(tree, '添加服务')
  await act(async () => { inputById(tree, 'dsh-mcp-mode-json').props.onChange() })
  await act(async () => {
    textareaById(tree, 'dsh-mcp-json-text').props.onChange({ target: { value: TWO_SERVER_JSON } })
  })
  await act(async () => { buttonByText(tree, '导入并添加').props.onClick() })
  await flush()
  assert.equal(remote.calls.filter(call => call.op === 'save').length, 1)

  const replacement = createRemote({ overview: serverOverview({ servers: [] }) })
  await act(async () => {
    tree.update(h(McpSettingsPage, { remote: replacement, t: createTranslator(mcpSettingsZh) }))
  })
  await act(async () => { await finishFirst() })
  await flush()
  await flush()
  assert.equal(remote.calls.filter(call => call.op === 'save').length, 1, 'the old import stops before its next write')
  assert.equal(replacement.calls.filter(call => call.op === 'save').length, 0)
})

test('the JSON tab imports several servers through the normal save path', async () => {
  const remote = createRemote({ overview: serverOverview({ servers: [] }) })
  const tree = await mount(remote)
  await press(tree, '添加服务')
  await act(async () => { inputById(tree, 'dsh-mcp-mode-json').props.onChange() })
  const json = textareaById(tree, 'dsh-mcp-json-text')
  assert.equal(json.props.value, '', 'a blank add form starts empty')
  assert.ok(json.props.placeholder.includes('mcpServers'), 'the example stays in the placeholder')
  await act(async () => { json.props.onChange({ target: { value: TWO_SERVER_JSON } }) })
  assert.match(pageText(tree), /配置有效，可以添加 2 个服务/)

  await press(tree, '导入并添加')
  await flush()
  await flush()
  const saves = remote.calls.filter(call => call.op === 'save')
  assert.deepEqual(saves.map(call => call.request.name), ['filesystem', 'remote'])
  assert.equal(saves[0].request.draft.command, 'npx')
  assert.equal(saves[1].request.draft.transport, 'streamable-http')
  assert.equal(tree.root.findAll(node => node.props.role === 'dialog').length, 0)
  assert.match(pageText(tree), /已从 JSON 添加 2 个服务/)
})

test('an empty JSON tab returns to the form without parsing the placeholder', async () => {
  const remote = createRemote({ overview: serverOverview() })
  const tree = await mount(remote)
  await press(tree, '添加服务')
  await act(async () => { inputById(tree, 'dsh-mcp-mode-json').props.onChange() })
  assert.equal(textareaById(tree, 'dsh-mcp-json-text').props.value, '')
  await act(async () => { inputById(tree, 'dsh-mcp-mode-form').props.onChange() })
  assert.equal(pageText(tree).includes('Unexpected end of JSON input'), false)
  assert.equal(pageText(tree).includes('JSON 格式有误'), false)

  // Form content survives a round trip through the generated JSON.
  await act(async () => { inputById(tree, 'dsh-mcp-command').props.onChange({ target: { value: 'npx' } }) })
  await act(async () => { inputById(tree, 'dsh-mcp-mode-json').props.onChange() })
  assert.doesNotMatch(textareaById(tree, 'dsh-mcp-json-text').props.value, /npx/)
  await press(tree, '显示JSON')
  assert.ok(textareaById(tree, 'dsh-mcp-json-text').props.value.includes('"command": "npx"'))
  await act(async () => { inputById(tree, 'dsh-mcp-mode-form').props.onChange() })
  assert.equal(inputById(tree, 'dsh-mcp-command').props.value, 'npx')

  // Whitespace-only text is the same case after the user deletes a paste.
  await act(async () => { inputById(tree, 'dsh-mcp-mode-json').props.onChange() })
  await act(async () => { textareaById(tree, 'dsh-mcp-json-text').props.onChange({ target: { value: '   \n' } }) })
  await act(async () => { inputById(tree, 'dsh-mcp-mode-form').props.onChange() })
  assert.equal(inputById(tree, 'dsh-mcp-command').props.value, 'npx')
  assert.equal(pageText(tree).includes('JSON 格式有误'), false)
})

test('JSON problems are listed per server and nothing is saved', async () => {
  const remote = createRemote({ overview: serverOverview() })
  const tree = await mount(remote)
  await press(tree, '添加服务')
  await act(async () => { inputById(tree, 'dsh-mcp-mode-json').props.onChange() })
  const bad = JSON.stringify({
    mcpServers: {
      firecrawl: { command: 'x' },
      sse: { type: 'sse', url: 'https://example.invalid/sse' },
    },
  })
  await act(async () => { textareaById(tree, 'dsh-mcp-json-text').props.onChange({ target: { value: bad } }) })
  await press(tree, '导入并添加')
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
  await press(tree, '导入并添加')
  assert.match(pageText(tree), /先粘贴要导入的 JSON/)
  await act(async () => { textareaById(tree, 'dsh-mcp-json-text').props.onChange({ target: { value: '{oops' } }) })
  await press(tree, '导入并添加')
  assert.match(pageText(tree), /JSON 格式有误/)
})

test('editing from JSON applies one entry to the form before the normal save', async () => {
  const remote = createRemote({ overview: serverOverview() })
  const tree = await mount(remote)
  await press(tree, '编辑')
  await act(async () => { inputById(tree, 'dsh-mcp-mode-json').props.onChange() })
  const edited = JSON.stringify({
    mcpServers: { firecrawl: { type: 'http', url: 'https://changed.invalid/mcp' } },
  })
  await act(async () => { textareaById(tree, 'dsh-mcp-json-text').props.onChange({ target: { value: edited } }) })
  await press(tree, '应用到表单')
  assert.equal(inputById(tree, 'dsh-mcp-url').props.value, 'https://changed.invalid/mcp')
  assert.equal(inputById(tree, 'dsh-mcp-name').props.value, 'firecrawl')

  await submit(tree)
  const save = remote.calls.find(call => call.op === 'save')
  assert.equal(save.request.originalName, 'firecrawl')
  assert.equal(save.request.draft.url, 'https://changed.invalid/mcp')
})

test('editing from JSON refuses a document with several servers', async () => {
  const remote = createRemote({ overview: serverOverview() })
  const tree = await mount(remote)
  await press(tree, '编辑')
  await act(async () => { inputById(tree, 'dsh-mcp-mode-json').props.onChange() })
  await act(async () => { textareaById(tree, 'dsh-mcp-json-text').props.onChange({ target: { value: TWO_SERVER_JSON } }) })
  await press(tree, '应用到表单')
  assert.match(pageText(tree), /编辑时只能放一个服务/)
  assert.equal(textareaById(tree, 'dsh-mcp-json-text') !== undefined, true)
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
  await press(tree, '添加服务')
  await act(async () => { inputById(tree, 'dsh-mcp-mode-json').props.onChange() })
  await act(async () => { textareaById(tree, 'dsh-mcp-json-text').props.onChange({ target: { value: TWO_SERVER_JSON } }) })
  await press(tree, '导入并添加')
  await flush()
  await flush()
  assert.equal(tree.root.findAll(node => node.props.role === 'dialog').length, 0)
  const text = pageText(tree)
  assert.match(text, /已保存 1 个服务；其余没有保存/)
  assert.match(text, /manager rejected remote/)
})

test('the JSON export copies only configured servers in the common shape', async () => {
  await withClipboard(async written => {
    const tree = await mount(createRemote({ overview: serverOverview() }))
    await press(tree, '更多操作')
    await press(tree, '复制 JSON')
    assert.equal(written.length, 1)
    const document = JSON.parse(written[0])
    assert.deepEqual(Object.keys(document.mcpServers), ['firecrawl', 'github'])
    assert.equal(document.mcpServers.firecrawl.type, 'http')
  })
})

test('the server list filters by name, command, or URL and can be cleared', async () => {
  const tree = await mount(createRemote({ overview: serverOverview() }))
  const search = tree.root.find(node => node.props['aria-label'] === '搜索名称、命令或地址')
  await act(async () => { search.props.onChange({ target: { value: 'firecrawl.dev' } }) })
  assert.match(pageText(tree), /firecrawl/)
  assert.equal(pageText(tree).includes('github'), false)
  await act(async () => { search.props.onChange({ target: { value: 'npx' } }) })
  assert.equal(pageText(tree).includes('github'), true)
  assert.equal(pageText(tree).includes('firecrawl'), false)
  await act(async () => { search.props.onChange({ target: { value: 'zzz' } }) })
  assert.match(pageText(tree), /没有匹配的 MCP 服务/)
  await press(tree, '清空')
  assert.match(pageText(tree), /4 个服务/)
  assert.match(pageText(tree), /plugin-server/)
})

test('an incomplete refresh preserves the last connector list and summary', async () => {
  const remote = createRemote({ overview: serverOverview() })
  const counts = []
  const tree = await mount(remote, mcpSettingsZh, { onOverview: value => counts.push(value.servers.length) })
  for (const servers of [null, [{}], Array(1)]) {
    remote.mcpOverview = async () => envelope({ servers })
    await press(tree, '刷新')
    assert.ok(pageText(tree).includes(mcpSettingsZh.mcpLoadFailed))
    assert.match(pageText(tree), /firecrawl/)
  }
  assert.deepEqual(counts, [4])
})

test('a load failure is shown instead of an endless loading line', async () => {
  const remote = createRemote({
    overview: new Error('profile unavailable'),
  })
  const tree = await mount(remote)
  assert.match(pageText(tree), /profile unavailable/)
})

test('an empty list offers the add action inside its placeholder', async () => {
  const remote = createRemote({ overview: serverOverview({ servers: [] }) })
  const tree = await mount(remote)
  const add = buttons(tree).filter(node => textOfNode(node.children).includes('添加服务'))
  assert.equal(add.length, 2)
  await act(async () => { add[1].props.onClick() })
  assert.equal(tree.root.findAll(node => node.props.role === 'dialog').length, 1)
})

test('the first read shows placeholders and the refresh button reports its work', async () => {
  const remote = createRemote({ overview: () => new Promise(() => {}) })
  const tree = await mount(remote)
  assert.match(pageText(tree), /正在读取 MCP 服务/)
  assert.equal(tree.root.findAll(node => typeof node.props.className === 'string'
    && node.props.className.split(' ').includes('dsh-ct-skeleton')).length, 3)
  assert.ok(buttonByText(tree, '刷新中…'))
})
