import { spawn, spawnSync } from 'node:child_process'
import { join } from 'node:path'

const windows = process.platform === 'win32'
const owned = new Set()

/** Keep the CLI wrapper and its descendants in the same owned process tree. */
export function spawnOwned(command, args, options = {}) {
  const child = spawn(command, args, {
    windowsHide: true, detached: !windows, stdio: 'ignore', ...options,
  })
  owned.add(child)
  child.once('close', () => owned.delete(child))
  return child
}

export function stopOwned(child) {
  if (!child?.pid || !owned.has(child)) return
  if (windows) {
    if (child.exitCode !== null || child.signalCode !== null) return
    const result = spawnSync(join(process.env.SystemRoot, 'System32', 'taskkill.exe'),
      ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore', timeout: 10_000 })
    if (result.status !== 0) child.kill()
  } else {
    // The new process group contains only descendants of this spawn.
    try { process.kill(-child.pid, 'SIGKILL') } catch (error) {
      if (error.code !== 'ESRCH') throw error
    }
  }
}

process.once('exit', () => {
  for (const child of owned) stopOwned(child)
})
for (const [signal, code] of [['SIGINT', 130], ['SIGTERM', 143], ['SIGHUP', 129]]) {
  process.once(signal, () => process.exit(code))
}
