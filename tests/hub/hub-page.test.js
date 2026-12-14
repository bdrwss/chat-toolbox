import test from 'node:test'
import assert from 'node:assert/strict'
import renderer from 'react-test-renderer'
import { act, buttonByText, click, envelope, flush, h, mockRemote, renderPage, textOf as instanceText, translator as createTranslator } from '../fixtures/hub-ui.js'
import { HUB_PANEL_ID, HubPage, registerHub } from '../../src/hub-surface.js'
import { ExpertIcon, HubPanelIcon, PresetIcon, SkillIcon } from '../../src/hub/icons.js'
import { hubEn, hubZh } from '../../src/hub/locale.js'
import { mcpSettingsZh } from '../../src/mcp/page.js'

const MCP_OVERVIEW = {
  available: true,
  writable: true,
  servers: [{
    name: 'firecrawl',
    source: 'configured',
    origin: 'user',
    toolNamespace: 'mcp__firecrawl__',
    draft: { transport: 'streamable-http', url: 'https://example.invalid/mcp', enabled: true },
    status: { state: 'connected', toolCount: 3 },
  }],
}

function createRemote({ mcpOverview = MCP_OVERVIEW, mcpError } = {}) {
  return mockRemote({
    expertsOverview: ['experts', { available: true, presets: [], experts: [] }],
    skillsOverview: ['skills', { root: '/tmp/skills', source: 'none', sessionScoped: false, skills: [] }],
    mcpOverview: ['mcpOverview', mcpError === undefined ? mcpOverview : new Error(mcpError)],
    mcpStatuses: ['mcpStatuses', { servers: [] }],
    mcpProbeServer: ['probe', { ok: true, durationMs: 12, toolNames: ['a'], truncated: false, closeConfirmed: true }],
    hubStatus: ['status', {
      experts: { available: true, count: 4 },
      skills: { registry: true, sessionCatalog: true },
      connectors: { available: true, writable: true, count: 1 },
    }],
  })
}

const mount = remote => renderPage(HubPage, { ...hubZh, ...mcpSettingsZh }, { remote })

function tabButtons(tree) {
  return tree.root.findAll(node => node.type === 'button' && node.props.role === 'tab')
}

function visiblePanel(tree) {
  return tree.root.findAll(node => node.props.role === 'tabpanel' && node.props.hidden !== true)[0]
}

function panelText(tree) {
  return instanceText(visiblePanel(tree))
}

test('the connector and library switches isolate RPCs and recalculate the tab bar', async () => {
  for (const flags of [{ hubEnabled: false }, { mcpEnabled: false }]) {
    const remote = createRemote()
    const tree = await renderPage(HubPage, { ...hubZh, ...mcpSettingsZh }, { remote, flags })
    const count = flags.hubEnabled === false ? 1 : 2
    assert.equal(tabButtons(tree).length, count)
    assert.equal(tree.root.findByProps({ role: 'tablist' }).props.style.gridTemplateColumns, 'repeat(' + count + ',minmax(0,1fr))')
    assert.equal(visiblePanel(tree).props.id, count === 1 ? 'dsh-ct-hub-panel-connectors' : 'dsh-ct-hub-panel-experts')
    assert.equal(remote.calls.some(call => call.op === 'mcpOverview'), count === 1)
    assert.equal(remote.calls.some(call => call.op === 'experts'), count === 2)
    await act(async () => { tree.unmount() })
  }
  const slots = createSlots()
  registerHub(createCtx(slots), createRemote(), { hubEnabled: false, mcpEnabled: false })()
  assert.equal(slots.registrations.length, 0)
})

test('the page shows three tabs and switches the visible panel', async () => {
  const tree = await mount(createRemote())
  const tabs = tabButtons(tree)
  assert.deepEqual(tabs.map(tab => tab.props['aria-selected']), [true, false, false])
  assert.equal(visiblePanel(tree).props.id, 'dsh-ct-hub-panel-experts')

  await click(tabs[1])
  assert.deepEqual(tabButtons(tree).map(tab => tab.props['aria-selected']), [false, true, false])
  const panel = visiblePanel(tree)
  assert.equal(panel.props.id, 'dsh-ct-hub-panel-skills')
  assert.equal(panel.props['aria-labelledby'], 'dsh-ct-hub-tab-skills')

  await click(tabButtons(tree)[2])
  assert.equal(visiblePanel(tree).props.id, 'dsh-ct-hub-panel-connectors')
})

test('the skills tab owns its catalog request and empty state', async () => {
  const tree = await mount(createRemote())
  await click(tabButtons(tree)[1])
  assert.ok(panelText(tree).includes(hubZh.hubSkillsScopeRegistry))
  assert.ok(panelText(tree).includes(hubZh.hubSkillsEmpty))
})

test('the connectors tab embeds the full MCP manager and only loads while active', async () => {
  const remote = createRemote()
  const tree = await mount(remote)
  assert.equal(remote.calls.some(call => call.op === 'mcpOverview'), false, 'inactive at mount')
  assert.equal(tree.root.findAll(node => node.props.embedded === true)[0].props.active, false)

  await click(tabButtons(tree)[2])
  assert.equal(tree.root.findAll(node => node.props.embedded === true)[0].props.active, true)
  assert.ok(remote.calls.some(call => call.op === 'mcpOverview'))
  assert.ok(remote.calls.some(call => call.op === 'mcpStatuses'))
  const text = panelText(tree)
  assert.ok(text.includes('firecrawl'))
  assert.ok(text.includes('已连接 · 3 个工具'))
  assert.ok(text.includes('添加服务'))
  assert.equal(text.includes('MCP 服务管理'), false)

  await click(tabButtons(tree)[1])
  assert.equal(tree.root.findAll(node => node.props.embedded === true)[0].props.active, false)
})

test('a read-only or unavailable MCP row keeps the embedded manager in its degraded state', async () => {
  const readOnly = await mount(createRemote({
    mcpOverview: { ...MCP_OVERVIEW, writable: false },
  }))
  await click(tabButtons(readOnly)[2])
  const add = visiblePanel(readOnly).findAll(node => node.type === 'button')
    .find(node => instanceText(node) === '添加服务')
  assert.equal(add.props['aria-disabled'], true)
  assert.equal(add.props.onClick, undefined)

  const unavailable = await mount(createRemote({
    mcpOverview: { available: false, writable: false, unavailableReason: 'manager-missing', servers: [] },
  }))
  await click(tabButtons(unavailable)[2])
  assert.ok(panelText(unavailable).includes('没有可用的 MCP 管理器'))
})

test('a failing MCP overview shows the error and keeps the tabs usable', async () => {
  const tree = await mount(createRemote({ mcpError: 'host is restarting' }))
  await click(tabButtons(tree)[2])
  const text = panelText(tree)
  assert.ok(text.includes('host is restarting'))
  assert.equal(tabButtons(tree).length, 3)
})

test('the embedded MCP refresh button re-reads the overview', async () => {
  const remote = createRemote()
  const tree = await mount(remote)
  await click(tabButtons(tree)[2])
  const before = remote.calls.filter(call => call.op === 'mcpOverview').length
  const refresh = visiblePanel(tree).findAll(node => node.type === 'button')
    .find(node => instanceText(node) === '刷新')
  await click(refresh)
  assert.equal(remote.calls.filter(call => call.op === 'mcpOverview').length, before + 1)
})

test('the selected tab is marked by one pill that follows it', async () => {
  const tree = await mount(createRemote())
  const pill = () => tree.root.find(node => typeof node.props.className === 'string'
    && node.props.className.includes('dsh-ct-hub-tab-indicator'))
  assert.equal(pill().props['aria-hidden'], true)
  assert.equal(pill().props.style.transform, 'translateX(calc(0% + 0px))')
  await click(tabButtons(tree)[1])
  assert.equal(pill().props.style.transform, 'translateX(calc(100% + 2px))')
  await click(tabButtons(tree)[2])
  assert.equal(pill().props.style.transform, 'translateX(calc(200% + 4px))')
})

test('the card glyphs render at the size they are given', () => {
  for (const Icon of [ExpertIcon, PresetIcon, SkillIcon]) {
    const tree = renderer.create(h(Icon, { size: 20 }))
    assert.equal(tree.toJSON().type, 'svg')
    assert.equal(tree.toJSON().props.width, 20)
    assert.deepEqual(tree.toJSON().children.map(child => child.type),
      Icon === ExpertIcon ? ['circle', 'path'] : Icon === PresetIcon ? ['path', 'path'] : ['path'])
    tree.unmount()
  }
})

test('the header summarizes what each tab can show', async () => {
  const tree = await mount(createRemote())
  const text = instanceText(tree.toJSON())
  assert.ok(text.includes(hubZh.hubExpertsSummary.replace('{count}', '4')))
  assert.ok(text.includes(hubZh.hubSkillsSummary))
  assert.ok(text.includes(hubZh.hubConnectorsSummary.replace('{count}', '1').replace('{mode}', hubZh.hubWritable)))
})

test('a single entry uses singular English and an unavailable Host cannot inherit the previous counts', async () => {
  const remote = createRemote()
  remote.hubStatus = async () => ({ experts: { available: true, count: 1 }, connectors: { available: true, count: 1 } })
  const tree = await renderPage(HubPage, hubEn, { remote })
  assert.ok(instanceText(tree.toJSON()).includes('1 expert preset · 1 MCP connector · read-only'))
  const replacement = createRemote()
  delete replacement.hubStatus
  await act(async () => { tree.update(h(HubPage, { remote: replacement, t: createTranslator(hubEn) })) })
  assert.equal(tree.root.findAllByProps({ className: 'dsh-ct-hub-summary' }).length, 0)
})

test('a failed read on a returning Host cannot revive its original counts', async () => {
  const remote = createRemote(), t = createTranslator(hubEn)
  const tree = await mount(remote)
  const unavailable = createRemote()
  delete remote.hubStatus
  delete unavailable.hubStatus
  for (const host of [unavailable, remote]) {
    await act(async () => { tree.update(h(HubPage, { remote: host, t })) })
    assert.equal(tree.root.findAllByProps({ className: 'dsh-ct-hub-summary' }).length, 0)
  }
})

test('a replacement Host keeps the tab but drops connector confirmations and late notices', async () => {
  const remote = createRemote(), next = createRemote(), t = createTranslator({ ...hubZh, ...mcpSettingsZh })
  let finish
  remote.mcpProbeServer = () => new Promise(resolve => { finish = resolve })
  const tree = await mount(remote)
  await click(tabButtons(tree)[2])
  await click(buttonByText(tree, '测试连接'))
  await click(buttonByText(tree, mcpSettingsZh.mcpDelete))
  const dialogs = () => tree.root.findAllByProps({ role: 'dialog' }).length
  assert.equal(dialogs(), 1)
  await act(async () => { tree.update(h(HubPage, { remote: next, t })) })
  assert.equal(tabButtons(tree)[2].props['aria-selected'], true)
  assert.equal(dialogs(), 0)
  await act(async () => { finish(envelope({ ok: true, durationMs: 12, toolNames: [] })) })
  assert.equal(instanceText(tree.toJSON()).includes('连接成功'), false)
})

test('the header reuses fresh expert and MCP counts even when the initial status arrives last', async () => {
  const mcpOverview = { ...MCP_OVERVIEW, servers: [...MCP_OVERVIEW.servers] }
  const remote = createRemote({ mcpOverview })
  let finish, reads = 0, presetCount = 5
  remote.hubStatus = () => { reads++; return new Promise(resolve => { finish = resolve }) }
  remote.expertsOverview = async () => ({ available: true, presetCount, experts: [], presets: [] })
  remote.expertsSave = async () => { presetCount++; return { expert: { status: 'registered' } } }
  const tree = await mount(remote)
  await click(buttonByText(tree, hubZh.hubExpertsNew))
  await click(buttonByText(tree, hubZh.hubExpertsSave))
  await click(tabButtons(tree)[2])
  await act(async () => { finish({ experts: { available: true, count: 4 }, connectors: { available: true, count: 0 } }) })
  const summary = () => instanceText(tree.root.findByProps({ className: 'dsh-ct-hub-summary' }))
  assert.equal(summary(), '6 个专家预设 · 1 个 MCP 连接器 · 可读写')
  mcpOverview.servers = []
  mcpOverview.writable = false
  await click(visiblePanel(tree).findAllByType('button').find(node => instanceText(node) === '刷新'))
  assert.equal(summary(), '6 个专家预设 · 0 个 MCP 连接器 · 只读')
  assert.equal(reads, 1)
})

test('selection stays subscribed across tab changes and follows a new session or store', async () => {
  const remote = createRemote(), t = createTranslator(hubZh)
  let subscribed = 0, removed = 0, sessionId = 'A', notify
  const selection = {
    subscribe(listener) { subscribed++; notify = listener; return () => { removed++ } },
    getSnapshot: () => ({ sessionId }),
  }
  const tree = await renderPage(HubPage, hubZh, { remote, selection })
  await click(tabButtons(tree)[1])
  await click(tabButtons(tree)[0])
  await act(async () => { sessionId = 'B'; notify() })
  assert.deepEqual(remote.calls.filter(call => call.op === 'skills').map(call => call.request.sessionId), ['A', 'B'])
  assert.deepEqual([subscribed, removed], [1, 0])
  await act(async () => { tree.update(h(HubPage, { remote, t, selection: { ...selection } })) })
  assert.deepEqual([subscribed, removed], [2, 1])
})

test('a build without the status read keeps the plain subtitle', async () => {
  const remote = createRemote()
  delete remote.hubStatus
  const tree = await mount(remote)
  assert.equal(tree.root.findAll(node => typeof node.props.className === 'string'
    && node.props.className.includes('dsh-ct-hub-summary')).length, 0)
  assert.ok(instanceText(tree.toJSON()).includes(hubZh.hubSubtitle))
})

test('toasts from different tabs share one list', async () => {
  const remote = createRemote()
  remote.expertsOverview = async () => envelope({
    available: true,
    presets: [],
    experts: [{ id: 'x', name: 'X', base: 'standard', promptLength: 1, presetId: 'chat-toolbox-expert-x', status: 'registered' }],
  })
  const tree = await mount(remote)
  // The page has no session starter here, so 「使用」 reports a failure toast.
  await click(visiblePanel(tree).findAll(node => node.type === 'button').find(node => instanceText(node) === '使用'))
  await click(tabButtons(tree)[2])
  await click(visiblePanel(tree).findAll(node => node.type === 'button').find(node => instanceText(node) === '测试连接'))
  await flush()
  const viewports = tree.root.findAll(node => node.props.className === 'dsh-ct-toasts')
  assert.equal(viewports.length, 1)
  const text = instanceText(viewports[0])
  assert.ok(text.includes(hubZh.hubExpertsStartFailed))
  assert.ok(text.includes('连接成功'))
})

test('the arrow keys, Home, and End move between the tabs', async () => {
  const tree = await mount(createRemote())
  const press = async (index, key) => {
    const event = { key, preventDefault() { this.prevented = true } }
    await act(async () => { tabButtons(tree)[index].props.onKeyDown(event) })
    return event
  }
  const selected = () => tabButtons(tree).map(tab => tab.props['aria-selected'])
  await press(0, 'ArrowRight')
  assert.deepEqual(selected(), [false, true, false])
  await press(1, 'ArrowLeft')
  assert.deepEqual(selected(), [true, false, false])
  await press(0, 'End')
  assert.deepEqual(selected(), [false, false, true])
  await press(2, 'ArrowRight')
  assert.deepEqual(selected(), [true, false, false])
  await press(0, 'ArrowLeft')
  assert.deepEqual(selected(), [false, false, true])
  await press(2, 'Home')
  assert.deepEqual(selected(), [true, false, false])
  const other = await press(0, 'a')
  assert.equal(other.prevented, undefined)
  assert.deepEqual(selected(), [true, false, false])
})

function createSlots() {
  const registrations = []
  return {
    registrations,
    inject(name, factory) {
      const dispose = factory()
      return () => { if (typeof dispose === 'function') dispose() }
    },
    register(options, component) {
      const entry = { options, component }
      registrations.push(entry)
      return () => { registrations.splice(registrations.indexOf(entry), 1) }
    },
  }
}

function createCtx(slots, uiWorkspace) {
  return { locale: { bind: () => createTranslator(hubZh) }, slots, uiWorkspace }
}

test('the launcher and the page are registered under one panel id', () => {
  const slots = createSlots()
  const dispose = registerHub(createCtx(slots), createRemote())

  const launcher = slots.registrations.find(entry => entry.options.name === 'sidebar.panellist')
  assert.ok(launcher, 'the sidebar launcher is registered')
  assert.equal(launcher.options.id, HUB_PANEL_ID)
  assert.equal(launcher.options.label(), hubZh.hubNav)
  assert.equal(launcher.component, HubPanelIcon)

  const page = slots.registrations.find(entry => entry.options.name === 'main')
  assert.ok(page, 'the main panel is registered')
  assert.equal(page.options.key, HUB_PANEL_ID)
  assert.equal(page.component, HubPage)
  // The navigation launcher is the only entry: never project this whole page
  // into the plugin manager's package details as a second copy.
  assert.deepEqual(slots.registrations.map(entry => entry.options.name), ['sidebar.panellist', 'main'])

  dispose()
  assert.equal(slots.registrations.length, 0, 'both registrations are withdrawn')
})

test('the page receives a session starter built on the workspace UI', () => {
  const slots = createSlots()
  const started = []
  const ctx = createCtx(slots, { startSession: (workspaceId, options) => { started.push({ workspaceId, options }) } })
  const dispose = registerHub(ctx, createRemote())
  const page = slots.registrations.find(entry => entry.options.name === 'main')
  page.options.inject().startSession('standard')
  assert.deepEqual(started, [{ workspaceId: undefined, options: { agentPreset: 'standard' } }])
  dispose()
})

test('the workspace starter reports an asynchronous failure on the selected preset', async () => {
  const slots = createSlots(), remote = createRemote()
  const dispose = registerHub(createCtx(slots, { async startSession() { throw new Error('session unavailable') } }), remote)
  remote.expertsOverview = () => ({ available: true, presets: [{ id: 'standard' }], experts: [] })
  const props = slots.registrations.find(entry => entry.options.name === 'main').options.inject()
  const tree = await renderPage(HubPage, hubZh, props)
  await click(buttonByText(tree, hubZh.hubExpertsUse))
  assert.ok(instanceText(tree.toJSON()).includes(`${hubZh.hubExpertsStartFailed}: session unavailable`))
  dispose()
})

test('a build without the workspace UI leaves the session starter undefined', () => {
  const slots = createSlots()
  const dispose = registerHub(createCtx(slots, undefined), createRemote())
  const page = slots.registrations.find(entry => entry.options.name === 'main')
  assert.equal(page.options.inject().startSession, undefined)
  dispose()
})

test('a renamed slot disables only its own surface', () => {
  const slots = createSlots()
  const originalWarn = console.warn
  console.warn = () => {}
  try {
    const ctx = createCtx({
      ...slots,
      inject(name, factory) {
        if (name === 'main') throw new Error('slot "main" does not exist')
        return slots.inject(name, factory)
      },
    })
    const dispose = registerHub(ctx, createRemote())
    assert.deepEqual(slots.registrations.map(entry => entry.options.name), ['sidebar.panellist'])
    dispose()
  } finally {
    console.warn = originalWarn
  }
})

test('the launcher glyph renders at the size the sidebar asks for', () => {
  const tree = renderer.create(h(HubPanelIcon, { size: 18, active: true }))
  assert.equal(tree.toJSON().type, 'svg')
  assert.equal(tree.toJSON().props.width, 18)
})
