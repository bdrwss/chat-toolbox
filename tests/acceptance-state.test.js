import test from 'node:test'
import assert from 'node:assert/strict'
import { taskBoundary, acceptanceItems } from '../src/host/acceptance-state.js'

const user = (seq, text, kind = 'user') => ({ seq, type: 'user/message', data: { source: { kind }, content: [{ type: 'text', text }] } })
const end = { type: 'turn/end' }

test('requirements retain source and revision, undo restores the original list', () => {
  const log = [user(1, '1. 增加搜索。2. 禁止修改配置。\n- 兼容旧版；补充测试；更新文档'), end,
    user(3, '把「增加搜索」改为「增加筛选」'), end, user(5, '取消更新文档'), user(6, '取消那个限制')]
  const rows = acceptanceItems('s', log)
  assert.deepEqual(rows.map(r => r.kind), ['feature', 'constraint', 'compatibility', 'test', 'delivery', 'feature'])
  assert.equal(rows[0].description, '增加筛选')
  assert.equal(rows[0].revision, 2)
  assert.equal(rows[0].source.seq, 1)
  assert.equal(rows[0].updatedSeq, 3)
  assert.equal(rows[1].status, 'pending')
  assert.equal(rows[4].status, 'cancelled')
  assert.equal(rows[5].status, 'uncertain')
  const prior = acceptanceItems('s', log.slice(0, 2))
  assert.equal(prior[0].id, rows[0].id)
  assert.equal(prior[0].description, '增加搜索')
  assert.equal(prior[4].status, 'pending')
})
const goal = phase => ({ type: 'goal/change', data: { goal: { id: 'g', phase, objective: 'Invented objective' } } })
const texts = events => taskBoundary('s', events).requests.map(row => row.text)

test('only actual user text from this task and branch survives replay', () => {
  const log = [user(1, '上一个任务'), end, user(3, '只分析登录问题'), user(4, '不要改代码'), end,
    user(6, '补充：检查配置'), user(7, '/review'), user(8, '<goal_round>'), user(9, '建议修改', 'chat-toolbox/advisor'),
    user(10, '修复', 'chat-toolbox/review-repair'), { ...user(11, '摘要'), surfaceOp: 'replace' },
    { ...user(12, '扩展需求'), type: 'assistant/message' }, { ...user(13, '输出'), type: 'tool/result' }]
  assert.deepEqual(texts(log), ['只分析登录问题', '不要改代码', '补充：检查配置'])
  assert.deepEqual(taskBoundary('branch', log.slice(0, 3)).requests, [{ source: { sessionId: 'branch', seq: 3 }, text: '只分析登录问题' }])
})

test('goal groups amendments but never contributes model-generated requirements', () => {
  const log = [user(1, 'Add search'), goal('active'), end, user(4, 'Support keyboard input')]
  assert.deepEqual(texts(log), ['Add search', 'Support keyboard input'])
  assert.deepEqual(texts([...log, goal('complete'), user(6, 'Also test API')]), ['Also test API'])
  assert.deepEqual(texts([...log, user(5, '新任务：分析报错')]), ['新任务：分析报错'])
  assert.deepEqual(texts([user(1, 'Check token=hidden')]), ['Check token=[redacted]'])
})
