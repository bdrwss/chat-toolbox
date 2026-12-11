/**
 * Pure helpers shared by the MCP console (Host) and the MCP settings page
 * (browser): turn one `servers.<name>` entry into an editable draft and back,
 * validate a draft before it reaches the profile, and render the small
 * key/value editors. No React, no Cordis, no I/O, so both halves and the tests
 * use one implementation.
 *
 * The only config this module understands is the manager's `servers` map: an
 * entry is a flat object whose per-transport fields the manager validates at
 * the write. Keeping the translation here (rather than in either half) is what
 * makes "the page shows exactly what the manager stores" testable without a
 * browser or a running Host.
 */

/** The Loader row this feature manages; the only entry it ever reads or writes. */
export const MANAGER_PACKAGE = '@deepseek-ai/dsh-mcp-manager'

/** Server keys double as tool namespaces: `mcp__<name>__<tool>`. */
export const SERVER_NAME_PATTERN = /^[A-Za-z0-9_-]{1,32}$/

/**
 * Normalize a transport for the draft shape. Anything that is not `stdio` is
 * treated as an HTTP-style transport: the page's two-option selector can only
 * express `stdio` vs HTTP, and the manager rejects cross-transport fields, so
 * keeping an unfamiliar value instead of silently rewriting it to `stdio` stops
 * a profile that uses a third transport from losing its `url`/`headers` on save.
 * @param {unknown} value Raw transport value.
 * @returns {'stdio' | string}
 */
export function normalizeTransport(value) {
  if (value === 'stdio') return 'stdio'
  if (typeof value === 'string' && value !== '') return value
  return 'stdio'
}

/** Largest timer the manager accepts for its timeout fields (2^31-1). */
export const MAX_TIMER_MS = 2147483647

/** Timeout overrides a draft may carry. */
export const NUMERIC_KEYS = Object.freeze(['startupTimeoutMs', 'toolCallTimeoutMs', 'closeTimeoutMs'])

/** Reconnect policy numbers a draft may carry. */
export const RECONNECT_NUMERIC_KEYS = Object.freeze(['initialDelayMs', 'maxDelayMs', 'maxAttempts'])

/** Marker key of a Loader `!!js` expression in a raw config value. */
const EXPRESSION_KEY = '__jsExpr'

/** Prefix the editors use to spell a Loader expression as a text field. */
export const EXPRESSION_PREFIX = /^!!js\s+/

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Whether a raw config value is an unevaluated `!!js` expression marker. */
export function isExpression(value) {
  return isPlainObject(value)
    && Object.keys(value).length === 1
    && typeof value[EXPRESSION_KEY] === 'string'
}

/**
 * One raw config string as a draft value.
 * @param {unknown} raw Literal string or `{ __jsExpr }` marker.
 * @returns {string | { js: string }}
 */
export function draftValueOf(raw) {
  if (isExpression(raw)) return { js: raw[EXPRESSION_KEY] }
  return typeof raw === 'string' ? raw : ''
}

/**
 * One draft value back to the raw config shape the Loader understands.
 * @param {unknown} value Literal string or `{ js }` marker.
 * @returns {string | { __jsExpr: string }}
 */
export function configValueOf(value) {
  if (isPlainObject(value) && typeof value.js === 'string') return { [EXPRESSION_KEY]: value.js }
  return typeof value === 'string' ? value : ''
}

/** Whether a draft value is a usable config value (literal text or expression). */
export function hasConfigValue(value) {
  if (isPlainObject(value) && typeof value.js === 'string') return value.js.trim() !== ''
  return typeof value === 'string' && value.trim() !== ''
}

/**
 * Render one draft value (literal string or `{ js }` expression) as editor text.
 * The pair editors and the settings page share this spelling so an expression
 * survives a read → edit → save round trip instead of becoming an empty field.
 * @param {unknown} value Draft value produced by {@link draftValueOf}.
 * @returns {string}
 */
export function draftValueText(value) {
  if (isPlainObject(value) && typeof value.js === 'string') return `!!js ${value.js}`
  return typeof value === 'string' ? value : ''
}

/**
 * Parse one editor field: a leading `!!js ` makes it an expression, else a literal.
 * @param {unknown} text Editor text.
 * @returns {string | { js: string }}
 */
export function parseExpressionText(text) {
  const raw = String(text ?? '')
  const match = EXPRESSION_PREFIX.exec(raw)
  if (match !== null) return { js: raw.slice(match[0].length) }
  return raw
}

function draftRecord(raw) {
  if (!isPlainObject(raw)) return {}
  const out = {}
  for (const [key, value] of Object.entries(raw)) {
    if (key === '') continue
    out[key] = draftValueOf(value)
  }
  return out
}

function configRecord(record) {
  const out = {}
  if (!isPlainObject(record)) return out
  for (const [key, value] of Object.entries(record)) {
    if (key === '') continue
    if (!hasConfigValue(value)) continue
    out[key] = configValueOf(value)
  }
  return out
}

/**
 * One `servers.<name>` entry as the settings page edits it. Unknown keys are
 * dropped: the manager rejects cross-transport fields, so a draft only ever
 * carries the fields its transport accepts.
 * @param {unknown} raw Raw config entry.
 * @returns {object} Draft with literal strings or `{ js }` markers.
 */
export function normalizeEntry(raw) {
  const entry = isPlainObject(raw) ? raw : {}
  const draft = {
    transport: normalizeTransport(entry.transport),
    enabled: entry.enabled !== false,
  }
  if (draft.transport === 'stdio') {
    draft.command = draftValueOf(entry.command)
    draft.args = Array.isArray(entry.args) ? entry.args.map(draftValueOf) : []
    draft.env = draftRecord(entry.env)
    draft.cwd = draftValueOf(entry.cwd)
  } else {
    draft.url = draftValueOf(entry.url)
    draft.headers = draftRecord(entry.headers)
  }
  for (const key of NUMERIC_KEYS) {
    if (Number.isFinite(entry[key])) draft[key] = entry[key]
  }
  if (isPlainObject(entry.reconnect)) {
    const reconnect = {}
    if (typeof entry.reconnect.enabled === 'boolean') reconnect.enabled = entry.reconnect.enabled
    for (const key of RECONNECT_NUMERIC_KEYS) {
      if (Number.isFinite(entry.reconnect[key])) reconnect[key] = entry.reconnect[key]
    }
    if (Object.keys(reconnect).length > 0) draft.reconnect = reconnect
  }
  return draft
}

/**
 * One draft back to the raw config entry written into the profile. Empty
 * optional fields are omitted so the stored YAML stays close to what the user
 * typed; `enabled` is always explicit because it is the durable intent.
 * @param {unknown} input Draft produced by {@link normalizeEntry}.
 * @returns {object} Raw entry the manager's schema accepts.
 */
export function serializeEntry(input) {
  const draft = isPlainObject(input) ? input : {}
  const transport = normalizeTransport(draft.transport)
  const entry = { transport }
  if (transport === 'stdio') {
    if (hasConfigValue(draft.command)) entry.command = configValueOf(draft.command)
    const args = Array.isArray(draft.args)
      ? draft.args.filter(hasConfigValue).map(configValueOf)
      : []
    if (args.length > 0) entry.args = args
    const env = configRecord(draft.env)
    if (Object.keys(env).length > 0) entry.env = env
    if (hasConfigValue(draft.cwd)) entry.cwd = configValueOf(draft.cwd)
  } else {
    if (hasConfigValue(draft.url)) entry.url = configValueOf(draft.url)
    const headers = configRecord(draft.headers)
    if (Object.keys(headers).length > 0) entry.headers = headers
  }
  entry.enabled = draft.enabled !== false
  for (const key of NUMERIC_KEYS) {
    if (Number.isInteger(draft[key]) && draft[key] > 0 && draft[key] <= MAX_TIMER_MS) entry[key] = draft[key]
  }
  if (isPlainObject(draft.reconnect)) {
    const reconnect = {}
    if (typeof draft.reconnect.enabled === 'boolean') reconnect.enabled = draft.reconnect.enabled
    for (const key of RECONNECT_NUMERIC_KEYS) {
      const value = draft.reconnect[key]
      if (Number.isInteger(value) && value > 0 && value <= MAX_TIMER_MS) reconnect[key] = value
    }
    if (Object.keys(reconnect).length > 0) entry.reconnect = reconnect
  }
  return entry
}

function checkTimer(value, errors, key, label) {
  if (value === undefined || value === null || value === '') return
  if (!Number.isInteger(value) || value < 1 || value > MAX_TIMER_MS) {
    errors[key] = label
  }
}

/**
 * Validate a draft before it is written. The Host re-validates with the same
 * function; the manager validates the stored entry again on its own schema, so
 * a refusal here is only the fast path with a better message.
 * @param {unknown} input Draft to check.
 * @param {{ name?: unknown, originalName?: unknown, existingNames?: string[] }} [options]
 *   Candidate name, the name it replaces, and every configured or registered
 *   name that must stay unique.
 * @returns {{ ok: boolean, errors: Record<string, string>, draft: object }}
 */
export function validateDraft(input, options = {}) {
  const draft = isPlainObject(input) ? input : {}
  const errors = {}
  const name = typeof options.name === 'string' ? options.name.trim() : ''
  const originalName = typeof options.originalName === 'string' ? options.originalName : undefined
  const existing = new Set(Array.isArray(options.existingNames) ? options.existingNames : [])
  if (name === '') errors.name = 'mcpErrorNameRequired'
  else if (!SERVER_NAME_PATTERN.test(name)) errors.name = 'mcpErrorNamePattern'
  else if (name !== originalName && existing.has(name)) errors.name = 'mcpErrorNameTaken'
  const transport = normalizeTransport(draft.transport)
  if (transport === 'stdio') {
    if (!hasConfigValue(draft.command)) errors.command = 'mcpErrorCommandRequired'
    if (Array.isArray(draft.args) && draft.args.some(value => isPlainObject(value) && typeof value.js !== 'string')) {
      errors.args = 'mcpErrorArgsInvalid'
    }
  } else {
    if (!hasConfigValue(draft.url)) errors.url = 'mcpErrorUrlRequired'
    else {
      const url = configValueOf(draft.url)
      // An expression resolves at load time; its scheme cannot be checked here.
      if (typeof url === 'string' && !/^https?:\/\//i.test(url)) errors.url = 'mcpErrorUrlScheme'
    }
  }
  for (const key of NUMERIC_KEYS) checkTimer(draft[key], errors, key, 'mcpErrorTimer')
  if (isPlainObject(draft.reconnect)) {
    // Keys must match the editor field names (reconnectMaxAttempts, …) so the
    // page can highlight the offending input instead of only showing a generic error.
    for (const key of RECONNECT_NUMERIC_KEYS) {
      checkTimer(draft.reconnect[key], errors, `reconnect${key[0].toUpperCase()}${key.slice(1)}`, 'mcpErrorTimer')
    }
  }
  return { ok: Object.keys(errors).length === 0, errors, draft }
}

/**
 * Parse a `KEY=VALUE` or `Header: value` editor into a record.
 * @param {string} text One pair per line; blank lines are ignored.
 * @param {'=' | ':'} separator Which character splits a line.
 * @returns {{ value: Record<string, string>, errors: string[] }}
 */
export function parsePairs(text, separator = '=') {
  const value = {}
  const errors = []
  const lines = String(text ?? '').split(/\r?\n/)
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim()
    if (line === '') continue
    const at = line.indexOf(separator)
    if (at <= 0) {
      errors.push(`line ${index + 1}`)
      continue
    }
    const key = line.slice(0, at).trim()
    const raw = line.slice(at + 1).trim()
    if (key === '' || raw === '') {
      errors.push(`line ${index + 1}`)
      continue
    }
    value[key] = raw
  }
  return { value, errors }
}

/**
 * Render a record as editor text.
 * @param {Record<string, string>} record Pairs to render.
 * @param {'=' | ':'} separator Character between key and value.
 * @returns {string}
 */
export function formatPairs(record, separator = '=') {
  if (!isPlainObject(record)) return ''
  return Object.entries(record)
    .map(([key, value]) => `${key}${separator === ':' ? ': ' : '='}${draftValueText(value)}`)
    .join('\n')
}

/**
 * Parse a one-per-line list editor.
 * @param {string} text Lines to read; blank lines are ignored.
 * @returns {string[]}
 */
export function parseList(text) {
  return String(text ?? '')
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(line => line !== '')
}

/**
 * Render a list as editor text.
 * @param {unknown[]} list Values to render.
 * @returns {string}
 */
export function formatList(list) {
  if (!Array.isArray(list)) return ''
  return list.map(draftValueText).join('\n')
}

/**
 * Normalize one manager status for the wire and the page. The manager's own
 * union is richer than the page needs and carries nested close results, so the
 * page receives a flat view it can label without knowing the manager's types.
 * @param {unknown} raw `McpManagedServerStatus` or undefined.
 * @returns {{ state: string, [key: string]: unknown }}
 */
export function normalizeStatus(raw) {
  const status = isPlainObject(raw) ? raw : {}
  const state = typeof status.state === 'string' ? status.state : 'connecting'
  const view = { state }
  if (Number.isFinite(status.toolCount)) view.toolCount = status.toolCount
  if (Number.isFinite(status.attempt)) view.attempt = status.attempt
  if (Number.isFinite(status.maxAttempts)) view.maxAttempts = status.maxAttempts
  if (Number.isFinite(status.nextRetryAtMs)) view.nextRetryAtMs = status.nextRetryAtMs
  if (typeof status.lastError === 'string' && status.lastError !== '') view.lastError = status.lastError
  if (typeof status.reason === 'string' && status.reason !== '') view.reason = status.reason
  if (isPlainObject(status.result) && typeof status.result.closeConfirmed === 'boolean') {
    view.closeConfirmed = status.result.closeConfirmed
  }
  if (typeof status.closeConfirmed === 'boolean') view.closeConfirmed = status.closeConfirmed
  return view
}

/**
 * Structural equality for two raw config values. Keys are compared in sorted
 * order so an entry read from YAML and the same entry rebuilt by the page are
 * equal regardless of key insertion order.
 * @param {unknown} left First value.
 * @param {unknown} right Second value.
 * @returns {boolean}
 */
export function configEqual(left, right) {
  if (left === right) return true
  if (Array.isArray(left) && Array.isArray(right)) {
    if (left.length !== right.length) return false
    return left.every((value, index) => configEqual(value, right[index]))
  }
  if (isPlainObject(left) && isPlainObject(right)) {
    const leftKeys = Object.keys(left).sort()
    const rightKeys = Object.keys(right).sort()
    if (leftKeys.length !== rightKeys.length) return false
    return leftKeys.every((key, index) => key === rightKeys[index] && configEqual(left[key], right[key]))
  }
  return false
}
