/**
 * Live state of the conversation-area Chinese layer, shared by the mounted guard,
 * the settings page, and the session-header toggle. The Host poll (`uiOptions`)
 * stays the authority and reconciles this state; the settings page and the header
 * button set it on a successful save so a flip reacts at once instead of waiting
 * for the next poll.
 *
 * The state starts `ready: false`. Until the Host poll or the config form has
 * answered once, nobody knows whether the user saved the feature off, so the
 * guard sends nothing to the translator: an on-by-default guess must never ship
 * a transcript out before the saved choice is known.
 *
 * Refresh hooks live in a Set for the same reason as the slash-menu guard: DSH can
 * remount client UI, so two guards may be alive briefly; a single hook slot would
 * let the second mount overwrite the first.
 */
import { CHAT_ZH_DEFAULTS } from './dict.js'

const DEFAULT_STATE = {
  /** False until the Host poll or the config form has answered once. */
  ready: false,
  enabled: true,
  mode: 'bilingual',
  target: 'zh-CN',
  /**
   * `true` or `false` once the Host reported whether its translator service is
   * mounted; `undefined` while unknown (an older Host never says).
   */
  translator: undefined,
  translatorMode: 'host',
  dict: { ...CHAT_ZH_DEFAULTS },
  write: { token: 0, phase: 'idle' },
}

let state = { ...DEFAULT_STATE }
const listeners = new Set()
const refreshHooks = new Set()
const retryHooks = new Set()
let configWriter = null
let writeSequence = 0
let activity = { phase: 'idle', failed: 0, skipped: 0, error: null }

/** Current live state: `{ ready, enabled, mode, target, translator, dict }`. */
export function getChatZhLive() {
  return state
}

/**
 * Replace (part of) the live state and notify the guard and subscribed UI.
 * A field that the caller leaves out keeps its current value.
 * @param {{
 *   ready?: boolean, enabled?: boolean, mode?: string, target?: string,
 *   translator?: boolean, dict?: Record<string, string>
 * }} [next]
 */
export function setChatZhLive(next = {}) {
  // A field that the caller leaves out keeps its current value. A partial update
  // (dictionary refresh, a target change) must never reset the display mode back to
  // `bilingual`: that is exactly how a saved "仅中文" silently turns bilingual.
  state = {
    ready: next.ready === undefined ? state.ready : next.ready !== false,
    enabled: next.enabled === undefined ? state.enabled : next.enabled !== false,
    mode: next.mode === undefined ? state.mode : (next.mode === 'zh' ? 'zh' : 'bilingual'),
    target: typeof next.target === 'string' && next.target.trim() !== '' ? next.target.trim() : state.target,
    translator: typeof next.translator === 'boolean' ? next.translator : state.translator,
    translatorMode: next.translatorMode === 'dictionary' ? 'dictionary' : next.translatorMode === 'host' ? 'host' : state.translatorMode,
    dict: next.dict ?? state.dict,
    write: next.write && typeof next.write.phase === 'string'
      ? { token: Number(next.write.token) || state.write.token, phase: next.write.phase }
      : state.write,
  }
  for (const hook of [...refreshHooks]) {
    try { hook() } catch { /* one faulty guard must not starve the others */ }
  }
  for (const listener of [...listeners]) {
    try { listener() } catch { /* ignore subscriber errors */ }
  }
}

/** Translation activity is deliberately separate from the config state. */
export function getChatZhActivity() {
  return activity
}

export function setChatZhActivity(next = {}) {
  activity = {
    phase: ['idle', 'waiting', 'translating', 'partial', 'paused', 'error'].includes(next.phase) ? next.phase : activity.phase,
    failed: Number.isSafeInteger(next.failed) && next.failed >= 0 ? next.failed : activity.failed,
    skipped: Number.isSafeInteger(next.skipped) && next.skipped >= 0 ? next.skipped : activity.skipped,
    error: typeof next.error === 'string' || next.error === null ? next.error : activity.error,
  }
  for (const listener of [...listeners]) {
    try { listener() } catch { /* ignore subscriber errors */ }
  }
}

export function resetChatZhActivity() {
  activity = { phase: 'idle', failed: 0, skipped: 0, error: null }
  for (const listener of [...listeners]) {
    try { listener() } catch { /* ignore subscriber errors */ }
  }
  for (const hook of [...retryHooks]) {
    try { hook() } catch { /* one faulty retry hook must not block the others */ }
  }
}

export function addChatZhRetryHook(hook) {
  retryHooks.add(hook)
  return () => { retryHooks.delete(hook) }
}

/** Subscribe a React component to live-state changes; returns the disposer. */
export function subscribeChatZh(listener) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

/** Register the mounted guard's synchronous re-apply hook. */
export function addChatZhRefreshHook(hook) {
  refreshHooks.add(hook)
  return () => { refreshHooks.delete(hook) }
}

/** The settings form, once the client has one, so the header button can persist. */
export function setChatZhConfigWriter(writer) {
  configWriter = typeof writer === 'function' ? writer : null
  if (configWriter === null) writeSequence += 1
}

/** Monotonic token for header writes; stale completions cannot roll back newer ones. */
export function nextChatZhWriteToken() {
  writeSequence += 1
  return writeSequence
}

export function isCurrentChatZhWrite(token) {
  return token === writeSequence
}

/**
 * Persist `{ chatZh, chatZhMode }` through the plugin config form.
 * @returns {Promise<true | false | null>} `null` when the client has no config
 *   form to write through (the choice then lasts for this session only), `false`
 *   when the form refused the write.
 */
export function writeChatZhConfig(patch) {
  if (configWriter === null) return Promise.resolve(null)
  try {
    return Promise.resolve(configWriter(patch)).catch(() => false)
  } catch {
    return Promise.resolve(false)
  }
}

/**
 * The three-state cycle behind the header button: 双语 → 仅中文 → 关 → 双语.
 * Pure, so the button stays a thin wrapper.
 * @param {{ enabled?: boolean, mode?: string }} current
 */
export function nextChatZhState(current) {
  const enabled = current?.enabled !== false
  const mode = current?.mode === 'zh' ? 'zh' : 'bilingual'
  if (!enabled) return { enabled: true, mode: 'bilingual' }
  if (mode === 'bilingual') return { enabled: true, mode: 'zh' }
  return { enabled: false, mode }
}
