#!/usr/bin/env node
/**
 * One-command release: rebuild, verify, bump the version, commit, tag, push.
 *
 *   pnpm run release patch            # 2.1.1 -> 2.1.2
 *   pnpm run release minor            # -> 2.2.0
 *   pnpm run release major            # -> 3.0.0
 *   pnpm run release 2.5.0            # explicit version
 *   pnpm run release 0.0.1            # tag the version already in package.json (first release of a baseline)
 *
 * Flags: --dry-run  print the plan and change nothing
 *        --no-push  commit and tag locally, do not push
 *        --skip-changelog-check  allow a missing `## <version>` CHANGELOG section
 *
 * Pushing the tag starts .github/workflows/release.yml, which re-runs the checks,
 * packs the tarball and publishes the GitHub Release.
 */
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(fileURLToPath(new URL('../package.json', import.meta.url)))
const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm'
const git = 'git'

const argv = process.argv.slice(2)
const flags = new Set(argv.filter(a => a.startsWith('--')))
const positional = argv.filter(a => !a.startsWith('--'))
const target = positional[0]

const dryRun = flags.has('--dry-run')
const push = !flags.has('--no-push')
const skipChangelogCheck = flags.has('--skip-changelog-check')

function fail(message) {
  console.error(`\n✗ ${message}`)
  process.exit(1)
}

function run(command, args, { capture = false } = {}) {
  console.log(`\n$ ${command} ${args.join(' ')}`)
  try {
    const output = execFileSync(command, args, {
      cwd: root,
      encoding: 'utf8',
      stdio: capture ? ['ignore', 'pipe', 'pipe'] : 'inherit',
      // Windows needs a shell only for the .cmd shim; running git through cmd.exe
      // would strip the quotes around commit messages and tag annotations.
      shell: process.platform === 'win32' && command === pnpm,
    })
    return capture ? output.trim() : ''
  } catch (error) {
    if (capture) throw error
    fail(`${command} ${args.join(' ')} failed`)
  }
}

function gitOutput(args) {
  return execFileSync(git, args, { cwd: root, encoding: 'utf8' }).trim()
}

function nextVersion(current, spec) {
  if (spec === undefined) fail('missing version argument: patch | minor | major | <x.y.z>')
  if (/^\d+\.\d+\.\d+$/.test(spec)) {
    // Releasing the version already in package.json is allowed: it tags the
    // current commit without a bump commit. Useful for the first release of a
    // baseline whose version was set when the code was merged.
    if (spec === current) return spec
    const before = current.split('.').map(Number)
    const after = spec.split('.').map(Number)
    const changed = after.findIndex((value, index) => value !== before[index])
    if (after.join('.') !== spec || changed < 0 || after[changed] <= before[changed]) fail('expected a higher canonical version')
    return spec
  }
  const [major, minor, patch] = current.split('.').map(Number)
  if (spec === 'patch') return `${major}.${minor}.${patch + 1}`
  if (spec === 'minor') return `${major}.${minor + 1}.0`
  if (spec === 'major') return `${major + 1}.0.0`
  fail(`unsupported version argument "${spec}": use patch | minor | major | <x.y.z>`)
}

const manifestPath = path.join(root, 'package.json')
const manifestText = readFileSync(manifestPath, 'utf8')
const manifest = JSON.parse(manifestText)
const current = manifest.version
const next = nextVersion(current, target)
const releasingCurrent = next === current
const tag = `v${next}`
const message = `chore(release): ${tag}`

if (gitOutput(['status', '--porcelain']) !== '') {
  fail('working tree is not clean: commit or stash your changes first')
}

const branch = gitOutput(['rev-parse', '--abbrev-ref', 'HEAD'])
if (branch !== 'main') fail(`expected branch main, found "${branch}"`)

console.log(`\nrelease ${releasingCurrent ? `${next} (current package.json version)` : `${current} -> ${next}`}  (tag ${tag})${dryRun ? '  [dry run]' : ''}`)

if (gitOutput(['tag', '--list', tag])) fail('a release tag with this name already exists')
if (!dryRun) run(pnpm, ['install', '--frozen-lockfile'])
if (!dryRun) run(pnpm, ['run', 'build'])
const drift = execFileSync(git, ['status', '--porcelain', '--', 'client.js'], {
  cwd: root,
  encoding: 'utf8',
}).trim()
if (drift !== '') fail('client.js is out of date with src/client.js: commit the rebuilt bundle first')

if (!dryRun) {
  for (const command of ['check', 'lint', 'test', 'coverage']) run(pnpm, ['run', command])
  if (gitOutput(['status', '--porcelain']) !== '') fail('checks changed the working tree')
}

const changelog = readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8')
if (!skipChangelogCheck && !new RegExp(`^## ${next.replaceAll('.', '\\.')}\\b`, 'm').test(changelog)) {
  fail([
    `CHANGELOG.md has no "## ${next}" section.`,
    `Add it (with today's date), commit it, then run this command again:`,
    '',
    `  ## ${next} (${new Date().toISOString().slice(0, 10)})`,
    '',
    'Or pass --skip-changelog-check to release without an entry.',
  ].join('\n'))
}

if (dryRun) {
  const plan = releasingCurrent ? 'tag the current commit' : 'bump package.json, commit, tag'
  console.log(`\n[dry run] would: ${plan}, and ` + (push ? 'push main + tag' : 'stop before pushing'))
  process.exit(0)
}

if (!releasingCurrent) {
  const bumped = manifestText.replace(`"version": "${current}"`, `"version": "${next}"`)
  if (!bumped.includes(`"version": "${next}"`)) fail('failed to rewrite the version field in package.json')
  writeFileSync(manifestPath, bumped, 'utf8')

  run(git, ['add', 'package.json'])
  run(git, ['commit', '-m', message])
}
run(git, ['tag', '-a', tag, '-m', `${manifest.name} ${tag}`])

if (push) {
  run(git, ['push', 'origin', 'main'])
  run(git, ['push', 'origin', tag])
  console.log(`\n✓ pushed ${tag}. Check the Release workflow for publication status.`)
} else {
  console.log(`\n✓ tagged ${tag} locally; push main and the tag to publish`)
}
