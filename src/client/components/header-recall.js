import React, { useMemo } from 'react'
import { useSyncExternalStore } from 'react'
import { RecallIcon, SpinnerIcon } from '../icons.js'
import { IconButtonWithTooltip } from '../tooltip.js'
import { FALLBACK_USE_ACCESS, FALLBACK_USE_CHAT } from '../utils.js'

/**
 * Session-header quick action that recalls the latest pending or committed
 * user message with one click.
 */
export function HeaderQuickRecallButton({
  sessionId,
  useSession,
  useProjection,
  useChat,
  useAccess,
  recallStore,
  onRecallLatest,
  t,
}) {
  const subagent = useSession(s => s.subagent)
  const removed = useSession(s => s.removed)
  const inbox = useProjection('inbox')
  const readAccess = typeof useAccess === 'function' ? useAccess : FALLBACK_USE_ACCESS
  const forkAllowed = readAccess('session/fork')
  const promptAllowed = readAccess('session/prompt')
  const readChat = typeof useChat === 'function' ? useChat : FALLBACK_USE_CHAT

  const hasChatUserMessage = readChat((snapshot) => {
    const order = snapshot?.order
    const nodes = snapshot?.nodes
    if (!Array.isArray(order) || !nodes) return false
    for (let i = order.length - 1; i >= 0; i -= 1) {
      const node = nodes.get(order[i])
      if (node && (node.kind === 'user' || node.kind === 'steering')
        && node.data?.source?.kind === 'user') return true
    }
    return false
  })

  const hasPendingUserInput = useMemo(() => {
    const nextStep = inbox?.['next-step']
    const nextTurn = inbox?.['next-turn']
    return (Array.isArray(nextStep) && nextStep.some(item => item?.source?.kind === 'user'))
      || (Array.isArray(nextTurn) && nextTurn.some(item => item?.source?.kind === 'user'))
  }, [inbox])

  const recallState = useSyncExternalStore(
    listener => recallStore.subscribe(listener),
    () => recallStore.getSnapshot(),
  )

  const canShow = subagent === null && !removed && forkAllowed !== false && promptAllowed !== false
    && (hasChatUserMessage || hasPendingUserInput)

  if (!canShow) return null

  const isThisBusy = recallState.busySessionId === sessionId && recallState.busyTargetKey === 'latest'
  const isAnyBusy = recallState.busySessionId !== null || recallState.undoing
  const headerLabel = isThisBusy
    ? t('recalling')
    : isAnyBusy
      ? t('error.busy')
      : hasPendingUserInput
        ? t('header.recallPending')
        : t('header.recallLast')

  return React.createElement(IconButtonWithTooltip, {
    className: 'dsh-mr-header-btn',
    label: headerLabel,
    side: 'bottom',
    disabled: isAnyBusy,
    busy: isThisBusy,
    'data-recall-trigger': 'header-latest',
    onClick: () => { void onRecallLatest(sessionId) },
  }, isThisBusy
    ? React.createElement('span', { className: 'dsh-mr-spinner' }, React.createElement(SpinnerIcon))
    : React.createElement(RecallIcon))
}
