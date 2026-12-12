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
import { Details, Notice, Segmented, SETTINGS_STYLES, SettingsCard, SkeletonLines, Spinner, Switch } from '../client/settings-ui.js'
import { TOAST_STYLES, ToastViewport, useToasts } from '../client/toast.js'
import { remoteValueOf } from '../client/utils.js'
import {
  MAX_TIMER_MS,
  draftValueText,
  formatList,
  formatPairs,
  jsonEntryOfDraft,
  normalizeEntry,
  normalizeTransport,
  parseExpressionText,
  parseList,
  parsePairs,
  parseServerJson,
  serverJsonText,
  suggestServerName,
  validateDraft,
} from './draft.js'
import { CopyButton } from '../client/copy-button.js'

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

export const mcpSettingsZh = {
  mcpTitle: 'MCP 服务',
  mcpSubtitle: '管理 MCP 服务器的连接、启停与工具命名空间',
  mcpAbout: '功能说明',
  mcpDescription: '这里管理当前 profile 的 MCP 服务器：每个服务器的连接状态、启用与停用、连接测试与重启，以及它提供的工具命名空间（mcp__名称__工具）。写入会保存到 profile 的 cordis.patch.yml 的 mcp-manager 行；插件自己注册的服务器只读，继承来的服务器可以停用或恢复继承值，但不能删除。修改一个已连接的服务器会重建它，工具在重新连接完成前短暂不可用。',
  mcpAdd: '添加服务',
  mcpRefresh: '刷新',
  mcpRefreshing: '刷新中…',
  mcpSearch: '搜索名称、命令或地址',
  mcpNoMatch: '没有匹配的 MCP 服务。',
  mcpClearSearch: '清空',
  mcpExportJson: '复制 JSON',
  mcpCopied: '已复制',
  mcpCopyFailed: '复制失败，请手动选择文本后按 Ctrl+C。',
  mcpImported: '已从 JSON 添加 {count} 个服务。',
  mcpImportPartial: '已保存 {count} 个服务；其余没有保存。',
  mcpTabForm: '表单',
  mcpTabJson: 'JSON',
  mcpJsonHint: '粘贴常见的 mcpServers 配置，可以一次添加多个服务；保存前会逐项检查。',
  mcpJsonEditHint: '这个服务只接受一项配置。改完后切回「表单」检查，再保存。',
  mcpImportRun: '导入并添加',
  mcpImporting: '导入中…',
  mcpJsonApply: '应用到表单',
  mcpImportReady: '配置有效，可以添加 {count} 个服务。',
  mcpImportJsonSyntax: 'JSON 格式有误：{detail}',
  mcpImportShape: '没有找到服务列表。请粘贴包含 mcpServers 的 JSON，或单个「名称: 配置」对象。',
  mcpImportNoEntries: '服务列表是空的；请先添加至少一项。',
  mcpImportEntryShape: '这一项不是有效的服务配置对象。',
  mcpImportUnsupportedTransport: '不支持的传输方式「{transport}」；目前只支持 stdio 和 HTTP（streamable-http）。',
  mcpImportArgsShape: 'args 必须是由字符串、数字或布尔值组成的数组，例如 ["-y", "包名"]。',
  mcpImportPairsShape: '{field} 必须是“名称: 值”的 JSON 对象。',
  mcpImportPairValue: '{field} 的值只能是字符串、数字或布尔值。',
  mcpImportSingleOnly: '编辑时只能放一个服务；添加多个服务请用「添加服务」的 JSON 标签页。',
  mcpImportEmpty: '先粘贴要导入的 JSON。',
  mcpLoading: '正在读取 MCP 服务…',
  mcpEmpty: '还没有 MCP 服务。添加一个 stdio 或 HTTP 服务器后，它的工具会以 mcp__名称__工具 的形式出现。',
  mcpUnavailableManager: '当前 DSH 没有可用的 MCP 管理器（@deepseek-ai/dsh-mcp-manager），服务状态与测试/重启不可用。',
  mcpUnavailableEditor: '当前 DSH 不提供配置编辑器，MCP 设置只读。',
  mcpUnavailableEntry: '没有找到 MCP 管理器的配置行（mcp-manager）。',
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
  mcpFieldNameAuto: '留空时自动使用「{name}」。',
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
  mcpErrorNameRequired: '请输入名称',
  mcpErrorNamePattern: '名称只能包含字母、数字、下划线和连字符（1–32 个字符）',
  mcpErrorNameTaken: '已有同名服务',
  mcpErrorCommandRequired: 'stdio 服务需要命令',
  mcpErrorCommandLooksLikeUrl: '这里要填本地启动命令，不是网址。请切换到 HTTP，并把网址填到「服务地址」。',
  mcpUseHttp: '改用 HTTP',
  mcpErrorUrlRequired: 'HTTP 服务需要地址',
  mcpErrorUrlScheme: '地址必须以 http:// 或 https:// 开头',
  mcpErrorTimer: '请输入 1–2147483647 之间的整数',
  mcpErrorArgsInvalid: '参数必须是文本行',
  mcpErrorPairs: '有格式不正确的行，请按“每行一个”填写',
  mcpErrorFieldInvalid: '请检查标红的字段',
  mcpDeleteTitle: '删除服务「{name}」？',
  mcpDeleteMessage: '删除后它会断开连接，工具不再可用。此操作无法撤销。',
  mcpRestoreTitle: '恢复「{name}」的继承配置？',
  mcpRestoreMessage: '你在本机对它的修改会被丢弃，恢复为继承来的配置。',
  mcpCloseDialog: '关闭弹窗',
  mcpCloseToast: '关闭提示',
}

export const mcpSettingsEn = {
  mcpTitle: 'MCP servers',
  mcpSubtitle: 'Manage MCP servers, their connections, and tool namespaces',
  mcpAbout: 'About these settings',
  mcpDescription: 'This page manages the MCP servers of the current profile: connection state, enable/disable, connection test and restart, and the tool namespace each server provides (mcp__name__tool). Writes are saved to the mcp-manager row of the profile cordis.patch.yml. Servers registered by a plugin are read-only; inherited servers can be disabled or restored to their inherited entry but not deleted. Changing a connected server rebuilds it, so its tools are briefly unavailable until it reconnects.',
  mcpAdd: 'Add server',
  mcpRefresh: 'Refresh',
  mcpRefreshing: 'Refreshing…',
  mcpSearch: 'Search by name, command, or URL',
  mcpNoMatch: 'No matching MCP servers.',
  mcpClearSearch: 'Clear',
  mcpExportJson: 'Copy JSON',
  mcpCopied: 'Copied',
  mcpCopyFailed: 'Copy failed; select the text and press Ctrl+C.',
  mcpImported: 'Added {count} server(s) from JSON.',
  mcpImportPartial: 'Saved {count} server(s); the rest were not saved.',
  mcpTabForm: 'Form',
  mcpTabJson: 'JSON',
  mcpJsonHint: 'Paste a common mcpServers document to add several servers at once; every entry is checked before saving.',
  mcpJsonEditHint: 'Exactly one server entry is accepted here. Apply it to the form to review, then save.',
  mcpImportRun: 'Import and add',
  mcpImporting: 'Importing…',
  mcpJsonApply: 'Apply to form',
  mcpImportReady: 'Valid configuration: {count} server(s) can be added.',
  mcpImportJsonSyntax: 'Invalid JSON: {detail}',
  mcpImportShape: 'No server map found. Paste a document containing mcpServers, or a single name → entry object.',
  mcpImportNoEntries: 'The server map is empty; add at least one entry.',
  mcpImportEntryShape: 'This entry is not a server configuration object.',
  mcpImportUnsupportedTransport: 'Unsupported transport “{transport}”; only stdio and HTTP (streamable-http) are supported.',
  mcpImportArgsShape: 'args must be an array of strings, numbers, or booleans, for example ["-y", "package"].',
  mcpImportPairsShape: '{field} must be a JSON object of name: value pairs.',
  mcpImportPairValue: '{field} values may only be strings, numbers, or booleans.',
  mcpImportSingleOnly: 'Editing accepts one server only; use Add server → JSON to import several.',
  mcpImportEmpty: 'Paste the JSON to import first.',
  mcpLoading: 'Loading MCP servers…',
  mcpEmpty: 'No MCP servers yet. Add a stdio or HTTP server and its tools appear as mcp__name__tool.',
  mcpUnavailableManager: 'This DSH build has no MCP manager (@deepseek-ai/dsh-mcp-manager); status, test, and restart are unavailable.',
  mcpUnavailableEditor: 'This DSH build provides no configuration editor, so MCP settings are read-only.',
  mcpUnavailableEntry: 'No mcp-manager configuration row was found.',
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
  mcpFieldNameAuto: 'Leave blank to use “{name}”.',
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
  mcpErrorNameRequired: 'Enter a name',
  mcpErrorNamePattern: 'Use letters, digits, underscores, and hyphens only (1–32 characters)',
  mcpErrorNameTaken: 'A server with this name already exists',
  mcpErrorCommandRequired: 'A stdio server needs a command',
  mcpErrorCommandLooksLikeUrl: 'This field starts a local process, not a URL. Switch to HTTP and paste the URL into Endpoint URL.',
  mcpUseHttp: 'Use HTTP instead',
  mcpErrorUrlRequired: 'An HTTP server needs a URL',
  mcpErrorUrlScheme: 'The URL must start with http:// or https://',
  mcpErrorTimer: 'Enter an integer from 1 to 2147483647',
  mcpErrorArgsInvalid: 'Arguments must be text lines',
  mcpErrorPairs: 'Some lines are malformed; use one entry per line',
  mcpErrorFieldInvalid: 'Check the highlighted fields',
  mcpDeleteTitle: 'Delete the server “{name}”?',
  mcpDeleteMessage: 'It disconnects and its tools stop being available. This cannot be undone.',
  mcpRestoreTitle: 'Restore the inherited entry for “{name}”?',
  mcpRestoreMessage: 'Your local changes to it are discarded and the inherited entry comes back.',
  mcpCloseDialog: 'Close dialog',
  mcpCloseToast: 'Dismiss notification',
}

// ---------------------------------------------------------------------------
// Draft <-> editor text
// ---------------------------------------------------------------------------

/** Render one draft string (literal or `{ js }` expression) as editor text. */
const textOf = draftValueText

/** Parse one editor field: a leading `!!js ` makes it an expression, else a literal. */
const valueOfText = parseExpressionText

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
    hostError: undefined,
    saving: false,
  }
}

/** Build the editor form for one draft; `base` carries add/edit identity. */
function formOfDraft(draft, base = {}) {
  return {
    ...emptyEditor(),
    ...base,
    name: base.name ?? '',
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
  return formOfDraft(view.draft ?? normalizeEntry(undefined), {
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
function draftOfEditor(form) {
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

export function McpSettingsPage({ remote, t, embedded = false, active = true, toasts: shared }) {
  const [overview, setOverview] = useState(undefined)
  const [statuses, setStatuses] = useState({})
  const [loadError, setLoadError] = useState(undefined)
  const [editor, setEditor] = useState(null)
  const [busy, setBusy] = useState({})
  const [probes, setProbes] = useState({})
  const [confirm, setConfirm] = useState(null)
  const [refreshing, setRefreshing] = useState(false)
  const [query, setQuery] = useState('')
  const [importing, setImporting] = useState(false)
  // The hub owns one toast list for all tabs; a page mounted on its own keeps its own.
  const own = useToasts()
  const { toasts, push, dismiss } = shared ?? own
  const disposed = useRef(false)
  const tRef = useRef(t)
  tRef.current = t

  const loadStatuses = useCallback(async () => {
    if (active === false) return
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
    try {
      const value = await callRemote(remote.mcpStatuses, NO_REQUEST)
      if (disposed.current || !Array.isArray(value?.servers)) return
      const next = {}
      for (const entry of value.servers) next[entry.name] = entry.status
      setStatuses(next)
    } catch { /* keep the last statuses; the overview still explains an unavailable manager */ }
  }, [remote, active])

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
    setRefreshing(true)
    try {
      await Promise.all([loadOverview(), loadStatuses()])
    } finally {
      setRefreshing(false)
    }
  }, [loadOverview, loadStatuses])

  useEffect(() => {
    disposed.current = false
    // In the hub every tab stays mounted to preserve form state. An inactive
    // connector tab neither reads nor polls; returning to it refreshes once.
    if (active !== false) void refreshAll()
    const timer = active === false ? undefined : setInterval(() => { void loadStatuses() }, POLL_MS)
    return () => {
      disposed.current = true
      if (timer !== undefined) clearInterval(timer)
    }
  }, [refreshAll, loadStatuses, active])

  const setBusyFor = (name, action) => setBusy(current => ({ ...current, [name]: action }))
  const clearBusyFor = name => setBusy(current => {
    const next = { ...current }
    delete next[name]
    return next
  })

  const handleError = (error, fallbackKey) => {
    const message = error instanceof Error && error.message !== '' ? error.message : tRef.current(fallbackKey)
    push('error', message)
  }

  const save = async payload => {
    await callRemote(remote.mcpSaveServer, payload)
    setEditor(null)
    push('ok', tRef.current('mcpSaved'))
    await refreshAll()
  }

  const toggle = async (view, next) => {
    if (busy[view.name] !== undefined) return
    setBusyFor(view.name, 'toggle')
    try {
      await callRemote(remote.mcpSaveServer, {
        name: view.name,
        originalName: view.name,
        draft: { ...view.draft, enabled: next },
      })
      push('ok', tRef.current('mcpSaved'))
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
    try {
      await callRemote(remote.mcpRemoveServer, restore === true ? { name: view.name, restore: true } : { name: view.name })
      setConfirm(null)
      push('ok', tRef.current(restore === true ? 'mcpRestored' : 'mcpRemoved'))
      await refreshAll()
    } catch (error) {
      handleError(error, 'mcpDeleteFailed')
    } finally {
      clearBusyFor(view.name)
    }
  }

  // A successful test is one line of news, so it becomes a toast; a failure has
  // to be read next to the server it belongs to and stays on the card.
  const probe = async view => {
    if (probes[view.name]?.pending === true) return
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
    }
  }

  const restart = async view => {
    if (busy[view.name] !== undefined) return
    setBusyFor(view.name, 'restart')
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

  const confirmView = confirm === null ? undefined : servers.find(server => server.name === confirm)
  const confirmRestore = confirmView?.source === 'configured' && confirmView.origin === 'inherited'
  const editorSaving = editor?.saving === true

  /** Add every clean entry from the JSON tab, then re-read the overview once. */
  const importJson = async text => {
    const parsed = parseServerJson(text, { existingNames })
    if (parsed.error !== undefined || parsed.servers.length === 0
      || parsed.servers.some(entry => entry.errors.length > 0)) {
      return { ok: false, parsed }
    }
    setImporting(true)
    let saved = 0
    try {
      for (const entry of parsed.servers) {
        await callRemote(remote.mcpSaveServer, { name: entry.name, draft: entry.draft })
        saved += 1
      }
      setEditor(null)
      push('ok', tRef.current('mcpImported', { count: parsed.servers.length }))
      await refreshAll()
      return { ok: true }
    } catch (error) {
      const detail = error instanceof Error && error.message !== '' ? error.message : tRef.current('mcpSaveFailed')
      if (saved > 0) {
        // Earlier entries are already durable; keeping the dialog open would
        // retry them and report false name conflicts.
        setEditor(null)
        push('error', `${tRef.current('mcpImportPartial', { count: saved })} ${detail}`)
        await refreshAll()
        return { ok: true, partial: true }
      }
      return { ok: false, parsed, hostError: detail }
    } finally {
      setImporting(false)
    }
  }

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
        className: 'dsh-ct-hub-search dsh-mcp-search',
        type: 'search',
        value: query,
        placeholder: t('mcpSearch'),
        'aria-label': t('mcpSearch'),
        onChange: event => setQuery(event.target.value),
      }),
      h('button', {
        type: 'button',
        className: 'dsh-mr-btn dsh-mr-btn-primary',
        disabled: !writable,
        onClick: () => { setEditor(emptyEditor()) },
      }, t('mcpAdd')),
      h('button', {
        type: 'button', className: 'dsh-mr-btn', disabled: refreshing,
        onClick: () => { void refreshAll() },
      }, refreshing ? h(React.Fragment, null, h(Spinner), t('mcpRefreshing')) : t('mcpRefresh')),
      servers.some(server => server.draft !== undefined)
        ? h(CopyButton, {
          text: serverJsonText(servers),
          label: t('mcpExportJson'),
          copiedLabel: t('mcpCopied'),
          className: 'dsh-mr-btn',
          onError: () => { push('error', t('mcpCopyFailed')) },
        })
        : null,
      overview?.documentPath === undefined ? null : h('span', { className: 'dsh-mcp-document' }, t('mcpDocument', { path: overview.documentPath }))),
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
          writable
            ? h('button', {
              type: 'button', className: 'dsh-mr-btn',
              onClick: () => { setEditor(emptyEditor()) },
            }, t('mcpAdd'))
            : null)
        : visibleServers.length === 0
          ? h('div', { className: 'dsh-mcp-empty' },
            h('p', null, t('mcpNoMatch')),
            h('button', {
              type: 'button', className: 'dsh-mr-btn',
              onClick: () => { setQuery('') },
            }, t('mcpClearSearch')))
          : h('ul', { className: 'dsh-mcp-list' }, visibleServers.map(server => h(ServerCard, {
            key: server.name,
            t,
            view: server,
            status: statuses[server.name] ?? server.status,
            busy: busy[server.name],
            probe: probes[server.name],
            writable,
            onToggle: next => { void toggle(server, next) },
            onProbe: () => { void probe(server) },
            onRestart: () => { void restart(server) },
            onEdit: () => { setEditor(editorOf(server)) },
            onRemove: () => { setConfirm(server.name) },
          }))),
    editor === null ? null : h(ServerDialog, {
      key: `${editor.mode}:${editor.originalName ?? 'new'}`,
      t,
      editor,
      existingNames,
      saving: editorSaving || importing,
      onClose: () => { setEditor(null) },
      onFormChange: next => setEditor(next),
      onSave: save,
      onImport: importJson,
    }),
    confirmView === undefined ? null : h(ConfirmDialog, {
      title: t(confirmRestore ? 'mcpRestoreTitle' : 'mcpDeleteTitle', { name: confirmView.name }),
      titleId: 'dsh-mcp-confirm-title',
      message: t(confirmRestore ? 'mcpRestoreMessage' : 'mcpDeleteMessage'),
      confirmLabel: t(confirmRestore ? 'mcpRestoreConfirm' : 'mcpDeleteConfirm'),
      cancelLabel: t('mcpCancel'),
      closeLabel: t('mcpCloseDialog'),
      busy: busy[confirmView.name] === 'remove',
      onCancel: () => { setConfirm(null) },
      onConfirm: () => { void remove(confirmView, confirmRestore) },
    }),
    shared === undefined ? h(ToastViewport, { toasts, onDismiss: dismiss, closeLabel: t('mcpCloseToast') }) : null)
}

function ServerCard({
  t, view, status, busy, probe, writable,
  onToggle, onProbe, onRestart, onEdit, onRemove,
}) {
  const working = busy !== undefined
  const canEdit = writable && view.source === 'configured'
  const canToggle = canEdit && working === false
  const meta = serverMeta(view)
  const isInherited = view.source === 'configured' && view.origin === 'inherited'
  const removeKey = isInherited ? 'mcpRestore' : 'mcpDelete'
  const detail = status?.lastError
  return h('li', { className: `dsh-mcp-card dsh-ct-card dsh-mcp-card-${status?.state ?? 'unknown'}` },
    h('div', { className: 'dsh-mcp-card-head' },
      h('div', { className: 'dsh-mcp-card-title' },
        h('code', { className: 'dsh-mcp-name' }, view.name),
        badgeKeys(view).map(key => h('span', { key, className: 'dsh-mcp-badge' }, t(key))),
        h('span', { className: 'dsh-mcp-transport' },
          typeof view.draft?.transport === 'string' && view.draft.transport !== ''
            ? (view.draft.transport === 'stdio' ? 'stdio' : view.draft.transport === 'streamable-http' ? 'HTTP' : view.draft.transport)
            : 'stdio')),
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
          className: 'dsh-mr-btn',
          disabled: working,
          onClick: onRemove,
        }, t(removeKey))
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
  const [jsonText, setJsonText] = useState(() => (editor.mode === 'add' && isBlankEditor(editor)
    ? ''
    : jsonTextOfForm(editor)))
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
    const parsed = parseServerJson(jsonText, { existingNames, originalName: editor.originalName })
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
    const result = await onImport(jsonText)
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
  const update = (key, value) => onChange({ ...form, [key]: value, hostError: undefined })
  const draft = draftOfEditor(form)
  const envParsed = parsePairs(form.envText, '=')
  const headersParsed = parsePairs(form.headersText, ':')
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
  const autoName = () => {
    if (form.mode !== 'add' || form.name.trim() !== '') return
    const candidate = suggestServerName(draft, { existingNames, originalName: form.originalName })
    if (candidate !== undefined) onChange({ ...form, name: candidate, hostError: undefined })
  }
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
      // Keep a suggested name visible even when another field still needs work.
      onChange({ ...form, name, hostError: t('mcpErrorFieldInvalid') })
      return
    }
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
    }
  }
  const textInput = (key, labelKey, hintKey, options = {}) => {
    const { hintText, ...inputOptions } = options
    const hint = hintText ?? (hintKey === undefined ? undefined : t(hintKey))
    return h(Field, {
      key,
      id: id(key),
      label: t(labelKey),
      hint,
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
      'aria-describedby': describedBy(key, hint !== undefined),
      onChange: event => update(key, event.target.value),
      ...inputOptions,
    }))
  }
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
  return h('form', {
    id: 'dsh-mcp-editor-form',
    className: 'dsh-mcp-editor',
    onSubmit: event => { void submit(event) },
  },
  form.hostError === undefined ? null : h(Notice, { kind: 'error' }, form.hostError),
    h('div', { className: 'dsh-mcp-grid' },
      textInput('name', 'mcpFieldName', 'mcpFieldNameHint', {
        maxLength: 32,
        autoFocus: true,
        onBlur: autoName,
        hintText: suggestion === undefined
          ? t('mcpFieldNameHint')
          : `${t('mcpFieldNameHint')} ${t('mcpFieldNameAuto', { name: suggestion })}`,
      }),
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
        textInput('command', 'mcpFieldCommand', undefined, { placeholder: 'npx', onBlur: autoName }),
        textInput('cwd', 'mcpFieldCwd', undefined, { placeholder: '/path/to/workdir' }),
        h(Field, { id: id('args'), label: t('mcpFieldArgs'), hint: t('mcpFieldArgsHint'), error: errorText('args') },
          h('textarea', {
            id: id('args'), className: 'dsh-mcp-textarea', rows: 3, value: form.argsText, disabled, spellCheck: false,
            'aria-describedby': describedBy('args'),
            onChange: event => update('argsText', event.target.value),
            onBlur: autoName,
          })),
        h(Field, { id: id('env'), label: t('mcpFieldEnv'), hint: t('mcpFieldEnvHint'), error: errorText('env') },
          h('textarea', {
            id: id('env'), className: 'dsh-mcp-textarea', rows: 3, value: form.envText, disabled, spellCheck: false,
            'aria-describedby': describedBy('env'),
            onChange: event => update('envText', event.target.value),
          })))
      : h('div', { className: 'dsh-mcp-grid' },
        textInput('url', 'mcpFieldUrl', undefined, { placeholder: 'https://mcp.example.com/mcp', onBlur: autoName }),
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
      h('p', { className: 'dsh-mcp-hint' }, t('mcpSecretsHint'))))
}

export const MCP_STYLES = `
.dsh-mcp-page{display:flex;flex-direction:column;gap:12px;width:100%;max-width:760px;height:100%;min-height:0;box-sizing:border-box;color:var(--dsw-alias-label-primary);container-type:inline-size}
.dsh-mcp-page-embedded{max-width:none;height:auto;min-height:unset;container-type:normal}
.dsh-mcp-page-embedded .dsh-mcp-list{flex:none;overflow:visible}
.dsh-mcp-embedded-summary{margin:0;flex:none}
.dsh-mcp-toolbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;flex:none}
.dsh-mcp-search{flex:1 1 220px;max-width:340px}
.dsh-mcp-view-switch{flex:none}
.dsh-mcp-url-hint{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:8px 10px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 35%,var(--dsw-alias-border-l2));border-radius:8px;background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 8%,transparent);color:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 78%,var(--dsw-alias-label-primary,#111827));font-size:12px;line-height:18px}
.dsh-mcp-url-hint p{margin:0}
.dsh-mcp-json{display:flex;flex-direction:column;gap:4px}
.dsh-mcp-textarea.dsh-mcp-json-text{min-height:320px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;line-height:18px}
.dsh-mcp-import-issues{display:flex;flex-direction:column;gap:2px}
.dsh-mcp-import-issues p{margin:0;overflow-wrap:anywhere}
/* Inside the hub the whole tab scrolls, so the toolbar stays in reach. */
.dsh-mcp-page-embedded .dsh-mcp-toolbar{position:sticky;top:0;z-index:2;margin:-8px 0;padding:8px 0;background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 88%,transparent);backdrop-filter:blur(10px)}
.dsh-mcp-document{margin-left:auto;color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:18px;overflow-wrap:anywhere}
.dsh-mcp-list{display:flex;flex-direction:column;gap:10px;margin:0;padding:0;list-style:none;flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain}
.dsh-mcp-empty{display:flex;flex-direction:column;align-items:flex-start;gap:10px;margin:0;padding:18px 16px;border:1px dashed var(--dsw-alias-border-l2);border-radius:12px;color:var(--dsw-alias-label-tertiary);font-size:13px;line-height:20px;flex:none}
.dsh-mcp-empty p{margin:0}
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
.dsh-mcp-card-connecting .dsh-mcp-dot,.dsh-mcp-card-reconnecting .dsh-mcp-dot,.dsh-mcp-card-waiting-credentials .dsh-mcp-dot{animation:dsh-ct-pulse 1.4s ease-in-out infinite}
@keyframes dsh-ct-pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.45;transform:scale(.8)}}
.dsh-mcp-meta{margin:4px 0 0;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px;overflow-wrap:anywhere}
.dsh-mcp-hint{margin:6px 0 0;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px}
.dsh-mcp-error-detail{margin:4px 0 0;color:var(--dsw-alias-state-error-primary,#dc2626);font-size:12px;line-height:18px;overflow-wrap:anywhere}
.dsh-mcp-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px;padding-top:10px;border-top:.5px solid var(--dsw-alias-border-l2)}
.dsh-mcp-actions .dsh-mr-btn{height:28px;padding:0 10px;font-size:12px}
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
@container (max-width:520px){
  .dsh-mcp-grid{grid-template-columns:1fr}
  .dsh-mcp-document{margin-left:0;width:100%}
}
@media(prefers-reduced-motion:reduce){
  .dsh-mcp-input,.dsh-mcp-textarea{transition:none}
  .dsh-mcp-card-connecting .dsh-mcp-dot,.dsh-mcp-card-reconnecting .dsh-mcp-dot,.dsh-mcp-card-waiting-credentials .dsh-mcp-dot{animation:none}
}
`
