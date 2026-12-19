import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { isAbsolute } from 'node:path'
import { failure } from '../shared/remote-error.js'

export function evidenceWorkspace(service, sessionId) {
  service.assertSessionAccess(sessionId)
  const agent = service.ctx.agents?.get?.(sessionId)
  const cwd = agent?.session?.header?.cwd || service.ctx.workspaceRegistry?.list?.().find(entry =>
    Array.isArray(entry?.sessionIds) && entry.sessionIds.includes(sessionId))?.path
  if (typeof cwd !== 'string' || !isAbsolute(cwd) || cwd.includes('\0')) {
    throw failure('no-workspace', 'The session has no workspace to review')
  }
  return { agent, cwd }
}

const execute = promisify(execFile)
const limit = 65536
const marker = '\n[Evidence truncated]'

export function boundedEvidence(text, bytes = limit) {
  const data = Buffer.from(text)
  if (data.length <= bytes) return text
  if (bytes < marker.length) return ''
  return new TextDecoder().decode(data.subarray(0, bytes - marker.length), { stream: true }) + marker
}

// Never inherit a parent Git invocation's alternate index, repository or work tree.
async function git(cwd, signal, args) {
  signal.throwIfAborted()
  const env = { ...process.env }
  for (const key of Object.keys(env)) if (/^GIT_/i.test(key)) delete env[key]
  Object.assign(env, { GIT_OPTIONAL_LOCKS: '0', GIT_TERMINAL_PROMPT: '0', GIT_NO_LAZY_FETCH: '1', LC_ALL: 'C' })
  try {
    const { stdout } = await execute('git', ['-c', 'core.fsmonitor=false', ...args], {
      cwd, signal, env, timeout: 15000, maxBuffer: limit, encoding: 'buffer', windowsHide: true,
    })
    return stdout.toString('utf8')
  } catch (error) {
    signal.throwIfAborted()
    if (error.code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER' && error.stdout?.length === limit) {
      return new TextDecoder().decode(error.stdout, { stream: true }) + marker
    }
    if (args[0] === 'rev-parse' && error.code === 1) return ''
    throw failure('git-failed', 'Could not read the local git diff')
  }
}

export async function indexedSources(cwd, signal, paths, untracked = false) {
  if (!paths.length) return []
  const flags = untracked ? ['--others', '--exclude-standard'] : ['--cached']
  const output = await git(cwd, signal, ['--literal-pathspecs', 'ls-files', '-z', ...flags, '--', ...paths])
  const found = new Set(output.split('\0').slice(0, -1))
  return paths.filter(path => found.has(path))
}

export async function readDiff(cwd, signal, { names = true, paths } = {}) {
  if (paths && !paths.length) return ''
  const head = await git(cwd, signal, ['rev-parse', '--verify', '--quiet', 'HEAD'])
  const diff = ['diff', '--no-ext-diff', '--no-textconv', '--no-color', '--relative', '--no-renames', '--unified=3']
  const parts = []
  for (const revision of head ? [['HEAD']] : [['--cached'], []]) {
    const text = await git(cwd, signal, ['--literal-pathspecs', ...diff, ...revision, '--', ...(paths ?? ['.'])])
    if (text.trim()) parts.push(`Uncommitted diff (${head ? 'tracked files' : revision.length ? 'staged' : 'unstaged'}):\n` + text)
  }
  if (names) {
    const listed = await git(cwd, signal, ['ls-files', '--others', '--exclude-standard', '--', '.'])
    const files = listed.split(/\r?\n/).filter(Boolean)
    if (files.length) parts.push('Untracked files (names only, contents not read):\n' + files.slice(0, 100).join('\n') + (files.length > 100 ? marker : ''))
  }
  signal.throwIfAborted()
  return boundedEvidence(parts.join('\n\n'))
}
