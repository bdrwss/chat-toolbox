import test from 'node:test'
import assert from 'node:assert/strict'
import { continuityProjection, continuitySummary } from '../src/host/coding-continuity.js'

const user = (seq, text) => ({ seq, type: 'user/message', data: { source: { kind: 'user' }, content: [{ type: 'text', text }] } })
const goal = (seq, phase, id = 'a') => ({ seq, type: 'goal/change', data: { goal: { id, phase } } })
const project = events => continuityProjection('s', events)

test('paired test outcomes expire on edits and keep only allowlisted failure categories', () => {
  const log = [user(1, '实现搜索。确认决策：保留单表单'),
    { seq: 2, type: 'assistant/message', data: { message: { content: [{ type: 'thinking', text: 'private' }, { type: 'text', text: '已排除：缓存\n下一步：运行测试' }] } } }]
  const snapshot = () => continuityProjection('s', log, { cwd: 'C:/project', decisions: true, failures: true }).records
  const run = (seq, isError) => log.push({ seq, type: 'tool/call', data: { callId: String(seq), name: 'pwsh', arguments: { command: 'node --test test.js' } } },
    { seq: seq + 1, timestamp: 123, type: 'tool/result', data: { message: { toolCallId: String(seq), isError, content: isError ? 'SyntaxError private output' : 'pass 1 fail 0' } } })
  run(3, true)
  assert.equal(snapshot().find(r => r.kind === 'failure').summary, 'test.js SyntaxError')
  assert.equal(snapshot().find(r => r.kind === 'decision').status, 'confirmed')
  assert.equal(snapshot().find(r => r.kind === 'excluded').status, 'unverified')
  assert.doesNotMatch(JSON.stringify(snapshot()), /private/)
  assert.doesNotMatch(JSON.stringify(project(log)), /保留单表单|缓存|SyntaxError/)
  run(5, false)
  assert.equal(snapshot().find(r => r.kind === 'failure').status, 'historical')
  assert.equal(snapshot().find(r => r.kind === 'test').status, 'passed')
  log.push({ seq: 7, type: 'tool/call', data: { name: 'apply_patch' } })
  assert.equal(snapshot().find(r => r.kind === 'test').status, 'historical')
})
const summaries = events => project(events).records.map(r => r.summary)

test('a result moved to a background job is never restored as a passing test', () => {
  const events = [user(0, '检查搜索'),
    { seq: 1, type: 'tool/call', data: { name: 'bash', callId: 'test', arguments: { command: 'node --test test.js' } } },
    { seq: 2, type: 'tool/result', data: { message: { toolCallId: 'test', content: 'pass 1\nfail 0\n[still running after 5ms; moved to background job 1]' } } }]
  const projection = continuityProjection('s', events, { cwd: process.cwd(), failures: true })
  assert.equal(projection.records.some(r => r.kind === 'test'), false)
  assert.doesNotMatch(continuitySummary(projection), /test\.js|background/)
})

test('summary uses whole UTF-8 records and declines partial constraints', () => {
  const many = Array.from({ length: 80 }, (_, i) => user(i + 1, '补充：' + i + '搜索'.repeat(80)))
  const summary = continuitySummary(project([user(0, '禁止联网'), ...many]))
  assert.match(summary, /不授予任何操作权限.*最新用户要求/u)
  assert.match(summary, /禁止联网/u)
  assert.match(summary, /部分记录已省略/u)
  assert.ok(Buffer.byteLength(summary) <= 8192)
  assert.doesNotMatch(summary, /�/u)
  assert.equal(continuitySummary(project([user(1, '禁止' + '写'.repeat(800))])), '')
  assert.equal(continuitySummary(project(many.map((_, i) => user(i, '禁止' + i + '上传'.repeat(60))))), '')
  assert.equal(continuitySummary(project([user(1, '检查'), goal(2, 'paused')])), '')
})

test('replaying only visible events reconstructs amended task without inherited or cancelled instructions', () => {
  const events = [user(1, '旧任务'), { seq: 2, type: 'session/end-seed', data: { inherited: true } },
    user(3, '保持协议。禁止上传。写文档'), goal(4, 'active'), { seq: 5, type: 'turn/end', data: {} },
    user(6, '将「写文档」改为「补测试」'), user(7, '取消保持协议'), { ...user(8, '取消禁止上传'), surfaceOp: 'replace' }]
  assert.deepEqual(summaries(events), ['禁止上传', '补测试'])
  assert.deepEqual(project(JSON.parse(JSON.stringify(events))), project(events))
  assert.deepEqual(summaries(events.slice(0, 5)), ['禁止上传', '保持协议', '写文档'])
  assert.deepEqual(continuityProjection('s', events, { after: 8 }).records, [])
  assert.equal(project([...events, goal(9, 'paused')]).paused, true)
  for (const stop of [goal(9, 'completed'), goal(9, 'active', 'other'), user(9, '取消当前任务')]) {
    assert.deepEqual(summaries([...events, stop, user(10, '继续')]), [])
  }
  assert.deepEqual(summaries([...events, user(9, '新任务：检查构建')]), ['新任务：检查构建'])
})
