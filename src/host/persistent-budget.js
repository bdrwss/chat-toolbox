import { z } from 'zod'
import catalog from '../vendor/astra-persistent.json' with { type: 'json' }
import { isAstraPersistent } from './astra-efforts.js'

export const clockSource = 'chat-toolbox/persistent-clock'
export const budget = catalog.persistent_turn_budget
export const modeInstructions = catalog.persistent_instructions
const budgetMs = budget.budget_seconds * 1000
const refreshIntervalMs = (budget.refresh_interval_seconds ?? 0) * 1000

// Sampling has no side effects. A rejected pre-step, clock read or UI tick can
// never renew a window. Only an admitted clock snapshot advances the projection.
export function sampleWindow(open, now) {
  const start = Math.floor(open.at / 1000) * 1000
  const window = open.window ?? { firstTurn: open.turn, startedAt: start, anchorAt: start, refreshCount: 0 }
  if (!refreshIntervalMs || now - window.anchorAt < refreshIntervalMs) return window
  return { ...window, anchorAt: now, refreshCount: window.refreshCount + 1 }
}

export function deadlineOf(window) {
  return window.anchorAt + budgetMs
}

const timestamp = z.number().int().min(0).max(8_640_000_000_000_000 - budgetMs)
const windowSchema = z.object({
  firstTurn: z.number().int(), startedAt: timestamp, anchorAt: timestamp, refreshCount: z.number().int().min(0),
})
const viewSchema = z.object({
  startedAt: timestamp, anchorAt: timestamp, deadline: z.number().int(), refreshCount: z.number().int().min(0),
  refreshIntervalMs: z.number().int().min(0), endedAt: timestamp.nullable(),
  phase: z.enum(['running', 'waiting', 'paused', 'blocked', 'interrupted', 'complete', 'error']),
}).nullable()
const stateSchema = z.object({
  child: z.boolean(), disabled: z.boolean(),
  open: z.object({
    at: timestamp, turn: z.number().int(), window: windowSchema.nullable(),
    lastSample: timestamp.nullable(), goalId: z.string().nullable(),
  }).nullable(),
  goal: z.object({ id: z.string(), phase: z.enum(['active', 'paused', 'blocked', 'complete']), window: windowSchema.nullable() }).nullable(),
  interrupted: windowSchema.nullable(), view: viewSchema,
})

function status(window, phase, at) {
  const endedAt = phase === 'running' || phase === 'waiting' ? null : at
  const { startedAt, anchorAt, refreshCount } = window
  return { startedAt, anchorAt, deadline: deadlineOf(window), refreshCount, refreshIntervalMs, phase, endedAt }
}

function changeGoal(state, data, time) {
  const { open } = state
  if (data.operation === 'clear') {
    // The cancelled turn can still commit tool results and a closing event.
    // Do not resurrect a cleared clock, or clear an unrelated one-off task.
    const clearingOpen = open?.goalId != null && open.goalId === state.goal?.id
    return { ...state, goal: null, interrupted: null, open: clearingOpen ? null : open,
      view: clearingOpen || (!open && state.goal?.window) ? null : state.view }
  }
  if (typeof data.goal?.id !== 'string' || !['active', 'paused', 'blocked', 'complete'].includes(data.goal.phase)) return state
  const { id, phase } = data.goal
  const sameGoal = state.goal?.id === id
  // create_goal can run halfway through an ordinary first turn. Adopt that
  // turn's original window. Resuming a paused goal recovers its own window,
  // even if a separate one-off request was answered while it was paused.
  const attached = open && (open.goalId === id || phase === 'active')
  const window = (sameGoal ? state.goal.window : null) ?? (attached ? open.window : null)
  const goal = { id, phase, window }
  const next = { ...state, goal, interrupted: null }
  if (attached) next.open = { ...open, goalId: id, window }
  if (window && (!open || attached)) {
    next.view = status(window, phase === 'active' ? (attached ? 'running' : 'waiting') : phase, time)
  } else if (!sameGoal && !attached) next.view = null
  return next
}

function endTurn(state, reason, time) {
  const { open, goal } = state
  const next = { ...state, open: null }
  if (open?.lastSample == null) return next
  const attached = open.goalId && goal?.id === open.goalId
  if (attached && goal.phase !== 'active') return next
  const recoverable = reason.kind === 'interrupted' || (reason.kind === 'aborted' && reason.reason?.kind === 'disposed')
  if (recoverable && !attached) next.interrupted = open.window
  const phase = reason.kind === 'completed' ? (attached ? 'waiting' : 'complete')
    : reason.kind === 'error' ? 'error' : reason.kind === 'blocked' ? 'blocked' : 'interrupted'
  next.view = status(open.window, phase, time)
  return next
}

function fold(state, { type, data, time }) {
  if (state.child) return state
  switch (type) {
    case 'session/end-seed':
      // Never inherit a parent's live clock or authorization in a fork.
      if (!data.inherited) return state
      return { ...initial(), goal: state.goal && { ...state.goal, window: null } }
    case 'model/selection': {
      if (isAstraPersistent(data)) return state.disabled ? { ...state, disabled: false } : state
      return { ...state, disabled: true, view: null, interrupted: null,
        goal: state.goal && { ...state.goal, window: null },
        open: state.open && { ...state.open, window: null, lastSample: null } }
    }
    case 'goal/change': return changeGoal(state, data, time)
    case 'turn/start': {
      const goal = state.goal?.phase === 'active' ? state.goal : null
      return { ...state, open: { turn: data.turn, at: time, goalId: goal?.id ?? null,
        window: goal ? goal.window : state.interrupted, lastSample: null } }
    }
    case 'turn/end': return endTurn(state, data.reason, time)
    case 'user/message': {
      const { open, goal } = state
      const { source } = data
      if (!open || state.disabled || source.kind !== clockSource || source.turn !== open.turn) return state
      const now = source.sampledAt
      if (!Number.isSafeInteger(now) || now < 0 || now > 8_640_000_000_000_000 - budgetMs) return state
      const window = sampleWindow(open, now)
      const attached = open.goalId && goal?.id === open.goalId
      const next = { ...state, interrupted: null, open: { ...open, window, lastSample: now } }
      if (attached && goal.phase !== 'active') return next
      if (attached && goal.window !== window) next.goal = { ...goal, window }
      if (window !== open.window || open.lastSample === null) next.view = status(window, 'running', time)
      return next
    }
    default: return state
  }
}

function initial(header) {
  return { child: header?.origin === 'subagent', disabled: false, open: null, goal: null, interrupted: null, view: null }
}

export const persistentProjection = {
  key: 'toolboxPersistent', stateVersion: 2, stateSchema, init: initial, apply: fold,
  wire: { summary: false, viewSchema, view: state => state.view },
}
