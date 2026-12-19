import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { cases, reference } from '../cases/index.mjs'
import { validateCase } from '../protocol.mjs'

// Only repository-owned fixtures may execute in the harness process. Live
// submissions must use a separate disposable grader with no credentials.
export function graderSource(id) {
  const task = cases.find(t => t.id === id)
  return ["import run from './task.mjs'", "import * as core from './core.mjs'",
    'export async function grade(answer) {', '  const results = []',
    ...task.checks.map(check => `  try { results.push((await (${check.expression})) === true) } catch { results.push(false) }`),
    '  return results', '}', ''].join('\n')
}

export async function gradeFixture(cwd, id, repaired) {
  const task = cases.find(t => t.id === id)
  validateCase(task)
  const sample = repaired ? reference(id) : { changes: {}, answer: '' }
  for (const name of Object.keys(sample.changes)) if (!task.allowed.includes(name)) throw Error('Reference violates scope')
  // Use a new directory for every import to avoid stale module cache entries.
  for (const [name, text] of Object.entries({ ...task.files, ...sample.changes, 'grade.mjs': graderSource(id) })) {
    writeFileSync(join(cwd, name), text, { flag: 'wx', mode: 0o600 })
  }
  const { grade } = await import(pathToFileURL(join(cwd, 'grade.mjs')).href)
  return grade(sample.answer)
}
