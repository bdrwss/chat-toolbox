import test from 'node:test'
import assert from 'node:assert/strict'
import { acceptanceReport, mountAcceptance } from '../src/host/acceptance.js'

test('panel checks permissions before and after reading, fails closed and allows refresh', async () => {
  const { service, agent, events } = fixture()
  service.ctx = { agents: { get: () => agent } }
  const load = () => acceptanceReport(service, { sessionId: 's' })
  await assert.rejects(load(), { code: 'chatToolbox/disabled' })
  service.config.acceptancePanelEnabled = true
  let authorized = true
  service.assertSessionAccess = () => { if (!authorized) throw new Error('denied') }
  agent.session.readEvents = async () => { authorized = false; return events }
  await assert.rejects(load(), /denied/)
  authorized = true
  agent.session.readEvents = async () => { agent.session.seq++; return events }
  await assert.rejects(load(), { code: 'chatToolbox/stale' })
  agent.session.readEvents = async () => events
  const report = await load()
  assert.equal(report.items.length, 2)
  assert.doesNotMatch(JSON.stringify(report), /hidden/)
})

function fixture() {
  const events = [{ type: 'turn/start', seq: 1, data: { turn: 1 } },
    { type: 'user/message', seq: 2, data: { source: { kind: 'user' }, content: [{ type: 'text', text: '只分析，禁止修改。token=hidden' }] } }]
  const config = { acceptanceEnabled: true, acceptancePreflightEnabled: true }
  const sent = []
  const session = { id: 's', header: { cwd: process.cwd() }, seq: 2, readEvents: async () => events }
  const agent = { session, inbox: { nextStep: [] }, steer: message => sent.push(message) }
  const service = { config, assertSessionAccess() {} }
  let stop
  const mount = () => mountAcceptance(service, { agents: { get: () => agent }, on: (_, fn) => { stop = fn } })
  mount()
  return { service, agent, sent, events, mount, stop: () => stop({ agent, turn: 1, signal: new AbortController().signal }) }
}

test('delivery check is bounded across concurrent stops, replay and remount and grants no write access', async () => {
  const f = fixture()
  await Promise.all([f.stop(), f.stop()])
  await f.stop()
  assert.equal(f.sent.length, 1)
  assert.match(f.sent[0].content[0].text, /stay read-only/)
  assert.doesNotMatch(f.sent[0].content[0].text, /hidden/)
  f.events.push({ seq: 3, type: 'user/message', data: f.sent[0] })
  f.mount()
  await f.stop()
  assert.equal(f.sent.length, 1)
})

test('disabled checks, revoked access, changing logs and synthetic turns skip delivery', async () => {
  const f = fixture()
  let reads = 0
  f.agent.session.readEvents = async () => { reads++; return f.events }
  f.service.config.acceptanceEnabled = false
  await f.stop()
  assert.equal(reads, 0)
  f.service.config.acceptanceEnabled = true
  f.service.assertSessionAccess = () => { if (reads) throw new Error('denied') }
  await f.stop()
  f.service.assertSessionAccess = () => {}
  f.events[1].data.source.kind = 'chat-toolbox/advisor'
  await f.stop()
  f.events[1].data.source.kind = 'user'
  f.agent.session.readEvents = async () => { f.agent.session.seq++; return f.events }
  await f.stop()
  assert.equal(f.sent.length, 0)
})
