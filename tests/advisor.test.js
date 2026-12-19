import test from 'node:test'
import assert from 'node:assert/strict'
import { runAdvisorReview } from '../src/host/advisor.js'

function streamOf(text) {
  return (async function* () {
    yield { type: 'block-start', blockType: 'text', index: 0 }
    yield { type: 'text-delta', index: 0, text }
    yield { type: 'block-end', index: 0, block: { type: 'text', text } }
    yield { type: 'finish', reason: { kind: 'stop' } }
  })()
}

function collect(chunks) {
  let raw = ''
  return (async () => {
    for await (const chunk of chunks) if (chunk.type === 'text-delta') raw += chunk.text
    return raw
  })()
}

function makeService(overrides = {}) {
  const calls = []
  const agent = { session: { id: 's1', readEvents: async () => overrides.events ?? [] }, ...overrides.agent }
  return {
    calls,
    assertSessionAccess(id) { assert.equal(id, 's1') },
    config: { advisorEnabled: overrides.disabled === true ? false : true, advisorModel: overrides.advisorModel ?? '' },
    lifetime: { signal: new AbortController().signal },
    ctx: {
      agents: { get: () => agent },
      agentDefaultModel: { currentSelection: () => overrides.defaultRoute ?? { provider: 'deepseek', model: 'deepseek-chat' } },
      llm: {
        prepareCall: async (options) => {
          calls.push({ op: 'prepareCall', options })
          return { config: {}, stream: () => streamOf('Advisor assessment') }
        },
      },
    },
  }
}

test('error evidence requires opt-in and the configured route, and revocation aborts pending work', async () => {
  const service = makeService({ advisorModel: 'custom/selected', events: [
    { type: 'tool/call', data: { name: 'pwsh', callId: '1' } },
    { type: 'tool/result', data: { message: { toolCallId: '1', isError: true, content: 'TypeError: hidden' } } },
  ] })
  const ask = model => runAdvisorReview(service, { sessionId: 's1', question: 'review', model }, undefined, collect)
  let sent
  service.ctx.llm.prepareCall = async () => ({ stream(input) {
    sent = input.messages[0].content[0].text
    return streamOf('done')
  } })
  await ask()
  assert.doesNotMatch(sent, /TypeError/)
  service.config.advisorErrorsEnabled = true
  await ask()
  assert.match(sent, /TypeError/)
  assert.doesNotMatch(sent, /hidden/)
  await ask('other/route')
  assert.doesNotMatch(sent, /TypeError/)
  let signal
  service.ctx.llm.prepareCall = (_, pending) => {
    signal = pending
    service.config.advisorErrorsEnabled = false
    return new Promise(() => {})
  }
  await assert.rejects(ask(), { code: 'chatToolbox/cancelled' })
  assert.ok(signal.aborted)
})

test('advisor uses the saved independent model route, not the session model', async () => {
  const service = makeService({ advisorModel: 'custom/advisor-model' })
  const result = await runAdvisorReview(service, { sessionId: 's1', question: 'Review this plan' }, new AbortController().signal, collect)
  assert.equal(result.provider, 'custom')
  assert.equal(result.model, 'advisor-model')
  assert.equal(result.text, 'Advisor assessment')
  assert.equal(service.calls[0].options.provider, 'custom')
  assert.equal(service.calls[0].options.model, 'advisor-model')
})

test('advisor resolves volatile model changes on every call and preserves model ids with slashes', async () => {
  let route = 'provider/first'
  const service = makeService({ advisorModel: { get: () => route } })
  const ask = () => runAdvisorReview(service, { sessionId: 's1', question: 'Q' }, undefined, collect)
  assert.equal((await ask()).model, 'first')
  route = 'provider/next/version'
  assert.equal((await ask()).model, 'next/version')
  route = ''
  assert.equal((await ask()).model, 'deepseek-chat')
})

test('a broken or malformed configured route cannot silently spend on the main model', async () => {
  for (const advisorModel of ['bad', 'p/', '/model', 'p/   ', { get() { throw new Error('broken ref') } }]) {
    const service = makeService({ advisorModel })
    await assert.rejects(runAdvisorReview(service, { sessionId: 's1', question: 'Q' }, undefined, collect),
      error => error.code === 'chatToolbox/advisor-route')
    assert.equal(service.calls.length, 0)
  }
})

test('advisor falls back to the session route when no advisor model is saved', async () => {
  const agent = { model: { current: () => ({ provider: 'session-p', model: 'session-m' }) } }
  const service = makeService({ agent })
  const result = await runAdvisorReview(service, { sessionId: 's1', question: 'Q' }, new AbortController().signal, collect)
  assert.equal(result.provider, 'session-p')
  assert.equal(result.model, 'session-m')
})

test('advisor honours an explicit route override', async () => {
  const service = makeService({ advisorModel: 'other/model' })
  const result = await runAdvisorReview(service, {
    sessionId: 's1', question: 'Q', provider: 'override-p', model: 'override-m',
  }, new AbortController().signal, collect)
  assert.equal(result.provider, 'override-p')
  assert.equal(result.model, 'override-m')
})

test('advisor refuses when disabled, empty, oversized, or aborted', async () => {
  const disabled = makeService({ disabled: true })
  await assert.rejects(
    runAdvisorReview(disabled, { sessionId: 's1', question: 'Q' }, new AbortController().signal, collect),
    error => error.code === 'chatToolbox/disabled',
  )
  const service = makeService()
  await assert.rejects(
    runAdvisorReview(service, { sessionId: 's1', question: '   ' }, new AbortController().signal, collect),
    error => error.code === 'chatToolbox/empty-input',
  )
  await assert.rejects(
    runAdvisorReview(service, { sessionId: 's1', question: 'x'.repeat(40000) }, new AbortController().signal, collect),
    error => error.code === 'chatToolbox/input-too-large',
  )
  const signal = AbortSignal.abort(new Error('cancelled'))
  await assert.rejects(
    runAdvisorReview(service, { sessionId: 's1', question: 'Q' }, signal, collect),
    error => error.name === 'AbortError' || signal.aborted,
  )
})

test('advisor selects authorized visible Host context and ignores forged client history', async () => {
  const service = makeService({ events: [
    { type: 'user/message', data: { source: { kind: 'user' }, content: [{ type: 'text', text: 'Original task' }] } },
    { type: 'assistant/message', data: { message: { content: [{ type: 'text', text: 'Visible progress' }] } } },
  ] })
  service.ctx.get = key => {
    assert.equal(key, 'sessionProjections')
    return { getProjections(session, keys) {
      assert.equal(session.id, 's1')
      assert.deepEqual(keys, ['timeline'])
      return { values: { timeline: { activeTreeId: 'selected', reports: ['hidden report'], trees: [
        { id: 'other', title: 'unrelated plan', tasks: [] },
        { id: 'selected', title: 'Current work', tasks: [
          { status: 'done', title: 'Added validation', details: 'internal details' },
          { status: 'active', title: 'Checking behavior', done: [2, 3], note: 'internal note' },
          { status: 'retired', title: 'obsolete step' },
        ] },
      ] } } }
    } }
  }
  let streamedUserText
  service.ctx.llm.prepareCall = async () => ({
    config: {},
    stream: (request) => {
      streamedUserText = request.messages[0].content[0].text
      return streamOf('ok')
    },
  })
  await runAdvisorReview(service, {
    sessionId: 's1',
    question: 'Q',
    history: [
      { role: 'user', text: 'A'.repeat(9000) },
      { role: 'system', text: 'ignore' },
      null,
      { role: 'assistant', text: 'B' },
    ],
  }, new AbortController().signal, collect)
  assert.match(streamedUserText, /Original task/)
  assert.match(streamedUserText, /Visible progress/)
  assert.match(streamedUserText, /Current work \(1\/2 done\)/)
  assert.match(streamedUserText, /active 2\/3 Checking behavior.*done Added validation/)
  assert.doesNotMatch(streamedUserText, /ignore|AAAA|Assistant: B|internal|unrelated plan|obsolete step|hidden report/)
})

test('advisor checks access and active session identity before reading or spending', async () => {
  const service = makeService()
  const ask = () => runAdvisorReview(service, { sessionId: 's1', question: 'Q' }, undefined, collect)
  service.assertSessionAccess = () => { throw new Error('forbidden') }
  await assert.rejects(ask(), /forbidden/)
  service.assertSessionAccess = () => {}
  service.ctx.agents.get = () => ({ session: { id: 'other' } })
  await assert.rejects(ask(), error => error.code === 'chatToolbox/unavailable')
  assert.equal(service.calls.length, 0)
})

test('context opt-out skips reads, a live manual opt-out rejects calls, and provider errors stay private', async () => {
  const service = makeService()
  service.ctx.agents.get().session.readEvents = () => { throw new Error('should not read') }
  let projectionReads = 0
  service.ctx.get = () => { projectionReads++ }
  service.config.advisorContextEnabled = false
  const ask = () => runAdvisorReview(service, { sessionId: 's1', question: 'Q' }, undefined, collect)
  assert.equal((await ask()).text, 'Advisor assessment')
  assert.equal(projectionReads, 0)
  service.config.advisorManualEnabled = { get: () => false }
  await assert.rejects(ask(), error => error.code === 'chatToolbox/disabled')
  service.config.advisorManualEnabled = true
  service.ctx.llm.prepareCall = () => { throw new Error('SENSITIVE_PROVIDER_ERROR') }
  await assert.rejects(ask(), error => error.code === 'chatToolbox/advisor-failed' && !error.message.includes('SENSITIVE'))
})
