import assert from 'node:assert/strict'
import test from 'node:test'
import { advisorEvents, manualAnchor, mountPrivateEvents } from '../src/advisor/flow.js'
import { createAdvisorJournal } from '../src/advisor/client.js'

const location = { kind: 'step', turn: { turn: 2 }, step: { step: 3 } }
function replay(events) {
  const contexts = new Map()
  for (const event of events) {
    const route = advisorEvents.match(event)
    if (!route) continue
    const match = { event, location }
    const context = contexts.get(route.id) ?? { id: route.id, key: route.id, matches: [] }
    if (route.role === 'start') context.start = match
    context.matches.push(match)
    context.state = advisorEvents[route.role](context, match)
    contexts.set(route.id, context)
  }
  return [...contexts.values()].map(context => advisorEvents.buildViewNode(context)).filter(Boolean)
    .sort((a, b) => a.anchorSeq - b.anchorSeq)
}

test('calls keep their own position when results arrive in reverse order or history is replayed', () => {
  const call = (seq, callId) => ({ seq, type: 'tool/call', data: { name: 'consult_advisor', callId } })
  const result = (seq, callId) => ({ seq, type: 'tool/result', data: {
    message: { source: { callId } }, meta: { advisor: { id: `answer-${callId}` } },
  } })
  const events = [call(10, 'a'), call(15, 'b'), result(18, 'b'), result(21, 'a')]
  const nodes = replay(events)
  assert.ok(nodes.every(node => node.groupTree === 'process' && node.location === location))
  assert.deepEqual(nodes.map(node => node.data.id), ['answer-a', 'answer-b'])
  assert.deepEqual(nodes.map(node => Math.floor(node.anchorSeq)), [10, 15])
  assert.deepEqual(replay([...events, { type: 'turn/end', seq: 30, data: {} }]), nodes)
  assert.deepEqual(replay(events.map(event => ({ ...event, surfaceOp: 'replace' }))), [])
})

test('shared reviews use the original cursor and older messages fall back to their own event', () => {
  const message = (seq, askedAt) => ({ seq, type: 'user/message', data: { id: String(seq), source: {
    kind: 'chat-toolbox/advisor', askedAt, advisor: { id: `review-${seq}` },
  } } })
  const nodes = replay([message(20), message(28, 14), message(30, 100)])
  assert.ok(nodes.every(node => node.groupTree === 'process' && node.location === location))
  assert.deepEqual(nodes.map(node => node.data.id), ['review-28', 'review-20', 'review-30'])
  assert.deepEqual(nodes.map(node => Math.floor(node.anchorSeq)), [13, 20, 30])
})

test('private questions share a durable cursor in submission order without retaining live chunks', () => {
  const event = { type: 'assistant/message', seq: 9, time: 123, data: {} }
  const anchor = manualAnchor({ getSnapshot: () => ({ entries: [{ type: 'event', event }, { type: 'transient' }] }) })
  const journal = createAdvisorJournal()
  let definition, registrations = 0
  const dispose = mountPrivateEvents({ register(value) {
    registrations++
    definition = value
    return () => { definition = undefined }
  } }, journal)
  journal.add('s', { id: 'first', anchor })
  journal.add('s', { id: 'second', anchor })
  journal.replace('s', 'first', { id: 'done' })
  assert.equal(registrations, 1)
  assert.equal(definition.match(event).id, anchor)
  assert.equal(definition.match({ ...event, seq: 10 }), null)
  assert.deepEqual(journal.read('s').map(row => row.id), ['done', 'second'])
  dispose()
  assert.equal(definition, undefined)
})
