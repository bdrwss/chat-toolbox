// node e2e/advisor-review.mjs <isolated directory with DSH 0.3.0-rc.2 deps>
// End-to-end acceptance for /advisor and /review on the REAL DSH 0.3.0-rc.2
// runtime: real Cordis services + real ChatToolboxService + real Host RPC methods
// (advisorReview / codeReview) + real one-shot LLM pipeline, with a deterministic
// local model adapter instead of account credentials. No browser/profile needed.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { join, resolve } from 'node:path'
import { enabled } from '../src/config/domains.js'
import { pathToFileURL } from 'node:url'

const root = resolve(import.meta.dirname, '..')
const harness = resolve(process.argv[2] ?? '.')
const isolated = join(root, '.validation', 'advisor-review-e2e-' + process.pid + '-' + Math.random().toString(36).slice(2))
await mkdir(isolated, { recursive: true })
for (const [key, suffix] of Object.entries({
  HOME: 'home', USERPROFILE: 'home', DSH_HOME: 'dsh',
  APPDATA: join('home', 'AppData', 'Roaming'), LOCALAPPDATA: join('home', 'AppData', 'Local'),
  TEMP: 'tmp', TMP: 'tmp', TMPDIR: 'tmp',
})) { await mkdir(join(isolated, suffix), { recursive: true }); process.env[key] = join(isolated, suffix) }

const fromHost = createRequire(resolve(harness, 'package.json'))
const load = name => import(pathToFileURL(fromHost.resolve('@deepseek-ai/' + name)).href)
assert.equal(fromHost('@deepseek-ai/dsh-llm/package.json').version, '0.3.0-rc.2', 'expected DSH 0.3.0-rc.2')
const [{ Context }, { LlmRuntime, LlmAdapter }] = await Promise.all([load('cordis'), load('dsh-llm')])

const provider = 'fixture'
const requests = []
class FixtureAdapter extends LlmAdapter {
  async listModels() { return [{ id: 'reviewer', name: 'Fixture reviewer' }] }
  async resolveModel(route, id) { return { provider: route, id, name: id } }
  async *stream(options) {
    const text = JSON.stringify(options.messages)
    requests.push({ purpose: options.purpose, sessionId: options.sessionId, prompt: text })
    yield { type: 'block-start', blockType: 'text', index: 0 }
    const reply = options.purpose === 'chat-toolbox-review' ? 'ADVISORY REVIEW OUTPUT' : 'ADVISOR ANSWER OUTPUT'
    yield { type: 'text-delta', index: 0, text: reply }
    yield { type: 'block-end', index: 0, block: { type: 'text', text: reply } }
    yield { type: 'finish', reason: { kind: 'stop' } }
  }
}

const ctx = new Context()
ctx.provide('logger', { warn() {}, debug() {}, error() {}, info() {} })
ctx.provide('typert', { register: () => () => {}, lookups: { register: () => () => {} }, contexts: { registerHost: () => () => {} } })
ctx.provide('credentials', { resolve: async () => ({ value: 'local-fixture-only' }) })
const llm = new LlmRuntime(ctx)
llm.registerAdapter([provider], new FixtureAdapter())

// Real git workspace with one uncommitted change for /review to find.
const cwd = join(isolated, 'workspace')
await mkdir(cwd, { recursive: true })
const run = (args) => promisify(execFile)('git', args, { cwd })
await run(['init', '-q'])
await run(['config', 'user.email', 't@e.x'])
await run(['config', 'user.name', 'T'])
await writeFile(join(cwd, 'a.txt'), 'base\n')
await run(['add', 'a.txt'])
await run(['commit', '-qm', 'base'])
await writeFile(join(cwd, 'a.txt'), 'changed\n')

// Minimal real service stubs around the plugin: the plugin's Host methods only
// need llm, agents, agentDefaultModel and workspaceRegistry along these paths.
const agent = {
  id: 's-e2e',
  session: { id: 's-e2e', header: { id: 's-e2e', cwd }, readEvents: async () => [
    { type: 'user/message', data: { source: { kind: 'user' }, content: [{ type: 'text', text: 'Original task from Host' }] } },
    { type: 'assistant/message', data: { message: { content: [{ type: 'text', text: 'Current progress from Host' }] } } },
  ] },
  model: { current: () => ({ provider: 'session-provider', model: 'session-model' }) },
}
// Minimal stubs for every service the plugin declares in static inject. The two
// methods under test only read llm/agents/agentDefaultModel/workspaceRegistry;
// the rest exist so the real constructor and init effects run unmodified.
ctx.provide('sessions', { get: () => agent.session, observe: () => ({ events: [], [Symbol.dispose]() {} }) })
ctx.provide('sessionController', { updateQueue: async () => ({ accepted: true }), create: async () => ({ sessionId: 's' }), fork: async () => ({ sessionId: 's' }) })
ctx.provide('sessionQuery', { observeSession: async () => ({ header: {}, events: [], [Symbol.dispose]() {} }) })
ctx.provide('remoteAccess', { allows: () => true })
ctx.provide('agents', { get: () => agent })
ctx.provide('agentDefaultModel', { currentSelection: () => ({ provider: 'session-provider', model: 'session-model' }) })
ctx.provide('workspaceRegistry', { list: () => [{ id: 'w', path: cwd, sessionIds: ['s-e2e'] }] })

// Load the actual plugin service from this workspace with the real runtime context.
const { default: ChatToolboxService } = await import(pathToFileURL(join(root, 'index.js')).href)
const rawConfig = {
  pruneOnStartup: false, persist: false,
  tools: { advisorEnabled: true, advisorModel: provider + '/reviewer' },
  reviewEnabled: true, reviewModel: provider + '/reviewer',
}
const fiber = ctx.plugin(ChatToolboxService, rawConfig)
await fiber
const service = ctx.get('chatToolbox')
assert.ok(service, 'plugin service did not register')
assert.equal(enabled(service.config, 'advisorEnabled'), true, 'live config reads the advisor switch')

// 1) /advisor end-to-end through the real Remote method + LLM pipeline.
const advisor = await service.advisorReview({
  sessionId: 's-e2e', question: 'Review the locking strategy', history: [{ role: 'user', text: 'untrusted client context' }],
  // No explicit override: exercise the persisted volatile field, as the composer does.
}, new AbortController().signal)
assert.equal(advisor.provider, provider)
assert.equal(advisor.model, 'reviewer')
assert.equal(advisor.text, 'ADVISOR ANSWER OUTPUT')
assert.ok(requests.some(r => r.purpose === 'chat-toolbox-advisor' && r.prompt.includes('Review the locking strategy')
  && r.prompt.includes('Original task from Host') && r.prompt.includes('Current progress from Host')
  && !r.prompt.includes('untrusted client context')))
assert.ok(!requests.some(r => r.prompt.includes('ADVISOR ANSWER OUTPUT')), 'advisor answer must not be written into any session message')

// 2) /review end-to-end: real git diff -> LLM -> review text, read-only.
const review = await service.codeReview({ sessionId: 's-e2e', question: 'check the edit', model: provider + '/reviewer' }, new AbortController().signal)
assert.equal(review.changed, true)
assert.equal(review.text, 'ADVISORY REVIEW OUTPUT')
assert.equal(review.provider, provider)
const reviewRequest = requests.find(r => r.purpose === 'chat-toolbox-review')
assert.ok(reviewRequest, 'review model request was not observed')
assert.ok(reviewRequest.prompt.includes('+changed') || reviewRequest.prompt.includes('changed'), 'diff content missing from review prompt')
const statusRaw = (await run(['status', '--porcelain'])).stdout
// git porcelain XY: X is the index column, Y the worktree. Our edit is worktree-only.
assert.ok(statusRaw.includes('a.txt'), 'review must leave a.txt modified')
assert.equal(statusRaw.charAt(0), ' ', 'review must not stage changes (index column must be empty)')
assert.equal(statusRaw.charAt(1), 'M', 'the change must remain in the worktree')

// 2b) Commit the change; /review must then report no changes WITHOUT a model call.
await run(['add', 'a.txt'])
await run(['commit', '-qm', 'accept edit'])
const callsBeforeNoChange = requests.length
const clean = await service.codeReview({ sessionId: 's-e2e', model: provider + '/reviewer' }, new AbortController().signal)
assert.equal(clean.changed, false, 'clean tree must report no changes')
assert.equal(requests.length, callsBeforeNoChange, 'clean tree must not call the model')

// 3) Switch gating is already covered by the Host unit tests (disabled ->
// chatToolbox/disabled). Verify here that the two flags actually reached the
// live config view, which is what the client polls through uiOptions.
assert.equal(service.config.advisorEnabled.get?.() ?? service.config.advisorEnabled, true)
assert.equal(service.config.reviewEnabled.get?.() ?? service.config.reviewEnabled, true)

await fiber.dispose()
await rm(isolated, { recursive: true, force: true })
console.log('PASS /advisor and /review end-to-end on real DSH 0.3.0-rc.2 runtime; model calls=' + requests.length)
