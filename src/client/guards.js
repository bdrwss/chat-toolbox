/**
 * DOM-level guards supporting the sidebar activity bar. Each mount returns a
 * disposer; all listeners and observers are removed on dispose.
 */

import { ACTIVITY_BAR_BUTTON_SELECTOR_EXPORT, ACTIVITY_NAV_SELECTOR_EXPORT, SIDEBAR_SNAP_ATTR } from './styles/activity-bar.js'

/**
 * The frame animates its grid tracks on a sidebar toggle, but paints the centre
 * column above the rail. Until the first track reaches the rail's 46px, the
 * centre's white edge sweeps across the navigation instead of the sidebar
 * covering it. Mark only the commits that change `data-sidebar-collapsed`, so
 * that one swap applies without the track/root-width transition; unrelated
 * frame animations keep theirs.
 * @returns A disposer that stops observing and clears the mark.
 */
export function mountSidebarSnapGuard() {
  if (typeof document === 'undefined' || typeof MutationObserver !== 'function' || !document.body) {
    return () => {}
  }
  const root = document.documentElement
  let timer = null
  const release = () => {
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
    root.removeAttribute(SIDEBAR_SNAP_ATTR)
  }
  const observer = new MutationObserver((records) => {
    if (!records.some(record => record.type === 'attributes' && record.attributeName === 'data-sidebar-collapsed')) return
    root.setAttribute(SIDEBAR_SNAP_ATTR, '')
    if (timer !== null) clearTimeout(timer)
    timer = setTimeout(release, 250)
  })
  observer.observe(document.body, {
    attributes: true,
    subtree: true,
    attributeFilter: ['data-sidebar-collapsed'],
  })
  return () => {
    observer.disconnect()
    release()
  }
}

/**
 * When the pinned sidebar <nav> overflows (short viewport or many pinned panels),
 * let wheel events scroll <nav> natively while it has room in the wheel direction
 * instead of being intercepted by SidebarRoot's scroll-handoff listener.
 */
export function mountPinnedNavWheelGuard() {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return () => {}
  const onWheel = (event) => {
    if (event.defaultPrevented || event.ctrlKey) return
    const deltaX = Number(event.deltaX ?? 0)
    const deltaY = Number(event.deltaY ?? 0)
    if (deltaY === 0 || Math.abs(deltaX) > Math.abs(deltaY)) return
    const rawTarget = event.target
    const target = rawTarget && typeof rawTarget === 'object'
      ? (typeof rawTarget.closest === 'function' ? rawTarget : rawTarget.parentElement)
      : null
    if (!target || typeof target.closest !== 'function') return
    const nav = target.closest(ACTIVITY_NAV_SELECTOR_EXPORT)
    if (!nav) return
    const maxScroll = (nav.scrollHeight ?? 0) - (nav.clientHeight ?? 0)
    if (maxScroll < 1) return
    const scrollTop = nav.scrollTop ?? 0
    const canScrollDown = deltaY > 0 && scrollTop < maxScroll - 0.5
    const canScrollUp = deltaY < 0 && scrollTop > 0.5
    if (canScrollDown || canScrollUp) {
      event.stopPropagation()
    }
  }
  window.addEventListener('wheel', onWheel, { capture: true, passive: true })
  return () => { window.removeEventListener('wheel', onWheel, { capture: true }) }
}

/**
 * The icon-only activity bar hides the panel labels, and the sidebar's own
 * tooltip is disabled in wide mode, so mirror each button's accessible name into
 * a native `title` on hover/focus. Titles added here are removed on dispose.
 */
export function mountActivityBarTitles() {
  if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return () => {}
  const touched = new Set()
  const onEnter = (event) => {
    const raw = event.target
    const target = raw && typeof raw === 'object'
      ? (typeof raw.closest === 'function' ? raw : raw.parentElement)
      : null
    if (!target || typeof target.closest !== 'function') return
    const button = target.closest(ACTIVITY_BAR_BUTTON_SELECTOR_EXPORT)
    if (!button) return
    // The docked update icon owns a richer, phase-specific tooltip
    // (e.g. "新版本：0.3.0-rc.1"); never overwrite it with the short label.
    if (button.hasAttribute?.('data-chat-toolbox-update-icon')) return
    const label = button.getAttribute('aria-label')
    if (!label || button.getAttribute('title') === label) return
    button.setAttribute('title', label)
    touched.add(button)
  }
  document.addEventListener('pointerover', onEnter, true)
  document.addEventListener('focusin', onEnter, true)
  return () => {
    document.removeEventListener('pointerover', onEnter, true)
    document.removeEventListener('focusin', onEnter, true)
    for (const button of touched) button.removeAttribute('title')
    touched.clear()
  }
}

/**
 * Additive session actions (DeepSeek chat import) stack at the foot of the icon
 * column. The host opens their tooltip below the button (wide) or beside it
 * (rail); below lands on the account avatar and clips the bubble's first words.
 * While one of those buttons is hovered or focused, move its own bubble so it
 * floats ABOVE the button, left-aligned to the button and clamped to the
 * viewport. Detection is structural but descendant-based: any labelled button
 * inside the sidebar's session-action seat qualifies, whatever wrappers the
 * host renders between the seat and the button. The bubble disappears with the
 * hover like any host tooltip — this guard only moves it.
 */
const FOOT_TOOLTIP_GAP = 6

export function mountFootActionTooltipPlacement() {
  if (typeof document === 'undefined' || typeof document.addEventListener !== 'function' || typeof MutationObserver !== 'function') return () => {}
  let active = null
  let observer = null
  const place = () => {
    if (!active || !active.isConnected) return
    const label = active.getAttribute('aria-label')
    if (!label) return
    const rect = active.getBoundingClientRect()
    for (const bubble of document.body.querySelectorAll('[data-side]')) {
      if (bubble === active || bubble.contains(active) || (bubble.textContent?.trim() ?? '') !== label.trim()) continue
      const width = bubble.offsetWidth
      const margin = 12
      const maxLeft = Math.max(margin, window.innerWidth - width - margin)
      const left = Math.min(Math.max(margin, rect.left), maxLeft)
      const top = Math.max(margin, rect.top - FOOT_TOOLTIP_GAP)
      const nextLeft = `${left}px`
      const nextTop = `${top}px`
      if (bubble.style.left !== nextLeft) bubble.style.left = nextLeft
      if (bubble.style.top !== nextTop) bubble.style.top = nextTop
      // Park the bubble's baseline just above the button: translate(-50%,-100%)
      // from the host would offset it wrongly after our left/top override.
      if (bubble.style.transform !== 'none') bubble.style.transform = 'none'
    }
  }
  const stop = () => {
    observer?.disconnect()
    observer = null
    active = null
  }
  const onEnter = (event) => {
    const raw = event.target
    const target = raw && typeof raw === 'object' && typeof raw.closest === 'function' ? raw : raw?.parentElement
    if (!target || typeof target.closest !== 'function') return
    // Candidate trigger: any labelled button inside the sidebar's session-action seat.
    const button = target.closest("[data-slot='sidebar'] [data-slot='sidebar.session.action'] button[aria-label]")
    if (!button || button === active) return
    stop()
    active = button
    observer = new MutationObserver(place)
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'data-side'] })
    place()
  }
  const onLeave = (event) => {
    if (!active) return
    const next = event.relatedTarget
    if (next && typeof next === 'object' && active.contains(next)) return
    stop()
  }
  document.addEventListener('pointerover', onEnter, true)
  document.addEventListener('focusin', onEnter, true)
  document.addEventListener('pointerout', onLeave, true)
  document.addEventListener('focusout', onLeave, true)
  return () => {
    document.removeEventListener('pointerover', onEnter, true)
    document.removeEventListener('focusin', onEnter, true)
    document.removeEventListener('pointerout', onLeave, true)
    document.removeEventListener('focusout', onLeave, true)
    stop()
  }
}
