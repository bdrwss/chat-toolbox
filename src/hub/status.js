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

async function readConnectors(mcp) {
  try {
    const { available, writable, servers, unavailableReason } = await mcp?.overview?.() ?? {}
    const count = Array.isArray(servers) ? servers.length : 0
    const result = { available: available === true, writable: writable === true, count }
    if (typeof unavailableReason === 'string') result.reason = unavailableReason
    return result
  } catch {
    return { available: false, writable: false, count: 0 }
  }
}

/**
 * Read every hub source once.
 * @param {{ presets?: unknown, skills?: unknown, sessionCatalog?: unknown, mcp?: unknown }} sources Live Host services.
 * @param {AbortSignal} [signal] Caller lifetime.
 * @returns {Promise<{ experts: object, skills: object, connectors: object }>}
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
  const connectors = await readConnectors(sources?.mcp)
  signal?.throwIfAborted()
  return { experts, skills, connectors }
}
