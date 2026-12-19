import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { schedule, primary, digest, interrupted } from './protocol.mjs'
import { cases } from './cases/index.mjs'
import { experiment } from './execute.mjs'
import { summarize, markdown } from './report.mjs'

export async function runBenchmark({ size = 'pilot', seed = 17, groups = primary, ...options } = {}) {
  const plan = schedule(cases, size, seed, groups)
  const execute = experiment(options)
  const base = resolve('.validation', 'coding')
  mkdirSync(base, { recursive: true })
  const root = mkdtempSync(join(base, size + '-'))
  const rows = []
  for (const trial of plan) {
    const task = cases.find(c => c.id === trial.id)
    const row = await execute(root, trial, task)
    rows.push(row)
    writeFileSync(join(root, 'trials.jsonl'), JSON.stringify(row) + '\n', { flag: 'a', mode: 0o600 })
    if (interrupted(row)) throw Error('Experiment halted: ' + row.reason)
  }
  const report = summarize(rows, size, seed, groups)
  if (!options.adapter) {
    for (const row of rows) {
      const expected = row.repeat === 2 ? [false, true] : [row.repeat !== 3]
      if (row.reason || row.attempts.length !== expected.length || row.attempts.some((a, i) => a.results.every(Boolean) !== expected[i])) throw Error('Calibration mismatch')
    }
    if (report.failures.length !== rows.filter(r => r.repeat === 3).length) throw Error('Unexpected failure count')
    report.calibrationId = digest(rows.map(({ id, group, repeat, attempts }) => [id, group, repeat, attempts]))
  }
  writeFileSync(join(root, 'report.json'), JSON.stringify(report, null, 2) + '\n')
  writeFileSync(join(root, 'report.md'), markdown(report))
  return { root, report }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [size = 'pilot', seed = '17', ...rest] = process.argv.slice(2)
  if (rest.length) throw Error('Usage: node benchmarks/coding/run.mjs [pilot|formal] [seed]')
  const { root, report } = await runBenchmark({ size, seed: Number(seed) })
  console.log(JSON.stringify({ root, runs: report.runs, mode: report.mode, expectedFailures: report.failures.length, calibrationId: report.calibrationId }))
}
