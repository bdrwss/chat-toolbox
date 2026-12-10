/**
 * Settings → MCP servers: one page that manages the `servers` map of the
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
import { createPortal } from 'react-dom'
import { Details, Notice, Segmented, SETTINGS_STYLES, SettingsCard, Switch } from '../client/settings-ui.js'
import { remoteValueOf } from '../client/utils.js'
import {
  MAX_TIMER_MS,
  formatList,
  formatPairs,
  normalizeEntry,
  parseList,
  parsePairs,
  validateDraft,
} from './draft.js'

const NS = 'chat-toolbox'
export const MCP_SECTION_ID = 'chat-toolbox-mcp'
const POLL_MS = 3000
const EXPRESSION_PREFIX = /^!!js\s+/

const h = React.createElement

/** Server rack glyph for the settings navigation icon. */
export function McpSectionIcon({ size = 16 }) {
  return h('svg', { viewBox: '0 0 16 16', width: size, height: size, fill: 'none', 'aria-hidden': true },
    h('rect', { x: 2.5, y: 2.5, width: 11, height: 4.5, rx: 1.2, stroke: 'currentColor', strokeWidth: 1.4 }),
    h('rect', { x: 2.5, y: 9, width: 11, height: 4.5, rx: 1.2, stroke: 'currentColor', strokeWidth: 1.4 }),
    h('circle', { cx: 5, cy: 4.75, r: 0.85, fill: 'currentColor' }),
    h('circle', { cx: 5, cy: 11.25, r: 0.85, fill: 'currentColor' }),
    h('path', { d: 'M11 4.75h1.4M11 11.25h1.4', stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round' }))
}

export const mcpSettingsZh = {
  mcpNav: 'MCP 服务',
  mcpTitle: 'MCP 服务',
  mcpSubtitle: '管理 MCP 服务器的连接、启停与工具命名空间',
  mcpAbout: '功能说明',
  mcpDescription: '这里管理当前 profile 的 MCP 服务器：每个服务器的连接状态、启用与停用、连接测试与重启，以及它提供的工具命名空间（mcp__名称__工具）。写入会保存到 profile 的 cordis.patch.yml 的 mcp-manager 行；插件自己注册的服务器只读，继承来的服务器可以停用或恢复继承值，但不能删除。修改一个已连接的服务器会重建它，工具在重新连接完成前短暂不可用。',
  mcpAdd: '添加服务',
  mcpRefresh: '刷新',
  mcpLoading: '正在读取 MCP 服务…',
  mcpEmpty: '还没有 MCP 服务。添加一个 stdio 或 HTTP 服务器后，它的工具会以 mcp__名称__工具 的形式出现。',
  mcpUnavailableManager: '当前 DSH 没有可用的 MCP 管理器（@deepseek-ai/dsh-mcp-manager），服务状态与测试/重启不可用。',
  mcpUnavailableEditor: '当前 DSH 不提供配置编辑器，MCP 设置只读。',
  mcpUnavailableEntry: '没有找到 MCP 管理器的配置行（mcp-manager）。',
  mcpReadOnly: '只读',
  mcpRetry: '重试',
  mcpSave: '保存',
  mcpSaving: '保存中…',
  mcpCancel: '取消',
  mcpEdit: '编辑',
  mcpDelete: '删除',
  mcpDeleteConfirm: '确认删除',
  mcpRestore: '恢复继承',
  mcpRestoreConfirm: '确认恢复',
  mcpProbe: '测试连接',
  mcpProbing: '测试中…',
  mcpRestart: '重启',
  mcpRestarting: '重启中…',
  mcpSaved: '已保存；该服务会重建，工具在重新连接后可用。',
  mcpRemoved: '已删除。',
  mcpRestored: '已恢复为继承配置。',
  mcpSaveFailed: '保存失败',
  mcpDeleteFailed: '删除失败',
  mcpProbeFailed: '测试失败',
  mcpRestartFailed: '重启失败',
  mcpLoadFailed: '读取 MCP 服务失败',
  mcpBadgeUser: '用户添加',
  mcpBadgeInherited: '继承',
  mcpBadgeOverridden: '已覆盖',
  mcpBadgeRegistered: '插件注册',
  mcpBadgeRetained: '清理未完成',
  mcpRegisteredHint: '由插件注册，设置中不可编辑；可以测试连接或重启。',
  mcpRetainedHint: '该条目已被移除，但连接没有完全关闭；重启 DSH 后清理。',
  mcpTools: '工具命名空间',
  mcpStatusConnected: '已连接 · {count} 个工具',
  mcpStatusConnecting: '连接中…',
  mcpStatusReconnecting: '重连中 · 第 {attempt}/{max} 次',
  mcpStatusWaiting: '等待凭据',
  mcpStatusDisabled: '已停用',
  mcpStatusFailed: '失败 · {reason}',
  mcpStatusClosed: '已关闭',
  mcpStatusUnknown: '未知（管理器未启用）',
  mcpReasonGaveUp: '重连次数用尽',
  mcpReasonReconnectDisabled: '连接丢失且未开启重连',
  mcpReasonUnclosed: '连接未完全关闭',
  mcpReasonLoad: '加载失败',
  mcpReasonCleanup: '清理未完成',
  mcpReasonOther: '未知原因',
  mcpLastError: '最近错误：{message}',
  mcpNewTitle: '添加 MCP 服务',
  mcpEditTitle: '编辑 {name}',
  mcpFieldName: '名称',
  mcpFieldNameHint: '字母、数字、下划线和连字符，1–32 个字符；同时是工具命名空间 mcp__名称__工具 的一部分。',
  mcpFieldTransport: '传输方式',
  mcpTransportStdio: 'stdio（本地进程）',
  mcpTransportHttp: 'HTTP（远程服务）',
  mcpFieldCommand: '命令',
  mcpFieldArgs: '参数',
  mcpFieldArgsHint: '每行一个参数。',
  mcpFieldEnv: '环境变量',
  mcpFieldEnvHint: '每行一个 KEY=VALUE。',
  mcpFieldCwd: '工作目录',
  mcpFieldUrl: '服务地址',
  mcpFieldHeaders: '请求头',
  mcpFieldHeadersHint: '每行一个 Header: value。',
  mcpFieldEnabled: '启用',
  mcpFieldEnabledHint: '关闭后保留条目，但不再连接，也不再提供工具。',
  mcpAdvanced: '高级',
  mcpFieldStartupTimeout: '启动超时（毫秒）',
  mcpFieldToolTimeout: '工具调用超时（毫秒）',
  mcpFieldCloseTimeout: '关闭超时（毫秒）',
  mcpFieldReconnect: '断线重连',
  mcpFieldReconnectInitial: '首次重连延迟（毫秒）',
  mcpFieldReconnectMax: '最大重连延迟（毫秒）',
  mcpFieldReconnectAttempts: '最多重连次数',
  mcpExpressionHint: '字段以 !!js 开头时保存为表达式（例如 !!js process.env.MCP_TOKEN），否则保存为字面值。',
  mcpSecretsHint: 'env 与 headers 的值会明文保存在 profile 配置里；优先使用 ${credential:参考名} 模板。',
  mcpProbeOk: '连接成功 · {count} 个工具 · {ms} ms',
  mcpProbeOkServer: '连接成功 · {server} {version} · {count} 个工具 · {ms} ms',
  mcpProbeFail: '测试失败（{stage}）· {message} · {ms} ms',
  mcpProbeStageConnect: '连接',
  mcpProbeStageList: '列工具',
  mcpProbeTruncated: '工具列表已截断',
  mcpProbeCleanup: '关闭未确认或清理失败：{message}',
  mcpProbeUnconfirmed: '关闭未确认',
  mcpSummary: '{total} 个服务 · {connected} 已连接 · {disabled} 已停用',
  mcpDocument: '保存位置：{path}',
  mcpProbeSavedOnly: '只能测试已保存的服务。',
  mcpErrorNameRequired: '请输入名称',
  mcpErrorNamePattern: '名称只能包含字母、数字、下划线和连字符（1–32 个字符）',
  mcpErrorNameTaken: '已有同名服务',
  mcpErrorCommandRequired: 'stdio 服务需要命令',
  mcpErrorUrlRequired: 'HTTP 服务需要地址',
  mcpErrorUrlScheme: '地址必须以 http:// 或 https:// 开头',
  mcpErrorTimer: '请输入 1–2147483647 之间的整数',
  mcpErrorArgsInvalid: '参数必须是文本行',
  mcpErrorPairs: '有格式不正确的行，请按“每行一个”填写',
  mcpErrorFieldInvalid: '请检查标红的字段',
  mcpConfirmHint: '再次点击以确认',
  mcpCloseDialog: '关闭弹窗',
}

export const mcpSettingsEn = {
  mcpNav: 'MCP servers',
  mcpTitle: 'MCP servers',
  mcpSubtitle: 'Manage MCP servers, their connections, and tool namespaces',
  mcpAbout: 'About these settings',
  mcpDescription: 'This page manages the MCP servers of the current profile: connection state, enable/disable, connection test and restart, and the tool namespace each server provides (mcp__name__tool). Writes are saved to the mcp-manager row of the profile cordis.patch.yml. Servers registered by a plugin are read-only; inherited servers can be disabled or restored to their inherited entry but not deleted. Changing a connected server rebuilds it, so its tools are briefly unavailable until it reconnects.',
  mcpAdd: 'Add server',
  mcpRefresh: 'Refresh',
  mcpLoading: 'Loading MCP servers…',
  mcpEmpty: 'No MCP servers yet. Add a stdio or HTTP server and its tools appear as mcp__name__tool.',
  mcpUnavailableManager: 'This DSH build has no MCP manager (@deepseek-ai/dsh-mcp-manager); status, test, and restart are unavailable.',
  mcpUnavailableEditor: 'This DSH build provides no configuration editor, so MCP settings are read-only.',
  mcpUnavailableEntry: 'No mcp-manager configuration row was found.',
  mcpReadOnly: 'read-only',
  mcpRetry: 'Retry',
  mcpSave: 'Save',
  mcpSaving: 'Saving…',
  mcpCancel: 'Cancel',
  mcpEdit: 'Edit',
  mcpDelete: 'Delete',
  mcpDeleteConfirm: 'Confirm delete',
  mcpRestore: 'Restore inherited',
  mcpRestoreConfirm: 'Confirm restore',
  mcpProbe: 'Test connection',
  mcpProbing: 'Testing…',
  mcpRestart: 'Restart',
  mcpRestarting: 'Restarting…',
  mcpSaved: 'Saved; the server is rebuilt and its tools return once it reconnects.',
  mcpRemoved: 'Deleted.',
  mcpRestored: 'Restored to the inherited configuration.',
  mcpSaveFailed: 'Save failed',
  mcpDeleteFailed: 'Delete failed',
  mcpProbeFailed: 'Test failed',
  mcpRestartFailed: 'Restart failed',
  mcpLoadFailed: 'Could not read the MCP servers',
  mcpBadgeUser: 'Added here',
  mcpBadgeInherited: 'Inherited',
  mcpBadgeOverridden: 'Overridden',
  mcpBadgeRegistered: 'Plugin-registered',
  mcpBadgeRetained: 'Cleanup pending',
  mcpRegisteredHint: 'Registered by a plugin and not editable here; you can test or restart it.',
  mcpRetainedHint: 'This entry was removed but its connection did not close; restart DSH to clean it up.',
  mcpTools: 'Tool namespace',
  mcpStatusConnected: 'Connected · {count} tools',
  mcpStatusConnecting: 'Connecting…',
  mcpStatusReconnecting: 'Reconnecting · attempt {attempt}/{max}',
  mcpStatusWaiting: 'Waiting for credentials',
  mcpStatusDisabled: 'Disabled',
  mcpStatusFailed: 'Failed · {reason}',
  mcpStatusClosed: 'Closed',
  mcpStatusUnknown: 'Unknown (manager unavailable)',
  mcpReasonGaveUp: 'reconnect budget exhausted',
  mcpReasonReconnectDisabled: 'connection lost with reconnect off',
  mcpReasonUnclosed: 'connection did not close',
  mcpReasonLoad: 'load failed',
  mcpReasonCleanup: 'cleanup incomplete',
  mcpReasonOther: 'unknown reason',
  mcpLastError: 'Last error: {message}',
  mcpNewTitle: 'Add an MCP server',
  mcpEditTitle: 'Edit {name}',
  mcpFieldName: 'Name',
  mcpFieldNameHint: 'Letters, digits, underscores, and hyphens, 1–32 characters; also part of the tool namespace mcp__name__tool.',
  mcpFieldTransport: 'Transport',
  mcpTransportStdio: 'stdio (local process)',
  mcpTransportHttp: 'HTTP (remote service)',
  mcpFieldCommand: 'Command',
  mcpFieldArgs: 'Arguments',
  mcpFieldArgsHint: 'One argument per line.',
  mcpFieldEnv: 'Environment',
  mcpFieldEnvHint: 'One KEY=VALUE per line.',
  mcpFieldCwd: 'Working directory',
  mcpFieldUrl: 'Endpoint URL',
  mcpFieldHeaders: 'Headers',
  mcpFieldHeadersHint: 'One Header: value per line.',
  mcpFieldEnabled: 'Enabled',
  mcpFieldEnabledHint: 'Off keeps the entry but stops connecting and withdraws its tools.',
  mcpAdvanced: 'Advanced',
  mcpFieldStartupTimeout: 'Startup timeout (ms)',
  mcpFieldToolTimeout: 'Tool call timeout (ms)',
  mcpFieldCloseTimeout: 'Close timeout (ms)',
  mcpFieldReconnect: 'Reconnect',
  mcpFieldReconnectInitial: 'First retry delay (ms)',
  mcpFieldReconnectMax: 'Maximum retry delay (ms)',
  mcpFieldReconnectAttempts: 'Maximum attempts',
  mcpExpressionHint: 'A value starting with !!js is saved as an expression (for example !!js process.env.MCP_TOKEN); anything else is a literal.',
  mcpSecretsHint: 'env and header values are stored in the profile in plain text; prefer ${credential:name} templates.',
  mcpProbeOk: 'Connected · {count} tools · {ms} ms',
  mcpProbeOkServer: 'Connected · {server} {version} · {count} tools · {ms} ms',
  mcpProbeFail: 'Test failed ({stage}) · {message} · {ms} ms',
  mcpProbeStageConnect: 'connect',
  mcpProbeStageList: 'list tools',
  mcpProbeTruncated: 'The tool list was truncated',
  mcpProbeCleanup: 'Closure unconfirmed or cleanup failed: {message}',
  mcpProbeUnconfirmed: 'Closure was not confirmed',
  mcpSummary: '{total} servers · {connected} connected · {disabled} disabled',
  mcpDocument: 'Saved to: {path}',
  mcpProbeSavedOnly: 'Only saved servers can be tested.',
  mcpErrorNameRequired: 'Enter a name',
  mcpErrorNamePattern: 'Use letters, digits, underscores, and hyphens only (1–32 characters)',
  mcpErrorNameTaken: 'A server with this name already exists',
  mcpErrorCommandRequired: 'A stdio server needs a command',
  mcpErrorUrlRequired: 'An HTTP server needs a URL',
  mcpErrorUrlScheme: 'The URL must start with http:// or https://',
  mcpErrorTimer: 'Enter an integer from 1 to 2147483647',
  mcpErrorArgsInvalid: 'Arguments must be text lines',
  mcpErrorPairs: 'Some lines are malformed; use one entry per line',
  mcpErrorFieldInvalid: 'Check the highlighted fields',
  mcpConfirmHint: 'Click again to confirm',
  mcpCloseDialog: 'Close dialog',
}

/**
 * Register the settings section and its navigation icon. Each surface is
 * registered on its own so a renamed slot in a future DSH disables only that
 * surface, never the rest of the plugin.
 * @param {object} ctx Client context.
 * @param {object} remote The plugin's `chatToolbox` Remote namespace.
 */
export function registerMcpSettings(ctx, remote) {
  const t = ctx.locale.bind(NS)
  const guarded = (label, register) => {
    try {
      register()
    } catch (error) {
      console.warn(`chat-toolbox: ${label} unavailable in this DSH version: ${error?.message ?? error}`)
    }
  }
  guarded('settings.section', () => ctx.slots.inject('settings.section', () => ctx.slots.register({
    name: 'settings.section',
    id: MCP_SECTION_ID,
    order: 27,
    label: () => t('mcpNav'),
    locale: NS,
    inject: () => ({ remote }),
  }, McpSettingsPage)))
  guarded('settings.section.icon', () => ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
    name: 'settings.section.icon',
    id: MCP_SECTION_ID,
    order: 27,
    locale: NS,
  }, McpSectionIcon)))
}

// ---------------------------------------------------------------------------
// Draft <-> editor text
// ---------------------------------------------------------------------------

/** Render one draft string (literal or `{ js }` expression) as editor text. */
function textOf(value) {
  if (value !== null && typeof value === 'object' && typeof value.js === 'string') return `!!js ${value.js}`
  return typeof value === 'string' ? value : ''
}

/** Parse one editor field: a leading `!!js ` makes it an expression, else a literal. */
function valueOfText(text) {
  const raw = String(text ?? '')
  const match = EXPRESSION_PREFIX.exec(raw)
  if (match !== null) return { js: raw.slice(match[0].length) }
  return raw
}

function mapText(record, convert) {
  const out = {}
  for (const [key, value] of Object.entries(record ?? {})) out[key] = convert(value)
  return out
}

function numberText(value) {
  return typeof value === 'number' && Number.isFinite(value) ? String(value) : ''
}

function parseNumber(text) {
  const raw = String(text ?? '').trim()
  if (raw === '') return undefined
  return Number(raw)
}

function emptyEditor() {
  return {
    mode: 'add',
    originalName: undefined,
    name: '',
    transport: 'stdio',
    enabled: true,
    command: '',
    argsText: '',
    envText: '',
    cwd: '',
    url: '',
    headersText: '',
    startupTimeoutMs: '',
    toolCallTimeoutMs: '',
    closeTimeoutMs: '',
    reconnectEnabled: undefined,
    reconnectInitialDelayMs: '',
    reconnectMaxDelayMs: '',
    reconnectMaxAttempts: '',
    errors: {},
    hostError: undefined,
    saving: false,
  }
}

/** Build the editor form for one server view. */
function editorOf(view) {
  const draft = view.draft ?? normalizeEntry(undefined)
  return {
    ...emptyEditor(),
    mode: 'edit',
    originalName: view.name,
    name: view.name,
    transport: draft.transport === 'streamable-http' ? 'streamable-http' : 'stdio',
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

/** Build the wire draft from the editor form. */
function draftOfEditor(form) {
  const reconnectTouched = form.reconnectEnabled !== undefined
    || form.reconnectInitialDelayMs !== ''
    || form.reconnectMaxDelayMs !== ''
    || form.reconnectMaxAttempts !== ''
  const draft = {
    transport: form.transport === 'streamable-http' ? 'streamable-http' : 'stdio',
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
  if (draft.transport === 'stdio') {
    draft.command = valueOfText(form.command)
    draft.args = parseList(form.argsText).map(valueOfText)
    draft.env = mapText(parsePairs(form.envText, '=').value, valueOfText)
    draft.cwd = valueOfText(form.cwd)
  } else {
    draft.url = valueOfText(form.url)
    draft.headers = mapText(parsePairs(form.headersText, ':').value, valueOfText)
  }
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
  if (draft.transport === 'streamable-http') return textOf(draft.url)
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

/** Marker for Remote methods that declare no business parameter. */
const NO_REQUEST = Symbol('no-request')

/**
 * Call one Remote method and unwrap its envelope.
 *
 * The Gateway validates arity against the method's descriptor: a method with
 * zero business parameters accepts only an optional AbortSignal, so passing a
 * `{}` request plus `undefined` (two arguments) is rejected before the Host
 * ever sees the call. `mcpOverview` and `mcpStatuses` are such methods, so the
 * `NO_REQUEST` marker makes them receive only the signal. Request-bearing
 * methods keep the normal `(request, signal)` shape.
 * @param {(request: object | undefined, signal?: AbortSignal) => Promise<unknown>} method Remote method.
 * @param {object | typeof NO_REQUEST} request Wire request, or the no-request marker.
 * @returns {Promise<any>}
 */
async function callRemote(method, request) {
  const response = request === NO_REQUEST
    ? await method(undefined)
    : await method(request, undefined)
  const value = remoteValueOf(response)
  if (value === undefined) throw new Error(failureMessage(response) ?? 'remote call failed')
  return value
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export function McpSettingsPage({ remote, t }) {
  const [overview, setOverview] = useState(undefined)
  const [statuses, setStatuses] = useState({})
  const [loadError, setLoadError] = useState(undefined)
  const [notice, setNotice] = useState(undefined)
  const [editor, setEditor] = useState(null)
  const [busy, setBusy] = useState({})
  const [probes, setProbes] = useState({})
  const [confirm, setConfirm] = useState(null)
  const disposed = useRef(false)
  const tRef = useRef(t)
  tRef.current = t

  const loadStatuses = useCallback(async () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
    try {
      const value = await callRemote(remote.mcpStatuses, NO_REQUEST)
      if (disposed.current || !Array.isArray(value?.servers)) return
      const next = {}
      for (const entry of value.servers) next[entry.name] = entry.status
      setStatuses(next)
    } catch { /* keep the last statuses; the overview still explains an unavailable manager */ }
  }, [remote])

  const loadOverview = useCallback(async () => {
    try {
      const value = await callRemote(remote.mcpOverview, NO_REQUEST)
      if (disposed.current) return
      setOverview(value)
      setLoadError(undefined)
      const next = {}
      for (const server of value?.servers ?? []) next[server.name] = server.status
      setStatuses(current => ({ ...current, ...next }))
    } catch (error) {
      if (!disposed.current) setLoadError(error instanceof Error && error.message !== '' ? error.message : tRef.current('mcpLoadFailed'))
    }
  }, [remote])

  const refreshAll = useCallback(async () => {
    await Promise.all([loadOverview(), loadStatuses()])
  }, [loadOverview, loadStatuses])

  useEffect(() => {
    disposed.current = false
    void refreshAll()
    const timer = setInterval(() => { void loadStatuses() }, POLL_MS)
    return () => {
      disposed.current = true
      clearInterval(timer)
    }
  }, [refreshAll, loadStatuses])

  const setBusyFor = (name, action) => setBusy(current => ({ ...current, [name]: action }))
  const clearBusyFor = name => setBusy(current => {
    const next = { ...current }
    delete next[name]
    return next
  })

  const handleError = (error, fallbackKey) => {
    const message = error instanceof Error && error.message !== '' ? error.message : tRef.current(fallbackKey)
    setNotice({ kind: 'error', text: message })
  }

  const save = async payload => {
    await callRemote(remote.mcpSaveServer, payload)
    setEditor(null)
    setNotice({ kind: 'ok', text: tRef.current('mcpSaved') })
    await refreshAll()
  }

  const toggle = async (view, next) => {
    if (busy[view.name] !== undefined) return
    setBusyFor(view.name, 'toggle')
    setNotice(undefined)
    try {
      await callRemote(remote.mcpSaveServer, {
        name: view.name,
        originalName: view.name,
        draft: { ...view.draft, enabled: next },
      })
      setNotice({ kind: 'ok', text: tRef.current('mcpSaved') })
      await refreshAll()
    } catch (error) {
      handleError(error, 'mcpSaveFailed')
    } finally {
      clearBusyFor(view.name)
    }
  }

  const remove = async (view, restore) => {
    if (busy[view.name] !== undefined) return
    setBusyFor(view.name, 'remove')
    setNotice(undefined)
    try {
      await callRemote(remote.mcpRemoveServer, restore === true ? { name: view.name, restore: true } : { name: view.name })
      setConfirm(null)
      setNotice({ kind: 'ok', text: tRef.current(restore === true ? 'mcpRestored' : 'mcpRemoved') })
      await refreshAll()
    } catch (error) {
      handleError(error, 'mcpDeleteFailed')
    } finally {
      clearBusyFor(view.name)
    }
  }

  const probe = async view => {
    if (probes[view.name]?.pending === true) return
    setProbes(current => ({ ...current, [view.name]: { pending: true } }))
    try {
      const result = await callRemote(remote.mcpProbeServer, { name: view.name })
      setProbes(current => ({ ...current, [view.name]: result }))
    } catch (error) {
      setProbes(current => ({
        ...current,
        [view.name]: { ok: false, message: error instanceof Error && error.message !== '' ? error.message : tRef.current('mcpProbeFailed') },
      }))
    }
  }

  const restart = async view => {
    if (busy[view.name] !== undefined) return
    setBusyFor(view.name, 'restart')
    setNotice(undefined)
    try {
      await callRemote(remote.mcpRestartServer, { name: view.name })
      await loadStatuses()
    } catch (error) {
      handleError(error, 'mcpRestartFailed')
    } finally {
      clearBusyFor(view.name)
    }
  }

  const existingNames = useMemo(
    () => (overview?.servers ?? []).map(server => server.name),
    [overview],
  )
  const servers = overview?.servers ?? []
  const connected = servers.filter(server => (statuses[server.name] ?? server.status)?.state === 'connected').length
  const disabled = servers.filter(server => (statuses[server.name] ?? server.status)?.state === 'disabled').length
  const writable = overview?.writable === true
  const unavailableKey = overview?.unavailableReason === 'editor-missing'
    ? 'mcpUnavailableEditor'
    : overview?.unavailableReason === 'entry-missing'
      ? 'mcpUnavailableEntry'
      : overview?.unavailableReason === 'manager-missing'
        ? 'mcpUnavailableManager'
        : undefined

  const summary = servers.length === 0 ? undefined : t('mcpSummary', { total: servers.length, connected, disabled })

  return h('div', { className: 'dsh-mcp-page' },
    h('style', null, SETTINGS_STYLES),
    h('style', null, MCP_STYLES),
    h('div', { className: 'dsh-mr-page-head' },
      h('div', { className: 'dsh-mr-page-icon' }, h(McpSectionIcon, { size: 26 })),
      h('div', { className: 'dsh-mr-page-head-text' },
        h('h2', null, t('mcpTitle')),
        h('p', { className: 'dsh-mr-page-sub' }, summary ?? t('mcpSubtitle')))),
    h('details', { className: 'dsh-mr-about' },
      h('summary', null, h('span', null, t('mcpAbout'))),
      h('p', null, t('mcpDescription'))),
    loadError === undefined ? null : h(Notice, { kind: 'error' }, loadError),
    unavailableKey === undefined ? null : h(Notice, { kind: 'warn' }, t(unavailableKey)),
    h('div', { className: 'dsh-mcp-toolbar' },
      h('button', {
        type: 'button',
        className: 'dsh-mr-btn dsh-mr-btn-primary',
        disabled: !writable,
        onClick: () => { setNotice(undefined); setEditor(emptyEditor()) },
      }, t('mcpAdd')),
      h('button', { type: 'button', className: 'dsh-mr-btn', onClick: () => { void refreshAll() } }, t('mcpRefresh')),
      overview?.documentPath === undefined ? null : h('span', { className: 'dsh-mcp-document' }, t('mcpDocument', { path: overview.documentPath }))),
    notice === undefined ? null : h(Notice, { kind: notice.kind }, notice.text),
    editor === null ? null : h(ServerDialog, {
      t,
      form: editor,
      existingNames,
      onChange: next => setEditor(next),
      onCancel: () => setEditor(null),
      onSave: save,
    }),
    overview === undefined
      ? h('p', { className: 'dsh-mr-page-sub' }, loadError === undefined ? t('mcpLoading') : t('mcpLoadFailed'))
      : servers.length === 0
        ? h('p', { className: 'dsh-mcp-empty' }, t('mcpEmpty'))
        : h('ul', { className: 'dsh-mcp-list' }, servers.map(server => h(ServerCard, {
          key: server.name,
          t,
          view: server,
          status: statuses[server.name] ?? server.status,
          busy: busy[server.name],
          probe: probes[server.name],
          confirm: confirm === server.name,
          writable,
          onToggle: next => { void toggle(server, next) },
          onProbe: () => { void probe(server) },
          onRestart: () => { void restart(server) },
          onEdit: () => { setNotice(undefined); setEditor(editorOf(server)) },
          onRemove: restore => { void remove(server, restore) },
          onConfirm: value => setConfirm(value ? server.name : null),
        }))))
}

function ServerCard({
  t, view, status, busy, probe, confirm, writable,
  onToggle, onProbe, onRestart, onEdit, onRemove, onConfirm,
}) {
  const working = busy !== undefined
  const canEdit = writable && view.source === 'configured'
  const canToggle = canEdit && working === false
  const meta = serverMeta(view)
  const isInherited = view.source === 'configured' && view.origin === 'inherited'
  const removeKey = isInherited ? 'mcpRestore' : 'mcpDelete'
  const confirmKey = isInherited ? 'mcpRestoreConfirm' : 'mcpDeleteConfirm'
  const detail = status?.lastError
  return h('li', { className: `dsh-mcp-card dsh-mcp-card-${status?.state ?? 'unknown'}` },
    h('div', { className: 'dsh-mcp-card-head' },
      h('div', { className: 'dsh-mcp-card-title' },
        h('code', { className: 'dsh-mcp-name' }, view.name),
        badgeKeys(view).map(key => h('span', { key, className: 'dsh-mcp-badge' }, t(key))),
        h('span', { className: 'dsh-mcp-transport' }, view.draft?.transport === 'streamable-http' ? 'HTTP' : 'stdio')),
      canToggle || canEdit
        ? h(Switch, {
          inputId: `dsh-mcp-enabled-${view.name}`,
          checked: view.draft?.enabled !== false,
          disabled: !canToggle,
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
      h('button', {
        type: 'button', className: 'dsh-mr-btn', disabled: working || probe?.pending === true,
        onClick: onProbe,
      }, probe?.pending === true ? t('mcpProbing') : t('mcpProbe')),
      h('button', { type: 'button', className: 'dsh-mr-btn', disabled: working, onClick: onRestart },
        busy === 'restart' ? t('mcpRestarting') : t('mcpRestart')),
      canEdit ? h('button', { type: 'button', className: 'dsh-mr-btn', disabled: working, onClick: onEdit }, t('mcpEdit')) : null,
      canEdit
        ? h('button', {
          type: 'button',
          className: `dsh-mr-btn${confirm ? ' dsh-mcp-btn-danger' : ''}`,
          disabled: working,
          title: confirm ? t('mcpConfirmHint') : undefined,
          onClick: () => (confirm ? onRemove(isInherited) : onConfirm(true)),
        }, confirm ? t(confirmKey) : t(removeKey))
        : null))
}

function ProbeResult({ t, result }) {
  if (result?.pending === true) return null
  if (result?.ok === true) {
    const text = result.serverInfo?.name !== undefined
      ? t('mcpProbeOkServer', {
        server: result.serverInfo.name,
        version: result.serverInfo.version,
        count: result.toolNames?.length ?? 0,
        ms: result.durationMs ?? 0,
      })
      : t('mcpProbeOk', { count: result.toolNames?.length ?? 0, ms: result.durationMs ?? 0 })
    return h('div', { className: 'dsh-mcp-probe dsh-mcp-probe-ok' },
      h('p', null, text),
      result.truncated === true ? h('p', { className: 'dsh-mcp-hint' }, t('mcpProbeTruncated')) : null,
      result.closeConfirmed === false ? h('p', { className: 'dsh-mcp-hint' }, t('mcpProbeUnconfirmed')) : null,
      typeof result.cleanupError === 'string' ? h('p', { className: 'dsh-mcp-hint' }, t('mcpProbeCleanup', { message: result.cleanupError })) : null)
  }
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

/**
 * Render a modal into `document.body` so it escapes the settings panel's
 * scroll/clip/stacking context. Without a DOM (unit tests) the children render
 * inline, keeping the form discoverable by `react-test-renderer`.
 */
function ModalPortal({ children }) {
  if (typeof document === 'undefined' || document.body === null) return children
  return createPortal(children, document.body)
}

/**
 * Add/edit dialog. The whole operation — including the save — happens here;
 * the page behind it only lists servers. Escape, the close button, and a click
 * on the backdrop cancel, except while a save is in flight.
 */
function ServerDialog({ t, form, existingNames, onChange, onCancel, onSave }) {
  const titleId = 'dsh-mcp-dialog-title'
  const saving = form.saving === true
  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const onKeyDown = event => {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return
      event.preventDefault()
      event.stopImmediatePropagation()
      if (!saving) onCancel()
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [onCancel, saving])
  useEffect(() => {
    if (typeof document === 'undefined' || document.body === null) return undefined
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previous }
  }, [])
  const close = () => { if (!saving) onCancel() }
  return h(ModalPortal, null,
    h('div', {
      className: 'dsh-mcp-dialog-backdrop',
      onMouseDown: event => {
        if (event.target === event.currentTarget) close()
      },
    },
      h('div', {
        className: 'dsh-mcp-dialog-panel',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-labelledby': titleId,
        onMouseDown: event => event.stopPropagation(),
      },
        h('button', {
          type: 'button',
          className: 'dsh-mcp-dialog-close',
          'aria-label': t('mcpCloseDialog'),
          disabled: saving,
          onClick: close,
        }, '\u00d7'),
        h(ServerEditor, {
          titleId,
          t,
          form,
          existingNames,
          onChange,
          onCancel: close,
          onSave,
        }))))
}

function ServerEditor({ t, form, existingNames, onChange, onCancel, onSave, titleId }) {
  const update = (key, value) => onChange({ ...form, [key]: value, errors: { ...form.errors, [key]: undefined }, hostError: undefined })
  const draft = draftOfEditor(form)
  const envParsed = parsePairs(form.envText, '=')
  const headersParsed = parsePairs(form.headersText, ':')
  const validation = validateDraft(draft, { name: form.name, originalName: form.originalName, existingNames })
  const errors = { ...validation.errors }
  if (envParsed.errors.length > 0) errors.env = 'mcpErrorPairs'
  if (headersParsed.errors.length > 0) errors.headers = 'mcpErrorPairs'
  const errorText = key => (errors[key] === undefined ? undefined : t(errors[key]))
  const id = suffix => `dsh-mcp-${suffix}`
  const describedBy = (key, withHint = true) => [
    withHint ? `${id(key)}-hint` : undefined,
    errors[key] === undefined ? undefined : `${id(key)}-error`,
  ].filter(Boolean).join(' ') || undefined
  const disabled = form.saving === true
  const submit = async event => {
    event.preventDefault()
    if (form.saving === true) return
    if (!validation.ok || envParsed.errors.length > 0 || headersParsed.errors.length > 0) {
      onChange({ ...form, errors: { ...form.errors, ...errors }, hostError: t('mcpErrorFieldInvalid') })
      return
    }
    onChange({ ...form, saving: true, hostError: undefined })
    try {
      await onSave({ name: form.name.trim(), originalName: form.originalName, draft })
    } catch (error) {
      onChange({
        ...form,
        saving: false,
        hostError: error instanceof Error && error.message !== '' ? error.message : t('mcpSaveFailed'),
      })
    }
  }
  const textInput = (key, labelKey, hintKey, options = {}) => h(Field, {
    key,
    id: id(key),
    label: t(labelKey),
    hint: hintKey === undefined ? undefined : t(hintKey),
    error: errorText(key),
  }, h('input', {
    id: id(key),
    className: 'dsh-mcp-input',
    type: 'text',
    value: form[key],
    disabled,
    spellCheck: false,
    autoComplete: 'off',
    'aria-invalid': errors[key] === undefined ? undefined : true,
    'aria-describedby': describedBy(key, hintKey !== undefined),
    onChange: event => update(key, event.target.value),
    ...options,
  }))
  const numberInput = (key, labelKey) => h(Field, {
    key,
    id: id(key),
    label: t(labelKey),
    error: errorText(key),
  }, h('input', {
    id: id(key),
    className: 'dsh-mcp-input dsh-mcp-input-number',
    type: 'number',
    inputMode: 'numeric',
    min: 1,
    max: MAX_TIMER_MS,
    step: 1,
    value: form[key],
    disabled,
    'aria-invalid': errors[key] === undefined ? undefined : true,
    'aria-describedby': describedBy(key, false),
    onChange: event => update(key, event.target.value),
  }))
  return h('form', { className: 'dsh-mcp-editor', onSubmit: event => { void submit(event) } },
    h('div', { className: 'dsh-mcp-editor-head' },
      h('h3', { id: titleId }, form.mode === 'add' ? t('mcpNewTitle') : t('mcpEditTitle', { name: form.originalName ?? form.name }))),
    form.hostError === undefined ? null : h(Notice, { kind: 'error' }, form.hostError),
    h('div', { className: 'dsh-mcp-grid' },
      textInput('name', 'mcpFieldName', 'mcpFieldNameHint', { maxLength: 32, autoFocus: true }),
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
    form.transport === 'stdio'
      ? h('div', { className: 'dsh-mcp-grid' },
        textInput('command', 'mcpFieldCommand', undefined, { placeholder: 'npx' }),
        textInput('cwd', 'mcpFieldCwd', undefined, { placeholder: '/path/to/workdir' }),
        h(Field, { id: id('args'), label: t('mcpFieldArgs'), hint: t('mcpFieldArgsHint'), error: errorText('args') },
          h('textarea', {
            id: id('args'), className: 'dsh-mcp-textarea', rows: 3, value: form.argsText, disabled, spellCheck: false,
            'aria-describedby': describedBy('args'),
            onChange: event => update('argsText', event.target.value),
          })),
        h(Field, { id: id('env'), label: t('mcpFieldEnv'), hint: t('mcpFieldEnvHint'), error: errorText('env') },
          h('textarea', {
            id: id('env'), className: 'dsh-mcp-textarea', rows: 3, value: form.envText, disabled, spellCheck: false,
            'aria-describedby': describedBy('env'),
            onChange: event => update('envText', event.target.value),
          })))
      : h('div', { className: 'dsh-mcp-grid' },
        textInput('url', 'mcpFieldUrl', undefined, { placeholder: 'https://mcp.example.com/mcp' }),
        h(Field, { id: id('headers'), label: t('mcpFieldHeaders'), hint: t('mcpFieldHeadersHint'), error: errorText('headers') },
          h('textarea', {
            id: id('headers'), className: 'dsh-mcp-textarea', rows: 3, value: form.headersText, disabled, spellCheck: false,
            'aria-describedby': describedBy('headers'),
            onChange: event => update('headersText', event.target.value),
          }))),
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
      h('p', { className: 'dsh-mcp-hint' }, t('mcpSecretsHint'))),
    h('div', { className: 'dsh-mcp-editor-actions' },
      h('button', { type: 'button', className: 'dsh-mr-btn', disabled, onClick: onCancel }, t('mcpCancel')),
      h('button', { type: 'submit', className: 'dsh-mr-btn dsh-mr-btn-primary', disabled }, form.saving === true ? t('mcpSaving') : t('mcpSave'))))
}

export const MCP_STYLES = `
.dsh-mcp-page{display:flex;flex-direction:column;gap:12px;width:100%;max-width:760px;height:100%;min-height:0;box-sizing:border-box;color:var(--dsw-alias-label-primary);container-type:inline-size}
.dsh-mcp-toolbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;flex:none}
.dsh-mcp-document{margin-left:auto;color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:18px;overflow-wrap:anywhere}
.dsh-mcp-list{display:flex;flex-direction:column;gap:10px;margin:0;padding:0;list-style:none;flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain}
.dsh-mcp-empty{margin:0;padding:18px 16px;border:1px dashed var(--dsw-alias-border-l2);border-radius:12px;color:var(--dsw-alias-label-tertiary);font-size:13px;line-height:20px;flex:none}
.dsh-mcp-page>.dsh-mr-notice{flex:none}
.dsh-mcp-card{border:1px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-1);padding:12px 16px}
.dsh-mcp-card-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px}
.dsh-mcp-card-title{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}
.dsh-mcp-name{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:13px;line-height:20px;font-weight:600}
.dsh-mcp-badge{display:inline-flex;align-items:center;height:18px;padding:0 6px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:11px;line-height:18px}
.dsh-mcp-transport{color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:18px;text-transform:uppercase;letter-spacing:.04em}
.dsh-mcp-status{display:flex;align-items:center;gap:6px;margin:6px 0 0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
.dsh-mcp-dot{width:7px;height:7px;border-radius:50%;flex:none;background:var(--dsw-alias-label-tertiary)}
.dsh-mcp-card-connected .dsh-mcp-dot{background:var(--dsw-alias-state-success-primary,#16a34a)}
.dsh-mcp-card-connecting .dsh-mcp-dot,.dsh-mcp-card-reconnecting .dsh-mcp-dot{background:var(--dsw-alias-state-warn-primary,#d97706)}
.dsh-mcp-card-failed .dsh-mcp-dot{background:var(--dsw-alias-state-error-primary,#dc2626)}
.dsh-mcp-card-waiting-credentials .dsh-mcp-dot{background:var(--dsw-alias-state-warn-primary,#d97706)}
.dsh-mcp-meta{margin:4px 0 0;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px;overflow-wrap:anywhere}
.dsh-mcp-hint{margin:6px 0 0;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px}
.dsh-mcp-error-detail{margin:4px 0 0;color:var(--dsw-alias-state-error-primary,#dc2626);font-size:12px;line-height:18px;overflow-wrap:anywhere}
.dsh-mcp-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px;padding-top:10px;border-top:.5px solid var(--dsw-alias-border-l2)}
.dsh-mcp-btn-danger{color:var(--dsw-alias-state-error-primary,#dc2626);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 40%,var(--dsw-alias-border-l2))}
.dsh-mcp-probe{margin-top:8px;padding:8px 10px;border-radius:8px;background:var(--dsw-alias-bg-layer-2);font-size:12px;line-height:18px}
.dsh-mcp-probe p{margin:0}
.dsh-mcp-probe-ok{color:var(--dsw-alias-label-secondary)}
.dsh-mcp-probe-error{color:var(--dsw-alias-state-error-primary,#dc2626)}
.dsh-mcp-editor{display:flex;flex-direction:column;gap:10px;padding:14px 16px;border:1px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-1)}
.dsh-mcp-editor-head h3{margin:0;font-size:14px;line-height:20px;font-weight:600}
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
.dsh-mcp-editor-actions{display:flex;align-items:center;justify-content:flex-end;gap:8px;padding-top:8px;border-top:.5px solid var(--dsw-alias-border-l2)}
.dsh-mcp-dialog-backdrop{position:fixed;inset:0;z-index:10001;display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box;background:color-mix(in srgb,var(--dsw-alias-label-primary,#000) 38%,transparent)}
.dsh-mcp-dialog-panel{position:relative;box-sizing:border-box;width:100%;max-width:640px;max-height:min(760px,calc(100vh - 48px));overflow-y:auto;overscroll-behavior:contain;border:1px solid var(--dsw-alias-border-l2);border-radius:14px;background:var(--dsw-alias-bg-layer-1);box-shadow:var(--dsw-elevation-strong,0 18px 48px color-mix(in srgb,var(--dsw-alias-label-primary) 20%,transparent))}
.dsh-mcp-dialog-close{position:absolute;top:10px;right:12px;z-index:1;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:0;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font-size:18px;line-height:1;cursor:pointer}
.dsh-mcp-dialog-close:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-2))}
.dsh-mcp-dialog-close:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:2px}
.dsh-mcp-dialog-close:disabled{opacity:.5;cursor:default}
.dsh-mcp-dialog-panel .dsh-mcp-editor{border:0;border-radius:0;background:transparent;padding-bottom:0}
.dsh-mcp-dialog-panel .dsh-mcp-editor-head{padding-right:32px}
.dsh-mcp-dialog-panel .dsh-mcp-editor-actions{position:sticky;bottom:0;background:var(--dsw-alias-bg-layer-1);padding:10px 0 2px;margin-top:2px}
@container (max-width:520px){
  .dsh-mcp-grid{grid-template-columns:1fr}
  .dsh-mcp-document{margin-left:0;width:100%}
}
@media(prefers-reduced-motion:reduce){
  .dsh-mcp-input,.dsh-mcp-textarea{transition:none}
}
`
