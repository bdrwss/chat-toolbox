/** DOM guards installed only while the sidebar activity bar is enabled. */
import { ACTIVITY_BAR_BUTTON_SELECTOR_EXPORT, ACTIVITY_NAV_SELECTOR_EXPORT, PANEL_NAV_SELECTOR, SIDEBAR_SNAP_ATTR } from '../styles/activity-bar.js'
import { elementOf } from '../shared/utils.js'
import { currentMainSessionId } from './workspace-model.js'
import { buttonHint, SIDEBAR_FRAME, SIDEBAR_SEAT, SESSION_ACTION as ACTION, TOOLTIP_SELECTOR as TIP } from '../shared/dom-probes.js'

const noop = () => {}

// More is portalled outside the sidebar. Match its anchor, then only the
// launcher in each entry, excluding the adjacent pin and standalone commands.
function morePanelNav(button, doc) {
  if (!button?.matches('[role="menuitem"]')) return
  const menu = button.closest('[role="menu"]')
  const anchor = menu?.style.getPropertyValue('position-anchor')
  if (!anchor) return
  const row = button.parentElement.parentElement
  const items = row.querySelectorAll('button[role="menuitem"]')
  if (items.length !== 2 || items[0] !== button || !items[1].hasAttribute('aria-label')) return
  for (const trigger of doc.querySelectorAll(`${SIDEBAR_SEAT} nav button[aria-haspopup="menu"][aria-expanded="true"]`)) {
    if (trigger.parentElement.style.getPropertyValue('anchor-name') === anchor) return trigger.closest('nav')
  }
}

export function mountPanelNavigation({ sessions, uiWorkspace }, doc = globalThis.document) {
  if (!doc?.addEventListener || !sessions?.list || !uiWorkspace?.openSession) return noop
  let returnId, pending
  const conversation = "[data-slot='main.conversation']"
  const onClick = event => {
    const button = event.target?.closest?.('button')
    const nav = button?.closest('nav') ?? morePanelNav(button, doc)
    const sidebar = (nav ?? button)?.closest(SIDEBAR_SEAT)
    // Desktop omits data-sidebar-collapsed entirely while expanded.
    const frame = sidebar?.closest(SIDEBAR_FRAME) ?? sidebar?.parentElement?.parentElement
    if (!frame || frame.hasAttribute('data-sidebar-drawer') || button.disabled || event.defaultPrevented) return
    const collapsed = frame.getAttribute('data-sidebar-collapsed') === 'true'
    if (button.matches('[data-sidebar-toggle]')) {
      if (pending != null) cancelAnimationFrame(pending)
      pending = undefined
      if (collapsed && returnId && !frame.querySelector(conversation)) {
        const id = returnId
        returnId = undefined
        if (sessions.list.getSnapshot().byId?.[id]) uiWorkspace.openSession(id)
      }
      return
    }
    if (!nav?.matches(PANEL_NAV_SELECTOR)
      || button.hasAttribute('aria-haspopup') || button.getAttribute('aria-disabled') === 'true'
      || button !== button.parentElement.querySelector('button')) return
    // Capture before the host releases mainView. Subsequent panels share the same return target.
    const current = currentMainSessionId(sessions.list.getSnapshot())
    if (frame.querySelector(conversation) || !returnId) returnId = current
    if (collapsed || pending != null) return
    // Let the launcher finish before the host swaps the wide sidebar for its rail.
    pending = requestAnimationFrame(() => {
      pending = undefined
      if (!frame.isConnected || frame.hasAttribute('data-sidebar-drawer') || frame.querySelector(conversation)
        || frame.getAttribute('data-sidebar-collapsed') === 'true') return
      frame.querySelector(`${SIDEBAR_SEAT} [data-sidebar-toggle]`)?.click()
    })
  }
  doc.addEventListener('click', onClick, true)
  return () => {
    doc.removeEventListener('click', onClick, true)
    if (pending != null) cancelAnimationFrame(pending)
  }
}

/** Snap just the sidebar swap so the centre column cannot paint over the rail. */
export function mountSidebarSnapGuard() {
  if (!globalThis.document?.body || typeof MutationObserver !== 'function') return noop
  const root = document.documentElement
  let timer
  const release = () => root.removeAttribute(SIDEBAR_SNAP_ATTR)
  const observer = new MutationObserver(records => {
    if (!records.some(record => record.attributeName === 'data-sidebar-collapsed')) return
    root.setAttribute(SIDEBAR_SNAP_ATTR, '')
    clearTimeout(timer)
    timer = setTimeout(release, 250)
  })
  observer.observe(document.body, { attributes: true, subtree: true, attributeFilter: ['data-sidebar-collapsed'] })
  return () => {
    observer.disconnect()
    clearTimeout(timer)
    release()
  }
}

/** Hand scrolling back to the sidebar only when the pinned nav hits an edge. */
export function mountPinnedNavWheelGuard() {
  if (!globalThis.window?.addEventListener) return noop
  const onWheel = event => {
    const dy = Number(event.deltaY)
    if (event.defaultPrevented || event.ctrlKey || !dy || Math.abs(event.deltaX ?? 0) > Math.abs(dy)) return
    const nav = elementOf(event.target)?.closest('nav')
    if (!nav?.matches(ACTIVITY_NAV_SELECTOR_EXPORT)) return
    const max = nav.scrollHeight - nav.clientHeight
    const top = nav.scrollTop ?? 0
    if (max >= 1 && (dy > 0 ? top < max - 0.5 : top > 0.5)) event.stopPropagation()
  }
  window.addEventListener('wheel', onWheel, { capture: true, passive: true })
  return () => window.removeEventListener('wheel', onWheel, { capture: true })
}

/** Pointer and keyboard can occupy different controls. Return to the other one on exit. */
function trackButton(selector, show) {
  if (!globalThis.document?.addEventListener) return noop
  let focused, hovered, active, release
  function activate(button) {
    if (button === active) return
    release?.()
    active = button
    release = button && show(button, resume)
  }
  function resume() {
    // The other control can have been replaced while this one was active.
    if (!focused?.isConnected || !focused.matches(selector)) focused = null
    if (!hovered?.isConnected || !hovered.matches(selector)) hovered = null
    activate(focused || hovered)
  }
  const enter = event => {
    const focus = event.type === 'focusin'
    const button = elementOf(event.target)?.closest('button')
    if (!button || button === (focus ? focused : hovered)) return
    if (!button.closest(SIDEBAR_SEAT + ', [data-chat-toolbox-dock-host]') || !button.matches(selector)) return
    if (focus) focused = button
    else hovered = button
    activate(button)
  }
  const leave = event => {
    const focus = event.type === 'focusout'
    const button = focus ? focused : hovered
    if (!button?.contains(event.target) || (event.relatedTarget?.nodeType && button.contains(event.relatedTarget))) return
    if (focus) focused = null
    else hovered = null
    resume()
  }
  const events = { pointerover: enter, focusin: enter, pointerout: leave, focusout: leave }
  for (const [type, fn] of Object.entries(events)) document.addEventListener(type, fn, true)
  return () => {
    for (const [type, fn] of Object.entries(events)) document.removeEventListener(type, fn, true)
    release?.()
  }
}

/** Native title bubbles are pointer-only. Show the same hint on keyboard focus. */
function focusHint(button, label) {
  const doc = button.ownerDocument
  if (!doc?.body || doc.activeElement !== button || !button.matches(':focus-visible') || button.hasAttribute('aria-describedby')) return
  const tip = doc.createElement('div')
  tip.className = 'dsh-mr-tooltip'
  tip.setAttribute('role', 'tooltip')
  tip.textContent = label
  doc.body.appendChild(tip)
  const rect = button.getBoundingClientRect()
  tip.style.left = `${Math.max(8, Math.min(rect.right + 8, doc.documentElement.clientWidth - tip.offsetWidth - 8))}px`
  tip.style.top = `${Math.max(8, Math.min(rect.top, doc.documentElement.clientHeight - tip.offsetHeight - 8))}px`
  const dismiss = () => {
    tip.remove()
    doc.removeEventListener('keydown', escape, true)
    doc.removeEventListener('scroll', dismiss, true)
    button.removeEventListener('blur', dismiss)
  }
  const escape = event => { if (event.key === 'Escape') dismiss() }
  doc.addEventListener('keydown', escape, true)
  doc.addEventListener('scroll', dismiss, true)
  button.addEventListener('blur', dismiss)
  return dismiss
}

/** Borrow a native title only for the interaction. Preserve host updates on release. */
export function mountActivityBarTitles() {
  return trackButton(ACTIVITY_BAR_BUTTON_SELECTOR_EXPORT, button => {
    const original = button.getAttribute('title')
    const label = original || button.getAttribute('aria-label') || button.textContent?.trim()
    if (!label) return
    const hint = buttonHint(button, label)
    if (hint !== original) button.setAttribute('title', hint)
    const dismiss = focusHint(button, hint)
    return () => {
      dismiss?.()
      if (hint === original || button.getAttribute('title') !== hint) return
      if (original === null) button.removeAttribute('title')
      else button.setAttribute('title', original)
    }
  })
}

/** Match a described tooltip first. Older hosts expose only the visible text. */
function tooltipFor(button) {
  const ids = button.getAttribute('aria-describedby')?.trim()
  for (const id of ids ? ids.split(/\s+/) : []) {
    const bubble = document.getElementById(id)?.closest(TIP)
    if (bubble && !bubble.contains(button)) return bubble
  }
  const label = button.getAttribute('aria-label')?.trim()
  if (!label) return null
  let match = null
  for (const bubble of document.body.querySelectorAll(TIP)) {
    if (bubble.contains(button) || bubble.textContent.trim() !== label || !bubble.offsetHeight) continue
    if (match) return null // Ambiguous labels must not move another control's popup.
    match = bubble
  }
  return match
}

/** Keep the session-action hint clear of the account button at the foot of the rail. */
export function mountFootActionTooltipPlacement() {
  if (typeof MutationObserver !== 'function') return noop
  return trackButton(ACTION, (button, resume) => {
    let tip, positioned
    function clear() {
      tip?.removeAttribute('data-mr-session-tip')
      tip?.style.removeProperty('--dsh-mr-tip-inset')
    }
    function place() {
      const next = tooltipFor(button)
      if (tip !== next) clear()
      tip = next
      if (!tip) return
      const rect = button.getBoundingClientRect()
      const left = Math.max(12, Math.min(rect.left, window.innerWidth - tip.offsetWidth - 12))
      // Anchor the lower edge so a second line or a late font cannot cover the control.
      const vertical = rect.top >= tip.offsetHeight + 18
        ? `auto auto ${window.innerHeight - rect.top + 6}px`
        : `${Math.max(12, Math.min(rect.bottom + 6, window.innerHeight - tip.offsetHeight - 12))}px auto auto`
      tip.style.setProperty('--dsh-mr-tip-inset', `${vertical} ${left}px`)
      tip.setAttribute('data-mr-session-tip', '')
      positioned = tip.style.cssText
    }
    function affectsTip({ target, attributeName, addedNodes, removedNodes }) {
      if (target === tip && attributeName === 'style') return tip.style.cssText !== positioned
      if (target === button || target === tip || target === document.documentElement || attributeName === 'data-side') return true
      if (attributeName && target.contains(button)) return true
      if (elementOf(target)?.closest('[data-side]')) return true
      for (const nodes of [addedNodes, removedNodes]) {
        for (const node of nodes) if (node.matches?.('[data-side]') || node.querySelector?.('[data-side]')) return true
      }
      return false
    }
    const observer = new MutationObserver(records => {
      if (!button.isConnected) return resume()
      if (!records.some(affectsTip)) return
      if (button.matches(ACTION)) place()
      else resume()
    })
    // The dock stores its height on html. Chat output must not force layout.
    observer.observe(document.documentElement, { childList: true, attributeFilter: ['style'] })
    observer.observe(document.body, {
      childList: true, subtree: true, characterData: true,
      attributeFilter: ['data-side', 'style', 'aria-label', 'aria-describedby', 'role', 'id', 'data-slot', 'data-sidebar-collapsed'],
    })
    window.addEventListener('resize', place)
    place()
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', place)
      clear()
    }
  })
}
