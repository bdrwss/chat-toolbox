/**
 * The hub's 连接器 tab: one page that manages the `servers` map of the
 * profile's `@deepseek-ai/dsh-mcp-manager` row. It lists configured servers
 * with their live status and origin, adds and edits stdio/HTTP entries, toggles
 * them, probes a saved server, restarts a running one, and removes or restores
 * an entry — nothing else in the profile is read or written.
 *
 * The page renders no editor for other plugins' configuration: a registered
 * server (owned by the plugin that called `mcpManager.register`) is shown
 * read-only, and an inherited server can be disabled or restored but never
 * deleted. The Host owns every write; this half only shapes drafts and shows
 * what the Host answers.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ConfirmDialog, DIALOG_STYLES, Modal } from '../client/dialog.js'
import { Details, iconButton, Notice, Segmented, SETTINGS_STYLES, SettingsCard, SkeletonLines, Switch } from '../client/settings-ui.js'
import { TOAST_STYLES, ToastViewport, useToasts } from '../client/toast.js'
import { hasNamedRows, remoteValueOf, useRemoteKey } from '../client/utils.js'
import {
  MAX_TIMER_MS,
  draftValueText as textOf,
  formatList,
  formatPairs,
  jsonEntryOfDraft,
  configEqual,
  normalizeTransport,
  parseExpressionText as valueOfText,
  parseList,
  parsePairs,
  parseServerJson,
  serverJsonText,
  suggestServerName,
  validateDraft,
} from './draft.js'
import { CopyButton } from '../client/copy-button.js'
import { localeColumns } from '../client/locale-columns.js'

const POLL_MS = 3000

const h = React.createElement

/** Server rack glyph for the page heading. */
export function McpSectionIcon({ size = 16 }) {
  return h('svg', { viewBox: '0 0 16 16', width: size, height: size, fill: 'none', 'aria-hidden': true },
    h('rect', { x: 2.5, y: 2.5, width: 11, height: 4.5, rx: 1.2, stroke: 'currentColor', strokeWidth: 1.4 }),
    h('rect', { x: 2.5, y: 9, width: 11, height: 4.5, rx: 1.2, stroke: 'currentColor', strokeWidth: 1.4 }),
    h('circle', { cx: 5, cy: 4.75, r: 0.85, fill: 'currentColor' }),
    h('circle', { cx: 5, cy: 11.25, r: 0.85, fill: 'currentColor' }),
    h('path', { d: 'M11 4.75h1.4M11 11.25h1.4', stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round' }))
}

export const [mcpSettingsZh, mcpSettingsEn] = localeColumns({
  mcpTitle: ['MCP 服务', 'MCP servers'],
  mcpSubtitle: ['管理 MCP 服务器的连接、启停与工具命名空间', 'Manage MCP servers, their connections, and tool namespaces'],
  mcpAbout: ['功能说明', 'About these settings'],
  mcpDescription: ['这里管理当前 profile 的 MCP 服务器：每个服务器的连接状态、启用与停用、连接测试与重启，以及它提供的工具命名空间（mcp__名称__工具）。写入会保存到 profile 的 cordis.patch.yml 的 mcp-manager 行；插件自己注册的服务器只读，继承来的服务器可以停用或恢复继承值，但不能删除。修改一个已连接的服务器会重建它，工具在重新连接完成前短暂不可用。', 'This page manages the MCP servers of the current profile: connection state, enable/disable, connection test and restart, and the tool namespace each server provides (mcp__name__tool). Writes are saved to the mcp-manager row of the profile cordis.patch.yml. Servers registered by a plugin are read-only; inherited servers can be disabled or restored to their inherited entry but not deleted. Changing a connected server rebuilds it, so its tools are briefly unavailable until it reconnects.'],
  mcpAdd: ['添加服务', 'Add server'],
  mcpRefresh: ['刷新', 'Refresh'],
  mcpRefreshing: ['刷新中…', 'Refreshing…'],
  mcpSearch: ['搜索名称、命令或地址', 'Search by name, command, or URL'],
  mcpNoMatch: ['没有匹配的 MCP 服务。', 'No matching MCP servers.'],
  mcpClearSearch: ['清空', 'Clear'],
  mcpExportJson: ['复制 JSON', 'Copy JSON'],
  mcpCopied: ['已复制', 'Copied'],
  mcpCopyFailed: ['复制失败，请手动选择文本后按 Ctrl+C。', 'Copy failed; select the text and press Ctrl+C.'],
  mcpImported: ['已从 JSON 添加 {count} 个服务。', 'Added {count} server(s) from JSON.'],
  mcpImportPartial: ['已保存 {count} 个服务；其余没有保存。', 'Saved {count} server(s); the rest were not saved.'],
  mcpTabForm: ['表单', 'Form'],
  mcpTabJson: ['JSON', 'JSON'],
  mcpJsonHint: ['粘贴常见的 mcpServers 配置，可以一次添加多个服务；保存前会逐项检查。', 'Paste a common mcpServers document to add several servers at once; every entry is checked before saving.'],
  mcpJsonEditHint: ['这个服务只接受一项配置。改完后切回「表单」检查，再保存。', 'Exactly one server entry is accepted here. Apply it to the form to review, then save.'],
  mcpImportRun: ['导入并添加', 'Import and add'],
  mcpImporting: ['导入中…', 'Importing…'],
  mcpJsonApply: ['应用到表单', 'Apply to form'],
  mcpImportReady: ['配置有效，可以添加 {count} 个服务。', 'Valid configuration: {count} server(s) can be added.'],
  mcpImportJsonSyntax: ['JSON 格式有误：{detail}', 'Invalid JSON: {detail}'],
  mcpImportShape: ['没有找到服务列表。请粘贴包含 mcpServers 的 JSON，或单个「名称: 配置」对象。', 'No server map found. Paste a document containing mcpServers, or a single name → entry object.'],
  mcpImportNoEntries: ['服务列表是空的；请先添加至少一项。', 'The server map is empty; add at least one entry.'],
  mcpImportEntryShape: ['这一项不是有效的服务配置对象。', 'This entry is not a server configuration object.'],
  mcpImportUnsupportedTransport: ['不支持的传输方式「{transport}」；目前只支持 stdio 和 HTTP（streamable-http）。', 'Unsupported transport “{transport}”; only stdio and HTTP (streamable-http) are supported.'],
  mcpImportArgsShape: ['args 必须是由字符串、数字或布尔值组成的数组，例如 ["-y", "包名"]。', 'args must be an array of strings, numbers, or booleans, for example ["-y", "package"].'],
  mcpImportPairsShape: ['{field} 必须是“名称: 值”的 JSON 对象。', '{field} must be a JSON object of name: value pairs.'],
  mcpImportPairValue: ['{field} 的值只能是字符串、数字或布尔值。', '{field} values may only be strings, numbers, or booleans.'],
  mcpImportSingleOnly: ['编辑时只能放一个服务；添加多个服务请用「添加服务」的 JSON 标签页。', 'Editing accepts one server only; use Add server → JSON to import several.'],
  mcpImportEmpty: ['先粘贴要导入的 JSON。', 'Paste the JSON to import first.'],
  mcpLoading: ['正在读取 MCP 服务…', 'Loading MCP servers…'],
  mcpEmpty: ['还没有 MCP 服务。添加一个 stdio 或 HTTP 服务器后，它的工具会以 mcp__名称__工具 的形式出现。', 'No MCP servers yet. Add a stdio or HTTP server and its tools appear as mcp__name__tool.'],
  mcpUnavailableManager: ['当前 DSH 没有可用的 MCP 管理器（@deepseek-ai/dsh-mcp-manager），服务状态与测试/重启不可用。', 'This DSH build has no MCP manager (@deepseek-ai/dsh-mcp-manager); status, test, and restart are unavailable.'],
  mcpUnavailableEditor: ['当前 DSH 不提供配置编辑器，MCP 设置只读。', 'This DSH build provides no configuration editor, so MCP settings are read-only.'],
  mcpUnavailableEntry: ['没有找到 MCP 管理器的配置行（mcp-manager）。', 'No mcp-manager configuration row was found.'],
  mcpSave: ['保存', 'Save'],
  mcpSaving: ['保存中…', 'Saving…'],
  mcpCancel: ['取消', 'Cancel'],
  mcpEdit: ['编辑', 'Edit'],
  mcpDelete: ['删除', 'Delete'],
  mcpDeleteConfirm: ['确认删除', 'Confirm delete'],
  mcpRestore: ['恢复继承', 'Restore inherited'],
  mcpRestoreConfirm: ['确认恢复', 'Confirm restore'],
  mcpProbe: ['测试连接', 'Test connection'],
  mcpProbing: ['测试中…', 'Testing…'],
  mcpRestart: ['重启', 'Restart'],
  mcpRestarting: ['重启中…', 'Restarting…'],
  mcpSaved: ['已保存；该服务会重建，工具在重新连接后可用。', 'Saved; the server is rebuilt and its tools return once it reconnects.'],
  mcpRemoved: ['已删除。', 'Deleted.'],
  mcpRestored: ['已恢复为继承配置。', 'Restored to the inherited configuration.'],
  mcpSaveFailed: ['保存失败', 'Save failed'],
  mcpDeleteFailed: ['删除失败', 'Delete failed'],
  mcpProbeFailed: ['测试失败', 'Test failed'],
  mcpRestartFailed: ['重启失败', 'Restart failed'],
  mcpLoadFailed: ['读取 MCP 服务失败', 'Could not read the MCP servers'],
  mcpBadgeUser: ['用户添加', 'Added here'],
  mcpBadgeInherited: ['继承', 'Inherited'],
  mcpBadgeOverridden: ['已覆盖', 'Overridden'],
  mcpBadgeRegistered: ['插件注册', 'Plugin-registered'],
  mcpBadgeRetained: ['清理未完成', 'Cleanup pending'],
  mcpRegisteredHint: ['由插件注册，设置中不可编辑；可以测试连接或重启。', 'Registered by a plugin and not editable here; you can test or restart it.'],
  mcpRetainedHint: ['该条目已被移除，但连接没有完全关闭；重启 DSH 后清理。', 'This entry was removed but its connection did not close; restart DSH to clean it up.'],
  mcpTools: ['工具命名空间', 'Tool namespace'],
  mcpStatusConnected: ['已连接 · {count} 个工具', 'Connected · {count} tools'],
  mcpStatusConnecting: ['连接中…', 'Connecting…'],
  mcpStatusReconnecting: ['重连中 · 第 {attempt}/{max} 次', 'Reconnecting · attempt {attempt}/{max}'],
  mcpStatusWaiting: ['等待凭据', 'Waiting for credentials'],
  mcpStatusDisabled: ['已停用', 'Disabled'],
  mcpStatusFailed: ['失败 · {reason}', 'Failed · {reason}'],
  mcpStatusClosed: ['已关闭', 'Closed'],
  mcpStatusUnknown: ['未知（管理器未启用）', 'Unknown (manager unavailable)'],
  mcpReasonGaveUp: ['重连次数用尽', 'reconnect budget exhausted'],
  mcpReasonReconnectDisabled: ['连接丢失且未开启重连', 'connection lost with reconnect off'],
  mcpReasonUnclosed: ['连接未完全关闭', 'connection did not close'],
  mcpReasonLoad: ['加载失败', 'load failed'],
  mcpReasonCleanup: ['清理未完成', 'cleanup incomplete'],
  mcpReasonOther: ['未知原因', 'unknown reason'],
  mcpLastError: ['最近错误：{message}', 'Last error: {message}'],
  mcpNewTitle: ['添加 MCP 服务', 'Add an MCP server'],
  mcpEditTitle: ['编辑 {name}', 'Edit {name}'],
  mcpFieldName: ['名称', 'Name'],
  mcpFieldNameHint: ['字母、数字、下划线和连字符，1–32 个字符；同时是工具命名空间 mcp__名称__工具 的一部分。', 'Letters, digits, underscores, and hyphens, 1–32 characters; also part of the tool namespace mcp__name__tool.'],
  mcpFieldNameAuto: ['留空时自动使用「{name}」。', 'Leave blank to use “{name}”.'],
  mcpFieldTransport: ['传输方式', 'Transport'],
  mcpTransportStdio: ['stdio（本地进程）', 'stdio (local process)'],
  mcpTransportHttp: ['HTTP（远程服务）', 'HTTP (remote service)'],
  mcpFieldCommand: ['命令', 'Command'],
  mcpFieldArgs: ['参数', 'Arguments'],
  mcpFieldArgsHint: ['每行一个参数。', 'One argument per line.'],
  mcpFieldEnv: ['环境变量', 'Environment'],
  mcpFieldEnvHint: ['每行一个 KEY=VALUE。', 'One KEY=VALUE per line.'],
  mcpFieldCwd: ['工作目录', 'Working directory'],
  mcpFieldUrl: ['服务地址', 'Endpoint URL'],
  mcpFieldHeaders: ['请求头', 'Headers'],
  mcpFieldHeadersHint: ['每行一个 Header: value。', 'One Header: value per line.'],
  mcpFieldEnabled: ['启用', 'Enabled'],
  mcpFieldEnabledHint: ['关闭后保留条目，但不再连接，也不再提供工具。', 'Off keeps the entry but stops connecting and withdraws its tools.'],
  mcpAdvanced: ['高级', 'Advanced'],
  mcpFieldStartupTimeout: ['启动超时（毫秒）', 'Startup timeout (ms)'],
  mcpFieldToolTimeout: ['工具调用超时（毫秒）', 'Tool call timeout (ms)'],
  mcpFieldCloseTimeout: ['关闭超时（毫秒）', 'Close timeout (ms)'],
  mcpFieldReconnect: ['断线重连', 'Reconnect'],
  mcpFieldReconnectInitial: ['首次重连延迟（毫秒）', 'First retry delay (ms)'],
  mcpFieldReconnectMax: ['最大重连延迟（毫秒）', 'Maximum retry delay (ms)'],
  mcpFieldReconnectAttempts: ['最多重连次数', 'Maximum attempts'],
  mcpExpressionHint: ['字段以 !!js 开头时保存为表达式（例如 !!js process.env.MCP_TOKEN），否则保存为字面值。', 'A value starting with !!js is saved as an expression (for example !!js process.env.MCP_TOKEN); anything else is a literal.'],
  mcpSecretsHint: ['env 与 headers 的值会明文保存在 profile 配置里；优先使用 ${credential:参考名} 模板。', 'env and header values are stored in the profile in plain text; prefer ${credential:name} templates.'],
  mcpProbeOk: ['连接成功 · {count} 个工具 · {ms} ms', 'Connected · {count} tools · {ms} ms'],
  mcpProbeOkServer: ['连接成功 · {server} {version} · {count} 个工具 · {ms} ms', 'Connected · {server} {version} · {count} tools · {ms} ms'],
  mcpProbeFail: ['测试失败（{stage}）· {message} · {ms} ms', 'Test failed ({stage}) · {message} · {ms} ms'],
  mcpProbeStageConnect: ['连接', 'connect'],
  mcpProbeStageList: ['列工具', 'list tools'],
  mcpProbeTruncated: ['工具列表已截断', 'The tool list was truncated'],
  mcpProbeCleanup: ['关闭未确认或清理失败：{message}', 'Closure unconfirmed or cleanup failed: {message}'],
  mcpProbeUnconfirmed: ['关闭未确认', 'Closure was not confirmed'],
  mcpSummary: ['{total} 个服务 · {connected} 已连接 · {disabled} 已停用', '{total} servers · {connected} connected · {disabled} disabled'],
  mcpDocument: ['保存位置：{path}', 'Saved to: {path}'],
  mcpErrorNameRequired: ['请输入名称', 'Enter a name'],
  mcpErrorNamePattern: ['名称只能包含字母、数字、下划线和连字符（1–32 个字符）', 'Use letters, digits, underscores, and hyphens only (1–32 characters)'],
  mcpErrorNameTaken: ['已有同名服务', 'A server with this name already exists'],
  mcpErrorCommandRequired: ['stdio 服务需要命令', 'A stdio server needs a command'],
  mcpErrorCommandLooksLikeUrl: ['这里要填本地启动命令，不是网址。请切换到 HTTP，并把网址填到「服务地址」。', 'This field starts a local process, not a URL. Switch to HTTP and paste the URL into Endpoint URL.'],
  mcpUseHttp: ['改用 HTTP', 'Use HTTP instead'],
  mcpErrorUrlRequired: ['HTTP 服务需要地址', 'An HTTP server needs a URL'],
  mcpErrorUrlScheme: ['地址必须以 http:// 或 https:// 开头', 'The URL must start with http:// or https://'],
  mcpErrorTimer: ['请输入 1–2147483647 之间的整数', 'Enter an integer from 1 to 2147483647'],
  mcpErrorArgsInvalid: ['参数必须是文本行', 'Arguments must be text lines'],
  mcpErrorPairs: ['有格式不正确的行，请按“每行一个”填写', 'Some lines are malformed; use one entry per line'],
  mcpErrorFieldInvalid: ['请检查标红的字段', 'Check the highlighted fields'],
  mcpDeleteTitle: ['删除服务「{name}」？', 'Delete the server “{name}”?'],
  mcpDeleteMessage: ['删除后它会断开连接，工具不再可用。此操作无法撤销。', 'It disconnects and its tools stop being available. This cannot be undone.'],
  mcpRestoreTitle: ['恢复「{name}」的继承配置？', 'Restore the inherited entry for “{name}”?'],
  mcpRestoreMessage: ['你在本机对它的修改会被丢弃，恢复为继承来的配置。', 'Your local changes to it are discarded and the inherited entry comes back.'],
  mcpCloseDialog: ['关闭弹窗', 'Close dialog'],
  mcpCloseToast: ['关闭提示', 'Dismiss notification'],
})

// ---------------------------------------------------------------------------
// Draft <-> editor text
// ---------------------------------------------------------------------------

function numberText(value) {
  return typeof value === 'number' && Number.isFinite(value) ? String(value) : ''
}

function parseNumber(text) {
  const raw = String(text ?? '').trim()
  if (raw === '') return undefined
  return Number(raw)
}

/** The same defaults apply to a new form and to fields absent from a saved entry. */
function formOfDraft(draft = {}, base = {}) {
  return {
    mode: 'add',
    name: '',
    ...base,
    transport: normalizeTransport(draft.transport),
    enabled: draft.enabled !== false,
    command: textOf(draft.command),
    argsText: formatList(draft.args),
    envText: formatPairs(draft.env, '='),
    cwd: textOf(draft.cwd),
    url: textOf(draft.url),
    headersText: formatPairs(draft.headers, ':'),
    startupTimeoutMs: numberText(draft.startupTimeoutMs),
    toolCallTimeoutMs: numberText(draft.toolCallTimeoutMs),
    closeTimeoutMs: numberText(draft.closeTimeoutMs),
    reconnectEnabled: typeof draft.reconnect?.enabled === 'boolean' ? draft.reconnect.enabled : undefined,
    reconnectInitialDelayMs: numberText(draft.reconnect?.initialDelayMs),
    reconnectMaxDelayMs: numberText(draft.reconnect?.maxDelayMs),
    reconnectMaxAttempts: numberText(draft.reconnect?.maxAttempts),
  }
}

/** Build the editor form for one server view. */
function editorOf(view) {
  return formOfDraft(view.draft, {
    mode: 'edit',
    originalName: view.name,
    name: view.name,
  })
}

/** The JSON tab starts from exactly what the form currently holds. */
function jsonTextOfForm(form) {
  const name = form.name.trim() || 'server'
  return `${JSON.stringify({ mcpServers: { [name]: jsonEntryOfDraft(draftOfEditor(form)) } }, null, 2)}\n`
}

/** A brand-new form with nothing typed in yet has no useful JSON to show. */
function isBlankEditor(form) {
  return ['name', 'command', 'argsText', 'envText', 'cwd', 'url', 'headersText']
    .every(key => String(form[key] ?? '').trim() === '')
}

const JSON_EXAMPLE = `{
  "mcpServers": {
    "filesystem": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-filesystem", "C:/path/to/folder"]
    }
  }
}`

/** Build the wire draft from the editor form. */
function draftOfEditor(form, errors = {}) {
  const reconnectTouched = form.reconnectEnabled !== undefined
    || form.reconnectInitialDelayMs !== ''
    || form.reconnectMaxDelayMs !== ''
    || form.reconnectMaxAttempts !== ''
  const draft = {
    transport: normalizeTransport(form.transport),
    enabled: form.enabled !== false,
    startupTimeoutMs: parseNumber(form.startupTimeoutMs),
    toolCallTimeoutMs: parseNumber(form.toolCallTimeoutMs),
    closeTimeoutMs: parseNumber(form.closeTimeoutMs),
  }
  if (reconnectTouched) {
    draft.reconnect = {
      enabled: form.reconnectEnabled,
      initialDelayMs: parseNumber(form.reconnectInitialDelayMs),
      maxDelayMs: parseNumber(form.reconnectMaxDelayMs),
      maxAttempts: parseNumber(form.reconnectMaxAttempts),
    }
  }
  // Validate only the active transport. A hidden, half-edited field stays in
  // the form if the user switches back, but cannot block the current save.
  const stdio = draft.transport === 'stdio'
  const field = stdio ? 'env' : 'headers'
  const pairs = stdio ? parsePairs(form.envText, '=') : parsePairs(form.headersText, ':')
  if (pairs.errors.length) errors[field] = 'mcpErrorPairs'
  draft[field] = Object.fromEntries(Object.entries(pairs.value).map(([key, value]) => [key, valueOfText(value)]))
  if (stdio) {
    draft.command = valueOfText(form.command)
    draft.args = parseList(form.argsText).map(valueOfText)
    draft.cwd = valueOfText(form.cwd)
  } else draft.url = valueOfText(form.url)
  return draft
}

function statusKey(status) {
  switch (status?.state) {
    case 'connected': return 'mcpStatusConnected'
    case 'reconnecting': return 'mcpStatusReconnecting'
    case 'waiting-credentials': return 'mcpStatusWaiting'
    case 'disabled': return 'mcpStatusDisabled'
    case 'failed': return 'mcpStatusFailed'
    case 'closed': return 'mcpStatusClosed'
    case 'unknown': return 'mcpStatusUnknown'
    default: return 'mcpStatusConnecting'
  }
}

function reasonKey(reason) {
  switch (reason) {
    case 'gave-up': return 'mcpReasonGaveUp'
    case 'reconnect-disabled': return 'mcpReasonReconnectDisabled'
    case 'unclosed-generation': return 'mcpReasonUnclosed'
    case 'load': return 'mcpReasonLoad'
    case 'cleanup': return 'mcpReasonCleanup'
    default: return 'mcpReasonOther'
  }
}

/** One localized status line with its optional error detail. */
function statusText(t, status) {
  const view = status ?? { state: 'connecting' }
  const key = statusKey(view)
  const params = { count: view.toolCount ?? 0, attempt: view.attempt ?? 0, max: view.maxAttempts ?? 0, reason: t(reasonKey(view.reason)) }
  return t(key, params)
}

/** One-line endpoint or command summary for a server card. */
function serverMeta(view) {
  const draft = view.draft
  if (!draft) return ''
  if (normalizeTransport(draft.transport) !== 'stdio') return textOf(draft.url)
  const args = Array.isArray(draft.args) ? draft.args.map(textOf).join(' ') : ''
  return `${textOf(draft.command)}${args === '' ? '' : ` ${args}`}`.trim()
}

function badgeKeys(view) {
  const keys = []
  if (view.source === 'registered') keys.push('mcpBadgeRegistered')
  else if (view.source === 'retained') keys.push('mcpBadgeRetained')
  else if (view.origin === 'inherited') {
    keys.push('mcpBadgeInherited')
    if (view.overridden === true) keys.push('mcpBadgeOverridden')
  } else keys.push('mcpBadgeUser')
  return keys
}

// ---------------------------------------------------------------------------
// Remote envelope
// ---------------------------------------------------------------------------

/** The failure message of one Remote answer, when it carries one. */
function failureMessage(response) {
  const error = response !== null && typeof response === 'object' ? response.error : undefined
  if (error === null || typeof error !== 'object') return undefined
  if (typeof error.message === 'string' && error.message !== '') return error.message
  if (typeof error.code === 'string' && error.code !== '') return error.code
  return undefined
}

// The Gateway counts business arguments separately from the optional signal.
async function callRemote(method, ...args) {
  const response = await method(...args, undefined)
  const value = remoteValueOf(response)
  if (value === undefined) throw new Error(failureMessage(response) ?? 'remote call failed')
  return value
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export function McpSettingsPage(props) {
  return h(ConnectorSettings, { ...props, key: useRemoteKey(props.remote) })
}

function ConnectorSettings({ remote, t, embedded = false, active = true, toasts: shared, onOverview }) {
  const [overview, setOverview] = useState(undefined)
  const [statuses, setStatuses] = useState(() => Object.create(null))
  const [loadError, setLoadError] = useState(undefined)
  const [editorRequest, setEditorRequest] = useState(null)
  const [busy, setBusy] = useState(() => new Map())
  const actions = useRef(busy)
  const [probes, setProbes] = useState({})
  const pendingProbes = useRef(new Set())
  const [confirm, setConfirm] = useState(null)
  const [refreshing, setRefreshing] = useState(false)
  const [query, setQuery] = useState('')
  const searchRef = useRef(null)
  // The hub owns one toast list for all tabs; a page mounted on its own keeps its own.
  const own = useToasts()
  const { toasts, push, dismiss } = shared ?? own
  const tRef = useRef(t)
  tRef.current = t
  // Each tab visit owns its reads. A slower overview supplies fallback statuses
  // only for servers absent from a newer poll.
  const reads = useMemo(() => ({ overview: 0, status: 0, received: 0 }), [active, remote])
  const loadStatuses = useCallback(async (poll = false) => {
    if (!reads.active || (poll && reads.pending) || globalThis.document?.visibilityState === 'hidden') return
    const request = ++reads.status
    reads.pending = true
    try {
      const value = await callRemote(remote.mcpStatuses)
      if (request !== reads.status || !hasNamedRows(value?.servers)) return
      const next = Object.create(null)
      for (const entry of value.servers) next[entry.name] = entry.status
      reads.received = request
      setStatuses(current => configEqual(current, next) ? current : next)
    } catch { /* Keep the last status until a successful refresh. */ }
    finally { if (request === reads.status) reads.pending = false }
  }, [remote, reads])

  const refreshAll = useCallback(async () => {
    if (!reads.active) return
    const request = ++reads.overview
    const previous = reads.received
    setRefreshing(true)
    const overview = callRemote(remote.mcpOverview)
    const status = loadStatuses()
    try {
      const value = await overview
      if (request !== reads.overview) return
      if (!hasNamedRows(value?.servers)) throw new Error(tRef.current('mcpLoadFailed'))
      if (reads.received === previous) setStatuses(Object.create(null))
      setOverview(value)
      setLoadError(undefined)
      onOverview?.(value)
    } catch (error) {
      if (request === reads.overview) setLoadError(error?.message || tRef.current('mcpLoadFailed'))
    } finally {
      await status
      if (request === reads.overview) setRefreshing(false)
    }
  }, [remote, reads, loadStatuses, onOverview])

  useEffect(() => {
    if (active === false) return
    reads.active = true
    void refreshAll()
    const timer = setInterval(() => { void loadStatuses(true) }, POLL_MS)
    return () => {
      reads.active = false
      reads.overview++
      reads.status++
      clearInterval(timer)
    }
  }, [refreshAll, loadStatuses, reads, active])

  // Claim the name synchronously so a second click before render cannot write twice.
  function markBusy(name, action) {
    const next = new Map(actions.current)
    if (action) next.set(name, action)
    else next.delete(name)
    actions.current = next
    setBusy(next)
  }
  const runAction = async (name, action, errorKey, run) => {
    if (actions.current.has(name)) return
    markBusy(name, action)
    try {
      await run()
      if (action === 'restart') await loadStatuses()
      else await refreshAll()
    } catch (error) {
      push('error', error?.message || tRef.current(errorKey))
    } finally {
      markBusy(name)
    }
  }

  const toggle = ({ name, draft }, enabled) => runAction(name, 'toggle', 'mcpSaveFailed', async () => {
    await callRemote(remote.mcpSaveServer, { name, originalName: name, draft: { ...draft, enabled } })
    push('ok', tRef.current('mcpSaved'))
  })

  const remove = ({ name }, restore) => runAction(name, 'remove', 'mcpDeleteFailed', async () => {
    await callRemote(remote.mcpRemoveServer, restore ? { name, restore: true } : { name })
    setConfirm(null)
    push('ok', tRef.current(restore ? 'mcpRestored' : 'mcpRemoved'))
  })

  const restart = ({ name }) => runAction(name, 'restart', 'mcpRestartFailed',
    () => callRemote(remote.mcpRestartServer, { name }))

  // A successful test is one line of news, so it becomes a toast; a failure has
  // to be read next to the server it belongs to and stays on the card.
  const probe = async view => {
    if (pendingProbes.current.has(view.name) || probes[view.name]?.pending === true) return
    pendingProbes.current.add(view.name)
    setProbes(current => ({ ...current, [view.name]: { pending: true } }))
    try {
      const result = await callRemote(remote.mcpProbeServer, { name: view.name })
      if (result?.ok === true) {
        setProbes(current => {
          const next = { ...current }
          delete next[view.name]
          return next
        })
        push('ok', probeSuccessText(tRef.current, result))
        return
      }
      setProbes(current => ({ ...current, [view.name]: result }))
    } catch (error) {
      setProbes(current => ({
        ...current,
        [view.name]: { ok: false, message: error instanceof Error && error.message !== '' ? error.message : tRef.current('mcpProbeFailed') },
      }))
    } finally {
      pendingProbes.current.delete(view.name)
    }
  }

  const servers = overview?.servers ?? []
  const existingNames = useMemo(() => servers.map(server => server.name), [servers])
  const exported = useMemo(() => servers.some(server => server.draft !== undefined)
    ? serverJsonText(servers) : undefined, [servers])
  const visibleServers = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (needle === '') return servers
    return servers.filter(server => [
      server.name,
      serverMeta(server),
      server.draft?.url,
      typeof server.draft?.command === 'string' ? server.draft.command : '',
    ].some(value => typeof value === 'string' && value.toLowerCase().includes(needle)))
  }, [query, servers])
  const counts = useMemo(() => {
    const summary = { total: servers.length, connected: 0, disabled: 0 }
    for (const server of servers) {
      const state = (statuses[server.name] ?? server.status)?.state
      if (state === 'connected' || state === 'disabled') summary[state]++
    }
    return summary
  }, [servers, statuses])
  const writable = overview?.writable === true
  const unavailableKey = overview?.unavailableReason === 'editor-missing'
    ? 'mcpUnavailableEditor'
    : overview?.unavailableReason === 'entry-missing'
      ? 'mcpUnavailableEntry'
      : overview?.unavailableReason === 'manager-missing'
        ? 'mcpUnavailableManager'
        : undefined

  const summary = servers.length === 0 ? undefined : t('mcpSummary', counts)
  const confirmView = confirm === null ? undefined : servers.find(server => server.name === confirm)
  const confirmRestore = confirmView?.source === 'configured' && confirmView.origin === 'inherited'

  return h('div', { className: embedded ? 'dsh-mcp-page dsh-mcp-page-embedded' : 'dsh-mcp-page' },
    // The hub already injects the shared settings, dialog, and toast styles for
    // its three tabs; an embedded page only adds its own.
    embedded ? null : h('style', null, SETTINGS_STYLES, DIALOG_STYLES, TOAST_STYLES),
    h('style', null, MCP_STYLES),
    embedded ? null : h('div', { className: 'dsh-mr-page-head' },
      h('div', { className: 'dsh-mr-page-icon' }, h(McpSectionIcon, { size: 26 })),
      h('div', { className: 'dsh-mr-page-head-text' },
        h('h2', null, t('mcpTitle')),
        h('p', { className: 'dsh-mr-page-sub' }, summary ?? t('mcpSubtitle')))),
    embedded ? null : h('details', { className: 'dsh-mr-about' },
      h('summary', null, h('span', null, t('mcpAbout'))),
      h('p', null, t('mcpDescription'))),
    embedded ? h('p', { className: 'dsh-mr-page-sub dsh-mcp-embedded-summary' }, summary ?? t('mcpSubtitle')) : null,
    loadError === undefined ? null : h(Notice, { kind: 'error' }, loadError),
    unavailableKey === undefined ? null : h(Notice, { kind: 'warn' }, t(unavailableKey)),
    h('div', { className: 'dsh-mcp-toolbar' },
      servers.length === 0 ? null : h('input', {
        ref: searchRef, className: 'dsh-ct-hub-search dsh-mcp-search',
        type: 'search',
        value: query,
        placeholder: t('mcpSearch'),
        'aria-label': t('mcpSearch'),
        onChange: event => setQuery(event.target.value),
      }),
      iconButton('add', t('mcpAdd'), {
        onClick: () => { setEditorRequest({ mode: 'add' }) },
        disabled: !writable,
        className: 'dsh-mr-btn dsh-mr-btn-primary',
      }),
      iconButton(refreshing ? 'busy' : 'refresh', refreshing ? t('mcpRefreshing') : t('mcpRefresh'), {
        disabled: refreshing,
        onClick: () => { void refreshAll() },
      }),
      exported !== undefined
        ? h(CopyButton, {
          text: exported,
          label: t('mcpExportJson'),
          copiedLabel: t('mcpCopied'),
          className: 'dsh-mr-btn',
          onError: () => { push('error', t('mcpCopyFailed')) },
        })
        : null,
      overview?.documentPath === undefined ? null : h('span', { className: 'dsh-mcp-document', title: overview.documentPath }, t('mcpDocument', { path: overview.documentPath }))),
    overview === undefined
      ? (loadError === undefined
        ? h(React.Fragment, null,
          h('p', { className: 'dsh-mr-page-sub', role: 'status' }, t('mcpLoading')),
          h('ul', { className: 'dsh-mcp-list', 'aria-hidden': true },
            [0, 1, 2].map(index => h('li', { key: index, className: 'dsh-mcp-card dsh-ct-skeleton' },
              h(SkeletonLines)))))
        : h('p', { className: 'dsh-mr-page-sub' }, t('mcpLoadFailed')))
      : servers.length === 0
        ? h('div', { className: 'dsh-mcp-empty' },
          h('p', null, t('mcpEmpty')),
          writable ? iconButton('add', t('mcpAdd'), { onClick: () => setEditorRequest({ mode: 'add' }) }) : null)
        : visibleServers.length === 0
          ? h('div', { className: 'dsh-mcp-empty' },
            h('p', null, t('mcpNoMatch')),
            iconButton('clear', t('mcpClearSearch'), { onClick: () => { setQuery(''); searchRef.current?.focus() } }))
          : h('ul', { className: 'dsh-mcp-list' }, visibleServers.map(server => h(ServerCard, {
            key: server.name,
            t,
            view: server,
            status: statuses[server.name] ?? server.status,
            busy: busy.get(server.name),
            probe: Object.hasOwn(probes, server.name) ? probes[server.name] : undefined,
            writable,
            onToggle: next => { void toggle(server, next) },
            onProbe: () => { void probe(server) },
            onRestart: () => { void restart(server) },
            onEdit: () => { setEditorRequest({ mode: 'edit', view: server }) },
            onRemove: () => { setConfirm(server.name) },
          }))),
    editorRequest === null ? null : h(ConnectorEditor, {
      key: `${editorRequest.mode}:${editorRequest.view?.name ?? 'new'}`,
      t,
      request: editorRequest,
      remote,
      existingNames,
      refreshAll,
      push,
      onClose: () => { setEditorRequest(null) },
    }),
    confirmView === undefined ? null : h(ConfirmDialog, {
      title: t(confirmRestore ? 'mcpRestoreTitle' : 'mcpDeleteTitle', { name: confirmView.name }),
      titleId: 'dsh-mcp-confirm-title',
      message: t(confirmRestore ? 'mcpRestoreMessage' : 'mcpDeleteMessage'),
      confirmLabel: t(confirmRestore ? 'mcpRestoreConfirm' : 'mcpDeleteConfirm'),
      cancelLabel: t('mcpCancel'),
      closeLabel: t('mcpCloseDialog'),
      busy: busy.get(confirmView.name) === 'remove',
      onCancel: () => { setConfirm(null) },
      onConfirm: () => { void remove(confirmView, confirmRestore) },
    }),
    shared === undefined ? h(ToastViewport, { toasts, onDismiss: dismiss, closeLabel: t('mcpCloseToast') }) : null)
}

/**
 * The dialog owns its own form state so typing cannot re-render the server
 * list. Its request is replaced only when the user opens a different editor,
 * and a Host swap remounts the whole page above it.
 */
function ConnectorEditor({ t, request, remote, existingNames, refreshAll, push, onClose }) {
  const [editor, setEditor] = useState(() => request.mode === 'add'
    ? formOfDraft() : editorOf(request.view))
  const [importing, setImporting] = useState(false)
  const active = useRef(true)
  const importLock = useRef(false)
  const tRef = useRef(t)
  const closeRef = useRef(onClose)
  const refreshRef = useRef(refreshAll)
  useEffect(() => () => { active.current = false }, [])
  tRef.current = t
  closeRef.current = onClose
  refreshRef.current = refreshAll

  const save = async payload => {
    await callRemote(remote.mcpSaveServer, payload)
    if (!active.current) return
    closeRef.current()
    push('ok', tRef.current('mcpSaved'))
    await refreshRef.current()
  }

  /** Add every clean entry from the JSON tab, then re-read the overview once. */
  const importJson = async parsed => {
    if (parsed.error !== undefined || parsed.servers.length === 0
      || parsed.servers.some(entry => entry.errors.length > 0)) {
      return { ok: false, parsed }
    }
    if (importLock.current) return
    importLock.current = true
    setImporting(true)
    let saved = 0
    try {
      for (const entry of parsed.servers) {
        if (!active.current) return { ok: true, cancelled: true }
        await callRemote(remote.mcpSaveServer, { name: entry.name, draft: entry.draft })
        saved += 1
      }
      if (!active.current) return { ok: true, cancelled: true }
      closeRef.current()
      push('ok', tRef.current('mcpImported', { count: parsed.servers.length }))
      await refreshRef.current()
      return { ok: true }
    } catch (error) {
      if (!active.current) return { ok: true, cancelled: true }
      const detail = error instanceof Error && error.message !== '' ? error.message : tRef.current('mcpSaveFailed')
      if (saved > 0) {
        // Earlier entries are already durable; keeping the dialog open would
        // retry them and report false name conflicts.
        closeRef.current()
        push('error', `${tRef.current('mcpImportPartial', { count: saved })} ${detail}`)
        await refreshRef.current()
        return { ok: true, partial: true }
      }
      return { ok: false, parsed, hostError: detail }
    } finally {
      importLock.current = false
      setImporting(false)
    }
  }

  return h(ServerDialog, {
    t,
    editor,
    existingNames,
    saving: editor.saving === true || importing,
    onClose,
    onFormChange: setEditor,
    onSave: save,
    onImport: importJson,
  })
}

function ServerCard({
  t, view, status, busy, probe, writable,
  onToggle, onProbe, onRestart, onEdit, onRemove,
}) {
  const working = busy !== undefined
  const canEdit = writable && view.source === 'configured'
  const meta = serverMeta(view)
  const isInherited = view.source === 'configured' && view.origin === 'inherited'
  const removeKey = isInherited ? 'mcpRestore' : 'mcpDelete'
  const detail = status?.lastError
  return h('li', { className: `dsh-mcp-card dsh-ct-card dsh-mcp-card-${status?.state ?? 'unknown'}` },
    h('div', { className: 'dsh-mcp-card-head' },
      h('div', { className: 'dsh-mcp-card-title' },
        h('code', { className: 'dsh-mcp-name', id: `dsh-mcp-enabled-label-${view.name}` }, view.name),
        badgeKeys(view).map(key => h('span', { key, className: 'dsh-mcp-badge' }, t(key))),
        h('span', { className: 'dsh-mcp-transport' },
          typeof view.draft?.transport === 'string' && view.draft.transport !== ''
            ? (view.draft.transport === 'stdio' ? 'stdio' : view.draft.transport === 'streamable-http' ? 'HTTP' : view.draft.transport)
            : 'stdio')),
      canEdit
        ? h(Switch, {
          inputId: `dsh-mcp-enabled-${view.name}`,
          checked: view.draft?.enabled !== false,
          disabled: working,
          onChange: onToggle,
          labelledBy: `dsh-mcp-enabled-label-${view.name}`,
        })
        : null),
    h('p', { className: 'dsh-mcp-status', role: 'status' },
      h('span', { className: 'dsh-mcp-dot', 'aria-hidden': true }),
      statusText(t, status)),
    meta === '' ? null : h('p', { className: 'dsh-mcp-meta' }, meta),
    h('p', { className: 'dsh-mcp-meta' }, `${t('mcpTools')} · ${view.toolNamespace}*`),
    detail === undefined ? null : h('p', { className: 'dsh-mcp-error-detail' }, t('mcpLastError', { message: detail })),
    view.source === 'registered' ? h('p', { className: 'dsh-mcp-hint' }, t('mcpRegisteredHint')) : null,
    view.source === 'retained' ? h('p', { className: 'dsh-mcp-hint' }, t('mcpRetainedHint')) : null,
    probe === undefined ? null : h(ProbeResult, { t, result: probe }),
    h('div', { className: 'dsh-mcp-actions' },
      iconButton(probe?.pending === true ? 'busy' : 'probe', probe?.pending === true ? t('mcpProbing') : t('mcpProbe'), {
        disabled: working || probe?.pending === true,
        onClick: onProbe,
      }),
      iconButton(busy === 'restart' ? 'busy' : 'restart', busy === 'restart' ? t('mcpRestarting') : t('mcpRestart'), {
        disabled: working,
        onClick: onRestart,
      }),
      canEdit
        ? iconButton('edit', t('mcpEdit'), { disabled: working, onClick: onEdit })
        : null,
      canEdit
        ? iconButton(isInherited ? 'reset' : 'remove', t(removeKey), { disabled: working, onClick: onRemove })
        : null))
}

/** The one-line outcome of a successful connection test, with its caveats. */
function probeSuccessText(t, result) {
  const summary = result.serverInfo?.name !== undefined
    ? t('mcpProbeOkServer', {
      server: result.serverInfo.name,
      version: result.serverInfo.version,
      count: result.toolNames?.length ?? 0,
      ms: result.durationMs ?? 0,
    })
    : t('mcpProbeOk', { count: result.toolNames?.length ?? 0, ms: result.durationMs ?? 0 })
  const caveats = []
  if (result.truncated === true) caveats.push(t('mcpProbeTruncated'))
  if (result.closeConfirmed === false) caveats.push(t('mcpProbeUnconfirmed'))
  if (typeof result.cleanupError === 'string') caveats.push(t('mcpProbeCleanup', { message: result.cleanupError }))
  return caveats.length === 0 ? summary : `${summary} · ${caveats.join(' · ')}`
}

/** A failed connection test, kept on the card it belongs to. */
function ProbeResult({ t, result }) {
  if (result?.pending === true || result?.ok === true) return null
  return h('div', { className: 'dsh-mcp-probe dsh-mcp-probe-error' },
    h('p', null, t('mcpProbeFail', {
      stage: result?.stage === 'list' ? t('mcpProbeStageList') : t('mcpProbeStageConnect'),
      message: result?.message ?? t('mcpProbeFailed'),
      ms: result?.durationMs ?? 0,
    })))
}

function Field({ id, label, hint, error, children }) {
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  return h('div', { className: 'dsh-mcp-field' },
    h('label', { id: `${id}-label`, className: 'dsh-mcp-field-label', htmlFor: id }, label),
    children,
    hint === undefined ? null : h('p', { id: hintId, className: 'dsh-mcp-field-hint' }, hint),
    error === undefined ? null : h('p', { id: errorId, className: 'dsh-mcp-field-error', role: 'alert' }, error))
}

/** Translate one import problem, including the field-specific Host codes. */
function importIssueText(t, issue) {
  if (issue.code === 'mcpImportPairsShape') {
    return t(issue.code, { field: t(issue.params?.field === 'headers' ? 'mcpFieldHeaders' : 'mcpFieldEnv') })
  }
  return t(issue.code, issue.params)
}

/** Every problem found in the pasted document, one line per server. */
function ImportIssues({ t, failure }) {
  if (failure === undefined) return null
  const lines = []
  if (failure.hostError !== undefined) lines.push(failure.hostError)
  if (failure.parsed?.error !== undefined) {
    lines.push(t(failure.parsed.error.code, { detail: failure.parsed.error.detail ?? '' }))
  }
  for (const server of failure.parsed?.servers ?? []) {
    for (const issue of server.errors) {
      lines.push(`${server.name}: ${importIssueText(t, issue)}`)
    }
  }
  if (lines.length === 0) return null
  return h(Notice, { kind: 'error' },
    h('div', { className: 'dsh-mcp-import-issues' }, lines.map((line, index) => h('p', { key: index }, line))))
}

/**
 * Add/edit dialog with two views: the structured form and pasted JSON.
 *
 * Adding from JSON can create several servers at once; editing accepts exactly
 * one and first maps it back into the form, so a rename still goes through the
 * same validated save. Switching tabs never writes anything.
 */
function ServerDialog({ t, editor, existingNames, saving, onClose, onFormChange, onSave, onImport }) {
  const [mode, setMode] = useState('form')
  const [jsonText, setJsonText] = useState('')
  const [failure, setFailure] = useState(undefined)
  const analysis = useMemo(() => (mode === 'json'
    ? parseServerJson(jsonText, { existingNames, originalName: editor.originalName })
    : undefined), [mode, jsonText, existingNames, editor.originalName])
  const cleanCount = analysis !== undefined && analysis.error === undefined
    ? analysis.servers.filter(entry => entry.errors.length === 0).length
    : 0

  const switchMode = next => {
    if (next === mode) return
    setFailure(undefined)
    if (next === 'json') {
      setJsonText(editor.mode === 'add' && isBlankEditor(editor) ? '' : jsonTextOfForm(editor))
      setMode('json')
      return
    }
    // An untouched (empty) JSON tab is not malformed JSON: the example lives
    // in the placeholder and the form still holds whatever the user typed.
    if (jsonText.trim() === '') {
      setMode('form')
      return
    }
    // Otherwise JSON → form is the checkpoint: malformed or ambiguous text
    // stays in the editor until it maps to exactly one server.
    const parsed = analysis
    if (parsed.error !== undefined || parsed.servers.some(entry => entry.errors.length > 0)) {
      setFailure({ parsed })
      setMode('json')
      return
    }
    if (parsed.servers.length !== 1) {
      setFailure({ issues: [{ code: 'mcpImportSingleOnly' }] })
      setMode('json')
      return
    }
    const entry = parsed.servers[0]
    onFormChange(formOfDraft(entry.draft, {
      mode: editor.mode,
      originalName: editor.originalName,
      name: entry.name,
    }))
    setMode('form')
  }

  const importAll = async () => {
    if (jsonText.trim() === '') {
      setFailure({ issues: [{ code: 'mcpImportEmpty' }] })
      return
    }
    const result = await onImport(analysis)
    if (result?.ok === false) setFailure(result)
  }

  const title = editor.mode === 'add' ? t('mcpNewTitle') : t('mcpEditTitle', { name: editor.originalName ?? editor.name })
  const footer = h(React.Fragment, null,
    h('button', {
      type: 'button', className: 'dsh-mr-btn', disabled: saving,
      onClick: onClose,
    }, t('mcpCancel')),
    mode === 'form'
      ? h('button', {
        type: 'submit', form: 'dsh-mcp-editor-form', className: 'dsh-mr-btn dsh-mr-btn-primary', disabled: saving,
      }, saving ? t('mcpSaving') : t('mcpSave'))
      : editor.mode === 'edit'
        ? h('button', {
          type: 'button', className: 'dsh-mr-btn dsh-mr-btn-primary', disabled: saving,
          onClick: () => { switchMode('form') },
        }, t('mcpJsonApply'))
        : h('button', {
          type: 'button', className: 'dsh-mr-btn dsh-mr-btn-primary', disabled: saving,
          onClick: () => { void importAll() },
        }, saving ? t('mcpImporting') : t('mcpImportRun')))

  const issueView = failure?.issues !== undefined
    ? h(Notice, { kind: 'error' },
      h('div', { className: 'dsh-mcp-import-issues' },
        failure.issues.map((issue, index) => h('p', { key: index }, importIssueText(t, issue)))))
    : h(ImportIssues, { t, failure })

  return h(Modal, {
    title,
    titleId: 'dsh-mcp-dialog-title',
    closeLabel: t('mcpCloseDialog'),
    busy: saving,
    onClose,
    footer,
  },
  h('div', { className: 'dsh-mcp-view-switch' },
    h(Segmented, {
      name: 'dsh-mcp-editor-mode',
      value: mode,
      disabled: saving,
      labelledBy: 'dsh-mcp-dialog-title',
      onChange: switchMode,
      options: [
        { id: 'dsh-mcp-mode-form', value: 'form', label: t('mcpTabForm') },
        { id: 'dsh-mcp-mode-json', value: 'json', label: t('mcpTabJson') },
      ],
    })),
  issueView,
  mode === 'form'
    ? h(ServerEditor, {
      t,
      form: editor,
      existingNames,
      onChange: onFormChange,
      onSave,
    })
    : h('div', { className: 'dsh-mcp-json' },
      h('p', { className: 'dsh-mcp-hint' }, t(editor.mode === 'edit' ? 'mcpJsonEditHint' : 'mcpJsonHint')),
      h('p', { className: 'dsh-mcp-hint' }, t('mcpSecretsHint')),
      h('textarea', {
        id: 'dsh-mcp-json-text',
        className: 'dsh-mcp-textarea dsh-mcp-json-text',
        value: jsonText,
        disabled: saving,
        spellCheck: false,
        autoComplete: 'off',
        autoFocus: true,
        placeholder: JSON_EXAMPLE,
        'aria-label': t('mcpTabJson'),
        onChange: event => { setJsonText(event.target.value); setFailure(undefined) },
      }),
      analysis?.error === undefined && cleanCount > 0 && failure === undefined
        ? h('p', { className: 'dsh-mcp-hint', role: 'status' }, t('mcpImportReady', { count: cleanCount }))
        : null))
}

/**
 * The add/edit form. The dialog around it owns the title, the close button,
 * and the Cancel/Save footer; the save button submits this form by id.
 */
function ServerEditor({ t, form, existingNames, onChange, onSave }) {
  const submitLock = useRef(false)
  const update = (key, value) => onChange({ ...form, [key]: value, hostError: undefined })
  const errors = {}
  const draft = draftOfEditor(form, errors)
  // Only a new server may be named from its package/URL. Clearing the name of
  // an existing server is an error, never an implicit rename.
  const suggestion = form.mode === 'add' && form.name.trim() === ''
    ? suggestServerName(draft, { existingNames, originalName: form.originalName })
    : undefined
  const name = form.name.trim() || suggestion || ''
  const commandLooksLikeUrl = form.transport === 'stdio' && /^https?:\/\//i.test(form.command.trim())
  const useHttpFromCommand = () => {
    if (!commandLooksLikeUrl) return
    onChange({
      ...form,
      transport: 'streamable-http',
      url: form.command.trim(),
      command: '',
      argsText: '',
      hostError: undefined,
    })
  }
  const validation = validateDraft(draft, { name, originalName: form.originalName, existingNames })
  const autoName = () => { if (suggestion !== undefined) update('name', suggestion) }
  Object.assign(errors, validation.errors)
  const errorText = key => (errors[key] === undefined ? undefined : t(errors[key]))
  const id = suffix => `dsh-mcp-${suffix}`
  const describedBy = (key, withHint = true) => [
    withHint ? `${id(key)}-hint` : undefined,
    errors[key] === undefined ? undefined : `${id(key)}-error`,
  ].filter(Boolean).join(' ') || undefined
  const disabled = form.saving === true
  const submit = async event => {
    event.preventDefault()
    if (submitLock.current || form.saving === true) return
    if (Object.keys(errors).length > 0) {
      // Keep a suggested name visible even when another field still needs work.
      onChange({ ...form, name, hostError: t('mcpErrorFieldInvalid') })
      return
    }
    submitLock.current = true
    onChange({ ...form, name, saving: true, hostError: undefined })
    try {
      await onSave({ name, originalName: form.originalName, draft })
    } catch (error) {
      onChange({
        ...form,
        name,
        saving: false,
        hostError: error instanceof Error && error.message !== '' ? error.message : t('mcpSaveFailed'),
      })
    } finally {
      submitLock.current = false
    }
  }
  const field = (key, labelKey, hint, options = {}) => {
    const multiline = options.rows !== undefined
    const name = multiline ? key + 'Text' : key
    return h(Field, { key, id: id(key), label: t(labelKey), hint, error: errorText(key) },
      h(multiline ? 'textarea' : 'input', {
        id: id(key),
        className: multiline ? 'dsh-mcp-textarea' : 'dsh-mcp-input',
        type: multiline ? undefined : 'text',
        value: form[name],
        disabled,
        spellCheck: false,
        autoComplete: 'off',
        'aria-invalid': errors[key] === undefined ? undefined : true,
        'aria-describedby': describedBy(key, hint !== undefined),
        onChange: event => update(name, event.target.value),
        ...options,
      }))
  }
  const numberInput = (key, labelKey) => field(key, labelKey, undefined, {
    className: 'dsh-mcp-input dsh-mcp-input-number', type: 'number', inputMode: 'numeric',
    min: 1, max: MAX_TIMER_MS, step: 1,
  })
  const nameHint = t('mcpFieldNameHint')
  return h('form', {
    id: 'dsh-mcp-editor-form',
    className: 'dsh-mcp-editor',
    onSubmit: event => { void submit(event) },
  },
  form.hostError === undefined ? null : h(Notice, { kind: 'error' }, form.hostError),
    h('div', { className: 'dsh-mcp-grid' },
      field('name', 'mcpFieldName', suggestion === undefined
        ? nameHint : nameHint + ' ' + t('mcpFieldNameAuto', { name: suggestion }),
      { maxLength: 32, autoFocus: true, onBlur: autoName }),
      h(Field, { id: id('transport'), label: t('mcpFieldTransport') },
        h(Segmented, {
          name: 'dsh-mcp-transport',
          value: form.transport,
          disabled,
          labelledBy: `${id('transport')}-label`,
          onChange: value => update('transport', value),
          options: [
            { id: id('transport-stdio'), value: 'stdio', label: t('mcpTransportStdio') },
            { id: id('transport-http'), value: 'streamable-http', label: t('mcpTransportHttp') },
          ],
        }))),
    commandLooksLikeUrl
      ? h('div', { className: 'dsh-mcp-url-hint', role: 'status' },
        h('p', null, t('mcpErrorCommandLooksLikeUrl')),
        h('button', {
          type: 'button', className: 'dsh-mr-btn dsh-mr-btn-sm', disabled,
          onClick: useHttpFromCommand,
        }, t('mcpUseHttp')))
      : null,
    form.transport === 'stdio'
      ? h('div', { className: 'dsh-mcp-grid' },
        field('command', 'mcpFieldCommand', undefined, { placeholder: 'npx', onBlur: autoName }),
        field('cwd', 'mcpFieldCwd', undefined, { placeholder: '/path/to/workdir' }),
        field('args', 'mcpFieldArgs', t('mcpFieldArgsHint'), { rows: 3, onBlur: autoName }),
        field('env', 'mcpFieldEnv', t('mcpFieldEnvHint'), { rows: 3 }))
      : h('div', { className: 'dsh-mcp-grid' },
        field('url', 'mcpFieldUrl', undefined, { placeholder: 'https://mcp.example.com/mcp', onBlur: autoName }),
        field('headers', 'mcpFieldHeaders', t('mcpFieldHeadersHint'), { rows: 3 })),
    h(SettingsCard, { title: t('mcpFieldEnabled'), titleId: id('enabled-card-title'), controlId: id('enabled') },
      h('div', { className: 'dsh-mcp-inline' },
        h('p', { className: 'dsh-mcp-hint' }, t('mcpFieldEnabledHint')),
        h(Switch, {
          inputId: id('enabled'),
          checked: form.enabled !== false,
          disabled,
          onChange: value => update('enabled', value),
          labelledBy: id('enabled-card-title'),
        }))),
    h(Details, { summary: t('mcpAdvanced') },
      h('div', { className: 'dsh-mcp-grid' },
        numberInput('startupTimeoutMs', 'mcpFieldStartupTimeout'),
        numberInput('toolCallTimeoutMs', 'mcpFieldToolTimeout'),
        numberInput('closeTimeoutMs', 'mcpFieldCloseTimeout')),
      h('div', { className: 'dsh-mcp-inline' },
        h('span', { id: id('reconnect-label'), className: 'dsh-mcp-field-label' }, t('mcpFieldReconnect')),
        h(Switch, {
          inputId: id('reconnect'),
          checked: form.reconnectEnabled !== false,
          disabled,
          onChange: value => update('reconnectEnabled', value),
          labelledBy: id('reconnect-label'),
        })),
      h('div', { className: 'dsh-mcp-grid' },
        numberInput('reconnectInitialDelayMs', 'mcpFieldReconnectInitial'),
        numberInput('reconnectMaxDelayMs', 'mcpFieldReconnectMax'),
        numberInput('reconnectMaxAttempts', 'mcpFieldReconnectAttempts')),
      h('p', { className: 'dsh-mcp-hint' }, t('mcpExpressionHint')),
      h('p', { className: 'dsh-mcp-hint' }, t('mcpSecretsHint'))))
}

export const MCP_STYLES = `
.dsh-mcp-page{display:flex;flex-direction:column;gap:12px;width:100%;max-width:760px;height:100%;min-height:0;box-sizing:border-box;color:var(--dsw-alias-label-primary);container-type:inline-size}
.dsh-mcp-page-embedded{max-width:none;height:auto;min-height:unset}
.dsh-mcp-page-embedded .dsh-mcp-list{flex:none;overflow:visible}
.dsh-mcp-embedded-summary{margin:0;flex:none}
.dsh-mcp-toolbar{display:flex;align-items:center;gap:6px;flex-wrap:wrap;flex:none}
.dsh-mcp-search{flex:1 1 150px}
.dsh-mcp-view-switch{flex:none}
.dsh-mcp-url-hint{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:8px 10px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 35%,var(--dsw-alias-border-l2));border-radius:8px;background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 8%,transparent);color:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 78%,var(--dsw-alias-label-primary,#111827));font-size:12px;line-height:18px}
.dsh-mcp-url-hint p{margin:0}
.dsh-mcp-json{display:flex;flex-direction:column;gap:4px}
.dsh-mcp-textarea.dsh-mcp-json-text{min-height:320px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;line-height:18px}
.dsh-mcp-import-issues{display:flex;flex-direction:column;gap:2px}
.dsh-mcp-import-issues p{margin:0;overflow-wrap:anywhere}
.dsh-mcp-document{min-width:0;margin-inline-start:auto;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;overflow-wrap:anywhere}
.dsh-mcp-list{display:grid;align-content:start;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:0;padding:0;list-style:none;flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain}
.dsh-mcp-empty{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px;border:1px dashed var(--dsw-alias-border-l2);border-radius:12px;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px;flex:none}
.dsh-mcp-empty p{margin:0;overflow-wrap:anywhere}
.dsh-mcp-page>.dsh-mr-notice{flex:none}
.dsh-mcp-card{display:flex;flex-direction:column;min-width:0;overflow-wrap:anywhere;border:1px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-1);padding:16px 16px 10px}
.dsh-mcp-card-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px}
.dsh-mcp-card-title{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}
.dsh-mcp-name{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:13px;line-height:20px;font-weight:600;max-width:100%;overflow-wrap:anywhere}
.dsh-mcp-badge{display:inline-flex;align-items:center;height:18px;padding:0 6px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:11px;line-height:18px}
.dsh-mcp-transport{color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:18px;text-transform:uppercase;letter-spacing:.04em}
.dsh-mcp-status{display:flex;align-items:center;gap:6px;margin:6px 0 0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
.dsh-mcp-dot{width:7px;height:7px;border-radius:50%;flex:none;background:var(--dsw-alias-label-tertiary)}
.dsh-mcp-card-connected .dsh-mcp-dot{background:var(--dsw-alias-state-success-primary,#16a34a)}
.dsh-mcp-card-connecting .dsh-mcp-dot,.dsh-mcp-card-reconnecting .dsh-mcp-dot{background:var(--dsw-alias-state-warn-primary,#d97706)}
.dsh-mcp-card-failed .dsh-mcp-dot{background:var(--dsw-alias-state-error-primary,#dc2626)}
.dsh-mcp-card-waiting-credentials .dsh-mcp-dot{background:var(--dsw-alias-state-warn-primary,#d97706)}
.dsh-mcp-card-connecting .dsh-mcp-dot,.dsh-mcp-card-reconnecting .dsh-mcp-dot,.dsh-mcp-card-waiting-credentials .dsh-mcp-dot{animation:dsh-ct-pulse 1.4s ease-in-out infinite}
@keyframes dsh-ct-pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.45;transform:scale(.8)}}
.dsh-mcp-meta{margin:4px 0 0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;overflow-wrap:anywhere}
.dsh-mcp-hint{margin:6px 0 0;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px}
.dsh-mcp-error-detail{margin:4px 0 0;color:var(--dsw-alias-state-error-primary,#dc2626);font-size:12px;line-height:18px;overflow-wrap:anywhere}
.dsh-mcp-actions{display:flex;align-items:center;gap:4px;flex-wrap:wrap;margin-top:auto;padding-top:16px;position:relative}
.dsh-mcp-actions::before{content:'';position:absolute;top:9px;left:0;right:0;border-top:1px solid var(--dsw-alias-border-l2)}
.dsh-mcp-actions button:nth-child(2){margin-inline-end:auto}
.dsh-mcp-probe{margin-top:8px;padding:8px 10px;border-radius:8px;background:var(--dsw-alias-bg-layer-2);font-size:12px;line-height:18px}
.dsh-mcp-probe p{margin:0}
.dsh-mcp-probe-error{color:var(--dsw-alias-state-error-primary,#dc2626)}
.dsh-mcp-editor{display:flex;flex-direction:column;gap:10px;padding:14px 16px;border:1px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-1)}
.dsh-mcp-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 16px}
.dsh-mcp-field{display:flex;flex-direction:column;gap:4px;min-width:0}
.dsh-mcp-field-label{color:var(--dsw-alias-label-primary);font-size:12px;line-height:18px;font-weight:500}
.dsh-mcp-field-hint{margin:0;color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:16px}
.dsh-mcp-field-error{margin:0;color:var(--dsw-alias-state-error-primary,#dc2626);font-size:11px;line-height:16px}
.dsh-mcp-input{box-sizing:border-box;width:100%;height:32px;padding:0 9px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px}
.dsh-mcp-input:focus{outline:none;border-color:var(--dsw-alias-link,#2563eb);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-link,#2563eb) 18%,transparent)}
.dsh-mcp-input[aria-invalid=true]{border-color:var(--dsw-alias-state-error-primary,#dc2626)}
.dsh-mcp-input:disabled{opacity:.5;cursor:default}
.dsh-mcp-input-number{max-width:180px}
.dsh-mcp-textarea{box-sizing:border-box;width:100%;padding:7px 9px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;line-height:18px;resize:vertical;min-height:56px}
.dsh-mcp-textarea:focus{outline:none;border-color:var(--dsw-alias-link,#2563eb);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-link,#2563eb) 18%,transparent)}
.dsh-mcp-textarea:disabled{opacity:.5;cursor:default}
.dsh-mcp-inline{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:6px 0}
.dsh-mcp-inline .dsh-mcp-hint{margin:0}
.dsh-ct-dialog-body .dsh-mcp-editor{padding:0;border:0;border-radius:0;background:transparent}
@container (max-width:300px){.dsh-mcp-search{flex-basis:100%}}
@container (max-width:630px){
  .dsh-mcp-list{grid-template-columns:minmax(0,1fr)}
  .dsh-mcp-grid{grid-template-columns:1fr}
  .dsh-mcp-document{margin-inline-start:0;width:100%}
}
@media(prefers-reduced-motion:reduce){
  .dsh-mcp-input,.dsh-mcp-textarea{transition:none}
  .dsh-mcp-card-connecting .dsh-mcp-dot,.dsh-mcp-card-reconnecting .dsh-mcp-dot,.dsh-mcp-card-waiting-credentials .dsh-mcp-dot{animation:none}
}
`
