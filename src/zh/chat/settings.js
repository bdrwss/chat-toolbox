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
 * re-renders synchronously), matching the slash-menu toggle's behaviour. When the
 * Host reports that no translator service is mounted, the section says so: the
 * dictionary still applies, but free text stays in English until the service is
 * enabled.
 */
import React, { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { Details, iconButton, Notice, Segmented, SettingsCard, SettingsRow, Switch } from '../../shared/settings-ui.js'
import { getChatZhLive, setChatZhLive, subscribeChatZh } from './live.js'
import { readLive } from '../../config/retention-settings.js'
import { normalizeChatZhTarget } from './target.js'

const h = React.createElement

/** Config fields this section owns. */
export const CHAT_ZH_SETTINGS_KEYS = Object.freeze(['chatZh', 'chatZhMode', 'chatZhTarget'])

export { chatZhSettingsZh, chatZhSettingsEn } from '../../locale/toolbox.js'

/**
 * Normalize the three config fields into the shape the section edits. The target
 * is trimmed but not validated here, so an invalid saved value stays visible in
 * the field until the user corrects it.
 * @param {Record<string, unknown>} rawConfig
 */
export function chatZhConfigOf(rawConfig) {
  const enabled = readLive(rawConfig?.chatZh) !== false
  const mode = readLive(rawConfig?.chatZhMode) === 'zh' ? 'zh' : 'bilingual'
  const rawTarget = readLive(rawConfig?.chatZhTarget)
  const target = typeof rawTarget === 'string' && rawTarget.trim() !== '' ? rawTarget.trim() : 'zh-CN'
  return { enabled, mode, target }
}

/**
 * The Chinese-layer card inside the settings page's Tools tab: the page-owned
 * toggle in the header and the three-field draft with its own Save.
 * @param {{ form: object, t: (key: string) => string }} props
 */
export function ChatZhSection({ form, t, suspended = false }) {
  const subscribe = useCallback(listener => form.subscribe(listener), [form])
  const read = useCallback(() => form.getSnapshot(), [form])
  const snapshot = useSyncExternalStore(subscribe, read, read)
  const live = useSyncExternalStore(subscribeChatZh, getChatZhLive, getChatZhLive)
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
    // A success notice fades; a failure stays until the user changes something.
    if (notice === undefined || notice.kind !== 'status') return undefined
    const timer = setTimeout(() => setNotice(undefined), 2000)
    return () => clearTimeout(timer)
  }, [notice])

  if (snapshot?.value === undefined && snapshot?.status !== 'ready') {
    return h(SettingsCard, {
      title: t('chatZh'),
      hint: snapshot?.status === 'error' ? t('unavailable') : t('loading'),
      titleId: 'dsh-mr-chatZh-card-title',
      hintId: 'dsh-mr-chatZh-card-hint',
    })
  }

  const disabled = suspended || busy || snapshot?.writable === false
  const target = draft.target.trim() === '' ? 'zh-CN' : draft.target.trim()
  const targetValid = normalizeChatZhTarget(target) !== null
  const update = (patch) => {
    setDraft(current => ({ ...current, ...patch }))
    setDirty(true)
    setNotice(undefined)
  }

  const save = async () => {
    if (busy || !targetValid) return
    setBusy(true)
    try {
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
        ready: true,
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

  return h(SettingsCard, {
    title: t('chatZh'),
    hint: t('chatZhShort'),
    titleId: 'dsh-mr-chatZh-card-title',
    hintId: 'dsh-mr-chatZh-card-hint',
    controlId: 'dsh-mr-chatZh',
    control: h(Switch, {
      inputId: 'dsh-mr-chatZh',
      checked: draft.enabled,
      disabled,
      onChange: enabled => update({ enabled }),
      labelledBy: 'dsh-mr-chatZh-card-title',
      describedById: 'dsh-mr-chatZh-card-hint',
    }),
  },
  h(SettingsRow, {
    className: 'dsh-mr-row-segment',
    title: t('chatZhMode'),
    titleId: 'dsh-mr-chatZhMode-title',
    titleIsLabel: false,
    control: h(Segmented, {
      name: 'dsh-mr-chatZhMode',
      value: draft.mode,
      disabled,
      labelledBy: 'dsh-mr-chatZhMode-title',
      onChange: mode => update({ mode }),
      options: [
        { id: 'dsh-mr-chatZhMode-bilingual', value: 'bilingual', label: t('chatZhModeBilingual') },
        { id: 'dsh-mr-chatZhMode-zh', value: 'zh', label: t('chatZhModeZh') },
      ],
    }),
  }),
  h(SettingsRow, {
    className: 'dsh-mr-row-input',
    title: t('chatZhTarget'),
    hint: t('chatZhTargetHint'),
    titleId: 'dsh-mr-chatZhTarget-title',
    hintId: 'dsh-mr-chatZhTarget-hint',
    error: targetValid ? undefined : t('chatZhTargetInvalid'),
    errorId: 'dsh-mr-chatZhTarget-error',
    controlId: 'dsh-mr-chatZhTarget',
    control: h('input', {
      id: 'dsh-mr-chatZhTarget',
      className: 'dsh-mr-input dsh-mr-input-text',
      type: 'text',
      value: draft.target,
      disabled,
      'aria-invalid': targetValid ? undefined : true,
      'aria-describedby': targetValid
        ? 'dsh-mr-chatZhTarget-hint'
        : 'dsh-mr-chatZhTarget-hint dsh-mr-chatZhTarget-error',
      onChange: event => update({ target: event.target.value }),
    }),
  }),
  h(Details, { summary: t('chatZhDictDetails') },
    h('p', { className: 'dsh-mr-details-text' }, t('chatZhHint')),
    h('p', { className: 'dsh-mr-details-text' }, t('chatZhDictHint'))),
  !suspended && live.translator === false ? h(Notice, { kind: 'warn' }, t(snapshot.value?.translatorMode === 'dictionary' ? 'dictionaryOnly' : 'chatZhNoTranslator')) : null,
  h('div', { className: 'dsh-mr-card-actions' },
    h('span', { className: 'dsh-mr-footer-status' }, t('chatZhScope')),
    iconButton('reset', t('reset'), { disabled, onClick: () => update({ enabled: true, mode: 'bilingual', target: 'zh-CN' }) }),
    iconButton(busy ? 'busy' : 'save', t('chatZhSave'), {
      disabled: disabled || !dirty || !targetValid, onClick: () => { void save() },
    })),
  notice ? h(Notice, { kind: notice.kind === 'error' ? 'error' : 'status' }, notice.text) : null)
}
