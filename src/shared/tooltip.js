import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

/**
 * Fixed-position tooltip rendered in a body portal, flipped to stay inside the
 * viewport. It follows its anchor on scroll or resize and is dismissed by
 * Escape or when the anchor leaves the document.
 */

function PortaledTooltip({ label, position, id }) {
  const ref = useRef(null)
  const [style, setStyle] = useState({ left: 0, top: 0, visibility: 'hidden' })
  useLayoutEffect(() => {
    if (position === null || ref.current === null || typeof window === 'undefined') return
    const rect = ref.current.getBoundingClientRect()
    const margin = 8
    const half = rect.width / 2
    const left = Math.max(margin + half, Math.min(position.left, window.innerWidth - margin - half))
    const preferBottom = position.side === 'bottom'
    const fitsBelow = position.bottom + 8 + rect.height <= window.innerHeight - margin
    const fitsAbove = position.top - 8 - rect.height >= margin
    const placeBelow = preferBottom ? (fitsBelow || !fitsAbove) : !fitsAbove
    setStyle({
      left,
      top: placeBelow ? position.bottom + 8 : position.top - 8,
      transform: placeBelow ? 'translate(-50%, 0)' : 'translate(-50%, -100%)',
      visibility: 'visible',
    })
  }, [label, position])
  if (position === null || !label || typeof document === 'undefined' || !document.body) return null
  return createPortal(React.createElement('div', {
    ref,
    id,
    role: 'tooltip',
    className: 'dsh-mr-tooltip',
    style,
  }, label), document.body)
}

function useTooltip(side) {
  const [tip, setTip] = useState(null)
  const anchorRef = useRef(null)
  const tooltipId = useId()
  const showTip = useCallback((event) => {
    const anchor = event?.currentTarget
    if (typeof anchor?.getBoundingClientRect !== 'function') return
    anchorRef.current = anchor
    const rect = anchor.getBoundingClientRect()
    setTip({ left: rect.left + rect.width / 2, top: rect.top, bottom: rect.bottom, side })
  }, [side])
  const hideTip = useCallback(() => { anchorRef.current = null; setTip(null) }, [])
  const visible = tip !== null

  useEffect(() => {
    if (!visible || typeof window === 'undefined') return undefined
    // Focusing a button that needs scrolling brings it into view right after
    // the tooltip is shown. Dismissing on that scroll made the tooltip flash
    // and disappear for keyboard users, so follow the anchor instead.
    const reposition = () => {
      const anchor = anchorRef.current
      if (!anchor?.isConnected) { setTip(null); return }
      const rect = anchor.getBoundingClientRect()
      setTip(previous => previous === null ? previous : {
        ...previous, left: rect.left + rect.width / 2, top: rect.top, bottom: rect.bottom,
      })
    }
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setTip(null)
    }
    window.addEventListener('scroll', reposition, true)
    window.addEventListener('resize', reposition)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('scroll', reposition, true)
      window.removeEventListener('resize', reposition)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [visible])

  return { tip, tooltipId, hideTip, showTip }
}

/** Keep native disabled semantics and a focusable tooltip target for masked actions. */
export function ActionTooltip({ label, children }) {
  const { tip, tooltipId, hideTip, showTip } = useTooltip('top')
  const events = {
    'aria-describedby': tip ? tooltipId : undefined,
    onMouseEnter: showTip, onMouseLeave: hideTip, onFocus: showTip, onBlur: hideTip,
  }
  const target = children.props.disabled
    ? React.createElement('span', {
      ...events, tabIndex: 0, role: 'button', 'aria-disabled': true, 'aria-label': label, className: 'dsh-ct-disabled-action',
    }, React.cloneElement(children, { 'aria-hidden': true, onClick: undefined }))
    : React.cloneElement(children, events)
  return React.createElement(React.Fragment, null, target,
    React.createElement(PortaledTooltip, { label, position: tip, id: tooltipId }))
}

export function IconButtonWithTooltip({ className, label, side = 'bottom', disabled = false, busy = false, onClick, children, 'data-recall-trigger': triggerAttr }) {
  const { tip, tooltipId, hideTip, showTip } = useTooltip(side)
  return React.createElement(React.Fragment, null,
    React.createElement('button', {
      type: 'button',
      className,
      'aria-label': label,
      'aria-describedby': tip === null ? undefined : tooltipId,
      'aria-disabled': disabled || undefined,
      'aria-busy': busy || undefined,
      'data-recall-trigger': triggerAttr,
      onClick: disabled ? undefined : (event) => {
        hideTip()
        return onClick?.(event)
      },
      onMouseEnter: showTip,
      onMouseLeave: hideTip,
      onFocus: showTip,
      onBlur: hideTip,
    }, children),
    React.createElement(PortaledTooltip, { label, position: tip, id: tooltipId }))
}
