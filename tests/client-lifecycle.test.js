import test from 'node:test'
import assert from 'node:assert/strict'
import { setImmediate as settle } from 'node:timers/promises'
import { Context } from '@deepseek-ai/cordis'
import { apply, getChatZhLive, getSlashLive, writeChatZhConfig } from '../src/client.js'
import { createFeatureScopes } from '../src/shared/feature-scopes.js'

const off = {
  recallEnabled: false, sidebarActivityBar: false, hubEnabled: false, enhancerEnabled: false,
  versionTimelineEnabled: false, expertsEnabled: false, skillsEnabled: false, reviewDiagnosticsEnabled: false,
  modelMenuEnabled: false, effortSliderEnabled: false, modelLabelEnabled: false, agentTeamEnabled: false,
  persistentStatusEnabled: false, workspaceSwitcherEnabled: false, panelPinsEnabled: false, rewriteEnabled: false,
  advisorEnabled: false,
  anythingDshProviders: false, anythingImage: false, anythingAudio: false, anythingVideo: false, anythingAudioRead: false, anythingVideoRead: false,
}

// A traceable slot service gives every subscription to the real calling Cordis fiber.
async function harness(t, { forms = true, loading = false, connectors = false, advisor } = {}) {
  const root = new Context()
  const poll = Promise.withResolvers()
  const slots = new Map(), listeners = new Set(), locales = new Set(), styles = new Set()
  let snapshot = loading ? { status: 'loading' } : { value: { tools: off, zh: { zhEnabled: false } } }
  const writes = [], mounts = [], duplicate = []
  let releases = 0, signal
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'document')
  globalThis.document = {
    head: { appendChild: node => styles.add(node.name) },
    createElement: () => ({ setAttribute(name) { this.name = name }, remove() { styles.delete(this.name) } }),
  }
  t.after(async () => {
    try { await root.fiber.dispose() } finally {
      if (previous) Object.defineProperty(globalThis, 'document', previous)
      else delete globalThis.document
    }
  })
  const chatToolbox = {
    uiOptions: input => { signal = input; return poll.promise },
    versions: async req => ({ ok: true, value: req }),
    restoreVersion: async req => ({ ok: true, value: req }),
  }
  if (advisor) {
    chatToolbox.advisorReview = advisor.review
    root.provide('modelDirectories', { directoryFor: () => advisor.directory })
    root.provide('inputTriggers', { registerSource(source) {
      advisor.triggers.set(source.name, source)
      return () => advisor.triggers.delete(source.name)
    } })
  }
  const promptEnhancer = {}
  const official = {}
  root.provide('remote', { chatToolbox, promptEnhancer, connectors: official, async $mount(remote) {
    mounts.push(remote.package)
    return () => { releases += 1 }
  } })
  root.provide('remote.chatToolbox', chatToolbox)
  root.provide('remote.promptEnhancer', promptEnhancer)
  if (connectors) {
    root.provide('remote.connectors', official)
    root.provide('remote.mcpManager', {})
  }
  root.provide('uiConversation', { events: { register: () => () => {} } })
  root.provide('sessions', { scope: advisor?.scope })
  for (const name of ['workspaces', 'uiWorkspace', 'conversation']) root.provide(name, {})
  root.provide('locale', {
    register(name) { locales.add(name); return () => locales.delete(name) },
    getSnapshot: () => ({ active: 'zh' }),
    bind: () => key => key,
  })
  root.provide('slots', {
    [Symbol.for('cordis.tracker')]: { property: 'ctx' },
    inject(name, run) { return this.ctx.effect(run, name) },
    register(options) {
      const key = options.name + '/' + (options.id ?? options.key)
      if (slots.has(key)) duplicate.push(key)
      slots.set(key, options)
      return () => { slots.delete(key) }
    },
    entries() { return [] },
  })
  if (forms) root.provide('configForms', { get: () => ({
    getSnapshot: () => snapshot,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
    mutate: async ops => { writes.push(ops); return true },
  }) })
  const dispose = await apply(root)
  await settle()
  return {
    slots, locales, styles, listeners, mounts, writes, duplicate, dispose, poll,
    get signal() { return signal }, get releases() { return releases },
    ready() {
      snapshot = { value: {} }
      for (const fn of listeners) fn()
    },
    save(tools, zh = { zhEnabled: false }) {
      snapshot = { value: { tools: { ...off, ...tools }, zh } }
      for (const fn of listeners) fn()
    },
  }
}

test('all media category transitions keep the menu, settings and picker in sync without a reload', async t => {
  const h = await harness(t)
  const kinds = ['image', 'audio', 'video']
  const show = async mask => {
    h.save({ modelMenuEnabled: true, multimodalMenuEnabled: true,
      anythingImage: !!(mask & 1), anythingAudio: !!(mask & 2), anythingVideo: !!(mask & 4) })
    await settle()
  }
  for (let from = 0; from < 8; from++) {
    for (let to = 0; to < 8; to++) {
      await show(from)
      await show(to)
      const expected = kinds.filter((_, index) => to & (1 << index))
      const menu = h.slots.get('conversation.input.model.options/chat-toolbox-multimodal')
      const picker = h.slots.get('shell.overlay/mo-anything-media-model-host')
      assert.deepEqual(menu?.inject().sections ?? [], expected, `menu ${from} → ${to}`)
      assert.deepEqual(kinds.filter(kind => h.slots.has('conversation.input.model.pane/chat-toolbox-multimodal-' + kind)), expected)
      assert.deepEqual(picker?.inject().sections.map(section => section.kind) ?? [], expected)
      assert.deepEqual(kinds.filter(kind => h.slots.has('settings.models.footer/chat-toolbox-models-' + kind)), expected)
    }
  }
  assert.deepEqual(h.duplicate, [])
  assert.deepEqual(h.writes, [])
})

test('switching between inline and nested media keeps the same model directories', async t => {
  const h = await harness(t)
  const tools = { modelMenuEnabled: true, multimodalMenuEnabled: true, anythingDshProviders: true, anythingImage: true }
  const menu = () => h.slots.get('conversation.input.model.options/chat-toolbox-multimodal')?.inject()
  h.save(tools)
  await settle()
  const { catalogs } = menu()
  for (const multimodalMenuInlineEnabled of [false, true]) {
    h.save({ ...tools, multimodalMenuInlineEnabled })
    await settle()
    assert.equal(menu().catalogs, catalogs)
    assert.equal(menu().form.getSnapshot().value.multimodalMenuInlineEnabled, multimodalMenuInlineEnabled)
  }
  h.save({ ...tools, modelMenuEnabled: false })
  await settle()
  assert.equal(menu(), undefined)
  assert.ok(!h.slots.has('conversation.input.model.pane/chat-toolbox-multimodal-image'))
})

test('the picker follows provider reuse even when the visible categories stay the same', async t => {
  const h = await harness(t)
  for (const anythingDshProviders of [false, true, false]) {
    h.save({ anythingDshProviders, anythingImage: true })
    await settle()
    for (const slot of ['shell.overlay/mo-anything-media-model-host', 'settings.models.footer/chat-toolbox-models-image']) {
      assert.equal(h.slots.get(slot).inject().dshEnabled, anythingDshProviders)
    }
  }
  assert.deepEqual(h.duplicate, [])
})

test('coding tools keep one slot for either independent panel and release it when both are off', async t => {
  const h = await harness(t)
  for (const [checklist, panel, records] of [[true, true, false], [true, true, true], [true, false, true], [false, true, false], [false, false, false]]) {
    h.save({ acceptanceEnabled: checklist, acceptancePanelEnabled: panel, codingContinuityPanelEnabled: records })
    await settle()
    const slot = h.slots.get('conversation.input.right/chat-toolbox-coding')
    assert.equal(!!slot, (checklist && panel) || records)
    assert.equal(typeof slot?.inject().acceptance === 'function', checklist && panel)
    assert.equal(typeof slot?.inject().records === 'function', records)
  }
  assert.deepEqual(h.duplicate, [])
  assert.deepEqual(h.writes, [])
})

test('live form mounts each feature once, applies newer switches before a late poll and unloads everything', async t => {
  const h = await harness(t)
  assert.deepEqual(h.mounts, ['dsh-chat-toolbox'])
  assert.deepEqual([...h.locales], ['chat-toolbox', 'chat-toolbox-anything'])
  assert.ok(h.slots.has('conversation.chat.turnTail/chat-toolbox-media-previews'))
  assert.equal(h.slots.has('shell.overlay/mo-anything-media-model-host'), false)
  assert.ok(h.slots.has('settings.models.footer/chat-toolbox-legacy-media'))
  assert.equal(h.slots.size, 8)
  h.save({ anythingAudio: true })
  await settle()
  assert.ok(h.slots.has('settings.models.footer/chat-toolbox-models-audio'))
  assert.ok(h.slots.has('shell.overlay/mo-anything-media-model-host'))
  assert.equal(h.slots.has('conversation.input.right/mo-anything-model-seat'), false)
  assert.ok(h.slots.has('tool.call.toolview/media_generate_image'))
  assert.ok(h.slots.has('tool.call.toolview/media_generate_video'))
  assert.equal(h.slots.has('conversation.composer.dock/chat-toolbox-persistent-status'), false)
  assert.equal(getChatZhLive().enabled, false)
  h.save({ recallEnabled: true, versionTimelineEnabled: true, sidebarActivityBar: true, enhancerEnabled: true },
    { zhEnabled: true, chatZhMode: 'zh', translatorMode: 'dictionary', slashMenuZh: false })
  await settle()
  assert.equal(h.slots.has('connectors.actions/chat-toolbox-json-import'), false)
  assert.equal(h.slots.has('main/chat-toolbox-hub'), false)
  assert.ok(h.styles.has('data-dsh-toolbox-activity-bar'))
  assert.ok(h.slots.has('conversation.input.right/prompt-enhancer'))
  assert.ok(h.slots.has('conversation.session.header.utilities/chat-toolbox-chat-zh'))
  const actions = h.slots.get('conversation.chat.node/user').inject()
  assert.deepEqual(await actions.versions({ sessionId: 'a' }), { sessionId: 'a' })
  assert.deepEqual(await actions.restoreVersion({ versionId: 'b' }), { versionId: 'b' })
  assert.equal(typeof actions.openSession, 'function')
  h.poll.resolve({ ...off, zhEnabled: false, chatZhTranslator: true, chatZhDict: { Running: '本地' } })
  await settle()
  assert.equal(getChatZhLive().mode, 'zh')
  assert.equal(getChatZhLive().enabled, true, 'an older disabled parent cannot suppress a just-enabled default child')
  assert.equal(getChatZhLive().translator, false)
  assert.equal(getChatZhLive().dict.Running, '本地')
  assert.equal(getSlashLive().enabled, false)
  assert.ok(h.slots.has('conversation.chat.node/user'))
  assert.equal(await writeChatZhConfig({ chatZh: false, chatZhMode: 'zh' }), true)
  assert.deepEqual(h.writes[0].map(op => op.path), [['zh', 'chatZh'], ['zh', 'chatZhMode']])
  h.save({})
  h.save({ hubEnabled: true, expertsEnabled: true, skillsEnabled: true })
  h.save({ hubEnabled: true, expertsEnabled: true, skillsEnabled: true })
  await settle()
  assert.equal(h.slots.has('main/chat-toolbox-hub'), false)
  assert.ok(h.slots.has('plugins.tab/chat-toolbox-experts'))
  assert.ok(h.slots.has('plugins.tab/chat-toolbox-skills'))
  assert.equal(h.slots.size, 10)
  assert.equal(h.styles.has('data-dsh-toolbox-activity-bar'), false)
  assert.deepEqual([...h.locales], ['chat-toolbox', 'chat-toolbox-anything'])
  assert.deepEqual(h.duplicate, [])
  h.save({})
  await settle()
  assert.equal(h.slots.size, 8)
  await h.dispose()
  assert.equal(h.signal.aborted, true)
  assert.equal(h.releases, 1)
  assert.equal(h.listeners.size + h.slots.size + h.locales.size + h.styles.size, 0)
  assert.equal(await writeChatZhConfig({}), null)
})

test('official connector extension and its sizing disappear with the toolbox', async t => {
  const h = await harness(t, { connectors: true })
  const overlay = () => [...h.slots.keys()].filter(key => key.startsWith('shell.overlay/chat-toolbox-json-import'))
  assert.deepEqual(overlay(), ['shell.overlay/chat-toolbox-json-import'])
  assert.ok(h.styles.has('data-dsh-message-recall-styles'))
  await h.dispose()
  assert.deepEqual(overlay(), [])
  assert.equal(h.styles.size, 0)
})

test('a late default form is authoritative even after a failed poll guessed the same values', async t => {
  const h = await harness(t, { loading: true })
  h.poll.resolve({ ok: false, error: { code: 'offline' } })
  await settle()
  assert.equal(getChatZhLive().ready, false)
  h.ready()
  assert.equal(getChatZhLive().ready, true)
  await h.dispose()
})

test('without config forms a Host reply alone controls feature mounting', async t => {
  const h = await harness(t, { forms: false })
  // The persistent dock now needs its own switch, so the baseline is empty.
  assert.deepEqual([...h.slots.keys()], [])
  h.poll.resolve({ ...off, recallEnabled: true, zhEnabled: false })
  await settle()
  assert.equal(h.slots.size, 9)
  assert.ok(h.slots.has('tool.call.toolview/media_generate_image'))
  assert.ok(h.slots.has('conversation.chat.node/steering'))
  assert.equal(h.slots.has('settings.section/chat-toolbox'), false)
  await h.dispose()
  assert.equal(h.slots.size, 0)
})

test('independent advisor switches own the picker, request trigger and both record slots', async t => {
  const triggers = new Map(), calls = []
  const result = { id: 'opinion', text: 'advice', provider: 'p', model: 'm' }
  const h = await harness(t, { advisor: { triggers, review: async request => {
    calls.push(request)
    return calls.length === 1 ? { ok: true, value: result } : { ...result, id: 'opinion-2' }
  } } })
  const dock = 'conversation.input.dock/chat-toolbox-advisor-dock'
  const tail = 'conversation.chat.node/chat-toolbox-advisor'
  const menu = 'conversation.input.model.options/chat-toolbox-advisor-model'
  const pane = 'conversation.input.model.pane/advisor-model'
  const source = () => triggers.get('chat-toolbox-advisor')
  const config = { advisorEnabled: true, modelMenuEnabled: true, reviewEnabled: false }
  const present = () => [menu, pane, dock, tail].map(key => h.slots.has(key))
  assert.deepEqual(present(), [false, false, false, false])
  h.save(config)
  await settle()
  assert.deepEqual(present(), [true, true, true, true])
  assert.ok(source())
  assert.ok(h.styles.has('data-dct-advisor-records'))
  assert.equal(h.slots.get(tail).inject().pinned, true)
  h.save({ ...config, advisorPinnedHeadersEnabled: false })
  await settle()
  assert.equal(h.slots.get(tail).inject().pinned, false)
  h.save(config)
  await settle()
  assert.equal(h.slots.get(tail).inject().pinned, true)
  const store = h.slots.get(menu).inject('a').store
  assert.equal(store, h.slots.get(pane).inject('a').store)
  assert.notEqual(store, h.slots.get(menu).inject('b').store)
  const journal = h.slots.get(dock).inject().journal
  for (const id of ['a', 'b']) {
    assert.equal(await source().matchEnter({ sessionId: id }, '/advisor question', new AbortController().signal), 'handled')
    await settle()
    assert.equal(journal.read(id).length, 1)
    assert.equal(journal.read(id)[0].text, 'advice')
  }
  assert.deepEqual(calls.map(c => c.sessionId), ['a', 'b'])
  h.save({ ...config, advisorManualEnabled: false, advisorSmartEnabled: true })
  await settle()
  assert.equal(source(), undefined)
  assert.deepEqual(present(), [true, true, true, true])
  h.save({ ...config, advisorModelMenuEnabled: false })
  await settle()
  assert.ok(source())
  assert.deepEqual(present(), [false, false, true, true])
  h.save({ ...config, advisorRecordsEnabled: false })
  await settle()
  assert.ok(source())
  assert.deepEqual(present(), [true, true, false, false])
  assert.deepEqual(journal.read('a'), [])
  assert.equal(h.styles.has('data-dct-advisor-records'), false)
  h.save({ ...config, advisorEnabled: false })
  await settle()
  assert.equal(source(), undefined)
  assert.deepEqual(present(), [false, false, false, false])
  assert.deepEqual(h.duplicate, [])
  await h.dispose()
})

test('reopening the same session id uses a fresh advisor directory and releases both subscriptions', async t => {
  let session = new Context()
  const listeners = new Set()
  const directory = { store: { subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) } } }
  const h = await harness(t, { advisor: { triggers: new Map(), directory, scope: () => session } })
  h.save({ advisorEnabled: true, modelMenuEnabled: true })
  await settle()
  const menu = h.slots.get('conversation.input.model.options/chat-toolbox-advisor-model')
  const previous = menu.inject('a').store
  assert.equal(listeners.size, 1)
  await session.fiber.dispose()
  assert.equal(listeners.size, 0)
  session = new Context()
  assert.notEqual(menu.inject('a').store, previous)
  assert.equal(listeners.size, 1)
  await h.dispose()
  assert.equal(listeners.size, 0)
  await session.fiber.dispose()
})

test('a pending disposal cannot race a later mount or resurrect an unloaded scope', async () => {
  const ctx = new Context()
  ctx.provide('slots', {})
  const scopes = createFeatureScopes(ctx)
  const barrier = Promise.withResolvers(), events = []
  try {
    scopes.set('x', 1, scope => {
      events.push('mounted')
      scope.effect(() => async () => { await barrier.promise; events.push('disposed') })
    })
    await settle()
    scopes.set('x', 2, () => events.push('stale'))
    scopes.set('x', 3, () => events.push('late'))
    await settle()
    assert.deepEqual(events, ['mounted'])
    const done = scopes.dispose()
    barrier.resolve()
    await done
    scopes.set('x', 4, () => events.push('dead'))
    assert.deepEqual(events, ['mounted', 'disposed'])
  } finally { barrier.resolve(); await ctx.fiber.dispose() }
})

test('a failed mount is isolated and its fiber is released before a retry', async t => {
  const warn = t.mock.method(console, 'warn', () => {})
  const events = []
  const scopes = createFeatureScopes({ inject(_deps, fn) {
    const work = Promise.resolve().then(fn)
    work.dispose = () => { events.push('dispose') }
    return work
  } })
  scopes.set('bad', true, () => { throw Error('private detail') })
  scopes.set('other', true, () => { events.push('sibling') })
  await settle()
  assert.equal(warn.mock.callCount(), 1)
  assert.equal(JSON.stringify(warn.mock.calls[0].arguments).includes('private detail'), false)
  scopes.set('bad', false, () => {})
  scopes.set('bad', true, () => { events.push('retry') })
  await settle()
  assert.deepEqual(events, ['sibling', 'dispose', 'retry'])
  await scopes.dispose()
  assert.equal(events.filter(e => e === 'dispose').length, 3)
})
