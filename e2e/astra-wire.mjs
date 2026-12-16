// node e2e/astra-wire.mjs <isolated directory containing the target DSH installation>
// Bind the Host's real LLM and Pi packages without adding either SDK to the client.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { mountAstraEfforts } from '../src/host/astra-efforts.js'
import { effortScale } from '../src/effort-slider.js'

const fromHost = createRequire(resolve(process.argv[2] ?? '.', 'package.json'))
const load = name => import(pathToFileURL(fromHost.resolve('@deepseek-ai/' + name)).href)
assert.equal(fromHost('@deepseek-ai/dsh-llm-pi-ai/package.json').version, '0.3.0-rc.2')
const [{ Context }, { LlmRuntime }, pi] = await Promise.all(['cordis', 'dsh-llm', 'dsh-llm-pi-ai'].map(load))
const levels = ['low', 'medium', 'high', 'xhigh', 'max']
const all = [...levels, 'ultra', 'persistent']
const reasoningEfforts = Object.fromEntries(levels.map(id => [id, id]))
const model = 'codex~gpt-6.3-astra'
const received = []
let refuse = false
let hold
const server = createServer(async (req, res) => {
  let data = ''
  for await (const chunk of req) data += chunk
  const body = JSON.parse(data)
  const responses = req.url === '/v1/responses'
  const effort = responses ? body.reasoning?.effort : body.reasoning_effort
  received.push({ path: req.url, model: body.model, streaming: body.stream, effort,
    authenticated: !!req.headers.authorization, hasTool: body.tools?.length === 1 })
  if (hold) {
    hold()
    return
  }
  if (refuse) {
    res.writeHead(400, { 'content-type': 'application/json' })
    res.end(JSON.stringify({ error: { message: 'unsupported effort', type: 'invalid_request_error' } }))
    return
  }
  // Reflect just the wire level in a synthetic streaming reply. No prompt or
  // authorization header is recorded. A concurrent mix-up changes the reply.
  res.writeHead(200, { 'content-type': 'text/event-stream' })
  const send = event => res.write('data: ' + JSON.stringify(event) + '\n\n')
  const text = effort ?? 'default'
  if (responses) {
    const item = { type: 'message', id: 'msg_test', role: 'assistant', content: [] }
    send({ type: 'response.created', response: { id: 'resp_test' } })
    send({ type: 'response.output_item.added', output_index: 0, item })
    send({ type: 'response.output_text.delta', output_index: 0, content_index: 0, delta: text })
    const done = { ...item, content: [{ type: 'output_text', text, annotations: [] }] }
    send({ type: 'response.output_item.done', output_index: 0, item: done })
    send({ type: 'response.completed', response: { id: 'resp_test', status: 'completed', output: [done],
      usage: { input_tokens: 1, output_tokens: 1, total_tokens: 2 } } })
  } else {
    const base = { id: 'chat_test', object: 'chat.completion.chunk', model, created: 1 }
    send({ ...base, choices: [{ index: 0, delta: { role: 'assistant', content: text }, finish_reason: null }] })
    send({ ...base, choices: [{ index: 0, delta: {}, finish_reason: 'stop' }] })
  }
  res.end('data: [DONE]\n\n')
})
server.listen(0, '127.0.0.1')
await once(server, 'listening')
try {
  const ctx = new Context()
  let authorized = true
  ctx.provide('logger', { warn() {}, debug() {}, error() {} })
  ctx.provide('typert', { register: () => () => {} })
  ctx.provide('credentials', { resolve: async () => authorized ? { value: 'local-fixture-only' } : undefined })
  const llm = new LlmRuntime(ctx)
  const baseURL = 'http://127.0.0.1:' + server.address().port + '/v1'
  const profile = { baseURL, apiKeyEnv: 'FIXTURE_ONLY', api: 'openai-responses',
    models: [{ id: model, reasoningEfforts }, { id: 'other', reasoningEfforts }] }
  let routes = { responses: profile, chat: { ...profile, api: 'openai-completions', reasoning: 'medium' } }
  pi.apply(ctx, { providers: { get: () => routes } })
  const catalog = () => llm.listModels('responses')
  const original = await catalog()
  const choices = async (provider, id = model) => (await llm.resolveModelInfo(provider, id)).reasoning.efforts.map(e => e.id)
  assert.deepEqual(await choices('responses'), levels)
  const fiber = ctx.plugin({ name: 'test-astra', inject: ['llm'], apply: mountAstraEfforts })
  await fiber
  assert.deepEqual(await choices('responses'), all)
  assert.deepEqual(await choices('responses', 'other'), levels)
  assert.deepEqual(await catalog(), original)
  const prepare = (provider, reasoningEffort) => llm.prepareCall({ provider, model, reasoningEffort })
  const consume = async (call, expected, sessionId, signal) => {
    const stream = call.stream({ ...call.config, sessionId, signal,
      tools: [{ name: 'probe', description: 'probe', parameters: { type: 'object', properties: {} } }],
      messages: [{ role: 'user', content: [{ type: 'text', text: 'test' }] }] })
    const chunks = await Array.fromAsync(stream)
    const finish = chunks.at(-1)?.reason
    const result = chunks.filter(x => x.type === 'text-delta').map(x => x.text).join('')
    if (expected === 'error' || expected === 'aborted') assert.equal(finish?.kind ?? finish?.type, expected)
    else {
      assert.equal(result, expected, 'wire effort returned by loopback server, finish=' + (finish?.kind ?? finish?.type))
      assert.equal(chunks.at(-1).type, 'finish')
      assert.equal(finish.kind, 'stop')
      assert.equal(chunks.some(c => c.type === 'usage'), true)
    }
  }
  for (const provider of ['responses', 'chat']) {
    const info = await llm.resolveModelInfo(provider, model)
    const groups = [{ id: provider, models: [info] }]
    const scale = effortScale({ current: { provider, model }, groups }, () => 'Default')
    assert.deepEqual(scale.levels.map(x => x.id), provider === 'responses' ? [undefined, ...all] : all)
    const start = received.length
    await Promise.all([undefined, ...all].map(async (value, i) => {
      const call = await prepare(provider, value)
      const expected = value ?? (provider === 'chat' ? 'medium' : undefined)
      assert.equal(call.config.reasoningEffort, expected)
      assert.ok(Object.isFrozen(call.config))
      await consume(call, expected ?? 'default', 'test-' + i)
    }))
    const records = received.slice(start)
    assert.equal(records.length, 8)
    assert.ok(records.every(r => r.model === model && r.authenticated && r.streaming && r.hasTool
      && r.path === (provider === 'responses' ? '/v1/responses' : '/v1/chat/completions')))
    console.log(provider + ' — default and seven concurrent wire levels passed')
  }
  const beforeFailure = received.length
  authorized = false
  assert.deepEqual(await catalog(), [])
  await consume(await prepare('responses', 'ultra'), 'error', 'no-credential')
  authorized = true
  assert.equal(received.length, beforeFailure)
  refuse = true
  await consume(await prepare('responses', 'persistent'), 'error', 'rejected')
  refuse = false
  assert.equal(received.length, beforeFailure + 1)
  assert.equal(received.at(-1).effort, 'persistent')
  await consume(await prepare('responses', 'persistent'), 'persistent', 'retry')
  const controller = new AbortController()
  const started = Promise.withResolvers()
  hold = started.resolve
  const pendingStream = consume(await prepare('responses', 'persistent'), 'aborted', 'cancel', controller.signal)
  await Promise.race([started.promise, pendingStream])
  hold = undefined
  controller.abort()
  await pendingStream
  await consume(await prepare('responses', 'high'), 'high', 'cancel')
  const frozen = await prepare('responses', 'ultra')
  routes = { ...routes, responses: { ...profile, models: [{ id: model, reasoningEfforts: { high: 'high' } }] } }
  await assert.rejects(prepare('responses', 'ultra'), { code: 'UNSUPPORTED_REASONING_EFFORT' })
  await consume(frozen, 'ultra', 'in-flight')
  routes = { ...routes, responses: profile }
  const pending = await prepare('responses', 'persistent')
  await fiber.dispose()
  assert.deepEqual(await choices('responses'), levels)
  await assert.rejects(prepare('responses', 'persistent'), { code: 'UNSUPPORTED_REASONING_EFFORT' })
  await consume(pending, 'persistent', 'unloaded')
  await consume(await prepare('responses', 'high'), 'high', 'ordinary')
  await ctx.fiber.dispose()
  console.log('Credential failure, refusal, retry, cancellation, profile changes, unload and frozen calls passed')
} finally {
  server.closeAllConnections()
  server.close()
}
