import React, { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { CheckIcon, ErrorIcon, InfoIcon } from '../icons.js'

const h = React.createElement

const KIND_ICONS = {
  error: ErrorIcon,
  success: CheckIcon,
  info: InfoIcon,
}

/**
 * Bottom-center floating notice with a state icon. Auto-dismisses after
 * `durationMs` unless hovered or focused. An error may carry safe diagnostic
 * details; expanding it keeps the notice open and never prints a raw provider
 * error.
 */
export function Toast({ toast, paused, onClose, onPauseChange, durationMs = 2000, t, onCopyCode }) {
  const [expanded, setExpanded] = useState(false)
  useEffect(() => { setExpanded(false) }, [toast])
  useEffect(() => {
    if (toast === null || paused) return undefined
    const timer = setTimeout(() => {
      onClose()
    }, durationMs)
    return () => { clearTimeout(timer) }
  }, [toast, paused, durationMs, onClose])
  if (toast === null) return null
  const kind = toast.kind ?? 'error'
  const Icon = KIND_ICONS[kind] ?? ErrorIcon
  const pause = () => { onPauseChange(true) }
  const resume = () => { onPauseChange(false) }
  const canExpand = kind === 'error' && toast.detail !== undefined
  const showDetail = expanded && canExpand
  const toggle = () => {
    if (!canExpand) return
    setExpanded(value => !value)
    if (!expanded) pause()
    else resume()
  }
  return createPortal(h('div', {
    className: `dsh-pe-toast dsh-pe-toast-${kind}${showDetail ? ' is-expanded' : ''}`,
    role: kind === 'error' ? 'alert' : 'status',
    'aria-atomic': true,
    onMouseEnter: pause,
    onMouseLeave: () => { if (!showDetail) resume() },
    onFocusCapture: pause,
    onBlurCapture: event => {
      if (!event.currentTarget.contains(event.relatedTarget) && !showDetail) resume()
    },
  },
  h('span', { className: 'dsh-pe-toast-icon', 'aria-hidden': true }, h(Icon)),
  h('div', { className: 'dsh-pe-toast-body' },
    canExpand
      ? h('button', {
        type: 'button',
        className: 'dsh-pe-toast-text dsh-pe-toast-toggle',
        'aria-expanded': showDetail,
        onClick: toggle,
      }, toast.text)
      : h('span', { className: 'dsh-pe-toast-text' }, toast.text),
    showDetail
      ? h('div', { className: 'dsh-pe-toast-detail' },
        h('code', null, toast.detail.code),
        h('span', null, toast.detail.detail),
        onCopyCode
          ? h('button', {
            type: 'button',
            className: 'dsh-pe-toast-copy',
            onClick: () => onCopyCode(toast.detail.code),
          }, t?.('copyErrorCode') ?? 'Copy code')
          : null)
      : null)), document.body)
}
