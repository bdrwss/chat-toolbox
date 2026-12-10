/**
 * Settings page for the chat toolbox: the optional sidebar activity bar plus
 * message snapshot / undo-recall retention and cleanup. A row in General
 * settings, a section in the settings sidebar, and a section icon. Values are
 * written through the plugin's config form, which persists them in the DSH
 * profile.
 *
 * The page is split into three tabs so the twelve persisted settings fit in one
 * content viewport: Tools, Data retention, and Cleanup timing. Every field stays
 * mounted (inactive panels are only hidden) so drafts and test ids survive a tab
 * switch, and the two save scopes stay exactly as they were: the sticky footer
 * writes the nine retention/tool keys, while the conversation-Chinese card keeps
 * its own three-key Save.
 */
import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import {
  BOOLEAN_KEYS, INTEGER_KEYS, normalizeRetention, parseIntegerSetting, readLive, RETENTION_DEFAULTS, RETENTION_LIMITS,
} from './retention-settings.js'
import { getSlashLive, setSlashLive } from './client/slash/live.js'
import {
  ChevronIcon, Notice, SETTINGS_STYLES, SettingsCard, SettingsRow, Switch, ToggleCell,
} from './client/settings-ui.js'
import {
  SlashDictionarySection,
  makeSlashTools,
  slashSettingsEn,
  slashSettingsZh,
} from './client/slash/settings.js'
import { ChatZhSection, chatZhSettingsEn, chatZhSettingsZh } from './client/zh/settings.js'

const NS = 'chat-toolbox'
const h = React.createElement
export const SETTINGS_SECTION_ID = 'chat-toolbox'

/** Tool toggles that live beside the retention settings in the same config form. */
export const TOOL_KEYS = Object.freeze(['sidebarActivityBar', 'slashMenuZh'])

export const settingsZh = {
  settingsRow: '会话工具箱',
  settingsRowDescription: '消息撤回的数据保留、侧边栏活动栏与斜杠菜单中文说明等工具设置',
  settingsNav: '会话工具箱',
  settingsDescription: '会话工具箱把几项小功能装在一起：撤回消息时，插件用消息快照还原文件改动，用撤销撤回数据把文件放回撤回前的状态；侧边栏活动栏把展开的左侧栏改成图标导航栏；斜杠菜单中文说明把 / 弹窗里技能与命令的说明文字显示为中文，名称保持原文；对话区英文中文化把对话行里的英文实时显示为中文（原文保留，可切换为仅中文）。这里控制这些工具是否启用，以及撤回数据保留多少、何时清理。',
  sectionTools: '工具',
  sectionData: '数据保留',
  sectionCleanup: '清理时机',
  sectionAutoCleanup: '自动清理',
  sectionStorage: '存储',
  aboutSettings: '功能说明',
  tabsLabel: '设置分类',
  saveScopeHint: '保留上限、存储、清理、侧栏与斜杠开关',
  sidebarActivityBar: '侧边栏活动栏',
  sidebarActivityBarHint: '把展开的左侧栏改成 46px 图标导航栏，收起后仍然可见可用。',
  slashMenuZh: '斜杠菜单中文说明',
  slashMenuZhShort: '把 / 菜单的技能与命令说明显示为中文',
  slashMenuZhHint: '输入 / 时，把弹窗中技能与命令的说明文字显示为中文；名称与专有名词保持原文。未收录的条目保留英文，可在 %USERPROFILE%\\.dsh\\chat-toolbox\\slash-zh.json 中增补翻译（键为 技能名 或 skill:技能名 / command:命令名，值为中文说明）。',
  ...slashSettingsZh,
  ...chatZhSettingsZh,
  sectionLimits: '保留上限',
  maxMessages: '消息快照保留条数',
  maxMessagesHint: '只为最近这么多条消息保留文件快照（{min}–{max}）。更早的消息仍可撤回对话，但不再还原文件。',
  maxRedo: '撤销撤回保留次数',
  maxRedoHint: '只为最近这么多次撤回保留撤销数据（{min}–{max}）。',
  maxAgeDays: '最长保留天数',
  maxAgeDaysHint: '超过这个天数的快照和撤销数据会被清理（{min}–{max}，0 表示不按时间清理）。',
  pruneOnLimit: '超出上限时自动清理',
  pruneOnLimitHint: '每开始一条新消息、每次撤回时检查并清理。',
  pruneOnStartup: '启动时清理',
  pruneOnStartupHint: '插件加载（含 DSH 启动、插件重载）时清理一次。',
  pruneIntervalMinutes: '定期清理间隔（分钟）',
  pruneIntervalMinutesHint: '每隔这么多分钟清理一次（{min}–{max}，0 表示关闭）。',
  persist: '保存到磁盘',
  persistHint: '开启后插件重载或 DSH 重启后仍可还原文件；关闭会删除磁盘上的状态文件，数据只留在内存里。',
  on: '开',
  off: '关',
  notInteger: '请输入整数',
  outOfRange: '请输入 {min}–{max} 之间的整数',
  save: '保存',
  reset: '恢复默认',
  saved: '已保存，下次触发清理时生效',
  saveFailed: '保存失败',
  loading: '正在读取设置…',
  readOnly: '设置文档不可写',
  unavailable: '会话工具箱设置不可用',
  invalidStored: '已保存的部分设置无效，已按默认值显示',
  summary: '快照 {messages} 条 · 撤销 {redo} 次 · 活动栏 {bar}',
}

export const settingsEn = {
  settingsRow: 'Chat toolbox',
  settingsRowDescription: 'Tools and data retention for message recall, the sidebar activity bar, and slash-menu Chinese descriptions',
  settingsNav: 'Chat toolbox',
  settingsDescription: 'The chat toolbox bundles a few small tools. Recalling a message restores its file changes from message snapshots and keeps undo-recall data so undo can put files back; the sidebar activity bar turns the expanded left sidebar into an icon column; the slash-menu tool shows skill and command descriptions in the / popup in Chinese while keeping names verbatim; the conversation Chinese layer shows the English text of chat rows in Chinese, live (original kept, or Chinese only). These settings control whether the tools are enabled and how much recall data is kept and when it is cleaned up.',
  sectionTools: 'Tools',
  sectionData: 'Data retention',
  sectionCleanup: 'Cleanup timing',
  sectionAutoCleanup: 'Automatic cleanup',
  sectionStorage: 'Storage',
  aboutSettings: 'About these settings',
  tabsLabel: 'Settings categories',
  saveScopeHint: 'Limits, storage, cleanup, sidebar and slash switches',
  sidebarActivityBar: 'Sidebar activity bar',
  sidebarActivityBarHint: 'Turns the expanded left sidebar into a 46px icon column that stays visible and usable when the sidebar collapses.',
  slashMenuZh: 'Slash menu Chinese descriptions',
  slashMenuZhShort: 'Show / menu skill and command descriptions in Chinese',
  slashMenuZhHint: 'Shows skill and command descriptions in the / popup in Chinese; names and proper nouns stay verbatim. Unlisted entries keep English; add translations in %USERPROFILE%\\.dsh\\chat-toolbox\\slash-zh.json (key: skill name, or skill:name / command:name; value: the Chinese description).',
  ...slashSettingsEn,
  ...chatZhSettingsEn,
  sectionLimits: 'Limits',
  maxMessages: 'Message snapshots to keep',
  maxMessagesHint: 'Keep file snapshots for this many most recent messages ({min}–{max}). Older messages can still be recalled, but their file changes are not restored.',
  maxRedo: 'Undo-recall entries to keep',
  maxRedoHint: 'Keep undo data for this many most recent recalls ({min}–{max}).',
  maxAgeDays: 'Maximum age (days)',
  maxAgeDaysHint: 'Snapshots and undo data older than this are removed ({min}–{max}; 0 disables age-based cleanup).',
  pruneOnLimit: 'Clean up when limits are exceeded',
  pruneOnLimitHint: 'Checked whenever a new message starts and on every recall.',
  pruneOnStartup: 'Clean up on startup',
  pruneOnStartupHint: 'Runs once when the plugin loads, including DSH start and plugin reloads.',
  pruneIntervalMinutes: 'Periodic cleanup interval (minutes)',
  pruneIntervalMinutesHint: 'Clean up every this many minutes ({min}–{max}; 0 disables).',
  persist: 'Save to disk',
  persistHint: 'Keeps restore data across plugin reloads and DSH restarts. Turning it off deletes the state file and keeps data in memory only.',
  on: 'on',
  off: 'off',
  notInteger: 'Enter a whole number',
  outOfRange: 'Enter a whole number from {min} to {max}',
  save: 'Save',
  reset: 'Restore defaults',
  saved: 'Saved. Applies at the next cleanup trigger',
  saveFailed: 'Could not save',
  loading: 'Reading settings…',
  readOnly: 'The settings document is not writable.',
  unavailable: 'Chat toolbox settings are unavailable.',
  invalidStored: 'Some stored settings were invalid and are shown with their defaults',
  summary: '{messages} snapshots · {redo} undo · bar {bar}',
}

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
  for (const key of TOOL_KEYS) draft[key] = settings[key] !== false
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
  for (const key of TOOL_KEYS) value[key] = draft[key] !== false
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
  const view = { ...stored, ...tools }
  const storedKey = JSON.stringify(view)
  const [draft, setDraft] = useState(() => toDraft(view))
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState(undefined)
  const [error, setError] = useState(undefined)
  const [activeTab, setActiveTab] = useState(0)
  const tabRefs = useRef([])
  const panelsRef = useRef(null)

  // Follow external changes until the user starts editing.
  useEffect(() => { if (!dirty) setDraft(toDraft(view)) }, [storedKey, dirty])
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
  const update = (key, value) => { setDraft(current => ({ ...current, [key]: value })); setDirty(true); setError(undefined); setNotice(undefined) }

  const write = async (value) => {
    if (busy) return
    setBusy(true)
    try {
      const ops = [...INTEGER_KEYS, ...BOOLEAN_KEYS, ...TOOL_KEYS].map(key => ({ op: 'set', path: [key], value: value[key] }))
      const accepted = await form.mutate(ops)
      if (!accepted) { setError(t('saveFailed')); return }
      setDirty(false)
      setDraft(toDraft(value))
      setNotice(t('saved'))
      // React at once in this client instead of waiting for the Host poll cycle.
      setSlashLive(value.slashMenuZh !== false, getSlashLive().dict)
    } catch {
      setError(t('saveFailed'))
    } finally {
      setBusy(false)
    }
  }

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

  const toolCard = key => h(SettingsCard, {
    key,
    title: t(key),
    hint: t(`${key}Hint`),
    titleId: `dsh-mr-${key}-card-title`,
    hintId: `dsh-mr-${key}-card-hint`,
    controlId: `dsh-mr-${key}`,
    control: h(Switch, {
      inputId: `dsh-mr-${key}`,
      checked: draft[key] !== false,
      disabled,
      onChange: value => update(key, value),
      labelledBy: `dsh-mr-${key}-card-title`,
      describedById: `dsh-mr-${key}-card-hint`,
    }),
  })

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
        toolCard('sidebarActivityBar'),
        h(SlashDictionarySection, {
          key: 'slash',
          slashTools,
          t,
          checked: draft.slashMenuZh !== false,
          disabled,
          onChange: value => update('slashMenuZh', value),
        }),
        h(ChatZhSection, { key: 'chatZh', form, t })),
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
          : h('span', { className: 'dsh-mr-footer-status' }, t('saveScopeHint')),
      h('div', { className: 'dsh-mr-footer-actions' },
        h('button', {
          type: 'button', className: 'dsh-mr-btn', disabled,
          onClick: () => write({ ...RETENTION_DEFAULTS, ...toolState({}) }),
        }, t('reset')),
        h('button', {
          type: 'button', className: 'dsh-mr-btn dsh-mr-btn-primary',
          disabled: disabled || !dirty || !validation.ok, onClick: () => write(validation.value),
        }, t('save')))))
}

/** Open a settings section through the shell's store action on the sidebar slot. */
export function openSettingsSection(ctx, sectionId = SETTINGS_SECTION_ID) {
  for (const entry of ctx.slots.entries?.('sidebar.settings') ?? []) {
    for (const store of [entry?.store, entry?.options?.store]) {
      if (!store) continue
      const candidates = [store]
      try { if (typeof store.create === 'function') candidates.unshift(store.create()) } catch {}
      for (const instance of candidates) {
        const action = instance?.actions?.openSection
        if (typeof action === 'function') { action(sectionId); return true }
      }
    }
  }
  throw new Error('Settings navigation is unavailable')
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
