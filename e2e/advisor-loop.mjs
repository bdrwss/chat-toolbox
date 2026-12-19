// node e2e/advisor-loop.mjs <directory containing DSH 0.3.0-rc.2 dependencies>
// The models, shell output and unrelated workspace services are fixtures.
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = resolve(import.meta.dirname, '..')
const harness = resolve(process.argv[2] ?? '.')
const base = join(root, '.validation')
await mkdir(base, { recursive: true })
const isolated = await mkdtemp(join(base, 'advisor-agent-'))
for (const [name, part] of Object.entries({ HOME: 'home', USERPROFILE: 'home', DSH_HOME: 'dsh',
  TEMP: 'tmp', TMP: 'tmp', TMPDIR: 'tmp', APPDATA: 'appdata', LOCALAPPDATA: 'local' })) {
  process.env[name] = join(isolated, part)
  await mkdir(process.env[name], { recursive: true })
}
const fromHost = createRequire(resolve(harness, 'package.json'))
const load = name => import(pathToFileURL(fromHost.resolve('@deepseek-ai/' + name)).href)
assert.equal(fromHost('@deepseek-ai/dsh-llm/package.json').version, '0.3.0-rc.2')
const [{ Context }, { LlmAdapter, LlmRuntime, createUserMessage }, jsonl, { PersistedSessionDataService },
  { SessionStore }, { SessionProjectionRegistry }, { AgentRegistry }, { SystemPrompt }, { ToolsService },
  nativeTools, { AgentLoop }, { default: ChatToolbox }] = await Promise.all([
  load('cordis'), load('dsh-llm'), load('dsh-session-persistence-jsonl'), load('dsh-session-data-persisted'),
  load('dsh-session-store'), load('dsh-session-projection'), load('dsh-agent'), load('dsh-system-prompt'),
  load('dsh-tools'), load('dsh-tool-registry-native'), load('dsh-agent-loop'), import('../index.js'),
])
const provider = 'lab'
const model = 'writer'
const sessionId = 'advisor-agent'
const advisorCalls = []
const mainCalls = []
const script = []
const user = text => createUserMessage({ source: { kind: 'user' }, content: [{ type: 'text', text }] })
let fixtureError
let replyToReview = () => 'Check the concurrency boundary.'
class FixtureAdapter extends LlmAdapter {
  async listModels() { return [model, 'reviewer'].map(id => ({ id, name: id })) }
  async resolveModel(route, id) { return { provider: route, id, name: id } }
  async *stream(options) {
    const prompt = JSON.stringify(options.messages)
    const tools = (options.tools ?? []).map(tool => tool.name)
    let reply
    try {
      if (options.purpose === 'chat-toolbox-advisor') {
        assert.equal(options.model, 'reviewer')
        assert.equal(tools.length, 0)
        advisorCalls.push({ hasTask: prompt.includes('Review a synthetic task'), hasPlan: prompt.includes('Plan a transaction'),
          hasDraft: prompt.includes('Proposed result'), hasFailure: prompt.includes('fixture_failure failed'),
          hasProgress: prompt.includes('Verify active task') && prompt.includes('active 1/3') && !prompt.includes('Unshared detail') })
        reply = await replyToReview(options.signal)
      } else {
        assert.equal(options.model, model)
        mainCalls.push({ tools, hasAdvice: prompt.includes('Check the concurrency boundary.') })
        const action = script.shift()
        assert.ok(action, 'unexpected extra main step')
        reply = typeof action === 'function' ? action(prompt) : action
      }
    } catch (error) {
      fixtureError ??= error
      throw error
    }
    if (typeof reply === 'string') {
      yield { type: 'block-start', index: 0, blockType: 'text' }
      yield { type: 'text-delta', index: 0, text: reply }
      yield { type: 'block-end', index: 0, block: { type: 'text', text: reply } }
      yield { type: 'finish', reason: { kind: 'stop' } }
    } else {
      const id = 'tool-' + mainCalls.length
      const [name, input] = reply
      const args = JSON.stringify(input)
      yield { type: 'block-start', index: 0, blockType: 'tool-call' }
      yield { type: 'tool-call-delta', index: 0, id, name, argumentsDelta: args }
      yield { type: 'block-end', index: 0, block: { type: 'tool-call', id, name, arguments: args } }
      yield { type: 'finish', reason: { kind: 'tool-calls' } }
    }
  }
}
const ctx = new Context()
ctx.provide('logger', { warn() {}, debug() {}, error() {}, info() {} })
ctx.provide('typert', { register: () => () => {}, lookups: { register: () => () => {} }, contexts: { registerHost: () => () => {} } })
ctx.provide('credentials', { resolve: async () => ({ value: 'local-fixture-only' }) })
const llm = new LlmRuntime(ctx)
llm.registerAdapter([provider], new FixtureAdapter())
let handle
const mount = (component, config) => ctx.plugin(component, config)
try {
  await mount(jsonl, { root: join(isolated, 'sessions') })
  for (const component of [PersistedSessionDataService, SessionStore, SessionProjectionRegistry, AgentRegistry,
    SystemPrompt, ToolsService, nativeTools, AgentLoop]) await mount(component)
  const agents = ctx.get('agents')
  const projections = ctx.get('sessionProjections')
  const records = () => projections.getProjections(handle.agent.session, ['toolboxAdvisor']).values.toolboxAdvisor
  ctx.provide('sessionController', { updateQueue: async () => ({ accepted: true }) })
  ctx.provide('sessionQuery', { observeSession: async () => ({ events: [], [Symbol.dispose]() {} }) })
  ctx.provide('remoteAccess', { allows: () => true })
  ctx.provide('agentDefaultModel', { currentSelection: () => ({ provider, model }) })
  ctx.provide('workspaceRegistry', { list: () => [{ id: 'w', path: isolated, sessionIds: [sessionId] }] })
  const tools = { recallEnabled: false, hubEnabled: false, advisorEnabled: true, advisorSmartEnabled: true,
    advisorRequiredEnabled: true, advisorMaxCalls: 2, advisorManualFeedbackEnabled: true, advisorModel: 'lab/reviewer' }
  const profile = patch => ({ persist: false, pruneOnStartup: false, tools: { ...tools, ...patch } })
  const fiber = mount(ChatToolbox, profile())
  await fiber
  const service = ctx.get('chatToolbox')
  assert.ok(service, 'toolbox did not mount')
  handle = await agents.create({ sessionId, meta: { cwd: isolated }, agentOptions: { provider, model } })
  handle.agent.model.select({ provider, model })
  const checkTurn = async () => {
    await handle.agent.whenIdle()
    if (fixtureError) throw fixtureError
    const events = await handle.agent.session.readEvents()
    const end = events.findLast(event => event.type === 'turn/end')
    assert.equal(end?.data.reason.kind, 'completed', 'turn did not complete, code ' + end?.data.reason?.error?.code)
    assert.equal(script.length, 0, 'main model did not continue through the scripted steps')
  }
  const assess = (decision, reason) => prompt => {
    const id = records().at(-1)?.id
    assert.ok(id && prompt.includes(id), 'main model did not receive the current review id')
    assert.ok(prompt.includes('Check the concurrency boundary.'), 'main model did not receive the advice')
    return ['advisor_feedback', { id, decision, reason }]
  }
  script.push(['consult_advisor', { reason: 'Plan a transaction with checks.' }],
    assess('partial', 'Keep validation and test contention.'), 'Proposed result with tests',
    assess('accepted', 'Added a concurrency check.'), 'Corrected answer after review')
  handle.agent.followup(user('Review a synthetic task'))
  await checkTurn()
  assert.ok(mainCalls[0].tools.includes('consult_advisor'))
  assert.ok(mainCalls[1].tools.includes('advisor_feedback'))
  assert.equal(mainCalls[1].tools.includes('consult_advisor'), false, 'reserve the last call for delivery')
  assert.equal(advisorCalls.length, 2)
  assert.ok(advisorCalls[0].hasPlan && advisorCalls.every(call => call.hasTask))
  assert.ok(advisorCalls[1].hasDraft)
  assert.deepEqual(records().map(row => [row.turn, row.trigger, row.decision, row.live]),
    [[1, 'plan', 'partial', false], [1, 'delivery', 'accepted', false]])
  assert.equal((await handle.agent.session.readEvents()).filter(event => event.type === 'turn/start').length, 1)
  assert.equal(handle.agent.model.current().model, model)
  console.log('PASS AgentLoop plan, selective adoption, delivery review, correction and shared cap in one turn')
  script.push(assess('rejected', 'No relevant concurrency here.'), 'Manual opinion evaluated')
  const manual = await service.advisorReview({ sessionId, question: 'Check an alternative' }, new AbortController().signal)
  assert.equal(manual.delivered, true)
  await checkTurn()
  assert.equal(advisorCalls.length, 3, 'a manual feedback turn must not recursively review itself')
  assert.equal(records().at(-1).id, manual.id)
  assert.equal(records().at(-1).decision, 'rejected')
  const before = records()
  await handle.dispose()
  handle = await agents.resume({ resumeSessionId: sessionId })
  assert.deepEqual(records(), before)
  assert.equal(advisorCalls.length, 3)
  assert.equal(mainCalls.length, 7)
  console.log('PASS manual feedback while idle, rejection, JSONL replay, no recursive review or model switch')
  // Exercise a pre-step injection with real failed tool events, independent
  // of both the model-initiated consultation and the delivery hook.
  const harmlessFailure = {
    name: 'fixture_failure', host: 'independent', description: 'Return a synthetic failure.',
    parameters: { type: 'object', properties: {}, required: [], additionalProperties: false },
    async execute() { throw new Error('Synthetic failure') },
  }
  ctx.get('tools').include({ get: name => name === harmlessFailure.name ? harmlessFailure : undefined, getAll: () => [harmlessFailure] })
  await fiber.update(profile({ advisorManualEnabled: false, advisorRequiredEnabled: false, advisorMaxCalls: 1 }), true)
  await assert.rejects(ctx.get('chatToolbox').advisorReview({ sessionId, question: 'Disabled' }, new AbortController().signal),
    { code: 'chatToolbox/disabled' })
  script.push(['fixture_failure', {}], ['fixture_failure', {}], assess('accepted', 'Try a different approach.'), 'Changed strategy')
  handle.agent.followup(user('Investigate a failing task'))
  await checkTurn()
  assert.equal(advisorCalls.length, 4)
  assert.ok(advisorCalls.at(-1).hasFailure)
  assert.equal(records().at(-1).trigger, 'failures')
  assert.equal(records().at(-1).decision, 'accepted')
  script.push('A simple answer')
  handle.agent.followup(user('A routine question'))
  await checkTurn()
  assert.equal(advisorCalls.length, 4, 'smart mode must skip routine replies')
  console.log('PASS smart-only recovery after two real tool failures, manual switch and routine question')
  const timeline = mount(await load('dsh-timeline'), { reportsEnabled: false })
  await timeline
  script.push(['timeline_tree', { action: 'start', title: 'Delivery checks' }], ['timeline_tasks', { tasks: [
    { id: 'read', title: 'Review inputs', status: 'done' },
    { id: 'verify', title: 'Verify active task', done: [1, 3], details: 'Unshared detail' },
    { id: 'report', title: 'Report the results' },
  ] }], assess('partial', 'Check the outstanding task.'), 'Reviewed the task plan')
  handle.agent.followup(user('Review a three-part plan'))
  await checkTurn()
  assert.equal(advisorCalls.length, 5)
  assert.ok(advisorCalls.at(-1).hasProgress)
  assert.equal(records().at(-1).trigger, 'complex')
  assert.equal(records().at(-1).decision, 'partial')
  console.log('PASS real Timeline tasks trigger smart consultation with only selected progress')
  await timeline.dispose()
  await fiber.update(profile({ advisorSmartEnabled: false, advisorRequiredEnabled: true, advisorMaxCalls: 1 }), true)
  let interrupted = false
  replyToReview = signal => {
    handle.agent.steer(user('Replace the task while checking.'))
    interrupted = signal.aborted
    return 'Obsolete opinion'
  }
  script.push('Candidate before interruption', prompt => {
    assert.ok(prompt.includes('Replace the task while checking.'))
    assert.ok(!prompt.includes('Obsolete opinion'))
    return 'Answer the new request'
  })
  handle.agent.followup(user('Review a task that will be interrupted'))
  await checkTurn()
  assert.ok(interrupted)
  assert.equal(records().length, before.length + 2)
  assert.equal(advisorCalls.length, 6)
  console.log('PASS user steering cancels in-flight delivery and suppresses late feedback')
  await fiber.update(profile({ advisorSmartEnabled: false, advisorRequiredEnabled: false,
    acceptanceEnabled: true, acceptanceEvidenceEnabled: true, acceptancePanelEnabled: true }), true)
  const command = 'node --test search.test.js'
  const outputs = ['ℹ pass 1\nℹ fail 0\n[still running after 5ms; moved to background job 1]', 'ℹ pass 1\nℹ fail 0']
  const shell = {
    name: 'pwsh', host: 'independent', description: 'Return synthetic test results without executing commands.',
    parameters: { type: 'object', properties: { command: { type: 'string' } }, required: ['command'], additionalProperties: false },
    output: { schema: { type: 'string' }, render: (_, text) => [{ type: 'text', text }] },
    async execute() { return outputs.shift() },
  }
  ctx.get('tools').include({ get: name => name === shell.name ? shell : undefined, getAll: () => [shell] })
  for (const [text, status] of [['Run ' + command, 'unavailable'], ['Continue', 'verified']]) {
    script.push(['pwsh', { command }], 'Checked')
    handle.agent.followup(user(text))
    await checkTurn()
    const report = await ctx.get('chatToolbox').acceptanceReport({ sessionId })
    assert.deepEqual(report.items.map(item => item.status), [status])
  }
  console.log('PASS real DSH tool events reject background output and verify a foreground retry')
  await fiber.dispose()
  script.push('Ordinary answer')
  handle.agent.followup(user('Continue without the plugin'))
  await checkTurn()
  assert.equal(mainCalls.at(-1).tools.some(name => name.includes('advisor')), false)
  assert.equal(advisorCalls.length, 6)
  console.log('PASS unloading removes tools and automatic hooks')
} finally {
  await handle?.dispose().catch(() => {})
  await ctx.fiber.dispose()
  assert.ok(isolated.startsWith(join(base, 'advisor-agent-')) && resolve(isolated) === isolated)
  await rm(isolated, { recursive: true, force: true })
}
