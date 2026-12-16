import test from 'node:test'
import assert from 'node:assert/strict'
import renderer from 'react-test-renderer'
import { act, buttonByText, click, envelope, flush, h, mockRemote, renderPage, textOf as instanceText, translator as createTranslator } from '../fixtures/hub-ui.js'
import { HubPage, registerHub } from '../../src/hub-surface.js'
import { ExpertIcon, HubPanelIcon, PresetIcon, SkillIcon } from '../../src/hub/icons.js'
import { hubEn, hubZh } from '../../src/hub/locale.js'

function createRemote() {
  return mockRemote({
    expertsOverview: ['experts', { available: true, presets: [], experts: [] }],
    skillsOverview: ['skills', { root: '/tmp/skills', source: 'none', sessionScoped: false, skills: [] }],
    hubStatus: ['status', {
      experts: { available: true, count: 4 },
      skills: { registry: true, sessionCatalog: true },
    }],
  })
}

const mount = remote => renderPage(HubPage, hubZh, { remote })

test('native plugin tabs load only the selected catalog', async () => {
  const remote = createRemote(), slots = createSlots()
  const dispose = registerHub(createCtx(slots), remote)
  const [experts, skills] = slots.registrations
  const tree = await renderPage(experts.component, hubZh, experts.options.inject())
  assert.equal(tree.root.findAllByProps({ role: 'tablist' }).length, 0)
  assert.equal(remote.calls.some(call => call.op === 'skills'), false)
  assert.ok(instanceText(tree.toJSON()).includes('4 个专家预设'))
  const search = () => tree.root.findByProps({ type: 'search' }).props
  await act(async () => { search().onChange({ target: { value: 'review' } }) })
  await act(async () => { tree.update(h(skills.component, { ...skills.options.inject(), t: createTranslator(hubZh) })) })
  const text = instanceText(tree.toJSON())
  assert.ok(text.includes(hubZh.hubSkillsSummary))
  assert.ok(text.includes(hubZh.hubSkillsScopeRegistry))
  assert.ok(text.includes(hubZh.hubSkillsEmpty))
  assert.equal(remote.calls.filter(call => call.op === 'experts').length, 1)
  assert.equal(search().value, '')
  await act(async () => { tree.update(h(experts.component, { ...experts.options.inject(), t: createTranslator(hubZh) })) })
  assert.equal(search().value, 'review')
  dispose()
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

test('a single entry uses singular English and an unavailable Host cannot inherit the previous counts', async () => {
  const remote = createRemote()
  remote.hubStatus = async () => ({ experts: { available: true, count: 1 } })
  const tree = await renderPage(HubPage, hubEn, { remote })
  assert.equal(instanceText(tree.root.findByProps({ className: 'dsh-ct-hub-summary' })), '1 expert preset')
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

test('the header uses the fresh expert count even when the initial status arrives last', async () => {
  const remote = createRemote()
  let finish, reads = 0, presetCount = 5
  remote.hubStatus = () => { reads++; return new Promise(resolve => { finish = resolve }) }
  remote.expertsOverview = async () => ({ available: true, presetCount, experts: [], presets: [] })
  remote.expertsSave = async () => { presetCount++; return { expert: { status: 'registered' } } }
  const tree = await mount(remote)
  await click(buttonByText(tree, hubZh.hubExpertsNew))
  await click(buttonByText(tree, hubZh.hubExpertsSave))
  await act(async () => { finish({ experts: { available: true, count: 4 } }) })
  const summary = () => instanceText(tree.root.findByProps({ className: 'dsh-ct-hub-summary' }))
  assert.equal(summary(), '6 个专家预设')
  assert.equal(reads, 1)
})

test('selection on the skills tab follows a new session or store', async () => {
  const remote = createRemote(), t = createTranslator(hubZh)
  let subscribed = 0, removed = 0, sessionId = 'A', notify
  const selection = {
    subscribe(listener) { subscribed++; notify = listener; return () => { removed++ } },
    getSnapshot: () => ({ sessionId }),
  }
  const tree = await renderPage(HubPage, hubZh, { remote, selection, tab: 'skills' })
  await act(async () => { sessionId = 'B'; notify() })
  assert.deepEqual(remote.calls.filter(call => call.op === 'skills').map(call => call.request.sessionId), ['A', 'B'])
  assert.deepEqual([subscribed, removed], [1, 0])
  await act(async () => { tree.update(h(HubPage, { remote, t, tab: 'skills', selection: { ...selection } })) })
  assert.deepEqual([subscribed, removed], [2, 1])
})

test('a build without the status read still shows expert actions', async () => {
  const remote = createRemote()
  delete remote.hubStatus
  const tree = await mount(remote)
  assert.equal(tree.root.findAll(node => typeof node.props.className === 'string'
    && node.props.className.includes('dsh-ct-hub-summary')).length, 0)
  assert.ok(buttonByText(tree, hubZh.hubExpertsNew))
})

test('a toast reports session errors in the expert tab', async () => {
  const remote = createRemote()
  remote.expertsOverview = async () => envelope({
    available: true,
    presets: [],
    experts: [{ id: 'x', name: 'X', base: 'standard', promptLength: 1, presetId: 'chat-toolbox-expert-x', status: 'registered' }],
  })
  const tree = await mount(remote)
  // The page has no session starter here, so 「使用」 reports a failure toast.
  await click(tree.root.findAll(node => node.type === 'button').find(node => instanceText(node) === '使用'))
  await flush()
  const viewports = tree.root.findAll(node => node.props.className === 'dsh-ct-toasts')
  assert.equal(viewports.length, 1)
  const text = instanceText(viewports[0])
  assert.ok(text.includes(hubZh.hubExpertsStartFailed))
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

test('both localized tabs register in order and dispose together', () => {
  const slots = createSlots()
  const dispose = registerHub(createCtx(slots), createRemote())

  const options = slots.registrations.map(entry => entry.options)
  assert.deepEqual(options.map(o => o.name), ['plugins.tab', 'plugins.tab'])
  assert.deepEqual(options.map(o => o.label()), ['专家', '技能'])
  assert.deepEqual(options.map(o => o.id), ['chat-toolbox-experts', 'chat-toolbox-skills'])
  assert.ok(options[0].order > 0 && options[1].order > options[0].order)
  dispose()
  assert.equal(slots.registrations.length, 0, 'both registrations are withdrawn')
})

test('the page receives a session starter built on the workspace UI', () => {
  const slots = createSlots()
  const started = []
  const ctx = createCtx(slots, { startSession: (workspaceId, options) => { started.push({ workspaceId, options }) } })
  const dispose = registerHub(ctx, createRemote())
  const page = slots.registrations[0]
  page.options.inject().startSession('standard')
  assert.deepEqual(started, [{ workspaceId: undefined, options: { agentPreset: 'standard' } }])
  dispose()
})

test('the workspace starter reports an asynchronous failure on the selected preset', async () => {
  const slots = createSlots(), remote = createRemote()
  const dispose = registerHub(createCtx(slots, { async startSession() { throw new Error('session unavailable') } }), remote)
  remote.expertsOverview = () => ({ available: true, presets: [{ id: 'standard' }], experts: [] })
  const props = slots.registrations[0].options.inject()
  const tree = await renderPage(HubPage, hubZh, props)
  await click(buttonByText(tree, hubZh.hubExpertsUse))
  assert.ok(instanceText(tree.toJSON()).includes(`${hubZh.hubExpertsStartFailed}: session unavailable`))
  dispose()
})

test('a build without the workspace UI leaves the session starter undefined', () => {
  const slots = createSlots()
  const dispose = registerHub(createCtx(slots, undefined), createRemote())
  const page = slots.registrations[0]
  assert.equal(page.options.inject().startSession, undefined)
  dispose()
})

test('a missing plugins.tab slot leaves no orphaned launcher', () => {
  const slots = createSlots()
  const originalWarn = console.warn
  console.warn = () => {}
  try {
    const ctx = createCtx({
      ...slots,
      inject(name, factory) {
        if (name === 'plugins.tab') throw new Error('slot "plugins.tab" does not exist')
        return slots.inject(name, factory)
      },
    })
    const dispose = registerHub(ctx, createRemote())
    assert.deepEqual(slots.registrations.map(entry => entry.options.name), [])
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
