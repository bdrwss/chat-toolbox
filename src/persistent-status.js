import React, { useEffect, useId, useMemo, useState } from 'react'

/**
 * The Host publishes this Client projection key only while a Persistent run is
 * active. A key the store has never seen reads `undefined`; outside Persistent
 * mode the Host publishes `null`. Both mean "no status to show".
 */
export const PERSISTENT_PROJECTION_KEY = 'toolboxPersistent'

/**
 * `conversation.composer.dock` is a list of ambient cells BELOW the composer
 * card. A fresh id is added beside the shipped `activity` (0) and `usage` (1)
 * cells, so this status never takes space from the input bar itself.
 */
export const PERSISTENT_DOCK_ID = 'chat-toolbox-persistent-status'
export const PERSISTENT_DOCK_ORDER = 20

export const PERSISTENT_PHASES = Object.freeze([
  'running', 'waiting', 'paused', 'blocked', 'interrupted', 'complete', 'error',
])

const PHASE_TONES = Object.freeze({
  running: 'brand',
  waiting: 'warn',
  paused: 'idle',
  blocked: 'warn',
  interrupted: 'error',
  complete: 'success',
  error: 'error',
})

const TONE_COLORS = Object.freeze({
  brand: 'var(--dsw-alias-brand-primary, Highlight)',
  warn: 'var(--dsw-alias-state-warn-primary, DarkOrange)',
  idle: 'var(--dsw-alias-state-idle-primary, GrayText)',
  error: 'var(--dsw-alias-state-error-primary, Tomato)',
  success: 'var(--dsw-alias-state-success-primary, Green)',
})

const finite = value => typeof value === 'number' && Number.isFinite(value)
const pad = value => String(value).padStart(2, '0')

/**
 * Fail closed: an absent, malformed or unknown-phase projection hides the dock
 * instead of showing guesses. `anchorAt` is kept for completeness but is not
 * needed for the visible calculation; `refreshIntervalMs` is optional so an
 * older Host still gets a truthful "on request" note.
 */
export function normalizePersistentProjection(value) {
  if (value === null || value === undefined || typeof value !== 'object') return null
  if (!PERSISTENT_PHASES.includes(value.phase)) return null
  if (!finite(value.startedAt) || !finite(value.deadline) || !finite(new Date(value.deadline).getTime())) return null
  if (value.endedAt !== null && value.endedAt !== undefined && !finite(value.endedAt)) return null
  if (!finite(value.refreshCount)) return null
  return {
    startedAt: value.startedAt,
    anchorAt: finite(value.anchorAt) ? value.anchorAt : null,
    deadline: value.deadline,
    endedAt: value.endedAt === undefined ? null : value.endedAt,
    refreshCount: Math.max(0, Math.trunc(value.refreshCount)),
    refreshIntervalMs: finite(value.refreshIntervalMs) && value.refreshIntervalMs > 0
      ? value.refreshIntervalMs
      : null,
    phase: value.phase,
  }
}

/** A frozen `endedAt` wins; otherwise the local clock supplies the instant. */
export function frozenAt(state, now) {
  return state.endedAt !== null ? state.endedAt : now
}

export function elapsedMs(state, now) {
  return Math.max(0, frozenAt(state, now) - state.startedAt)
}

/** Negative means the budget is already spent; the UI says so explicitly. */
export function remainingMs(state, now) {
  return state.deadline - frozenAt(state, now)
}

/** Compact, locale-independent HH:MM:SS (hours are not capped at 24). */
export function formatDuration(ms) {
  const seconds = Math.max(0, Math.floor((finite(ms) ? ms : 0) / 1000))
  return `${pad(Math.floor(seconds / 3600))}:${pad(Math.floor((seconds % 3600) / 60))}:${pad(seconds % 60)}`
}

/** Deadline always carries a calendar date and an explicit time zone name. */
export function formatDeadline(ms, locale, timeZone) {
  if (!finite(ms)) return ''
  try {
    return new Intl.DateTimeFormat(locale || undefined, {
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
      hourCycle: 'h23', timeZoneName: 'short',
      ...(timeZone ? { timeZone } : {}),
    }).format(new Date(ms))
  } catch {
    return new Date(ms).toISOString()
  }
}

export function phaseLabelOf(phase, t) {
  return t(`persistent.phase.${phase}`)
}

export function phaseToneOf(phase) {
  return PHASE_TONES[phase] ?? 'idle'
}

const h = React.createElement

/**
 * Compact Persistent status for `conversation.composer.dock`.
 *
 * Only the local clock ticks (once a second by default). It never renews the
 * budget, never calls the server, and `endedAt` freezes it. The phase text is
 * the sole polite live region; per-second numbers are not live so screen
 * readers are not flooded.
 */
export function PersistentStatusDock({
  useProjection,
  t,
  locale,
  timeZone,
  now: nowFn,
  tickMs = 1000,
}) {
  const state = normalizePersistentProjection(useProjection(PERSISTENT_PROJECTION_KEY))
  const now = nowFn ?? Date.now
  const [clock, setClock] = useState(now)
  const noteId = useId()

  const frozen = state !== null && state.endedAt !== null
  useEffect(() => {
    if (!state || frozen) return undefined
    setClock(now())
    const id = setInterval(() => setClock(now()), tickMs)
    return () => clearInterval(id)
    // The projection fields, not the clock value, decide whether a timer exists.
  }, [
    state?.startedAt, state?.endedAt, state?.deadline, state?.phase, frozen, tickMs, now,
  ])

  const deadlineText = useMemo(() => state ? formatDeadline(state.deadline, locale, timeZone) : '',
    [state?.deadline, locale, timeZone])

  if (!state) return null

  const at = frozenAt(state, clock)
  const elapsed = formatDuration(elapsedMs(state, at))
  const remaining = remainingMs(state, at)
  const remainingText = remaining < 0
    ? `${formatDuration(-remaining)} ${t('persistent.overdue')}`
    : formatDuration(remaining)
  const deadlineIso = new Date(state.deadline).toISOString()
  const tone = phaseToneOf(state.phase)
  const due = !frozen && state.anchorAt !== null && state.refreshIntervalMs !== null && at - state.anchorAt >= state.refreshIntervalMs
  const refreshNote = due ? t('persistent.due') : state.refreshIntervalMs !== null
    ? t('persistent.refreshNote', { interval: state.refreshIntervalMs / 3_600_000 })
    : t('persistent.refreshNotePlain')
  const resume = ['waiting', 'interrupted', 'paused'].includes(state.phase) ? ` ${t('persistent.resume')}` : ''
  const row = (key, value) => h('div', null, h('dt', null, t(`persistent.${key}`)), h('dd', null, value))
  return h('details', {
    key: state.startedAt,
    'aria-label': t('persistent.label'),
    className: 'dsh-pt-status',
    'data-chat-toolbox-persistent': '',
    'data-phase': state.phase,
    'data-overdue': String(remaining < 0),
    onKeyDown(event) {
      if (event.key === 'Escape' && !event.nativeEvent?.isComposing && event.currentTarget.open) {
        event.stopPropagation()
        event.currentTarget.open = false
      }
    },
  },
    h('summary', { title: t('persistent.label'), 'aria-describedby': noteId },
      h('span', { role: 'status', style: { color: TONE_COLORS[tone] } }, phaseLabelOf(state.phase, t)),
      h('span', { className: 'dsh-pt-elapsed' }, `${t('persistent.elapsed')} ${elapsed}`),
      h('span', { style: remaining < 0 ? { color: TONE_COLORS.error } : undefined },
        remaining < 0 ? remainingText : `${t('persistent.left')} ${remainingText}`)),
    h('dl', null, row('elapsed', elapsed), row('remaining', remainingText),
      row('deadline', h('time', { dateTime: deadlineIso }, deadlineText)), row('refreshes', String(state.refreshCount))),
    h('p', { className: 'dsh-pt-note', id: noteId }, refreshNote + resume),
  )
}
