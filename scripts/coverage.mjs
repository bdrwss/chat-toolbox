#!/usr/bin/env node
/**
 * Run the test suite with Node's built-in coverage and enforce line and branch
 * floors.
 *
 * Node prints the coverage table on the same stream as the test reporter, so the
 * script captures both, echoes them, reads the `all files` row, and fails when
 * either floor is missed. COVERAGE_MIN_LINE / COVERAGE_MIN_BRANCH override the
 * defaults. It also writes the summary into the GitHub step summary in CI.
 *
 * The floors are the merged tree's measured baseline (≈91% line / 78% branch),
 * not the standalone prompt-enhancer's 96/90: the toolbox half is DOM-heavy UI
 * code that never had a coverage gate, and the floor exists to stop the merged
 * suite from regressing, not to claim the same shape as either original.
 */

import { spawnSync } from 'node:child_process'
import { appendFileSync } from 'node:fs'
import process from 'node:process'

const MIN_LINE = Number(process.env.COVERAGE_MIN_LINE ?? 90)
const MIN_BRANCH = Number(process.env.COVERAGE_MIN_BRANCH ?? 77)
const patterns = process.argv.slice(2)
if (patterns.length === 0) patterns.push('tests/*.test.js', 'tests/enhancer/*.test.js')

const run = spawnSync(process.execPath, ['--test', '--experimental-test-coverage', ...patterns], {
  encoding: 'utf8',
  maxBuffer: 32 * 1024 * 1024,
})
const output = `${run.stdout ?? ''}${run.stderr ?? ''}`
process.stdout.write(output)

if (run.status !== 0) {
  console.error(`✗ tests failed with exit code ${String(run.status)}`)
  process.exit(run.status ?? 1)
}

// A checkout under node_modules can produce an empty report with a 100% total.
const report = output.slice(Math.max(0, output.lastIndexOf('start of coverage report')))
const match = /all files\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)/.exec(report)
if (!match || !/\.[cm]?js\s*\|\s*\d/.test(report)) {
  console.error('✗ coverage requires both a summary and measured JavaScript files')
  process.exit(1)
}
const line = Number(match[1])
const branch = Number(match[2])
const functions = Number(match[3])
const summary = `Coverage line / branch / functions: ${line}% / ${branch}% / ${functions}%`
const floors = `Floors: line ≥ ${MIN_LINE}%, branch ≥ ${MIN_BRANCH}%`
console.log(`\n${summary}\n${floors}`)

if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### ${summary}\n\n${floors}\n`)
}
const failures = []
if (line < MIN_LINE) failures.push(`line coverage ${String(line)}% is below the ${String(MIN_LINE)}% floor`)
if (branch < MIN_BRANCH) failures.push(`branch coverage ${String(branch)}% is below the ${String(MIN_BRANCH)}% floor`)
if (failures.length > 0) {
  for (const failure of failures) console.error(`::error::${failure}`)
  process.exit(1)
}
console.log(`✓ coverage meets both floors (line ≥ ${MIN_LINE}%, branch ≥ ${MIN_BRANCH}%)`)