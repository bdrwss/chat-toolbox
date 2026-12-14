/**
 * Shared MCP mocks for the service- and console-level suites.
 * Every option below preserves a difference one suite relied on.
 */

export const MCP_PACKAGE = '@deepseek-ai/dsh-mcp-manager'

/** `override` defaults to `config`, as in the former service fixture. */
export function createRow({ id = 'mcp-manager', config = {}, inherited = {}, override = config } = {}) {
  return {
    entry: { options: { id, name: MCP_PACKAGE, config }, fiber: { state: 'active' } },
    inherited,
    override,
  }
}

/** Records edits for the console suite; `current` and `onEdit` keep each suite's path. */
export function createEditor(row, { editError, onEdit, current } = {}) {
  const calls = []
  return {
    documentPath: '/home/.dsh/profiles/desktop/cordis.patch.yml',
    configuration: () => (row === undefined ? [] : [row]),
    async edit(entry, change) {
      calls.push({ entry })
      if (editError !== undefined) throw editError
      const next = change(current ?? entry.options.config ?? {}, row?.inherited ?? {})
      entry.options.config = next
      if (row !== undefined) row.override = next
      onEdit?.(next)
    },
    calls,
  }
}

/** `durationMs` defaults to 1ms (service); the console wrapper below uses 5ms. */
export function createManager({ views = [], probeResult, probeError, restartError, durationMs = 1 } = {}) {
  const calls = []
  return {
    list: () => views,
    async probe(name, options) {
      calls.push({ op: 'probe', name, options })
      if (probeError !== undefined) throw probeError
      return probeResult ?? { ok: true, toolNames: ['a'], truncated: false, durationMs, closeConfirmed: true }
    },
    async restart(name) {
      calls.push({ op: 'restart', name })
      if (restartError !== undefined) throw restartError
    },
    calls,
  }
}

/** The console suite keeps its own 5ms default probe latency. */
export function createConsoleManager(options) {
  return createManager({ durationMs: 5, ...options })
}
