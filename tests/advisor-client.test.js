import test from 'node:test'
import assert from 'node:assert/strict'
import { createAdvisorController, registerAdvisorCommand, readAdvisorInput } from '../src/advisor/client.js'

const dict = {
  'advisor.empty': 'Empty',
  'advisor.running': 'Running',
  'advisor.commandDescription': 'Review',
  'advisor.menuLabel': 'Ask the advisor',
  'advisor.result': 'Ready',
  'error.action': 'Failed',
  'error.failed': 'Failed',
}
const t = key => dict[key] ?? key

function harness({ review, input } = {}) {
  const notices = []
  const facade = input ?? { notify: (level, text) => notices.push({ level, text }) }
  const calls = []
  const controller = createAdvisorController({
    t,
    review: review ?? (async request => { calls.push(request); return { ok: true, value: { text: 'Advice', provider: 'p', model: 'm' } } }),
    inputFor: () => facade,
  })
  return { controller, notices, calls, facade }
}

test('readAdvisorInput only claims a leading bare /advisor token', () => {
  assert.deepEqual(readAdvisorInput({ draft: '/advisor review the auth change' }), {
    question: 'review the auth change', originalDraft: '/advisor review the auth change',
  })
  assert.equal(readAdvisorInput({ draft: '  /advisor x' }), null)
  assert.equal(readAdvisorInput({ draft: 'see /advisor x' }), null)
  assert.equal(readAdvisorInput({ draft: '/advisor-old x' }), null)
  assert.equal(readAdvisorInput(null), null)
})

test('/advisor sends just the question and session id, never a client transcript', async () => {
  const { controller, notices, calls } = harness()
  const outcome = await controller.matchEnter(
    { sessionId: 's1' }, '/advisor is this safe?', new AbortController().signal,
  )
  assert.equal(outcome, 'handled')
  await new Promise(resolve => setTimeout(resolve, 0))
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.equal(calls.length, 1)
  assert.equal(calls[0].sessionId, 's1')
  assert.equal(calls[0].question, 'is this safe?')
  assert.deepEqual(Object.keys(calls[0]).sort(), ['question', 'sessionId'])
  assert.ok(notices.some(notice => notice.text.includes('Advice')))
  assert.equal(controller.getSnapshot('s1'), undefined)
})

test('an empty /advisor question notifies without calling the model', async () => {
  const { controller, notices, calls } = harness()
  const outcome = await controller.matchEnter({ sessionId: 's1' }, '/advisor   ', new AbortController().signal)
  assert.equal(outcome, 'handled')
  assert.equal(calls.length, 0)
  assert.ok(notices.some(notice => notice.text === t('advisor.empty')))
})

test('a late advisor result from another session is dropped', async () => {
  let release
  const pending = new Promise(resolve => { release = resolve })
  const noticed = []
  const controller = createAdvisorController({
    t,
    review: () => pending,
    inputFor: id => ({ notify: (level, text) => noticed.push({ id, text }) }),
  })
  await controller.matchEnter({ sessionId: 's1' }, '/advisor Q', new AbortController().signal)
  // Cancel the original run; a result arriving afterwards must not notify.
  controller.cancel('s1')
  release({ ok: true, value: { text: 'Late', provider: 'p', model: 'm' } })
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.equal(noticed.some(n => n.text.includes('Late')), false)
})

test('only a successful unchanged manual question is consumed, leaving later drafts, chips and failed questions intact', async () => {
  for (const change of [{}, { draft: 'New' }, { draftRev: 4 }, { phase: 'sending' }, { occurrences: [{}] }, { attachmentIds: ['img'] }, { failure: true }]) {
    const pending = Promise.withResolvers()
    const state = { phase: 'adjudicating', draft: '/advisor Q', draftRev: 3 }
    const writes = []
    const facade = { state: { getSnapshot: () => state }, setDraft: text => writes.push(text) }
    const { controller } = harness({ review: () => pending.promise, input: facade })
    await controller.matchEnter({ sessionId: 's' }, '/advisor Q', new AbortController().signal)
    Object.assign(state, { phase: 'plain' }, change)
    pending.resolve({ ok: !change.failure, value: { text: 'advice' } })
    await pending.promise
    assert.deepEqual(writes, Object.keys(change).length ? [] : [''])
    assert.equal(controller.getSnapshot('s'), undefined)
  }
})

test('the menu and Enter use one trigger and DSH replaces only the selected span', async () => {
  const registered = []
  const ctx = { inputTriggers: { registerSource: c => { registered.push(c); return () => registered.pop() } } }
  const { controller } = harness()
  const off = registerAdvisorCommand(ctx, controller, t)
  assert.equal(registered.length, 1)
  const source = registered[0]
  const choices = (position, query) => source.candidates({}, { position, query })
  assert.deepEqual(await choices('leading', 'adv'), [{ name: 'advisor', label: 'Ask the advisor', description: 'Review' }])
  assert.deepEqual(await choices('leading', 'other'), [])
  assert.deepEqual(await choices('inline', 'adv'), [])
  assert.deepEqual(source.onPick(), { text: '/advisor ' })
  assert.equal(source.matchEnter, controller.matchEnter)
  off()
  assert.equal(registered.length, 0)
})
