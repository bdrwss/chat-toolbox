import './isolated-home.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { mountAstraPersistent } from '../src/host/astra-persistent.js'
import { clockSource, persistentProjection as projection } from '../src/host/persistent-budget.js'
import { formatUtc } from '../src/host/persistent-clock.js'

const hour = 3_600_000
const start = Date.UTC(2026, 11, 15, 18)
const selected = { provider: 'custom', model: 'codex~gpt-6.3-astra', reasoningEffort: 'persistent' }
const standard = { ...selected, reasoningEffort: 'high' }

// The fixture admits only the returned messages. Assembly and inspection alone
// do not append to the log. The real AgentLoop is exercised in e2e/astra-persistent.mjs.
async function harness(header = {}) {
  let state = projection.init(header)
  let registry
  let selection = selected
  const session = { id: 'one', header }
  const agent = { session, model: { current: () => selection }, inbox: { nextStep: [], nextTurn: [] } }
  const log = []
  const sections = []
  const events = new Map()
  const fixture = {
    agent, log, now: start,
    get view() { return projection.wire.view(state) },
    get tools() { return registry.getAll(agent) },
    get checkpoint() { return projection.stateSchema.parse(JSON.parse(JSON.stringify(state))) },
    restore(checkpoint, tail = []) { state = tail.reduce(projection.apply, checkpoint) },
    emit(name, ...args) { return events.get(name)?.(...args) },
    append(type, data) {
      if (type === 'model/selection') selection = data
      const event = { time: this.now, seq: log.length, type, data }
      log.push(event)
      state = projection.apply(state, event)
      this.emit('session/event', session, event)
    },
    open(turn = 1) { this.append('turn/start', { turn }) },
    end(kind = 'completed', reason) { this.append('turn/end', { turn: state.open.turn, reason: { kind, reason } }) },
    goal(operation, phase, id = 'g1') { this.append('goal/change', { operation, goal: { id, phase } }) },
    call(name, args = {}, signal = new AbortController().signal) {
      const tool = registry.get(name, agent)
      return tool.execute(args, { agent, signal })
    },
    async step({ reject = false, aborted = false, commit = true, declarations = this.tools, step = 2, messages = [] } = {}) {
      const modelSelection = { ...selection }
      const context = { agent, modelSelection, toolStep: { declarations } }
      const text = sections.map(s => s.text(context))
      const next = { kind: reject ? 'reject' : 'enter', startsRequestSeries: true, messages: [] }
      const result = await this.emit('agent/pre-step', { ...context, step, messages, turn: state.open?.turn ?? 1, signal: { aborted } }, async () => next)
      assert.equal(result.startsRequestSeries, true)
      if (commit) for (const message of result.messages) this.append('user/message', message)
      return { text, messages: result.messages }
    },
  }
  await mountAstraPersistent({
    sessionProjections: { async register(def) { assert.equal(def, projection); return { stateOf: () => state } } },
    fiber: { assertActive() {} }, agents: { get: id => id === session.id ? agent : undefined },
    systemPrompt: { section: s => sections.push(s) }, tools: { include: r => { registry = r } },
    on: (name, fn) => events.set(name, fn), effect: init => { fixture.unload = init() },
  }, { now: () => fixture.now })
  return fixture
}

test('reminders alone never create an empty first step or reinsert a withdrawn message', async () => {
  const f = await harness()
  f.open()
  for (const options of [{ step: 1 }, { step: 2, messages: [{}] }]) {
    assert.deepEqual((await f.step(options)).messages, [])
    assert.equal(f.view, null)
  }
  const { text } = await f.step()
  f.end()
  f.open(2)
  const next = await f.step()
  assert.notEqual(next.text[1], text[1], 'a second independent task in the same second gets its own budget')
  assert.equal(next.text[2], text[2])
})

test('24 h sliding window: just before, exactly at 12 h, 24 h and days of activity', async () => {
  const f = await harness()
  f.open()
  const first = await f.step()
  assert.equal(first.text[2], 'The task deadline is 2026-12-16 18:00:00 UTC.')
  assert.equal(first.messages[0].source.kind, clockSource)
  assert.match(first.messages[0].content[0].text, /It is 2026-12-15 18:00:00 UTC\./)
  assert.equal(f.view.refreshIntervalMs, 43_200_000)
  const initial = f.view
  for (const [elapsed, count] of [[999, 0], [1000, 0], [12 * hour - 1, 0], [12 * hour, 1],
    [24 * hour - 1, 1], [24 * hour, 2], [36 * hour, 3], [48 * hour, 4], [60 * hour, 5]]) {
    f.now = start + elapsed
    const step = await f.step()
    const deadline = start + (24 + count * 12) * hour
    assert.equal(f.view.startedAt, start)
    assert.equal(f.view.refreshCount, count)
    assert.equal(f.view.deadline, deadline)
    assert.equal(step.text[2], `The task deadline is ${formatUtc(deadline)}.`)
    assert.equal(step.messages.length, elapsed === 999 ? 0 : 1)
    assert.deepEqual(step.text.slice(0, 2), first.text.slice(0, 2))
    if (!count) assert.equal(f.view, initial)
  }
  assert.equal(f.view.deadline - f.now, 86_400_000)
})

test('suspension skips missed intervals, commits once and uses the actual millisecond anchor', async () => {
  const f = await harness()
  f.open()
  await f.step()
  f.now += 63 * hour + 731
  assert.deepEqual(await f.call('clock_curr_time'), { current_time: formatUtc(f.now) })
  for (const options of [{ reject: true }, { aborted: true }, { commit: false }]) await f.step(options)
  assert.equal(f.view.refreshCount, 0)
  assert.ok(f.view.deadline < f.now)
  await f.step()
  const anchor = f.now
  assert.equal(f.view.deadline, anchor + 24 * hour)
  assert.equal(f.view.refreshCount, 1)
  f.now -= 1000
  assert.equal((await f.step()).messages.length, 0)
  f.now = anchor + 12 * hour - 1
  await f.step()
  assert.equal(f.view.refreshCount, 1)
  f.now++
  await f.step()
  assert.equal(f.view.refreshCount, 2)
  assert.equal(f.view.deadline, f.now + 24 * hour)
})

test('full mode and budget use available tools only, and no other model, effort or subagent gets them', async () => {
  const f = await harness()
  f.open()
  const declarations = [...f.tools, ...['create_goal', 'get_goal', 'update_goal'].map(name => ({ name }))]
  const { text: [mode, budget] } = await f.step({ declarations })
  assert.match(mode, /<persistent_mode>[\s\S]*## Persistence[\s\S]*## Follow-through[\s\S]*<\/persistent_mode>/)
  assert.match(mode, /every 12 hours/)
  assert.match(mode, /create_goal/)
  assert.doesNotMatch(mode, /update_up_next|functions\.send_message_to_user_async/)
  assert.match(budget, /<developer_instructions>[\s\S]*24-hour time budget[\s\S]*clock_curr_time/)
  assert.doesNotMatch((await f.step({ declarations: [] })).text.join(''), /clock_curr_time|clock_sleep|create_goal/)
  for (const choice of [standard, { ...selected, reasoningEffort: 'ultra' }, { ...selected, reasoningEffort: undefined },
    { ...selected, model: 'gpt-6.3-astra-mini' }, { ...selected, model: 'other-gpt-6.3-astra' }]) {
    f.append('model/selection', choice)
    assert.equal(f.view, null)
    assert.deepEqual(f.tools, [])
    assert.deepEqual(await f.step(), { text: ['', '', ''], messages: [] })
  }
  f.end()
  f.now += hour
  f.append('model/selection', { ...selected, model: 'GPT-6.3-ASTRA' })
  f.open(2)
  await f.step()
  assert.equal(f.view.startedAt, f.now)
  const child = await harness({ origin: 'subagent' })
  child.open()
  assert.deepEqual(child.tools, [])
  assert.equal((await child.step()).text.join(''), '')
  assert.equal(child.view, null)
})

test('Goal adopts the human turn, survives compaction, cold replay and restore, then terminates', async () => {
  const f = await harness()
  f.open()
  await f.step()
  f.goal('create', 'active')
  f.end()
  assert.equal(f.view.phase, 'waiting')
  const checkpoint = f.checkpoint
  const cut = f.log.length
  f.now += 13 * hour
  f.open(2)
  const old = await f.step()
  f.append('compaction/summary', {})
  f.now += 1100
  assert.deepEqual((await f.step()).text, old.text)
  f.end('aborted', { kind: 'disposed' })
  assert.equal(f.view.phase, 'interrupted')
  const expected = f.checkpoint
  f.restore(checkpoint, f.log.slice(cut))
  assert.deepEqual(f.checkpoint, expected)
  f.restore(projection.init(), JSON.parse(JSON.stringify(f.log)))
  assert.deepEqual(f.checkpoint, expected)
  f.goal('resume', 'active')
  f.now += 31 * hour
  f.open(3)
  await f.step()
  assert.equal(f.view.startedAt, start)
  assert.equal(f.view.refreshCount, 2)
  assert.equal(f.view.deadline, f.now + 24 * hour)
  f.goal('complete', 'complete')
  const ended = f.view
  f.now += 2000
  await f.step()
  f.end()
  assert.equal(f.view, ended)
  assert.equal(f.view.phase, 'complete')
  f.open(4)
  await f.step()
  assert.equal(f.view.startedAt, Math.floor(f.now / 1000) * 1000)
  assert.equal(f.view.refreshCount, 0)
})

test('pause, separate short work, block, clear and fork do not steal or resurrect a Goal window', async () => {
  const f = await harness()
  f.goal('create', 'active')
  f.open()
  await f.step()
  f.now += hour
  f.goal('pause', 'paused')
  f.end('aborted', { kind: 'user' })
  assert.equal(f.view.phase, 'paused')
  assert.equal(f.view.endedAt, f.now)
  f.open(2)
  await f.step()
  assert.equal(f.view.startedAt, f.now)
  f.end()
  f.goal('resume', 'active')
  assert.equal(f.view.startedAt, start)
  f.goal('block', 'blocked')
  assert.equal(f.view.phase, 'blocked')
  f.goal('clear')
  assert.equal(f.view, null)
  f.goal('create', 'active', 'g2')
  f.open(3)
  await f.step()
  f.end()
  f.append('session/end-seed', { inherited: true })
  assert.equal(f.view, null)
  f.now += hour
  f.open(4)
  await f.step()
  assert.equal(f.view.startedAt, f.now)
})

test('first activation in a resumed task attaches its window even if the turn ends immediately', async () => {
  const f = await harness()
  f.goal('create', 'active')
  f.goal('pause', 'paused')
  f.open()
  await f.step()
  f.goal('resume', 'active')
  f.end()
  f.now += hour
  f.open(2)
  await f.step()
  assert.equal(f.view.startedAt, start)
  f.goal('clear')
  assert.equal(f.view, null)
  f.append('user/message', { source: { kind: clockSource, turn: 2, sampledAt: f.now } })
  f.append('turn/end', { turn: 2, reason: { kind: 'aborted', reason: { kind: 'user' } } })
  assert.equal(f.view, null, 'late events cannot bring a cleared goal back')
})

test('editing or clearing a paused goal during unrelated work preserves the live status', async () => {
  const f = await harness()
  f.goal('create', 'active')
  f.open()
  await f.step()
  f.goal('pause', 'paused')
  f.end()
  f.now += hour
  f.open(2)
  await f.step()
  const ordinary = f.view
  f.goal('edit', 'paused')
  assert.equal(f.view, ordinary)
  f.goal('clear')
  assert.equal(f.view, ordinary)
  f.end()
  assert.equal(f.view.phase, 'complete')
})

test('interrupted sessions recover, deliberate stop and independent turns get fresh windows', async () => {
  for (const [reason, cause, carry] of [['interrupted', undefined, true], ['aborted', 'disposed', true],
    ['aborted', 'user', false], ['error', undefined, false], ['max-tokens', undefined, false], ['completed', undefined, false]]) {
    const f = await harness()
    f.open()
    await f.step()
    f.end(reason, { kind: cause })
    assert.equal(f.view.endedAt, f.now)
    f.restore(f.checkpoint)
    f.now += 13 * hour
    f.open(2)
    await f.step()
    assert.equal(f.view.startedAt, carry ? start : f.now)
    assert.equal(f.view.refreshCount, carry ? 1 : 0)
  }
})

test('clock arguments, rendering, real waits, queued input, agent isolation, stop and unload', async () => {
  const f = await harness()
  const [clock, sleep] = f.tools
  assert.equal(clock.name, 'clock_curr_time')
  assert.equal(sleep.name, 'clock_sleep')
  assert.equal(clock.output.render({}, await f.call(clock.name))[0].text, 'It is 2026-12-15 18:00:00 UTC.')
  await assert.rejects(f.call(clock.name, { foo: 1 }), /Unexpected/)
  for (const args of [null, {}, [], { duration_ms: 1, a: 0 }, ...[0, -1, 1.2, '2', 43_200_001].map(duration_ms => ({ duration_ms }))]) {
    await assert.rejects(f.call(sleep.name, args), /Unexpected|duration_ms/)
  }
  const sleepFor = (duration_ms, signal) => f.call(sleep.name, { duration_ms }, signal)
  assert.match(await sleepFor(15), /^Wall time: \d+\.\d{4} seconds\nSleep completed\.$/)
  f.agent.inbox.nextStep.push({})
  assert.match(await sleepFor(43_200_000), /interrupted by new input/)
  f.agent.inbox.nextStep.pop()
  const during = sleepFor(43_200_000)
  f.emit('agent/inbox/inserted', { agent: {} })
  await assert.rejects(sleepFor(1), /already sleeping/)
  f.emit('agent/inbox/inserted', { agent: f.agent })
  assert.match(await during, /interrupted by new input/)
  const abort = new AbortController()
  const cancelled = sleepFor(43_200_000, abort.signal)
  abort.abort()
  await assert.rejects(cancelled, { name: 'AbortError' })
  await assert.rejects(sleepFor(5000, abort.signal), { name: 'AbortError' })
  const changed = sleepFor(43_200_000)
  f.append('model/selection', standard)
  await assert.rejects(changed, /stopped/)
  await assert.rejects(clock.execute({}, { agent: f.agent, signal: new AbortController().signal }), /unavailable/)
  f.append('model/selection', selected)
  const stopped = sleepFor(43_200_000)
  f.goal('pause', 'paused')
  await assert.rejects(stopped, /stopped/)
  const unloaded = sleepFor(43_200_000)
  f.unload()
  await assert.rejects(unloaded, /stopped/)
})
