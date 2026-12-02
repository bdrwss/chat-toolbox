/**
 * Live slash-menu toggle state shared by the settings page and the mounted guard,
 * so flipping the switch reacts immediately instead of waiting for the Host poll.
 * The poll remains the authority and reconciles this state; the settings page sets
 * it on a successful save for instant feedback.
 *
 * Refresh hooks are held in a SET, not a single slot: DSH remounts client UI (the
 * activity bar does exactly this), so two guards can be alive at once. A single
 * slot would let the second mount overwrite the first, and the second dispose would
 * clear the slot entirely — leaving the first guard mounted but unable to re-apply
 * synchronously until the next DOM mutation.
 */
import { SLASH_ZH_DEFAULTS } from './dict.js'

let liveState = { enabled: true, dict: { ...SLASH_ZH_DEFAULTS } }
const refreshHooks = new Set()

/** Current live toggle + dictionary read by the guard on every pass. */
export function getSlashLive() {
  return liveState
}

/** Set the live toggle/dictionary and re-apply (or restore) every mounted guard at once. */
export function setSlashLive(enabled, dict) {
  liveState = { enabled: enabled !== false, dict: dict ?? liveState.dict }
  for (const hook of [...refreshHooks]) {
    try { hook() } catch { /* one faulty guard must not starve the others */ }
  }
}

/**
 * Register one guard's synchronous re-apply hook.
 * @param {() => void} hook
 * @returns {() => void} disposer removing just this hook
 */
export function addSlashRefreshHook(hook) {
  refreshHooks.add(hook)
  return () => { refreshHooks.delete(hook) }
}