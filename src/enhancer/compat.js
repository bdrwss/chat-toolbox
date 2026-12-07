import { DEFAULT_PROFILE_ID } from './profiles.js'

/**
 * Compatibility helpers that keep the plugin degrading instead of crashing when
 * DSH changes the shape of an internal value between releases.
 */

/** Unwrap a live (volatile) config handle; plain values pass through. */
export function readLive(value) {
  if (value !== null && typeof value === 'object' && !Array.isArray(value) && typeof value.get === 'function') {
    try { return value.get() } catch { return undefined }
  }
  return value
}

function isProfile(value) {
  return value !== null && typeof value === 'object'
    && ['id', 'name', 'provider', 'model', 'prompt'].every(key => typeof value[key] === 'string' && value[key] !== '')
    && typeof value.temperature === 'number' && Number.isFinite(value.temperature)
}

/**
 * Read the profile selection from any supported config shape. Unreadable values
 * fall back to the built-in default profile and report why.
 */
export function readProfileConfig(config) {
  const issues = []
  const rawActive = readLive(config?.activeProfile)
  const rawProfiles = readLive(config?.profiles)
  let profiles = []
  if (rawProfiles !== undefined && rawProfiles !== null) {
    const list = Array.isArray(rawProfiles) ? rawProfiles
      : (typeof rawProfiles?.[Symbol.iterator] === 'function' ? [...rawProfiles] : null)
    if (list === null) issues.push('profiles has an unsupported shape')
    else {
      profiles = list.filter(isProfile).map(profile => ({
        ...profile, reasoningEffort: typeof profile.reasoningEffort === 'string' ? profile.reasoningEffort : '',
      }))
      if (profiles.length !== list.length) issues.push('some profiles were unreadable and were skipped')
    }
  }
  let activeProfile = DEFAULT_PROFILE_ID
  if (typeof rawActive === 'string' && rawActive !== '') activeProfile = rawActive
  else if (rawActive !== undefined && rawActive !== null) issues.push('activeProfile has an unsupported shape')
  return { activeProfile, profiles, issues }
}

/** Every Client capability the enhancement surfaces can use. */
export const CLIENT_CAPABILITIES = ['slots', 'slots.entries', 'contextMenus', 'configForms']

/**
 * Report which DSH capabilities the client half depends on are missing.
 *
 * Each surface owns a different subset: the settings page needs slots and
 * configuration forms, the right-click menu needs `contextMenus`, and the merged
 * bundle registers them from separate nested contexts. Pass the subset a caller
 * actually needs so a deliberately separate surface is not reported missing.
 */
export function missingClientCapabilities(ctx, expected = CLIENT_CAPABILITIES) {
  const missing = []
  if (expected.includes('slots') && (typeof ctx?.slots?.inject !== 'function' || typeof ctx?.slots?.register !== 'function')) missing.push('slots')
  if (expected.includes('slots.entries') && typeof ctx?.slots?.entries !== 'function') missing.push('slots.entries')
  if (expected.includes('contextMenus') && typeof ctx?.contextMenus?.register !== 'function') missing.push('contextMenus')
  if (expected.includes('configForms') && typeof ctx?.configForms?.get !== 'function') missing.push('configForms')
  return missing
}
