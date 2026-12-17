import test from 'node:test'
import assert from 'node:assert/strict'
import { createReviewController, registerReviewCommand, readReviewInput } from '../src/review/client.js'

const dict = {
  'review.commandDescription': 'Review',
  'review.running': 'Running',
  'review.noChanges': 'No changes',
  'review.result': 'Ready',
  'error.action': 'Failed',
  'error.failed': 'Failed',
}
const t = key => dict[key] ?? key

test('readReviewInput only claims a leading bare /review token', () => {
  assert.deepEqual(readReviewInput({ draft: '/review focus on auth' }), {
    question: 'focus on auth', originalDraft: '/review focus on auth',
  })
  assert.equal(readReviewInput({ draft: '  /review x' }), null)
  assert.equal(readReviewInput({ draft: 'see /review x' }), null)
  assert.equal(readReviewInput(null), null)
})

test('/review calls the review RPC and never edits the draft', async () => {
  const notices = []
  const calls = []
  const controller = createReviewController({
    t,
    review: async request => { calls.push(request); return { ok: true, value: { text: 'Review body', changed: true } } },
    inputFor: () => ({ notify: (level, text) => notices.push({ level, text }) }),
  })
  const outcome = await controller.matchEnter({ sessionId: 's1' }, '/review focus', new AbortController().signal)
  assert.equal(outcome, 'handled')
  await new Promise(r => setTimeout(r, 0))
  await new Promise(r => setTimeout(r, 0))
  assert.equal(calls.length, 1)
  assert.equal(calls[0].sessionId, 's1')
  assert.equal(calls[0].question, 'focus')
  assert.ok(notices.some(n => n.text.includes('Review body')))
  assert.equal(controller.getSnapshot('s1'), undefined)
})

test('/review no-changes and late results are handled without writing', async () => {
  const notices = []
  let release
  const pending = new Promise(r => { release = r })
  const controller = createReviewController({
    t,
    review: () => pending,
    inputFor: id => ({ notify: (level, text) => notices.push({ id, text }) }),
  })
  await controller.matchEnter({ sessionId: 's1' }, '/review', new AbortController().signal)
  controller.cancel('s1')
  release({ ok: true, value: { text: 'Late', changed: true } })
  await new Promise(r => setTimeout(r, 0))
  assert.equal(notices.some(n => n.text.includes('Late')), false)

  const noChangeNotices = []
  const plain = createReviewController({
    t,
    review: async () => ({ ok: true, value: { text: '', changed: false } }),
    inputFor: () => ({ notify: (level, text) => noChangeNotices.push(text) }),
  })
  await plain.matchEnter({ sessionId: 's2' }, '/review', new AbortController().signal)
  await new Promise(r => setTimeout(r, 0))
  assert.ok(noChangeNotices.includes(t('review.noChanges')))
})

test('the /review command registers through commandUi and is gated', () => {
  let on = true
  const registered = []
  const ctx = { get: name => name === 'commandUi' ? { register: c => { registered.push(c); return () => {} } } : undefined }
  const t2 = key => ({ 'review.menuLabel': 'Review changes', 'review.commandDescription': 'Review diff' })[key] ?? key
  registerReviewCommand(ctx, { t: t2, enabled: () => on })
  assert.equal(registered.length, 1)
  assert.equal(registered[0].name, 'review')
  assert.equal(registered[0].ui.kind, 'action')
  assert.equal(registered[0].available(), true)
  on = false
  assert.equal(registered[0].available(), false)
})
