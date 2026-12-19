import { createHash } from 'node:crypto'
import { z } from 'zod'
import { humanRequest, isAdvisorTool } from './advisor-context.js'

export const ADVISOR_SOURCE = 'chat-toolbox/advisor'
export const ADVISOR_PROJECTION = 'toolboxAdvisor'
export const DECISIONS = ['accepted', 'partial', 'rejected']
export const TRIGGERS = ['manual', 'decision', 'plan', 'failures', 'changes', 'complex', 'delivery']
const number = z.number().int().min(0)
const line = z.string().max(1024)
const recordSchema = z.object({
  id: line, provider: line, model: line, elapsedMs: number,
  trigger: z.enum(TRIGGERS), reason: line, text: z.string().max(8192),
  status: z.enum(['pending', 'failed', 'timeout']),
})
const resultSchema = z.object({ id: line, decision: z.enum(DECISIONS), reason: line })
const viewSchema = z.array(recordSchema.extend({
  turn: number, live: z.boolean(), decision: z.enum(DECISIONS).nullable(), assessment: line,
  callId: z.string().optional(),
})).max(24)
const stateSchema = z.object({
  child: z.boolean(), records: viewSchema,
  open: z.object({
    turn: number, step: number, human: z.boolean(), plan: z.boolean(), complex: z.boolean(), timeline: z.boolean(),
    failures: number, changes: number, calls: z.array(z.object({ id: z.string(), name: z.string() })),
    count: number, lastStep: number, delivery: z.boolean(), reviewedPlan: z.boolean(),
    lastTrigger: z.string(), failureKey: line.optional(), repeated: number.optional(),
  }).nullable(),
})

export function rootSession(header) {
  return !!header && header.origin !== 'subagent' && header.origin !== 'side'
}

function initial(header) {
  return { child: !rootSession(header), open: null, records: [] }
}

function openTurn(turn) {
  return { turn, step: 0, human: false, plan: false, complex: false, timeline: false, failures: 0, changes: 0, calls: [],
    count: 0, lastStep: 0, reviewedPlan: false, delivery: false, lastTrigger: '' }
}

function admit(state, raw, callId) {
  const parsed = recordSchema.safeParse(raw)
  if (!parsed.success || state.records.some(record => record.id === parsed.data.id)) return state
  const { open } = state
  const row = { ...parsed.data, ...(callId ? { callId } : {}), turn: open.turn, live: true, decision: null, assessment: '' }
  const records = [...state.records.slice(-23), row]
  if (row.trigger === 'manual') return { ...state, records }
  return { ...state, records, open: { ...open, count: open.count + 1, failures: 0, changes: 0,
    lastStep: open.step, lastTrigger: row.trigger, complex: false, failureKey: '', repeated: 0,
    reviewedPlan: open.reviewedPlan || row.trigger === 'plan', delivery: open.delivery || row.trigger === 'delivery' } }
}

export function pendingAdvice(state, id) {
  return state.records.find(row => row.id === id && row.live && row.turn === state.open?.turn
    && row.status === 'pending' && !row.decision)
}

function assess(state, raw) {
  const parsed = resultSchema.safeParse(raw)
  if (!parsed.success) return state
  const { id, decision, reason } = parsed.data
  const pending = pendingAdvice(state, id)
  if (!pending || !reason.trim()) return state
  return { ...state, records: state.records.map(row => row === pending ? { ...row, decision, assessment: reason } : row) }
}

const edits = new Set(['edit', 'write', 'apply_patch', 'edit_file', 'write_file', 'multi_edit'])
function toolResult(state, data) {
  const { open } = state
  const call = open.calls.find(entry => entry.id === (data.message?.toolCallId ?? data.message?.source?.callId))
  if (!call) return state
  const cleared = { ...open, calls: open.calls.filter(entry => entry !== call) }
  const failed = data.message.isError === true
  if (isAdvisorTool(call.name)) {
    const next = { ...state, open: cleared }
    if (failed) return next
    return call.name === 'consult_advisor' ? admit(next, data.meta?.advisor, call.id) : assess(next, data.meta?.advisorFeedback)
  }
  let failureKey = ''
  if (failed && !['glob', 'grep', 'find', 'search'].includes(call.name)) {
    const content = data.message.content
    const text = Array.isArray(content) ? content.find(block => block?.type === 'text')?.text : content
    if (typeof text === 'string' && text.trim()) failureKey = createHash('sha256').update(call.name + '\n' + text.trim().slice(0, 4096)).digest('hex')
  }
  const repeated = failureKey ? (failureKey === open.failureKey ? (open.repeated ?? 0) + 1 : 1) : 0
  return { ...state, open: { ...cleared, failureKey, repeated, failures: failed ? open.failures + 1 : 0,
    plan: open.plan || (!failed && call.name === 'timeline_tasks'),
    timeline: open.timeline || (!failed && call.name === 'timeline_tasks'),
    changes: open.changes + (!failed && edits.has(call.name) ? 1 : 0) } }
}

// Derive only from committed events. Neither replay nor checkpoint recovery
// initiates a model call. Tool arguments, streams and raw output stay out.
function apply(state, { type, data, surfaceOp }) {
  if (state.child || (surfaceOp !== undefined && surfaceOp !== 'append')) return state
  if (type === 'session/end-seed' && data.inherited) return { ...state, open: null, records: [] }
  if (type === 'turn/start') return { ...state, open: openTurn(data.turn) }
  const { open } = state
  if (!open) return state
  switch (type) {
    case 'step/start': return { ...state, open: { ...open, step: data.step, timeline: false } }
    case 'user/message':
      if (data.source?.kind === ADVISOR_SOURCE) return admit(state, data.source.advisor)
      if (humanRequest(data)) return { ...state, open: { ...open, human: true, failureKey: '', repeated: 0 } }
      return state
    case 'assistant/message': {
      if (open.plan || data.interrupted) return state
      const prose = data.message?.content?.some(block => block.type === 'text' && block.text.trim())
      return prose ? { ...state, open: { ...open, plan: true } } : state
    }
    case 'todo/write': return { ...state, open: { ...open, plan: true, complex: data.todos.length >= 3 } }
    case 'tool/call': return { ...state, open: { ...open, calls: [...open.calls, { id: data.callId, name: data.name }] } }
    case 'tool/result': return toolResult(state, data)
    case 'turn/end': return { ...state, open: null, records: state.records.some(row => row.live)
      ? state.records.map(row => row.live ? { ...row, live: false } : row) : state.records }
    default: return state
  }
}

export const advisorProjection = {
  key: ADVISOR_PROJECTION, stateVersion: 2, stateSchema, init: initial, apply,
  wire: { summary: false, viewSchema, view: state => state.records },
}
