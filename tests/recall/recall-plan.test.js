import test from 'node:test'
import assert from 'node:assert/strict'
import {
  computeRecallPlan,
  extractMessageContentSummary,
  findLatestAgentPreset,
  findLatestModelSelection,
  findLatestRecallTarget,
  findLatestTitleEvent,
  findUserMessageById,
  isRecallableUserMessage,
} from '../../src/recall/recall-plan.js'

function makeLog(specs) {
  return specs.map((spec, seq) => ({
    seq,
    time: 1_700_000_000_000 + seq * 1000,
    ...spec,
  }))
}

function userEvent(id, text, extraContent = [], extra = {}) {
  return {
    type: 'user/message',
    surfaceOp: 'append',
    data: {
      id,
      source: { kind: 'user' },
      content: [
        ...(text === null ? [] : [{ type: 'text', text }]),
        ...extraContent,
      ],
    },
    ...extra,
  }
}

test('first-turn user message selects fresh-blank strategy', () => {
  const events = makeLog([
    { type: 'agent/inbox/spliced', data: { target: 'next-turn', inserted: [] } },
    { type: 'turn/start', data: { turn: 1 } },
    { type: 'step/start', data: { turn: 1, step: 1 } },
    userEvent('m1', 'Hello world'),
    { type: 'assistant/message', data: { turn: 1, step: 1, message: { content: [{ type: 'text', text: 'Hi!' }] } } },
    { type: 'step/end', data: { turn: 1, step: 1 } },
    { type: 'turn/end', data: { turn: 1, reason: { kind: 'stop' } } },
  ])

  const plan = computeRecallPlan(events, 3)
  assert.equal(plan.ok, true)
  assert.equal(plan.strategy, 'fresh-blank')
  assert.equal(plan.boundarySeq, null)
  assert.equal(plan.text, 'Hello world')
  assert.equal(plan.attachmentCount, 0)
  assert.equal(plan.hadToolCalls, false)
  assert.equal(plan.hadAssistantOutput, true)
  assert.equal(plan.removedMessageCount, 1)
})

test('second-turn user message forks after turn 1 end and safe metadata while skipping inbox splices', () => {
  const events = makeLog([
    { type: 'turn/start', data: { turn: 1 } },
    { type: 'step/start', data: { turn: 1, step: 1 } },
    userEvent('m1', 'First prompt'),
    { type: 'assistant/message', data: { turn: 1, step: 1 } },
    { type: 'step/end', data: { turn: 1, step: 1 } },
    { type: 'turn/end', data: { turn: 1, reason: { kind: 'stop' } } },
    { type: 'session/title', data: { title: 'My task', source: { kind: 'fallback' } } },
    { type: 'model/selection', data: { provider: 'deepseek', model: 'deepseek-chat' } },
    { type: 'agent/inbox/spliced', data: { target: 'next-turn', inserted: [{ id: 'm2' }] } },
    { type: 'turn/start', data: { turn: 2 } },
    { type: 'step/start', data: { turn: 2, step: 1 } },
    userEvent('m2', 'Second prompt', [{ type: 'image', attachment: { id: 'img-1' } }]),
    { type: 'tool/call', data: { callId: 'c1', name: 'edit' } },
    { type: 'tool/result', data: { callId: 'c1' } },
    { type: 'assistant/message', data: { turn: 2, step: 1 } },
    { type: 'step/end', data: { turn: 2, step: 1 } },
    { type: 'turn/end', data: { turn: 2, reason: { kind: 'stop' } } },
    { type: 'turn/start', data: { turn: 3 } },
    { type: 'step/start', data: { turn: 3, step: 1 } },
    userEvent('m3', 'Third prompt'),
  ])

  const plan = computeRecallPlan(events, 11)
  assert.equal(plan.ok, true)
  assert.equal(plan.strategy, 'fork')
  assert.equal(plan.boundarySeq, 7) // includes session/title (6) and model/selection (7), stops before inbox splice (8)
  assert.equal(plan.text, 'Second prompt')
  assert.equal(plan.attachmentCount, 1)
  assert.equal(plan.hadToolCalls, true)
  assert.equal(plan.removedMessageCount, 2) // m2 + m3
})

test('admitted steering message in step >= 2 cuts at previous step/end', () => {
  const events = makeLog([
    { type: 'turn/start', data: { turn: 1 } },
    { type: 'step/start', data: { turn: 1, step: 1 } },
    userEvent('m1', 'Run tests'),
    { type: 'assistant/message', data: { turn: 1, step: 1 } },
    { type: 'tool/call', data: { callId: 'c1' } },
    { type: 'tool/result', data: { callId: 'c1' } },
    { type: 'step/end', data: { turn: 1, step: 1 } },
    { type: 'agent/inbox/spliced', data: { target: 'next-step', inserted: [] } },
    { type: 'step/start', data: { turn: 1, step: 2 } },
    userEvent('s1', 'Wait, skip slow tests'),
    { type: 'assistant/message', data: { turn: 1, step: 2 } },
  ])

  const plan = computeRecallPlan(events, 9)
  assert.equal(plan.ok, true)
  assert.equal(plan.strategy, 'fork')
  assert.equal(plan.boundarySeq, 6) // step/end of step 1
  assert.equal(plan.text, 'Wait, skip slow tests')
  assert.equal(plan.hadToolCalls, false)
  assert.equal(plan.removedMessageCount, 1)
})

test('second steering message in the same step cuts after the first steering message', () => {
  const events = makeLog([
    { type: 'turn/start', data: { turn: 1 } },
    { type: 'step/start', data: { turn: 1, step: 1 } },
    userEvent('m1', 'Start'),
    { type: 'step/end', data: { turn: 1, step: 1 } },
    { type: 'step/start', data: { turn: 1, step: 2 } },
    userEvent('s1', 'First steering'),
    userEvent('s2', 'Second steering'),
    { type: 'assistant/message', data: { turn: 1, step: 2 } },
  ])

  const plan = computeRecallPlan(events, 6)
  assert.equal(plan.ok, true)
  assert.equal(plan.strategy, 'fork')
  assert.equal(plan.boundarySeq, 5) // preserves s1 (seq 5), drops s2 (seq 6)
  assert.equal(plan.text, 'Second steering')
})

test('rejects non-user messages, compaction checkpoints, assistant messages, and invalid seqs', () => {
  const events = makeLog([
    { type: 'turn/start', data: { turn: 1 } },
    { type: 'user/message', surfaceOp: 'replace', data: { id: 'cp1', source: { kind: 'compact-checkpoint' }, content: [{ type: 'text', text: 'summary' }] } },
    { type: 'user/message', surfaceOp: 'append', data: { id: 'retry1', source: { kind: 'retry' }, content: [] } },
    { type: 'assistant/message', data: { turn: 1, step: 1 } },
  ])

  assert.equal(isRecallableUserMessage(events[1]), false)
  assert.equal(isRecallableUserMessage(events[2]), false)
  assert.equal(computeRecallPlan(events, 1).ok, false)
  assert.equal(computeRecallPlan(events, 2).ok, false)
  assert.equal(computeRecallPlan(events, 3).ok, false)
  assert.equal(computeRecallPlan(events, -1).ok, false)
  assert.equal(computeRecallPlan(events, 99).ok, false)
  assert.equal(computeRecallPlan([], 0).ok, false)
})

test('preserves standalone compaction checkpoint between completed turn and recalled turn', () => {
  const events = makeLog([
    { type: 'turn/start', data: { turn: 1 } },
    { type: 'step/start', data: { turn: 1, step: 1 } },
    userEvent('m1', 'Earlier'),
    { type: 'step/end', data: { turn: 1, step: 1 } },
    { type: 'turn/end', data: { turn: 1, reason: { kind: 'stop' } } },
    { type: 'user/message', surfaceOp: 'replace', data: { id: 'cp1', source: { kind: 'compact-checkpoint' }, content: [{ type: 'text', text: 'summary' }] } },
    { type: 'turn/start', data: { turn: 2 } },
    { type: 'step/start', data: { turn: 2, step: 1 } },
    userEvent('m2', 'After compaction'),
  ])

  const plan = computeRecallPlan(events, 8)
  assert.equal(plan.ok, true)
  assert.equal(plan.strategy, 'fork')
  assert.equal(plan.boundarySeq, 5) // keeps the replace-surface compaction checkpoint
})

test('suffix counts survive repeated targets and refresh after the log grows', () => {
  const events = makeLog([
    { type: 'turn/start', data: { turn: 1 } },
    userEvent('m1', 'one'),
    { type: 'turn/end', data: { turn: 1 } },
    { type: 'turn/start', data: { turn: 2 } },
    userEvent('m2', 'two'),
    { type: 'turn/end', data: { turn: 2 } },
    { type: 'turn/start', data: { turn: 3 } },
    userEvent('m3', 'three'),
    { type: 'turn/end', data: { turn: 3 } },
    { type: 'turn/start', data: { turn: 4 } },
    userEvent('m4', 'four'),
    { type: 'turn/end', data: { turn: 4 } },
  ])
  const middle = computeRecallPlan(events, 7)
  const early = computeRecallPlan(events, 1)
  const latest = computeRecallPlan(events, 10)
  assert.deepEqual(computeRecallPlan(events, 7), middle)
  assert.equal(middle.removedMessageCount, 2)
  assert.equal(early.removedMessageCount, 4)
  assert.equal(latest.removedMessageCount, 1)

  const appended = userEvent('late', 'late')
  appended.seq = events.length
  events.push(appended)
  const grown = computeRecallPlan(events, 1)
  assert.equal(grown.removedMessageCount, early.removedMessageCount + 1)
  assert.equal(grown.text, 'one')
})

test('a recent recall never replays events before the last closed turn', () => {
  const events = makeLog([userEvent('old', 'old'), { type: 'turn/end' }, { type: 'session/title' },
    { type: 'turn/start' }, { type: 'step/start' }, userEvent('new', 'new')])
  Object.defineProperty(events, 0, { get() { return assert.fail('old turn read') } })
  assert.equal(computeRecallPlan(events, 5).boundarySeq, 2)
})

function replaceWithGetter(events, index, getter) {
  Object.defineProperty(events, index, { configurable: true, get: getter, set: () => {} })
}
function suffixLog(tail = []) {
  return makeLog([{ type: 'turn/start', data: { turn: 1 } }, userEvent('t', 'target'), ...tail])
}
function appendTo(events, event) {
  event.seq = events.length
  events.push(event)
  return event
}

test('appended tool/assistant events refresh flags; earlier tail is not rescanned', () => {
  const events = suffixLog([
    { type: 'tool/call', data: {} },
    { type: 'assistant/message', data: {} },
  ])
  let reads = 0
  const tool = events[2], assistant = events[3]
  replaceWithGetter(events, 2, () => { reads += 1; return tool })
  replaceWithGetter(events, 3, () => { reads += 1; return assistant })
  let plan = computeRecallPlan(events, 1)
  assert.equal(plan.hadToolCalls, true)
  assert.equal(plan.hadAssistantOutput, true)
  assert.equal(reads, 2)
  appendTo(events, { type: 'tool/result', data: {} })
  plan = computeRecallPlan(events, 1)
  assert.equal(plan.hadToolCalls, true)
  assert.equal(reads, 2) // append rescans only the new tail
  appendTo(events, userEvent('late', 'late'))
  plan = computeRecallPlan(events, 1)
  assert.equal(plan.removedMessageCount, 2)
  assert.equal(reads, 2) // unchanged request returns the cached object
})

test('truncating the log rebuilds suffix counts', () => {
  const events = suffixLog([userEvent('u2', 'two'), userEvent('u3', 'three'), userEvent('u4', 'four')])
  assert.equal(computeRecallPlan(events, 1).removedMessageCount, 4)
  events.length = 3
  const plan = computeRecallPlan(events, 1)
  assert.equal(plan.removedMessageCount, 2)
  assert.equal(plan.text, 'target')
})

test('a throwing suffix getter never pollutes the cache', () => {
  for (const prime of [false, true]) {
    const events = suffixLog([{ type: 'tool/call', data: {} }])
    if (prime) computeRecallPlan(events, 1) // cache exists before the append throws
    const late = appendTo(events, userEvent('late', 'late'))
    replaceWithGetter(events, 3, () => { throw new Error('boom') })
    assert.throws(() => computeRecallPlan(events, 1), /boom/)
    replaceWithGetter(events, 3, () => late)
    const plan = computeRecallPlan(events, 1)
    assert.equal(plan.hadToolCalls, true)
    assert.equal(plan.removedMessageCount, 2)
  }
})

test('helper extractors locate latest recall target, message by id, title, model, preset, and attachments', () => {
  const events = makeLog([
    { type: 'agent-preset/selected', data: { agentPreset: 'cordis' } },
    { type: 'model/selection', data: { provider: 'p1', model: 'm-fast', reasoningEffort: 'low' } },
    userEvent('u1', 'First', [{ type: 'file', attachment: { name: 'a.txt' } }]),
    { type: 'session/title', data: { title: 'Custom title', source: { kind: 'user' } } },
    userEvent('u2', 'Second', [{ type: 'image', attachment: { id: 'i1' } }, { type: 'file', attachment: { name: 'b.pdf' } }]),
    { type: 'assistant/message', data: {} },
  ])

  assert.deepEqual(findLatestRecallTarget(events), { seq: 4, messageId: 'u2' })
  assert.equal(findUserMessageById(events, 'u1')?.seq, 2)
  assert.equal(findUserMessageById(events, 'missing'), null)
  assert.deepEqual(findLatestTitleEvent(events), { seq: 3, title: 'Custom title', source: { kind: 'user' } })
  assert.deepEqual(findLatestModelSelection(events), { provider: 'p1', model: 'm-fast', reasoningEffort: 'low' })
  assert.equal(findLatestAgentPreset(events), 'cordis')
  assert.deepEqual(extractMessageContentSummary(events[4].data.content), { text: 'Second', attachmentCount: 2 })
})
