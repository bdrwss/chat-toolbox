import test from 'node:test'
import assert from 'node:assert/strict'
import { codingReport, recordCost, measureReview, diagnosticsEnabled } from '../src/host/coding-diagnostics.js'

test('statistics exclude inputs, isolate sessions, enforce access and clear on disable', async () => {
  const agent = { session: { id: 'a' } }
  const agents = new Map([['a', agent], ['b', { session: { id: 'b' } }]])
  const service = { config: {}, ctx: { agents }, assertSessionAccess(id) { if (id === 'private') throw Error('denied') } }
  const report = (sessionId = 'a') => codingReport(service, { sessionId })
  assert.equal(recordCost(service, agent, 'manual', 'ignored'), undefined)
  assert.throws(() => report(), /disabled/)
  service.config.codingDiagnosticsEnabled = true
  assert.throws(() => report('private'), /denied/)
  assert.throws(() => report('closed'), /Open the session/)
  assert.equal(report().bytes, 0)
  recordCost(service, agent, 'failures', '测试…')()
  recordCost(service, agent, 'budget')
  recordCost(service, agent, 'duplicate')
  await measureReview(service, agent, 'secret', async () => 'ok')
  const row = report()
  assert.ok(Object.values(row).every(Number.isSafeInteger))
  assert.deepEqual([row.advisor, row.failures, row.review, row.budget, row.duplicate, row.bytes, row.omissions], [1, 1, 1, 1, 1, 15, 1])
  assert.equal(report('b').bytes, 0)
  const finish = recordCost(service, agent, 'delivery')
  service.config.codingDiagnosticsEnabled = false
  diagnosticsEnabled(service)
  service.config.codingDiagnosticsEnabled = true
  finish()
  assert.equal(report().advisor, 0)
})
