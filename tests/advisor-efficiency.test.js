import test from 'node:test'
import assert from 'node:assert/strict'
import { nextCheckpoint } from '../src/host/advisor-loop.js'
import { advisorProjection } from '../src/host/advisor-state.js'
import { compactContext } from '../src/host/advisor-compact.js'
import { advisorContext } from '../src/host/advisor-context.js'

function sample(tools, step = 2) {
  let state = advisorProjection.init({})
  function emit(type, data) { state = advisorProjection.apply(state, { type, data }) }
  emit('turn/start', { turn: 1 })
  emit('user/message', { source: { kind: 'user' }, content: [{ type: 'text', text: 'Implement search' }] })
  emit('step/start', { step })
  for (const [i, [name, error]] of tools.entries()) {
    const callId = String(i)
    emit('tool/call', { name, callId })
    emit('tool/result', { message: { toolCallId: callId, isError: !!error, content: [{ type: 'text', text: error || 'ok' }] } })
  }
  return state.open
}
const cases = [sample([['edit'], ['write']]), sample([['grep', 'miss'], ['glob', 'miss']]),
  sample([['pwsh', 'error A'], ['pwsh', 'error B']]), sample([['pwsh', 'error A'], ['pwsh', 'error A']]),
  sample([['read']], 6), sample([['bash', 'failed build'], ['bash', 'failed build']]), sample([])]
const history = Array.from({ length: 32 }, (_, i) => ({ seq: i + 1, type: i ? 'assistant/message' : 'user/message', data: i
  ? { message: { content: [{ type: 'text', text: 'x'.repeat(2000) }] } } : { source: { kind: 'user' }, content: [{ type: 'text', text: 'Implement search' }] } }))

test('fixed legacy baseline for automatic pre-step candidates and UTF-8 context', () => {
  assert.deepEqual(cases.map(open => nextCheckpoint(open, { smart: true })), ['changes', 'failures', 'failures', 'failures', 'complex', 'failures', undefined])
  assert.equal(Buffer.byteLength(advisorContext(history)), 48353)
  assert.equal(Buffer.byteLength(compactContext(history, [], null, [], 'changes')), 1835)
})

test('compact phase context retains task constraints, real tool results and scoped evidence', () => {
  const log = [...history, { type: 'user/message', data: { source: { kind: 'user' }, content: [{ type: 'text', text: '禁止修改配置' }] } },
    { type: 'tool/call', data: { name: 'pwsh', callId: 'c' } },
    { type: 'tool/result', data: { message: { toolCallId: 'c', isError: true } } }]
  const build = trigger => compactContext(log, [], { text: 'Current strategy' }, ['Workspace changes ' + 'x'.repeat(40000), 'Recent failed diagnostics: build error'], trigger, { sessionId: 's' })
  assert.doesNotMatch(build('plan'), /diagnostics|Workspace changes|pwsh/)
  assert.match(build('plan'), /Current strategy/)
  assert.match(build('failures'), /build error/)
  assert.match(build('delivery'), /Unverified requirements/)
  assert.match(build('delivery'), /pwsh failed/)
  for (const phase of ['plan', 'changes', 'failures', 'delivery']) {
    assert.match(build(phase), /Implement search/)
    assert.match(build(phase), /禁止修改配置/)
    assert.ok(Buffer.byteLength(build(phase)) <= 20480)
  }
})
