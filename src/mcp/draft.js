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
    else if (typeof draft.command === 'string' && /^https?:\/\//i.test(draft.command.trim())) {
      errors.command = 'mcpErrorCommandLooksLikeUrl'
    }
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

// ---------------------------------------------------------------------------
// Friendly names for the add form
// ---------------------------------------------------------------------------

/** Launchers whose own name says nothing about the server being started. */
const GENERIC_COMMANDS = new Set([
  'npx', 'npm', 'pnpm', 'yarn', 'bun', 'bunx', 'deno', 'uv', 'uvx', 'pipx',
  'docker', 'podman', 'node', 'nodejs', 'python', 'python3', 'py', 'cmd',
  'powershell', 'pwsh', 'java', 'ruby', 'go', 'run',
])

/** Options whose following argument is a value, never a server/package name. */
const OPTIONS_WITH_VALUES = new Set([
  '--api-key', '--token', '--auth-token', '--access-token', '--header', '--headers',
  '--env', '--env-file', '--cwd', '--directory', '--workdir', '--package', '--scope',
  '--registry', '--transport', '--port', '--host', '--config', '--config-file',
  '-e', '-p', '-w',
])

const IGNORED_HOST_LABELS = new Set(['mcp', 'www', 'api', 'app', 'server', 'cloud'])
const HOST_SUFFIXES = new Set(['com', 'org', 'net', 'io', 'dev', 'ai', 'cn', 'co', 'app', 'cloud', 'sh', 'me'])

/** Lower-case a candidate into the manager's server-name alphabet. */
function slugify(value) {
  if (typeof value !== 'string') return undefined
  const slug = value
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^[-_]+|[-_]+$/g, '')
    .slice(0, 32)
    .replace(/[-_]+$/g, '')
  return slug === '' ? undefined : slug
}

/** Turn a package/script name into the short name people expect. */
function simplifyPackageName(name) {
  let base = name
    .replace(/@[^/]+$/, '') // a trailing @latest / @1.2.3, not the scope
    .split(/[\\/]/)
    .pop()
    .replace(/\.(?:js|mjs|cjs|ts|py|exe|cmd|bat|ps1|sh)$/i, '')
  base = base.replace(/^mcp-server-/, '').replace(/^server-/, '').replace(/-mcp$/, '')
  return slugify(base)
}

/** One argument/command token, with its npm scope available as a fallback. */
function slugFromToken(token) {
  if (typeof token !== 'string') return undefined
  const value = token.trim().replace(/^["']|["']$/g, '')
  if (value === '' || value === '.' || value === '..' || value.includes('://')) return undefined
  const scoped = /^@([^/]+)\/(.+)$/.exec(value)
  const slug = simplifyPackageName(value)
  if (slug !== undefined && slug !== 'mcp') return slug
  if (scoped !== null) return slugify(scoped[1])
  return slug
}

/** First useful positional token; flags and the values of known options are skipped. */
function slugFromArgs(args) {
  if (!Array.isArray(args)) return undefined
  let skipNext = false
  for (const raw of args) {
    if (typeof raw !== 'string') continue
    const token = raw.trim()
    if (skipNext) { skipNext = false; continue }
    if (token.startsWith('-')) {
      if (!token.includes('=') && OPTIONS_WITH_VALUES.has(token.toLowerCase())) skipNext = true
      continue
    }
    const slug = slugFromToken(token)
    if (slug !== undefined) return slug
  }
  return undefined
}

/** Name from a remote URL: mcp.context7.com → context7. */
function slugFromUrl(value) {
  if (typeof value !== 'string' || value.trim() === '') return undefined
  let url
  try { url = new URL(value) } catch { return undefined }
  if (url.hostname === 'localhost' || /^\d{1,3}(?:\.\d{1,3}){3}$/.test(url.hostname)) return 'local'
  const labels = url.hostname.toLowerCase().split('.')
  const useful = labels.filter(label => !IGNORED_HOST_LABELS.has(label) && !HOST_SUFFIXES.has(label))
  for (const label of useful) {
    const slug = slugify(label)
    if (slug !== undefined) return slug
  }
  const firstPath = url.pathname.split('/').filter(Boolean)
    .find(part => !['mcp', 'sse', 'v1', 'v2', 'api'].includes(part.toLowerCase()))
  return slugify(firstPath) ?? (labels.includes('localhost') ? 'local' : undefined)
}

/** Append -2, -3, … while keeping the result within the 32-character limit. */
export function uniqueServerName(base, existingNames = [], originalName) {
  const used = new Set((Array.isArray(existingNames) ? existingNames : []).filter(name => name !== originalName))
  const root = String(base).slice(0, 32)
  if (!used.has(root)) return root
  for (let index = 2; index < 1000; index += 1) {
    const suffix = `-${String(index)}`
    const candidate = `${root.slice(0, 32 - suffix.length)}${suffix}`
    if (!used.has(candidate)) return candidate
  }
  return undefined
}

/**
 * Suggest a unique server name from a draft's package, script, command, or
 * URL. Returns undefined when the draft has no identifiable source yet, so
 * an empty form does not get a meaningless name on blur.
 *
 * @param {object} draft Editor/wire draft (literal strings or `{ js }` values).
 * @param {{ existingNames?: string[], originalName?: string }} [options]
 * @returns {string | undefined}
 */
export function suggestServerName(draft, options = {}) {
  if (!isPlainObject(draft)) return undefined
  let base
  if (normalizeTransport(draft.transport) === 'stdio') {
    base = (typeof draft.command === 'string' && /^https?:\/\//i.test(draft.command.trim())
      ? slugFromUrl(draft.command.trim())
      : slugFromArgs(draft.args)
        ?? (typeof draft.command === 'string' && !GENERIC_COMMANDS.has(
          draft.command.split(/[\\/]/).pop().replace(/\.(?:exe|cmd|bat|ps1)$/i, '').toLowerCase(),
        ) ? slugFromToken(draft.command) : undefined))
  } else if (typeof draft.url === 'string') {
    base = slugFromUrl(draft.url)
  }
  if (base === undefined) return undefined
  return uniqueServerName(base, options.existingNames, options.originalName)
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

// ---------------------------------------------------------------------------
// Common `mcpServers` JSON (Claude Desktop / Code, WorkBuddy, …)
// ---------------------------------------------------------------------------

/** Transport spellings other tools write; anything else is rejected, not guessed. */
const JSON_TRANSPORTS = Object.freeze({
  stdio: 'stdio',
  http: 'streamable-http',
  'streamable-http': 'streamable-http',
  streamableHttp: 'streamable-http',
})

/**
 * One scalar from foreign JSON. Numbers and booleans become strings; the
 * plugin's own `!!js ` spelling is accepted so an exported expression can be
 * imported again. A structured value is not guessed at.
 */
function importValue(value) {
  if (typeof value === 'string') return parseExpressionText(value)
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  return undefined
}

function looksLikeServer(value) {
  return isPlainObject(value)
    && (typeof value.command === 'string' || typeof value.url === 'string')
}

/**
 * Locate the server map in a pasted document. Accepts the usual
 * `{ "mcpServers": { … } }`, the manager-shaped `{ "servers": { … } }`, and a
 * bare map of name → entry (useful when copying one server from a larger file).
 */
function serverMapOf(document) {
  if (!isPlainObject(document)) return undefined
  if (isPlainObject(document.mcpServers)) return document.mcpServers
  if (isPlainObject(document.servers)) return document.servers
  const entries = Object.values(document)
  if (entries.length > 0 && entries.every(looksLikeServer)) return document
  return undefined
}

/**
 * Parse and validate a pasted `mcpServers` JSON document.
 *
 * Every entry is normalized into the same draft shape the form uses, so the
 * Host's normal save path remains the only writer. Names that are already
 * configured are errors; the caller imports only when every entry is clean.
 * An unsupported remote transport (notably SSE) is reported instead of being
 * silently treated as HTTP.
 *
 * @param {string} text Pasted JSON.
 * @param {{ existingNames?: string[], originalName?: string }} [options]
 *   Names already in the profile and, when editing, the name being replaced.
 * @returns {{
 *   error?: { code: string, detail?: string },
 *   servers: Array<{ name: string, draft: object, errors: Array<{ code: string, params?: object }> }>,
 * }}
 */
export function parseServerJson(text, options = {}) {
  let document
  try {
    document = JSON.parse(String(text ?? ''))
  } catch (error) {
    return {
      error: { code: 'mcpImportJsonSyntax', detail: error instanceof SyntaxError ? error.message : String(error) },
      servers: [],
    }
  }
  const map = serverMapOf(document)
  if (map === undefined) return { error: { code: 'mcpImportShape' }, servers: [] }
  if (Object.keys(map).length === 0) return { error: { code: 'mcpImportNoEntries' }, servers: [] }

  const claimed = new Set((options.existingNames ?? []).filter(name => name !== options.originalName))
  const servers = []
  for (const [rawName, rawEntry] of Object.entries(map)) {
    const name = rawName.trim()
    const errors = []
    if (!SERVER_NAME_PATTERN.test(name)) errors.push({ code: 'mcpErrorNamePattern' })
    if (claimed.has(name)) errors.push({ code: 'mcpErrorNameTaken' })

    if (!isPlainObject(rawEntry)) {
      errors.push({ code: 'mcpImportEntryShape' })
      servers.push({ name, draft: normalizeEntry(undefined), errors })
      claimed.add(name)
      continue
    }

    const rawTransport = rawEntry.transport ?? rawEntry.type
    let transport
    if (rawTransport === undefined || rawTransport === '') {
      // The common convention is that a missing type means stdio; a bare url
      // is the unambiguous remote case.
      transport = rawEntry.url !== undefined && rawEntry.command === undefined
        ? 'streamable-http'
        : 'stdio'
    } else {
      transport = JSON_TRANSPORTS[String(rawTransport)]
      if (transport === undefined) {
        errors.push({ code: 'mcpImportUnsupportedTransport', params: { transport: String(rawTransport) } })
      }
    }

    const args = rawEntry.args
    if (rawEntry.args !== undefined && (!Array.isArray(rawEntry.args)
      || rawEntry.args.some(value => importValue(value) === undefined))) {
      errors.push({ code: 'mcpImportArgsShape' })
    }
    for (const field of ['env', 'headers']) {
      const record = rawEntry[field]
      if (record === undefined) continue
      if (!isPlainObject(record)) {
        errors.push({ code: 'mcpImportPairsShape', params: { field } })
      } else if (Object.values(record).some(value => importValue(value) === undefined)) {
        errors.push({ code: 'mcpImportPairValue', params: { field } })
      }
    }
    // Expressions are passed as `{ __jsExpr }` markers, not as the editor's
    // `{ js }` draft shape: normalizeEntry converts the marker once.
    const wireValue = value => {
      const parsed = importValue(value)
      return isPlainObject(parsed) && typeof parsed.js === 'string'
        ? { __jsExpr: parsed.js }
        : parsed
    }
    const wireArgs = Array.isArray(args) ? args.map(wireValue) : args
    const wireRecord = record => {
      if (!isPlainObject(record)) return record
      return Object.fromEntries(Object.entries(record).map(([key, value]) => [key, wireValue(value)]))
    }
    const draft = normalizeEntry({
      ...rawEntry,
      ...(transport === undefined ? {} : { transport }),
      ...(rawEntry.command === undefined ? {} : { command: wireValue(rawEntry.command) }),
      ...(rawEntry.cwd === undefined ? {} : { cwd: wireValue(rawEntry.cwd) }),
      ...(rawEntry.url === undefined ? {} : { url: wireValue(rawEntry.url) }),
      ...(args === undefined ? {} : { args: wireArgs }),
      env: wireRecord(rawEntry.env),
      headers: wireRecord(rawEntry.headers),
    })
    // Skip the ordinary transport-field check when the transport itself is
    // unsupported: "url is required" would only hide the real problem.
    if (transport !== undefined) {
      const validation = validateDraft(draft, { name })
      for (const code of Object.values(validation.errors)) errors.push({ code })
    }
    claimed.add(name)
    servers.push({ name, draft, errors })
  }
  return { servers }
}

/** Turn a `{ __jsExpr }` marker into the same `!!js ` spelling the form uses. */
function jsonValue(value) {
  if (isExpression(value)) return `!!js ${value[EXPRESSION_KEY]}`
  if (Array.isArray(value)) return value.map(jsonValue)
  if (isPlainObject(value)) {
    const out = {}
    for (const [key, item] of Object.entries(value)) out[key] = jsonValue(item)
    return out
  }
  return value
}

/**
 * One draft in the common `mcpServers` JSON shape. stdio omits `type`; remote
 * entries use `"type": "http"`, which is the spelling most clients accept.
 * DSH-only advanced fields (timeouts, reconnect, disabled) are kept when set so
 * an export is also a usable backup for this plugin.
 * @param {object} draft Server draft.
 * @returns {object}
 */
export function jsonEntryOfDraft(draft) {
  const entry = serializeEntry(draft)
  const out = {}
  if (entry.transport === 'stdio') {
    if (entry.command !== undefined) out.command = jsonValue(entry.command)
    if (entry.args !== undefined) out.args = jsonValue(entry.args)
    if (entry.env !== undefined) out.env = jsonValue(entry.env)
    if (entry.cwd !== undefined) out.cwd = jsonValue(entry.cwd)
  } else {
    // Keep an unfamiliar third-party transport verbatim instead of relabeling
    // it as HTTP; only the manager's HTTP transport gets the common spelling.
    out.type = entry.transport === 'streamable-http' ? 'http' : entry.transport
    if (entry.url !== undefined) out.url = jsonValue(entry.url)
    if (entry.headers !== undefined) out.headers = jsonValue(entry.headers)
  }
  if (entry.enabled === false) out.enabled = false
  for (const key of NUMERIC_KEYS) {
    if (entry[key] !== undefined) out[key] = entry[key]
  }
  if (entry.reconnect !== undefined) out.reconnect = entry.reconnect
  return out
}

/**
 * Serialize configured servers as `{ "mcpServers": { … } }`. Registrations and
 * retained runtime entries have no editable draft and are omitted by the caller.
 * @param {Array<{ name: string, draft: object }>} servers Configured views.
 * @returns {string}
 */
export function serverJsonText(servers) {
  const mcpServers = {}
  for (const server of servers) {
    if (server?.draft === undefined) continue
    mcpServers[server.name] = jsonEntryOfDraft(server.draft)
  }
  return `${JSON.stringify({ mcpServers }, null, 2)}\n`
}
