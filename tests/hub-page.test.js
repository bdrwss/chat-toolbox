import test from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import renderer from 'react-test-renderer'
import { HUB_PANEL_ID, HubPage, registerHub } from '../src/hub/page.js'
import { ExpertIcon, HubPanelIcon, PresetIcon, SkillIcon } from '../src/hub/icons.js'
import { hubZh } from '../src/hub/locale.js'
import { mcpSettingsZh } from '../src/mcp/page.js'

const { act } = renderer
const h = React.createElement

function createTranslator(dict) {
  return (key, params = {}) => {
    let text = dict[key] ?? key
    for (const [name, value] of Object.entries(params)) text = text.replaceAll(`{${name}}`, String(value))
    return text
  }
}

/** Concatenated text below one rendered instance. */
function instanceText(node) {
  if (node === null || node === undefined) return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(instanceText).join(' ')
  if (Array.isArray(node.children)) return node.children.map(instanceText).join(' ')
  return ''
}

function envelope(value) {
  return { ok: true, value }
}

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
  const calls = []
  return {
    calls,
    async expertsOverview(signal) {
      calls.push({ op: 'experts', signal })
      return envelope({ available: true, presets: [], experts: [] })
    },
    async skillsOverview(request, signal) {
      calls.push({ op: 'skills', request, signal })
      return envelope({ root: '/tmp/skills', source: 'none', sessionScoped: false, skills: [] })
    },
    async mcpOverview(signal) {
      calls.push({ op: 'mcpOverview', signal })
      if (mcpError !== undefined) return { ok: false, error: { message: mcpError } }
      return envelope(mcpOverview)
    },
    async mcpStatuses(signal) {
      calls.push({ op: 'mcpStatuses', signal })
      return envelope({ servers: [] })
    },
    async mcpProbeServer(request, signal) {
      calls.push({ op: 'probe', request, signal })
      return envelope({ ok: true, durationMs: 12, toolNames: ['a'], truncated: false, closeConfirmed: true })
    },
    async hubStatus(signal) {
      calls.push({ op: 'status', signal })
      return envelope({
        experts: { available: true, count: 4 },
        skills: { registry: true, sessionCatalog: true },
        connectors: { available: true, writable: true, count: 1 },
      })
    },
  }
}

async function flush() {
  await act(async () => { await Promise.resolve() })
}

const mountedTrees = new Set()

async function mount(remote) {
  let tree
  await act(async () => { tree = renderer.create(h(HubPage, { remote, t: createTranslator({ ...hubZh, ...mcpSettingsZh }) })) })
  await flush()
  mountedTrees.add(tree)
  return tree
}

test.afterEach(async () => {
  for (const tree of mountedTrees) {
    await act(async () => { tree.unmount() })
  }
  mountedTrees.clear()
})

function tabButtons(tree) {
  return tree.root.findAll(node => node.type === 'button' && node.props.role === 'tab')
}

function visiblePanel(tree) {
  return tree.root.findAll(node => node.props.role === 'tabpanel' && node.props.hidden !== true)[0]
}

function panelText(tree) {
  return instanceText(visiblePanel(tree))
}

async function click(node) {
  await act(async () => { node.props.onClick() })
  await flush()
}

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
  assert.equal(add.props.disabled, true)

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
  }
})

test('the header summarizes what each tab can show', async () => {
  const tree = await mount(createRemote())
  const text = instanceText(tree.toJSON())
  assert.ok(text.includes(hubZh.hubExpertsSummary.replace('{count}', '4')))
  assert.ok(text.includes(hubZh.hubSkillsSummary))
  assert.ok(text.includes(hubZh.hubConnectorsSummary.replace('{count}', '1').replace('{mode}', hubZh.hubWritable)))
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
