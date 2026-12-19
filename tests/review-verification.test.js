import test from 'node:test'
import assert from 'node:assert/strict'
import { repairEvidence } from '../src/host/review-repair.js'

const row = { file: 'src/sample.js', start: 1, id: 'issue' }
const start = { type: 'user/message', seq: 2, data: { source: { kind: 'chat-toolbox/review-repair', ids: ['issue'] } } }
function pair(seq, name, args, content, isError = false) {
  return [{ type: 'tool/call', seq, data: { callId: String(seq), name, arguments: JSON.stringify(args) } },
    { type: 'tool/result', seq: seq + 1, data: { message: { toolCallId: String(seq), content, isError } } }]
}
const edit = pair(3, 'edit', { file_path: row.file }, 'ok')
const passed = 'ℹ pass 1\nℹ fail 0'
const testRun = (content = passed, command = 'node --test tests/sample.test.js') => pair(5, 'pwsh', { command }, content)
const observe = events => repairEvidence(events, row, process.cwd()).status

test('repair verification requires matching delivery, actual edit and subsequent relevant test results', () => {
  assert.equal(observe([...edit, ...testRun()]), 'requested')
  assert.equal(observe([start, ...testRun()]), 'requested')
  for (const run of [[], testRun('tests passed'), testRun(passed, 'node --test tests/other.test.js'),
    testRun(passed, 'echo passed; pnpm test'), testRun('2 passed, 1 skipped')]) {
    assert.equal(observe([start, ...edit, ...run]), 'modified')
  }
  assert.equal(observe([start, ...edit, ...testRun()]), 'verified')
  assert.equal(observe([start, ...edit, ...testRun(passed + '\n[exit code: 1]')]), 'failed')
  assert.equal(observe([start, ...edit, ...testRun(), ...pair(7, 'write', { file_path: row.file }, 'ok')]), 'modified')
})

test('review accepts the first event at the DSH cursor but never a test started before an edit settled', () => {
  assert.equal(observe([{ ...start, seq: row.start }, ...edit, ...testRun()]), 'verified')
  assert.equal(observe([{ ...start, data: { source: { kind: 'user' } } }, ...edit, ...testRun()]), 'stale')
  const [call, result] = testRun()
  assert.equal(observe([start, ...edit, call, ...pair(6, 'edit', { file_path: row.file }, 'ok'), { ...result, seq: 8 }]), 'modified')
  assert.equal(observe([start, ...edit, call, { ...result, seq: call.seq }]), 'modified')
  assert.equal(observe([start, ...edit, { type: 'session/end-seed', seq: 5, data: {} }, ...testRun()]), 'stale')
})

test('only foreground tests for the reviewed module or the full suite can verify a repair', () => {
  const command = 'node --test tests/sample.test.js'
  for (const args of [{ command, run_in_background: true }, { command, workdir: 'other' },
    ...['../sample.test.js', '/sample.test.js', 'tests/sample.extra.test.js', 'tests/sample.test.js --test-only',
      'tests/sample.test.js ../other.test.js'].map(file => ({ command: 'node --test ' + file }))]) {
    assert.equal(observe([start, ...edit, ...pair(5, 'bash', args, passed)]), 'modified', args.command)
  }
  for (const tail of ['[timed out after 5ms]', '[killed by signal: SIGTERM]', '[stopped: user]',
    '[still running after 5ms; moved to background job 1]', 'ℹ todo 1']) {
    assert.notEqual(observe([start, ...edit, ...testRun(passed + '\n' + tail)]), 'verified', tail)
  }
  assert.equal(observe([start, ...edit, ...testRun(passed, 'node --test tests/other.test.js tests/sample.test.js')]), 'verified')
  assert.equal(observe([start, ...edit, ...testRun(passed, 'pnpm test')]), 'verified')
})

test('a directory or a Python namesake cannot verify a JavaScript repair', () => {
  assert.equal(observe([start, ...edit, ...testRun(passed, 'node --test sample')]), 'modified')
  assert.equal(observe([start, ...edit, ...testRun('2 passed in 0.1s', 'pytest tests/test_sample.py')]), 'modified')
  const py = { ...row, file: 'src/sample.py' }
  const log = [start, ...pair(3, 'edit', { file_path: py.file }, 'ok')]
  assert.equal(repairEvidence([...log, ...testRun()], py, process.cwd()).status, 'modified')
  for (const file of ['test_sample.py', 'sample_test.py']) {
    const tests = testRun('2 passed in 0.1s', 'pytest tests/' + file)
    assert.equal(repairEvidence([...log, ...tests], py, process.cwd()).status, 'verified')
  }
  assert.equal(observe([start, ...edit, ...testRun(passed, 'node --test tests/sample.spec.mjs')]), 'verified')
})

test('DSH patch metadata establishes an edit and a newer failure wins over late output', () => {
  const patch = pair(3, 'apply_patch', { input: 'private' }, 'ok')
  patch[1].data.meta = { diffs: [{ path: 'other.js' }, { path: row.file }], stopped: false }
  const [call, result] = testRun()
  assert.equal(observe([start, ...patch, call, result]), 'verified')
  const failed = pair(6, 'bash', { command: 'pnpm test' }, 'failed', true)
  assert.equal(observe([start, ...patch, call, ...failed, { ...result, seq: 8 }]), 'failed')
  patch[1].data.message.isError = true
  assert.equal(observe([start, ...patch, call, result]), 'requested')
  const unconfirmed = pair(3, 'apply_patch', { path: row.file }, 'ok')
  assert.equal(observe([start, ...unconfirmed, call, result]), 'requested')
})
