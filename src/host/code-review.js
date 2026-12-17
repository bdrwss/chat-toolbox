import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { failure } from '../shared/remote-error.js'
import { enabled } from '../config/domains.js'

const execFileAsync = promisify(execFile)

// Read-only review boundaries. git is invoked with a fixed argument vector in the
// session workspace; no shell, no user-supplied flags, no writes to the repo.
const MAX_DIFF_BYTES = 65536
const MAX_OUTPUT_TOKENS = 3072
const MAX_OUTPUT_BYTES = 49152
const GIT_TIMEOUT_MS = 15000
const REVIEW_SYSTEM = [
  'You are reviewing local, uncommitted code changes.',
  'Report concrete correctness and security risks first, then maintainability.',
  'Reference file paths and line hints when possible. Do not propose edits and do not invent context.',
  'Answer in the language of the user question.',
].join('\n')

function cwdOf(agent, workspaces, sessionId) {
  const header = agent?.session?.header
  if (header?.cwd && typeof header.cwd === 'string') return header.cwd
  const workspace = workspaces?.list?.().find(entry =>
    entry?.sessionIds?.includes?.(sessionId))
  return typeof workspace?.path === 'string' ? workspace.path : undefined
}

async function readDiff(cwd, signal) {
  // staged + unstaged tracked changes, plus untracked file names (no contents)
  const args = ['diff', '--no-ext-diff', '--no-textconv', '--unified=3', 'HEAD', '--']
  const { stdout } = await execFileAsync('git', args, {
    cwd, timeout: GIT_TIMEOUT_MS, maxBuffer: MAX_DIFF_BYTES * 2,
    windowsHide: true, env: { ...process.env, GIT_OPTIONAL_LOCKS: '0', LC_ALL: 'C' },
  })
  if (signal.aborted) throw signal.reason
  const diff = stdout.length > MAX_DIFF_BYTES ? stdout.slice(0, MAX_DIFF_BYTES) : stdout
  let untracked = ''
  try {
    const listed = await execFileAsync('git', ['ls-files', '--others', '--exclude-standard'], {
      cwd, timeout: GIT_TIMEOUT_MS, maxBuffer: 1_000_000, windowsHide: true, signal,
      env: { ...process.env, GIT_OPTIONAL_LOCKS: '0', LC_ALL: 'C' },
    })
    untracked = listed.stdout.split(/\r?\n/).filter(Boolean).slice(0, 100).join('\n')
  } catch { /* untracked listing is best-effort */ }
  const parts = []
  if (diff.trim()) parts.push('Uncommitted diff (tracked files):\n' + diff)
  if (untracked) parts.push('Untracked files (names only, contents not read):\n' + untracked)
  return parts.join('\n\n')
}

function parseRoute(value) {
  if (typeof value !== 'string' || value.trim() === '') return undefined
  const text = value.trim()
  const at = text.indexOf('/')
  if (at <= 0 || at === text.length - 1) return undefined
  return { provider: text.slice(0, at), model: text.slice(at + 1) }
}

/**
 * Review the current workspace's uncommitted changes with a one-shot model call.
 * Read-only: git is executed with fixed args and the diff is sent to the model.
 * Nothing is staged, committed, written, or appended to the Session log.
 */
export async function runCodeReview(service, request, callerSignal, collect) {
  if (!enabled(service.config, 'reviewEnabled')) throw failure('disabled', 'Code review is turned off')
  const sessionId = request?.sessionId
  if (typeof sessionId !== 'string' || sessionId === '') throw failure('invalid-session', 'A session is required')
  const agent = service.ctx.agents?.get?.(sessionId)
  const cwd = cwdOf(agent, service.ctx.workspaceRegistry, sessionId)
  if (!cwd) throw failure('no-workspace', 'The session has no workspace to review')

  const signal = AbortSignal.any([callerSignal ?? new AbortController().signal, service.lifetime?.signal ?? new AbortController().signal])
  signal.throwIfAborted()
  let diff
  try { diff = await readDiff(cwd, signal) } catch (error) {
    if (signal.aborted) throw error
    throw failure('git-failed', 'Could not read the local git diff: ' + (error?.message ?? String(error)))
  }
  signal.throwIfAborted()
  if (!diff.trim()) return { text: 'No uncommitted changes to review.', changed: false }

  const override = parseRoute(request.model) ?? parseRoute(service.config.reviewModel)
  let route = override
  if (!route) {
    const selection = agent?.model?.current?.() ?? service.ctx.agentDefaultModel?.currentSelection?.()
    if (selection?.provider && selection?.model) route = { provider: selection.provider, model: selection.model }
    else throw failure('unavailable', 'No model is selected for this Session')
  }

  const question = typeof request.question === 'string' && request.question.trim()
    ? request.question.trim() : 'Review these changes.'
  const call = await service.ctx.llm.prepareCall({
    provider: route.provider, model: route.model, maxTokens: MAX_OUTPUT_TOKENS,
  }, signal)
  signal.throwIfAborted()
  const text = await collect(call.stream({
    ...call.config,
    messages: [{ role: 'user', content: [{ type: 'text',
      text: REVIEW_SYSTEM + '\n\n' + question + '\n\n' + diff }] }],
    sessionId, purpose: 'chat-toolbox-review', signal,
  }), { signal })
  if (Buffer.byteLength(text, 'utf8') > MAX_OUTPUT_BYTES) throw failure('invalid-output', 'The review is too large')
  return { text, changed: true, provider: route.provider, model: route.model }
}
