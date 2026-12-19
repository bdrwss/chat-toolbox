/**
 * Modal dialogs shared by the hub tabs and MCP diagnostics.
 *
 * One dialog for the whole plugin: a backdrop, a panel with a title and a
 * close button, a scrolling body, and an optional footer. The panel is
 * rendered into `document.body` so it escapes the page's scroll and clipping
 * context; without a DOM (unit tests) it renders inline, which keeps the
 * content discoverable by `react-test-renderer`.
 *
 * Opening moves focus into the panel and keeps Tab inside it; closing returns
 * focus to the control that opened it. Escape, the close button, and a click
 * on the backdrop all cancel, except while `busy` is set.
 */
import React, { useCallback, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

const h = React.createElement

/** Everything Tab can reach inside a panel. */
const FOCUSABLE = 'a[href],summary,button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])'

/** True when a real DOM exists; the unit tests render without one. */
function hasDom() {
  return typeof document !== 'undefined' && document.body !== null
}

/**
 * @param {{
 *   title: string,
 *   titleId: string,
 *   closeLabel: string,
 *   onClose: () => void,
 *   busy?: boolean,
 *   children?: React.ReactNode,
 *   footer?: React.ReactNode,
 * }} props
 */
export function Modal({ title, titleId, closeLabel, onClose, busy = false, children, footer }) {
  const panelRef = useRef(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const busyRef = useRef(busy)
  busyRef.current = busy

  const requestClose = useCallback(() => {
    if (!busyRef.current) onCloseRef.current()
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const onKeyDown = event => {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return
      event.preventDefault()
      event.stopImmediatePropagation()
      requestClose()
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [requestClose])

  useEffect(() => {
    if (!hasDom()) return undefined
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previous }
  }, [])

  useEffect(() => {
    if (!hasDom()) return undefined
    const panel = panelRef.current
    if (panel === null) return undefined
    const opener = document.activeElement
    // A control that autofocuses itself already owns the
    // focus; anything else hands it to the first control in the panel.
    if (!panel.contains(opener)) (panel.querySelector('[data-ct-initial-focus]') ?? panel.querySelector(FOCUSABLE) ?? panel).focus?.()
    return () => {
      if (opener?.isConnected === true) opener.focus?.()
    }
  }, [])

  // A focused button loses focus when a save disables it. Keep Tab inside the
  // dialog and hand focus to the first correctable field if the save fails.
  useEffect(() => {
    const panel = panelRef.current
    if (!panel || !hasDom()) return
    const active = document.activeElement
    if (busy && (active === document.body || (active?.disabled && panel.contains(active)))) panel.focus()
    if (!busy && active === panel) {
      const invalid = panel.querySelector('[aria-invalid="true"]:not(:disabled)')
      const target = invalid ?? panel.querySelector(FOCUSABLE)
      target?.focus()
    }
  }, [busy])

  const keepFocusInside = event => {
    if (event.key !== 'Tab' || event.defaultPrevented || event.nativeEvent?.isComposing || !hasDom()) return
    const panel = panelRef.current
    if (panel === null) return
    const focusable = [...panel.querySelectorAll(FOCUSABLE)].filter(node =>
      !node.disabled && node.tabIndex !== -1 && !node.closest?.('[hidden],[inert]') && node.checkVisibility?.() !== false)
    if (focusable.length === 0) {
      event.preventDefault()
      panel.focus?.()
      return
    }
    const index = focusable.indexOf(document.activeElement)
    const next = event.shiftKey
      ? (index <= 0 ? focusable.length - 1 : index - 1)
      : (index === -1 || index === focusable.length - 1 ? 0 : index + 1)
    event.preventDefault()
    focusable[next].focus?.()
  }

  const panel = h('div', {
    ref: panelRef,
    className: 'dsh-ct-dialog-panel',
    role: 'dialog',
    'aria-modal': 'true',
    'aria-labelledby': titleId,
    tabIndex: -1,
    onKeyDown: keepFocusInside,
  },
  h('header', { className: 'dsh-ct-dialog-head' },
    h('h3', { id: titleId, className: 'dsh-ct-dialog-title' }, title),
    h('button', {
      type: 'button',
      className: 'dsh-ct-dialog-close',
      'aria-label': closeLabel,
      title: closeLabel,
      disabled: busy,
      onClick: requestClose,
    }, '\u00d7')),
  h('div', { className: 'dsh-ct-dialog-body' }, children),
  footer === undefined ? null : h('footer', { className: 'dsh-ct-dialog-foot' }, footer))

  // A mousedown that starts inside the panel and ends on the backdrop must not
  // cancel, so only a press that begins on the backdrop itself closes.
  const backdrop = h('div', {
    className: 'dsh-ct-dialog-backdrop',
    onMouseDown: event => {
      if (event.target === event.currentTarget) requestClose()
    },
  }, panel)

  if (!hasDom()) return backdrop
  return createPortal(backdrop, document.body)
}

/**
 * A yes/no dialog for an action that cannot be undone.
 * @param {{
 *   title: string,
 *   titleId: string,
 *   message: string,
 *   confirmLabel: string,
 *   cancelLabel: string,
 *   closeLabel: string,
 *   onConfirm: () => void,
 *   onCancel: () => void,
 *   busy?: boolean,
 * }} props
 */
export function ConfirmDialog({
  title, titleId, message, confirmLabel, cancelLabel, closeLabel, onConfirm, onCancel, busy = false,
}) {
  return h(Modal, {
    title,
    titleId,
    closeLabel,
    onClose: onCancel,
    busy,
    footer: h(React.Fragment, null,
      h('button', {
        type: 'button',
        className: 'dsh-mr-btn',
        disabled: busy,
        onClick: onCancel,
      }, cancelLabel),
      h('button', {
        type: 'button',
        className: 'dsh-mr-btn dsh-ct-btn-danger',
        disabled: busy,
        onClick: onConfirm,
      }, confirmLabel)),
  }, h('p', { className: 'dsh-ct-dialog-message' }, message))
}

export const DIALOG_STYLES = `
/* ---------- Dialog ---------- */
.dsh-ct-dialog-backdrop{position:fixed;inset:0;z-index:10001;display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box;background:color-mix(in srgb,var(--dsw-alias-label-primary,CanvasText) 38%,transparent);animation:dsh-ct-dialog-fade .16s ease-out}
.dsh-ct-dialog-panel{position:relative;display:flex;flex-direction:column;box-sizing:border-box;width:100%;max-width:640px;max-height:min(760px,calc(100vh - 48px));border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:14px;background:var(--dsw-alias-bg-layer-1,Canvas);box-shadow:var(--dsw-elevation-strong,0 18px 48px color-mix(in srgb,var(--dsw-alias-label-primary,CanvasText) 20%,transparent));animation:dsh-ct-dialog-rise .16s ease-out}
.dsh-ct-dialog-panel:focus{outline:none}
.dsh-ct-dialog-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex:none;padding:14px 16px 10px}
.dsh-ct-dialog-title{margin:0;font-size:15px;line-height:22px;font-weight:600;overflow-wrap:anywhere}
.dsh-ct-dialog-close{flex:none;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:0;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary,GrayText);font-size:18px;line-height:1;cursor:pointer;transition:background-color .16s ease}
.dsh-ct-dialog-close:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas)))}
.dsh-ct-dialog-close:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,Highlight));outline-offset:2px}
.dsh-ct-dialog-close:disabled{opacity:.5;cursor:default}
.dsh-ct-dialog-body{display:flex;flex-direction:column;gap:10px;flex:1 1 auto;min-height:0;padding:0 16px 14px;overflow-y:auto;overscroll-behavior:contain}
.dsh-ct-dialog-foot{display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:8px;flex:none;padding:10px 16px 14px;border-top:.5px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent))}
.dsh-ct-dialog-foot>*{min-width:0;max-width:100%;overflow-wrap:anywhere}
.dsh-ct-dialog-close:enabled:active{background:var(--dsw-alias-interactive-bg-hover-solid,color-mix(in srgb,CanvasText 14%,Canvas))}
@media(max-width:480px),(max-height:450px){
  .dsh-ct-dialog-backdrop{padding:10px}
  .dsh-ct-dialog-panel{max-height:calc(100dvh - 20px)}
  .dsh-ct-dialog-foot{max-height:35dvh;overflow:auto}
}
@media(pointer:coarse){.dsh-ct-dialog-close{width:40px;height:40px}}
.dsh-ct-dialog-foot-start{margin-right:auto}
.dsh-ct-dialog-message{margin:0;color:var(--dsw-alias-label-secondary,GrayText);font-size:13px;line-height:20px;overflow-wrap:anywhere}
.dsh-ct-btn-danger{background:var(--dsw-alias-state-error-primary,Firebrick);border-color:transparent;color:white;font-weight:500}
.dsh-ct-btn-danger:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-state-error-primary,Firebrick) 86%,CanvasText);border-color:transparent}
@keyframes dsh-ct-dialog-fade{from{opacity:0}to{opacity:1}}
@keyframes dsh-ct-dialog-rise{from{transform:translateY(4px)}to{transform:none}}
@media(prefers-reduced-motion:reduce){
  .dsh-ct-dialog-backdrop,.dsh-ct-dialog-panel{animation:none}
}
`
