import React, { useMemo } from 'react'
import { useSyncExternalStore } from 'react'
import { RecallAction, recallBlockReason } from './recall-action.js'
import { VersionTimeline } from './version-timeline.js'
import { FALLBACK_USE_ACCESS, FALLBACK_USE_CHAT } from '../shared/utils.js'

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
  versions,
  restoreVersion,
  uiWorkspace,
  openSession = typeof uiWorkspace?.openSession === 'function' ? id => uiWorkspace.openSession(id) : undefined,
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

  const blocked = recallBlockReason(recallState, subagent, removed, forkAllowed !== false && promptAllowed !== false, t)
  // Recalling the first message leaves a blank replacement with valid history.
  const showVersions = Boolean(sessionId) && [versions, restoreVersion, openSession].every(fn => typeof fn === 'function')
  return React.createElement(React.Fragment, null,
    (hasChatUserMessage || hasPendingUserInput) && React.createElement(RecallAction, {
      className: 'dsh-mr-header-btn', trigger: 'header-latest', blocked, t,
      label: t(hasPendingUserInput ? 'header.recallPending' : 'header.recallLast'),
      busy: recallState.busySessionId === sessionId && recallState.busyTargetKey === 'latest',
      onClick: () => { void onRecallLatest(sessionId) },
    }),
    showVersions && React.createElement(VersionTimeline, {
      key: sessionId, sessionId, versions, restoreVersion, openSession, blocked, t,
      unavailable: subagent !== null ? t('versions.subagent') : removed ? t('error.targetNotFound') : '',
    }))
}
