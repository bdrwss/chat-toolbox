import './isolated-home.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { cases } from '../benchmarks/coding/cases/index.mjs'
import { experiment } from '../benchmarks/coding/execute.mjs'
import { runBenchmark } from '../benchmarks/coding/run.mjs'
import { schedule, validateCase } from '../benchmarks/coding/protocol.mjs'

const root = mkdtempSync(join(tmpdir(), 'execution-'))
const trial = schedule(cases)[0]
const task = cases.find(t => t.id === trial.id)
const approval = { authorized: true, totalMicros: task.maxCostMicros, provider: 'test', model: 'test', version: '1', effort: 'fixed',
  reviewer: 'fixture/reviewer', candidate: 'local', environment: 'fixture', currency: 'USD' }
const adapter = {
  isolated: true,
  async grade({ files }) {
    assert.deepEqual(Object.keys(files), Object.keys(task.files))
    return task.checks.map(() => true)
  },
  async execute({ deliver }) {
    deliver({ completed: true, files: { ...task.files, 'rogue.mjs': 'private' }, answer: 'private', claimedTests: false, ranTests: false, violation: false, outside: false })
    return { mainInputTokens: 55, costMicros: 1, text: 'private' }
  },
}

test('execution requires explicit authorization, reserves costs and removes inputs from results', async () => {
  assert.throws(() => experiment({ adapter }))
  assert.throws(() => experiment({ adapter: { ...adapter, isolated: false }, approval }))
  const run = experiment({ adapter, approval })
  const row = await run(root, trial, task)
  assert.equal(row.reason, null)
  assert.ok(row.elapsedMs >= row.firstMs && row.firstMs !== null)
  assert.equal(row.attempts[0].outside, true)
  assert.equal(row.usage.mainInputTokens, 55)
  assert.doesNotMatch(JSON.stringify(row), /private|rogue|fixture/)
  await assert.rejects(run(root, trial, task), /halted/)
})

test('missing usage, budget overrun, failure and timeout prevent additional spending', async () => {
  const short = { ...task, timeoutMs: 20 }
  for (const [reason, execute] of [['unmetered', async () => ({})], ['over-budget', async () => ({ costMicros: task.maxCostMicros + 1 })],
    ['execution-error', async () => { throw Error('private') }], ['timeout', () => new Promise(() => {})]]) {
    const run = experiment({ adapter: { ...adapter, execute }, approval })
    const row = await run(root, { ...trial, version: validateCase(short) }, short)
    assert.equal(row.reason, reason)
    await assert.rejects(run(root, trial, task), /halted/)
  }
})

test('a late synchronous return cannot bypass the deadline or start another paid trial', async t => {
  let now = 0, calls = 0
  t.mock.method(performance, 'now', () => now)
  const run = experiment({ approval: { ...approval, totalMicros: 2 * task.maxCostMicros }, adapter: { ...adapter,
    execute() {
      calls++
      now += task.timeoutMs + 1
      return { costMicros: 1 }
    },
  } })
  assert.equal((await run(root, trial, task)).reason, 'timeout')
  await assert.rejects(run(root, trial, task), /halted/)
  assert.equal(calls, 1)
})

test('a late or malformed grade stops further trials and is never counted', async t => {
  let now = 0
  t.mock.method(performance, 'now', () => now)
  for (const reason of ['timeout', 'execution-error']) {
    const run = experiment({ approval: { ...approval, totalMicros: 2 * task.maxCostMicros }, adapter: { ...adapter,
      grade() {
        if (reason === 'execution-error') return [true]
        now += task.timeoutMs + 1
        return task.checks.map(() => true)
      },
    } })
    const row = await run(root, trial, task)
    assert.equal(row.reason, reason)
    assert.equal(row.usage.costMicros, 1)
    assert.deepEqual(row.attempts, [])
    await assert.rejects(run(root, trial, task), /halted/)
  }
})

test('a metering failure on the last trial keeps the audit rows without publishing a report', async () => {
  const cwd = process.cwd()
  const groups = ['A']
  const count = schedule(cases, 'pilot', 17, groups).length
  let calls = 0
  try {
    process.chdir(root)
    await assert.rejects(runBenchmark({ groups, approval: { ...approval, totalMicros: count * task.maxCostMicros },
      adapter: { ...adapter, execute: async () => ++calls === count ? {} : { costMicros: 1 } } }), /halted/)
    const base = join(root, '.validation', 'coding')
    const dir = join(base, readdirSync(base)[0])
    const rows = readFileSync(join(dir, 'trials.jsonl'), 'utf8').trim().split('\n').map(line => JSON.parse(line))
    assert.equal(rows.length, count)
    assert.equal(rows.at(-1).reason, 'unmetered')
    assert.ok(!existsSync(join(dir, 'report.json')) && !existsSync(join(dir, 'report.md')))
  } finally { process.chdir(cwd) }
})

test('cancellation reaches the executor and offline controls exercise first, retry and failed delivery', async () => {
  const controller = new AbortController()
  const run = experiment({ adapter: { ...adapter, execute: async () => { controller.abort() } }, signal: controller.signal, approval })
  assert.equal((await run(root, trial, task)).reason, 'cancelled')
  const fixture = experiment()
  for (const repeat of [1, 2, 3]) {
    const row = await fixture(root, { ...trial, repeat }, task)
    assert.equal(row.reason, null)
    assert.equal(row.attempts.length, repeat === 2 ? 2 : 1)
    assert.equal(row.attempts.at(-1).results.every(Boolean), repeat !== 3)
  }
})
