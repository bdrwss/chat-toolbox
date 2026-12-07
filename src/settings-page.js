/**
 * Settings page for the chat toolbox: the optional sidebar activity bar plus
 * message snapshot / undo-recall retention and cleanup. A row in General
 * settings, a section in the settings sidebar, and a section icon. Values are
 * written through the plugin's config form, which persists them in the DSH
 * profile.
 */
import React, { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import {
  BOOLEAN_KEYS, INTEGER_KEYS, normalizeRetention, parseIntegerSetting, readLive, RETENTION_DEFAULTS, RETENTION_LIMITS,
} from './retention-settings.js'
import { getSlashLive, setSlashLive } from './client/slash/live.js'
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
  sidebarActivityBar: '侧边栏活动栏',
  sidebarActivityBarHint: '把展开的左侧栏改成 46px 图标导航栏，收起后仍然可见可用。',
  slashMenuZh: '斜杠菜单中文说明',
  slashMenuZhHint: '输入 / 时，把弹窗中技能与命令的说明文字显示为中文；名称与专有名词保持原文。未收录的条目保留英文，可在 %USERPROFILE%\\.dsh\\chat-toolbox\\slash-zh.json 中增补翻译（键为 技能名 或 skill:技能名 / command:命令名，值为中文说明）。',
  ...slashSettingsZh,
  ...chatZhSettingsZh,
  sectionLimits: '保留上限',
  sectionCleanup: '清理时机',
  sectionStorage: '存储',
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
  sidebarActivityBar: 'Sidebar activity bar',
  sidebarActivityBarHint: 'Turns the expanded left sidebar into a 46px icon column that stays visible and usable when the sidebar collapses.',
  slashMenuZh: 'Slash menu Chinese descriptions',
  slashMenuZhHint: 'Shows skill and command descriptions in the / popup in Chinese; names and proper nouns stay verbatim. Unlisted entries keep English; add translations in %USERPROFILE%\\.dsh\\chat-toolbox\\slash-zh.json (key: skill name, or skill:name / command:name; value: the Chinese description).',
  ...slashSettingsEn,
  ...chatZhSettingsEn,
  sectionLimits: 'Limits',
  sectionCleanup: 'Cleanup timing',
  sectionStorage: 'Storage',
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

function ChevronIcon() {
  return h('svg', { viewBox: '0 0 16 16', width: 14, height: 14, fill: 'none', 'aria-hidden': true },
    h('path', { d: 'm6 3 5 5-5 5', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' }))
}

/** Toolbox glyph (handle + body + seam + latch) for the settings section icon. */
export function ToolboxSectionIcon({ size = 16 }) {
  return h('svg', { viewBox: '0 0 16 16', width: size, height: size, fill: 'none', 'aria-hidden': true },
    h('path', { d: 'M6 5V4a1.5 1.5 0 0 1 1.5-1.5h1A1.5 1.5 0 0 1 10 4v1', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round' }),
    h('rect', { x: 2.5, y: 5, width: 11, height: 8, rx: 1.5, stroke: 'currentColor', strokeWidth: 1.4 }),
    h('path', { d: 'M2.5 8.5h11', stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round' }),
    h('rect', { x: 6.75, y: 7.25, width: 2.5, height: 2.5, rx: 0.5, stroke: 'currentColor', strokeWidth: 1.2 }))
}

const STYLES = `
.dsh-mr-settings-row{display:flex;flex-direction:column;width:100%;border-bottom:.5px solid var(--dsw-alias-border-l2)}
.dsh-mr-settings-link{display:flex;align-items:center;justify-content:space-between;gap:24px;width:100%;padding:16px 0;border:0;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;text-align:left;cursor:pointer;border-radius:8px;transition:background-color 100ms ease}
.dsh-mr-settings-link:hover{background:var(--dsw-alias-bg-layer-2)}
.dsh-mr-settings-link:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.dsh-mr-settings-text{display:flex;flex-direction:column;gap:4px;min-width:0}
.dsh-mr-settings-title{font-size:14px;line-height:20px}
.dsh-mr-settings-desc,.dsh-mr-hint{color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;margin:0}
.dsh-mr-settings-value{display:inline-flex;align-items:center;gap:6px;flex:none;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
.dsh-mr-settings-page{display:flex;flex-direction:column;gap:20px;width:100%;max-width:680px;color:var(--dsw-alias-label-primary)}
.dsh-mr-settings-page>p{margin:0;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px}
.dsh-mr-group{display:flex;flex-direction:column;gap:14px;padding-top:16px;border-top:.5px solid var(--dsw-alias-border-l2)}
.dsh-mr-group h3{margin:0;font-size:14px;line-height:20px;font-weight:600}
.dsh-mr-subgroup{display:flex;flex-direction:column;gap:8px;margin-left:22px;padding-left:12px;border-left:2px solid var(--dsw-alias-border-l2)}
.dsh-mr-subgroup-title{margin:0;font-size:13px;line-height:20px;font-weight:600}
.dsh-mr-field{display:flex;flex-direction:column;gap:6px}
.dsh-mr-field label{font-size:13px;line-height:20px}
.dsh-mr-input{width:160px;height:32px;padding:0 10px;border:.5px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-1,transparent);color:inherit;font:inherit;font-size:13px;transition:border-color 100ms ease}
.dsh-mr-input:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.dsh-mr-input[aria-invalid=true]{border-color:var(--dsw-alias-state-error,#dc2626)}
.dsh-mr-check{display:flex;align-items:flex-start;gap:8px;font-size:13px;line-height:20px;cursor:pointer}
.dsh-mr-check input{margin-top:3px}
.dsh-mr-error{color:var(--dsw-alias-state-error,#dc2626);font-size:12px;line-height:18px;margin:0}
.dsh-mr-actions{display:flex;gap:8px;align-items:center}
.dsh-mr-btn{height:32px;padding:0 14px;border-radius:8px;border:.5px solid var(--dsw-alias-border-l2);background:transparent;color:inherit;font:inherit;font-size:13px;cursor:pointer;transition:background-color 100ms ease,opacity 100ms ease}
.dsh-mr-btn:disabled{opacity:.5;cursor:default}
.dsh-mr-btn-primary{background:var(--dsw-alias-brand-primary);border-color:transparent;color:#fff}
.dsh-mr-notice{font-size:12px;line-height:18px;padding:8px 10px;border-radius:8px;background:var(--dsw-alias-bg-layer-2)}
.dsh-mr-notice-error{color:var(--dsw-alias-state-error,#dc2626)}
`

function Notice({ kind, children }) {
  if (!children) return null
  return h('div', { className: `dsh-mr-notice dsh-mr-notice-${kind}`, role: kind === 'error' ? 'alert' : 'status' }, children)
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
    h('style', null, STYLES),
    h('button', { type: 'button', className: 'dsh-mr-settings-link', onClick: () => { try { openPage() } catch {} } },
      h('span', { className: 'dsh-mr-settings-text' },
        h('span', { className: 'dsh-mr-settings-title' }, t('settingsRow')),
        h('span', { className: 'dsh-mr-settings-desc' }, t('settingsRowDescription'))),
      h('span', { className: 'dsh-mr-settings-value' }, value, h(ChevronIcon))))
}

function IntegerField({ id, label, hint, value, error, disabled, onChange, limits, t }) {
  const inputId = `dsh-mr-${id}`
  return h('div', { className: 'dsh-mr-field' },
    h('label', { htmlFor: inputId }, label),
    h('input', {
      id: inputId, className: 'dsh-mr-input', type: 'number', inputMode: 'numeric', step: 1,
      min: limits.min, max: limits.max, value, disabled,
      'aria-invalid': error ? true : undefined,
      onChange: event => onChange(event.target.value),
    }),
    error ? h('p', { className: 'dsh-mr-error' }, format(t(error), limits)) : null,
    h('p', { className: 'dsh-mr-hint' }, format(hint, limits)))
}

function CheckField({ id, label, hint, checked, disabled, onChange }) {
  return h('div', { className: 'dsh-mr-field' },
    h('label', { className: 'dsh-mr-check', htmlFor: `dsh-mr-${id}` },
      h('input', { id: `dsh-mr-${id}`, type: 'checkbox', checked, disabled, onChange: event => onChange(event.target.checked) }),
      h('span', null, label)),
    h('p', { className: 'dsh-mr-hint' }, hint))
}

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

  // Follow external changes until the user starts editing.
  useEffect(() => { if (!dirty) setDraft(toDraft(view)) }, [storedKey, dirty])
  useEffect(() => {
    if (notice === undefined) return undefined
    const timer = setTimeout(() => setNotice(undefined), 2000)
    return () => clearTimeout(timer)
  }, [notice])

  if (snapshot.value === undefined && snapshot.status !== 'ready') {
    return h('div', { className: 'dsh-mr-settings-page' }, h('style', null, STYLES),
      h('p', null, snapshot.status === 'error' ? t('unavailable') : t('loading')))
  }

  const writable = snapshot.writable !== false
  const validation = validateRetentionDraft(draft)
  const update = (key, value) => { setDraft(current => ({ ...current, [key]: value })); setDirty(true); setError(undefined) }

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
  const intField = key => h(IntegerField, {
    id: key, label: t(key), hint: t(`${key}Hint`), value: draft[key], error: validation.errors[key],
    disabled, onChange: value => update(key, value), limits: RETENTION_LIMITS[key], t,
  })
  const boolField = key => h(CheckField, {
    id: key, label: t(key), hint: t(`${key}Hint`), checked: draft[key] === true,
    disabled, onChange: value => update(key, value),
  })
  const toolField = key => h(CheckField, {
    key, id: key, label: t(key), hint: t(`${key}Hint`), checked: draft[key] !== false,
    disabled, onChange: value => update(key, value),
  })

  return h('div', { className: 'dsh-mr-settings-page' },
    h('style', null, STYLES),
    h('p', null, t('settingsDescription')),
    !writable ? h(Notice, { kind: 'error' }, t('readOnly')) : null,
    issues.length > 0 ? h(Notice, { kind: 'error' }, t('invalidStored')) : null,
    h('section', { className: 'dsh-mr-group' }, h('h3', null, t('sectionTools')),
      TOOL_KEYS.map(toolField),
      h(SlashDictionarySection, { slashTools, t }),
      h(ChatZhSection, { form, t })),
    h('section', { className: 'dsh-mr-group' }, h('h3', null, t('sectionLimits')),
      intField('maxMessages'), intField('maxRedo'), intField('maxAgeDays')),
    h('section', { className: 'dsh-mr-group' }, h('h3', null, t('sectionCleanup')),
      boolField('pruneOnLimit'), boolField('pruneOnStartup'), intField('pruneIntervalMinutes')),
    h('section', { className: 'dsh-mr-group' }, h('h3', null, t('sectionStorage')), boolField('persist')),
    h('div', { className: 'dsh-mr-actions' },
      h('button', {
        type: 'button', className: 'dsh-mr-btn dsh-mr-btn-primary',
        disabled: disabled || !dirty || !validation.ok, onClick: () => write(validation.value),
      }, t('save')),
      h('button', {
        type: 'button', className: 'dsh-mr-btn', disabled,
        onClick: () => write({ ...RETENTION_DEFAULTS, ...toolState({}) }),
      }, t('reset'))),
    h(Notice, { kind: 'error' }, error),
    h(Notice, { kind: 'status' }, notice))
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