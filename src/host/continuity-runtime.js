import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { createUserMessage } from '@deepseek-ai/dsh-llm'
import { enabled } from '../config/domains.js'
import { readJson, writeJson } from '../shared/json-store.js'
import { failure } from '../shared/remote-error.js'
import { evidenceWorkspace } from './change-evidence.js'
import { rootSession } from './advisor-state.js'
import { humanRequest } from './advisor-context.js'
import { continuityProjection, continuitySummary } from './coding-continuity.js'

const source = 'chat-toolbox/continuity'
const hash = text => createHash('sha256').update(text).digest('hex')
const stale = () => failure('stale', 'Refresh task records')
const resume = /^(?:继续|继续之前的任务|继续上次任务|continue|keep going|resume previous task)[。.!！]?$/iu

// Persist only a deletion boundary, never a transcript or summary. A damaged
// boundary must block replay until the user explicitly clears the session again.
function boundary(path) {
  const { value, error } = readJson(path, undefined, data => data.after, -1)
  if (error || !Number.isSafeInteger(value) || value < -1) throw stale()
  return value
}

export function continuityRuntime(service, directory) {
  const pending = new WeakMap(), sent = new WeakMap(), busy = new WeakSet()
  const on = key => enabled(service.config, key)
  function capture(sessionId, signal, automatic) {
    signal?.throwIfAborted()
    service.lifetime?.signal.throwIfAborted()
    if (!on(automatic ? 'codingResumeEnabled' : 'codingContinuityPanelEnabled')) throw failure('disabled', 'Task records disabled')
    const { agent, cwd } = evidenceWorkspace(service, sessionId)
    const session = agent?.session
    if (session?.id !== sessionId || !rootSession(session.header) || !Number.isSafeInteger(session.seq)) throw stale()
    const workspace = service.ctx.workspaceRegistry?.list?.().find(w => w.sessionIds?.includes(sessionId))
    if (workspace?.path && workspace.path !== cwd) throw stale()
    const path = join(directory, 'continuity', hash(sessionId) + '.json')
    const flags = { cwd, decisions: on('codingDecisionEnabled'), failures: on('codingFailuresEnabled') }
    const token = hash(JSON.stringify([sessionId, session.seq, flags, on('codingResumeEnabled')]))
    return { agent, session, path, flags, token, inherited: session.inheritedEventCount ?? 0 }
  }

  async function report({ sessionId, action = 'view', token }, signal) {
    const snap = capture(sessionId, signal, false)
    if (action === 'clear') {
      if (token !== snap.token) throw stale()
      try { writeJson(snap.path, { after: snap.session.seq - 1 }) } catch { throw failure('unavailable', 'Could not clear task records') }
      pending.delete(snap.session)
      return { records: [], summary: '', token: snap.token }
    }
    const events = await snap.session.readEvents()
    check(snap, signal, false)
    let after
    try { after = boundary(snap.path) } catch { return { records: [], summary: '', token: snap.token, damaged: true } }
    const state = continuityProjection(sessionId, events, { ...snap.flags, after: Math.max(after, snap.inherited - 1) })
    const summary = on('codingResumeEnabled') ? continuitySummary(state) : ''
    if (action === 'resume') {
      if (!summary || token !== snap.token) throw stale()
      pending.set(snap.session, { digest: hash(summary), seq: snap.session.seq })
    }
    return { records: state.records, token: snap.token, summary }
  }

  function check(snap, signal, automatic) {
    const current = capture(snap.session.id, signal, automatic)
    if (current.session !== snap.session || current.agent !== snap.agent || current.token !== snap.token) throw stale()
  }

  function mount(ctx) {
    ctx.on('session/event', (session, event) => {
      if (!on('codingResumeEnabled')) { pending.delete(session); return }
      if (pending.get(session)?.digest) return
      if (event.type === 'compaction/end' || (event.type === 'goal/change' && event.data?.goal?.phase === 'active')) pending.set(session, event.seq)
    })
    ctx.on('agent/pre-step', async ({ agent, signal, step, turn }, next) => {
      const decision = await next()
      const session = agent?.session
      if (decision.kind !== 'enter' || !session || signal.aborted || !on('codingResumeEnabled') || busy.has(session)) return decision
      const inputs = decision.messages.map(humanRequest).filter(Boolean)
      const trigger = pending.get(session)
      if (trigger === undefined && step !== 1) return decision
      pending.delete(session)
      if (inputs.some(text => !resume.test(text))) return decision
      busy.add(session)
      try {
        const snap = capture(session.id, signal, true)
        if (snap.agent !== agent || snap.session !== session) return decision
        const events = await session.readEvents()
        check(snap, signal, true)
        const after = boundary(snap.path)
        const history = events.filter(e => e.seq > after && e.seq >= snap.inherited)
        const latest = history.findLast(e => e.type === 'user/message' && humanRequest(e.data) && (!e.surfaceOp || e.surfaceOp === 'append'))
        const start = history.findLast(e => e.type === 'turn/start')?.seq ?? -1
        const explicit = inputs.length || (step === 1 && latest?.seq > start && resume.test(humanRequest(latest.data)))
        const index = history.findIndex(e => e.seq === trigger)
        const event = history[index]
        const before = history.slice(0, Math.max(index, 0))
        const previous = before.findLast(e => e.type === 'goal/change')?.data.goal
        const resumed = event?.type === 'goal/change' && previous?.phase === 'paused' && previous.id === event.data.goal.id
        const compacted = event?.type === 'compaction/end' && !event.data?.error && !event.data?.aborted
          && before.findLast(e => e.type.startsWith('compaction/'))?.type === 'compaction/summary'
        const manual = trigger?.digest && on('codingContinuityPanelEnabled') && session.seq >= trigger.seq
        if (!explicit && !resumed && !compacted && !manual) return decision
        if (!explicit && latest?.seq > (manual ? trigger.seq - 1 : trigger)) return decision
        const key = explicit ? `turn:${turn}` : manual ? `manual:${trigger.seq}` : `event:${trigger}`
        if (sent.get(session) === key || history.some(e => e.type === 'user/message' && e.data?.source?.kind === source && e.data.source.key === key)) return decision
        const state = continuityProjection(session.id, history, snap.flags)
        const text = continuitySummary(state)
        if (!text || (manual && hash(text) !== trigger.digest) || agent.inbox?.nextStep?.length || agent.inbox?.nextTurn?.length) return decision
        const message = createUserMessage({ content: [{ type: 'text', text }], source: { kind: source, form: 'notice', summary: 'Task context', key } })
        sent.set(session, key)
        return { ...decision, messages: [...decision.messages, message] }
      } catch { return decision } finally { busy.delete(session) }
    })
  }
  return { report, mount }
}
