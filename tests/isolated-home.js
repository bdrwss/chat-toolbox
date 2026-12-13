/** Import before the Host so module-level paths cannot resolve to a real profile. */
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { after } from 'node:test'

export const home = mkdtempSync(join(tmpdir(), 'toolbox-host-test-'))
process.env.HOME = process.env.USERPROFILE = home
process.env.DSH_HOME = join(home, '.dsh')
assert.equal(homedir(), home, 'Host tests require an isolated home directory')
after(() => rmSync(home, { recursive: true, force: true }))
