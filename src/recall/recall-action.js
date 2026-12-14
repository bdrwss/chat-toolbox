import React from 'react'
import { RecallIcon, SpinnerIcon } from '../shared/icons.js'
import { IconButtonWithTooltip } from '../shared/tooltip.js'

export function recallBlockReason(state, subagent, removed, allowed, t) {
  if (subagent !== null) return t('error.subagentUnsupported')
  if (removed) return t('error.targetNotFound')
  if (!allowed) return t('error.forbidden')
  if (state.busySessionId != null || state.undoing || state.purging) return t('error.busy')
  return ''
}

// The shared control keeps disabled buttons focusable for the reason tooltip
// and removes their click handler, including keyboard-initiated clicks.
export function RecallAction({ className, label, blocked, busy, trigger, onClick, t, children }) {
  return React.createElement(IconButtonWithTooltip, {
    className, label: busy ? t('recalling') : blocked || label, side: 'bottom',
    disabled: Boolean(blocked) || busy, busy, 'data-recall-trigger': trigger, onClick,
  }, busy
    ? React.createElement('span', { className: 'dsh-mr-spinner' }, React.createElement(SpinnerIcon))
    : React.createElement(RecallIcon), children)
}
