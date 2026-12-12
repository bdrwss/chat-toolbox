import {
  applyEnhancedDraft, createEnhancementRun, enhancementBlockReason, enhancementErrorKey,
} from '../../workflow.js'
import { describeContextNotes } from './notes.js'
import { safeEnhancementCode } from './error-detail.js'
import { prepareEnhancement, readFacadeInput } from './run-enhancement.js'

export const REWRITE_COMMAND = 'rewrite'
const PREFIX = /^\/rewrite(?:[ \t]+|[ \t]*\r?\n|$)/u

/**
 * Split a literal `/rewrite` token from the draft. The returned input has
 * body-relative occurrence offsets and a plain submit phase, so the existing
 * marker/reference planner treats it like an ordinary composer draft.
 */
export function readRewriteInput(state) {
  if (state === null || typeof state !== 'object' || typeof state.draft !== 'string'
    || !Array.isArray(state.occurrences) || state.claim !== undefined) return null
  // Keep the token at offset zero: the shared workflow's literal-command
  // protection also anchors at the beginning of the draft.
  const match = PREFIX.exec(state.draft)
  if (match === null) return null
  const prefixLength = match[0].length
  const occurrences = []
  for (const occurrence of state.occurrences) {
    if (occurrence === null || typeof occurrence !== 'object'
      || !Number.isInteger(occurrence.offset) || occurrence.offset < prefixLength) return null
    occurrences.push({ ...occurrence, offset: occurrence.offset - prefixLength })
  }
  return {
    input: {
      ...state,
      draft: state.draft.slice(prefixLength),
      claim: undefined,
      phase: 'plain',
      occurrences,
    },
    prefixLength,
    originalDraft: state.draft,
    draftRev: state.draftRev,
  }
}

/**
 * Session-scoped `/rewrite` execution. Enter adjudication returns `handled`
 * immediately, releasing the composer while the request continues in the
 * background. A per-session set prevents duplicate jobs, and draft CAS checks
 * before the model call and before write-back protect newer edits. Completion
 * is routed through the original SessionInput facade.
 */
export function createRewriteController(deps) {
  const active = new Set()
  const runs = new Map()

  const notify = (facade, level, text) => {
    try { facade?.notify?.(level, text) } catch { /* session may be gone */ }
  }

  async function run(sessionId, facade, state, actions, signal) {
    const parsed = readRewriteInput(state)
    if (parsed === null) {
      notify(facade, 'error', deps.t('rewriteUnavailable'))
      return 'handled'
    }
    if (active.has(sessionId)) {
      notify(facade, 'info', deps.t('rewriteAlreadyRunning'))
      return 'handled'
    }
    const blockReason = enhancementBlockReason(parsed.input, state.removed === true)
    if (blockReason !== null) {
      notify(facade, 'error', deps.t(blockReason))
      return 'handled'
    }
    if (typeof actions?.insertText !== 'function' || typeof actions.captureInsertion !== 'function') {
      notify(facade, 'error', deps.t('rewriteUnavailable'))
      return 'handled'
    }
    active.add(sessionId)
    try {
      const profileSnapshot = deps.profileForm.getSnapshot()
      const planned = await prepareEnhancement({
        input: parsed.input,
        profileSnapshot,
        collectImages: deps.collectImages,
        collectDocuments: deps.collectDocuments,
        signal,
      })
      if (planned.reason !== undefined) {
        notify(facade, 'error', deps.t(planned.reason))
        return 'handled'
      }
      const beforeRequest = readFacadeInput(facade)
      if (beforeRequest === null || beforeRequest.phase !== 'plain' || beforeRequest.claim !== undefined
        || beforeRequest.draftRev !== parsed.draftRev || beforeRequest.draft !== parsed.originalDraft) {
        notify(facade, 'error', deps.t('conflict'))
        return 'handled'
      }
      notify(facade, 'info', deps.t('rewriteStarted'))
      const result = await deps.enhance({ sessionId, ...planned.request }, signal)
      if (!result?.ok) {
        const error = result?.error
        notify(facade, 'error', `${deps.t(enhancementErrorKey(error))} (${safeEnhancementCode(error)})`)
        return 'handled'
      }
      if (result.value.text === planned.prepared.prompt) {
        notify(facade, 'info', deps.t('noRewrite'))
        return 'handled'
      }
      const current = readFacadeInput(facade)
      if (current === null || current.phase !== 'plain' || current.claim !== undefined
        || current.draftRev !== parsed.draftRev || current.draft !== parsed.originalDraft) {
        notify(facade, 'error', deps.t('conflict'))
        return 'handled'
      }
      // Keep the literal /rewrite prefix during the ordinary in-place edit so
      // a failed gap write leaves the complete original line untouched. Only
      // after the enhanced argument text is committed is the token consumed.
      const writeRun = createEnhancementRun(current)
      if (writeRun === null || writeRun.prompt !== planned.prepared.prompt
        || !applyEnhancedDraft(actions, current, writeRun, result.value.text)) {
        notify(facade, 'error', deps.t('conflict'))
        return 'handled'
      }
      const applied = readFacadeInput(facade)
      if (applied === null || !applied.draft.startsWith(parsed.originalDraft.slice(0, parsed.prefixLength))
        || !actions.insertText('', { start: 0, end: parsed.prefixLength, draftRev: applied.draftRev })) {
        notify(facade, 'error', deps.t('rewritePrefixRemovalFailed'))
        return 'handled'
      }
      actions.persistDraft?.()
      const notes = describeContextNotes(deps.t, result.value.notes)
      notify(
        facade,
        'info',
        notes === ''
          ? deps.t('rewriteApplied')
          : deps.t('contextApplied', { applied: deps.t('rewriteApplied'), notes }),
      )
      return 'handled'
    } catch (error) {
      if (error?.name !== 'AbortError') {
        notify(facade, 'error', `${deps.t('error.failed')} (${safeEnhancementCode(error)})`)
      }
      return 'handled'
    } finally {
      active.delete(sessionId)
    }
  }

  return {
    active,
    settled(sessionId) {
      return runs.get(sessionId) ?? Promise.resolve()
    },
    async matchEnter(session, line, signal) {
      if (typeof line !== 'string') return undefined
      if (!/^\/rewrite(?=$|\s)/u.test(line)) return undefined
      const sessionId = session.sessionId
      let facade
      try { facade = deps.inputFor(sessionId) } catch { facade = undefined }
      if (facade === undefined) {
        // Never fall through to DSH's default sink: an unknown slash command
        // must not be sent to the model just because its input facade is gone.
        throw new Error(deps.t('rewriteUnavailable'))
      }
      const state = readFacadeInput(facade)
      if (state === null) throw new Error(deps.t('rewriteUnavailable'))
      if (readRewriteInput(state) === null) throw new Error(deps.t('rewriteUnavailable'))
      const job = run(sessionId, facade, state, facade.actions ?? facade, signal)
      runs.set(sessionId, job)
      void job.finally(() => {
        if (runs.get(sessionId) === job) runs.delete(sessionId)
      })
      return 'handled'
    },
  }
}

/** Input-trigger contribution for the `/` menu and Enter adjudication. */
export function createRewriteSource(controller, t) {
  return {
    trigger: '/',
    name: 'prompt-enhancer-rewrite',
    order: 5,
    showGroupTitle: false,
    candidates(_session, request) {
      if (request.position !== 'leading' || !REWRITE_COMMAND.startsWith(request.query.toLowerCase())) return []
      return [{
        name: REWRITE_COMMAND,
        label: `/${REWRITE_COMMAND}`,
        description: t('rewriteCommandDescription'),
      }]
    },
    onPick() {
      return { text: `/${REWRITE_COMMAND} ` }
    },
    matchEnter(session, line, signal, _envelope) {
      return controller.matchEnter(session, line, signal)
    },
  }
}

/** Register `/rewrite` independently of every other composer surface. */
export function registerRewriteTrigger(ctx, controller, t) {
  let inputTriggers
  try { inputTriggers = ctx?.get?.('inputTriggers') ?? ctx?.inputTriggers } catch { inputTriggers = undefined }
  if (typeof inputTriggers?.registerSource !== 'function') return () => {}
  try {
    return inputTriggers.registerSource(createRewriteSource(controller, t))
  } catch {
    return () => {}
  }
}
