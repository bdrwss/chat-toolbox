// Self-contained /review command controller. No cross-feature imports.
export const REVIEW_COMMAND = 'review'
const PREFIX = /^\/review(?:[ \t]*\r?\n|[ \t]+|$)/u

function safeCode(error) {
  const code = error?.code ?? error?.message
  return typeof code === 'string' && /^[a-z0-9/_.-]{1,80}$/i.test(code) ? code : 'chatToolbox/review.failed'
}

/** Split a literal /review token from a draft, keeping the optional focus text. */
export function readReviewInput(state) {
  if (state === null || typeof state !== 'object' || typeof state.draft !== 'string') return null
  const match = PREFIX.exec(state.draft)
  if (match === null) return null
  return { question: state.draft.slice(match[0].length).trim(), originalDraft: state.draft }
}

/**
 * Controller for the read-only local git-diff review. Bound to the session where
 * the command ran; late results from a cancelled/other run are dropped. The
 * review never edits the draft and never sends a message.
 */
export function createReviewController(deps) {
  const active = new Map()
  const listeners = new Set()
  const getSnapshot = id => active.get(id)
  const publish = (id, state) => {
    if (state === undefined) active.delete(id); else active.set(id, state)
    for (const listener of listeners) listener()
  }
  const current = run => getSnapshot(run.id)?.run === run
  const notify = (run, level, key, error) => {
    try {
      const detail = error === undefined ? '' : ' (' + safeCode(error) + ')'
      run.facade?.notify?.(level, deps.t(key) + detail)
    } catch { /* gone */ }
  }

  async function execute(run) {
    const signal = run.controller.signal
    let onAbort
    try {
      const aborted = new Promise((_, reject) => {
        onAbort = () => reject(signal.reason)
        signal.addEventListener('abort', onAbort, { once: true })
      })
      const result = await Promise.race([aborted, deps.review({
        sessionId: run.id, ...(run.question ? { question: run.question } : {}),
      }, signal)])
      signal.throwIfAborted()
      if (!current(run)) return
      publish(run.id, undefined)
      if (!result?.ok) { notify(run, 'error', 'error.action', result?.error); return }
      if (result.value.changed === false) {
        notify(run, 'info', 'review.noChanges')
        return
      }
      if (deps.cards && result.value.findings?.length) {
        const order = ['critical', 'high', 'medium', 'low']
        const rows = [...result.value.findings].sort((a, b) => order.indexOf(a.severity) - order.indexOf(b.severity))
        publish(run.id, { rows, open: true })
        return
      }
      notify(run, 'success', 'review.result')
      try { run.facade?.notify?.('info', result.value.text) } catch { /* gone */ }
    } catch (error) {
      if (signal.aborted) return
      if (current(run)) notify(run, 'error', 'error.failed', error)
    } finally {
      run.detach?.()
      if (current(run)) publish(run.id, undefined)
      signal.removeEventListener('abort', onAbort)
    }
  }

  function start(id, facade, question, parentSignal) {
    if (parentSignal?.aborted) return false
    if (getSnapshot(id)?.run || getSnapshot(id)?.pending) {
      try { facade?.notify?.('info', deps.t('review.running')) } catch { /* gone */ }
      return false
    }
    const controller = new AbortController()
    const run = { id, facade, question, controller }
    const abort = () => { if (current(run)) cancel(id) }
    parentSignal?.addEventListener('abort', abort, { once: true })
    run.detach = () => parentSignal?.removeEventListener('abort', abort)
    publish(id, { run })
    void execute(run)
    return true
  }

  function cancel(id) {
    const state = getSnapshot(id)
    if (!state) return false
    state.pending?.abort()
    state.run?.controller.abort()
    state.run?.detach?.()
    publish(id, undefined)
    return true
  }

  return {
    active, getSnapshot, start, cancel, canCheck: !!deps.feedback,
    canRepair: !!deps.repair, canVerify: !!deps.verify, canRecheck: !!deps.recheck,
    async check(id, mode = 'check', target) {
      const state = getSnapshot(id)
      if (!deps.feedback || state?.pending || !state?.rows) return
      const ids = state.rows.filter(row => {
        if (mode === 'recheck') return deps.recheck && row.status === 'verified'
        if (mode === 'repair') return deps.repair && row.id === target && row.status === 'confirmed'
        if (mode === 'verify') return deps.verify && row.id === target && ['requested', 'modified', 'verified', 'failed'].includes(row.status)
        return row.selected && row.status === 'pending' && !row.ignored
      }).map(row => row.id)
      if (!ids.length) return
      const pending = new AbortController()
      publish(id, { ...state, pending, error: false })
      try {
        const { assessments } = await deps.feedback({ sessionId: id, ids, mode, confirmed: true }, pending.signal)
        const current = getSnapshot(id)
        if (current?.pending !== pending) return
        const rows = current.rows.map(row => ids.includes(row.id)
          ? { ...row, ...assessments.find(a => a.id === row.id), selected: false } : row)
        publish(id, { ...current, rows, pending: undefined })
      } catch {
        const current = getSnapshot(id)
        if (current?.pending === pending) publish(id, { ...current, pending: undefined, error: true })
      }
    },
    show(id, open) {
      const state = getSnapshot(id)
      if (state?.rows) publish(id, { ...state, open })
    },
    toggle(id, index, field) {
      const state = getSnapshot(id)
      const item = state?.rows?.[index]
      if (!item?.id || item.status !== 'pending' || !['selected', 'ignored'].includes(field)) return
      const next = field === 'ignored' ? { ...item, selected: false, ignored: !item.ignored }
        : { ...item, selected: !item.ignored && !item.selected }
      publish(id, { ...state, rows: state.rows.map((row, i) => i === index ? next : row) })
    },
    async matchEnter(session, line, signal) {
      if (typeof line !== 'string' || !/^\/review(?=$|\s)/u.test(line)) return undefined
      const id = session?.sessionId
      if (typeof id !== 'string') return undefined
      const parsed = readReviewInput({ draft: line })
      if (parsed === null) return undefined
      let facade
      try { facade = deps.inputFor(id) } catch { facade = undefined }
      start(id, facade, parsed.question, signal)
      return 'handled'
    },
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener) },
    dispose() { for (const id of [...active.keys()]) cancel(id); listeners.clear() },
  }
}

/** Register the /review row through DSH's commandUi service. */
export function registerReviewCommand(ctx, { t, enabled = () => true }) {
  let ui
  try { ui = ctx?.get?.('commandUi') } catch { ui = undefined }
  if (typeof ui?.register !== 'function') return () => {}
  try {
    return ui.register({
      name: REVIEW_COMMAND,
      label: () => t('review.menuLabel'),
      description: () => t('review.commandDescription'),
      available: () => enabled(),
      ui: { kind: 'action', run: () => {} },
    })
  } catch { return () => {} }
}

/** Keep Enter adjudication for the bare /review token. */
export function registerReviewEnter(ctx, controller, t, enabled = () => true) {
  let inputTriggers
  try { inputTriggers = ctx?.get?.('inputTriggers') } catch { inputTriggers = undefined }
  if (typeof inputTriggers?.registerSource !== 'function') return () => {}
  try {
    return inputTriggers.registerSource({
      trigger: '/', name: 'chat-toolbox-code-review-enter', order: 7, showGroupTitle: false,
      async candidates() { return [] },
      onPick() { return undefined },
      matchEnter(session, line, signal) {
        if (!enabled()) return undefined
        return controller.matchEnter(session, line, signal)
      },
    })
  } catch { return () => {} }
}
