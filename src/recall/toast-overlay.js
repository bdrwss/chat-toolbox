import React, { useEffect, useState } from 'react'
import { useSyncExternalStore } from 'react'
import { RecallIcon, CheckIcon, WarningIcon, CloseIcon, SpinnerIcon } from '../shared/icons.js'
import { isEscapeOwnedByActiveControl } from '../shared/utils.js'

/** Basename of a Windows or POSIX path, for compact display in warnings. */
function baseName(path) {
  const text = String(path)
  const cut = Math.max(text.lastIndexOf('/'), text.lastIndexOf('\\'))
  return cut >= 0 ? text.slice(cut + 1) : text
}

/** First few basenames joined for a warning, with an ellipsis when there are more. */
function nameList(paths, max = 3) {
  const names = paths.slice(0, max).map(baseName)
  return paths.length > max ? `${names.join('、')}…` : names.join('、')
}

/** Compose toast title/subtitle/warning from a toast payload and dictionary. */
export function buildToastCopy(toast, t) {
  if (toast.kind === 'error') {
    return { title: t(toast.errorKey || 'error.failed'), subtitle: '', warning: '' }
  }
  if (toast.kind === 'restored') {
    return { title: t('toast.restored'), subtitle: '', warning: '' }
  }

  let title
  const laterCount = Math.max(0, (toast.removedMessageCount ?? 1) - 1)
  if (toast.kind === 'pending-recalled') {
    title = t('toast.pendingRecalled')
  } else if (laterCount === 1) {
    title = t('toast.recalledMultipleOne')
  } else if (laterCount > 1) {
    title = t('toast.recalledMultiple', { n: laterCount })
  } else {
    title = t('toast.recalledSingle')
  }

  const notes = []
  if (toast.draftStatus === 'filled') notes.push(t('toast.backfilled'))
  else if (toast.draftStatus === 'preserved') notes.push(t('toast.draftPreserved'))
  const attachments = toast.attachmentCount ?? 0
  if (attachments === 1) notes.push(t('toast.attachmentsNoteOne'))
  else if (attachments > 1) notes.push(t('toast.attachmentsNote', { n: attachments }))
  const lostDraftAttachments = toast.lostDraftAttachmentCount ?? 0
  if (lostDraftAttachments === 1) notes.push(t('toast.lostDraftAttachmentsOne'))
  else if (lostDraftAttachments > 1) notes.push(t('toast.lostDraftAttachments', { n: lostDraftAttachments }))
  if (toast.archiveWarning) notes.push(t('toast.archiveWarning'))
  // Files created outside the file tools that were rolled back automatically, plus any
  // the user cleaned up from the toast, are reported as one "cleaned up" count.
  const cleaned = (toast.cleanedCount ?? 0) + (toast.purgedCount ?? 0)
  if (cleaned > 0) notes.push(t('toast.cleanedCreated', { n: cleaned }))

  const warnings = []
  if (toast.hadToolCalls) warnings.push(t('toast.toolsWarning'))
  const created = Array.isArray(toast.untracked?.created) ? toast.untracked.created : []
  const modified = Array.isArray(toast.untracked?.modified) ? toast.untracked.modified : []
  const deleted = Array.isArray(toast.untracked?.deleted) ? toast.untracked.deleted : []
  if (created.length > 0) warnings.push(t('toast.untrackedCreated', { n: created.length, names: nameList(created) }))
  if (modified.length + deleted.length > 0) {
    warnings.push(t('toast.untrackedChanges', { n: modified.length + deleted.length, names: nameList([...modified, ...deleted]) }))
  }

  return {
    title,
    subtitle: notes.join(' · '),
    warning: warnings.join(' '),
  }
}

/**
 * Cross-session status toast in shell.overlay with tone icon, optional
 * Replace-draft / Undo actions, and an auto-dismiss progress strip that pauses
 * while the pointer or focus rests on the toast.
 */
export function RecallToastOverlay({ recallStore, onUndo, onReplaceDraft, onPurgeResidues, onDismiss, t }) {
  const recallState = useSyncExternalStore(
    listener => recallStore.subscribe(listener),
    () => recallStore.getSnapshot(),
  )
  const { toast, undoing, purging } = recallState
  const [paused, setPaused] = useState(false)
  const toastId = toast?.id ?? null
  const toastDuration = toast?.durationMs ?? 2000
  // Leave file warnings and retryable undo failures visible until dismissed.
  const keepVisible = (toast?.kind === 'error' && toast.canUndo) || (Boolean(toast?.untracked)
    && ['created', 'modified', 'deleted'].some(key => (toast.untracked[key]?.length ?? 0) > 0))

  useEffect(() => {
    setPaused(false)
  }, [toastId])

  useEffect(() => {
    if (toastId === null || paused || undoing || purging || keepVisible) return undefined
    const timer = setTimeout(() => { onDismiss() }, toastDuration)
    return () => { clearTimeout(timer) }
  }, [toastId, toastDuration, paused, undoing, purging, keepVisible, onDismiss])

  useEffect(() => {
    if (toastId === null || undoing || typeof window === 'undefined') return undefined
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return
      if (isEscapeOwnedByActiveControl(event)) return
      onDismiss()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => { window.removeEventListener('keydown', onKeyDown) }
  }, [toastId, undoing, onDismiss])

  if (!toast) return null

  const { title, subtitle, warning } = buildToastCopy(toast, t)
  const tone = toast.tone ?? 'success'
  const showReplaceDraft = toast.draftStatus === 'preserved' && (Boolean(toast.pendingDraftText) || (Array.isArray(toast.pendingAttachments) && toast.pendingAttachments.length > 0))
  const showUndo = Boolean(toast.canUndo)
  const showCleanup = Array.isArray(toast.untracked?.created) && toast.untracked.created.length > 0

  return React.createElement('div', {
    className: 'dsh-mr-overlay',
    'data-message-recall-overlay': '',
  },
  React.createElement('div', {
    className: 'dsh-mr-toast',
    'data-tone': tone,
    'data-paused': (paused || undoing || purging || keepVisible) ? 'true' : undefined,
    role: tone === 'error' ? 'alert' : 'status',
    'aria-live': tone === 'error' ? 'assertive' : 'polite',
    'aria-atomic': true,
    onMouseEnter: () => { setPaused(true) },
    onMouseLeave: () => { setPaused(false) },
    onFocusCapture: () => { setPaused(true) },
    onBlurCapture: (event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false)
    },
  },
  React.createElement('span', { className: 'dsh-mr-toast-icon', 'aria-hidden': true },
    React.createElement(tone === 'success' ? CheckIcon : WarningIcon)),
  React.createElement('div', { className: 'dsh-mr-toast-body' },
    React.createElement('span', { className: 'dsh-mr-toast-title' }, title),
    subtitle !== '' ? React.createElement('span', { className: 'dsh-mr-toast-sub' }, subtitle) : null,
    warning !== '' ? React.createElement('span', { className: 'dsh-mr-toast-warn' }, warning) : null),
  React.createElement('div', { className: 'dsh-mr-toast-actions' },
    showReplaceDraft
      ? React.createElement('button', {
        type: 'button',
        className: 'dsh-mr-toast-btn',
        disabled: undoing || purging,
        onClick: onReplaceDraft,
      }, t('toast.replaceDraft'))
      : null,
    showCleanup
      ? React.createElement('button', {
        type: 'button',
        className: 'dsh-mr-toast-btn',
        disabled: undoing || purging,
        onClick: () => { void onPurgeResidues() },
      }, purging ? t('toast.cleaning') : t('toast.cleanup'))
      : null,
    showUndo
      ? React.createElement('button', {
        type: 'button',
        className: 'dsh-mr-toast-btn',
        'data-primary': 'true',
        disabled: undoing || purging,
        onClick: () => { void onUndo() },
      },
      undoing
        ? React.createElement('span', { className: 'dsh-mr-spinner' }, React.createElement(SpinnerIcon))
        : React.createElement(RecallIcon),
      React.createElement('span', null, undoing ? t('toast.undoing') : t('toast.undo')))
      : null,
    React.createElement('button', {
      type: 'button',
      className: 'dsh-mr-toast-close',
      'aria-label': t('toast.close'),
      disabled: undoing || purging,
      onClick: onDismiss,
    }, React.createElement(CloseIcon))),
  React.createElement('span', {
    className: 'dsh-mr-toast-progress',
    'aria-hidden': true,
    style: { animationDuration: `${toastDuration}ms` },
  })))
}
