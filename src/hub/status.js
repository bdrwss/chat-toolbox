/** Each Hub source is optional. Distinguish a failed read from an empty list. */

/** Count and display the same addressable records, even during registry startup. */
export async function readPresets(service) {
  if (typeof service?.list !== 'function') return { available: false, rows: [], reason: 'presets-missing' }
  try {
    const list = await service.list()
    if (!Array.isArray(list)) throw new Error('Expected a preset list')
    const valid = row => typeof row?.id === 'string' && row.id !== ''
    const rows = list.findIndex(row => !valid(row)) < 0 ? list : list.filter(valid)
    const { defaultId } = service
    return typeof defaultId === 'string' && defaultId ? { available: true, rows, defaultId } : { available: true, rows }
  } catch (error) {
    return { available: false, rows: [], reason: 'presets-failed', detail: String(error?.message ?? error) }
  }
}

/**
 * Read every hub source once.
 * @param {{ presets?: unknown, skills?: unknown, sessionCatalog?: unknown }} sources Live Host services.
 * @param {AbortSignal} [signal] Caller lifetime.
 * @returns {Promise<{ experts: object, skills: object }>}
 */
export async function readHubStatus(sources, signal) {
  signal?.throwIfAborted()
  const { available, rows, defaultId, reason } = await readPresets(sources?.presets)
  signal?.throwIfAborted()
  const experts = { available, count: rows.length }
  if (defaultId) experts.defaultId = defaultId
  if (reason) experts.reason = reason
  // Only the session catalog includes the active preset's own skills.
  const skills = {
    registry: typeof sources?.skills?.list === 'function',
    sessionCatalog: typeof sources?.sessionCatalog?.list === 'function',
  }
  return { experts, skills }
}
