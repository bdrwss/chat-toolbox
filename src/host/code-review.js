import { evidenceWorkspace, readDiff } from './change-evidence.js'
import { beginReview, issueFindings } from './review-state.js'
import { findingPrompt, parseFindings } from './review-findings.js'
import { readLive } from '../config/retention-settings.js'
import { failure } from '../shared/remote-error.js'
import { enabled } from '../config/domains.js'

import { measureReview } from './coding-diagnostics.js'
export { reviewFeedback } from './review-feedback.js'

const MAX_OUTPUT_TOKENS = 3072
const MAX_OUTPUT_BYTES = 49152
const REVIEW_SYSTEM = [
  'You are reviewing local, uncommitted code changes.',
  'Report concrete correctness and security risks first, then maintainability.',
  'Reference file paths and line hints when possible. Do not propose edits and do not invent context.',
  'Answer in the language of the user question.',
].join('\n')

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
  const { agent, cwd } = evidenceWorkspace(service, sessionId)
  function checkAccess() {
    if (!enabled(service.config, 'reviewEnabled')) throw failure('disabled', 'Code review is turned off')
    const current = evidenceWorkspace(service, sessionId)
    if (current.agent !== agent || current.cwd !== cwd) throw failure('stale', 'The review workspace changed')
  }

  const signal = AbortSignal.any([callerSignal ?? new AbortController().signal, service.lifetime?.signal ?? new AbortController().signal])
  signal.throwIfAborted()
  const batch = beginReview(agent)
  const diff = await readDiff(cwd, signal)
  signal.throwIfAborted()
  checkAccess()
  if (!diff.trim()) return { text: 'No uncommitted changes to review.', changed: false }

  const structured = enabled(service.config, 'reviewFindingsEnabled')
  const override = parseRoute(request.model) ?? parseRoute(readLive(service.config.reviewModel))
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
  checkAccess()
  const text = await measureReview(service, agent, diff, () => collect(call.stream({
    ...call.config,
    messages: [{ role: 'user', content: [{ type: 'text',
      text: REVIEW_SYSTEM + (structured ? '\n' + findingPrompt : '') + '\n\n' + question + '\n\n' + diff }] }],
    sessionId, purpose: 'chat-toolbox-review', signal,
  }), { signal }))
  signal.throwIfAborted()
  checkAccess()
  if (Buffer.byteLength(text, 'utf8') > MAX_OUTPUT_BYTES) throw failure('invalid-output', 'The review is too large')
  const parsed = structured && enabled(service.config, 'reviewFindingsEnabled') && parseFindings(text, diff)
  if (parsed) parsed.findings = issueFindings(batch, agent, sessionId, cwd, diff, parsed.findings)
  return { ...(parsed || { text }), changed: true, provider: route.provider, model: route.model }
}
