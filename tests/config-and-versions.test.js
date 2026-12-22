import { scratch } from './isolated-home.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { readFile, writeFile } from 'node:fs/promises'
import { ConfigSchema, fields } from '../src/config/schema.js'
import { DOMAIN_KEYS, featureFlags, liveConfig, mutateDomain, readDomain, scopedForm, SWITCHES } from '../src/config/domains.js'
import { VersionHistory } from '../src/host/versions.js'

test('schema ownership is exhaustive, exclusive and stable for volatile opt-outs', () => {
  const keys = Object.values(DOMAIN_KEYS).flat()
  assert.equal(new Set(keys).size, keys.length)
  for (const [domain, group] of Object.entries(fields)) {
    assert.deepEqual(Object.keys(group).sort(), [...DOMAIN_KEYS[domain]].sort())
  }
  const flags = featureFlags(liveConfig(ConfigSchema({})))
  assert.deepEqual(Object.keys(flags).sort(), [...SWITCHES].sort())
  assert.deepEqual(SWITCHES.filter(key => !flags[key]), ['multimodalMenuEnabled', 'multimodalMenuInlineEnabled', 'composerMediaModeEnabled', 'advisorDiffEnabled', 'advisorErrorsEnabled', 'advisorSourceEnabled', 'advisorUntrackedEnabled', 'advisorSmartEnabled', 'advisorRequiredEnabled', 'advisorManualFeedbackEnabled', 'reviewFindingsEnabled', 'reviewFeedbackEnabled', 'reviewRepairEnabled', 'reviewVerificationEnabled', 'reviewRecheckEnabled', 'acceptanceEnabled', 'acceptanceEvidenceEnabled', 'acceptancePreflightEnabled', 'acceptancePanelEnabled', 'advisorDedupEnabled', 'advisorCompactContextEnabled', 'mediaToolScopeEnabled', 'mediaPromptScopeEnabled', 'codingDiagnosticsEnabled', 'codingDecisionEnabled', 'codingFailuresEnabled', 'codingResumeEnabled', 'codingContinuityPanelEnabled', 'imageEnabled', 'videoEnabled'])
  const raw = ConfigSchema({ sidebarActivityBar: false, chatZh: false, tools: { hubEnabled: false }, zh: { chatZh: true } })
  const view = liveConfig(raw)
  assert.equal(view.chatZh.get(), true)
  assert.equal(featureFlags(view).sidebarActivityBar, false)
  assert.equal(featureFlags(view).hubEnabled, false)
  let active = false
  const dynamic = liveConfig({ tools: { recallEnabled: { get: () => active } } })
  assert.equal(featureFlags(dynamic).recallEnabled, false)
  active = true
  assert.equal(featureFlags(dynamic).recallEnabled, true)
})

test('a form imports only its own 4.x keys on the first write and rejects mixed operations', () => {
  let value = { chatZh: false, maxRedo: 6, contextEnabled: true, referenceImages: false, sidebarActivityBar: false }
  let snapshot = { value, writable: true }
  const calls = []
  const form = { getSnapshot: () => snapshot, mutate: ops => calls.push(ops), subscribe: listener => listener() }
  const scoped = scopedForm(form, 'zh', 'tools')
  assert.equal(scoped.getSnapshot(), scoped.getSnapshot())
  assert.equal(scoped.subscribe(() => true), true)
  assert.deepEqual(scoped.getSnapshot().value, { chatZh: false, sidebarActivityBar: false })
  assert.deepEqual(readDomain(value, 'enhancer'), { referenceImages: false })
  const set = (key, value) => ({ op: 'set', path: [key], value })
  const mode = set('chatZhMode', 'zh')
  scoped.mutate([mode])
  assert.deepEqual(calls[0], [set('zh', { chatZh: false, chatZhMode: 'zh' })])
  value = { ...value, zh: { chatZh: true } }
  snapshot = { value }
  assert.equal(scoped.getSnapshot().value.chatZh, true)
  scoped.mutate([mode])
  assert.deepEqual(calls[1], [{ ...mode, path: ['zh', 'chatZhMode'] }])
  for (const ops of [[mode, set('recallEnabled', false)], [set('maxRedo', 1)], [{ ...mode, path: ['chatZh', 'bad'] }],
    [{ ...mode, op: 'remove' }], [], null]) assert.throws(() => scoped.mutate(ops), RangeError)
  assert.throws(() => mutateDomain(form, 'zh', []), RangeError)
  assert.throws(() => readDomain(value, 'constructor'), RangeError)
  assert.throws(() => scopedForm(form, '__proto__'), RangeError)
  assert.equal(scopedForm(null, 'zh'), null)
  assert.equal(calls.length, 2)
})

test('version links survive restart without text and a restricted intermediary severs the path', async () => {
  const path = join(await scratch(), 'versions.json')
  const history = new VersionHistory(path, true)
  history.record('a', 'b', 1)
  history.record('b', 'c', 2)
  history.record('b', 'd', 3)
  const loaded = new VersionHistory(path, true)
  assert.deepEqual(loaded.links, history.links)
  assert.deepEqual(Object.keys(loaded.links[0]).sort(), ['at', 'id', 'parentId'])
  assert.deepEqual(loaded.family('d', id => id !== 'b'), [{ id: 'd', at: 3 }])
  assert.equal(loaded.family('c', () => true).length, 4)
  loaded.configure(false)
  loaded.record('d', 'e', 4)
  assert.equal(new VersionHistory(path, true).links.length, 3)
  loaded.configure(true)
  assert.equal(loaded.links.length, 4)
  loaded.configure(false)
  for (let i = 0; i < 260; i++) loaded.record('a', String(i))
  assert.equal(loaded.links.length, 256)
  loaded.record('a', 'a')
  assert.equal(loaded.links.at(-1).id, '259')
})

test('a damaged index remains untouched when new links arrive', async () => {
  const path = join(await scratch(), 'versions.json')
  for (const input of ['{', '{}', '{"format":1,"links":[null]}']) {
    await writeFile(path, input)
    const errors = []
    const history = new VersionHistory(path, true, error => errors.push(error))
    history.record('old', 'new')
    assert.equal(errors.length, 1)
    assert.equal(await readFile(path, 'utf8'), input)
  }
})
