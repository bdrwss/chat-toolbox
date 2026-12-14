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
import { ConfirmDialog, DIALOG_STYLES, Modal } from '../shared/dialog.js'
import { Details, Notice, Segmented, SETTINGS_STYLES, SettingsCard, SkeletonLines, Switch } from '../shared/settings-ui.js'
import { TOAST_STYLES, ToastViewport, useToasts } from '../shared/toast.js'
import { hasNamedRows, remoteValueOf, useRemoteKey } from '../shared/utils.js'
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
} from '../shared/mcp-draft.js'
import { action, ProfileActions, SecretField } from './controls.js'
import { safeDiagnostic, toolCallCount } from './health.js'

const POLL_MS = 3000
const EMPTY_SERVERS = []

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

export { mcpSettingsZh, mcpSettingsEn } from '../locale/toolbox.js'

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
  // Arguments, URL paths, queries and userinfo can all contain credentials.
  if (normalizeTransport(draft.transport) === 'stdio') {
    if (typeof draft.command !== 'string' || /\s|[:=]\/\//.test(draft.command)) return ''
    return draft.command.split(/[\\/]/).pop()
  }
  try {
    const url = new URL(draft.url)
    return /^https?:$/.test(url.protocol) ? url.origin : ''
  } catch { return '' }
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
async function callRemote(method, request, signal) {
  try {
    const response = await (request === undefined ? method(signal) : method(request, signal))
    const value = remoteValueOf(response)
    if (value === undefined) throw new Error(failureMessage(response) ?? 'remote call failed')
    return value
  } catch (error) {
    signal?.throwIfAborted()
    throw new Error(safeDiagnostic(error?.message, request?.draft) ?? 'MCP operation failed')
  }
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
  const [history, setHistory] = useState(() => new Map())
  const [stale, setStale] = useState(false)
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
  const reads = useMemo(() => ({ received: 0, probes: new Map() }), [active, remote])
  const loadStatuses = useCallback(async (poll = false) => {
    if (!reads.active || (poll && reads.status) || globalThis.document?.visibilityState === 'hidden') return
    reads.status?.abort()
    const request = new AbortController()
    reads.status = request
    try {
      const value = await callRemote(remote.mcpStatuses, undefined, request.signal)
      if (request.signal.aborted) return
      if (!hasNamedRows(value?.servers) || value.servers.some(row => !row.status?.state)) {
        setStale(true)
        return
      }
      const next = Object.create(null)
      for (const entry of value.servers) next[entry.name] = entry.status
      reads.received++
      setStale(false)
      setStatuses(current => {
        // A server disappearing from a later poll must not revive an old
        // connected snapshot. A fresh overview can account for it again.
        if (poll) {
          for (const name of Object.keys(current)) next[name] ??= { state: 'unknown' }
        }
        return configEqual(current, next) ? current : next
      })
    } catch {
      if (!request.signal.aborted) setStale(true)
    } finally { if (request === reads.status) reads.status = undefined }
  }, [remote, reads])

  const refreshAll = useCallback(async () => {
    if (!reads.active) return
    reads.overview?.abort()
    const request = new AbortController()
    reads.overview = request
    const previous = reads.received
    setRefreshing(true)
    const overview = callRemote(remote.mcpOverview, undefined, request.signal)
    void loadStatuses()
    try {
      const value = await overview
      if (request.signal.aborted) return
      if (!hasNamedRows(value?.servers)) throw new Error(tRef.current('mcpLoadFailed'))
      if (reads.received === previous) setStatuses(Object.create(null))
      setOverview(value)
      setLoadError(undefined)
      onOverview?.(value)
    } catch (error) {
      if (!request.signal.aborted) setLoadError(error?.message || tRef.current('mcpLoadFailed'))
    } finally {
      if (!request.signal.aborted) setRefreshing(false)
    }
  }, [remote, reads, loadStatuses, onOverview])

  useEffect(() => {
    if (active === false) return
    reads.active = true
    void refreshAll()
    const timer = setInterval(() => { void loadStatuses(true) }, POLL_MS)
    return () => {
      reads.active = false
      clearInterval(timer)
      reads.overview?.abort()
      reads.status?.abort()
      for (const controller of reads.probes.values()) controller.abort()
      reads.probes.clear()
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
      if (reads.active) push('error', error?.message || tRef.current(errorKey))
    } finally {
      markBusy(name)
    }
  }

  const servers = overview?.servers ?? EMPTY_SERVERS
  // When older Hosts cannot distinguish the first write, ask conservatively
  // but do not send unknown keys to their strict Gateway.
  const needsConfirmation = overview?.requiresInheritanceConfirmation
    ?? servers.some(server => server.origin === 'inherited')
  const confirmation = overview?.requiresInheritanceConfirmation === true ? { confirmInheritance: true } : {}
  const toggle = ({ name, draft }, enabled) => runAction(name, 'toggle', 'mcpSaveFailed', async () => {
    await callRemote(remote.mcpSaveServer, { name, originalName: name, draft: { ...draft, enabled }, ...confirmation })
    setConfirm(null)
    if (reads.active) push('ok', tRef.current('mcpSaved'))
  })

  const remove = ({ name }, restore) => runAction(name, 'remove', 'mcpDeleteFailed', async () => {
    await callRemote(remote.mcpRemoveServer, { name, ...(restore ? { restore: true } : {}), ...confirmation })
    setConfirm(null)
    if (reads.active) push('ok', tRef.current(restore ? 'mcpRestored' : 'mcpRemoved'))
  })

  const restart = ({ name }) => runAction(name, 'restart', 'mcpRestartFailed',
    () => callRemote(remote.mcpRestartServer, { name }))

  // Preserve the last observed error across recovery. Repeated copies of an old
  // runtime error must not replace a newer manual test failure.
  useEffect(() => {
    const names = new Set(servers.map(server => server.name))
    for (const [name, controller] of reads.probes) {
      if (names.has(name)) continue
      controller.abort()
      reads.probes.delete(name)
    }
    setHistory(current => {
      const next = new Map(current)
      let changed = false
      for (const name of current.keys()) {
        if (!names.has(name)) { next.delete(name); changed = true }
      }
      for (const { name, draft, status } of servers) {
        const runtime = statuses[name] ?? status
        const error = safeDiagnostic(runtime?.lastError, draft)
          ?? (runtime?.state === 'failed' ? tRef.current(reasonKey(runtime.reason)) : undefined)
        const record = current.get(name)
        if (error !== record?.runtimeError) {
          next.set(name, { ...record, runtimeError: error, lastError: error || record?.lastError })
          changed = true
        }
      }
      return changed ? next : current
    })
  }, [servers, statuses, reads])

  function updateTest(name, patch) {
    setHistory(current => new Map(current).set(name, { ...current.get(name), ...patch }))
  }
  const cancelProbe = name => {
    reads.probes.get(name)?.abort()
    reads.probes.delete(name)
    updateTest(name, { pending: false })
  }
  const probe = async ({ name, draft }) => {
    if (!reads.active || reads.probes.has(name) || actions.current.has(name)) return
    const controller = new AbortController()
    reads.probes.set(name, controller)
    updateTest(name, { pending: true })
    try {
      const result = await callRemote(remote.mcpProbeServer, { name }, controller.signal)
      if (controller.signal.aborted) return
      const durationMs = Number.isFinite(result?.durationMs) && result.durationMs >= 0 ? result.durationMs : undefined
      const cleanupError = safeDiagnostic(result?.cleanupError, draft)
      const sample = { tested: true, durationMs, pending: false }
      if (result?.ok === true) {
        if (cleanupError || result.closeConfirmed === false) sample.lastError = cleanupError ?? tRef.current('mcpProbeUnconfirmed')
        push('ok', probeSuccessText(tRef.current, { ...result, durationMs, cleanupError }))
      } else {
        const message = safeDiagnostic(result?.message, draft) ?? tRef.current('mcpProbeFailed')
        sample.lastError = { stage: result?.stage, message, durationMs }
      }
      updateTest(name, sample)
    } catch (error) {
      if (!controller.signal.aborted) updateTest(name, {
        tested: true, pending: false, durationMs: undefined,
        lastError: safeDiagnostic(error?.message, draft) ?? tRef.current('mcpProbeFailed'),
      })
    } finally {
      if (reads.probes.get(name) === controller) reads.probes.delete(name)
    }
  }

  const existingNames = useMemo(() => servers.map(server => server.name), [servers])
  const exported = useMemo(() => servers.some(server => server.draft !== undefined)
    ? serverJsonText(servers) : undefined, [servers])
  const visibleServers = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (needle === '') return servers
    return servers.filter(server => [
      server.name,
      serverMeta(server),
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
      : overview?.unavailableReason === 'manager-missing' || overview?.available === false
        ? 'mcpUnavailableManager'
        : undefined

  const summary = servers.length === 0 ? undefined : t('mcpSummary', counts)
  const confirmView = confirm === null ? undefined : servers.find(server => server.name === confirm.name)
  const confirmToggle = confirm?.enabled !== undefined
  const confirmRestore = confirmView?.origin === 'inherited'
  const confirmMessage = confirmToggle ? '' : t(confirmRestore ? 'mcpRestoreMessage' : 'mcpDeleteMessage')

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
    stale ? h(Notice, { kind: 'warn' }, t('mcpPollFailed')) : null,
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
      action('add', t('mcpAdd'), {
        onClick: () => { setEditorRequest({ mode: 'add' }) },
        disabled: !writable, primary: true,
      }),
      action('refresh', refreshing ? t('mcpRefreshing') : t('mcpRefresh'), {
        busy: refreshing, onClick: () => { void refreshAll() },
      }),
      h(ProfileActions, {
        t, writable, servers, busy, exported,
        onError: () => { push('error', t('mcpCopyFailed')) },
        onImport: () => setEditorRequest({ mode: 'add', json: true }),
        onRestore: name => setConfirm({ name }),
      }),
      overview?.documentPath === undefined ? null : h('span', { className: 'dsh-mcp-document', title: overview.documentPath }, t('mcpDocument', { path: overview.documentPath }))),
    servers.length === 0 ? null : h('div', { className: 'dsh-mcp-health-head' },
      h('h3', null, t('mcpHealth')),
      overview.available && !stale ? h('span', null, t('mcpLive')) : null),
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
          writable ? action('add', t('mcpAdd'), { onClick: () => setEditorRequest({ mode: 'add' }) }) : null)
        : visibleServers.length === 0
          ? h('div', { className: 'dsh-mcp-empty' },
            h('p', null, t('mcpNoMatch')),
            action('clear', t('mcpClearSearch'), { onClick: () => { setQuery(''); searchRef.current?.focus() } }))
          : h('ul', { className: 'dsh-mcp-list', 'aria-label': t('mcpHealth') }, visibleServers.map(server => h(ServerCard, {
            key: server.name,
            t,
            view: server,
            status: statuses[server.name] ?? server.status,
            busy: busy.get(server.name),
            history: history.get(server.name),
            testing: history.get(server.name)?.pending === true && reads.probes.has(server.name),
            available: overview.available === true,
            writable,
            onToggle: enabled => {
              if (needsConfirmation) setConfirm({ name: server.name, enabled })
              else void toggle(server, enabled)
            },
            onCancelProbe: () => cancelProbe(server.name),
            onProbe: () => { void probe(server) },
            onRestart: () => { void restart(server) },
            onEdit: () => { setEditorRequest({ mode: 'edit', view: server }) },
            onRemove: () => { setConfirm({ name: server.name }) },
          }))),
    editorRequest === null ? null : h(ConnectorEditor, {
      key: `${editorRequest.mode}:${editorRequest.view?.name ?? 'new'}`,
      t,
      request: editorRequest,
      needsConfirmation, confirmation,
      remote,
      existingNames,
      refreshAll,
      push,
      onClose: () => { setEditorRequest(null) },
    }),
    confirmView === undefined ? null : h(ConfirmDialog, {
      title: t(confirmToggle ? 'mcpToggleTitle' : confirmRestore ? 'mcpRestoreTitle' : 'mcpDeleteTitle', { name: confirmView.name }),
      titleId: 'dsh-mcp-confirm-title',
      message: [confirmMessage, needsConfirmation ? t('mcpInheritanceWarning') : ''].filter(Boolean).join(' '),
      confirmLabel: t(confirmToggle ? 'mcpConfirmToggle' : confirmRestore ? 'mcpRestoreConfirm' : 'mcpDeleteConfirm'),
      cancelLabel: t('mcpCancel'),
      closeLabel: t('mcpCloseDialog'),
      busy: busy.has(confirmView.name),
      onCancel: () => { setConfirm(null) },
      onConfirm: () => {
        if (confirmToggle) void toggle(confirmView, confirm.enabled)
        else void remove(confirmView, confirmRestore)
      },
    }),
    shared === undefined ? h(ToastViewport, { toasts, onDismiss: dismiss, closeLabel: t('mcpCloseToast') }) : null)
}

/**
 * The dialog owns its own form state so typing cannot re-render the server
 * list. Its request is replaced only when the user opens a different editor,
 * and a Host swap remounts the whole page above it.
 */
function ConnectorEditor({ t, request, remote, existingNames, refreshAll, push, onClose, needsConfirmation, confirmation }) {
  const [editor, setEditor] = useState(() => request.mode === 'add'
    ? formOfDraft() : editorOf(request.view))
  const [importing, setImporting] = useState(false)
  const active = useRef(true)
  const importLock = useRef(false)
  const tRef = useRef(t)
  const closeRef = useRef(onClose)
  const refreshRef = useRef(refreshAll)
  useEffect(() => {
    active.current = true
    return () => { active.current = false }
  }, [])
  tRef.current = t
  closeRef.current = onClose
  refreshRef.current = refreshAll

  const save = async payload => {
    await callRemote(remote.mcpSaveServer, { ...payload, ...confirmation })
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
        await callRemote(remote.mcpSaveServer, { name: entry.name, draft: entry.draft, ...confirmation })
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
    needsConfirmation,
    initialMode: request.json ? 'json' : 'form',
    onFormChange: setEditor,
    onSave: save,
    onImport: importJson,
  })
}

function ServerCard({
  t, view, status, busy, history, testing, writable, available,
  onToggle, onProbe, onCancelProbe, onRestart, onEdit, onRemove,
}) {
  const working = busy !== undefined
  const canEdit = writable && view.source === 'configured'
  const meta = serverMeta(view)
  const isInherited = view.source === 'configured' && view.origin === 'inherited'
  const count = toolCallCount(status?.toolCallCount)
  const detail = history?.lastError ?? safeDiagnostic(status?.lastError, view.draft)
  const latency = !history?.tested ? t('mcpNoTest')
    : history.durationMs === undefined ? t('mcpNotReported') : formatDuration(history.durationMs) + ' ms'
  const message = typeof detail === 'object' ? probeFailureText(t, detail) : detail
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
    h('dl', { className: 'dsh-mcp-health', 'aria-label': t('mcpHealth') },
      h('div', null, h('dt', null, t('mcpLatency')), h('dd', null, latency)),
      h('div', null, h('dt', null, t('mcpUsage')), h('dd', null, count ?? t('mcpNotReported')))),
    h('p', { className: message ? 'dsh-mcp-error-detail' : 'dsh-mcp-meta' }, t('mcpLastError', { message: message ?? t('mcpNoError') })),
    meta === '' ? null : h('p', { className: 'dsh-mcp-meta' }, meta),
    h('p', { className: 'dsh-mcp-meta' }, `${t('mcpTools')} · ${view.toolNamespace}*`),
    view.source === 'registered' ? h('p', { className: 'dsh-mcp-hint' }, t('mcpRegisteredHint')) : null,
    view.source === 'retained' ? h('p', { className: 'dsh-mcp-hint' }, t('mcpRetainedHint')) : null,
    h('div', { className: 'dsh-mcp-actions' },
      action('probe', t(testing ? 'mcpProbing' : 'mcpProbe'), {
        disabled: working || !available, busy: testing, onClick: onProbe,
      }),
      testing ? action('clear', t('mcpCancelProbe'), { onClick: onCancelProbe }) : null,
      action('restart', t(busy === 'restart' ? 'mcpRestarting' : 'mcpRestart'), {
        disabled: working || !available || testing, busy: busy === 'restart', onClick: onRestart,
      }),
      canEdit ? action('edit', t('mcpEdit'), { disabled: working, onClick: onEdit }) : null,
      canEdit && !isInherited
        ? action('remove', t('mcpDelete'), { disabled: working, busy: busy === 'remove', onClick: onRemove }) : null))
}

function formatDuration(ms) {
  return ms > 0 && ms < 0.1 ? '<0.1' : String(Math.round(ms * 10) / 10)
}

/** The one-line outcome of a successful connection test, with its caveats. */
function probeSuccessText(t, result) {
  const summary = result.serverInfo?.name !== undefined
    ? t('mcpProbeOkServer', {
      server: safeDiagnostic(result.serverInfo.name) ?? '',
      version: safeDiagnostic(result.serverInfo.version) ?? '',
      count: result.toolNames?.length ?? 0,
      ms: result.durationMs === undefined ? '—' : formatDuration(result.durationMs),
    })
    : t('mcpProbeOk', { count: result.toolNames?.length ?? 0, ms: result.durationMs === undefined ? '—' : formatDuration(result.durationMs) })
  const caveats = []
  if (result.truncated === true) caveats.push(t('mcpProbeTruncated'))
  if (result.closeConfirmed === false) caveats.push(t('mcpProbeUnconfirmed'))
  if (typeof result.cleanupError === 'string') caveats.push(t('mcpProbeCleanup', { message: result.cleanupError }))
  return caveats.length === 0 ? summary : `${summary} · ${caveats.join(' · ')}`
}

function probeFailureText(t, result) {
  if (result.durationMs === undefined) return result.message
  return t('mcpProbeFail', {
    stage: t(result.stage === 'list' ? 'mcpProbeStageList' : 'mcpProbeStageConnect'),
    message: result.message, ms: formatDuration(result.durationMs),
  })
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
function ServerDialog({ t, editor, existingNames, saving, onClose, onFormChange, onSave, onImport, initialMode, needsConfirmation }) {
  const [mode, setMode] = useState(initialMode)
  const [confirmed, setConfirmed] = useState(false)
  const blocked = needsConfirmation && !confirmed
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
    if (blocked) return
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
        type: 'submit', form: 'dsh-mcp-editor-form', className: 'dsh-mr-btn dsh-mr-btn-primary', disabled: saving || blocked,
      }, saving ? t('mcpSaving') : t('mcpSave'))
      : editor.mode === 'edit'
        ? h('button', {
          type: 'button', className: 'dsh-mr-btn dsh-mr-btn-primary', disabled: saving,
          onClick: () => { switchMode('form') },
        }, t('mcpJsonApply'))
        : h('button', {
          type: 'button', className: 'dsh-mr-btn dsh-mr-btn-primary', disabled: saving || blocked,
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
  needsConfirmation ? h(Notice, { kind: 'warn' },
    h('p', { id: 'dsh-mcp-inheritance-warning' }, t('mcpInheritanceWarning')),
    h('label', { className: 'dsh-mcp-consent' },
      h('input', { type: 'checkbox', id: 'dsh-mcp-confirm-inheritance', 'aria-describedby': 'dsh-mcp-inheritance-warning',
        checked: confirmed, disabled: saving, onChange: event => setConfirmed(event.target.checked) }),
      t('mcpConfirmInheritance'))) : null,
  mode === 'form'
    ? h(ServerEditor, {
      t,
      form: editor,
      blocked,
      existingNames,
      onChange: onFormChange,
      onSave,
    })
    : h('div', { className: 'dsh-mcp-json' },
      h('p', { className: 'dsh-mcp-hint' }, t(editor.mode === 'edit' ? 'mcpJsonEditHint' : 'mcpJsonHint')),
      h('p', { className: 'dsh-mcp-hint' }, t('mcpSecretsHint')),
      h(SecretField, { t, label: t('mcpTabJson'), multiline: true, input: {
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
      } }),
      analysis?.error === undefined && cleanCount > 0 && failure === undefined
        ? h('p', { className: 'dsh-mcp-hint', role: 'status' }, t('mcpImportReady', { count: cleanCount }))
        : null))
}

/**
 * The add/edit form. The dialog around it owns the title, the close button,
 * and the Cancel/Save footer; the save button submits this form by id.
 */
function ServerEditor({ t, form, existingNames, onChange, onSave, blocked }) {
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
    if (blocked || submitLock.current || form.saving === true) return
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
    const input = {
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
    }
    const sensitive = multiline || key === 'url'
    return h(Field, { key, id: id(key), label: t(labelKey), hint, error: errorText(key) },
      sensitive ? h(SecretField, { t, label: t(labelKey), multiline, input })
        : h('input', input))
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
.dsh-mcp-page{display:flex;flex-direction:column;gap:12px;width:100%;max-width:760px;height:100%;min-height:0;box-sizing:border-box;color:var(--dsw-alias-label-primary,CanvasText);container-type:inline-size}
.dsh-mcp-page-embedded{max-width:none;height:auto;min-height:unset}
.dsh-mcp-page-embedded .dsh-mcp-list{flex:none;overflow:visible}
.dsh-mcp-embedded-summary{margin:0;flex:none}
.dsh-mcp-toolbar{display:flex;align-items:center;gap:6px;flex-wrap:wrap;flex:none}
.dsh-mcp-search{flex:1 1 150px}
.dsh-mcp-view-switch{flex:none}
.dsh-mcp-url-hint{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:8px 10px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 35%,var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent)));border-radius:8px;background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 8%,transparent);color:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 78%,var(--dsw-alias-label-primary,#111827));font-size:12px;line-height:18px}
.dsh-mcp-url-hint p{margin:0}
.dsh-mcp-json{display:flex;flex-direction:column;gap:4px}
.dsh-mcp-textarea.dsh-mcp-json-text{min-height:320px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;line-height:18px}
.dsh-mcp-import-issues{display:flex;flex-direction:column;gap:2px}
.dsh-mcp-import-issues p{margin:0;overflow-wrap:anywhere}
.dsh-mcp-document{min-width:0;margin-inline-start:auto;color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px;overflow-wrap:anywhere}
.dsh-mcp-list{display:grid;align-content:start;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:0;padding:0;list-style:none;flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain}
.dsh-mcp-empty{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px;border:1px dashed var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:12px;color:var(--dsw-alias-label-secondary,GrayText);font-size:13px;line-height:20px;flex:none}
.dsh-mcp-empty p{margin:0;overflow-wrap:anywhere}
.dsh-mcp-page>.dsh-mr-notice{flex:none}
.dsh-mcp-card{display:flex;flex-direction:column;min-width:0;overflow-wrap:anywhere;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:12px;background:var(--dsw-alias-bg-layer-1,Canvas);padding:16px 16px 10px}
.dsh-mcp-card-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px}
.dsh-mcp-card-title{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}
.dsh-mcp-name{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:13px;line-height:20px;font-weight:600;max-width:100%;overflow-wrap:anywhere}
.dsh-mcp-badge{display:inline-flex;align-items:center;height:18px;padding:0 6px;border-radius:999px;background:var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas));color:var(--dsw-alias-label-secondary,GrayText);font-size:11px;line-height:18px}
.dsh-mcp-transport{color:var(--dsw-alias-label-tertiary,GrayText);font-size:11px;line-height:18px;text-transform:uppercase;letter-spacing:.04em}
.dsh-mcp-status{display:flex;align-items:center;gap:6px;margin:6px 0 0;color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px}
.dsh-mcp-dot{width:7px;height:7px;border-radius:50%;flex:none;background:var(--dsw-alias-label-tertiary,GrayText)}
.dsh-mcp-card-connected .dsh-mcp-dot{background:var(--dsw-alias-state-success-primary,#16a34a)}
.dsh-mcp-card-connecting .dsh-mcp-dot,.dsh-mcp-card-reconnecting .dsh-mcp-dot{background:var(--dsw-alias-state-warn-primary,#d97706)}
.dsh-mcp-card-failed .dsh-mcp-dot{background:var(--dsw-alias-state-error-primary,#dc2626)}
.dsh-mcp-card-waiting-credentials .dsh-mcp-dot{background:var(--dsw-alias-state-warn-primary,#d97706)}
.dsh-mcp-card-connecting .dsh-mcp-dot,.dsh-mcp-card-reconnecting .dsh-mcp-dot,.dsh-mcp-card-waiting-credentials .dsh-mcp-dot{animation:dsh-ct-pulse 1.4s ease-in-out infinite}
@keyframes dsh-ct-pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.45;transform:scale(.8)}}
.dsh-mcp-meta{margin:4px 0 0;color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px;overflow-wrap:anywhere}
.dsh-mcp-hint{margin:6px 0 0;color:var(--dsw-alias-label-tertiary,GrayText);font-size:12px;line-height:18px}
.dsh-mcp-error-detail{margin:4px 0 0;color:var(--dsw-alias-state-error-primary,#dc2626);font-size:12px;line-height:18px;overflow-wrap:anywhere}
.dsh-mcp-actions{display:flex;align-items:center;gap:4px;flex-wrap:wrap;margin-top:auto;padding-top:16px;position:relative}
.dsh-mcp-actions::before{content:'';position:absolute;top:9px;left:0;right:0;border-top:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent))}
.dsh-mcp-actions .dsh-mcp-action[data-ct-icon=edit]{margin-inline-start:auto}
.dsh-mcp-health-head{display:flex;align-items:baseline;gap:4px 12px;flex-wrap:wrap;flex:none;color:var(--dsw-alias-label-secondary,currentColor);font-size:var(--dsh-content-font-size-sm,12px);line-height:1.5}
.dsh-mcp-health-head h3{margin:0;font-size:var(--dsh-content-font-size-base,14px);font-weight:600;color:var(--dsw-alias-label-primary,currentColor)}
.dsh-mcp-health{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(112px,100%),1fr));gap:6px 14px;padding-block:8px;margin:6px 0 0;border-block:1px solid var(--dsw-alias-border-l2,currentColor);font-size:var(--dsh-content-font-size-sm,12px);line-height:1.5}
.dsh-mcp-health dt{color:var(--dsw-alias-label-secondary,currentColor)}
.dsh-mcp-health dd{margin:0;color:var(--dsw-alias-label-primary,currentColor);font-weight:500;font-variant-numeric:tabular-nums}
.dsh-mcp-more{position:relative}
.dsh-mcp-popover{position:absolute;inset-inline-end:0;top:calc(100% + 4px);z-index:4;display:grid;min-width:148px;width:max-content;max-width:min(300px,85vw);max-height:45vh;overflow:auto;padding:4px;background:var(--dsw-alias-bg-layer-1,Canvas);border:1px solid var(--dsw-alias-border-l2,currentColor);border-radius:var(--dsw-radius-sm,8px);box-shadow:var(--dsw-elevation-soft,0 4px 12px color-mix(in srgb,currentColor 12%,transparent))}
.dsh-mcp-popover button{background:transparent;border:0;padding:7px 10px;font:inherit;text-align:start;overflow-wrap:anywhere;cursor:pointer;color:var(--dsw-alias-label-primary,currentColor);border-radius:var(--dsw-radius-sm,8px)}
.dsh-mcp-popover button:hover:enabled,.dsh-mcp-popover button:focus-visible{background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas)))}
.dsh-mcp-popover button:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-link,#2563eb));outline-offset:-2px}
.dsh-mcp-popover button:disabled,.dsh-mcp-action button[aria-disabled=true]{opacity:.5;cursor:default}
.dsh-mcp-consent{display:flex;align-items:flex-start;gap:6px;cursor:pointer}
.dsh-mcp-secret{display:flex;gap:4px;align-items:flex-start;min-width:0}
.dsh-mcp-secret>:is(input,textarea){flex:1;min-width:0}
.dsh-mcp-action{display:inline-flex;flex:none}
.dsh-mcp-action>button:not(.dsh-mr-btn-primary){background:transparent;border-color:transparent;color:var(--dsw-alias-label-secondary,currentColor)}
.dsh-mcp-action>button:not(.dsh-mr-btn-primary,[aria-disabled=true]):is(:hover,:focus-visible){background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas)));color:var(--dsw-alias-link,#2563eb)}
.dsh-mcp-action[data-ct-icon=remove]>button:not([aria-disabled=true]):is(:hover,:focus-visible){color:var(--dsw-alias-state-error-primary,#dc2626)}
.dsh-mcp-action>button:not([aria-disabled=true]):active{opacity:.7}
@supports (mask-image:linear-gradient(black,black)) {
  @media (forced-colors:none) {
    .dsh-mcp-action[data-ct-icon=show]{--ct-symbol:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='black' stroke-width='1.4'%3E%3Cpath d='M1 8Q8-2 15 8Q8 18 1 8Z'/%3E%3Ccircle cx='8' cy='8' r='2'/%3E%3C/svg%3E")}
    .dsh-mcp-action[data-ct-icon=hide]{--ct-symbol:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='black' stroke-width='1.4' stroke-linecap='round'%3E%3Cpath d='M2 2l12 12M6 3.4Q11 2 15 8l-2 2M3 5l-2 3q4 6 10 4'/%3E%3C/svg%3E")}
    .dsh-mcp-action>.dsh-mr-btn{inline-size:32px;block-size:32px;padding:0;gap:0;font-size:0;line-height:0;border-radius:var(--dsw-radius-sm,8px)}
    .dsh-mcp-action>.dsh-mr-btn::before{content:'';width:16px;height:16px;background:currentColor;mask:var(--ct-symbol) center/contain no-repeat}
    @media (prefers-reduced-motion:no-preference){.dsh-mcp-action>button[aria-busy=true]::before{animation:dsh-ct-spin .8s linear infinite}}
    @media (pointer:coarse){.dsh-mcp-action>.dsh-mr-btn{inline-size:40px;block-size:40px}}
  }
}
.dsh-mcp-editor{display:flex;flex-direction:column;gap:10px;padding:14px 16px;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:12px;background:var(--dsw-alias-bg-layer-1,Canvas)}
.dsh-mcp-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 16px}
.dsh-mcp-field{display:flex;flex-direction:column;gap:4px;min-width:0}
.dsh-mcp-field-label{color:var(--dsw-alias-label-primary,CanvasText);font-size:12px;line-height:18px;font-weight:500}
.dsh-mcp-field-hint{margin:0;color:var(--dsw-alias-label-tertiary,GrayText);font-size:11px;line-height:16px}
.dsh-mcp-field-error{margin:0;color:var(--dsw-alias-state-error-primary,#dc2626);font-size:11px;line-height:16px}
.dsh-mcp-input{box-sizing:border-box;width:100%;height:32px;padding:0 9px;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:8px;background:var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas));color:var(--dsw-alias-label-primary,CanvasText);font:inherit;font-size:13px;line-height:20px}
.dsh-mcp-input:focus{outline:none;border-color:var(--dsw-alias-link,#2563eb);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-link,#2563eb) 18%,transparent)}
.dsh-mcp-input[aria-invalid=true]{border-color:var(--dsw-alias-state-error-primary,#dc2626)}
.dsh-mcp-input:disabled{opacity:.5;cursor:default}
.dsh-mcp-input-number{max-width:180px}
.dsh-mcp-textarea{box-sizing:border-box;width:100%;padding:7px 9px;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:8px;background:var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas));color:var(--dsw-alias-label-primary,CanvasText);font:inherit;font-size:12px;line-height:18px;resize:vertical;min-height:56px}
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
