import test from 'node:test'
import assert from 'node:assert/strict'
import { acceptanceSnapshot } from '../src/host/acceptance-evidence.js'
import { beginReview, issueFindings, reviewReferences } from '../src/host/review-state.js'

const file = 'tests/search.test.js'
const cwd = process.cwd()
const request = { seq: 1, type: 'user/message', data: { source: { kind: 'user' }, content: [{ type: 'text',
  text: `修改 src/search.js；运行 node --test ${file}；禁止修改 src/other.js；运行 ${file} 并确保接口兼容` }] } }
function pair(seq, name, args, content = 'pass 3\nfail 0', isError = false) {
  const callId = String(seq)
  return [{ seq, type: 'tool/call', data: { callId, name, arguments: JSON.stringify(args) } },
    { seq: seq + 1, type: 'tool/result', data: { message: { toolCallId: callId, isError, content } } }]
}
const edit = (seq, path) => pair(seq, 'edit', { file_path: path })
const run = (seq, command = `node --test ${file}`, ...rest) => pair(seq, 'pwsh', { command }, ...rest)
const snapshot = events => acceptanceSnapshot('s', [request, ...events], { evidence: true, cwd })

test('only an explicit scoped test is verified and new edits invalidate it selectively', () => {
  const events = [...edit(2, 'src/search.js'), ...run(4), ...edit(6, 'src/other.js')]
  assert.deepEqual(snapshot(events).map(r => r.status), ['modified', 'verified', 'uncertain', 'pending'])
  assert.equal(snapshot([...events, ...edit(8, file)])[1].status, 'modified')
  assert.equal(snapshot([...events, ...edit(8, 'src/search.js')])[1].status, 'modified')
  assert.equal(snapshot([...events, ...run(8, undefined, 'error', true)])[1].status, 'failed')
  assert.equal(snapshot(run(2, undefined, 'skipped 1\npass 1\nfail 0'))[1].status, 'unavailable')
  assert.equal(acceptanceSnapshot('s', [request, ...events])[1].status, 'pending')
})

test('fork resets inherited goals, requirements and passing tests before replaying new requests', () => {
  const inherited = [{ type: 'goal/change', seq: 2, data: { goal: { phase: 'active', id: 'parent' } } },
    ...run(3), { type: 'session/end-seed', seq: 5, data: {} }]
  assert.deepEqual(snapshot(inherited), [])
  const rows = snapshot([...inherited, { ...request, seq: 6 }])
  assert.equal(rows[1].source.seq, 6)
  assert.equal(rows[1].status, 'pending')
  assert.deepEqual(rows[1].evidence, [])
})

test('generic, unpaired and chained results cannot verify requirements', () => {
  for (const events of [run(2, 'pnpm test'), run(2, `node --test ${file} && echo ok`), run(2).slice(1),
    run(2, 'node --test tests/other.test.js')]) {
    assert.equal(snapshot(events)[1].status, 'pending')
  }
})

test('verification needs a complete result for the requested runner in the same step', () => {
  for (const text of ['example: 3 passed, actual result unavailable', 'pass 1\nfail 0\ntodo 2',
    'pass 1\nfail 0\n[output truncated; full output: (unavailable)]', 'pass 1\nfail 0\n[timed out after 5ms]',
    'pass 1\nfail 0\n[still running after 5ms; moved to background job 1]', '1 passed in 0.02s',
    'ℹ tests 3\nℹ pass 1\nℹ fail 0', 'tests 0\npass 1\nfail 0']) {
    assert.equal(snapshot(run(2, undefined, text))[1].status, 'unavailable', text)
  }
  const [call, result] = run(2)
  call.data.step = 1
  result.data.step = 2
  assert.equal(snapshot([call, result])[1].status, 'pending')
  assert.equal(snapshot(run(2, 'pytest ' + file, '1 passed in 0.02s'))[1].status, 'pending')
  const interrupted = run(2)
  for (const meta of [{ kind: 'background' }, { stdout: { truncated: true } }, { exitCode: 0, timedOut: true }]) {
    interrupted[1].data.meta = meta
    assert.equal(snapshot(interrupted)[1].status, 'unavailable')
  }
  const retried = run(4, undefined, [{ type: 'text', text: '# pass 3\r\n# fail 0\r\n# skipped 0\r\n# todo 0' }])
  assert.equal(snapshot([...interrupted, ...retried])[1].status, 'verified')
})

test('Python summaries must be complete and expire on matching source edits', () => {
  const command = 'python -m pytest tests/test_search.py'
  const events = [{ ...request, data: { ...request.data, content: [{ type: 'text', text: '运行 ' + command }] } }]
  const status = () => acceptanceSnapshot('s', events, { cwd, evidence: true })[0].status
  events.push(...run(2, command, '2 passed, 1 xfailed in 0.12s'))
  assert.equal(status(), 'unavailable')
  events.push(...run(4, command, '=== 3 passed, 1 warning in 0.12s ==='))
  assert.equal(status(), 'verified')
  events.push(...edit(6, 'src/search.js'))
  assert.equal(status(), 'verified')
  events.push(...edit(8, 'src/search.py'))
  assert.equal(status(), 'modified')
})

test('a new background run supersedes the earlier pass until a foreground retry completes', () => {
  const events = [...run(2), ...pair(4, 'pwsh', { command: 'node --test ' + file, run_in_background: true })]
  assert.equal(snapshot(events)[1].status, 'unavailable')
  assert.equal(snapshot([...events, ...run(6)])[1].status, 'verified')
})

test('a root test file is verified and only confirmed patch paths invalidate it', () => {
  const command = 'node --test search.test.js'
  const events = [{ ...request, data: { ...request.data, content: [{ type: 'text', text: '运行 ' + command }] } }, ...run(2, command)]
  const status = () => acceptanceSnapshot('s', events, { cwd, evidence: true })[0].status
  assert.equal(status(), 'verified')
  const patch = (seq, paths) => {
    const [call, result] = pair(seq, 'apply_patch', { input: 'private' }, 'ok')
    result.data.meta = { stopped: false, diffs: paths.map(path => ({ path, oldText: 'private', newText: 'changed' })) }
    events.push(call, result)
  }
  patch(4, ['src/other.js', '../src/search.js'])
  assert.equal(status(), 'verified')
  patch(6, ['src/other.js', 'src/search.js', 'src/search.js'])
  assert.equal(status(), 'modified')
  events.push(...run(8, command))
  assert.equal(status(), 'verified')
  assert.doesNotMatch(JSON.stringify(acceptanceSnapshot('s', events, { cwd, evidence: true })), /private|changed/)
})

test('late or ambiguous results cannot turn a newer failure into a pass', () => {
  const [call, result] = run(2)
  assert.equal(snapshot([call, ...run(3, undefined, 'failed', true), { ...result, seq: 5 }])[1].status, 'failed')
  assert.equal(snapshot([call, { ...call, seq: 3 }, { ...result, seq: 4 }])[1].status, 'pending')
  assert.equal(snapshot([{ ...call, data: { ...call.data, arguments: '{' } }, result])[1].status, 'pending')
  assert.equal(snapshot([call, { ...result, data: { ...result.data, meta: { exitCode: 2 } } }])[1].status, 'failed')
})

test('an edit that completes after the test invalidates it even if a second edit finished first', () => {
  const [call, result] = edit(2, 'src/search.js')
  const events = [call, ...edit(3, 'src/search.js'), ...run(5), { ...result, seq: 7 }]
  assert.equal(snapshot(events)[1].status, 'modified')
  assert.equal(snapshot([...events, ...run(8)])[1].status, 'verified')
})

test('review references are limited to this agent, revision sequence and workspace and never prove completion', () => {
  const agent = { session: { seq: 3 } }
  issueFindings(beginReview(agent), agent, 's', cwd, 'patch', [{ file: 'src/search.js', title: 'private' }])
  const reviews = reviewReferences(agent, 's', cwd)
  const [item] = acceptanceSnapshot('s', [request, ...edit(2, 'src/search.js')], { evidence: true, cwd, reviews })
  assert.equal(item.status, 'modified')
  assert.deepEqual(item.evidence, [{ kind: 'edit', seq: 3 }, { kind: 'review', seq: 3 }])
  assert.deepEqual(reviewReferences(agent, 'fork', cwd), [])
  agent.session.seq = 1
  assert.deepEqual(reviewReferences(agent, 's', cwd), [])
})
