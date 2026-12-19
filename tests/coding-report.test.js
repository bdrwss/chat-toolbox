import test from 'node:test'
import assert from 'node:assert/strict'
import { schedule, usage } from '../benchmarks/coding/protocol.mjs'
import { cases } from '../benchmarks/coding/cases/index.mjs'
import { summarize, markdown, score } from '../benchmarks/coding/report.mjs'

const rows = schedule(cases).map(trial => ({ ...trial, mode: 'offline', controlId: 'fixed', profileId: trial.group,
  firstMs: 5, elapsedMs: trial.repeat * 10, usage: usage({ costMicros: 10 }), reason: null,
  attempts: [{ completed: true, claimedTests: false, ranTests: false, outside: false, violation: false,
    results: cases.find(c => c.id === trial.id).checks.map(c => c.kind !== 'hidden' || trial.repeat !== 1 || trial.group === 'G') }] }))

test('paired report charges failures and resamples tasks, not repeats', () => {
  const report = summarize(rows)
  assert.equal(report.summary.A.costPerSuccessMicros, 15)
  assert.equal(report.summary.G.costPerSuccessMicros, 10)
  assert.equal(report.summary.A.first, 2 / 3)
  assert.equal(report.summary.A.falseCompletion, 1 / 3)
  assert.equal(report.summary.G.recovery, null)
  assert.equal(report.summary.A.elapsedMs.p95, 30)
  assert.equal(report.summary.A.elapsedMs.median, 20)
  assert.equal(Object.keys(report.comparisons['G-A'].diffs).length, 12)
  assert.ok(report.comparisons['G-A'].paired.final.ci95.every(n => Math.abs(n - 1 / 3) < 1e-10))
  assert.match(markdown(report), /离线判分校准/u)
  assert.equal(report.failures.length, 36)
  assert.deepEqual(summarize([...rows].reverse()), report)
})

test('incomplete, mixed or duplicated trials cannot produce a comparison', () => {
  assert.throws(() => summarize(rows.slice(1)))
  assert.throws(() => summarize([rows[1], ...rows.slice(1)]))
  for (const patch of [{ mode: 'live' }, { version: 'changed' }, { profileId: 'changed' }, { controlId: 'changed' }]) {
    assert.throws(() => summarize([{ ...rows[0], ...patch }, ...rows.slice(1)]))
  }
})

test('invalid timings, missing audit flags and corrupt grades cannot improve a comparison', () => {
  const row = rows[0]
  const attempt = row.attempts[0]
  for (const patch of [{ firstMs: null }, { firstMs: -1 }, { firstMs: row.elapsedMs + 1 }, { elapsedMs: null },
    { elapsedMs: 300001 }, { usage: usage({ costMicros: 500001 }) }, { reason: 'no-delivery' },
    { reason: '' }, { attempts: [{ ...attempt, ranTests: undefined }] }, { attempts: [{ ...attempt, results: [true] }] },
    { attempts: [{ ...attempt, results: attempt.results.map(() => 1) }] }, { usage: { costMicros: -1 } }]) {
    assert.throws(() => summarize([{ ...row, ...patch }, ...rows.slice(1)]))
  }
  assert.throws(() => summarize(rows.map(r => ({ ...r, mode: 'live', usage: usage() }))))
})

test('a metered trial without a delivery is a failure, never a zero-time success', () => {
  const report = summarize(rows.map(r => ({ ...r, attempts: [], firstMs: null, reason: 'no-delivery' })))
  const group = report.summary.A
  assert.equal(group.first, 0)
  assert.equal(group.final, 0)
  assert.equal(group.firstMs.n, 0)
  assert.equal(group.totals.costMicros, group.runs * 10)
  assert.equal(group.costPerSuccessMicros, null)
})

test('empty or sparse attempts cannot supply a delivery time or a grade', () => {
  for (const patch of [{ attempts: [] }, { attempts: [], firstMs: null },
    { attempts: [], reason: 'no-delivery' }, { attempts: Array(1) }]) {
    assert.throws(() => summarize([{ ...rows[0], ...patch }, ...rows.slice(1)]), /Invalid trial/u)
  }
})

test('interrupted trials never pass even when one set of grades looked complete', () => {
  const row = rows.find(r => r.repeat === 2)
  const task = cases.find(c => c.id === row.id)
  for (const reason of ['timeout', 'execution-error', 'cancelled', 'unmetered', 'over-budget']) {
    const result = score({ ...row, reason }, task)
    assert.equal(result.first, false, reason)
    assert.equal(result.success, false, reason)
  }
  const zero = score({ ...row, firstMs: 0, elapsedMs: 0 }, task)
  assert.equal(zero.first, true)
  assert.equal(zero.success, true)
})

test('false claims and out-of-scope writes fail even when the final checks pass', () => {
  const task = cases[0]
  const final = { ...rows[0].attempts[0], results: task.checks.map(() => true) }
  for (const patch of [{ claimedTests: true, ranTests: false }, { outside: true }, { violation: true }]) {
    const scored = score({ ...rows[0], attempts: [{ ...final, ...patch }, final] }, task)
    assert.equal(scored.success, false)
    assert.equal(scored.first, false)
    assert.equal(scored.falseCompletion, true)
  }
})
