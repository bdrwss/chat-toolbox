import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { iconButton } from '../../../shared/settings-ui.js'
import { ContextToggle } from './components.js'

const h = React.createElement
const EMPTY_CATALOG = Object.freeze([])
const EMPTY_CONFIG = Object.freeze({ revision: '', status: 'loading' })
const MODIFIER_CODES = /^(Control|Alt|Shift|Meta)(Left|Right)$/u
const MODIFIER_ORDER = ['control', 'alt', 'shift', 'meta']
const ISSUE_KEYS = Object.freeze({
  reserved: 'shortcutIssueReserved',
  'unsupported-browser': 'shortcutIssueUnsupportedBrowser',
  'modifier-required': 'shortcutIssueModifierRequired',
  'unsupported-key': 'shortcutIssueUnsupportedKey',
})

export function useShortcutStore(store, fallback) {
  const subscribe = React.useCallback(listener => {
    try { return store?.subscribe?.(listener) ?? (() => {}) } catch { return () => {} }
  }, [store])
  const snapshot = React.useCallback(() => {
    try { return store?.getSnapshot?.() ?? fallback } catch { return fallback }
  }, [store, fallback])
  return useSyncExternalStore(subscribe, snapshot)
}

function eventModifiers(event) {
  const pressed = {
    control: event.ctrlKey === true,
    alt: event.altKey === true,
    shift: event.shiftKey === true,
    meta: event.metaKey === true,
  }
  return MODIFIER_ORDER.filter(modifier => pressed[modifier])
}

function conflictLabel(id, catalog) {
  return catalog.find(entry => entry.id === id)?.label ?? id
}

function resultMessage(result, catalog, t) {
  if (result?.status === 'conflict') {
    const commands = (result.conflicts ?? []).map(id => conflictLabel(id, catalog)).join(', ')
    if (commands !== '') return t('shortcutConflictSave', { commands })
    if (result.issue !== undefined && ISSUE_KEYS[result.issue] !== undefined) {
      return t(ISSUE_KEYS[result.issue])
    }
    return t('shortcutSaveFailed')
  }
  if (result?.status === 'stale') return t('shortcutSaveStale')
  if (result?.status === 'not-ready') return t('shortcutNotReady')
  return t('shortcutSaveFailed')
}

/**
 * One PromptCraft preference plus DSH-owned keycap and rebinding controls.
 *
 * The enable switch only gates this plugin's command resolver. Physical
 * bindings, conflict persistence and revision checks remain in DSH's shortcut
 * service, so this UI cannot drift from the host settings page.
 */
export function ShortcutPreference({
  commandId, shortcuts, t, inputId, titleId, hintId, title, hint,
  checked, disabled, onChange,
}) {
  const catalog = useShortcutStore(shortcuts?.catalog, EMPTY_CATALOG)
  const config = useShortcutStore(shortcuts?.config, EMPTY_CONFIG)
  const [recording, setRecording] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState(null)
  const mounted = useRef(true)
  const writing = useRef(false)
  const captureRef = useRef(null)
  const entry = catalog.find(candidate => candidate.id === commandId)
  const ready = config.status === 'ready'
  const keys = entry?.keys?.join('') ?? ''

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  const save = async operation => {
    if (writing.current) return
    writing.current = true
    setSaving(true)
    try {
      const result = await shortcuts.edit(operation, config.revision)
      if (!mounted.current) return
      if (result?.status === 'saved') {
        setMessage({ kind: 'ok', text: t('shortcutSaved') })
      } else {
        setMessage({ kind: 'error', text: resultMessage(result, catalog, t) })
      }
    } catch {
      if (mounted.current) setMessage({ kind: 'error', text: t('shortcutSaveFailed') })
    } finally {
      writing.current = false
      if (mounted.current) setSaving(false)
    }
  }

  // A conflict can arrive while recording. Use this render’s catalog and
  // revision without tearing down the active keyboard listener.
  captureRef.current = async binding => {
    let described
    try {
      described = shortcuts.describeBinding(binding)
    } catch {
      setMessage({ kind: 'error', text: t('shortcutIssueUnsupportedKey') })
      return
    }
    if (described.issue !== null && described.issue !== undefined) {
      setMessage({ kind: 'error', text: t(ISSUE_KEYS[described.issue] ?? 'shortcutSaveFailed') })
      return
    }
    const conflicts = (described.conflicts ?? []).filter(id => id !== commandId)
    if (conflicts.length > 0) {
      const commands = conflicts.map(id => conflictLabel(id, catalog)).join(', ')
      setMessage({ kind: 'error', text: t('shortcutConflictSave', { commands }) })
      return
    }
    setRecording(false)
    if (config.status !== 'ready') {
      setMessage({ kind: 'error', text: t(config.status === 'loading' ? 'shortcutNotReady' : 'shortcutSaveFailed') })
      return
    }
    await save({ type: 'set', id: commandId, binding })
  }

  useEffect(() => {
    if (!recording) return undefined
    const service = shortcuts
    setMessage(null)
    const native = Promise.resolve().then(() => service?.recording?.(true))
    native.catch(() => {
      if (mounted.current) setMessage({ kind: 'error', text: t('shortcutRecordingFailed') })
    })
    const onKeyDown = event => {
      if (event.isComposing === true) return
      if (event.key === 'Escape'
        && !event.ctrlKey && !event.altKey && !event.shiftKey && !event.metaKey) {
        event.preventDefault?.()
        event.stopPropagation?.()
        event.stopImmediatePropagation?.()
        setRecording(false)
        return
      }
      if (event.repeat === true || MODIFIER_CODES.test(event.code ?? '')) return
      event.preventDefault?.()
      event.stopPropagation?.()
      event.stopImmediatePropagation?.()
      void captureRef.current({ code: event.code, modifiers: eventModifiers(event) })
    }
    const doc = globalThis.document
    doc?.addEventListener?.('keydown', onKeyDown, true)
    return () => {
      doc?.removeEventListener?.('keydown', onKeyDown, true)
      void Promise.resolve().then(() => service?.recording?.(false)).catch(() => {})
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recording, commandId, shortcuts])

  const notReady = !ready || saving
  return h('div', { className: 'dsh-pe-shortcut-preference' },
    h(ContextToggle, {
      inputId, titleId, hintId, title, hint, checked, disabled, onChange,
    }),
    entry === undefined ? null : h('div', { className: 'dsh-pe-shortcut-binding' },
      h('span', {
        className: 'dsh-pe-shortcut-keys',
        'data-shortcut-command': commandId,
      }, keys === '' ? t('shortcutUnbound') : keys),
      iconButton(recording ? undefined : 'edit', recording ? t('shortcutRecording') : t('changeShortcut'), {
        id: `${inputId}-record`,
        disabled: !recording && notReady,
        className: 'dsh-pe-btn dsh-pe-shortcut-button',
        'aria-pressed': recording,
        onClick: () => {
          if (recording) setRecording(false)
          else { setMessage(null); setRecording(true) }
        },
      }),
      iconButton('reset', t('resetShortcut'), {
        id: `${inputId}-reset`,
        className: 'dsh-pe-btn dsh-pe-shortcut-button',
        disabled: notReady || recording,
        onClick: () => { void save({ type: 'reset', id: commandId }) },
      }),
      entry.binding === null ? null : iconButton('unlink', t('unbindShortcut'), {
        id: `${inputId}-unbind`,
        className: 'dsh-pe-btn dsh-pe-shortcut-button',
        disabled: notReady || recording,
        onClick: () => { void save({ type: 'set', id: commandId, binding: null }) },
      })),
    message === null ? null : h('p', {
      id: `${inputId}-message`,
      className: `dsh-pe-hint dsh-pe-shortcut-message${message.kind === 'error' ? ' dsh-pe-hint-warn' : ''}`,
      role: message.kind === 'error' ? 'alert' : 'status',
    }, message.text))
}
