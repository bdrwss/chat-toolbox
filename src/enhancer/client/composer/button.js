import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { canUndoEnhancement, enhancementBlockReason, hasDraftText, matchesEnhancementRun } from '../../workflow.js'
import { useConfig } from '../settings/hooks.js'
import { useShortcutStore } from '../settings/shortcut-controls.js'
import { ChangeReviewPanel } from './change-review.js'
import { copyFailureCode, enhancementFailureDetail } from './error-detail.js'
import { createRulePickerController, currentRuleSelection, useRulePicker } from './rule-picker.js'
import { createRewriteController, readRewriteInput } from './rewrite.js'
import { RULE_PICKER_SHORTCUT_COMMAND_ID } from './shortcuts.js'
import { ENHANCE_SHORTCUT_COMMAND_ID } from './enhance-shortcut.js'
import { RulePicker } from './rule-picker-view.js'
import { CloseIcon, SpinnerIcon, SparkleIcon, UndoIcon } from '../icons.js'
import { TooltipButton } from './tooltip.js'
import { Toast } from './toast.js'

const h = React.createElement
const EMPTY_CATALOG = Object.freeze([])

function withBinding(label, catalog, command, enabled) {
  const keys = enabled && catalog.find(entry => entry.id === command)?.keys
  return keys?.length ? label + '  ' + keys.join(keys.includes('+') ? '' : '+') : label
}

/** All entry points share a review and a single undo slot for this composer. */
export function EnhancePromptButton({
  sessionId, useSession, useInput, inputActions, enhance, profileForm, useContextMenu, t,
  collectImages, collectDocuments, rulePicker, enhanceShortcut, rewrite, shortcuts, openSettings,
}) {
  const input = useInput(state => state)
  const removed = useSession(state => state.removed) ?? false
  const profileSnapshot = useConfig(profileForm)
  const value = profileSnapshot.value
  const profileId = value?.activeProfile || undefined
  const latest = useRef(null)
  latest.current = { sessionId, input, removed, profileId, t, enhance, collectImages, collectDocuments }
  const controller = useMemo(() => rewrite ?? createRewriteController({
    profileForm,
    t: (...args) => latest.current.t(...args),
    enhance: (...args) => latest.current.enhance(...args),
    collectImages: (...args) => latest.current.collectImages?.(...args) ?? [],
    collectDocuments: (...args) => latest.current.collectDocuments?.(...args),
  }), [rewrite, profileForm])
  const { run, progress, review, undo } = useSyncExternalStore(controller.subscribe, () => controller.getSnapshot(sessionId))
  const picker = useMemo(() => rulePicker ?? createRulePickerController(), [rulePicker])
  const pickerState = useRulePicker(picker)
  const showControls = hasDraftText(input)
  const showBadge = showControls && value?.ruleBadgeVisible !== false
  const ownsPicker = pickerState.open && pickerState.owner === sessionId
  // Only a pointer-opened picker needs the corner badge. The shortcut works before typing.
  const lostAnchor = ownsPicker && pickerState.anchor !== null && !showBadge
  const ruleOpen = ownsPicker && !lostAnchor && !run
  const ruleSelection = useMemo(() => currentRuleSelection(value, t), [value, profileId, t])
  const badge = ruleSelection.current?.badge ?? '?'
  useLayoutEffect(() => {
    if (lostAnchor) picker.close()
  }, [lostAnchor, picker])
  const ownerAnchorRef = useRef(null)
  const [toast, setToast] = useState(null)
  const [toastPaused, setToastPaused] = useState(false)
  const closeToast = useCallback(() => { setToast(null); setToastPaused(false) }, [])
  const showNotice = useCallback((kind, text, error) => {
    if (latest.current.sessionId !== sessionId) return
    setToastPaused(false)
    setToast({
      kind, text, sessionId,
      ...(error === undefined ? {} : { detail: enhancementFailureDetail(error, text, latest.current.t) }),
    })
  }, [sessionId])
  useEffect(() => controller.bind(sessionId, showNotice), [controller, sessionId, showNotice])
  useEffect(() => { closeToast() }, [sessionId, closeToast])
  useEffect(() => {
    if (run && !run.applying && !matchesEnhancementRun(run.source, input, removed)) {
      controller.cancel(sessionId, 'conflict')
    }
    if (undo && !canUndoEnhancement(undo, input, sessionId, removed)) controller.clear(sessionId)
  }, [controller, sessionId, run, undo, input, input.draft, input.draftRev, input.claim, input.phase, input.occurrences, input.attachmentIds, removed])
  useEffect(() => {
    if (!run) return
    closeToast()
    if (picker.getSnapshot().owner === sessionId) picker.close()
  }, [run, closeToast, picker, sessionId])

  const parsed = readRewriteInput(input)
  const reason = enhancementBlockReason(input, removed) ?? (parsed ? enhancementBlockReason(parsed.input) : null)
  const undoAvailable = canUndoEnhancement(undo, input, sessionId, removed)
  const label = run ? t('cancel') : undoAvailable ? t('undo') : t(reason ?? 'enhance')
  const unavailable = !run && !undoAvailable && reason !== null
  const catalog = useShortcutStore(shortcuts?.catalog, EMPTY_CATALOG)
  const shortcutEnabled = value?.enhanceShortcutEnabled !== false
  const ruleHint = withBinding(t('switchRules'), catalog, RULE_PICKER_SHORTCUT_COMMAND_ID, value?.rulePickerShortcutEnabled !== false)
  const trigger = () => {
    if (run) controller.cancel(sessionId)
    else if (undoAvailable) {
      if (controller.undo(sessionId)) closeToast()
    } else if (!unavailable) {
      controller.start(sessionId, {
        state: { getSnapshot() {
          const current = latest.current
          return current.sessionId === sessionId ? { ...current.input, removed: current.removed } : null
        } },
        actions: inputActions,
      })
    }
  }
  const handlers = useRef(null)
  handlers.current = { trigger, unavailable, shortcutEnabled, run }
  const visible = useCallback(() => {
    const rect = ownerAnchorRef.current?.getBoundingClientRect?.()
    return !latest.current.removed && (!rect || (rect.width > 0 && rect.height > 0))
  }, [])
  // A mounted but hidden composer must not open a body-level dialog over another session.
  const [showReview, setShowReview] = useState(false)
  useLayoutEffect(() => {
    if (!review) { setShowReview(false); return }
    const syncVisibility = () => setShowReview(visible())
    syncVisibility()
    const anchor = ownerAnchorRef.current
    if (!anchor || typeof ResizeObserver !== 'function') return
    const observer = new ResizeObserver(syncVisibility)
    observer.observe(anchor)
    return () => observer.disconnect()
  }, [review, visible])
  useEffect(() => picker.registerOwner(sessionId, () => visible() && !handlers.current.run), [picker, sessionId, visible])
  useEffect(() => enhanceShortcut?.register(sessionId, {
    available: () => visible() && handlers.current.shortcutEnabled && !handlers.current.unavailable,
    trigger: () => handlers.current.trigger(),
  }), [enhanceShortcut, sessionId, visible])
  useEffect(() => {
    if (!progress || typeof window === 'undefined') return undefined
    const escape = event => {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing || !visible()) return
      event.preventDefault()
      event.stopPropagation()
      controller.cancel(sessionId)
    }
    window.addEventListener('keydown', escape, true)
    return () => window.removeEventListener('keydown', escape, true)
  }, [controller, sessionId, progress, visible])

  const { getTriggerProps } = useContextMenu()
  const contextMenuProps = getTriggerProps(() => ({
    kind: 'prompt-enhancer.button', value: { profileId: latest.current.profileId },
  }))
  const openRulePicker = event => {
    event?.preventDefault?.()
    event?.stopPropagation?.()
    if (run) return
    const rect = event?.currentTarget?.getBoundingClientRect?.()
    picker.toggle(sessionId, !rect ? null : {
      left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom,
    })
  }
  return h(React.Fragment, null,
    h('span', { ref: ownerAnchorRef, className: 'dsh-pe-owner-anchor', 'data-session-id': sessionId, 'aria-hidden': true }),
    showControls ? h('span', { className: 'dsh-pe-control' },
      h(TooltipButton, {
        hint: withBinding(label, catalog, ENHANCE_SHORTCUT_COMMAND_ID, shortcutEnabled && !unavailable),
        buttonProps: {
          ...contextMenuProps,
          className: 'dsh-pe-button' + (run ? ' dsh-pe-button--busy' : '') + (undoAvailable ? ' dsh-pe-button--undo' : ''),
          disabled: unavailable, 'aria-label': label, 'aria-disabled': unavailable, 'aria-busy': Boolean(progress),
          onClick: trigger, onMouseDown: event => { if (event.button === 0) event.preventDefault() },
        },
      }, h('span', { className: progress ? 'dsh-pe-spinner' : undefined, style: { display: 'inline-flex' } },
        h(progress ? SpinnerIcon : review ? CloseIcon : undoAvailable ? UndoIcon : SparkleIcon))),
      showBadge ? h('span', { className: 'dsh-pe-rule-corner' },
        h(TooltipButton, {
          hint: [ruleSelection.current?.name, ruleHint].filter(Boolean).join(' · '),
          buttonProps: {
            ...contextMenuProps, className: 'dsh-pe-rule-trigger' + (ruleOpen ? ' is-open' : ''),
            'data-dsh-pe-rule-trigger': 'true', 'aria-label': t('switchRules'), 'aria-haspopup': 'dialog',
            'aria-expanded': ruleOpen, disabled: Boolean(run), onClick: openRulePicker,
          },
        }, h('span', { className: 'dsh-pe-active-rule', 'data-compact': [...badge].length > 1 }, badge))) : null,
      progress ? h('span', { className: 'dsh-pe-progress', role: 'status' }, t(progress)) : null) : null,
    review && showReview ? h(ChangeReviewPanel, {
      diff: review.diff, t,
      onApply: choices => controller.accept(sessionId, review, choices),
      onCancel: () => controller.cancel(sessionId, 'cancelled', review),
    }) : null,
    ruleOpen ? h(RulePicker, {
      controller: picker, form: profileForm, state: pickerState, selection: ruleSelection, t, openSettings,
    }) : null,
    pickerState.shortcutConflict ? h('span', { className: 'dsh-pe-sr-only', role: 'status' }, t('shortcutConflict')) : null,
    h(Toast, {
      toast: toast?.sessionId === sessionId ? toast : null, paused: toastPaused, t,
      onCopyCode: code => {
        void copyFailureCode(code, globalThis.navigator?.clipboard).then(copied => {
          showNotice(copied ? 'info' : 'error', t(copied ? 'errorCodeCopied' : 'copyErrorCodeFailed'))
        }).catch(() => { showNotice('error', t('copyErrorCodeFailed')) })
      },
      onClose: closeToast, onPauseChange: setToastPaused, durationMs: toast?.kind === 'error' ? 7000 : 2000,
    }))
}
