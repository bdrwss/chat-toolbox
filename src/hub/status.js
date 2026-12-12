/**
 * Host side of the expert / skill / connector hub: report which of the three
 * sources the running DSH exposes, so the page can explain an unavailable
 * source instead of showing an empty list.
 *
 * Every source is optional and read through the services the Host already
 * mounts. Nothing here writes, and one source that cannot be read is reported
 * as unavailable instead of failing the whole answer.
 */

/**
 * Read the agent-preset registry: how many presets exist and which one is the
 * default. A missing registry or a failing read is an unavailable source.
 * @param {unknown} presets `ctx.agentPresets`, when the Host mounts it.
 * @param {AbortSignal} [signal] Caller lifetime.
 * @returns {Promise<{ available: boolean, count: number, defaultId?: string, reason?: string }>}
 */
async function readExperts(presets, signal) {
  if (typeof presets?.list !== 'function') return { available: false, count: 0, reason: 'presets-missing' }
  try {
    signal?.throwIfAborted()
    const rows = await presets.list()
    const defaultId = typeof presets.defaultId === 'string' && presets.defaultId !== '' ? presets.defaultId : undefined
    return {
      available: true,
      count: Array.isArray(rows) ? rows.length : 0,
      ...(defaultId === undefined ? {} : { defaultId }),
    }
  } catch (error) {
    if (signal?.aborted) throw error
    return { available: false, count: 0, reason: 'presets-failed' }
  }
}

/**
 * Which skill views exist. The registry alone only sees Host-plane skills; a
 * preset's own skills are visible through the Session-addressed catalog, so the
 * page needs both answers to explain what it can and cannot list.
 * @param {unknown} skills `ctx.skills`, when the Host mounts it.
 * @param {unknown} sessionCatalog `ctx.sessionSkillCatalog`, when the Host mounts it.
 * @returns {{ registry: boolean, sessionCatalog: boolean }}
 */
function readSkills(skills, sessionCatalog) {
  return {
    registry: typeof skills?.list === 'function',
    sessionCatalog: typeof sessionCatalog?.list === 'function',
  }
}

/**
 * Reuse the MCP console's own overview, so the hub reports exactly what the
 * MCP settings page reports. A console that throws is an unavailable source.
 * @param {unknown} mcp The plugin's MCP console.
 * @returns {Promise<{ available: boolean, writable: boolean, count: number, reason?: string }>}
 */
async function readConnectors(mcp) {
  if (typeof mcp?.overview !== 'function') return { available: false, writable: false, count: 0 }
  try {
    const overview = await mcp.overview()
    const reason = typeof overview?.unavailableReason === 'string' ? overview.unavailableReason : undefined
    return {
      available: overview?.available === true,
      writable: overview?.writable === true,
      count: Array.isArray(overview?.servers) ? overview.servers.length : 0,
      ...(reason === undefined ? {} : { reason }),
    }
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
  return {
    experts: await readExperts(sources?.presets, signal),
    skills: readSkills(sources?.skills, sources?.sessionCatalog),
    connectors: await readConnectors(sources?.mcp),
  }
}
