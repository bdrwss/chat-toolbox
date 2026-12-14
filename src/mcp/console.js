/**
 * Host side of the MCP settings page: read the profile's `mcp-manager` row,
 * turn its `servers` map into the view the page renders, and write one entry
 * back through the same ConfigEditor the shipped Settings page uses. Only the
 * `servers` key of the manager row is touched; runtime operations go to
 * `ctx.mcpManager`. Both services are optional, so an older DSH still loads.
 */

import {
  MANAGER_PACKAGE,
  configEqual,
  isExpression,
  normalizeEntry,
  normalizeStatus,
  serializeEntry,
  setOwnKey,
  validateDraft,
} from '../shared/mcp-draft.js'
import { safeDiagnostic, toolCallCount } from './health.js'

/** Probe budget handed to the manager; it also has its own internal deadline. */
const PROBE_TIMEOUT_MS = 30_000

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function plainObject(value) {
  return isPlainObject(value) ? value : {}
}

/**
 * The `servers` map of one config object. A `servers` written as a `!!js`
 * expression is opaque to this feature, so it reads as empty here and every
 * write refuses it instead of spreading the marker into a corrupt entry.
 * @param {unknown} config Raw plugin config.
 * @returns {Record<string, unknown>}
 */
function serversOf(config) {
  const value = plainObject(config).servers
  return isExpression(value) ? {} : plainObject(value)
}

/**
 * One coded error the service layer turns into a `RemoteError`. The code set is
 * the page's error vocabulary; a plain failure from ConfigEditor or the manager
 * is wrapped by the caller instead of being guessed here.
 * @param {string} code Stable `mcp-*` code.
 * @param {string} message Human-readable diagnostic.
 * @param {Record<string, unknown>} [details] Extra wire details.
 * @returns {Error & { code: string, details: Record<string, unknown> }}
 */
function mcpError(code, message, details = {}) {
  const error = new Error(safeDiagnostic(message) ?? 'MCP operation failed')
  error.code = code
  error.details = details
  return error
}

function isMcpError(error) {
  return typeof error?.code === 'string' && error.code.startsWith('mcp-')
}

function runtimeStatus(view) {
  const status = normalizeStatus(view.status)
  const count = toolCallCount(view.status?.toolCallCount) ?? toolCallCount(view.toolCallCount)
  if (count !== undefined) status.toolCallCount = count
  if (status.lastError) status.lastError = safeDiagnostic(status.lastError)
  if (status.reason) status.reason = safeDiagnostic(status.reason)
  return status
}

function managerViews(manager) {
  try {
    return manager?.list() ?? []
  } catch (error) {
    throw mcpError('mcp-failed', error?.message ?? 'Cannot read MCP status')
  }
}

// A local servers map replaces the whole inherited list, even when its entries
// compare equal. Check the actual override, not the per-entry difference badges.
function needsConfirmation(row, inherited = row.inherited, current = row.entry.options.config) {
  if (isPlainObject(row.override?.servers)) return false
  const servers = serversOf(current)
  return Object.keys(serversOf(inherited)).some(name => Object.hasOwn(servers, name))
}

function writableServers(row, current, inherited, request) {
  if (isExpression(current?.servers)) {
    throw mcpError('mcp-invalid', 'The servers map is stored as a !!js expression and cannot be edited here')
  }
  if (request?.confirmInheritance !== true && needsConfirmation(row, inherited, current)) {
    throw mcpError('mcp-confirm-inheritance', 'Refresh and confirm copying inherited servers into this profile before saving')
  }
  return { ...serversOf(current) }
}

/**
 * Build the console over one plugin context. Every method reads the live
 * services, so a profile that enables the manager later starts working without
 * reloading the plugin.
 * @param {object} ctx Cordis context of the plugin row.
 * @returns {object} The console used by the Host service methods.
 */
export function createMcpConsole(ctx) {
  const managerOf = () => {
    const manager = ctx.get('mcpManager')
    return manager !== undefined && typeof manager.list === 'function' ? manager : undefined
  }
  const editorOf = () => {
    const editor = ctx.get('configEditor')
    return editor !== undefined
      && typeof editor.configuration === 'function'
      && typeof editor.edit === 'function'
      ? editor
      : undefined
  }

  /**
   * The single active row this feature may edit.
   * @param {object} editor The ConfigEditor service.
   * @returns {{ entry: object, inherited: object, override: object } | undefined}
   */
  function managerRow(editor) {
    const rows = editor.configuration()
    if (!Array.isArray(rows)) return undefined
    return rows.find(row => row?.entry?.options?.name === MANAGER_PACKAGE && row.entry.fiber !== undefined)
  }

  function requireEditor() {
    const editor = editorOf()
    if (editor === undefined) {
      throw mcpError('mcp-unavailable', 'This DSH build does not provide the configuration editor')
    }
    return editor
  }

  function requireRow(editor) {
    let row
    try {
      row = managerRow(editor)
    } catch (error) {
      throw mcpError('mcp-entry-missing', error instanceof Error ? error.message : 'The MCP manager row cannot be read')
    }
    if (row === undefined) {
      throw mcpError('mcp-entry-missing', 'No active @deepseek-ai/dsh-mcp-manager row was found in this profile')
    }
    return row
  }

  function requireManager() {
    const manager = managerOf()
    if (manager === undefined) {
      throw mcpError('mcp-unavailable', 'This DSH build does not provide the MCP manager')
    }
    return manager
  }

  /**
   * Configured entries in document order, then servers only the manager knows
   * (plugin registrations and retained cleanup failures).
   * @returns {object} The overview payload.
   */
  function overview() {
    const manager = managerOf()
    const editor = editorOf()
    if (editor === undefined) {
      return {
        available: manager !== undefined,
        writable: false,
        unavailableReason: manager === undefined ? 'manager-missing' : 'editor-missing',
        servers: [],
      }
    }
    let row
    try {
      row = managerRow(editor)
    } catch (error) {
      return {
        available: manager !== undefined,
        writable: false,
        unavailableReason: 'entry-missing',
        detail: safeDiagnostic(error instanceof Error ? error.message : String(error)),
        servers: [],
      }
    }
    if (row === undefined) {
      return {
        available: manager !== undefined,
        writable: false,
        unavailableReason: 'entry-missing',
        servers: [],
      }
    }
    const configured = serversOf(row.entry.options.config)
    const inherited = serversOf(row.inherited)
    const statuses = new Map()
    const runtime = []
    for (const view of managerViews(manager)) {
      const name = view?.name
      if (typeof name !== 'string') continue
      const status = runtimeStatus(view)
      if (Object.hasOwn(configured, name)) statuses.set(name, status)
      else runtime.push({
        name,
        source: view.configured === true ? 'registered' : 'retained',
        toolNamespace: `mcp__${name}__`,
        status,
      })
    }
    const servers = []
    for (const [name, raw] of Object.entries(configured)) {
      const draft = normalizeEntry(raw)
      const inBase = Object.hasOwn(inherited, name)
      servers.push({
        name,
        source: 'configured',
        origin: inBase ? 'inherited' : 'user',
        overridden: inBase ? !configEqual(raw, inherited[name]) : undefined,
        toolNamespace: `mcp__${name}__`,
        draft,
        status: statuses.get(name) ?? {
          state: draft.enabled === false ? 'disabled' : manager === undefined ? 'unknown' : 'connecting',
        },
      })
    }
    return {
      available: manager !== undefined,
      writable: true,
      requiresInheritanceConfirmation: needsConfirmation(row),
      entryId: typeof row.entry.options.id === 'string' ? row.entry.options.id : undefined,
      documentPath: typeof editor.documentPath === 'string' ? editor.documentPath : undefined,
      servers: servers.concat(runtime),
    }
  }

  /**
   * Runtime statuses only. The page polls this; reading the profile document is
   * reserved for {@link overview} so a three-second poll never re-reads YAML.
   * @returns {{ servers: Array<{ name: string, configured: boolean, status: object }> }}
   */
  function statuses() {
    const manager = managerOf()
    if (manager === undefined) return { servers: [] }
    return {
      servers: managerViews(manager).flatMap(view => (typeof view?.name === 'string'
        ? [{ name: view.name, configured: view.configured === true, status: runtimeStatus(view) }]
        : [])),
    }
  }

  /**
   * Validate a request name.
   * @param {unknown} value Candidate server name.
   * @returns {string}
   */
  function requireName(value) {
    if (typeof value !== 'string' || value.trim() === '') {
      throw mcpError('mcp-invalid', 'A server name is required', { field: 'name' })
    }
    return value.trim()
  }

  /**
   * Every configured or registered name that must stay unique.
   * @param {object} row Manager row.
   * @param {object | undefined} manager Manager service.
   * @returns {string[]}
   */
  function takenNames(row, manager) {
    const names = new Set(Object.keys(serversOf(row.entry.options.config)))
    for (const view of managerViews(manager)) {
      if (typeof view?.name === 'string') names.add(view.name)
    }
    return [...names]
  }

  /**
   * Add, edit, rename, or toggle one configured server. The change function
   * only rewrites `servers`, and ConfigEditor re-reads `current` under the
   * profile lock, so concurrent edits of different servers cannot lose data.
   * @param {{ name: string, originalName?: string, draft: object, confirmInheritance?: true }} request New entry.
   * @returns {{ name: string, entryId: string }}
   */
  async function save(request) {
    const editor = requireEditor()
    const row = requireRow(editor)
    const manager = managerOf()
    const name = requireName(request?.name)
    const originalName = request?.originalName === undefined ? undefined : requireName(request.originalName)
    const validation = validateDraft(request?.draft, {
      name,
      originalName,
      existingNames: takenNames(row, manager),
    })
    if (!validation.ok) {
      const first = Object.entries(validation.errors)[0]
      throw mcpError('mcp-invalid', first?.[1] ?? 'The server entry is invalid', { errors: validation.errors })
    }
    if (originalName !== undefined && originalName !== name
      && Object.hasOwn(serversOf(row.entry.options.config), name)) {
      throw mcpError('mcp-name-taken', `A server named "${name}" already exists`)
    }
    const entry = serializeEntry(validation.draft)
    try {
      await editor.edit(row.entry, (current, inherited) => {
        const servers = writableServers(row, current, inherited, request)
        if (originalName !== undefined && !Object.hasOwn(servers, originalName)) {
          throw mcpError('mcp-unknown-server', `No configured server named "${originalName}"`)
        }
        if (originalName !== undefined && originalName !== name) delete servers[originalName]
        if (Object.hasOwn(servers, name) && originalName !== name) {
          throw mcpError('mcp-name-taken', `A server named "${name}" already exists`)
        }
        setOwnKey(servers, name, entry)
        return { ...plainObject(current), servers }
      })
    } catch (error) {
      if (isMcpError(error)) throw mcpError(error.code, error.message, error.details)
      throw mcpError('mcp-save-failed', error instanceof Error ? error.message : 'The server could not be saved')
    }
    return { name, entryId: typeof row.entry.options.id === 'string' ? row.entry.options.id : '' }
  }

  /**
   * Delete a user-added server, or restore an inherited one to its base entry.
   * An inherited server cannot be deleted (a lower layer owns it); the page
   * offers disable instead.
   * @param {{ name: string, restore?: boolean, confirmInheritance?: true }} request Removal intent.
   * @returns {{ removed: true }}
   */
  async function remove(request) {
    const editor = requireEditor()
    const row = requireRow(editor)
    const name = requireName(request?.name)
    try {
      await editor.edit(row.entry, (current, inherited) => {
        const servers = writableServers(row, current, inherited, request)
        if (!Object.hasOwn(servers, name)) {
          throw mcpError('mcp-unknown-server', `No configured server named "${name}"`)
        }
        const base = serversOf(inherited)
        if (request?.restore === true) {
          if (!Object.hasOwn(base, name)) {
            throw mcpError('mcp-inherited', `"${name}" has no inherited entry to restore`)
          }
          setOwnKey(servers, name, base[name])
        } else {
          if (Object.hasOwn(base, name)) {
            throw mcpError('mcp-inherited', `"${name}" is inherited; disable it instead of deleting it`)
          }
          delete servers[name]
        }
        return { ...plainObject(current), servers }
      })
    } catch (error) {
      if (isMcpError(error)) throw mcpError(error.code, error.message, error.details)
      throw mcpError('mcp-save-failed', error instanceof Error ? error.message : 'The server could not be removed')
    }
    return { removed: true }
  }

  /**
   * Probe one saved server without touching its live instance.
   * @param {{ name: string }} request Server to probe.
   * @param {AbortSignal} [signal] Caller cancellation.
   * @returns {Promise<object>} Normalized probe result.
   */
  async function probe(request, signal) {
    const manager = requireManager()
    const name = requireName(request?.name)
    signal?.throwIfAborted()
    const started = performance.now()
    let result
    try {
      result = await manager.probe(name, { signal, timeoutMs: PROBE_TIMEOUT_MS })
    } catch (error) {
      signal?.throwIfAborted()
      if (isMcpError(error)) throw mcpError(error.code, error.message, error.details)
      throw mcpError('mcp-probe-failed', error instanceof Error ? error.message : 'The probe failed')
    }
    signal?.throwIfAborted()
    const view = isPlainObject(result) ? result : {}
    const success = view.ok === true
    return {
      ok: success,
      ...success ? {} : {
        stage: view.stage === 'list' ? 'list' : 'connect',
        message: safeDiagnostic(view.message) ?? 'The probe failed',
      },
      durationMs: Number.isFinite(view.durationMs) && view.durationMs >= 0 ? view.durationMs : performance.now() - started,
      ...success && isPlainObject(view.serverInfo) ? {
        serverInfo: {
          name: typeof view.serverInfo.name === 'string' ? view.serverInfo.name : '',
          version: typeof view.serverInfo.version === 'string' ? view.serverInfo.version : '',
        },
      } : {},
      toolNames: Array.isArray(view.toolNames) ? view.toolNames.filter(name => typeof name === 'string') : [],
      truncated: view.truncated === true,
      closeConfirmed: view.closeConfirmed === true,
      ...typeof view.cleanupError === 'string' ? { cleanupError: safeDiagnostic(view.cleanupError) } : {},
    }
  }

  /**
   * Rebuild one server, resetting its reconnect budget.
   * @param {{ name: string }} request Server to restart.
   * @returns {Promise<{ restarted: true }>}
   */
  async function restart(request) {
    const manager = requireManager()
    const name = requireName(request?.name)
    try {
      await manager.restart(name)
    } catch (error) {
      if (isMcpError(error)) throw mcpError(error.code, error.message, error.details)
      throw mcpError('mcp-restart-failed', error instanceof Error ? error.message : 'The server could not be restarted')
    }
    return { restarted: true }
  }

  return { overview, statuses, save, remove, probe, restart }
}
