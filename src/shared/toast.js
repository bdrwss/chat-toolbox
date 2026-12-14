/**
 * Transient notifications for the hub tabs and the MCP page.
 *
 * A toast is a short confirmation or failure that has to stay visible wherever
 * the page is scrolled, so it renders into `document.body` at the bottom right
 * instead of the page's own flow. Without a DOM (unit tests) it renders inline.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const h = React.createElement

const OK_TTL = 4000
const ERROR_TTL = 8000
const MAX_VISIBLE = 3
let sequence = 0

/**
 * A bounded list of toasts that dismiss themselves. A failure stays twice as
 * long as a confirmation, and every toast can be dismissed by hand.
 * @returns {{ toasts: { id: number, kind: string, text: string }[], push: (kind: 'ok' | 'error', text: string) => void, dismiss: (id: number) => void }}
 */
export function useToasts() {
  const [toasts, setToasts] = useState([])
  const pending = useRef()
  useEffect(() => {
    const timers = pending.current = new Map()
    return () => {
      pending.current = null
      for (const timer of timers.values()) clearTimeout(timer)
    }
  }, [])

  const dismiss = useCallback(id => {
    const timers = pending.current
    if (!timers?.has(id)) return
    clearTimeout(timers.get(id))
    timers.delete(id)
    setToasts(list => list.filter(toast => toast.id !== id))
  }, [])

  const push = useCallback((kind, text) => {
    const timers = pending.current
    if (!timers || typeof text !== 'string' || text === '') return
    if (timers.size === MAX_VISIBLE) {
      const oldest = timers.keys().next().value
      clearTimeout(timers.get(oldest))
      timers.delete(oldest)
    }
    const id = ++sequence
    const timer = setTimeout(() => dismiss(id), kind === 'error' ? ERROR_TTL : OK_TTL)
    timer?.unref?.()
    timers.set(id, timer)
    setToasts(list => [...list.slice(1 - MAX_VISIBLE), { id, kind, text }])
  }, [dismiss])

  return { toasts, push, dismiss }
}

/**
 * The live region that shows the toasts. It stays mounted while empty so a
 * screen reader has the region ready before the first toast arrives.
 * @param {{ toasts: { id: number, kind: string, text: string }[], onDismiss: (id: number) => void, closeLabel: string }} props
 */
export function ToastViewport({ toasts, onDismiss, closeLabel }) {
  const content = h('div', { className: 'dsh-ct-toasts', role: 'status', 'aria-live': 'polite' },
    toasts.map(toast => h('div', {
      key: toast.id,
      className: `dsh-ct-toast dsh-ct-toast-${toast.kind}`,
      role: toast.kind === 'error' ? 'alert' : undefined,
    },
    h('span', { className: 'dsh-ct-toast-text' }, toast.text),
    h('button', {
      type: 'button',
      className: 'dsh-ct-toast-close',
      'aria-label': closeLabel,
      onClick: () => onDismiss(toast.id),
    }, '\u00d7'))))
  if (typeof document === 'undefined' || document.body === null) return content
  return createPortal(content, document.body)
}

export const TOAST_STYLES = `
/* ---------- Toasts ---------- */
.dsh-ct-toasts{position:fixed;right:20px;bottom:20px;z-index:10002;display:flex;flex-direction:column;align-items:flex-end;gap:8px;max-width:min(380px,calc(100vw - 40px));pointer-events:none}
.dsh-ct-toast{pointer-events:auto;display:flex;align-items:flex-start;gap:8px;box-sizing:border-box;padding:10px 10px 10px 12px;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:10px;background:var(--dsw-alias-bg-layer-1,Canvas);box-shadow:0 6px 20px color-mix(in srgb,var(--dsw-alias-label-primary,CanvasText) 14%,transparent);color:var(--dsw-alias-label-primary,CanvasText);font-size:13px;line-height:20px;animation:dsh-ct-toast-in .18s ease-out}
.dsh-ct-toast-ok{border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary,#16a34a) 35%,var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent)))}
.dsh-ct-toast-error{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 40%,var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent)));color:var(--dsw-alias-state-error-primary,#dc2626)}
.dsh-ct-toast-text{min-width:0;overflow-wrap:anywhere}
.dsh-ct-toast-close{flex:none;display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;padding:0;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-tertiary,GrayText);font-size:15px;line-height:1;cursor:pointer;transition:background-color .16s ease,color .16s ease}
.dsh-ct-toast-close:hover{background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas)));color:var(--dsw-alias-label-primary,CanvasText)}
.dsh-ct-toast-close:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:1px}
@keyframes dsh-ct-toast-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@media(prefers-reduced-motion:reduce){
  .dsh-ct-toast{animation:none}
}
`
