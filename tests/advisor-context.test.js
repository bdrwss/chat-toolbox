import assert from 'node:assert/strict'
import test from 'node:test'
import { advisorContext, advisorText, currentPlan } from '../src/host/advisor-context.js'

const user = (text, kind = 'user') => ({ source: { kind }, content: [{ type: 'text', text }] })
const human = text => ({ type: 'user/message', data: user(text) })
const reply = text => ({ type: 'assistant/message', data: { message: { content: [
  { type: 'reasoning', text: 'hidden chain' }, { type: 'text', text }, { type: 'image', url: 'image URL' },
] } } })

test('review material keeps task, steering, current progress and tool success without sensitive payloads', () => {
  const text = advisorContext([
    human('original objective'), { type: 'user/message', data: user('internal instructions', 'runtime-context') },
    { ...human('compaction'), surfaceOp: 'replace' }, reply('visible progress'),
    { type: 'goal/change', data: { goal: { phase: 'active', objective: 'current objective' } } },
    { type: 'todo/write', data: { todos: [{ status: 'in_progress', content: 'verify changes' }] } },
    { type: 'tool/call', data: { name: 'edit', callId: '1', arguments: 'raw arguments' } },
    { type: 'tool/result', data: { message: { toolCallId: '1', isError: true, content: 'raw result' } } },
    { type: 'tool/call', data: { name: 'consult_advisor', callId: '2' } },
    { type: 'tool/result', data: { message: { toolCallId: '2' } } },
  ], [user('user steering'), user('injected context', 'other')])
  for (const term of ['original objective', 'current objective', 'verify changes', 'edit failed', 'user steering', 'visible progress']) {
    assert.ok(text.includes(term), term)
  }
  assert.doesNotMatch(text, /hidden|internal|image URL|raw|compaction|consult_advisor|injected/)
})

test('long contexts retain the original task and latest request and progress within a UTF-8 bound', () => {
  const text = advisorContext([human('first task'), ...Array.from({ length: 100 }, () => reply('💡'.repeat(5000))),
    human('latest request'), reply('final draft')])
  assert.match(text, /first task/)
  assert.match(text, /latest request/)
  assert.match(text, /final draft/)
  assert.match(text, /omitted/)
  assert.doesNotMatch(text, /�/u)
  assert.ok(Buffer.byteLength(text) <= 48 * 1024)
})

test('an unavailable or invalid Timeline projection is omitted without falling back to a different tree', () => {
  const trees = [{ id: 'a', title: 'Other tree', tasks: [{ title: 'Other work', status: 'pending' }] }]
  const values = { timeline: { trees, activeTreeId: 'a' } }
  for (const snapshot of [undefined, {}, { values: {} }, { values, meta: { timeline: { error: 'unavailable' } } },
    { values: { timeline: { trees, activeTreeId: 'b' } } }, { values: { timeline: { activeTreeId: 'a' } } }]) {
    assert.equal(currentPlan({ get: () => ({ getProjections: () => snapshot }) }, {}), undefined)
  }
  assert.equal(currentPlan({ get: () => { throw new Error('unavailable') } }, {}), undefined)
})

test('common credential formats are filtered in both directions', () => {
  const example = ['Authorization: Bearer PRIVATE', 'api_key="PRIVATE"', 'token=PRIVATE', 'password: PRIVATE',
    'https://name:PRIVATE@host/', 'sk-PRIVATE12345', '-----BEGIN RSA PRIVATE KEY-----\nPRIVATE\n-----END RSA PRIVATE KEY-----',
    'Cookie: session=PRIVATE; second=PRIVATE', 'clientSecret=PRIVATE', 'x-api-key: PRIVATE', 'access_token=PRIVATE']
  for (const text of example) assert.doesNotMatch(advisorText(text), /PRIVATE/)
})
