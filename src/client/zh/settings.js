/**
 * Settings-page section for the conversation-area Chinese display layer.
 *
 * Three fields share one Save: the master toggle, the display mode (bilingual or
 * Chinese-only), and the language tag handed to the translator. The user
 * dictionary path is explained here but edited as a file — the Host reads
 * `%USERPROFILE%\.dsh\chat-toolbox\chat-zh.json` and merges it over the built-in
 * entries, so a missing file simply means "defaults only".
 *
 * Saving also updates the live client state immediately (the mounted guard
 * re-renders synchronously), matching the slash-menu toggle's behaviour.
 */
import React, { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { getChatZhLive, setChatZhLive } from './live.js'

const h = React.createElement

/** Config fields this section owns. */
export const CHAT_ZH_SETTINGS_KEYS = Object.freeze(['chatZh', 'chatZhMode', 'chatZhTarget'])

/** Chinese copy for the section. */
export const chatZhSettingsZh = {
  chatZh: '对话区英文中文化',
  chatZhHint: '把对话行里的英文实时显示为中文：思考折叠预览、工具调用、运行命令、行内报错、上下文来源。固定标识符走本地词典（零延迟、零请求），自由文本走机翻；原文保留（双语模式）。',
  chatZhEnabled: '启用对话区英文中文化',
  chatZhMode: '显示方式',
  chatZhModeBilingual: '双语（原文 + 中文）',
  chatZhModeZh: '仅中文（替换原文）',
  chatZhTarget: '目标语言',
  chatZhTargetHint: '传给翻译服务的语言标记，默认 zh-CN。',
  chatZhDictHint: '本地词典在 %USERPROFILE%\\.dsh\\chat-toolbox\\chat-zh.json（键为标识符，值为中文）；文件不存在时只用内置词条。',
  chatZhSave: '保存中文化设置',
  chatZhSaved: '已保存，对话区立即生效',
  chatZhSaveFailed: '保存失败',
  chatZhSaveHint: '若刚更新过插件：当前运行的插件 Host 还没加载这三项配置，重启 DSH（或重载插件）后再保存。',
}

/** English copy for the section. */
export const chatZhSettingsEn = {
  chatZh: 'Conversation Chinese layer',
  chatZhHint: 'Shows the English text of chat rows in Chinese, live: reasoning previews, tool calls, shell commands, row errors, and context producers. Fixed identifiers use a local dictionary (instant, no request); prose is machine-translated. In bilingual mode the original stays visible.',
  chatZhEnabled: 'Enable the conversation Chinese layer',
  chatZhMode: 'Display mode',
  chatZhModeBilingual: 'Bilingual (original + Chinese)',
  chatZhModeZh: 'Chinese only (replace the original)',
  chatZhTarget: 'Target language',
  chatZhTargetHint: 'Language tag handed to the translation service; defaults to zh-CN.',
  chatZhDictHint: 'The local dictionary is %USERPROFILE%\\.dsh\\chat-toolbox\\chat-zh.json (identifier to Chinese text). A missing file means built-in entries only.',
  chatZhSave: 'Save Chinese-layer settings',
  chatZhSaved: 'Saved; the conversation updates at once',
  chatZhSaveFailed: 'Could not save',
  chatZhSaveHint: 'If you just updated the plugin: the running Host has not loaded these three config fields yet — restart DSH (or reload the plugin), then save again.',
}

/** Read one config field, tolerating schemastery refs and plain values. */
function readValue(raw, fallback) {
  let value = raw
  if (value !== null && typeof value === 'object' && typeof value.get === 'function') {
    try { value = value.get() } catch { return fallback }
  }
  return value === undefined || value === null ? fallback : value
}

/**
 * Normalize the three config fields into the shape the section edits.
 * @param {Record<string, unknown>} rawConfig
 */
export function chatZhConfigOf(rawConfig) {
  const enabled = readValue(rawConfig?.chatZh, true) !== false
  const mode = readValue(rawConfig?.chatZhMode, 'bilingual') === 'zh' ? 'zh' : 'bilingual'
  const rawTarget = readValue(rawConfig?.chatZhTarget, 'zh-CN')
  const target = typeof rawTarget === 'string' && rawTarget.trim() !== '' ? rawTarget.trim() : 'zh-CN'
  return { enabled, mode, target }
}

function SectionNotice({ kind, children }) {
  if (!children) return null
  return h('div', { className: `dsh-mr-notice dsh-mr-notice-${kind}`, role: kind === 'error' ? 'alert' : 'status' }, children)
}

/**
 * The Chinese-layer sub-block inside the settings page's Tools group.
 * @param {{ form: object, t: (key: string) => string }} props
 */
export function ChatZhSection({ form, t }) {
  const subscribe = useCallback(listener => form.subscribe(listener), [form])
  const read = useCallback(() => form.getSnapshot(), [form])
  const snapshot = useSyncExternalStore(subscribe, read, read)
  const stored = chatZhConfigOf(snapshot?.value ?? {})
  const storedKey = JSON.stringify(stored)
  const [draft, setDraft] = useState(stored)
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState(undefined)

  useEffect(() => {
    if (!dirty) setDraft(stored)
  }, [storedKey, dirty])
  useEffect(() => {
    if (notice === undefined) return undefined
    const timer = setTimeout(() => setNotice(undefined), 2000)
    return () => clearTimeout(timer)
  }, [notice])

  if (snapshot?.value === undefined && snapshot?.status !== 'ready') {
    return h('div', { className: 'dsh-mr-subgroup' },
      h('p', { className: 'dsh-mr-subgroup-title' }, t('chatZh')),
      h('p', { className: 'dsh-mr-hint' }, snapshot?.status === 'error' ? t('unavailable') : t('loading')))
  }

  const disabled = busy || snapshot?.writable === false
  const update = (patch) => {
    setDraft(current => ({ ...current, ...patch }))
    setDirty(true)
    setNotice(undefined)
  }

  const save = async () => {
    if (busy) return
    setBusy(true)
    try {
      const target = draft.target.trim() === '' ? 'zh-CN' : draft.target.trim()
      const accepted = await form.mutate([
        { op: 'set', path: ['chatZh'], value: draft.enabled },
        { op: 'set', path: ['chatZhMode'], value: draft.mode },
        { op: 'set', path: ['chatZhTarget'], value: target },
      ])
      if (!accepted) {
        setNotice({ kind: 'error', text: `${t('chatZhSaveFailed')} — ${t('chatZhSaveHint')}` })
        return
      }
      setDirty(false)
      setDraft({ enabled: draft.enabled, mode: draft.mode, target })
      setChatZhLive({
        enabled: draft.enabled,
        mode: draft.mode,
        target,
        dict: getChatZhLive().dict,
      })
      setNotice({ kind: 'status', text: t('chatZhSaved') })
    } catch {
      setNotice({ kind: 'error', text: `${t('chatZhSaveFailed')} — ${t('chatZhSaveHint')}` })
    } finally {
      setBusy(false)
    }
  }

  return h('div', { className: 'dsh-mr-subgroup' },
    h('p', { className: 'dsh-mr-subgroup-title' }, t('chatZh')),
    h('p', { className: 'dsh-mr-hint' }, t('chatZhHint')),
    h('div', { className: 'dsh-mr-field' },
      h('label', { className: 'dsh-mr-check', htmlFor: 'dsh-mr-chatZh' },
        h('input', {
          id: 'dsh-mr-chatZh',
          type: 'checkbox',
          checked: draft.enabled,
          disabled,
          onChange: event => update({ enabled: event.target.checked }),
        }),
        h('span', null, t('chatZhEnabled')))),
    h('div', { className: 'dsh-mr-field' },
      h('span', { className: 'dsh-mr-field-label' }, t('chatZhMode')),
      h('label', { className: 'dsh-mr-check', htmlFor: 'dsh-mr-chatZhMode-bilingual' },
        h('input', {
          id: 'dsh-mr-chatZhMode-bilingual',
          type: 'radio',
          name: 'dsh-mr-chatZhMode',
          checked: draft.mode === 'bilingual',
          disabled,
          onChange: () => update({ mode: 'bilingual' }),
        }),
        h('span', null, t('chatZhModeBilingual'))),
      h('label', { className: 'dsh-mr-check', htmlFor: 'dsh-mr-chatZhMode-zh' },
        h('input', {
          id: 'dsh-mr-chatZhMode-zh',
          type: 'radio',
          name: 'dsh-mr-chatZhMode',
          checked: draft.mode === 'zh',
          disabled,
          onChange: () => update({ mode: 'zh' }),
        }),
        h('span', null, t('chatZhModeZh')))),
    h('div', { className: 'dsh-mr-field' },
      h('label', { htmlFor: 'dsh-mr-chatZhTarget' }, t('chatZhTarget')),
      h('input', {
        id: 'dsh-mr-chatZhTarget',
        className: 'dsh-mr-input',
        type: 'text',
        value: draft.target,
        disabled,
        onChange: event => update({ target: event.target.value }),
      }),
      h('p', { className: 'dsh-mr-hint' }, t('chatZhTargetHint'))),
    h('p', { className: 'dsh-mr-hint' }, t('chatZhDictHint')),
    h('div', { className: 'dsh-mr-actions' },
      h('button', {
        type: 'button',
        className: 'dsh-mr-btn',
        disabled: disabled || !dirty,
        onClick: () => { void save() },
      }, t('chatZhSave'))),
    notice ? h(SectionNotice, { kind: notice.kind }, notice.text) : null)
}