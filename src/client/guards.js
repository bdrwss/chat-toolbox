/** DOM guards installed only while the sidebar activity bar is enabled. */
import { ACTIVITY_BAR_BUTTON_SELECTOR_EXPORT, ACTIVITY_NAV_SELECTOR_EXPORT, SIDEBAR_SNAP_ATTR } from './styles/activity-bar.js'
import { elementOf } from './utils.js'

const noop = () => {}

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
    const nav = elementOf(event.target)?.closest(ACTIVITY_NAV_SELECTOR_EXPORT)
    if (!nav) return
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
    const button = elementOf(event.target)?.closest('button[aria-label]')
    if (!button || button === (focus ? focused : hovered) || !button.matches(selector)) return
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

/** Mirror hidden labels without taking ownership of a title supplied by the Host. */
export function mountActivityBarTitles() {
  return trackButton(ACTIVITY_BAR_BUTTON_SELECTOR_EXPORT, button => {
    const label = button.getAttribute('aria-label')
    if (!label || button.hasAttribute('title') || button.hasAttribute('data-chat-toolbox-update-icon')) return
    button.setAttribute('title', label)
    return () => {
      if (button.getAttribute('title') === label) button.removeAttribute('title')
    }
  })
}

const ACTION = "[data-slot='sidebar'] [data-slot='sidebar.session.action'] button[aria-label]"
const TIP = '[data-side]:is([role="tooltip"], :not([role])):not(:has([role="menu"], [role="dialog"], [role="listbox"], button, input, a[href]))'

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
