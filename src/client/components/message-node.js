import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSyncExternalStore } from 'react'
import { RecallIcon, CopyIcon, CheckIcon, SpinnerIcon } from '../icons.js'
import { IconButtonWithTooltip } from '../tooltip.js'
import { extractUserContentParts, formatMessageClock, useCalendarDay, EMPTY_TEXT_FACTS, FALLBACK_USE_ACCESS, FALLBACK_USE_LATEST_CHAT } from '../utils.js'

/**
 * Chat node renderer for user and admitted steering messages: delegates the
 * message body to the host's `conversation.chat.user.content` factory and adds
 * a clock, a copy button, and a recall button to the action row.
 */
export const RecallableUserNodeView = memo(function RecallableUserNodeView({
  sessionId,
  node,
  renderFactorySlot,
  loadImage,
  renderSlotChain,
  ownsBeforeSlot = false,
  useSession,
  useChat,
  useAccess,
  recallStore,
  onRecallMessage,
  t,
}) {
  const data = node.data
  const parts = useMemo(() => extractUserContentParts(data.content), [data.content])
  const prepared = useMemo(() => ({
    text: parts.text,
    attachments: parts.attachments,
    extraBlocks: parts.extraBlocks,
    ...(data.referenceLabels === undefined ? {} : { referenceLabels: data.referenceLabels }),
  }), [parts, data.referenceLabels])
  const facts = useMemo(() => ({
    ...EMPTY_TEXT_FACTS,
    ...(data.referenceLabels === undefined ? {} : { sessionLabels: data.referenceLabels }),
    ...(data.skillNames === undefined ? {} : { skillNames: data.skillNames }),
  }), [data.referenceLabels, data.skillNames])

  const subagent = useSession(s => s.subagent)
  const removed = useSession(s => s.removed)
  const readAccess = typeof useAccess === 'function' ? useAccess : FALLBACK_USE_ACCESS
  const forkAllowed = readAccess('session/fork')
  const promptAllowed = readAccess('session/prompt')
  const readChat = typeof useChat === 'function' ? useChat : FALLBACK_USE_LATEST_CHAT
  const isLatestHumanMessage = readChat((snapshot) => {
    const order = snapshot?.order
    const nodes = snapshot?.nodes
    if (!Array.isArray(order) || !nodes) return true
    for (let i = order.length - 1; i >= 0; i -= 1) {
      const candidate = nodes.get(order[i])
      if (candidate && (candidate.kind === 'user' || candidate.kind === 'steering')
        && candidate.data?.source?.kind === 'user') {
        return candidate.data.seq === data.seq
      }
    }
    return true
  })

  const isHumanMessage = data.source?.kind === 'user' && Number.isSafeInteger(data.seq)
  const canRecall = isHumanMessage && subagent === null && !removed && forkAllowed !== false && promptAllowed !== false

  const recallState = useSyncExternalStore(
    listener => recallStore.subscribe(listener),
    () => recallStore.getSnapshot(),
  )
  const thisKey = `seq:${data.seq}`
  const isThisBusy = recallState.busySessionId === sessionId && recallState.busyTargetKey === thisKey
  const isAnyBusy = recallState.busySessionId !== null || recallState.undoing

  const [copied, setCopied] = useState(false)
  const copyTimerRef = useRef(null)
  useEffect(() => () => {
    if (copyTimerRef.current !== null) clearTimeout(copyTimerRef.current)
  }, [])

  const onCopy = useCallback(() => {
    const text = prepared.text
    if (typeof navigator === 'undefined' || typeof navigator.clipboard?.writeText !== 'function') return
    void Promise.resolve(navigator.clipboard.writeText(text)).then(() => {
      setCopied(true)
      if (copyTimerRef.current !== null) clearTimeout(copyTimerRef.current)
      copyTimerRef.current = setTimeout(() => { setCopied(false) }, 1600)
    }, () => { /* ignore clipboard refusal */ })
  }, [prepared.text])

  const day = useCalendarDay()
  const clockText = formatMessageClock(data.time, t, day)
  const recallTooltip = isThisBusy
    ? t('recalling')
    : isAnyBusy
      ? t('error.busy')
      : node.kind === 'steering'
        ? t(isLatestHumanMessage ? 'recall.steeringTooltip' : 'recall.steeringTooltipWithLater')
        : t(isLatestHumanMessage ? 'recall.tooltip' : 'recall.tooltipWithLater')

  return React.createElement('div', {
    className: 'dsh-mr-user-row',
    'data-chat-steering-batch': node.kind === 'steering' && data.batchStart === true ? 'start' : undefined,
  },
  ownsBeforeSlot && typeof renderSlotChain === 'function'
    ? renderSlotChain('conversation.chat.user.before', { source: data.source, kind: node.kind }, { fallback: null })
    : null,
  renderFactorySlot('conversation.chat.user.content', {
    content: prepared,
    loadImage,
    facts,
    interactive: true,
  }),
  React.createElement('div', {
    className: 'dsh-mr-actions',
    'data-busy': isThisBusy ? 'true' : undefined,
  },
  clockText !== '' ? React.createElement('span', { className: 'dsh-mr-time' }, clockText) : null,
  React.createElement(IconButtonWithTooltip, {
    className: 'dsh-mr-action',
    label: copied ? t('copied') : t('copy'),
    side: 'bottom',
    onClick: onCopy,
  }, React.createElement(copied ? CheckIcon : CopyIcon)),
  canRecall
    ? React.createElement(IconButtonWithTooltip, {
      className: 'dsh-mr-action',
      label: recallTooltip,
      side: 'bottom',
      disabled: isAnyBusy,
      busy: isThisBusy,
      'data-recall-trigger': 'message',
      onClick: () => { void onRecallMessage(sessionId, data.seq) },
    }, isThisBusy
      ? React.createElement('span', { className: 'dsh-mr-spinner' }, React.createElement(SpinnerIcon))
      : React.createElement(RecallIcon))
    : null))
})
