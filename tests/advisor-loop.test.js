import assert from 'node:assert/strict'
import test from 'node:test'
import { createAdvisorRuntime } from '../src/host/advisor-loop.js'
import { advisorProjection, ADVISOR_SOURCE, pendingAdvice } from '../src/host/advisor-state.js'
import { advisorMaxCalls, enabled, liveConfig } from '../src/config/domains.js'
import { runAdvisorReview } from '../src/host/advisor.js'

const user = text => ({ source: { kind: 'user' }, content: [{ type: 'text', text }] })
const request = { sessionId: 's', question: 'Is this safe?' }
const signal = () => new AbortController().signal
const quiet = { kind: 'enter', messages: [] }

async function setup(t, config = {}, origin) {
  const events = [], effects = [], calls = [], hooks = {}, steered = []
  const session = { id: 's', header: { origin }, async readEvents() { return events } }
  const agent = { session, inbox: { nextStep: [], nextTurn: [] }, steer(message) { steered.push(message) },
    model: { current: () => ({ provider: 'main', model: 'writer' }) } }
  let state = advisorProjection.init(session.header)
  const emit = (type, data = {}, surfaceOp) => {
    const event = { type, data, surfaceOp }
    state = advisorProjection.apply(state, event)
    events.push(event)
  }
  let callIndex = 0
  const result = (name, { error = false, meta, id = String(++callIndex) } = {}) => {
    emit('tool/call', { callId: id, name })
    emit('tool/result', { message: { toolCallId: id, isError: error }, meta })
  }
  const ctx = {
    llm: { async prepareCall(route) { calls.push(route); return { config: {}, stream: () => 'Useful advice' } } },
    agents: { get: id => id === 's' ? agent : undefined },
    tools: { include(provider) { hooks.provider = provider } },
    systemPrompt: { section(section) { hooks.section = section } },
    on(event, listener) { hooks[event] = listener },
    effect(run) { effects.push(run()) },
    sessionProjections: { register: async definition => {
      assert.equal(definition, advisorProjection)
      return { stateOf: target => target === session ? state : undefined }
    } },
    fiber: { assertActive() {} },
  }
  const service = { ctx, config: { advisorModel: 'second/reader', ...config }, assertSessionAccess(id) { assert.equal(id, 's') } }
  const runtime = createAdvisorRuntime(service, async value => value)
  await runtime.mount(ctx)
  const dispose = () => { for (const off of effects.splice(0)) off(); runtime.dispose() }
  t.after(dispose)
  let turn = 0
  const begin = (human = true) => {
    emit('turn/start', { turn: ++turn })
    emit('step/start', { step: 1 })
    if (human) emit('user/message', user('Test the changes.'))
  }
  const preStep = (step = 2, decision = quiet, messages = [], parent = signal()) =>
    hooks['agent/pre-step']({ agent, turn, step, signal: parent, messages }, async () => decision)
  const stop = (parent = signal()) => hooks['agent/turn-stopping']({ agent, turn, signal: parent })
  const tools = () => hooks.provider.getAll(agent)
  const execute = (name, args, override) => hooks.provider.get(name, agent).execute(args, { agent, signal: signal(), ...override })
  const prompt = () => hooks.section.text({ agent, toolStep: { declarations: tools() } })
  const read = () => advisorProjection.wire.view(state)
  return { agent, service, runtime, ctx, emit, result, state: () => state, calls, hooks, steered,
    begin, preStep, stop, tools, execute, read, prompt, dispose }
}

test('the opt-in gates fail closed for missing or damaged volatile settings and validate the cap', async t => {
  const bad = { get() { throw new Error('unreadable') } }
  const config = liveConfig({ advisorSmartEnabled: true, advisorModel: 'legacy/model', tools: {
    advisorSmartEnabled: bad, advisorModel: bad, advisorContextEnabled: bad,
  } })
  assert.equal(enabled(config, 'advisorSmartEnabled'), false)
  assert.equal(enabled(config, 'advisorContextEnabled'), false)
  assert.equal(config.advisorModel, bad)
  for (const value of [0, 6, 2.5, '1', null, undefined]) assert.equal(advisorMaxCalls({ advisorMaxCalls: value }), 2)
  assert.equal(advisorMaxCalls({ advisorMaxCalls: { get: () => 5 } }), 5)
  const h = await setup(t)
  h.begin()
  assert.deepEqual(h.tools(), [])
  assert.equal(h.prompt(), '')
  const settings = h.service.config
  settings.advisorRequiredEnabled = true
  for (const model of ['', 'p/', 'malformed', '  /model', 'p/\nfoo', bad]) {
    settings.advisorModel = model
    assert.deepEqual(h.tools(), [])
    await h.stop()
  }
  settings.advisorModel = 'p/m'
  settings.advisorContextEnabled = false
  await h.stop()
  assert.deepEqual(h.tools(), [])
  settings.advisorContextEnabled = true
  settings.advisorEnabled = false
  await h.stop()
  assert.equal(h.calls.length, 0)
  await assert.rejects(h.runtime.manual(request), { code: 'chatToolbox/disabled' })
  settings.advisorEnabled = true
  assert.match(h.prompt(), /consult_advisor/)
  await h.stop()
  assert.equal(h.calls.length, 1)
})

test('fixed seven-turn replay measures model requests and retains necessary diagnoses', async t => {
  for (const advisorTriggerPolicy of ['legacy', 'lean', 'deep']) {
    const h = await setup(t, { advisorSmartEnabled: true, advisorTriggerPolicy })
    const replay = async (tools, step = 2) => {
      h.begin()
      for (const [i, [name, content]] of tools.entries()) {
        const callId = String(i)
        h.emit('tool/call', { name, callId })
        h.emit('tool/result', { message: { toolCallId: callId, isError: !!content, content } })
      }
      h.emit('step/start', { step })
      const decision = await h.preStep(step)
      h.emit('turn/end')
      return decision.messages.length
    }
    const outcomes = [await replay([['edit'], ['write']]), await replay([['grep', 'miss'], ['glob', 'miss']]),
      await replay([['pwsh', 'error A'], ['pwsh', 'error B']]), await replay([['pwsh', 'error A'], ['pwsh', 'error A']]),
      await replay([['read']], 6), await replay([['bash', 'failed build'], ['bash', 'failed build']]), await replay([])]
    assert.deepEqual(outcomes, advisorTriggerPolicy === 'lean' ? [0, 0, 0, 1, 0, 1, 0] : [1, 1, 1, 1, 1, 1, 0])
    assert.equal(h.calls.length, advisorTriggerPolicy === 'lean' ? 2 : 6)
    h.begin()
    h.emit('todo/write', { todos: [{ status: 'pending' }] })
    assert.equal((await h.preStep()).messages.length, Number(advisorTriggerPolicy === 'deep'))
  }
})

test('duplicate failures return quota, new evidence and required delivery still run', async t => {
  const h = await setup(t, { advisorSmartEnabled: true, advisorRequiredEnabled: true, advisorTriggerPolicy: 'lean', advisorDedupEnabled: true, advisorMaxCalls: 3 })
  h.begin()
  async function fail(step, content) {
    h.emit('step/start', { step })
    for (const id of ['a', 'b']) {
      h.emit('tool/call', { name: 'pwsh', callId: id })
      h.emit('tool/result', { message: { toolCallId: id, isError: true, content } })
    }
    const decision = await h.preStep(step)
    for (const message of decision.messages) h.emit('user/message', message)
    return decision.messages.length
  }
  assert.equal(await fail(2, 'build failure'), 1)
  assert.equal(await fail(3, 'build failure'), 0)
  assert.equal(await fail(4, 'new failure'), 1)
  assert.equal(await fail(5, 'third failure'), 0)
  await h.stop()
  assert.equal(h.calls.length, 3)
  assert.equal(h.steered[0].source.advisor.trigger, 'delivery')
})

test('smart reviews react to consecutive failures, edits and long tasks and honor prior hook decisions', async t => {
  const h = await setup(t, { advisorSmartEnabled: true, advisorMaxCalls: 5 })
  h.begin()
  assert.match(h.prompt(), /consequential/)
  h.result('read', { error: true }); h.result('read'); h.result('test', { error: true })
  assert.equal(await h.preStep(), quiet)
  h.result('test', { error: true })
  const rejected = { kind: 'reject' }
  assert.equal(await h.preStep(2, rejected), rejected)
  assert.equal(await h.preStep(2, quiet, [user('cleared')]), quiet)
  const steering = { kind: 'enter', messages: [user('new instructions')] }
  assert.equal(await h.preStep(2, steering), steering)
  assert.equal(await h.preStep(1), quiet)
  assert.equal(h.calls.length, 0)
  const expect = async (step, trigger) => {
    const before = h.calls.length
    const injection = { source: { kind: 'other' } }
    const decision = await h.preStep(step, { ...quiet, messages: [injection] })
    assert.equal(decision.messages[0], injection)
    assert.equal(decision.messages[1].source.kind, ADVISOR_SOURCE)
    assert.equal(decision.messages[1].source.advisor.trigger, trigger)
    assert.equal(await h.preStep(step), quiet, 'a repeated pre-step cannot issue another call')
    assert.equal(h.calls.length, before + 1)
    h.emit('step/start', { step })
    h.emit('user/message', decision.messages[1])
    await assert.rejects(h.execute('consult_advisor', { reason: 'Repeat that check' }))
    assert.equal(h.calls.length, before + 1, 'no double billing after injection in this step')
  }
  await expect(2, 'failures')
  h.emit('step/start', { step: 3 })
  h.result('write'); h.result('edit')
  await expect(4, 'changes')
  h.emit('step/start', { step: 5 })
  h.emit('todo/write', { todos: [1, 2, 3].map(n => ({ content: 'step ' + n, status: 'pending' })) })
  await expect(6, 'complex')
  h.emit('step/start', { step: 12 })
  await expect(13, 'complex')
  h.emit('step/start', { step: 14 })
  const consult = await h.execute('consult_advisor', { reason: 'Which design?' })
  assert.equal(consult.trigger, 'decision')
  h.result('consult_advisor', { meta: { advisor: consult } })
  assert.equal(h.calls.length, 5)
  assert.equal(h.tools().some(tool => tool.name === 'consult_advisor'), false)
  await h.stop()
  assert.equal(h.steered.length, 0)
  assert.equal(h.read().length, 5)
})

test('only a new multi-step Timeline plan qualifies for an immediate smart check', async t => {
  const h = await setup(t, { advisorSmartEnabled: true })
  const tree = { id: 'current', title: 'Plan', tasks: [] }
  let reads = 0
  h.ctx.get = () => ({ getProjections() { reads++; return { values: { timeline: { activeTreeId: tree.id, trees: [tree] } } } } })
  h.begin()
  h.result('timeline_tasks')
  assert.equal(await h.preStep(), quiet)
  tree.tasks = [1, 2, 3].map(n => ({ status: 'pending', title: 'Step ' + n }))
  h.emit('step/start', { step: 2 })
  assert.equal(await h.preStep(3), quiet)
  h.result('timeline_tasks')
  const record = (await h.preStep(3)).messages[0]
  assert.equal(record.source.advisor.trigger, 'complex')
  h.emit('step/start', { step: 3 })
  h.emit('user/message', record)
  h.result('timeline_tasks')
  assert.equal(await h.preStep(4), quiet)
  assert.equal(reads, 3)
  assert.equal(h.calls.length, 1)
})

test('required checks reserve delivery, include failed attempts and reset only for a new human turn', async t => {
  const h = await setup(t, { advisorRequiredEnabled: true, advisorSmartEnabled: true })
  h.begin()
  h.emit('assistant/message', { message: { content: [{ type: 'text', text: 'Plan' }] } })
  const plan = (await h.preStep()).messages[0]
  assert.equal(plan.source.advisor.trigger, 'plan')
  h.emit('user/message', plan)
  h.emit('step/start', { step: 2 })
  h.result('edit'); h.result('write')
  assert.equal(await h.preStep(3), quiet)
  h.ctx.llm.prepareCall = async route => { h.calls.push(route); throw new Error('SECRET PROVIDER FAILURE') }
  await Promise.all([h.stop(), h.stop()])
  assert.equal(h.calls.length, 2)
  assert.equal(h.steered.length, 1)
  assert.equal(h.steered[0].source.advisor.status, 'failed')
  assert.doesNotMatch(JSON.stringify(h.steered[0]), /SECRET/)
  h.emit('user/message', h.steered[0])
  await h.stop()
  assert.equal(h.calls.length, 2)
  h.emit('turn/end')
  assert.ok(h.read().every(row => !row.live && !row.decision))
  h.begin(false)
  await h.stop()
  assert.equal(h.calls.length, 2)
  h.emit('turn/end')
  h.service.config.advisorMaxCalls = 1
  h.begin()
  h.emit('todo/write', { todos: [] })
  assert.equal(await h.preStep(), quiet)
  await h.stop()
  assert.equal(h.calls.length, 3)
  assert.equal(h.steered[1].source.advisor.trigger, 'delivery')
})

test('parallel requests share a reservation, interrupted and obsolete responses never reach the model', async t => {
  const h = await setup(t, { advisorRequiredEnabled: true })
  h.begin()
  const pending = Promise.withResolvers()
  h.ctx.llm.prepareCall = async route => { h.calls.push(route); return pending.promise }
  const stop = h.stop()
  await Promise.resolve()
  await assert.rejects(h.runtime.manual(request), { code: 'chatToolbox/busy' })
  h.hooks['agent/inbox/inserted']({ agent: h.agent, message: user('change the plan') })
  await stop
  assert.equal(h.steered.length, 0)
  h.emit('turn/end')
  h.begin()
  const second = h.stop()
  await Promise.resolve()
  assert.equal(h.calls.length, 2, 'route changes while the second provider is in flight')
  h.service.config.advisorModel = 'new/route'
  pending.resolve({ config: {}, stream: () => { throw new Error('obsolete') } })
  await second
  assert.equal(h.steered.length, 0)
  h.emit('turn/end')
  h.begin()
  h.agent.inbox.nextTurn.push(user('queued'))
  await h.stop()
  assert.equal(h.calls.length, 2)
  h.agent.inbox.nextTurn.length = 0
  h.ctx.llm.prepareCall = async () => new Promise(() => {})
  const manual = h.runtime.manual(request)
  h.dispose()
  await assert.rejects(manual)
  assert.deepEqual(h.tools(), [])
})

test('required review waits for an in-flight manual request, retains its own budget and honors cancellation', async t => {
  for (const checkpoint of ['plan', 'delivery', 'cancelled', 'obsolete']) {
    const h = await setup(t, { advisorRequiredEnabled: true })
    h.begin()
    h.emit('todo/write', { todos: [] })
    const provider = Promise.withResolvers()
    h.ctx.llm.prepareCall = async route => {
      h.calls.push(route)
      return h.calls.length === 1 ? provider.promise : { config: {}, stream: () => 'Independent review' }
    }
    const manual = h.runtime.manual(request)
    const parent = new AbortController()
    const review = checkpoint === 'plan' ? h.preStep() : h.stop(parent.signal)
    await Promise.resolve()
    assert.equal(h.calls.length, 1)
    if (checkpoint === 'cancelled') {
      parent.abort()
      await review
    } else if (checkpoint === 'obsolete') {
      h.emit('turn/end')
      h.begin()
    }
    provider.resolve({ config: {}, stream: () => 'Only for the reader' })
    assert.equal((await manual).delivered, false)
    const decision = await review
    const expected = checkpoint === 'plan' || checkpoint === 'delivery'
    assert.equal(h.calls.length, expected ? 2 : 1)
    if (expected) {
      const row = (decision?.messages[0] ?? h.steered[0]).source.advisor
      assert.equal(row.text, 'Independent review')
      assert.equal(row.trigger, checkpoint)
    } else assert.deepEqual(h.steered, [])
  }
})

test('deadline bounds a stuck provider even if the provider ignores abort', async t => {
  const h = await setup(t)
  h.ctx.llm.prepareCall = async () => new Promise(() => {})
  // AbortSignal.timeout uses an unrefed timer. Keep the test alive until it fires.
  const timer = setTimeout(() => {}, 500)
  try {
    await assert.rejects(runAdvisorReview(h.service, request, signal(), () => '', { timeoutMs: 10 }),
      { code: 'chatToolbox/advisor-timeout' })
  } finally { clearTimeout(timer) }
})

test('assessments require matching tool metadata, a fresh id and a reason in the same session and turn', async t => {
  const h = await setup(t, { advisorSmartEnabled: true })
  h.begin()
  const ask = args => h.execute('consult_advisor', args)
  await assert.rejects(ask({ reason: '  ' }))
  await assert.rejects(ask({ reason: 'q', model: 'forged' }))
  await assert.rejects(h.execute('consult_advisor', { reason: 'q' }, { parent: {} }))
  const row = await ask({ reason: 'Inspect a choice.' })
  h.result('read', { meta: { advisor: row } })
  assert.equal(h.read().length, 0)
  h.result('consult_advisor', { meta: { advisor: row } })
  assert.equal(pendingAdvice(h.state(), row.id).text, 'Useful advice')
  const args = { id: row.id, decision: 'partial', reason: 'Keep only the verified step.' }
  const assess = patch => h.execute('advisor_feedback', { ...args, ...patch })
  for (const patch of [{ id: 'wrong' }, { reason: '' }, { decision: 'yes' }, { extra: true }]) await assert.rejects(assess(patch))
  const feedback = await assess({})
  await assert.rejects(assess({}))
  h.result('advisor_feedback', { meta: { advisorFeedback: feedback } })
  assert.equal(h.read()[0].assessment, args.reason)
  assert.equal(h.read()[0].decision, 'partial')
  h.emit('turn/end')
  h.begin()
  await assert.rejects(assess({}))
  assert.ok(advisorProjection.stateSchema.safeParse(h.state()).success)
  assert.ok(advisorProjection.wire.viewSchema.safeParse(h.read()).success)
})

test('child agents and side sessions never acquire hooks or receive manual steering', async t => {
  for (const origin of ['subagent', 'side']) {
    const h = await setup(t, { advisorRequiredEnabled: true, advisorManualFeedbackEnabled: true }, origin)
    h.begin()
    await h.stop()
    assert.deepEqual(h.tools(), [])
    assert.equal(h.calls.length, 0)
    const manual = await h.runtime.manual(request)
    assert.equal(manual.delivered, false)
    assert.equal(h.steered.length, 0)
    assert.equal(h.read().length, 0)
  }
})

test('only a bounded set of recent reviews survives, never uncommitted suggestions or a fork seed', async t => {
  const h = await setup(t, { advisorManualFeedbackEnabled: true })
  h.begin()
  for (let i = 0; i < 28; i++) {
    const answer = await h.runtime.manual(request)
    assert.ok(answer.delivered)
    const event = h.steered.at(-1)
    h.emit('user/message', event)
    h.emit('user/message', event)
  }
  h.emit('user/message', { source: { kind: ADVISOR_SOURCE, advisor: { text: 'invalid' } } })
  assert.equal(h.read().length, 24)
  assert.equal(h.read()[0].id, h.steered[4].source.advisor.id)
  assert.equal(h.state().open.count, 0)
  h.emit('session/end-seed', { inherited: true })
  assert.equal(h.read().length, 0)
})
