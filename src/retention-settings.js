/**
 * Retention and cleanup settings for message snapshots and undo-recall data.
 * Shared by the host (enforcement) and the client settings page (validation).
 */

/** Defaults match the plugin's behavior before these settings existed. */
export const RETENTION_DEFAULTS = Object.freeze({
  maxMessages: 100,
  maxRedo: 20,
  maxAgeDays: 0,
  pruneOnLimit: true,
  pruneOnStartup: true,
  pruneIntervalMinutes: 0,
  persist: true,
})

/** Integer bounds; 0 means "off" for maxAgeDays and pruneIntervalMinutes. */
export const RETENTION_LIMITS = Object.freeze({
  maxMessages: { min: 1, max: 10000 },
  maxRedo: { min: 1, max: 1000 },
  maxAgeDays: { min: 0, max: 3650 },
  pruneIntervalMinutes: { min: 0, max: 10080 },
})

export const INTEGER_KEYS = Object.freeze(['maxMessages', 'maxRedo', 'maxAgeDays', 'pruneIntervalMinutes'])
export const BOOLEAN_KEYS = Object.freeze(['pruneOnLimit', 'pruneOnStartup', 'persist'])

/** Unwrap a live (volatile) config handle; plain values pass through. */
export function readLive(value) {
  if (value !== null && typeof value === 'object' && !Array.isArray(value) && typeof value.get === 'function') {
    try { return value.get() } catch { return undefined }
  }
  return value
}

/**
 * Parse one integer setting. Returns `{ ok, value, error }`; `error` is
 * 'notInteger' or 'outOfRange'. Accepts numbers and numeric strings.
 */
export function parseIntegerSetting(key, raw) {
  const limits = RETENTION_LIMITS[key]
  const text = typeof raw === 'string' ? raw.trim() : raw
  const value = typeof text === 'number' ? text : (text === '' || text === undefined || text === null ? Number.NaN : Number(text))
  if (!Number.isSafeInteger(value)) return { ok: false, error: 'notInteger' }
  if (value < limits.min || value > limits.max) return { ok: false, error: 'outOfRange' }
  return { ok: true, value }
}

/**
 * Normalize any config shape into valid settings. Every invalid or missing
 * field falls back to its default independently and is reported in `issues`.
 */
export function normalizeRetention(config) {
  const settings = { ...RETENTION_DEFAULTS }
  const issues = []
  for (const key of INTEGER_KEYS) {
    const raw = readLive(config?.[key])
    if (raw === undefined || raw === null) continue
    const parsed = parseIntegerSetting(key, raw)
    if (parsed.ok) settings[key] = parsed.value
    else issues.push(`${key}: ${parsed.error}, using default ${RETENTION_DEFAULTS[key]}`)
  }
  for (const key of BOOLEAN_KEYS) {
    const raw = readLive(config?.[key])
    if (raw === undefined || raw === null) continue
    if (typeof raw === 'boolean') settings[key] = raw
    else issues.push(`${key}: not a boolean, using default ${RETENTION_DEFAULTS[key]}`)
  }
  return { settings, issues }
}
