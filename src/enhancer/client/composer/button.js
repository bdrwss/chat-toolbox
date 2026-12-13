import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { useConfig } from '../settings/hooks.js'
import {
  applyEnhancedDraft, canRestoreEnhancement, canUndoEnhancement, createEnhancedSnapshot,
  enhancementBlockReason, enhancementErrorKey, hasDraftText, restoreOriginalDraft,
} from '../../workflow.js'
import { describeContextNotes } from './notes.js'
import { copyFailureCode, enhancementFailureDetail } from './error-detail.js'
import { prepareEnhancement } from './run-enhancement.js'
import { createRulePickerController, currentRuleSelection, useRulePicker } from './rule-picker.js'
import { RulePicker } from './rule-picker-view.js'
import { SpinnerIcon, SparkleIcon, UndoIcon } from '../icons.js'
import { Tooltip } from './tooltip.js'
import { Toast } from './toast.js'

const h = React.createElement

function runMatchesCurrentInput(run, current) {
  return current.sessionId === run.sessionId
    && current.input.draft === run.originalDraft
    && current.input.draftRev === run.draftRev
    && enhancementBlockReason(current.input, current.removed) === null
}

/**
 * The sparkle button in the composer tool row. Enhances the draft without
 * sending it, shows inline progress, supports cancellation, inline undo, a
 * right-click deep link into profile settings, success/error toasts, and the
 * composer images that ride the request for context.
 */
export function EnhancePromptButton({ sessionId, useSession, useInput, inputActions, enhance, profileForm, useContextMenu, t, collectImages, collectDocuments, rulePicker, enhanceShortcut }) {
  const input = useInput(state => state)
  const profileSnapshot = useConfig(profileForm)
  // Leave undefined while settings are still loading so right-click does not
  // prematurely force the default profile before the active custom profile loads.
  const profileId = typeof profileSnapshot.value?.activeProfile === 'string' && profileSnapshot.value.activeProfile !== ''
    ? profileSnapshot.value.activeProfile
    : undefined
  const localRulePicker = useRef(null)
  if (rulePicker === undefined && localRulePicker.current === null) localRulePicker.current = createRulePickerController()
  const picker = rulePicker ?? localRulePicker.current
  const pickerState = useRulePicker(picker)
  const { getTriggerProps } = useContextMenu()
  // The sparkle has nothing to enhance while the draft has no text; keep it out of the composer row.
  const visible = hasDraftText(input)
  const removed = useSession(state => state.removed) ?? false
  const [busy, setBusy] = useState(false)
  const [undoState, setUndoState] = useState(null)
  const [toast, setToast] = useState(null)
  const [toastPaused, setToastPaused] = useState(false)
  const [tooltip, setTooltip] = useState(null)
  const runRef = useRef(null)
  const buttonRef = useRef(null)
  const ownerAnchorRef = useRef(null)
  const latest = useRef(null)
  const tooltipId = useId()
  const tooltipTimer = useRef(null)
  latest.current = { input, inputActions, sessionId, removed, profileId, visible, busy }

  useEffect(() => picker.registerOwner(sessionId, () => {
    if (removed) return false
    const node = ownerAnchorRef.current
    if (node !== null && typeof node.getBoundingClientRect === 'function') {
      const rect = node.getBoundingClientRect()
      return rect.width > 0 && rect.height > 0
    }
    return true
  }), [picker, sessionId, removed])

  const shortcutEnabled = profileSnapshot.value?.enhanceShortcutEnabled !== false
  const shortcutStateRef = useRef({})
  const shortcutActionsRef = useRef(null)
  shortcutActionsRef.current = {
    cancel: () => cancelEnhancement(),
    undo: () => undoEnhancement(),
    enhance: () => void runEnhancement(),
  }
  useEffect(() => {
    if (enhanceShortcut === undefined) return undefined
    return enhanceShortcut.register(sessionId, {
      available() {
        const state = shortcutStateRef.current
        if (state.removed || !state.shortcutEnabled) return false
        const node = ownerAnchorRef.current
        if (node !== null && typeof node.getBoundingClientRect === 'function') {
          const rect = node.getBoundingClientRect()
          if (rect.width <= 0 || rect.height <= 0) return false
        }
        return state.busy || (state.visible && enhancementBlockReason(state.input, state.removed) === null)
      },
      trigger() {
        const state = shortcutStateRef.current
        if (state.busy) shortcutActionsRef.current.cancel()
        else if (state.undoAvailable) shortcutActionsRef.current.undo()
        else shortcutActionsRef.current.enhance()
      },
    })
  }, [enhanceShortcut, sessionId])

  const ruleSelection = useMemo(() => currentRuleSelection(profileSnapshot.value, t), [profileSnapshot.value, profileId, t])
  const ruleBadgeVisible = profileSnapshot.value?.ruleBadgeVisible !== false
  const ruleOpen = pickerState.open && pickerState.owner === sessionId

  const closeToast = useCallback(() => {
    setToast(null)
    setToastPaused(false)
  }, [])
  const setToastPausedCallback = useCallback(value => { setToastPaused(value) }, [])
  const showError = (text, error) => {
    setToastPaused(false)
    setToast({
      kind: 'error',
      text,
      sessionId: latest.current.sessionId,
      ...(error === undefined ? {} : { detail: enhancementFailureDetail(error, text, t) }),
    })
  }
  const showSuccess = text => {
    setToastPaused(false)
    setToast({ kind: 'success', text, sessionId: latest.current.sessionId })
  }
  const showInfo = text => {
    setToastPaused(false)
    setToast({ kind: 'info', text, sessionId: latest.current.sessionId })
  }

  useEffect(() => {
    setUndoState(null)
    setToast(null)
    setToastPaused(false)
    setTooltip(null)
  }, [sessionId])

  useEffect(() => {
    if (undoState === null || canUndoEnhancement(undoState, input, sessionId, removed)) return
    setUndoState(current => current === undoState ? null : current)
  }, [sessionId, input.draft, input.phase, input.claim, input.occurrences, removed, undoState])

  useEffect(() => {
    const active = runRef.current
    if (active === null || active.applying === true) return
    if (runMatchesCurrentInput(active, latest.current)) return
    runRef.current = null
    active.controller.abort()
    setBusy(false)
  }, [sessionId, input.draft, input.draftRev, input.phase, input.claim, input.occurrences, removed])

  useEffect(() => {
    if (!visible) setTooltip(null)
  }, [visible])

  useEffect(() => () => {
    runRef.current?.controller.abort()
    runRef.current = null
  }, [])

  const reason = busy ? null : enhancementBlockReason(input, removed)
  const undoAvailable = !busy && canUndoEnhancement(undoState, input, sessionId, removed)
  shortcutStateRef.current = { busy, visible, input, removed, shortcutEnabled, undoAvailable }
  const label = busy ? t('cancel') : undoAvailable ? t('undo') : reason === null ? t('enhance') : t(reason)
  const unavailable = !busy && !undoAvailable && reason !== null

  const cancelEnhancement = () => {
    const active = runRef.current
    if (active === null || active.applying === true) return
    // Invalidate the run before aborting so its rejection cannot surface as a failure.
    runRef.current = null
    active.controller.abort()
    setBusy(false)
    showInfo(t('cancelled'))
  }

  const runEnhancement = async () => {
    if (runRef.current !== null || reason !== null) return
    const controller = new AbortController()
    const run = { controller, sessionId, originalDraft: input.draft, draftRev: input.draftRev }
    const stillCurrent = () => {
      if (runRef.current !== run) return false
      if (runMatchesCurrentInput(run, latest.current)) return true
      controller.abort()
      return false
    }
    runRef.current = run
    setUndoState(null)
    setToast(null)
    setToastPaused(false)
    setBusy(true)
    try {
      const { prepared, request } = await prepareEnhancement({
        input, profileSnapshot, collectImages, collectDocuments, signal: controller.signal,
      })
      if (prepared === undefined || !stillCurrent()) return
      const result = await enhance({ sessionId, ...request }, controller.signal)
      if (!stillCurrent()) return
      const current = latest.current
      if (!result.ok) {
        const error = result.error
        showError(t(enhancementErrorKey(error)), error)
        return
      }
      if (result.value.text === prepared.prompt) {
        showInfo(t('noRewrite'))
        return
      }
      const enhancedSnapshot = createEnhancedSnapshot(prepared, result.value.text)
      if (enhancedSnapshot === null) {
        showError(t('error.structure-mismatch'))
        return
      }
      // The programmatic replacement changes draft/draftRev; it is not a user edit racing the request.
      run.applying = true
      if (!applyEnhancedDraft(current.inputActions, current.input, prepared, result.value.text)) {
        showError(t('conflict'))
        return
      }
      setUndoState({ sessionId, original: prepared.original, enhanced: enhancedSnapshot })
      const summary = describeContextNotes(t, result.value.notes)
      showSuccess(summary === '' ? t('applied') : t('contextApplied', { applied: t('applied'), notes: summary }))
    } catch (error) {
      if (runRef.current !== run) return
      if (!runMatchesCurrentInput(run, latest.current)) {
        runRef.current = null
        setBusy(false)
        return
      }
      showError(t('error.failed'), error)
    } finally {
      if (runRef.current === run) {
        runRef.current = null
        setBusy(false)
      }
    }
  }

  const undoEnhancement = () => {
    if (undoState === null || busy) return
    const undo = undoState
    const current = latest.current
    if (!canRestoreEnhancement(current.sessionId, undo.sessionId)) {
      setUndoState(null)
      return
    }
    if (!canUndoEnhancement(undo, current.input, current.sessionId, current.removed)
      || !restoreOriginalDraft(current.inputActions, current.input, undo.original, undo.enhanced)) {
      setUndoState(null)
      showError(t('conflict'))
      return
    }
    setUndoState(null)
    // The success toast promised an undo entry that no longer exists.
    setToast(current => (current?.kind === 'success' ? null : current))
    setToastPaused(false)
    // Pointer undo keeps editor focus; keyboard activation already leaves focus on this button.
  }

  const clearTooltipTimer = () => {
    if (tooltipTimer.current !== null) {
      clearTimeout(tooltipTimer.current)
      tooltipTimer.current = null
    }
  }
  const showTooltip = (event, immediate = false) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const show = () => {
      setTooltip({ left: rect.left + rect.width / 2, top: rect.top - 8, bottom: rect.bottom })
    }
    clearTooltipTimer()
    if (immediate) show()
    else tooltipTimer.current = setTimeout(show, 400)
  }
  const hideTooltip = () => {
    clearTooltipTimer()
    setTooltip(null)
  }
  useEffect(() => () => { clearTooltipTimer() }, [])
  // A stale tooltip must not survive scrolling or resizing under the anchor.
  useEffect(() => {
    if (tooltip === null) return undefined
    const hide = () => { setTooltip(null) }
    window.addEventListener('scroll', hide, true)
    window.addEventListener('resize', hide)
    return () => {
      window.removeEventListener('scroll', hide, true)
      window.removeEventListener('resize', hide)
    }
  }, [tooltip])
  // Resolve at gesture time so switching profiles cannot leave a stale deep link.
  const contextMenuProps = getTriggerProps(() => ({
    kind: 'prompt-enhancer.button',
    value: { profileId: latest.current.profileId },
  }))

  const buttonClass = 'dsh-pe-button'
    + (busy ? ' dsh-pe-button--busy' : '')
    + (undoAvailable ? ' dsh-pe-button--undo' : '')

  const openRulePicker = event => {
    event?.preventDefault?.()
    event?.stopPropagation?.()
    if (busy) return
    const rect = event?.currentTarget?.getBoundingClientRect?.()
    picker.toggle(sessionId, rect === undefined ? null : {
      left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom,
    })
  }

  const button = visible
    ? h('button', {
      ...contextMenuProps,
      ref: buttonRef,
      type: 'button',
      className: buttonClass,
      'aria-label': label,
      'aria-describedby': tooltip === null ? undefined : tooltipId,
      'aria-busy': busy,
      'aria-disabled': unavailable,
      onClick: () => {
        if (busy) cancelEnhancement()
        else if (undoAvailable) undoEnhancement()
        else if (reason !== null) showError(t(reason))
        else void runEnhancement()
      },
      onMouseDown: event => { if (event.button === 0) event.preventDefault() },
      onMouseEnter: event => { showTooltip(event) },
      onMouseLeave: hideTooltip,
      onFocus: event => { showTooltip(event, true) },
      onBlur: hideTooltip,
    }, h('span', { className: busy ? 'dsh-pe-spinner' : undefined, style: { display: 'inline-flex' } },
    h(busy ? SpinnerIcon : undoAvailable ? UndoIcon : SparkleIcon)))
    : null

  return h(React.Fragment, null,
    h('span', {
      ref: ownerAnchorRef,
      className: 'dsh-pe-owner-anchor',
      'data-session-id': sessionId,
      'aria-hidden': true,
    }),
    visible ? h('span', { className: 'dsh-pe-control' },
      button,
      ruleBadgeVisible ? h('button', {
        ...contextMenuProps,
        type: 'button',
        className: 'dsh-pe-rule-trigger' + (ruleOpen ? ' is-open' : ''),
        'data-dsh-pe-rule-trigger': 'true',
        'aria-label': t('switchRules'),
        'aria-haspopup': 'listbox',
        'aria-expanded': ruleOpen,
        title: ruleSelection.current?.name ?? t('switchRules'),
        disabled: busy,
        onClick: openRulePicker,
      }, ruleSelection.current?.badge ?? '?') : null) : null,
    visible ? h(Tooltip, { label, position: tooltip, id: tooltipId }) : null,
    ruleOpen ? h(RulePicker, { controller: picker, form: profileForm, state: pickerState, selection: ruleSelection, t }) : null,
    pickerState.shortcutConflict
      ? h('span', { className: 'dsh-pe-sr-only', role: 'status' }, t('shortcutConflict'))
      : null,
    h(Toast, {
      toast: toast?.sessionId === sessionId ? toast : null,
      paused: toastPaused,
      t,
      onCopyCode: code => {
        void copyFailureCode(code, globalThis.navigator?.clipboard).then(copied => {
          if (copied) showInfo(t('errorCodeCopied'))
          else showError(t('copyErrorCodeFailed'))
        }).catch(() => { showError(t('copyErrorCodeFailed')) })
      },
      onClose: closeToast,
      onPauseChange: setToastPausedCallback,
      // Short confirmations expire quickly; error messages stay readable longer.
      durationMs: toast?.kind === 'error' ? 7000 : 2000,
    }))
}
