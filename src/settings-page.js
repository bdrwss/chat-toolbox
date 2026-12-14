/** Tool switches save immediately. Data and cleanup keep separate drafts. */
import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import {
  BOOLEAN_KEYS, INTEGER_KEYS, normalizeRetention, parseIntegerSetting, readLive, RETENTION_DEFAULTS, RETENTION_LIMITS,
} from './config/retention-settings.js'
import { SWITCHES } from './config/domains.js'
import { collectDiagnostics, isDsBotActive } from './shared/dom-probes.js'
import { findOpenSection } from './enhancer/settings-navigation.js'
import {
  ChevronIcon, Details, iconButton, Notice, Segmented, SETTINGS_STYLES, SettingsCard, SettingsRow, Switch, ToggleCell,
} from './shared/settings-ui.js'
import {
  SlashDictionarySection,
  makeSlashTools,
} from './zh/slash/settings.js'
import { ChatZhSection } from './zh/chat/settings.js'

const NS = 'chat-toolbox'
const h = React.createElement
export const SETTINGS_SECTION_ID = 'chat-toolbox'

/** Tool toggles that live beside the retention settings in the same config form. */
export const TOOL_KEYS = Object.freeze([...SWITCHES, 'slashMenuZh'])

export { settingsZh, settingsEn } from './locale/toolbox.js'

function format(text, values) {
  return String(text).replace(/\{(\w+)\}/g, (_, key) => (values[key] === undefined ? `{${key}}` : String(values[key])))
}

function useConfig(form) {
  const subscribe = useCallback(listener => form.subscribe(listener), [form])
  const snapshot = useCallback(() => form.getSnapshot(), [form])
  return useSyncExternalStore(subscribe, snapshot, snapshot)
}

function toDraft(settings) {
  const draft = {}
  for (const key of INTEGER_KEYS) draft[key] = String(settings[key])
  for (const key of BOOLEAN_KEYS) draft[key] = settings[key]
  return draft
}

/** Read the live tool toggles from raw config; invalid values fall back to on. */
function toolState(rawConfig) {
  const state = {}
  for (const key of TOOL_KEYS) state[key] = readLive(rawConfig?.[key]) !== false
  return state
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
    h('button', { type: 'button', className: 'dsh-mr-settings-link', onClick: () => { try { openPage() } catch {} } },
      h('span', { className: 'dsh-mr-settings-text' },
        h('span', { className: 'dsh-mr-settings-title' }, t('settingsRow')),
        h('span', { className: 'dsh-mr-settings-desc' }, t('settingsRowDescription'))),
      h('span', { className: 'dsh-mr-settings-value' }, value, h(ChevronIcon))))
}

const TABS = Object.freeze([
  { id: 'tools', label: 'sectionTools' },
  { id: 'data', label: 'sectionData' },
  { id: 'cleanup', label: 'sectionCleanup' },
])

const tabElementId = id => `dsh-mr-tab-${id}`
const panelElementId = id => `dsh-mr-panel-${id}`

export function RetentionSettingsPage({ form, t, slashTools }) {
  const snapshot = useConfig(form)
  const { settings: stored, issues } = normalizeRetention(snapshot.value ?? {})
  const tools = toolState(snapshot.value)
  const [edits, setEdits] = useState({})
  const draft = { ...toDraft(stored), ...edits }
  const [checks, setChecks] = useState(() => collectDiagnostics())
  const dsBot = isDsBotActive()
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState(undefined)
  const [error, setError] = useState(undefined)
  const [activeTab, setActiveTab] = useState(0)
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

  const writable = snapshot.writable !== false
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
    if (busy || !writable) return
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
      setBusy(false)
    }
  }
  const saveTool = (key, value) => commit([{ op: 'set', path: [key], value }], true)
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

  const toolRow = key => {
    const blocked = key === 'sidebarActivityBar' && dsBot
    const id = 'dsh-mr-' + key
    return h(SettingsRow, {
      key, title: t(key), hint: t(blocked ? 'sidebar.dsBotDisabled' : key + 'Hint'),
      titleId: id + '-title', hintId: id + '-hint', controlId: id,
      control: h(Switch, {
        inputId: id, checked: tools[key], disabled: disabled || blocked,
        onChange: value => saveTool(key, value),
        labelledBy: id + '-title', describedById: id + '-hint',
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
    setNotice(undefined)
    setError(undefined)
    setActiveTab(index)
    if (panelsRef.current) panelsRef.current.scrollTop = 0
  }

  const onTabKeyDown = (event, index) => {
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
  }, children)

  return h('div', { className: 'dsh-mr-settings-page' },
    h('style', null, SETTINGS_STYLES),
    h('div', { className: 'dsh-mr-page-head' },
      h('div', { className: 'dsh-mr-page-icon' }, h(ToolboxSectionIcon, { size: 26 })),
      h('div', { className: 'dsh-mr-page-head-text' },
        h('h2', null, t('settingsNav')),
        h('p', { className: 'dsh-mr-page-sub' }, summaryText))),
    h('details', { className: 'dsh-mr-about' },
      h('summary', null,
        h(ChevronIcon, { className: 'dsh-mr-about-chevron' }),
        h('span', null, t('aboutSettings'))),
      h('p', null, t('settingsDescription'))),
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
        h(SettingsCard, { key: 'features', title: t('sectionTools'), titleId: 'dsh-mr-features-title' },
          SWITCHES.map(toolRow)),
        h(SettingsCard, { key: 'translator', title: t('translatorMode'), titleId: 'dsh-mr-translator-title',
          hint: t('translatorModeHint'), control: h(Segmented, {
            name: 'dsh-mr-translatorMode', labelledBy: 'dsh-mr-translator-title',
            value: snapshot.value?.translatorMode === 'dictionary' ? 'dictionary' : 'host',
            disabled: disabled || !tools.zhEnabled,
            onChange: value => saveTool('translatorMode', value),
            options: [{ id: 'dsh-mr-translator-host', value: 'host', label: t('hostTranslator') },
              { id: 'dsh-mr-translator-dictionary', value: 'dictionary', label: t('dictionaryOnly') }],
          }) }),
        h(SlashDictionarySection, {
          key: 'slash', slashTools: tools.zhEnabled ? slashTools : undefined, t,
          checked: tools.slashMenuZh, disabled: disabled || !tools.zhEnabled,
          dictionaryOnly: snapshot.value?.translatorMode === 'dictionary',
          onChange: value => saveTool('slashMenuZh', value),
        }),
        h(ChatZhSection, { key: 'chatZh', form, t, suspended: !tools.zhEnabled }),
        h(Details, { key: 'diagnostics', summary: t('diagnostic') },
          h('div', { className: 'dsh-mr-card-actions' },
            h('p', { className: 'dsh-mr-details-text' }, t('diagnosticHint')),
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
        }))))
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
    name: 'settings.section', id: SETTINGS_SECTION_ID, order: 26, label: () => t('settingsNav'), locale: NS, inject: () => ({ form, slashTools: makeSlashTools(ctx) }),
  }, RetentionSettingsPage)))
  guarded('settings.section.icon', () => ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
    name: 'settings.section.icon', id: SETTINGS_SECTION_ID, order: 26, locale: NS,
  }, ToolboxSectionIcon)))
}
