import test from 'node:test'
import assert from 'node:assert/strict'
import { advisorEvidence } from '../src/host/advisor-evidence.js'
import { advisorContext } from '../src/host/advisor-context.js'

const user = text => ({ source: { kind: 'user' }, content: [{ type: 'text', text }] })
const events = [{ type: 'user/message', data: user('first') },
  { type: 'tool/call', data: { name: 'pwsh', callId: 'a' } },
  { type: 'tool/result', data: { message: { toolCallId: 'a', isError: true, content: 'TypeError' } } }]

test('trigger selection, incoming steering, permission errors and unavailable workspaces', async t => {
  let calls = 0
  const workspace = () => { calls++; throw new Error('private') }
  const read = (trigger, flags, incoming = []) => advisorEvidence(events, incoming, trigger, flags, workspace, t.signal)
  assert.deepEqual(await read('manual', {}), [])
  assert.deepEqual(await read('plan', { diff: true, errors: true }), [])
  assert.deepEqual(await read('changes', { source: true, errors: true }), [])
  assert.deepEqual(await read('delivery', { diff: true }, [user('new')]), [])
  assert.equal(calls, 0)
  const sections = await read('failures', { errors: true, source: true })
  assert.match(sections[0], /TypeError/)
  assert.equal(sections[1], '[Workspace evidence unavailable]')
  assert.equal(calls, 1)
  const denied = () => { throw Object.assign(new Error(), { code: 'chatToolbox/forbidden' }) }
  await assert.rejects(advisorEvidence(events, [], 'manual', { diff: true }, denied, t.signal), { code: 'chatToolbox/forbidden' })
})

test('evidence competes with history in the same 48 KiB without dropping requirements', () => {
  const context = advisorContext([...events, { type: 'assistant/message', data: { message: user('history') } }],
    [user('latest')], undefined, ['TypeError', '改'.repeat(25000), 'extra'])
  assert.ok(Buffer.byteLength(context) <= 49152)
  assert.match(context, /first[\s\S]+latest[\s\S]+TypeError/)
  assert.doesNotMatch(context, /�|history|extra/)
  assert.match(context, /omitted/)
})
