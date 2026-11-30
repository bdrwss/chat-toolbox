import React, { useMemo } from 'react'
import { useSyncExternalStore } from 'react'
import { RecallIcon, SpinnerIcon } from '../icons.js'
import { extractUserContentParts, EMPTY_INBOX_LIST, FALLBACK_USE_ACCESS } from '../utils.js'

const DOCK_PREVIEW_FACTS = Object.freeze({ collapseWhitespace: true, trimWhitespace: true })

/**
 * Compact recall strip above the composer listing human steering messages
 * waiting in the inbox's next-step queue, one recall button per item.
 */
export function PendingSteeringDock({
  sessionId,
  renderFactorySlot,
  useSession,
  useProjection,
  useAccess,
  recallStore,
  onRecallPending,
  t,
}) {
  const inbox = useProjection('inbox')
  const subagent = useSession(s => s.subagent)
  const removed = useSession(s => s.removed)
  const readAccess = typeof useAccess === 'function' ? useAccess : FALLBACK_USE_ACCESS
  const promptAllowed = readAccess('session/prompt')

  const pendingItems = useMemo(() => {
    const raw = inbox?.['next-step']
    if (!Array.isArray(raw) || raw.length === 0) return EMPTY_INBOX_LIST
    return raw.filter(item => item?.source?.kind === 'user')
  }, [inbox])

  const recallState = useSyncExternalStore(
    listener => recallStore.subscribe(listener),
    () => recallStore.getSnapshot(),
  )

  if (subagent !== null || removed || promptAllowed === false || pendingItems.length === 0) {
    return null
  }

  const isAnyBusy = recallState.busySessionId !== null || recallState.undoing

  return React.createElement('div', {
    className: 'dsh-mr-dock',
    'data-message-recall-pending-dock': '',
  },
  React.createElement('div', { className: 'dsh-mr-dock-panel' },
    React.createElement('ul', {
      className: 'dsh-mr-dock-list',
      'aria-label': t('pending.count', { n: pendingItems.length }),
    },
    pendingItems.map((item) => {
      const summary = extractUserContentParts(item.content)
      const trimmed = summary.text.replace(/\s+/g, ' ').trim()
      const attachmentCount = summary.attachments.length
      const attachmentSuffix = attachmentCount === 1
        ? t('pending.withAttachmentsOne')
        : attachmentCount > 1
          ? t('pending.withAttachments', { n: attachmentCount })
          : ''
      const attachmentOnly = attachmentCount <= 1
        ? t('pending.attachmentOnlyOne')
        : t('pending.attachmentOnly', { n: attachmentCount })
      const previewText = trimmed !== '' ? `${trimmed}${attachmentSuffix}` : attachmentOnly
      const previewNode = trimmed !== '' && typeof renderFactorySlot === 'function'
        ? React.createElement(React.Fragment, null,
          renderFactorySlot('conversation.user.text', {
            text: summary.text,
            facts: DOCK_PREVIEW_FACTS,
            interactive: false,
            ellipsis: true,
          }),
          attachmentSuffix !== '' ? React.createElement('span', null, attachmentSuffix) : null)
        : previewText
      const thisKey = `item:${item.id}`
      const isThisBusy = recallState.busySessionId === sessionId && recallState.busyTargetKey === thisKey
      return React.createElement('li', { key: item.id, className: 'dsh-mr-dock-row' },
        React.createElement('span', { className: 'dsh-mr-dock-badge' }, t('pending.label')),
        React.createElement('span', { className: 'dsh-mr-dock-preview', title: previewText }, previewNode),
        React.createElement('button', {
          type: 'button',
          className: 'dsh-mr-dock-btn',
          'aria-disabled': isAnyBusy || undefined,
          'aria-busy': isThisBusy || undefined,
          'aria-label': `${t('pending.recall')}: ${previewText}`,
          'data-recall-trigger': 'pending-steering',
          onClick: isAnyBusy ? undefined : () => { void onRecallPending(sessionId, String(item.id)) },
        },
        isThisBusy
          ? React.createElement('span', { className: 'dsh-mr-spinner' }, React.createElement(SpinnerIcon))
          : React.createElement(RecallIcon),
        React.createElement('span', null, isThisBusy ? t('recalling') : t('pending.recall'))))
    }))))
}
