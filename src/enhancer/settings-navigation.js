import { DEFAULT_PROFILE_ID } from './profiles.js'

export const SETTINGS_SECTION_ID = 'prompt-enhancer'

/** Shared navigation intent for the composer-to-settings deep link. */
export function createSettingsNavigation() {
  const listeners = new Set()
  return {
    request: 0,
    handled: 0,
    profileId: DEFAULT_PROFILE_ID,
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    notify() {
      for (const listener of [...listeners]) listener()
    },
  }
}

/**
 * The `openSection` action of the shell store published on a slot entry.
 * The native shell registers its live store handle on the entry ({@code store}
 * or {@code options.store}) and keeps `create()` returning that singleton.
 * @returns the action, or undefined when the occupant publishes no store.
 */
export function findOpenSection(entries) {
  for (const entry of entries) {
    for (const store of [entry?.store, entry?.options?.store]) {
      if (store === undefined || store === null) continue
      const candidates = [store]
      try { if (typeof store.create === 'function') candidates.unshift(store.create()) } catch {}
      for (const instance of candidates) {
        const action = instance?.actions?.openSection
        if (typeof action === 'function') return action
      }
    }
  }
  return undefined
}

/**
 * A failure that callers surface as “open the settings panel yourself”.
 * `code` distinguishes a still-loading shell from a foreign occupant so tests
 * and diagnostics do not have to parse the message.
 */
function settingsNavigationError(foreignShell) {
  const error = new Error(foreignShell
    ? 'Settings navigation is unavailable: the settings panel is hosted by another plugin'
    : 'Settings navigation is unavailable')
  error.code = foreignShell ? 'foreign-shell' : 'timeout'
  return error
}

/**
 * Open a settings section through the shell's store action registered on the
 * sidebar slot. The shell owns modal visibility and section selection.
 *
 * The native shell store is registered lazily — DSH mounts it only once the
 * client's `settings/describe` remote access becomes available, which can
 * happen after this menu item is clicked. So while the slot is still empty,
 * wait briefly for the shell through the slot subscription instead of failing
 * immediately.
 *
 * Another plugin may occupy the same slot with its own settings shell (for
 * example DS Bot) without publishing the store handle. DSH's slot contract has
 * no other supported way to address a section, so that case fails at once with
 * an actionable error instead of waiting out the timeout and blaming a shell
 * that did register.
 */
export function openSettingsSection(ctx, sectionId = SETTINGS_SECTION_ID, { timeoutMs = 5000 } = {}) {
  const readEntries = () => ctx.slots.entries('sidebar.settings') ?? []
  const entries = readEntries()
  const action = findOpenSection(entries)
  const open = found => {
    const result = found(sectionId)
    return typeof result?.then === 'function' ? Promise.resolve(result).then(() => true) : true
  }
  if (action) return open(action)
  if (entries.length > 0) return Promise.reject(settingsNavigationError(true))

  // Subscribe may deliver immediately. Settle once, then release the returned
  // handle before invoking the action, even when opening changes the slot.
  let unsubscribe, timer
  return new Promise((resolve, reject) => {
    const attempt = () => {
      try {
        const current = readEntries()
        const found = findOpenSection(current)
        if (found) resolve(found)
        else if (current.length > 0) reject(settingsNavigationError(true))
      } catch (error) { reject(error) }
    }
    timer = setTimeout(() => reject(settingsNavigationError(false)), timeoutMs)
    unsubscribe = ctx.slots.subscribe?.('sidebar.settings', attempt)
    attempt()
  }).finally(() => {
    clearTimeout(timer)
    try { unsubscribe?.() } catch {}
  }).then(open)
}

/** Open the settings page and ask it to reveal one profile's prompt. */
export async function openPromptConfiguration(ctx, navigation, profileId, options = {}) {
  const previousRequest = navigation.request
  const previousProfile = navigation.profileId
  navigation.request += 1
  navigation.profileId = typeof profileId === 'string' && profileId !== '' ? profileId : undefined
  try {
    const opened = await openSettingsSection(ctx, SETTINGS_SECTION_ID, options)
    navigation.notify?.()
    return opened
  } catch (error) {
    if (navigation.request === previousRequest + 1) {
      navigation.request = previousRequest
      navigation.profileId = previousProfile
    }
    throw error
  }
}