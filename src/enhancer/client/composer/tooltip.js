import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const h = React.createElement

/**
 * Geometry for the floating label: above the anchor when there is room, below
 * otherwise, clamped inside the viewport with an 8px margin. Pure so the
 * layout rules can be tested without a DOM.
 * @param position - anchor box in viewport coordinates.
 * @param rect - rendered tooltip box.
 * @param viewportWidth - current viewport width.
 */
export function tooltipLayout(position, rect, viewportWidth) {
  const margin = 8
  const half = rect.width / 2
  const left = Math.max(margin + half, Math.min(position.left, viewportWidth - margin - half))
  const above = position.top - rect.height >= margin
  return {
    below: !above,
    left,
    top: above ? position.top : position.bottom + 8,
    transform: above ? 'translate(-50%, -100%)' : 'translate(-50%, 0)',
  }
}

/**
 * Floating label for the composer button. Positions above the anchor when
 * there is room, below otherwise, with a small arrow toward the anchor.
 */
export function Tooltip({ label, position, id }) {
  const [style, setStyle] = useState({ left: 0, top: 0, visibility: 'hidden' })
  const [below, setBelow] = useState(false)
  useLayoutEffect(() => {
    if (position === null || typeof document.getElementById !== 'function') return
    const element = document.getElementById(id)
    if (element === null) return
    const layout = tooltipLayout(position, element.getBoundingClientRect(), window.innerWidth)
    setBelow(layout.below)
    setStyle({
      left: layout.left,
      top: layout.top,
      transform: layout.transform,
      visibility: 'visible',
    })
  }, [id, label, position])
  if (position === null) return null
  return createPortal(h('div', {
    id,
    role: 'tooltip',
    className: `dsh-pe-tooltip${below ? ' dsh-pe-tooltip--below' : ' dsh-pe-tooltip--above'}`,
    style,
  }, label), document.body)
}

/** Disabled native buttons cannot receive focus. Keep their reason reachable on a wrapper. */
export function TooltipButton({ buttonProps, hint, children }) {
  const id = useId()
  const [position, setPosition] = useState(null)
  const timer = useRef(null)
  const hide = useCallback(() => {
    clearTimeout(timer.current)
    setPosition(null)
  }, [])
  const show = (event, immediate) => {
    const rect = event.currentTarget?.getBoundingClientRect?.()
    if (!rect) return
    clearTimeout(timer.current)
    const reveal = () => setPosition({ left: rect.left + rect.width / 2, top: rect.top - 8, bottom: rect.bottom })
    if (immediate) reveal()
    else timer.current = setTimeout(reveal, 400)
  }
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => {
    if (!position || typeof window === 'undefined') return undefined
    const escape = event => { if (event.key === 'Escape') hide() }
    window.addEventListener('scroll', hide, true)
    window.addEventListener('resize', hide)
    window.addEventListener('keydown', escape)
    return () => {
      window.removeEventListener('scroll', hide, true)
      window.removeEventListener('resize', hide)
      window.removeEventListener('keydown', escape)
    }
  }, [position, hide])
  const label = buttonProps['aria-label']
  const disabled = buttonProps.disabled === true
  const trigger = {
    'aria-describedby': position ? id : undefined,
    onMouseEnter: event => show(event, false), onMouseLeave: hide,
    onFocus: event => show(event, true), onBlur: hide,
  }
  const button = h('button', {
    type: 'button', ...buttonProps, ...(disabled ? { 'aria-hidden': true } : trigger),
    onClick: disabled ? undefined : event => { hide(); buttonProps.onClick?.(event) },
  }, children)
  return h(React.Fragment, null,
    disabled ? h('span', {
      ...trigger, className: 'dsh-pe-disabled-anchor', tabIndex: 0, role: 'button',
      'aria-label': label, 'aria-disabled': true,
    }, button) : button,
    position ? h(Tooltip, { position, id, label: hint || label }) : null)
}
