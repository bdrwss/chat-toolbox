import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ConfigSchema, fields } from '../src/config/schema.js'
import { DOMAIN_KEYS, SWITCHES, enabled, featureFlags, liveConfig } from '../src/config/domains.js'
import { ACTION_STYLES } from '../src/shared/settings-ui.js'
import remote from '../remote.js'
import { mountAstraEfforts } from '../src/host/astra-efforts.js'
import { mountAstraPersistent } from '../src/host/astra-persistent.js'
import { persistentProjection } from '../src/host/persistent-budget.js'

const root = new URL('../', import.meta.url)
const readJSON = rel => JSON.parse(readFileSync(new URL(rel, root), 'utf8'))

// Every switch must be wired through all four public layers. This is the
// structural guard for the "every feature has its own switch" requirement.
test('every switch is wired through schema, domains, wire protocol and locales', () => {
  const tools = fields.tools
  const wire = remote.methods['chatToolbox/uiOptions'].result.jsonSchema.properties
  const zh = readJSON('src/locale/zh.json').settings
  const en = readJSON('src/locale/en.json').settings
  const uiSchema = remote.methods['chatToolbox/uiOptions'].result.jsonSchema
  for (const [key, field] of Object.entries(uiSchema.properties)) {
    assert.ok(field && typeof field.type === 'string', `missing wire JSON schema for ${key}`)
  }
  const domainKeys = DOMAIN_KEYS.tools
  for (const key of SWITCHES) {
    // schema + domains (tools switches) must agree
    if (domainKeys.includes(key)) assert.ok(tools[key], `missing tool field: ${key}`)
    assert.ok(wire[key], `missing uiOptions wire field: ${key}`)
    assert.equal(wire[key].type, 'boolean', key)
    assert.ok(zh[key], `missing zh label: ${key}`)
    assert.ok(zh[key + 'Hint'], `missing zh hint: ${key}`)
    assert.ok(en[key], `missing en label: ${key}`)
    assert.ok(en[key + 'Hint'], `missing en hint: ${key}`)
  }
  // The number of advertised switches matches the number actually rendered.
  const settingsPage = readFileSync(new URL('src/settings-page.js', root), 'utf8')
  assert.match(settingsPage, /TOOL_KEYS = Object\.freeze\(\[\.\.\.SWITCHES/)
})

test('featureFlags reports every switch and respects live volatile refs', () => {
  const flags = featureFlags(liveConfig(ConfigSchema({})))
  for (const key of SWITCHES) {
    const optIn = ['advisorDiffEnabled', 'advisorErrorsEnabled', 'advisorSourceEnabled', 'advisorUntrackedEnabled', 'advisorSmartEnabled', 'advisorRequiredEnabled', 'advisorManualFeedbackEnabled', 'reviewFindingsEnabled', 'reviewFeedbackEnabled', 'reviewRepairEnabled', 'reviewVerificationEnabled', 'reviewRecheckEnabled', 'acceptanceEnabled', 'acceptanceEvidenceEnabled', 'acceptancePreflightEnabled', 'acceptancePanelEnabled', 'advisorDedupEnabled', 'advisorCompactContextEnabled', 'mediaToolScopeEnabled', 'mediaPromptScopeEnabled', 'codingDiagnosticsEnabled', 'codingDecisionEnabled', 'codingFailuresEnabled', 'codingResumeEnabled', 'codingContinuityPanelEnabled', 'imageEnabled', 'videoEnabled', 'multimodalMenuEnabled', 'multimodalMenuInlineEnabled', 'composerMediaModeEnabled'].includes(key)
    assert.equal(flags[key], !optIn, key)
    assert.equal(enabled({}, key), !optIn, key)
    assert.equal(enabled({ [key]: { get: () => optIn } }, key), optIn, key)
  }
  let active = false
  const view = liveConfig({ tools: { versionTimelineEnabled: { get: () => active } } })
  assert.equal(enabled(view, 'versionTimelineEnabled'), false)
  active = true
  assert.equal(enabled(view, 'versionTimelineEnabled'), true)
})

test('media tools default on and can be disabled independently', () => {
  const keys = ['anythingDshProviders', 'anythingImage', 'anythingAudio', 'anythingVideo', 'anythingAudioRead', 'anythingVideoRead']
  const defaults = featureFlags(liveConfig(ConfigSchema({})))
  for (const key of keys) {
    assert.equal(defaults[key], true, key)
    const config = ConfigSchema({ tools: { [key]: false } })
    assert.deepEqual(featureFlags(liveConfig(config)), { ...defaults, [key]: false })
  }
})

// Astra effort overrides must be inert while the switch is off and become active
// again on re-enable, all without a reload or a config-change event.
test('Astra efforts switch is evaluated on every adapter call and can re-enable', async () => {
  let enabled = true
  const model = {
    id: 'gpt-6.3-astra', api: 'openai-completions', compat: {}, baseUrl: 'https://gateway.example/v1',
    reasoning: { efforts: [{ id: 'low' }, { id: 'high' }], defaultEffort: 'high' },
    thinkingLevelMap: { low: 'low', medium: 'medium', high: 'high', xhigh: 'xhigh', max: 'max' },
  }
  class PiAiAdapter {
    current() { return { models: { getModel: () => model, getModels: () => [model] } } }
    prepareCall() { return Promise.resolve({ model: { reasoning: { efforts: [{ id: 'high' }] } }, stream: () => 'native' }) }
    resolveModel() { return Promise.resolve('native-model') }
    streamWithSnapshot() { return 'extended' }
  }
  const adapter = new PiAiAdapter()
  const emitted = []
  const ctx = {
    llm: { adapters: new Map([['custom', { adapter }]]) },
    effect: init => { init(); return () => {} },
    on: () => {},
    emit: (...args) => emitted.push(args),
  }
  mountAstraEfforts(ctx, () => enabled)
  const extended = await adapter.prepareCall('custom', 'codex~gpt-6.3-astra')
  assert.ok(extended.model.reasoning.efforts.some(e => e.id === 'persistent'), 'enabled offers persistent')
  // Disabled: the native effort list is returned untouched.
  enabled = false
  const native = await adapter.prepareCall('custom', 'codex~gpt-6.3-astra')
  assert.deepEqual(native.model.reasoning.efforts, [{ id: 'high' }], 'disabled is native')
  // Re-enable without reload: the override is still installed and active again.
  enabled = true
  const again = await adapter.prepareCall('custom', 'codex~gpt-6.3-astra')
  assert.ok(again.model.reasoning.efforts.some(e => e.id === 'persistent'), 're-enable works without reload')
})

// A disabled Persistent switch removes prompt sections, clock tools and reminders
// at call time; re-enabling restores them without remounting.
test('Astra Persistent switch gates prompt sections and clock tools live', async () => {
  let enabled = true
  let state = persistentProjection.init({})
  state = persistentProjection.apply(state, { time: 0, seq: 0, type: 'turn/start', data: { turn: 1 } })
  const session = { id: 's', header: {} }
  const selection = { provider: 'custom', model: 'codex~gpt-6.3-astra', reasoningEffort: 'persistent' }
  const agent = { session, model: { current: () => selection }, inbox: { nextStep: [], nextTurn: [] } }
  const sections = [], events = new Map()
  let registry
  await mountAstraPersistent({
    sessionProjections: { async register() { return { stateOf: () => state } } },
    fiber: { assertActive() {} },
    agents: { get: () => agent },
    systemPrompt: { section: s => sections.push(s) },
    tools: { include: r => { registry = r } },
    on: (name, fn) => events.set(name, fn),
    effect: init => { init() },
  }, { now: () => 0, isEnabled: () => enabled })
  const context = { agent, modelSelection: selection, toolStep: { declarations: [] } }
  const activeText = sections.map(s => s.text(context)).join('\n')
  assert.match(activeText, /persistent_mode/, 'enabled contributes prompt sections')
  assert.ok(registry.get('clock_curr_time', agent), 'enabled exposes clock tools')
  enabled = false
  assert.equal(sections.map(s => s.text(context)).join(''), '', 'disabled contributes no prompt text')
  assert.equal(registry.get('clock_curr_time', agent), undefined, 'disabled hides clock tools')
  enabled = true
  assert.match(sections.map(s => s.text(context)).join('\n'), /persistent_mode/, 're-enable restores prompt')
  assert.ok(registry.get('clock_curr_time', agent), 're-enable restores clock tools')
})

test('settings and menu switches share DSH colors, position, and reduced motion', () => {
  assert.match(ACTION_STYLES, /\.dsh-mr-switch-track,\.dct-menu-track\{[^}]*width:36px;height:20px;[^}]*--dsw-alias-border-l3/)
  assert.match(ACTION_STYLES, /:checked\+\.dsh-mr-switch-track,\[aria-checked=true\]>\.dct-menu-track\{[^}]*--dsw-alias-brand-primary/)
  assert.match(ACTION_STYLES, /\.dct-menu-track::after\{[^}]*translateX\(16px\)/)
  assert.match(ACTION_STYLES, /prefers-reduced-motion:reduce\)\{[^}]*\.dct-menu-track::after\{transition:none/)
  assert.match(ACTION_STYLES, /\.dct-menu-row\{[^}]*box-sizing:border-box;width:100%/)
})
