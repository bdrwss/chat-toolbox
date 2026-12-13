import test from 'node:test'
import assert from 'node:assert/strict'
import {
  BUILTIN_RULES, DEFAULT_PROFILE_ID, INTENT_FIRST_PROFILE_ID, LEGACY_PROFILE_ID,
  resolveEnhancementProfile, SYSTEM_PROMPT, WORKBUDDY_PROFILE_ID,
} from '../../src/enhancer/profiles.js'
import { profileBadge, ruleProfileOptions, uniqueProfileName } from '../../src/enhancer/client/settings/helpers.js'
import { createRulePickerController, pickerPosition } from '../../src/enhancer/client/composer/rule-picker.js'
import { registerRulePickerShortcut } from '../../src/enhancer/client/composer/shortcuts.js'

const route = { provider: 'session-provider', model: 'session-model' }
const routeForSession = () => route
const custom = {
  id: LEGACY_PROFILE_ID,
  name: 'My legacy',
  provider: 'fixed-provider',
  model: 'fixed-model',
  temperature: 0.2,
  reasoningEffort: 'max',
  prompt: 'My own prompt',
}

test('all four built-ins resolve to their verbatim prompts and follow the Session model', () => {
  assert.equal(BUILTIN_RULES.length, 4)
  for (const rule of BUILTIN_RULES) {
    const resolved = resolveEnhancementProfile({
      activeProfile: rule.id,
      profiles: [],
    }, 'session-1', routeForSession)
    assert.notEqual(resolved.kind, 'invalid')
    assert.equal(resolved.system, rule.prompt)
    assert.equal(resolved.route, route)
    assert.equal(resolved.temperature, undefined)
    assert.equal(resolved.useLeastReasoning, true)
  }
  assert.equal(resolveEnhancementProfile({ activeProfile: DEFAULT_PROFILE_ID, profiles: [] }, 's', routeForSession).system, SYSTEM_PROMPT)
  assert.match(resolveEnhancementProfile({ activeProfile: LEGACY_PROFILE_ID, profiles: [] }, 'session-1', routeForSession).system, /senior prompt engineer/u)
  assert.match(resolveEnhancementProfile({ activeProfile: INTENT_FIRST_PROFILE_ID, profiles: [] }, 'session-1', routeForSession).system, /six dimensions/gu)
  assert.match(resolveEnhancementProfile({ activeProfile: WORKBUDDY_PROFILE_ID, profiles: [] }, 'session-1', routeForSession).system, /around 800 characters/u)
  assert.equal(resolveEnhancementProfile({ activeProfile: 'ghost', profiles: [] }).kind, 'invalid')
})

test('a custom profile with a reserved built-in id wins instead of being hidden or overwritten', () => {
  const resolved = resolveEnhancementProfile({
    activeProfile: LEGACY_PROFILE_ID,
    profiles: [custom],
  }, 'session-1', routeForSession)
  assert.equal(resolved.kind, 'custom')
  assert.equal(resolved.system, 'My own prompt')
  assert.deepEqual(resolved.route, { provider: 'fixed-provider', model: 'fixed-model' })
  const options = ruleProfileOptions([custom], key => key)
  assert.equal(options.filter(option => option.id === LEGACY_PROFILE_ID).length, 1)
  assert.equal(options.find(option => option.id === LEGACY_PROFILE_ID).name, 'My legacy')
  assert.equal(options.some(option => option.id === WORKBUDDY_PROFILE_ID), true)
})

test('badges and copied profile names are stable and unique', () => {
  assert.equal(profileBadge('默认档'), '默')
  assert.equal(profileBadge('WorkBuddy'), 'WO')
  assert.equal(profileBadge(' english '), 'EN')
  assert.equal(profileBadge(''), '??')
  const profiles = [{ name: '旧版规则 副本' }, { name: '旧版规则 副本 2' }]
  assert.equal(uniqueProfileName(profiles, '旧版规则 副本'), '旧版规则 副本 3')
  assert.equal(uniqueProfileName(profiles, '新名称'), '新名称')
})

function createForm(value, mutate) {
  let snapshot = { value: structuredClone(value) }
  return {
    getSnapshot: () => snapshot,
    mutate: mutate ?? (async operations => {
      for (const op of operations) snapshot.value[op.path[0]] = op.value
      return true
    }),
  }
}

test('rule picker switches through the same config form and closes only after acceptance', async () => {
  const controller = createRulePickerController()
  const form = createForm({ activeProfile: 'default', profiles: [] })
  controller.open('s1')
  assert.equal(controller.getSnapshot().open, true)
  assert.equal(await controller.select(form, INTENT_FIRST_PROFILE_ID), true)
  assert.equal(form.getSnapshot().value.activeProfile, INTENT_FIRST_PROFILE_ID)
  assert.equal(controller.getSnapshot().open, false)
  assert.equal(await controller.select(form, 'not-a-rule'), false)

  const refusing = createForm({ activeProfile: 'default', profiles: [] }, async () => false)
  controller.open('s1')
  assert.equal(await controller.select(refusing, WORKBUDDY_PROFILE_ID), false)
  assert.equal(controller.getSnapshot().open, true)
  assert.equal(controller.getSnapshot().error, 'activateFailed')
  assert.equal(refusing.getSnapshot().value.activeProfile, 'default')
})

test('two consecutive context menu rule changes work with the picker closed', async () => {
  const picker = createRulePickerController()
  const form = createForm({ activeProfile: 'default' })
  assert.ok(await picker.select(form, LEGACY_PROFILE_ID))
  assert.equal(picker.getSnapshot().busy, false)
  assert.ok(await picker.select(form, WORKBUDDY_PROFILE_ID))
  assert.equal(form.getSnapshot().value.activeProfile, WORKBUDDY_PROFILE_ID)
})

test('a late rule change cannot close or report an error in a reopened picker', async () => {
  const picker = createRulePickerController()
  for (const accepted of [true, false]) {
    let finish
    const form = createForm({}, () => new Promise(resolve => { finish = resolve }))
    picker.open('s1')
    const pending = picker.select(form, LEGACY_PROFILE_ID)
    picker.close()
    picker.open('s1')
    const reopened = picker.getSnapshot()
    finish(accepted)
    assert.equal(await pending, accepted)
    assert.equal(picker.getSnapshot(), reopened)
  }
})

test('unmounting an old composer leaves the replacement owner registered', () => {
  const picker = createRulePickerController()
  const release = picker.registerOwner('s1', () => false)
  picker.registerOwner('s1', () => true)
  release()
  assert.equal(picker.openFromShortcut(), true)
})

test('rule picker chooses an available owner and keeps the menu inside narrow viewports', () => {
  const controller = createRulePickerController()
  controller.registerOwner('background', () => false)
  controller.registerOwner('visible', () => true)
  assert.equal(controller.openFromShortcut(), true)
  assert.equal(controller.getSnapshot().owner, 'visible')
  const above = pickerPosition({ left: 500, right: 530, top: 500, bottom: 530 }, 800)
  assert.equal(above.placement, 'above')
  assert.ok(above.left >= 8 && above.left + above.width <= 792)
  const narrow = pickerPosition(null, 240)
  assert.ok(narrow.width <= 232)
  assert.ok(narrow.left >= 8)
})

test('shortcut registration keeps desktop Ctrl+J when free and degrades to unbound on conflict', () => {
  const registered = []
  const ctx = {
    shortcuts: {
      register(definition) {
        if (Object.keys(definition.defaults).length > 0 && registered.length === 0) throw new Error('conflict')
        registered.push(definition)
        return () => {}
      },
    },
    // Cordis client contexts reject access to services that were not injected.
    get(name) {
      if (name === 'shortcuts') return this.shortcuts
      throw new Error(`cannot get property ${name} without inject`)
    },
    get console() { throw new Error('cannot get property console without inject') },
  }
  const controller = createRulePickerController()
  const dispose = registerRulePickerShortcut(ctx, controller, key => key)
  assert.equal(registered.length, 1)
  assert.deepEqual(registered[0].defaults, {})
  assert.equal(controller.getSnapshot().shortcutConflict, true)
  const resolution = registered[0].resolve()
  resolution.run()
  assert.equal(controller.getSnapshot().open, false) // no owner registered yet

  dispose()
  assert.equal(controller.getSnapshot().shortcutConflict, false)

  const free = []
  const freeCtx = { shortcuts: { register(definition) { free.push(definition); return () => {} } } }
  registerRulePickerShortcut(freeCtx, createRulePickerController(), key => key)
  assert.equal(Object.keys(free[0].defaults).length, 3)
  assert.equal('web:windows' in free[0].defaults, false)
  assert.equal(free[0].id, 'prompt-enhancer.rule-picker')
  assert.deepEqual(free[0].regions, ['editable', 'page'])

  let enabled = false
  registerRulePickerShortcut(freeCtx, createRulePickerController(), key => key, () => enabled)
  const gatedDefinition = free.at(-1)
  assert.deepEqual(gatedDefinition.resolve(), { status: 'pass' })
  enabled = true
  assert.equal(gatedDefinition.resolve().status, 'handled')
})

test('rule shortcut retries only the active desktop profile after an atomic rejection', () => {
  const definitions = []
  const ctx = {
    shortcuts: {
      runtime: 'desktop',
      platform: 'windows',
      register(definition) {
        if (Object.keys(definition.defaults).length !== 1) throw new Error('atomic default rejection')
        definitions.push(definition)
        return () => {}
      },
    },
  }
  registerRulePickerShortcut(ctx, createRulePickerController(), key => key)
  assert.equal(definitions.length, 1)
  assert.deepEqual(Object.keys(definitions[0].defaults), ['desktop:windows'])
})

test('a Web-only host that rejects Ctrl+J still registers unbound without touching ctx.console', () => {
  const definitions = []
  const ctx = {
    get(name) {
      if (name !== 'shortcuts') throw new Error(`cannot get property ${name} without inject`)
      return {
        register(definition) {
          const hasWebDefault = Object.keys(definition.defaults).some(key => key.startsWith('web:'))
          if (hasWebDefault || Object.keys(definition.defaults).length > 0) throw new Error('Unsupported Web shortcut')
          definitions.push(definition)
          return () => {}
        },
      }
    },
    get console() { throw new Error('cannot get property console without inject') },
  }
  const controller = createRulePickerController()
  assert.doesNotThrow(() => registerRulePickerShortcut(ctx, controller, key => key))
  assert.equal(definitions.length, 1)
  assert.deepEqual(definitions[0].defaults, {})
  assert.equal(controller.getSnapshot().shortcutConflict, true)
})

test('even a total shortcut failure never breaks PromptCraft mounting', () => {
  const ctx = {
    get(name) {
      if (name !== 'shortcuts') throw new Error(`cannot get property ${name} without inject`)
      return { register() { throw new Error('registry unavailable') } }
    },
    get console() { throw new Error('cannot get property console without inject') },
  }
  assert.doesNotThrow(() => registerRulePickerShortcut(ctx, createRulePickerController(), key => key))
})
