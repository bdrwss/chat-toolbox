// node e2e/astra-persistent.mjs <isolated directory with DSH 0.3.0-rc.2 dependencies> [persistent module]
// Real short unattended run: Cordis AgentLoop + system prompt + tools + Goal service/round driver
// + a small deterministic local model adapter. No account, auth, browser, profile or DSH server.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdir, rm } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { setTimeout as pause } from 'node:timers/promises'

const root = resolve(import.meta.dirname, '..')
const harness = resolve(process.argv[2] ?? '.')
const modulePath = resolve(process.argv[3] ?? join(root, 'src/host/astra-persistent.js'))
const isolated = join(root, '.validation', 'persistent-e2e-' + process.pid + '-' + Math.random().toString(36).slice(2))
await mkdir(isolated, { recursive: true })
// Isolate every host-owned environment slot before loading any DSH package.
for (const [key, suffix] of Object.entries({
  HOME: 'home', USERPROFILE: 'home', DSH_HOME: 'dsh',
  APPDATA: join('home', 'AppData', 'Roaming'), LOCALAPPDATA: join('home', 'AppData', 'Local'),
  TEMP: 'tmp', TMP: 'tmp', TMPDIR: 'tmp',
})) {
  const dir = join(isolated, suffix)
  await mkdir(dir, { recursive: true })
  process.env[key] = dir
}

const fromHost = createRequire(resolve(harness, 'package.json'))
const load = name => import(pathToFileURL(fromHost.resolve('@deepseek-ai/' + name)).href)
assert.equal(fromHost('@deepseek-ai/dsh-llm/package.json').version, '0.3.0-rc.2', 'expected DSH 0.3.0-rc.2')
const [
  { Context }, { LlmRuntime, LlmAdapter, createUserMessage }, { PersistedSessionDataService },
  { SessionStore }, { SessionProjectionRegistry }, { AgentRegistry },
  { SystemPrompt }, { ToolsService }, nativeTools, { GoalService },
  { AgentLoop }, roundDriver, goalTools, jsonl, { TokenMeter }, { BasicCompactionEngine },
] = await Promise.all([
  load('cordis'), load('dsh-llm'), load('dsh-session-data-persisted'),
  load('dsh-session-store'), load('dsh-session-projection'), load('dsh-agent'),
  load('dsh-system-prompt'), load('dsh-tools'), load('dsh-tool-registry-native'), load('dsh-goal'),
  load('dsh-agent-loop'), load('dsh-goal-round-driver'), load('dsh-tool-goal'),
  load('dsh-session-persistence-jsonl'), load('dsh-token-meter'), load('dsh-compaction-basic'),
])

const model = 'codex~gpt-6.3-astra'
const provider = 'lab'
const startWall = Date.now()
let offset = 0
const requests = []
const toolResults = []
const snapshots = []
const goalRef = {}
let currentTurn = 0
// Deterministic local model: two automatic goal rounds, each reading the clock;
// the second round completes the goal through the real dsh-tool-goal update_goal tool.
const script = [
  ['tool', 'clock_curr_time', {}],
  ['tool', 'clock_sleep', { duration_ms: 55 }],
  ['text', 'round one checked'],
  ['tool', 'clock_curr_time', {}],
  ['tool', 'update_goal', () => ({ goal_id: goalRef.id, revision: goalRef.revision, action: 'complete' })],
  ['text', 'task verified and complete'],
]
let callIndex = 0
class FixtureAdapter extends LlmAdapter {
  async listModels() {
    return [{ id: model, name: 'Astra', reasoning: { efforts: [{ id: 'persistent', name: 'Persistent' }] } }]
  }
  async resolveModel(route, id) {
    return { provider: route, id, name: id, reasoning: { efforts: [
      { id: 'high', name: 'High' }, { id: 'persistent', name: 'Persistent' },
    ] } }
  }
  async *stream(options) {
    const index = callIndex++
    const prompt = JSON.stringify(options.messages)
    requests.push({ index, effort: options.reasoningEffort,
      persistentMode: prompt.includes('<persistent_mode>'),
      withdrawn: ['mode', 'budget', 'deadline'].every(key => prompt.includes(`chat-toolbox:persistent-${key} no longer apply`)),
      deadlinePrompt: /The task deadline is .* UTC\./.test(prompt),
      tools: (options.tools ?? []).map(t => t.name), at: Date.now() - startWall })
    const action = script.shift() ?? ['text', 'verified']
    const id = 'fixture-' + index
    if (action[0] === 'tool') {
      const args = JSON.stringify(typeof action[2] === 'function' ? action[2]() : action[2])
      yield { type: 'block-start', index: 0, blockType: 'tool-call' }
      yield { type: 'tool-call-delta', index: 0, id, name: action[1], argumentsDelta: args }
      yield { type: 'block-end', index: 0, block: { type: 'tool-call', id, name: action[1], arguments: args } }
      yield { type: 'usage', usage: { inputTokens: 1, outputTokens: 1, totalTokens: 2 } }
      yield { type: 'finish', reason: { kind: 'tool-calls' } }
    } else {
      const text = action[1]
      yield { type: 'block-start', index: 0, blockType: 'text' }
      yield { type: 'text-delta', index: 0, text }
      yield { type: 'block-end', index: 0, block: { type: 'text', text } }
      yield { type: 'usage', usage: { inputTokens: 1, outputTokens: 1, totalTokens: 2 } }
      yield { type: 'finish', reason: { kind: 'stop' } }
    }
  }
}

const ctx = new Context()
ctx.provide('logger', { warn() {}, debug() {}, error() {}, info() {} })
ctx.provide('typert', { register: () => () => {}, lookups: { register: () => () => {} }, contexts: { registerHost: () => () => {} } })
ctx.provide('credentials', { resolve: async () => ({ value: 'local-fixture-only' }) })
const llm = new LlmRuntime(ctx)
llm.registerAdapter([provider], new FixtureAdapter())

// Real services, each in its own plugin fiber as DSH loads them. Agent-scoped
// hooks (Goal driver, clock reminders) then share the loop's scope carrier.
const mount = (component, config) => ctx.plugin(component, config)
await mount(jsonl, { root: join(isolated, 'sessions') })
await mount(PersistedSessionDataService)
await mount(SessionStore)
await mount(SessionProjectionRegistry)
await mount(TokenMeter)
// Keep the real range selection, log writer and system prompt rebuild. Only
// the summarization inference uses a deterministic text answer.
class FixtureCompaction extends BasicCompactionEngine {
  async summarize() { return { provider, model, summary: [{ type: 'text', text: 'Budget checked.' }] } }
}
await mount(FixtureCompaction, { auto: false })
await mount(AgentRegistry)
await mount(SystemPrompt)
await mount(ToolsService)
await mount(nativeTools)
await mount(GoalService)
await mount(goalTools)
await mount(AgentLoop)

const agents = ctx.get('agents')
const goals = ctx.get('goals')
const projections = ctx.get('sessionProjections')
await mount(roundDriver)
// Capture every projection state from the real event stream: the running view
// between rounds is too brief for polling to observe reliably.
const viewOf = session => projections.getProjections(session, ['toolboxPersistent']).values.toolboxPersistent
ctx.on('session/event', (session, event) => {
  if (event.type === 'turn/start') currentTurn = event.data.turn
  if (event.type === 'goal/change' && event.data.goal?.phase === 'active') {
    const goal = goals.get(agents.get(session.id))
    if (goal) Object.assign(goalRef, { id: goal.id, revision: goal.revision })
  }
  if (event.type === 'tool/result') toolResults.push({ at: Date.now() - startWall, text: JSON.stringify(event.data) })
  if (event.type === 'turn/start' || event.type === 'user/message'
      || event.type === 'goal/change' || event.type === 'turn/end') {
    snapshots.push({ at: Date.now() - startWall, turn: currentTurn, type: event.type, view: viewOf(session) })
  }
})
const { mountAstraPersistent } = await import(pathToFileURL(modulePath).href)
await ctx.plugin({ name: 'astra-persistent', inject: ['sessionProjections', 'systemPrompt', 'tools', 'agents'],
  apply: ctx => mountAstraPersistent(ctx, { now: () => Date.now() + offset }) })

let handle
try {
  handle = await agents.create({ sessionId: 'astra-persistent-test', meta: { cwd: harness },
    agentOptions: { provider, model, reasoningEffort: 'persistent' } })
  let agent = handle.agent
  const view = () => viewOf(agent.session)
  agent.model.select({ provider, model, reasoningEffort: 'persistent' })
  assert.equal(view(), null, 'no persistent budget before an admitted clock sample')

  const created = goals.create(agent, { objective: 'run two short automatic rounds and verify completion', maxGoalRounds: 4 })
  assert.equal(created.phase, 'active')
  assert.equal(created.activation, 'armed')

  const wait = async (predicate, ms = 6000) => {
    const until = Date.now() + ms
    while (!predicate() && Date.now() < until) await pause(20)
    return predicate()
  }
  assert.ok(await wait(() => goals.get(agent)?.roundsStarted >= 1), 'first automatic goal round did not start')
  assert.ok(await wait(() => goals.get(agent)?.roundsStarted >= 2), 'second automatic goal round did not start')
  assert.ok(await wait(() => goals.get(agent)?.phase === 'complete'), 'goal did not stop on completion')
  await agent.whenIdle()
  // Both running views and the closing view are taken from captured session
  // events, so the short second round cannot be missed between polls.
  const running = snapshots.filter(s => s.type === 'user/message' && s.view?.phase === 'running')
  assert.ok(running.length >= 2, 'event stream missed a running view: ' + running.length)
  assert.notEqual(running[0].turn, running.at(-1).turn, 'running views must belong to two rounds')
  const first = running[0].view
  const second = running.at(-1).view
  const done = snapshots.find(s => s.view?.phase === 'complete')?.view
  assert.ok(done, 'completion view was not captured from events')
  const finalGoal = goals.get(agent)
  const callsAtCompletion = callIndex
  await pause(250)

  for (const key of ['startedAt', 'anchorAt', 'deadline', 'refreshCount', 'refreshIntervalMs', 'endedAt', 'phase']) {
    assert.ok(Object.hasOwn(first, key), 'projection missing ' + key)
  }
  assert.equal(first.phase, 'running')
  assert.equal(first.endedAt, null)
  assert.equal(first.refreshIntervalMs, 43_200_000)
  assert.equal(second.deadline, first.deadline, 'same budget must continue across rounds')
  assert.equal(second.refreshCount, 0, 'refresh interval is 12 hours')
  assert.equal(done.phase, 'complete')
  assert.ok(done.endedAt >= first.startedAt)
  assert.equal(finalGoal.phase, 'complete')
  assert.equal(finalGoal.roundsStarted, 2, 'exactly two automatic rounds ran')
  assert.equal(callIndex, callsAtCompletion, 'no model call after completion')

  assert.ok(requests.length >= 4, 'model calls were not observed')
  assert.ok(requests.every(r => r.effort === 'persistent' && r.persistentMode && r.deadlinePrompt),
    'every loop-built prompt must carry persistent mode and the UTC deadline')
  assert.deepEqual(requests[0].tools.filter(n => n === 'clock_curr_time' || n === 'clock_sleep'),
    ['clock_curr_time', 'clock_sleep'], 'clock tools must be visible to the loop')
  assert.ok(requests.some(r => r.tools.includes('update_goal')), 'real update_goal tool was not offered to the model')
  assert.ok(toolResults.some(r => r.text.includes('It is 20') && r.text.includes(' UTC.')), 'clock_curr_time result missing')
  const slept = toolResults.find(r => r.text.includes('Wall time:'))
  assert.ok(slept, 'clock_sleep result missing')
  const seconds = Number(/Wall time: ([\d.]+) seconds/.exec(slept.text)?.[1])
  assert.ok(seconds >= 0.04 && seconds < 5, 'clock_sleep must wait in real wall time: ' + seconds)

  // Switching away from codex~gpt-6.3-astra/persistent revokes instructions and projection.
  const callsBeforeSwitch = callIndex
  agent.model.select({ provider, model, reasoningEffort: 'high' })
  assert.equal(view(), null, 'projection must be revoked after a tier switch')
  assert.equal(callIndex, callsBeforeSwitch, 'tier switch must not trigger a model call')
  const say = text => agent.followup(createUserMessage({ content: [{ type: 'text', text }], source: { kind: 'user' } }))
  say('Verify ordinary mode.')
  await agent.whenIdle()
  const ordinary = requests.at(-1)
  assert.equal(ordinary.effort, 'high')
  assert.ok(ordinary.withdrawn, 'ordinary request must withdraw all three previous sections')
  assert.equal(ordinary.tools.some(name => name.startsWith('clock_')), false)
  assert.equal(view(), null)
  console.log(`PASS rounds=${finalGoal.roundsStarted} runningViews=${running.length} deadline=${first.deadline} `
    + `sleep=${seconds}s completion=${done.phase} afterSwitch=${String(view())} realGoalTool=update_goal`)

  agent.model.select({ provider, model, reasoningEffort: 'persistent' })
  script.push(['tool', 'clock_sleep', { duration_ms: 6000 }])
  const pending = goals.create(agent, { objective: 'Check interruption and recovery.', maxGoalRounds: 2 })
  const beforeWait = callIndex
  assert.ok(await wait(() => callIndex > beforeWait && view()?.phase === 'running'))
  const beforePause = view()
  goals.pause(agent, { id: pending.id, revision: pending.revision })
  await agent.whenIdle()
  assert.equal(view().phase, 'paused')
  assert.equal(goals.get(agent).activation, 'disarmed')
  const compacted = await ctx.get('compaction').compactNow(agent, new AbortController().signal)
  assert.ok(compacted?.shadowedSeqs.length, 'real compaction did not replace any history')
  const paused = view()
  assert.equal(paused.startedAt, beforePause.startedAt)
  assert.equal(paused.deadline, beforePause.deadline)
  const id = agent.session.id
  const pausedCalls = callIndex
  await handle.dispose()
  handle = await agents.resume({ resumeSessionId: id })
  agent = handle.agent
  assert.deepEqual(view(), paused, 'reopening a JSONL session must retain the window')
  assert.equal(goals.get(agent).activation, 'disarmed')
  assert.equal(callIndex, pausedCalls, 'restoring the session must not run the model')
  offset = 37 * 3_600_000
  const resume = goals.get(agent)
  goals.resume(agent, { id: resume.id, revision: resume.revision })
  assert.ok(await wait(() => goals.get(agent)?.phase === 'blocked'), 'expected the two-round cap')
  await agent.whenIdle()
  const limited = view()
  assert.equal(limited.phase, 'blocked')
  assert.equal(limited.startedAt, paused.startedAt)
  assert.equal(limited.refreshCount, 1, 'one renewal after suspension, no catch-up loops')
  assert.equal(limited.deadline, limited.anchorAt + 86_400_000)
  assert.ok(requests.at(-1).persistentMode && requests.at(-1).deadlinePrompt)
  const events = await agent.session.readEvents()
  const reset = events.find(e => e.seq > compacted.endSeq && e.type === 'system/message' && e.data.message.source.reset)
  assert.ok(reset, 'compaction must rebuild the system prompt')
  const rebuilt = reset.data.message.content.map(block => block.text).join('\n')
  assert.match(rebuilt, /<persistent_mode>/)
  assert.ok(rebuilt.includes(new Date(limited.deadline).toISOString().slice(0, 19).replace('T', ' ') + ' UTC'))
  assert.equal(goals.get(agent).roundsStarted, 2)
  console.log('PASS pause cancels sleep, compact, reopen JSONL, explicit resume after 37h, one renewal, prompt rebuild, round cap')

  // A host shutdown during a one-off turn has no Goal to carry its window.
  // Dispose the real agent while it is sleeping and open the stored log again.
  offset = 0
  const blocked = goals.get(agent)
  goals.clear(agent, { id: blocked.id, revision: blocked.revision })
  const beforeShutdown = callIndex
  script.push(['tool', 'clock_sleep', { duration_ms: 6000 }])
  say('Wait for the simulated host shutdown.')
  assert.ok(await wait(() => callIndex > beforeShutdown && view()?.phase === 'running'))
  const original = view()
  await handle.dispose()
  handle = await agents.resume({ resumeSessionId: id })
  agent = handle.agent
  assert.equal(view().phase, 'interrupted')
  assert.equal(view().deadline, original.deadline)
  assert.equal(callIndex, beforeShutdown + 1, 'the interrupted tool must not replay on its own')
  offset = 13 * 3_600_000
  agent.followup(createUserMessage({
    content: [{ type: 'text', text: 'Continue after restart.' }], source: { kind: 'session-auto-resume' },
  }))
  await agent.whenIdle()
  assert.equal(view().phase, 'complete')
  assert.equal(view().startedAt, original.startedAt)
  assert.equal(view().refreshCount, 1)
  assert.equal(view().deadline - view().anchorAt, 86_400_000)
  console.log('PASS shutdown during sleep, restored interrupted one-off task, one refresh after 13h, no sleep replay')
} finally {
  await handle?.dispose().catch(() => {})
  await ctx.fiber.dispose()
  await rm(isolated, { recursive: true, force: true })
}
