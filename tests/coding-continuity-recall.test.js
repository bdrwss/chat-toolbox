import './isolated-home.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { continuityRuntime } from '../src/host/continuity-runtime.js'

const user = text => ({ source: { kind: 'user' }, content: [{ type: 'text', text }] })
function setup() {
  const directory = mkdtempSync(join(tmpdir(), 'resume-'))
  const events = [], hooks = {}
  const session = { id: 's', header: { cwd: directory }, get seq() { return events.length }, async readEvents() { return events.slice() } }
  const agent = { session }
  const config = { codingDecisionEnabled: true, codingResumeEnabled: true, codingContinuityPanelEnabled: true }
  const ctx = { agents: new Map([['s', agent]]), on(name, fn) { hooks[name] = fn } }
  const service = { ctx, config, assertSessionAccess(id) { assert.equal(id, 's') } }
  const runtime = continuityRuntime(service, directory)
  runtime.mount(ctx)
  const emit = (type, data = {}) => {
    const event = { type, data, seq: events.length }
    events.push(event)
    hooks['session/event'](session, event)
  }
  const step = async (messages = [], n = 1) => (await hooks['agent/pre-step']({ agent, step: n, signal: new AbortController().signal, turn: 4 }, async () => ({ kind: 'enter', messages }))).messages
  const view = () => runtime.report({ sessionId: 's' })
  const clear = token => runtime.report({ sessionId: 's', token, action: 'clear' })
  emit('user/message', user('实现搜索。确认决策：保持协议'))
  emit('turn/end')
  emit('turn/start', { turn: 4 })
  const restore = token => runtime.report({ sessionId: 's', action: 'resume', token })
  return { config, session, service, emit, step, view, clear, restore, directory, events }
}

test('long replay across a fresh runtime retains bounded records without retaining raw output', async () => {
  const h = setup()
  h.emit('goal/change', { goal: { id: 'long', phase: 'active' } })
  for (let i = 0; i < 2000; i++) {
    h.emit('user/message', user('补充：确认决策：规则' + i))
    h.emit('tool/result', { message: { toolCallId: String(i), content: 'private output' } })
  }
  const view = await h.view()
  const restarted = continuityRuntime(h.service, h.directory)
  assert.deepEqual(await restarted.report({ sessionId: 's' }), view)
  assert.equal(view.records.filter(r => r.kind === 'decision').length, 12)
  assert.match(view.summary, /规则1999/u)
  assert.doesNotMatch(view.summary, /private output/u)
  assert.ok(Buffer.byteLength(view.summary) <= 8192)
})

test('manual restore rechecks snapshot, sends once and respects newer instructions', async () => {
  const h = setup()
  await assert.rejects(h.restore('stale'), /Refresh/)
  await h.restore((await h.view()).token)
  assert.equal((await h.step([], 2)).length, 1)
  assert.equal((await h.step([], 3)).length, 0)
  h.emit('step/start')
  await h.restore((await h.view()).token)
  h.emit('user/message', user('新任务：修改界面'))
  assert.deepEqual(await h.step([], 4), [])
  h.config.codingResumeEnabled = false
  await assert.rejects(h.restore((await h.view()).token), /Refresh/)
})

test('resume is event-bound and never injects on a normal step or unrelated request', async () => {
  const h = setup()
  assert.deepEqual(await h.step(), [])
  assert.equal((await h.step([user('继续')])).length, 2)
  assert.equal((await h.step([user('继续')])).length, 1)
  h.emit('compaction/start')
  h.emit('compaction/summary')
  h.emit('compaction/end')
  assert.match((await h.step([], 3))[0].content[0].text, /保持协议/u)
  assert.deepEqual(await h.step([], 4), [])
  h.emit('goal/change', { goal: { id: 'a', phase: 'paused' } })
  h.emit('goal/change', { goal: { id: 'a', phase: 'active' } })
  assert.equal((await h.step([], 5)).length, 1)
  assert.equal((await h.step([user('新任务')])).length, 1)
  h.config.codingResumeEnabled = false
  assert.equal((await h.view()).summary, '')
  assert.equal((await h.step([user('继续')])).length, 1)
})

test('durable clear survives restart, stale clear fails and damaged marker blocks replay until reset', async () => {
  const h = setup()
  const { token } = await h.view()
  h.emit('step/start')
  await assert.rejects(h.clear(token), /Refresh/)
  await h.clear((await h.view()).token)
  const restarted = continuityRuntime(h.service, h.directory)
  assert.deepEqual((await restarted.report({ sessionId: 's' })).records, [])
  assert.equal((await h.step([user('继续')])).length, 1)
  const folder = join(h.directory, 'continuity')
  const path = join(folder, readdirSync(folder)[0])
  assert.deepEqual(JSON.parse(readFileSync(path, 'utf8')), { after: 3 })
  writeFileSync(path, '{')
  const broken = await h.view()
  assert.equal(broken.damaged, true)
  await h.clear(broken.token)
  h.emit('user/message', user('新任务：检查样式'))
  assert.doesNotMatch((await h.view()).summary, /保持协议/u)
  assert.match((await h.view()).summary, /检查样式/u)
})

test('fork prefix, rewound decisions and failed compaction cannot inject instructions', async () => {
  const h = setup()
  h.session.inheritedEventCount = 2
  assert.deepEqual((await h.view()).records, [])
  h.emit('user/message', user('确认决策：新分支'))
  assert.match((await h.view()).summary, /新分支/u)
  assert.doesNotMatch((await h.view()).summary, /保持协议/u)
  h.events.pop()
  assert.deepEqual((await h.view()).records, [])
  h.emit('user/message', user('新要求'))
  h.emit('compaction/summary')
  h.emit('compaction/end', { aborted: true })
  assert.deepEqual(await h.step([], 2), [])
})

test('access, session, workspace or option changes during replay discard the entire response', async () => {
  for (const change of [h => { h.service.assertSessionAccess = () => { throw Error('denied') } },
    h => h.service.ctx.agents.clear(), h => { h.session.header.cwd = tmpdir() }, h => { h.config.codingDecisionEnabled = false }]) {
    const h = setup()
    h.session.readEvents = async () => { change(h); return h.events }
    await assert.rejects(h.view())
  }
})
