import test from 'node:test'
import assert from 'node:assert/strict'
import { mountEnhancerSurfaces } from '../../src/enhancer/client/index.js'

/**
 * The merge seam: the enhancement half is mounted from the toolbox bundle, so it
 * must read the single merged configuration form (Loader row `chat-toolbox`) and
 * register its own locale namespace, settings section, and composer button.
 */
function createHarness({ form = { getSnapshot: () => ({ value: {} }), subscribe: () => () => {}, mutate: async () => ({ ok: true }) } } = {}) {
  const registered = []
  const locales = []
  const lookups = []
  const menus = []
  const formCtxs = []

  const registry = {
    configForms: {
      get(id) {
        lookups.push(id)
        return form
      },
    },
    contextMenus: {
      register(contribution) {
        menus.push(contribution)
        return () => {}
      },
    },
  }

  const makeCtx = (available) => ({
    ...available,
    locale: {
      register(namespace, dictionaries) {
        locales.push({ namespace, dictionaries })
        return () => {}
      },
      bind: () => key => key,
    },
    disposers: [],
    effect(fn) {
      const dispose = fn()
      if (typeof dispose === 'function') this.disposers.push(dispose)
      return typeof dispose === 'function' ? dispose : () => {}
    },
    inject(deps, callback) {
      const child = makeCtx(Object.fromEntries(deps.map(dep => [dep, registry[dep]])))
      formCtxs.push({ deps, child })
      callback(child)
      return () => {}
    },
    slots: {
      inject(_name, register) {
        register()
        return () => {}
      },
      register(options, component) {
        registered.push({ options, component })
        return () => {}
      },
      entries() {
        return [{ options: { store: { create: () => ({ actions: { openSection: () => {} } }) } } }]
      },
    },
  })

  const ctx = makeCtx({})
  return { ctx, registered, locales, lookups, menus, formCtxs }
}

test('mounting the enhancement half reads the merged config form and registers every surface', async () => {
  const harness = createHarness()
  const calls = []
  const remote = {
    enhance: (...args) => { calls.push(['enhance', args]); return Promise.resolve({ ok: true }) },
    listModels: (...args) => { calls.push(['listModels', args]); return Promise.resolve({ ok: true }) },
    preview: (...args) => { calls.push(['preview', args]); return Promise.resolve({ ok: true }) },
  }
  mountEnhancerSurfaces(harness.ctx, remote)

  // The merged row owns the only configuration form.
  assert.deepEqual(harness.lookups, ['chat-toolbox'])

  // Its own locale namespace, with the four dictionaries the standalone plugin had.
  assert.equal(harness.locales.length, 1)
  assert.equal(harness.locales[0].namespace, 'prompt-enhancer')
  assert.deepEqual(Object.keys(harness.locales[0].dictionaries).sort(), ['en', 'ja', 'ko', 'zh'])

  const ids = harness.registered.map(entry => `${entry.options.name}:${entry.options.id ?? entry.options.key ?? ''}`)
  assert.deepEqual(ids, [
    'settings.general.item:prompt-enhancer',
    'settings.section:prompt-enhancer',
    'settings.section.icon:prompt-enhancer',
    'conversation.input.right:prompt-enhancer',
  ])
  // The right-click menu is nested under the optional contextMenus service.
  assert.equal(harness.menus.length, 1)
  assert.equal(harness.menus[0].target, 'prompt-enhancer.button')

  // The composer button receives the merged form and the enhancement Remote calls.
  const button = harness.registered.at(-1)
  const actions = button.options.inject()
  assert.equal(typeof actions.rewrite.matchEnter, 'function')
  assert.equal('configurePrompt' in actions, false)
  const menu = harness.menus[0].resolve({ profileId: 'default' })
  assert.deepEqual(menu.map(item => item.id), ['switch-rules', 'configure-prompt'])
  assert.equal(await menu[1].run(), true)
  assert.equal(await actions.openSettings(), true)
  actions.enhance({ sessionId: 's-1', prompt: 'x' })
  actions.listModels({})
  actions.preview({ prompt: 'x' })
  // Without a conversation service, image and document collection answer empty.
  assert.deepEqual(await actions.collectImages([], new AbortController().signal), [])
  assert.deepEqual(await actions.collectDocuments([], new AbortController().signal), { documents: [], skipped: 0 })
  const settingsRegistration = harness.registered.find(entry => entry.options.name === 'settings.section')
  const sectionActions = settingsRegistration.options.inject()
  assert.equal(sectionActions.form, actions.profileForm)
  assert.equal('changelog' in sectionActions, false)
  assert.deepEqual(calls.map(entry => entry[0]), ['enhance', 'listModels', 'preview'])
})

test('PromptCraft reads and writes only its settings domain', async () => {
  const writes = []
  const snapshot = { value: { tools: { enhancerEnabled: true }, enhancer: { referenceFiles: false }, recallEnabled: true } }
  const form = { getSnapshot: () => snapshot, mutate: ops => { writes.push(ops); return true } }
  const harness = createHarness({ form })
  mountEnhancerSurfaces(harness.ctx, {})
  const scoped = harness.registered.at(-1).options.inject().profileForm
  assert.deepEqual(scoped.getSnapshot().value, { referenceFiles: false })
  assert.equal(scoped.getSnapshot(), scoped.getSnapshot())
  await scoped.mutate([{ op: 'set', path: ['referenceImages'], value: false }])
  assert.deepEqual(writes, [[{ op: 'set', path: ['enhancer', 'referenceImages'], value: false }]])
  assert.throws(() => scoped.mutate([{ op: 'set', path: ['recallEnabled'], value: false }]), RangeError)
})

test('removing the form releases the rewrite trigger tied to it', () => {
  const { ctx, formCtxs } = createHarness()
  let registered = 0
  ctx.inputTriggers = { registerSource() { registered++; return () => { registered-- } } }
  mountEnhancerSurfaces(ctx, {})
  assert.equal(registered, 1)
  for (const dispose of formCtxs[0].child.disposers) dispose()
  assert.equal(registered, 0)
})

test('without a configuration form the enhancement half stays inert instead of throwing', () => {
  const harness = createHarness({ form: null })
  let called = false
  mountEnhancerSurfaces(harness.ctx, {
    enhance: () => { called = true },
    listModels: () => { called = true },
    preview: () => { called = true },
  })
  // Its locale still registers so the namespace is not half-mounted...
  assert.equal(harness.locales.length, 1)
  // ...but nothing is attached to a form that does not exist.
  assert.deepEqual(harness.registered, [])
  assert.deepEqual(harness.menus, [])
  assert.equal(called, false)
})
