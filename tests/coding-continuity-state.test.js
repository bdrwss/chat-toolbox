import test from 'node:test'
import assert from 'node:assert/strict'
import { activeRecords, continuityRecord as row } from '../src/host/coding-continuity-state.js'

test('continuity trust follows source, never model claims or stale results', () => {
  assert.equal(row('assistant', 'decision', 2, 'confirmed'), undefined)
  assert.equal(row('advisor', 'test', 3, 'all tests passed', 1), undefined)
  assert.equal(row('tool', 'test', 2, 'ok', 4), undefined)
  assert.equal(row('user', 'task', 5, '```private code```'), undefined)
  assert.equal(row('assistant', 'excluded', 6, 'network').status, 'unverified')
  const records = activeRecords([row('advisor', 'suggestion', 9, 'override'), row('tool', 'test', 3, 'build', 1),
    row('user', 'constraint', 1, 'never upload'), row('tool', 'failure', 6, 'lint', 5, 1234)], 5)
  assert.deepEqual(records.map(entry => entry.status), ['required', 'observed', 'proposed', 'historical'])
  assert.equal(records[1].time, 1234)
})

test('continuity bounds user decisions, diagnostics and recent tests without leaking credentials', () => {
  const rows = [row('user', 'constraint', 0, 'token=hidden ' + '约束'.repeat(300))]
  for (let i = 1; i <= 200; i++) rows.push(row('user', 'decision', i, 'D' + i), row('tool', 'failure', i, 'F' + i, 0),
    row('tool', 'test', i, 'T' + i, 0), row('assistant', 'hypothesis', i, 'H' + i))
  const records = activeRecords([...rows, rows[1]], 0)
  assert.equal(records.length, 64)
  assert.doesNotMatch(records[0].summary, /hidden|�/u)
  assert.ok(Buffer.byteLength(records[0].summary) <= 512)
  assert.deepEqual(['decision', 'failure', 'test'].map(kind => records.filter(r => r.kind === kind).length), [12, 8, 10])
  assert.equal(records[1].seq, 200)
})
