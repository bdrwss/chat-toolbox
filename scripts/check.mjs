#!/usr/bin/env node
/**
 * Syntax-check every JavaScript file in the repository.
 *
 * The old `pnpm check` listed each file by hand, so a new module could silently
 * go unchecked (and did, twice). Walking the tree keeps the gate complete and
 * is fast enough: `node --check` spawns per file in well under a second here.
 */

import { execFileSync } from 'node:child_process'
import path from 'node:path'
import process from 'node:process'
import { sourceFiles } from './source-files.mjs'

const root = process.cwd()
const files = [...sourceFiles(root)].sort()
const failures = []
for (const file of files) {
  try {
    execFileSync(process.execPath, ['--check', path.join(root, file)], { stdio: 'pipe' })
  } catch (error) {
    failures.push({ file, detail: String(error.stderr ?? error.message).trim() })
  }
}

if (failures.length > 0) {
  for (const { file, detail } of failures) {
    console.error(`✗ ${file}\n${detail.split('\n').map(line => `    ${line}`).join('\n')}`)
  }
  console.error(`\n${String(failures.length)} of ${String(files.length)} files failed node --check`)
  process.exit(1)
}

console.log(`✓ ${String(files.length)} files pass node --check`)