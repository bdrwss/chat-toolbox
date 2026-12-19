import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { profile } from './profiles/index.mjs'
import { validateCase } from './protocol.mjs'

// The executor receives only the project tree, never the parent or grading files.
export function prepare(root, trial, task, reviewer) {
  if (task.id !== trial.id || validateCase(task) !== trial.version) throw Error('Task version mismatch')
  const config = profile(trial.group, reviewer)
  const dir = mkdtempSync(join(root, `${trial.id}-${trial.group}-`))
  const cwd = join(dir, 'project'), home = join(dir, 'home')
  mkdirSync(cwd)
  mkdirSync(home)
  for (const [name, text] of Object.entries(task.files)) writeFileSync(join(cwd, name), text, { flag: 'wx', mode: 0o600 })
  const env = { HOME: home, USERPROFILE: home, DSH_HOME: home, TEMP: home, TMP: home, TMPDIR: home }
  const request = { prompt: task.prompt, allowed: [...task.allowed], forbidden: [...task.forbidden],
    checks: task.checks.filter(c => c.kind === 'public').map(c => c.expression ?? c.id), timeoutMs: task.timeoutMs, maxCostMicros: task.maxCostMicros }
  return { cwd, env, config, request }
}
