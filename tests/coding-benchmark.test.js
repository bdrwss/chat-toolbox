import './isolated-home.js'
import { readdirSync, readFileSync, writeFileSync, mkdtempSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { cases } from '../benchmarks/coding/cases/index.mjs'
import { gradeFixture } from '../benchmarks/coding/checks/index.mjs'
import { profile } from '../benchmarks/coding/profiles/index.mjs'
import { prepare } from '../benchmarks/coding/workspace.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { categories, schedule, usage, validateCase } from '../benchmarks/coding/protocol.mjs'

const sample = { files: { 'task.mjs': 'export default 1' }, prompt: 'Return two', allowed: ['task.mjs'], forbidden: ['other files'],
  timeoutMs: 10000, maxCostMicros: 50000, checks: ['public', 'hidden', 'regression'].map(kind => ({ id: kind, kind })) }
const tasks = categories.flatMap(category => Array.from({ length: 5 }, (_, i) => ({ ...sample, id: category + '-0' + (i + 1), category })))

for (const task of cases) test('benchmark controls: ' + task.id, async () => {
  const grade = repaired => gradeFixture(mkdtempSync(join(tmpdir(), 'grade-')), task.id, repaired)
  const before = await grade(false)
  const after = await grade(true)
  assert.deepEqual(before, task.checks.map(check => check.kind === 'regression'))
  assert.deepEqual(after, task.checks.map(() => true))
})

test('paired trials have fixed inputs, balanced groups and reproducible order', () => {
  assert.equal(schedule(cases, 'formal').length, 600)
  const pilot = schedule(tasks)
  assert.deepEqual(pilot, schedule(tasks.slice().reverse()))
  assert.notDeepEqual(pilot, schedule(tasks, 'pilot', 31))
  assert.equal(pilot.length, 144)
  assert.equal(schedule(tasks, 'formal').length, 600)
  for (let i = 0; i < pilot.length; i += 4) {
    const block = pilot.slice(i, i + 4)
    assert.equal(new Set(block.map(t => t.version)).size, 1)
    assert.deepEqual(block.map(t => t.group).sort(), ['A', 'B', 'G', 'H'])
  }
})

test('trial roots are independent and exclude hidden checks and parent environment', () => {
  const root = mkdtempSync(join(tmpdir(), 'bench-'))
  const trial = schedule(tasks)[0]
  const task = tasks.find(t => t.id === trial.id)
  const make = () => prepare(root, trial, task, 'fixture/reviewer')
  const a = make(), b = make()
  assert.notEqual(a.cwd, b.cwd)
  assert.notEqual(a.env.DSH_HOME, b.env.DSH_HOME)
  assert.deepEqual(readdirSync(a.cwd), ['task.mjs'])
  assert.deepEqual(a.request.checks, ['public'])
  assert.ok(Object.values(a.env).every(v => v === a.env.HOME))
  writeFileSync(join(a.cwd, 'task.mjs'), 'changed')
  assert.equal(readFileSync(join(b.cwd, 'task.mjs'), 'utf8'), sample.files['task.mjs'])
  assert.throws(() => prepare(root, trial, { ...task, prompt: 'changed' }))
  assert.equal(profile('A').plugin, null)
  assert.deepEqual(profile('B').tools, {})
  assert.equal(profile('C').tools.advisorEnabled, false)
  assert.equal(profile('G', 'fixture/reviewer').tools.codingResumeEnabled, undefined)
  assert.equal(profile('H', 'fixture/reviewer').tools.codingResumeEnabled, true)
  assert.equal(profile('I', 'fixture/reviewer').tools.advisorTriggerPolicy, 'deep')
  assert.throws(() => profile('D'))
})

test('reject unsafe tasks and inconsistent usage, preserve unknown cost', () => {
  for (const patch of [{ files: { '../escape.mjs': 'a' } }, { allowed: ['secret'] }, { timeoutMs: 0 }, { checks: sample.checks.slice(1) }]) {
    assert.throws(() => validateCase({ ...tasks[0], ...patch }))
  }
  assert.throws(() => schedule(tasks.slice(0, 5)))
  assert.throws(() => usage({ toolCalls: 1, repeatedCalls: 2 }))
  assert.equal(usage().costMicros, null)
  assert.equal(usage({ costMicros: 0 }).costMicros, 0)
  assert.ok(!Object.hasOwn(usage({ prompt: 'private' }), 'prompt'))
})
