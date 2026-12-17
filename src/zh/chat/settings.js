/**
 * Settings-page section for the conversation-row display layer.
 *
 * The master switch, display mode and target language form one explicit draft;
 * nothing is sent until Save. The Host dictionary and translator status are
 * live, while translation failures are summarized without source text.
 */
import React, { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { Details, iconButton, Notice, Segmented, SettingsCard, SettingsRow, Switch } from '../../shared/settings-ui.js'
import {
  getChatZhActivity, getChatZhLive, resetChatZhActivity, setChatZhLive, subscribeChatZh,
} from './live.js'
import { readLive } from '../../config/retention-settings.js'
import { normalizeChatZhTarget } from './target.js'

const h = React.createElement

function format(text, values) {
  return String(text).replace(/\{(\w+)\}/g, (match, key) => values[key] === undefined ? match : String(values[key]))
}

/** Config fields this section owns. */
export const CHAT_ZH_SETTINGS_KEYS = Object.freeze(['chatZh', 'chatZhMode', 'chatZhTarget'])

export { chatZhSettingsZh, chatZhSettingsEn } from '../../locale/toolbox.js'

/** Normalize the three config fields into the shape the section edits. */
export function chatZhConfigOf(rawConfig) {
  const enabled = readLive(rawConfig?.chatZh) !== false
  const mode = readLive(rawConfig?.chatZhMode) === 'zh' ? 'zh' : 'bilingual'
  const rawTarget = readLive(rawConfig?.chatZhTarget)
  const target = typeof rawTarget === 'string' && rawTarget.trim() !== '' ? rawTarget.trim() : 'zh-CN'
  return { enabled, mode, target }
}

/**
 * The Chinese-layer card inside the Tools tab.
 * @param {{ form: object, t: (key: string) => string }} props
 */
export function ChatZhSection({ form, t, suspended = false, onDirtyChange, discardToken = 0 }) {
  const subscribe = useCallback(listener => form.subscribe(listener), [form])
  const read = useCallback(() => form.getSnapshot(), [form])
  const snapshot = useSyncExternalStore(subscribe, read, read)
  const live = useSyncExternalStore(subscribeChatZh, getChatZhLive, getChatZhLive)
  const activity = useSyncExternalStore(subscribeChatZh, getChatZhActivity, getChatZhActivity)
  const stored = chatZhConfigOf(snapshot?.value ?? {})
  const storedKey = JSON.stringify(stored)
  const [draft, setDraft] = useState(stored)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState(undefined)
  const changed = JSON.stringify(draft) !== storedKey

  useEffect(() => {
    if (!changed) setDraft(stored)
    // storedKey is the serialized form snapshot; stored itself is fresh each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storedKey, changed])
  useEffect(() => {
    onDirtyChange?.(changed)
    return () => onDirtyChange?.(false)
  }, [changed, onDirtyChange])
  useEffect(() => {
    if (discardToken > 0) {
      setDraft(stored)
      setNotice(undefined)
    }
    // A token is an explicit command; stored changes are handled above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [discardToken])
  useEffect(() => {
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

  const disabled = suspended || saving || snapshot?.writable === false
  const target = draft.target.trim() === '' ? 'zh-CN' : draft.target.trim()
  const targetValid = normalizeChatZhTarget(target) !== null
  const targetChinese = /^(?:zh|cmn|yue)(?:[-_]|$)/i.test(target)
  const dictionaryActive = live.translatorMode === 'dictionary' || snapshot.value?.translatorMode === 'dictionary'
  const update = patch => {
    setDraft(current => ({ ...current, ...patch }))
    setNotice(undefined)
  }
  const discard = () => {
    setDraft(stored)
    setNotice(undefined)
  }

  const save = async () => {
    if (saving || !targetValid || !changed) return
    setSaving(true)
    setNotice(undefined)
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
      setSaving(false)
    }
  }

  return h(SettingsCard, {
    title: t('chatZh'),
    hint: t('chatZhScopeHint'),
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
    warning: targetValid && !targetChinese ? t('chatZhTargetMixed') : undefined,
    error: !targetValid ? t('chatZhTargetInvalid') : undefined,
    errorId: 'dsh-mr-chatZhTarget-error',
    warningId: 'dsh-mr-chatZhTarget-mixed',
    controlId: 'dsh-mr-chatZhTarget',
    control: h('input', {
      id: 'dsh-mr-chatZhTarget',
      className: 'dsh-mr-input dsh-mr-input-text',
      type: 'text',
      value: draft.target,
      disabled,
      'aria-invalid': !targetValid || undefined,
      'aria-describedby': targetValid
        ? `dsh-mr-chatZhTarget-hint${targetChinese ? '' : ' dsh-mr-chatZhTarget-mixed'}`
        : 'dsh-mr-chatZhTarget-hint dsh-mr-chatZhTarget-error',
      onChange: event => update({ target: event.target.value }),
    }),
  }),
  h(Details, { summary: t('chatZhDictDetails') },
    h('p', { className: 'dsh-mr-details-text' }, t('chatZhHint')),
    h('p', { className: 'dsh-mr-details-text' }, t('chatZhDictHint'))),
  !suspended && live.translator === false ? h(Notice, { kind: 'warn' },
    t(dictionaryActive ? 'chatZhDictionaryActive' : 'chatZhNoTranslator')) : null,
  activity.failed > 0 || activity.skipped > 0 ? h('div', { className: 'dsh-mr-notice-row' },
    h(Notice, { kind: activity.phase === 'paused' ? 'warn' : 'error' },
      format(t('chatZhActivity'), {
        failed: activity.failed,
        skipped: activity.skipped,
        error: t(`chatZhError.${activity.error ?? 'failed'}`),
      })),
    iconButton('refresh', t('chatZhRetry'), { disabled: suspended, onClick: () => resetChatZhActivity() })) : null,
  h('div', { className: 'dsh-mr-card-actions' },
    h('span', { className: changed ? 'dsh-mr-footer-status dsh-mr-dirty' : 'dsh-mr-footer-status' },
      changed ? t('chatZhUnsaved') : t('chatZhScope')),
    h('span', { className: 'dsh-mr-card-buttons' },
      iconButton('reset', t('chatZhDiscard'), { disabled: disabled || !changed, onClick: discard }),
      iconButton(saving ? 'busy' : 'save', t('chatZhSave'), {
        disabled: disabled || !changed || !targetValid,
        onClick: () => { void save() },
      }))),
  notice ? h(Notice, { kind: notice.kind === 'error' ? 'error' : 'status' }, notice.text) : null)
}
