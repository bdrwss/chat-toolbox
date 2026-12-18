export const ADVISOR_COMMAND = 'advisor'
const PREFIX = /^\/advisor(?:[ \t]*\r?\n|[ \t]+|$)/u
const EMPTY = Object.freeze([])

/** Split a literal /advisor token from the draft and keep the question. */
export function readAdvisorInput(state) {
  if (typeof state?.draft !== 'string') return null
  const match = PREFIX.exec(state.draft)
  if (match === null) return null
  return { question: state.draft.slice(match[0].length).trim(), originalDraft: state.draft }
}

// A private manual answer is not a chat message. Keep a small transient history
// in this client only. Delivered opinions are replaced by their Host projection.
export function createAdvisorJournal() {
  const sessions = new Map(), listeners = new Set()
  const read = id => sessions.get(id) ?? EMPTY
  const notify = () => { for (const listener of listeners) listener() }
  function update(id, rows) {
    sessions.delete(id)
    if (rows.length) sessions.set(id, rows.slice(-6))
    if (sessions.size > 32) sessions.delete(sessions.keys().next().value)
    notify()
  }
  return {
    read,
    anchors: () => [...sessions.values()].flatMap(rows => rows.map(row => row.anchor).filter(Boolean)),
    replace(id, key, row) { update(id, read(id).map(item => item.id === key ? { ...row, anchor: item.anchor } : item)) },
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener) },
    add(id, row) { update(id, [...read(id), row]) },
    remove(id, key) { update(id, read(id).filter(row => row.id !== key)) },
    clear() { sessions.clear(); notify() },
  }
}

const errorKeys = new Map([
  ['advisor-route', 'route'], ['advisor-timeout', 'timeout'], ['busy', 'running'], ['disabled', 'disabled'],
  ['forbidden', 'forbidden'], ['input-too-large', 'large'], ['cancelled', 'cancelled'], ['unavailable', 'unavailable'],
])
function failureKey(error) {
  const code = typeof error?.code === 'string' ? error.code.replace(/^chatToolbox\//u, '') : ''
  return 'advisor.' + (errorKeys.get(code) ?? 'failed')
}

/** One cancellable request per session. Never replace a draft with the answer. */
export function createAdvisorController(deps) {
  const active = new Map(), listeners = new Set()
  const getSnapshot = id => active.get(id)
  const notify = (facade, level, text) => {
    try { facade?.notify?.(level, text) } catch { /* The session was released. */ }
  }
  const publish = () => { for (const listener of listeners) listener() }
  const current = run => active.get(run.id)?.run === run
  const recordsVisible = () => !!deps.journal && deps.showRecords?.() !== false
  // Plain-text slash picks are handled outside the normal message sender.
  // Consume a successful question only if the user has not edited it since Enter.
  function consume(run) {
    try {
      const state = run.facade?.state?.getSnapshot?.()
      if (state?.phase !== 'plain' || !Number.isSafeInteger(run.rev) || state.draftRev !== run.rev
        || state.attachmentIds?.length || state.occurrences?.length || state.draft.trim() !== run.line) return
      run.facade.setDraft('')
    } catch { /* A released editor cannot consume a draft. */ }
  }
  function finish(run, row) {
    if (!current(run)) return false
    active.delete(run.id)
    run.detach()
    if (row && recordsVisible()) deps.journal.replace(run.id, run.key, row)
    else deps.journal?.remove(run.id, run.key)
    publish()
    return true
  }
  async function execute(run) {
    const { id, question, facade, controller } = run
    const { signal } = controller
    try {
      const response = await deps.review({ sessionId: id, question }, signal)
      if (signal.aborted || !current(run)) return
      const value = response?.ok ? response.value : undefined
      if (typeof value?.text !== 'string' || !value.text.trim()) throw response?.error ?? new Error('Empty response')
      const row = { id: value.id ?? run.key + '-done', provider: value.provider, model: value.model,
        trigger: 'manual', reason: value.reason ?? '', text: value.text, elapsedMs: value.elapsedMs ?? Date.now() - run.start,
        status: value.delivered ? 'pending' : 'private', live: !!value.delivered }
      finish(run, row)
      if (!recordsVisible()) notify(facade, 'info', value.text)
      consume(run)
    } catch (error) {
      if (!current(run) || signal.aborted) return
      const key = failureKey(error)
      finish(run, { id: run.key, trigger: 'manual', elapsedMs: Date.now() - run.start,
        status: key === 'advisor.timeout' ? 'timeout' : 'failed', errorKey: key })
      if (!recordsVisible()) notify(facade, 'error', deps.t(key))
    }
  }
  function cancel(id) {
    const run = active.get(id)?.run
    if (!run || !finish(run)) return false
    run.controller.abort()
    return true
  }
  let serial = 0
  function start(id, session, facade, question, parentSignal, line) {
    if (parentSignal?.aborted) return false
    if (active.has(id)) {
      notify(facade, 'info', deps.t('advisor.running'))
      return false
    }
    const controller = new AbortController()
    const run = { id, facade, question, line, controller, start: Date.now(), key: `manual-${Date.now()}-${++serial}` }
    try { run.rev = facade?.state?.getSnapshot?.().draftRev } catch { /* Do not edit an unavailable draft. */ }
    const abort = () => { if (current(run)) cancel(id) }
    parentSignal?.addEventListener('abort', abort, { once: true })
    run.detach = () => parentSignal?.removeEventListener('abort', abort)
    active.set(id, { run })
    if (recordsVisible()) {
      deps.journal.add(id, { id: run.key, anchor: deps.anchorFor?.(id), status: 'running', cancel: abort, trigger: 'manual' })
    } else notify(facade, 'info', deps.t('advisor.running'))
    publish()
    void execute(run)
    return true
  }
  return {
    active, getSnapshot, start, cancel,
    async matchEnter(session, line, signal, envelope) {
      const parsed = readAdvisorInput({ draft: line })
      const id = session?.sessionId
      if (!parsed || typeof id !== 'string') return undefined
      let facade
      try { facade = deps.inputFor(id) } catch { /* Released scope. */ }
      if (!facade && !recordsVisible()) throw new Error(deps.t('advisor.unavailable'))
      if (envelope?.attachments > 0) throw new Error(deps.t('advisor.attachments'))
      if (!parsed.question) notify(facade, 'info', deps.t('advisor.empty'))
      else start(id, session, facade, parsed.question, signal, line.trim())
      return 'handled'
    },
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener) },
    dispose() { for (const id of [...active.keys()]) cancel(id); listeners.clear() },
  }
}

/** A pick replaces only the guarded leading token. The composer owns the
 * insertion, caret, undo history and all unrelated draft content. */
export function registerAdvisorCommand(ctx, controller, t) {
  return ctx.inputTriggers.registerSource({
    trigger: '/', name: 'chat-toolbox-advisor', order: 6, showGroupTitle: false,
    async candidates(_session, { position, query }) {
      if (position !== 'leading' || !ADVISOR_COMMAND.startsWith(query.toLowerCase())) return []
      return [{ name: ADVISOR_COMMAND, label: t('advisor.menuLabel'), description: t('advisor.commandDescription') }]
    },
    onPick() { return { text: '/advisor ' } },
    matchEnter: controller.matchEnter,
  })
}
