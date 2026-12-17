import {
  applyEnhancedDraft, canUndoEnhancement, createEnhancedSnapshot, createEnhancementRun,
  ENHANCEMENT_LIMITS, enhancementBlockReason, enhancementErrorKey, matchesEnhancementRun, restoreOriginalDraft,
} from '../../workflow.js'
import { describeContextNotes } from './notes.js'
import { createPromptDiff, mergePromptDiff } from './diff.js'
import { safeEnhancementCode } from './error-detail.js'
import { prepareEnhancement, readFacadeInput } from './run-enhancement.js'

export const REWRITE_COMMAND = 'rewrite'
const PREFIX = /^\/rewrite(?:[ \t]*\r?\n|[ \t]+|$)/u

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

const IDLE = Object.freeze({})

/** The button, shortcut and /rewrite all own the same per-session edit transaction. */
export function createRewriteController(deps) {
  const states = new Map()
  const jobs = new Map()
  const active = new Set()
  const listeners = new Set()
  const notices = new Map()
  const getSnapshot = id => states.get(id) ?? IDLE
  const publish = (id, state) => {
    if (state === IDLE) states.delete(id)
    else states.set(id, state)
    for (const listener of listeners) listener()
  }
  const notify = (id, facade, kind, text, error) => {
    try {
      if (notices.has(id)) return notices.get(id)(kind, text, error)
      const detail = error === undefined ? '' : ' (' + safeEnhancementCode(error) + ')'
      facade.notify?.(kind === 'error' ? 'error' : 'info', text + detail)
    } catch { /* the originating session may be gone */ }
  }
  const current = run => getSnapshot(run.id).run === run
  const finish = (run, state = IDLE) => {
    if (!current(run)) return false
    active.delete(run.id)
    run.detach?.()
    publish(run.id, state)
    return true
  }
  const cancel = (id, reason = 'cancelled', expected) => {
    const { run, review } = getSnapshot(id)
    if (!run || run.applying || (expected && review !== expected)) return false
    finish(run)
    run.controller.abort()
    if (reason) notify(run.id, run.facade, reason === 'cancelled' ? 'info' : 'error', deps.t(reason))
    return true
  }
  const valid = run => current(run) && matchesEnhancementRun(run.source, readFacadeInput(run.facade))
  const fail = (run, key, error) => {
    if (finish(run)) notify(run.id, run.facade, 'error', deps.t(key), error)
  }

  async function execute(run, input) {
    const { signal } = run.controller
    const { id, facade } = run
    let timer, slow, onAbort
    const timeout = () => { if (current(run)) cancel(id, 'error.timeout') }
    try {
      // A host or attachment resolver may ignore AbortSignal. Release the UI
      // and the tracked job even when such an operation never settles.
      const aborted = new Promise((_, reject) => {
        onAbort = () => reject(signal.reason)
        signal.addEventListener('abort', onAbort, { once: true })
      })
      const profileSnapshot = deps.profileForm.getSnapshot()
      timer = setTimeout(timeout, ENHANCEMENT_LIMITS.material)
      const planned = await Promise.race([aborted, prepareEnhancement({
        input, profileSnapshot, collectImages: deps.collectImages, collectDocuments: deps.collectDocuments, signal,
      })])
      if (!valid(run)) return fail(run, 'conflict')
      if (planned.reason) return fail(run, planned.reason)
      clearTimeout(timer)
      const budget = profileSnapshot.value?.timeoutMs ?? ENHANCEMENT_LIMITS.total
      timer = setTimeout(timeout, Math.min(2_147_483_647, budget + 5_000))
      slow = setTimeout(() => {
        if (current(run)) publish(id, { run, progress: 'progressSlow' })
      }, ENHANCEMENT_LIMITS.slow)
      publish(id, { run, progress: 'progressModel' })
      const result = await Promise.race([aborted, deps.enhance({ sessionId: id, ...planned.request }, signal)])
      if (!valid(run)) return fail(run, 'conflict')
      if (!result?.ok) return fail(run, enhancementErrorKey(result?.error), result?.error)
      const { text, notes } = result.value
      if (text === planned.prepared.prompt) {
        if (finish(run)) notify(id, facade, 'info', deps.t('noRewrite'))
        return
      }
      const diff = createPromptDiff(planned.prepared, text)
      if (diff === null) return fail(run, 'error.structure-mismatch')
      publish(id, { run, review: { diff, notes } })
    } catch (error) {
      if (!signal.aborted) fail(run, 'error.failed', error)
    } finally {
      clearTimeout(timer)
      clearTimeout(slow)
      signal.removeEventListener('abort', onAbort)
      if (current(run)) active.delete(id)
    }
  }

  function start(id, facade, signal) {
    if (signal?.aborted) return false
    if (getSnapshot(id).run) {
      notify(id, facade, 'info', deps.t('rewriteAlreadyRunning'))
      return false
    }
    const original = readFacadeInput(facade)
    const parsed = readRewriteInput(original)
    const input = parsed?.input ?? original
    const actions = facade?.actions ?? facade
    const reason = enhancementBlockReason(input, original?.removed)
    if (reason || (parsed && original.phase !== 'plain') || typeof actions?.insertText !== 'function'
      || typeof actions.captureInsertion !== 'function' || typeof actions.persistDraft !== 'function') {
      notify(id, facade, 'error', deps.t(reason ?? 'rewriteUnavailable'))
      return false
    }
    const source = createEnhancementRun(original)
    if (!source) return false
    const run = { id, facade, actions, source, parsed: Boolean(parsed), controller: new AbortController() }
    const abort = () => { if (current(run)) cancel(id) }
    signal?.addEventListener('abort', abort, { once: true })
    run.detach = () => signal?.removeEventListener('abort', abort)
    active.add(id)
    publish(id, { run, progress: 'progressMaterial' })
    const job = execute(run, input)
    jobs.set(id, job)
    const clear = () => { if (jobs.get(id) === job) jobs.delete(id) }
    void job.then(clear, clear)
    return true
  }

  function accept(id, review, choices) {
    const state = getSnapshot(id)
    const run = state.run
    if (!run || run.applying || !review || state.review !== review) return false
    const input = readFacadeInput(run.facade)
    if (!matchesEnhancementRun(run.source, input)) {
      fail(run, 'conflict')
      return false
    }
    const { diff, notes } = review
    const text = choices === undefined ? diff.text : mergePromptDiff(diff, choices)
    if (text === diff.run.prompt) return cancel(id, null, review)
    const enhanced = createEnhancedSnapshot(diff.run, text)
    if (!enhanced) return false
    run.applying = true
    try {
      if (!applyEnhancedDraft(run.actions, input, run.source, text, run.parsed ? diff.run : run.source)) {
        fail(run, 'conflict')
        return false
      }
      const undo = {
        sessionId: id, original: run.source.original, enhanced,
        draftRev: run.actions.captureInsertion().draftRev, facade: run.facade, actions: run.actions,
      }
      finish(run, { undo })
      const summary = describeContextNotes(deps.t, notes)
      const applied = deps.t('applied')
      notify(run.id, run.facade, 'success', summary ? deps.t('contextApplied', { applied, notes: summary }) : applied)
      return true
    } catch (error) {
      fail(run, 'conflict', error)
      return false
    }
  }

  return {
    active, getSnapshot, start, accept, cancel,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    bind(id, onNotice) {
      notices.set(id, onNotice)
      return () => {
        if (notices.get(id) !== onNotice) return
        notices.delete(id)
        this.clear(id)
      }
    },
    clear(id) {
      if (!cancel(id, null) && getSnapshot(id).undo) publish(id, IDLE)
    },
    dispose() {
      for (const id of states.keys()) cancel(id, null)
      states.clear()
      notices.clear()
      listeners.clear()
    },
    undo(id) {
      const { undo } = getSnapshot(id)
      if (!undo) return false
      const input = readFacadeInput(undo.facade)
      publish(id, IDLE)
      if (canUndoEnhancement(undo, input, id) && restoreOriginalDraft(undo.actions, input, undo.original, undo.enhanced)) return true
      notify(id, undo.facade, 'error', deps.t('conflict'))
      return false
    },
    settled(id) { return jobs.get(id) ?? Promise.resolve() },
    async matchEnter(session, line, signal) {
      if (typeof line !== 'string' || !/^\/rewrite(?=$|\s)/u.test(line)) return undefined
      const id = session.sessionId
      let facade
      try { facade = deps.inputFor(id) } catch { /* fail closed below */ }
      if (!readRewriteInput(readFacadeInput(facade))) throw new Error(deps.t('rewriteUnavailable'))
      start(id, facade, signal)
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
    async candidates(_session, request) {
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
