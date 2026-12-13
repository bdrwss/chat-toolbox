/**
 * Right-click menu on the sidebar's global panel launchers (插件 / 插件市场 /
 * 自动化任务 / Bots …).
 *
 * The launcher list belongs to the host sidebar plugin, and its pin state lives
 * in that plugin's module-private store: nothing outside can read or set it.
 * The one public handle is the row's own unpin control — the labelled pin
 * button the host renders beside a pinned launcher (tooltip
 * "从左侧栏取消固定"). This menu therefore clicks that control instead of
 * re-implementing pinning: the pin list, the focus handoff back to the "更多"
 * launcher and the launcher's disappearance all stay the host's own behavior.
 *
 * Selectors are structural because host class names are CSS-module generated.
 * A row is only offered the menu while it actually carries that control, so the
 * fixed "plugins" launcher and the collapsed rail (no unpin control) get the
 * platform's default context menu, as before.
 */

import React from 'react'

/** Target family contributed to the shared context menu. */
export const PANEL_MENU_KIND = 'sidebarPanel'
export const PANEL_MENU_ID = 'chat-toolbox/panel-unpin'
/** Keyed `contextMenu.icon` occupant drawn at the item's left edge. */
export const PANEL_UNPIN_ICON_KEY = 'chat-toolbox.panel-unpin'
/** Marker set on the shared popup only while this menu owns it. */
export const PANEL_MENU_ATTR = 'data-chat-toolbox-panel-menu'
const MENU_POPUP_SELECTOR = '[data-context-menu]'
const PANEL_MENU_STYLE_ATTR = 'data-chat-toolbox-panel-menu-styles'

/**
 * The shared popup reserves a 144px (156px compact) floor for the host's
 * multi-item menus, which leaves a blank strip beside a single short label.
 * This menu holds one item, so release the floor and let the popup — and with
 * it the item's background and hover target — hug its content.
 */
export const PANEL_MENU_STYLES = `
[${PANEL_MENU_ATTR}] {
  min-width: 0 !important;
}
`
/** Keep the unpin item above host session/file items in the same popup. */
const PANEL_MENU_ORDER = 10
const SIDEBAR_SEAT = "[data-slot='sidebar']"
/** The expanded sidebar's scroll region; the panel nav is its direct child. */
const SCROLLPORT_ATTR = 'data-sidebar-scrollport'

/**
 * Filled pushpin, the glyph the host's own unpin control uses (pin-fill).
 * Exported for the sidebar dock, whose account-menu pin items share the glyph.
 */
export const PIN_BODY = 'M9.96976 1.70572L13.1554 3.93629L10.9019 8.12317L11.5158 11.605L10.7192 12.7427L2.52767 7.00693L3.3243 5.86922L6.80612 5.25528L9.96976 1.70572Z'
export const PIN_NEEDLE = 'M6.05285 9.47511C6.27284 9.16094 6.70586 9.08458 7.02003 9.30457C7.3342 9.52455 7.41055 9.95757 7.19057 10.2717L3.98587 14.4708L3.21223 13.9291L6.05285 9.47511Z'

/**
 * Menu-row pin glyph. Drawn from the host icon set's `pin-fill` paths so the
 * item's icon is the same pushpin the refactored launcher row shows; kept
 * inline so the menu never depends on the host sprite being mounted.
 * @param props - `size` in CSS pixels, 16 by default like the host icons.
 */
export function PanelUnpinIcon({ size = 16 }) {
  return React.createElement('svg', {
    xmlns: 'http://www.w3.org/2000/svg',
    viewBox: '0 0 16 16',
    width: size,
    height: size,
    fill: 'none',
    strokeWidth: 1,
    'aria-hidden': 'true',
    focusable: 'false',
  },
  React.createElement('path', {
    d: PIN_BODY, fill: 'currentColor', stroke: 'currentColor', strokeLinejoin: 'round',
  }),
  React.createElement('path', { d: PIN_NEEDLE, fill: 'currentColor' }))
}

/**
 * Register the keyed icon occupant for the menu item.
 * @param slots - Client slot service.
 * @param key - Icon key the contribution resolves to.
 * @returns A disposer that withdraws the icon.
 */
export function registerPanelMenuIcons(slots, key = PANEL_UNPIN_ICON_KEY) {
  if (!slots || typeof slots.inject !== 'function' || typeof slots.register !== 'function') return () => {}
  return slots.inject('contextMenu.icon', () => slots.register({ name: 'contextMenu.icon', key }, PanelUnpinIcon))
}

/** Resolve a node that can run `closest` (text nodes fall back to their parent). */
function closestNode(node) {
  if (node === null || typeof node !== 'object') return null
  if (typeof node.closest === 'function') return node
  const parent = node.parentElement
  return parent && typeof parent.closest === 'function' ? parent : null
}

/**
 * The panel row owning a node: the direct child of the sidebar's panel nav.
 * That nav is the one the sidebar shell mounts directly inside the expanded
 * scroll region ([data-sidebar-scrollport] > nav); the workspace/session tree,
 * the settings foot and the "更多" menu anchor all sit elsewhere, so a session
 * row can never be mistaken for a launcher.
 * @param node - event target inside the sidebar.
 * @returns The row element, or null when the node is not a panel launcher.
 */
export function panelRowOf(node) {
  const element = closestNode(node)
  const button = element?.closest('button[aria-label]')
  if (!button || typeof button.parentElement?.closest !== 'function') return null
  const nav = button.parentElement.closest('nav')
  if (!nav || typeof nav.closest !== 'function' || !nav.closest(SIDEBAR_SEAT)) return null
  const scrollport = nav.parentElement
  if (!scrollport || typeof scrollport.hasAttribute !== 'function' || !scrollport.hasAttribute(SCROLLPORT_ATTR)) return null
  let row = button
  while (row.parentElement && row.parentElement !== nav) row = row.parentElement
  return row.parentElement === nav ? row : null
}

/**
 * The host's own unpin control in a panel row. A pinned launcher renders the
 * row button first and the pin button second; the "更多" anchor renders a single
 * button carrying `aria-haspopup`, so it never qualifies.
 * @param row - panel row element.
 * @returns The unpin button, or null when the row offers none.
 */
export function unpinControlOf(row) {
  if (!row || typeof row.querySelectorAll !== 'function') return null
  const buttons = row.querySelectorAll('button')
  if (!buttons || buttons.length < 2) return null
  const candidate = buttons[buttons.length - 1]
  if (candidate === buttons[0]) return null
  if (typeof candidate.getAttribute === 'function' && candidate.getAttribute('aria-haspopup')) return null
  return candidate
}

/**
 * Captured menu target for a gesture on a panel launcher.
 * @param node - event target.
 * @returns `{ label, nav, row }` when the launcher offers unpinning, else null.
 */
export function panelMenuTargetOf(node) {
  const row = panelRowOf(node)
  if (!row) return null
  if (!unpinControlOf(row)) return null
  const label = launcherLabelOf(row)
  if (label === '') return null
  return { label, nav: row.parentElement, row }
}

/** Accessible name of a launcher row (its first labelled button). */
export function launcherLabelOf(row) {
  const button = row?.querySelector?.('button[aria-label]')
  return button?.getAttribute?.('aria-label') ?? ''
}

/** The expanded sidebar's launcher column, when it is mounted. */
export function panelNav() {
  if (typeof document === 'undefined' || !document.body || typeof document.body.querySelector !== 'function') return null
  return document.body.querySelector(`${SIDEBAR_SEAT} [${SCROLLPORT_ATTR}] > nav`)
}

/** Find a mounted launcher row by its accessible name. */
export function findLauncherRow(label) {
  if (typeof label !== 'string' || label === '') return null
  const nav = panelNav()
  if (!nav) return null
  return rowByLabel(nav, label)
}

/** Re-find a launcher row by its accessible name after a re-render. */
function rowByLabel(nav, label) {
  const scope = nav && nav.isConnected !== false ? nav : (typeof document === 'undefined' ? null : document)
  if (!scope || typeof scope.querySelectorAll !== 'function') return null
  for (const button of scope.querySelectorAll('button[aria-label]')) {
    if (button.getAttribute?.('aria-label') !== label) continue
    const row = panelRowOf(button)
    if (row) return row
  }
  return null
}

/** Inject this menu's scoped popup styles; returns their disposer. */
function mountPanelMenuStyles() {
  if (typeof document === 'undefined' || !document.head || typeof document.createElement !== 'function') {
    return () => {}
  }
  const style = document.createElement('style')
  style.setAttribute(PANEL_MENU_STYLE_ATTR, '')
  style.textContent = PANEL_MENU_STYLES
  document.head.appendChild(style)
  return () => { style.remove() }
}

/** Mark the shared popup element; returns whether anything changed. */
function markPopup(attribute = PANEL_MENU_ATTR) {
  if (typeof document === 'undefined' || !document.body || typeof document.body.querySelectorAll !== 'function') return false
  let marked = false
  for (const popup of document.body.querySelectorAll(MENU_POPUP_SELECTOR)) {
    if (typeof popup.hasAttribute === 'function' && popup.hasAttribute(attribute)) continue
    popup.setAttribute(attribute, '')
    marked = true
  }
  return marked
}

/** Withdraw the marker; the overlay reuses one popup element across menus. */
function clearPopupMark(attribute = PANEL_MENU_ATTR) {
  if (typeof document === 'undefined' || !document.body || typeof document.body.querySelectorAll !== 'function') return
  for (const popup of document.body.querySelectorAll(`[${attribute}]`)) {
    if (typeof popup.removeAttribute === 'function') popup.removeAttribute(attribute)
  }
}

/**
 * Keep the popup marked only while this menu's target is the active one. The
 * overlay mounts the element after `active` flips to the target, so the marker
 * is applied on the next popup that appears and withdrawn on dismissal. Other
 * context menus (session, file, tab) never carry it, so their 144px floor stands.
 */
function trackActivePopup(contextMenus, kind, attribute = PANEL_MENU_ATTR) {
  if (typeof document === 'undefined' || typeof MutationObserver !== 'function' || !document.body) return () => {}
  const active = contextMenus?.active
  if (!active || typeof active.subscribe !== 'function' || typeof active.getSnapshot !== 'function') return () => {}
  let observer = null
  const start = () => {
    markPopup(attribute)
    if (observer) return
    observer = new MutationObserver((records) => {
      const appeared = records.some(record => [...(record.addedNodes ?? [])].some(node =>
        node?.nodeType === 1 && (node.matches?.(MENU_POPUP_SELECTOR) === true
          || node.querySelector?.(MENU_POPUP_SELECTOR) != null)))
      if (appeared) markPopup(attribute)
    })
    observer.observe(document.body, { childList: true, subtree: true })
  }
  const stop = () => {
    observer?.disconnect()
    observer = null
    clearPopupMark(attribute)
  }
  const unsubscribe = active.subscribe(() => {
    const target = active.getSnapshot()
    if (target != null && target.kind === kind) start()
    else stop()
  })
  return () => {
    unsubscribe?.()
    stop()
  }
}

/**
 * Mount the launcher context menu.
 * @param options - `contextMenus` service, `t` translator and optional ids.
 * @returns A disposer that withdraws the contribution and the listeners.
 */
export function mountPanelContextMenu({ contextMenus, t, kind = PANEL_MENU_KIND, id = PANEL_MENU_ID, order = PANEL_MENU_ORDER, iconKey = PANEL_UNPIN_ICON_KEY }) {
  if (!contextMenus || typeof contextMenus.register !== 'function' || typeof contextMenus.open !== 'function') {
    return () => {}
  }
  if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return () => {}
  const translate = typeof t === 'function' ? t : (key) => key
  let unregister
  try {
    unregister = contextMenus.register({
      id,
      target: kind,
      order,
      resolve: (target) => {
        const row = target?.row?.isConnected === false ? rowByLabel(target.nav, target.label) : target?.row
        const control = unpinControlOf(row)
        if (!control) return []
        return [{
          id: 'unpin',
          label: translate('panel.unpin'),
          icon: { key: iconKey },
          run: () => { control.click() },
        }]
      },
    })
  } catch {
    // Another copy of this contribution is already mounted (Client remount):
    // it owns the menu, so this mount adds nothing.
    return () => {}
  }
  const openAt = (event, target, point) => {
    event.preventDefault()
    event.stopPropagation()
    contextMenus.open({ kind, value: target }, point)
  }
  // A keyboard gesture has no pointer position; use the row's bottom edge.
  const anchorPoint = (target, x, y) => {
    if (x || y) return { x, y }
    const rect = target.row?.getBoundingClientRect?.()
    return { x: rect?.left ?? 0, y: rect?.bottom ?? 0 }
  }
  const onContextMenu = (event) => {
    if (!event || event.defaultPrevented) return
    if (typeof event.button === 'number' && event.button !== 2) return
    const target = panelMenuTargetOf(event.target)
    if (!target) return
    openAt(event, target, anchorPoint(target, event.clientX, event.clientY))
  }
  // Keyboard parity with the host's own menus: the Menu key or Shift+F10 opens
  // the same popup at the focused launcher's bottom edge.
  const onKeyDown = (event) => {
    if (!event || event.defaultPrevented || event.repeat) return
    if (event.ctrlKey || event.altKey || event.metaKey) return
    if (!(event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey))) return
    const target = panelMenuTargetOf(event.target)
    if (!target) return
    openAt(event, target, anchorPoint(target, 0, 0))
  }
  const disposeStyles = mountPanelMenuStyles()
  const untrackPopup = trackActivePopup(contextMenus, kind)
  document.addEventListener('contextmenu', onContextMenu, true)
  document.addEventListener('keydown', onKeyDown, true)
  return () => {
    document.removeEventListener('contextmenu', onContextMenu, true)
    document.removeEventListener('keydown', onKeyDown, true)
    untrackPopup()
    disposeStyles()
    try { unregister() } catch { /* contribution already withdrawn */ }
  }
}