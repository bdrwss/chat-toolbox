import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { withRecall } from '../src/host/recall.js'
import { currentFindings, beginReview, issueFindings } from '../src/host/review-state.js'
import { runCodeReview, reviewFeedback } from '../src/host/code-review.js'

async function git(dir, args) {
  const { execFile } = await import('node:child_process')
  const { promisify } = await import('node:util')
  await promisify(execFile)('git', ['init', '-q'], { cwd: dir })
  await promisify(execFile)('git', ['config', 'user.email', 't@e.x'], { cwd: dir })
  await promisify(execFile)('git', ['config', 'user.name', 'T'], { cwd: dir })
  await writeFile(join(dir, 'a.txt'), 'base\n')
  await promisify(execFile)('git', ['add', 'a.txt'], { cwd: dir })
  await promisify(execFile)('git', ['commit', '-qm', 'base'], { cwd: dir })
  if (args) for (const row of args) await promisify(execFile)('git', row, { cwd: dir })
}

function collect(chunks) {
  return (async () => { let raw = ''; for await (const c of chunks) if (c.type === 'text-delta') raw += c.text; return raw })()
}
function streamOf(text) {
  return (async function* () {
    yield { type: 'block-start', blockType: 'text', index: 0 }
    yield { type: 'text-delta', index: 0, text }
    yield { type: 'block-end', index: 0, block: { type: 'text', text } }
    yield { type: 'finish', reason: { kind: 'stop' } }
  })()
}
function makeService(cwd, { disabled = false, model = '' } = {}) {
  const calls = []
  const agent = { session: { header: { cwd } }, model: { current: () => ({ provider: 'deepseek', model: 'deepseek-chat' }) } }
  return {
    calls,
    assertSessionAccess: withRecall(class {}).prototype.assertSessionAccess,
    config: { reviewEnabled: !disabled, reviewModel: model },
    lifetime: { signal: new AbortController().signal },
    ctx: {
      agents: { get: () => agent },
      workspaceRegistry: { list: () => [] },
      agentDefaultModel: { currentSelection: () => undefined },
      llm: { prepareCall: async (options) => { calls.push(options); return { config: {}, stream: () => streamOf('Review: OK') } } },
    },
  }
}

test('review checks session access before workspace lookup and rechecks before sending', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'review-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await git(dir)
  await writeFile(join(dir, 'a.txt'), 'changed\n')
  const service = makeService(undefined)
  let allowed = false
  service.ctx.remoteAccess = { allows(scope) {
    assert.deepEqual(scope, { kind: 'session', id: 's1' })
    return allowed
  } }
  service.ctx.workspaceRegistry.list = () => {
    assert.ok(allowed)
    return [{ sessionIds: ['other'], path: '.' }, { sessionIds: ['s1'], path: dir }]
  }
  const review = () => runCodeReview(service, { sessionId: 's1' }, undefined, collect)
  await assert.rejects(review(), { code: 'chatToolbox/forbidden' })
  assert.equal(service.calls.length, 0)
  allowed = true
  const prepare = service.ctx.llm.prepareCall
  service.ctx.llm.prepareCall = async () => {
    allowed = false
    return { stream: () => assert.fail('unauthorized disclosure') }
  }
  await assert.rejects(review(), { code: 'chatToolbox/forbidden' })
  allowed = true
  service.ctx.llm.prepareCall = prepare
  assert.equal((await review()).changed, true)
})

test('Host binds issues to the live agent, latest review, session, expiry and current Git diff', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'review-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await git(dir)
  await writeFile(join(dir, 'a.txt'), 'changed\n')
  const service = makeService(dir)
  service.config.reviewFindingsEnabled = true
  const finding = { file: 'a.txt', severity: 'low', category: 'correctness', title: 'Check', evidence: 'Change', impact: 'Risk', verification: 'Inspect' }
  const review = async () => (await runCodeReview(service, { sessionId: 's1' }, t.signal,
    () => JSON.stringify({ text: 'Summary', findings: [finding] }))).findings[0]
  const first = await review()
  const next = await review()
  assert.equal(first.status, 'pending')
  assert.equal(first.revision, next.revision)
  assert.notEqual(first.id, next.id)
  const lookup = (ids, id = 's1') => currentFindings(service, id, ids, t.signal)
  for (const ids of [[], ['forged'], [first.id], [next.id, next.id]]) await assert.rejects(lookup(ids), { code: 'chatToolbox/stale' })
  await assert.rejects(lookup([next.id], 's2'), { code: 'chatToolbox/stale' })
  next.title = 'forged'
  assert.equal((await lookup([next.id])).rows[0].title, 'Check')
  await writeFile(join(dir, 'a.txt'), 'different\n')
  await assert.rejects(lookup([next.id]), { code: 'chatToolbox/stale' })
  await writeFile(join(dir, 'a.txt'), 'changed\n')
  await assert.rejects(lookup([next.id]), { code: 'chatToolbox/stale' })
  const agent = service.ctx.agents.get('s1')
  const batch = beginReview(agent)
  const [expired] = issueFindings(batch, agent, 's1', dir, 'patch', [finding])
  batch.expires = 0
  await assert.rejects(lookup([expired.id]), { code: 'chatToolbox/stale' })
  for (const patch of ['[Evidence truncated]', 'Binary files a and b differ', '�']) {
    assert.deepEqual(issueFindings(beginReview(agent), agent, 's1', dir, patch, [finding]), [{ ...finding, status: 'stale' }])
  }
  assert.equal(issueFindings(batch, agent, 's1', dir, 'late', [finding])[0].id, undefined)
})

test('read-only checks reject duplicates and send only the selected patch', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'review-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await git(dir)
  await writeFile(join(dir, 'a.txt'), 'changed\n')
  await writeFile(join(dir, 'private.txt'), 'private')
  const service = makeService(dir)
  service.config.reviewFindingsEnabled = true
  const finding = { file: 'a.txt', severity: 'low', category: 'correctness', title: 'Check', evidence: 'Change', impact: 'Risk', verification: 'Inspect' }
  const result = await runCodeReview(service, { sessionId: 's1' }, t.signal, () => JSON.stringify({ text: 'Review', findings: [finding] }))
  const id = result.findings[0].id
  const request = { sessionId: 's1', ids: [id], confirmed: true, mode: 'check' }
  let sent = 0
  service.ctx.llm.prepareCall = async () => ({ stream(input) {
    sent++
    assert.deepEqual(input.tools, [])
    assert.doesNotMatch(input.messages[0].content[0].text, /private/)
    return streamOf(JSON.stringify([{ id, status: 'dismissed', reason: 'Already guarded' }]))
  } })
  const check = () => reviewFeedback(service, request, t.signal, collect)
  await assert.rejects(check(), { code: 'chatToolbox/disabled' })
  service.config.reviewFeedbackEnabled = true
  const outcomes = await Promise.allSettled([check(), check()])
  assert.equal(outcomes.find(x => x.value)?.value.assessments[0].status, 'dismissed')
  assert.equal(outcomes.find(x => x.reason)?.reason.code, 'chatToolbox/duplicate')
  await assert.rejects(check(), { code: 'chatToolbox/duplicate' })
  assert.equal(sent, 1)
})

test('explicit repair is single-use and verification follows real file revisions and later test events', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'review-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await git(dir)
  const write = text => writeFile(join(dir, 'a.txt'), text)
  await write('broken')
  const service = makeService(dir)
  Object.assign(service.config, { reviewFindingsEnabled: true, reviewFeedbackEnabled: true })
  const events = []
  const agent = service.ctx.agents.get('s1')
  Object.assign(agent.session, { id: 's1', seq: 0, readEvents: async () => events })
  const add = (type, data) => events.push({ type, data, seq: agent.session.seq++ })
  agent.steer = message => add('user/message', message)
  const finding = { file: 'a.txt', severity: 'high', category: 'correctness', title: 'Check', evidence: 'Change', impact: 'Risk', verification: 'Inspect' }
  const result = await runCodeReview(service, { sessionId: 's1' }, t.signal, () => JSON.stringify({ text: 'Review', findings: [finding] }))
  const id = result.findings[0].id
  const action = async (mode, confirmed = true) => (await reviewFeedback(service, { sessionId: 's1', ids: [id], confirmed, mode }, t.signal,
    () => JSON.stringify([{ id, status: 'confirmed', reason: 'Mismatch' }]))).assessments[0].status
  await assert.rejects(action('repair'), { code: 'chatToolbox/disabled' })
  service.config.reviewRepairEnabled = true
  await assert.rejects(action('repair'), { code: 'chatToolbox/duplicate' })
  assert.equal(await action('check'), 'confirmed')
  await assert.rejects(action('repair', false), { code: 'chatToolbox/bad-request' })
  assert.equal(await action('repair'), 'requested')
  await assert.rejects(action('repair'), { code: 'chatToolbox/duplicate' })
  assert.equal(events.length, 1)
  await assert.rejects(action('verify'), { code: 'chatToolbox/disabled' })
  service.config.reviewVerificationEnabled = true
  function tool(name, args, content, isError = false) {
    const callId = String(events.length)
    add('tool/call', { callId, name, arguments: JSON.stringify(args) })
    add('tool/result', { message: { toolCallId: callId, content, isError } })
  }
  tool('edit', { file_path: 'a.txt' }, 'ok')
  await writeFile(join(dir, 'other.txt'), 'unrelated')
  assert.equal(await action('verify'), 'requested')
  await write('fixed')
  const command = { command: 'pnpm test' }
  tool('pwsh', command, 'pass 1\nfail 0')
  assert.equal(await action('verify'), 'modified')
  assert.equal(await action('verify'), 'modified')
  tool('pwsh', command, '[exit code: 1]', true)
  assert.equal(await action('verify'), 'failed')
  tool('pwsh', command, 'pass 1\nfail 0')
  assert.equal(await action('verify'), 'verified')
  await write('new change')
  assert.equal(await action('verify'), 'modified')
  await write('broken')
  assert.equal(await action('verify'), 'requested')
  await assert.rejects(action('recheck'), { code: 'chatToolbox/disabled' })
  service.config.reviewRecheckEnabled = true
  await assert.rejects(action('recheck'), { code: 'chatToolbox/stale' })
  await write('fixed again')
  assert.equal(await action('verify'), 'modified')
  tool('pwsh', command, 'pass 2\nfail 0')
  assert.equal(await action('verify'), 'verified')
  const calls = service.calls.length
  tool('pwsh', command, '[exit code: 1]', true)
  await assert.rejects(action('recheck'), { code: 'chatToolbox/stale' })
  assert.equal(service.calls.length, calls)
  assert.equal(await action('verify'), 'failed')
  tool('pwsh', command, 'pass 2\nfail 0')
  assert.equal(await action('verify'), 'verified')
  const checks = await Promise.allSettled([action('recheck'), action('recheck')])
  assert.equal(checks.filter(x => x.value === 'rechecked').length, 1)
  assert.equal(checks.filter(x => x.reason?.code === 'chatToolbox/duplicate').length, 1)
  await assert.rejects(action('repair'), { code: 'chatToolbox/stale' })
  assert.equal(events.filter(e => e.type === 'user/message').length, 1)
})

test('codeReview reviews uncommitted changes read-only and returns the route', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'review-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await git(dir)
  await writeFile(join(dir, 'a.txt'), 'changed\n')
  const service = makeService(dir)
  const result = await runCodeReview(service, { sessionId: 's1' }, new AbortController().signal, collect)
  assert.equal(result.changed, true)
  assert.match(result.text, /Review: OK/)
  assert.equal(result.provider, 'deepseek')
  assert.equal(service.calls.length, 1)
})

test('codeReview returns no-changes without calling the model', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'review-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await git(dir)
  const service = makeService(dir)
  const result = await runCodeReview(service, { sessionId: 's1' }, new AbortController().signal, collect)
  assert.equal(result.changed, false)
  assert.match(result.text, /No uncommitted changes/)
  assert.equal(service.calls.length, 0)
})

test('codeReview honours the saved review model and refuses disabled/no-workspace', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'review-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await git(dir)
  await writeFile(join(dir, 'a.txt'), 'changed\n')
  const service = makeService(dir, { model: 'custom/reviewer' })
  const result = await runCodeReview(service, { sessionId: 's1' }, new AbortController().signal, collect)
  assert.equal(result.provider, 'custom')
  assert.equal(result.model, 'reviewer')
  const disabled = makeService(dir, { disabled: true })
  await assert.rejects(runCodeReview(disabled, { sessionId: 's1' }, new AbortController().signal, collect),
    error => error.code === 'chatToolbox/disabled')
  const noWs = makeService(undefined)
  await assert.rejects(runCodeReview(noWs, { sessionId: 's1' }, new AbortController().signal, collect),
    error => error.code === 'chatToolbox/no-workspace')
})
