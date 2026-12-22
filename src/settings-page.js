/** Tool switches save immediately. Data and cleanup keep separate drafts. */
import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import {
  BOOLEAN_KEYS, INTEGER_KEYS, normalizeRetention, parseIntegerSetting, RETENTION_DEFAULTS, RETENTION_LIMITS,
} from './config/retention-settings.js'
import { remoteValueOf } from './shared/utils.js'
import { advisorMaxCalls, enabled, SWITCHES } from './config/domains.js'
import { advisorPolicy } from './config/advisor.js'
import { collectDiagnostics, isDsBotActive } from './shared/dom-probes.js'
import { findOpenSection } from './enhancer/settings-navigation.js'
import {
  ChevronIcon, collectModelRoutes, Details, format, iconButton, ModelRouteSelect, Notice, Segmented, SETTINGS_STYLES,
  SettingsCard, SettingHint, SettingsRow, Switch, ToggleCell,
} from './shared/settings-ui.js'
import { SwitchSettings } from './switch-settings.js'
import { Modal } from './shared/dialog.js'
import {
  SlashDictionarySection,
  makeSlashTools,
  pickScanSessionId,
} from './zh/slash/settings.js'
import { ChatZhSection } from './zh/chat/settings.js'
import { MediaSettingsCard, MEDIA_SETTINGS_FIELDS } from './media/client/index.js'

const NS = 'chat-toolbox'
const h = React.createElement
export const SETTINGS_SECTION_ID = 'chat-toolbox'

/** Tool toggles that live beside the retention settings in the same config form. */
export const TOOL_KEYS = Object.freeze([...SWITCHES, 'slashMenuZh'])

export { settingsZh, settingsEn } from './locale/toolbox.js'

function useConfig(form) {
  const subscribe = useCallback(listener => form.subscribe(listener), [form])
  const snapshot = useCallback(() => form.getSnapshot(), [form])
  return useSyncExternalStore(subscribe, snapshot, snapshot)
}

/**
 * Routes offered by the composer's model selector for the current main session.
 * Reads the same directory snapshot the model menu uses, and re-reads when
 * the active session or the directory contents change. Returns an empty list
 * when the directory is unavailable, so settings still open and work.
 */
function useSelectedSession(sessions, uiWorkspace) {
  const selection = uiWorkspace?.selection
  const readSessionId = useCallback(
    () => pickScanSessionId(sessions, selection) ?? undefined, [sessions, selection])
  const [sessionId, setSessionId] = useState(readSessionId)
  // Follow the session the composer actually shows. Both the session list and
  // the workspace selection can change without a React prop change.
  useEffect(() => {
    let active = true
    const update = () => { if (active) setSessionId(readSessionId()) }
    update()
    const unsubscribers = []
    const list = sessions?.list
    if (typeof list?.subscribe === 'function') unsubscribers.push(list.subscribe(update))
    if (typeof selection?.subscribe === 'function') unsubscribers.push(selection.subscribe(update))
    return () => { active = false; for (const stop of unsubscribers) { try { stop?.() } catch {} } }
  }, [sessions, selection, readSessionId])
  return sessionId
}

export function useModelRoutes(modelDirectories, sessions, uiWorkspace) {
  const sessionId = useSelectedSession(sessions, uiWorkspace)
  // Rebind to the current session's directory whenever the session changes,
  // so catalog loads in the newly selected session are not missed.
  const read = useCallback(() => {
    const directory = sessionId === undefined ? undefined : modelDirectories?.directoryFor?.(sessionId)
    return collectModelRoutes(directory)
  }, [modelDirectories, sessionId])
  const [routes, setRoutes] = useState(read)
  useEffect(() => {
    let active = true
    const update = () => { if (active) setRoutes(read()) }
    update()
    const directory = sessionId === undefined ? undefined : modelDirectories?.directoryFor?.(sessionId)
    if (typeof directory?.store?.subscribe === 'function') return directory.store.subscribe(update)
    return undefined
  }, [read, sessionId, modelDirectories])
  return routes
}

function toDraft(settings) {
  const draft = {}
  for (const key of INTEGER_KEYS) draft[key] = String(settings[key])
  for (const key of BOOLEAN_KEYS) draft[key] = settings[key]
  return draft
}

/** Use the same opt-in defaults as the Host, including on a new profile. */
function toolState(rawConfig) {
  return Object.fromEntries(TOOL_KEYS.map(key => [key, enabled(rawConfig, key)]))
}

/** Validate a draft. Returns `{ ok, value, errors }` with per-field error keys. */
export function validateRetentionDraft(draft) {
  const errors = {}
  const value = {}
  for (const key of INTEGER_KEYS) {
    const parsed = parseIntegerSetting(key, draft[key])
    if (parsed.ok) value[key] = parsed.value
    else errors[key] = parsed.error
  }
  for (const key of BOOLEAN_KEYS) value[key] = draft[key] === true
  return { ok: Object.keys(errors).length === 0, value, errors }
}

/** Toolbox glyph (handle + body + seam + latch) for the settings section icon. */
export function ToolboxSectionIcon({ size = 16 }) {
  return h('svg', { viewBox: '0 0 16 16', width: size, height: size, fill: 'none', 'aria-hidden': true },
    h('path', { d: 'M6 5V4a1.5 1.5 0 0 1 1.5-1.5h1A1.5 1.5 0 0 1 10 4v1', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round' }),
    h('rect', { x: 2.5, y: 5, width: 11, height: 8, rx: 1.5, stroke: 'currentColor', strokeWidth: 1.4 }),
    h('path', { d: 'M2.5 8.5h11', stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round' }),
    h('rect', { x: 6.75, y: 7.25, width: 2.5, height: 2.5, rx: 0.5, stroke: 'currentColor', strokeWidth: 1.2 }))
}

/** One General-settings row linking to the page. */
export function RetentionSettingsRow({ form, openPage, t }) {
  const snapshot = useConfig(form)
  const settings = normalizeRetention(snapshot.value ?? {}).settings
  const bar = toolState(snapshot.value).sidebarActivityBar
  const value = snapshot.value === undefined
    ? t('loading')
    : format(t('summary'), {
      messages: settings.maxMessages,
      redo: settings.maxRedo,
      bar: bar ? t('on') : t('off'),
    })
  return h('div', { className: 'dsh-mr-settings-row' },
    h('style', null, SETTINGS_STYLES),
    h('div', { className: 'dsh-mr-entry' },
      h('button', { type: 'button', className: 'dsh-mr-settings-link', onClick: () => { try { openPage() } catch {} } },
        h('span', { className: 'dsh-mr-settings-title' }, t('settingsRow'))),
      h(SettingHint, { text: t('settingsRowDescription') + ' ' + value }),
      h('span', { className: 'dsh-mr-settings-value' }, h(ChevronIcon))))
}

function LegacyMediaSettings({ form, t }) {
  const snapshot = useConfig(form)
  const writable = snapshot.writable !== false && snapshot.value !== undefined
  const [mediaDraft, setMediaDraft] = useState(null)
  const [mediaBusy, setMediaBusy] = useState(false)
  const [resetKey, setResetKey] = useState(0)
  const [mediaStatus, setMediaStatus] = useState(undefined)
  const [mediaError, setMediaError] = useState(undefined)
  const mediaValues = Object.fromEntries(MEDIA_SETTINGS_FIELDS.map(key => [key, snapshot.value?.[key]]))
  const mediaDraftValue = mediaDraft ? { ...mediaValues, ...mediaDraft } : mediaValues
  const saveMedia = async patch => {
    if (mediaBusy || !writable) return
    setMediaBusy(true)
    setMediaError(undefined)
    setMediaStatus(undefined)
    try {
      const values = Object.fromEntries(MEDIA_SETTINGS_FIELDS.filter(key => patch[key] !== undefined).map(key => [key, patch[key]]))
      if (!await form.mutate(Object.entries(values).map(([key, value]) => ({ op: 'set', path: [key], value })))) {
        throw new Error('config rejected')
      }
      for (const kind of ['image', 'video']) {
        const apiKey = patch[`${kind}ApiKey`]
        if (typeof apiKey === 'string' && apiKey.trim()) {
          const response = await fetch('api/chat-toolbox/credentials', {
            method: 'POST', headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ kind, apiKey: apiKey.trim() }),
          })
          if (!response.ok || (await response.json()).ok !== true) throw new Error('credential save failed')
        }
      }
      setMediaDraft(null)
      setResetKey(key => key + 1)
      setMediaStatus(t('media.settings.saved'))
    } catch {
      setMediaError(t('media.settings.error'))
    } finally {
      setMediaBusy(false)
    }
  }
  return h('div', { className: 'dsh-media-legacy' },
    h('style', null, SETTINGS_STYLES),
    h(Details, { summary: t('media.settings.title'), hint: t('media.settings.hint') },
      snapshot.value === undefined
        ? h('p', null, t(snapshot.status === 'error' ? 'unavailable' : 'loading'))
        : h(MediaSettingsCard, {
          t, value: mediaDraftValue, disabled: !writable, saving: mediaBusy,
          status: mediaStatus, error: mediaError, resetKey,
          onChange: patch => {
            setMediaDraft(current => ({ ...current, ...patch }))
            setMediaStatus(undefined)
            setMediaError(undefined)
          },
          onSave: saveMedia,
        })))
}

const TABS = Object.freeze([
  { id: 'tools', label: 'sectionTools' },
  { id: 'data', label: 'sectionData' },
  { id: 'cleanup', label: 'sectionCleanup' },
])

const tabElementId = id => `dsh-mr-tab-${id}`
const panelElementId = id => `dsh-mr-panel-${id}`

function CodingStats({ sessions, uiWorkspace, remote, t }) {
  const id = useSelectedSession(sessions, uiWorkspace)
  const [result, setResult] = useState(null)
  const [version, refresh] = useState(0)
  useEffect(() => {
    if (!id || !remote?.codingReport) return
    const controller = new AbortController()
    const { signal } = controller
    async function load() {
      try {
        const value = remoteValueOf(await remote.codingReport({ sessionId: id }, signal))
        if (!signal.aborted) setResult({ id, value })
      } catch { if (!signal.aborted) setResult(null) }
    }
    void load()
    return () => controller.abort()
  }, [id, remote, version])
  const value = result?.id === id && result?.value
  return h('div', { className: 'dsh-mr-page-sub' },
    h('p', { role: 'status' }, value ? format(t('codingSummary'), value) : t('codingUnavailable')),
    h('button', { type: 'button', className: 'dsh-mr-btn', disabled: !id, onClick: () => { setResult(null); refresh(n => n + 1) } }, t('codingRefresh')))
}

export function RetentionSettingsPage({ form, t, slashTools, modelDirectories, sessions, uiWorkspace, remote }) {
  const snapshot = useConfig(form)
  const modelRoutes = useModelRoutes(modelDirectories, sessions, uiWorkspace)
  const { settings: stored, issues } = normalizeRetention(snapshot.value ?? {})
  const tools = toolState(snapshot.value)
  const [edits, setEdits] = useState({})
  const draft = { ...toDraft(stored), ...edits }
  const [checks, setChecks] = useState(() => collectDiagnostics())
  const dsBot = isDsBotActive()
  const [busy, setBusy] = useState(false)
  const writing = useRef(false)
  const [notice, setNotice] = useState(undefined)
  const [error, setError] = useState(undefined)
  const [activeTab, setActiveTab] = useState(0)
  const [showAll, setShowAll] = useState(false)
  const [chatZhDirty, setChatZhDirty] = useState(false)
  const [pendingTab, setPendingTab] = useState(null)
  const [chatZhDiscardToken, setChatZhDiscardToken] = useState(0)
  const tabRefs = useRef([])
  const panelsRef = useRef(null)

  useEffect(() => {
    if (notice === undefined) return undefined
    const timer = setTimeout(() => setNotice(undefined), 2000)
    return () => clearTimeout(timer)
  }, [notice])

  if (snapshot.value === undefined && snapshot.status !== 'ready') {
    return h('div', { className: 'dsh-mr-settings-page' }, h('style', null, SETTINGS_STYLES),
      h('p', { className: 'dsh-mr-page-sub' }, snapshot.status === 'error' ? t('unavailable') : t('loading')))
  }

  const writable = snapshot.writable !== false && snapshot.status !== 'error' && snapshot.status !== 'loading'
  const validation = validateRetentionDraft(draft)
  const keys = activeTab === 1 ? ['maxMessages', 'maxRedo', 'maxAgeDays', 'persist']
    : ['pruneIntervalMinutes', 'pruneOnLimit', 'pruneOnStartup']
  const dirty = keys.some(key => Object.hasOwn(edits, key))
  const valid = keys.every(key => !validation.errors[key])
  const update = (key, value) => {
    setEdits(current => ({ ...current, [key]: value }))
    setError(undefined)
    setNotice(undefined)
  }
  const commit = async (ops, immediate) => {
    if (writing.current || !writable) return
    writing.current = true
    setBusy(true)
    setError(undefined)
    setNotice(undefined)
    try {
      if (!await form.mutate(ops)) { setError(t('saveFailed')); return }
      if (!immediate) setEdits(current => {
        const next = { ...current }
        for (const key of keys) delete next[key]
        return next
      })
      setNotice(t(immediate ? 'updated' : 'saved'))
    } catch {
      setError(t('saveFailed'))
    } finally {
      writing.current = false
      setBusy(false)
    }
  }
  const saveTool = (key, value) => commit([{ op: 'set', path: [key], value }], true)
  const modeRow = (key, values) => {
    const id = 'dsh-mr-' + key
    return h(SettingsRow, { key, title: t(key), hint: t(key + 'Hint'), titleId: id + '-title', hintId: id + '-hint', controlId: id,
      control: h('select', { id, disabled, className: 'dsh-mr-input', 'aria-describedby': id + '-hint',
        value: values.includes(snapshot.value?.[key]) ? snapshot.value[key] : values[0],
        onChange: event => saveTool(key, event.target.value) },
      values.map(value => h('option', { key: value, value }, t(key + '_' + value)))) })
  }
  const write = value => commit(keys.map(key => ({ op: 'set', path: [key], value: value[key] })), false)

  const disabled = busy || !writable
  const summaryText = format(t('summary'), {
    messages: stored.maxMessages,
    redo: stored.maxRedo,
    bar: tools.sidebarActivityBar ? t('on') : t('off'),
  })

  const intRow = key => {
    const limits = RETENTION_LIMITS[key]
    const errorKey = validation.errors[key]
    const hintId = `dsh-mr-${key}-hint`
    const errorId = `dsh-mr-${key}-error`
    return h(SettingsRow, {
      key,
      title: t(key),
      hint: format(t(`${key}Hint`), limits),
      titleId: `dsh-mr-${key}-title`,
      hintId,
      error: errorKey === undefined ? undefined : format(t(errorKey), limits),
      errorId,
      controlId: `dsh-mr-${key}`,
      control: h('input', {
        id: `dsh-mr-${key}`,
        className: 'dsh-mr-input',
        type: 'number',
        inputMode: 'numeric',
        step: 1,
        min: limits.min,
        max: limits.max,
        value: draft[key],
        disabled,
        'aria-invalid': errorKey === undefined ? undefined : true,
        'aria-describedby': errorKey === undefined ? hintId : `${hintId} ${errorId}`,
        onChange: event => update(key, event.target.value),
      }),
    })
  }

  const boolRow = key => h(SettingsRow, {
    key,
    title: t(key),
    hint: t(`${key}Hint`),
    titleId: `dsh-mr-${key}-title`,
    hintId: `dsh-mr-${key}-hint`,
    controlId: `dsh-mr-${key}`,
    control: h(Switch, {
      inputId: `dsh-mr-${key}`,
      checked: draft[key] === true,
      disabled,
      onChange: value => update(key, value),
      labelledBy: `dsh-mr-${key}-title`,
      describedById: `dsh-mr-${key}-hint`,
    }),
  })

  const toggleCell = key => h(ToggleCell, {
    key,
    title: t(key),
    hint: t(`${key}Hint`),
    titleId: `dsh-mr-${key}-title`,
    hintId: `dsh-mr-${key}-hint`,
    controlId: `dsh-mr-${key}`,
    checked: draft[key] === true,
    disabled,
    onChange: value => update(key, value),
  })

  const activateTab = index => {
    if (index !== activeTab && activeTab === 0 && chatZhDirty) {
      setPendingTab(index)
      return
    }
    setNotice(undefined)
    setError(undefined)
    setActiveTab(index)
    if (panelsRef.current) panelsRef.current.scrollTop = 0
  }
  const confirmLeaveChatZh = discard => {
    const next = pendingTab
    setPendingTab(null)
    if (discard) {
      setChatZhDirty(false)
      setChatZhDiscardToken(token => token + 1)
    }
    if (next !== null) {
      setActiveTab(next)
      if (panelsRef.current) panelsRef.current.scrollTop = 0
    }
  }

  const onTabKeyDown = (event, index) => {
    if (event.nativeEvent?.isComposing) return
    const last = TABS.length - 1
    let next
    if (event.key === 'ArrowRight') next = index === last ? 0 : index + 1
    else if (event.key === 'ArrowLeft') next = index === 0 ? last : index - 1
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = last
    else return
    event.preventDefault()
    activateTab(next)
    const node = tabRefs.current[next]
    if (node && typeof node.focus === 'function') node.focus()
  }

  const panel = (index, id, ...children) => h('div', {
    key: id,
    id: panelElementId(id),
    className: 'dsh-mr-panel',
    role: 'tabpanel',
    'aria-labelledby': tabElementId(id),
    hidden: activeTab !== index,
  }, ...children)

  const allSwitchesDialog = showAll && h(SwitchSettings, {
    t, tools, advisorModel: snapshot.value?.advisorModel, dsBot, writable, busy, notice, error, saveTool,
    onClose: () => setShowAll(false),
  })

  return h('div', { className: 'dsh-mr-settings-page' },
    h('style', null, SETTINGS_STYLES),
    h('div', { className: 'dsh-mr-page-head' },
      h('div', { className: 'dsh-mr-page-icon' }, h(ToolboxSectionIcon, { size: 26 })),
      h('div', { className: 'dsh-mr-page-head-text' },
        h('div', { className: 'dsh-mr-title-with-hint' },
          h('h2', null, t('settingsNav')),
          h(SettingHint, { text: summaryText })),
        h('p', { id: 'dsh-mr-settings-summary', className: 'dsh-mr-page-sub dsh-mr-sr-only' }, summaryText))),
    h('div', { className: 'dsh-mr-about dsh-mr-title-with-hint' },
      t('aboutSettings'), h(SettingHint, { text: t('settingsDescription') })),
    !writable ? h(Notice, { kind: 'error' }, t('readOnly')) : null,
    issues.length > 0 ? h(Notice, { kind: 'error' }, t('invalidStored')) : null,
    h('div', { className: 'dsh-mr-tabs', role: 'tablist', 'aria-label': t('tabsLabel') },
      TABS.map((tab, index) => h('button', {
        key: tab.id,
        ref: node => { tabRefs.current[index] = node },
        id: tabElementId(tab.id),
        type: 'button',
        role: 'tab',
        className: 'dsh-mr-tab',
        'aria-selected': activeTab === index,
        'aria-controls': panelElementId(tab.id),
        tabIndex: activeTab === index ? 0 : -1,
        onClick: () => activateTab(index),
        onKeyDown: event => onTabKeyDown(event, index),
      }, t(tab.label)))),
    h('div', { className: 'dsh-mr-panels', ref: panelsRef },
      panel(0, 'tools',
        // Two independent columns: each column stacks its own cards top-down, so a
        // card's height is driven only by its own content. A collapsed disclosure
        // in one card no longer leaves blank space because its row-mate is taller.
        h('div', { className: 'dsh-mr-columns' },
          h('div', { className: 'dsh-mr-column', key: 'main-tools' },
            h(SettingsCard, {
              key: 'features', title: t('sectionTools'), titleId: 'dsh-mr-features-title',
              className: 'dsh-mr-card-tools',
              // Keep the opener focusable when Escape dismisses a pending write.
              hint: format(t('switchOverview'), { count: SWITCHES.length }), hintTooltip: true,
              hintId: 'dsh-mr-features-hint',
              control: h('button', {
                type: 'button',
                className: 'dsh-mr-btn',
                id: 'dsh-mr-more-switches',
                'aria-haspopup': 'dialog',
                'aria-expanded': showAll,
                disabled: false,
                title: t('switchSettings'),
                onClick: () => setShowAll(true),
              }, t('switchSettings')),
            },
            tools.advisorEnabled ? h(SettingsRow, {
              key: 'advisorModel',
              className: 'dsh-mr-row-input',
              title: t('advisorModel'),
              hint: t('advisorModelHint') + ' ' + t(advisorPolicy(snapshot.value).hint), hintTooltip: true,
              titleId: 'dsh-mr-advisorModel-title',
              hintId: 'dsh-mr-advisorModel-hint',
              controlId: 'dsh-mr-advisorModel',
              control: h(ModelRouteSelect, {
                inputId: 'dsh-mr-advisorModel',
                value: snapshot.value?.advisorModel ?? '',
                routes: modelRoutes,
                followLabel: t('modelFollowSession'),
                disabled,
                describedById: 'dsh-mr-advisorModel-hint',
                onChange: value => saveTool('advisorModel', value),
              }),
            }) : null,
            tools.advisorEnabled && (tools.advisorSmartEnabled || tools.advisorRequiredEnabled) ? h(SettingsRow, {
              key: 'advisorMaxCalls', title: t('advisorMaxCalls'), hint: t('advisorMaxCallsHint'), hintTooltip: true,
              titleId: 'dsh-mr-advisorMaxCalls-title', hintId: 'dsh-mr-advisorMaxCalls-hint', controlId: 'dsh-mr-advisorMaxCalls',
              control: h('select', {
                id: 'dsh-mr-advisorMaxCalls', className: 'dsh-mr-input', disabled,
                'aria-describedby': 'dsh-mr-advisorMaxCalls-hint', value: advisorMaxCalls(snapshot.value),
                onChange: event => saveTool('advisorMaxCalls', Number(event.target.value)),
              }, [1, 2, 3, 4, 5].map(count => h('option', { key: count, value: count }, format(t('advisorMaxCallsOption'), { count })))),
            }) : null,
            tools.advisorEnabled && (tools.advisorSmartEnabled || tools.advisorRequiredEnabled) ? modeRow('advisorTriggerPolicy', ['legacy', 'lean', 'deep']) : null,
            tools.mediaToolScopeEnabled || tools.mediaPromptScopeEnabled ? modeRow('mediaScopeMode', ['coding', 'media']) : null,
            tools.codingDiagnosticsEnabled ? h(CodingStats, { t, remote, sessions, uiWorkspace }) : null,
            tools.reviewEnabled ? h(SettingsRow, {
              key: 'reviewModel',
              className: 'dsh-mr-row-input',
              title: t('reviewModel'),
              hint: t('reviewModelHint'), hintTooltip: true,
              titleId: 'dsh-mr-reviewModel-title',
              hintId: 'dsh-mr-reviewModel-hint',
              controlId: 'dsh-mr-reviewModel',
              control: h(ModelRouteSelect, {
                inputId: 'dsh-mr-reviewModel',
                value: snapshot.value?.reviewModel ?? '',
                routes: modelRoutes,
                followLabel: t('modelFollowSession'),
                disabled,
                describedById: 'dsh-mr-reviewModel-hint',
                onChange: value => saveTool('reviewModel', value),
              }),
            }) : null),
            h(SlashDictionarySection, {
              key: 'slash', slashTools: tools.zhEnabled ? slashTools : undefined, t,
              checked: tools.slashMenuZh, disabled: disabled || !tools.zhEnabled,
              dictionaryOnly: snapshot.value?.translatorMode === 'dictionary',
              onChange: value => saveTool('slashMenuZh', value),
            })),
          h('div', { className: 'dsh-mr-column', key: 'translation' },
            h(SettingsCard, { key: 'translator', title: t('translatorMode'), titleId: 'dsh-mr-translator-title',
              hint: t('translatorModeHint'), hintTooltip: true, hintId: 'dsh-mr-translator-hint', control: h(Segmented, {
                name: 'dsh-mr-translatorMode', labelledBy: 'dsh-mr-translator-title',
                value: snapshot.value?.translatorMode === 'dictionary' ? 'dictionary' : 'host',
                disabled: disabled || !tools.zhEnabled,
                onChange: value => saveTool('translatorMode', value),
                options: [{ id: 'dsh-mr-translator-host', value: 'host', label: t('hostTranslator') },
                  { id: 'dsh-mr-translator-dictionary', value: 'dictionary', label: t('dictionaryOnly') }],
              }) }),
            h(ChatZhSection, {
              key: 'chatZh', form, t, suspended: !tools.zhEnabled,
              onDirtyChange: setChatZhDirty,
              discardToken: chatZhDiscardToken,
            }))),
        h(Details, { key: 'diagnostics', summary: t('diagnostic'), hint: t('diagnosticHint') },
          h('div', { className: 'dsh-mr-card-actions' },
            iconButton('refresh', t('probe.refresh'), { onClick: () => setChecks(collectDiagnostics()) })),
          h('div', { 'aria-live': 'polite' }, checks.map(({ id, state }) => h(SettingsRow, {
            key: id, title: t('probe.' + id), titleIsLabel: false, titleId: 'dsh-mr-probe-' + id,
            control: h('span', { className: state === 'missing' ? 'dsh-mr-row-error' : 'dsh-mr-page-sub' }, t('probe.' + state)),
          }))))),
      panel(1, 'data',
        h(SettingsCard, { key: 'limits', title: t('sectionLimits'), titleId: 'dsh-mr-limits-card-title' },
          intRow('maxMessages'), intRow('maxRedo'), intRow('maxAgeDays')),
        h(SettingsCard, { key: 'storage', title: t('sectionStorage'), titleId: 'dsh-mr-storage-card-title' },
          boolRow('persist'))),
      panel(2, 'cleanup',
        h(SettingsCard, { key: 'cleanup', title: t('sectionAutoCleanup'), titleId: 'dsh-mr-cleanup-card-title' },
          h('div', { key: 'grid', className: 'dsh-mr-toggle-grid' },
            toggleCell('pruneOnLimit'), toggleCell('pruneOnStartup')),
          intRow('pruneIntervalMinutes')))),
    h('footer', { className: 'dsh-mr-footer' },
      error !== undefined
        ? h('span', { className: 'dsh-mr-footer-status dsh-mr-footer-status-error', role: 'alert' }, error)
        : notice !== undefined
          ? h('span', { className: 'dsh-mr-footer-status dsh-mr-footer-status-ok', role: 'status' }, notice)
          : h('span', { className: 'dsh-mr-footer-status' }, t(activeTab === 0 ? 'switchHint' : 'saveScopeHint')),
      activeTab === 0 ? null : h('div', { className: 'dsh-mr-footer-actions' },
        iconButton('reset', t('reset'), { disabled, onClick: () => write(RETENTION_DEFAULTS) }),
        iconButton(busy ? 'busy' : 'save', t('save'), {
          className: 'dsh-mr-btn dsh-mr-btn-primary', disabled: disabled || !dirty || !valid,
          onClick: () => write(validation.value),
        }))),
    allSwitchesDialog,
    pendingTab !== null ? h(Modal, {
      title: t('chatZhUnsavedTitle'),
      titleId: 'dsh-mr-chatZh-unsaved-title',
      closeLabel: t('close'),
      onClose: () => setPendingTab(null),
      footer: h('div', { className: 'dsh-mr-dialog-actions' },
        h('button', { type: 'button', className: 'dsh-mr-btn', onClick: () => confirmLeaveChatZh(false) }, t('chatZhKeepEditing')),
        h('button', { type: 'button', className: 'dsh-mr-btn dsh-mr-btn-primary', onClick: () => confirmLeaveChatZh(true) }, t('chatZhDiscardAndLeave'))),
    }, h('p', { className: 'dsh-mr-page-sub' }, t('chatZhUnsavedLeave'))) : null)
}

/** Open a settings section through the shell's store action on the sidebar slot. */
export function openSettingsSection(ctx, sectionId = SETTINGS_SECTION_ID) {
  const action = findOpenSection(ctx.slots.entries?.('sidebar.settings') ?? [])
  if (!action) throw new Error('Settings navigation is unavailable')
  action(sectionId)
  return true
}

/** Register the General-settings row, the settings section, and its icon. */
export function registerRetentionSettings(ctx, form) {
  const t = ctx.locale.bind(NS)
  const openPage = () => openSettingsSection(ctx, SETTINGS_SECTION_ID)
  const guarded = (label, register) => {
    try { register() } catch (error) {
      console.warn(`chat-toolbox: ${label} unavailable in this DSH version: ${error?.message ?? error}`)
    }
  }
  guarded('settings.general.item', () => ctx.slots.inject('settings.general.item', () => ctx.slots.register({
    name: 'settings.general.item', id: 'chat-toolbox', order: 26, locale: NS, inject: () => ({ form, openPage }),
  }, RetentionSettingsRow)))
  guarded('settings.section', () => ctx.slots.inject('settings.section', () => ctx.slots.register({
    name: 'settings.section', id: SETTINGS_SECTION_ID, order: 26, label: () => t('settingsNav'), locale: NS,
    // `modelDirectories` is only injected into the effort-slider scope, not this
    // settings fiber. Reading it as a direct property would throw "cannot get
    // property ... without inject" and blank the whole section. The registry
    // lookup returns undefined when the service is absent.
    inject: () => ({ form, remote: ctx.remote?.chatToolbox, slashTools: makeSlashTools(ctx), modelDirectories: ctx.get?.('modelDirectories'), sessions: ctx.sessions, uiWorkspace: ctx.uiWorkspace }),
  }, RetentionSettingsPage)))
  guarded('settings.models.footer', () => ctx.slots.inject('settings.models.footer', () => ctx.slots.register({
    name: 'settings.models.footer', id: 'chat-toolbox-legacy-media', order: 100, locale: NS, inject: () => ({ form }),
  }, LegacyMediaSettings)))
  guarded('settings.section.icon', () => ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
    name: 'settings.section.icon', id: SETTINGS_SECTION_ID, order: 26, locale: NS,
  }, ToolboxSectionIcon)))
}
