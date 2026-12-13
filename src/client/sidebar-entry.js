/**
 * Sidebar entry dock: plugin buttons that live in the sidebar footer
 * (`sidebar.footer.action` — ds-harness-remote's「Remote」seat and any other
 * plugin's) become icon buttons in the activity-bar column, above the
 * account/avatar launcher, and can be unpinned into the account menu.
 *
 * How it stays safe: the occupants are React trees owned by other plugins, so
 * nothing here re-parents or re-renders them. The dock only marks each occupant
 * element with `data-chat-toolbox-dock-state`:
 *
 * - `docked` — the activity-bar stylesheet (see `styles/activity-bar.js`)
 *   positions the whole footer lane as a stacked icon column above the avatar;
 *   the lane's narrowed width also trips the host's own footer-lane contract,
 *   so a labelled entry (Remote renders name + exit link when there is room)
 *   renders itself icon-only without any per-plugin styling here.
 * - `menu` — the occupant is hidden (`display:none`) and listed in the account
 *   menu as a「取消固定」 action row: the pin glyph plus the label, where the
 *   row itself is the pin action that puts the entry back into the nav column.
 *
 * Unpinning is persisted under the button's accessible name in the plugin's
 * existing `panelPins` config field — the same volatile list the panel
 * launchers use. The two label sets are disjoint: `mountPanelPins` replays a
 * stored name by clicking a panel row's native unpin control, and a footer
 * name never matches a panel row, so the replay simply skips it.
 */

import { readPanelPins, writePanelPins, panelPinList } from './panel-pins.js'
import { PANEL_UNPIN_ICON_KEY, PIN_BODY, PIN_NEEDLE } from './panel-menu.js'

/** The footer seat DSH renders directly above the Settings/account launcher. */
export const FOOTER_SLOT = 'sidebar.footer.action'
/** State marker set on a footer occupant; also the stylesheet's hook. */
export const DOCK_STATE_ATTR = 'data-chat-toolbox-dock-state'
/** The occupant paints in the icon column above the avatar. */
export const DOCKED_VALUE = 'docked'
/** The occupant is unpinned: hidden from the column, listed in the account menu. */
export const MENU_VALUE = 'menu'
/** Root CSS variable carrying the docked-entry count, so neighbouring pinned
    stacks (session import, DS Bot's return action) shift above the column. */
export const DOCK_COUNT_VAR = '--dsh-mr-dock-count'
/** Marks an account-menu popup this module already injected items into. */
const DOCK_MENU_ATTR = 'data-chat-toolbox-dock-menu'
/** Marker on one injected menu row (an unpinned footer entry). */
export const DOCK_MENU_ROW_ATTR = 'data-chat-toolbox-dock-menu-row'
/** Class of the row's label span. */
export const DOCK_MENU_LABEL_CLASS = 'chat-toolbox-dock-menu-label'
/** Marker on the row's pin glyph button (visible on row hover only). */
export const DOCK_MENU_PIN_ATTR = 'data-chat-toolbox-dock-menu-pin'
/** Shared context-menu target kind for a docked footer entry. */
export const DOCK_MENU_KIND = 'sidebarDock'
/** Stylesheet for the injected account-menu rows. */
export const DOCK_MENU_STYLES = `
[${DOCK_MENU_ROW_ATTR}] {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 8px;
  /* Auto width + stretch lets the measured native horizontal margins be
     subtracted from the popup width instead of overflowing at 100% + margin. */
  width: auto;
  align-self: stretch;
  margin: 0;
  padding: 4px 8px;
  border-radius: var(--dsw-radius-md, 8px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 14px;
  line-height: 22px;
  /* This row is a <div>, unlike the native <button> items: without an explicit
     start alignment the label (which flex-grows over the remaining width)
     centers under the menu's inherited text-align and its text starts
     further right than the native labels. */
  text-align: start;
  justify-content: flex-start;
  /* The row runs the entry's own button on click (the pin glyph inside it
     stops propagation, so it only pins). */
  cursor: pointer;
}

[${DOCK_MENU_ROW_ATTR}]:hover {
  background: var(--dsw-alias-interactive-bg-hover);
}

.${DOCK_MENU_LABEL_CLASS} {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-align: start;
}

/* The entry's own icon: same glyph and size as its nav-bar button. Its
   inline gap is the row's flex gap alone — adding a margin here would double
   the icon-to-label spacing against the native menu items. */
[${DOCK_MENU_ROW_ATTR}] > svg {
  flex: none;
  width: 16px;
  height: 16px;
}

/* The pin glyph sits at the row's right edge and stays hidden until the row
   itself is hovered; leaving the row hides it again. Its height matches the
   row's 22px text line so revealing it never inflates the row (and with it the
   whole menu) on hover. */
[${DOCK_MENU_PIN_ATTR}] {
  flex: none;
  display: none;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  min-width: 22px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}

[${DOCK_MENU_ROW_ATTR}]:hover [${DOCK_MENU_PIN_ATTR}] {
  display: inline-flex;
}

[${DOCK_MENU_PIN_ATTR}]:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}

[${DOCK_MENU_PIN_ATTR}] svg {
  width: 14px;
  height: 14px;
}
`
/** Coalesce the DOM churn of one interaction into a single rescan. */
const SCAN_DEBOUNCE_MS = 150
/** How long after an account-trigger click a popup counts as the account menu. */
const MENU_PENDING_MS = 2000
/** A popup with more buttons than this is a page remount, not the account menu. */
const MENU_BUTTON_LIMIT = 30

const ACCOUNT_TRIGGER_SELECTORS = [
  "[class*='settingsArea'] button[aria-haspopup='menu']",
  '.bt-settings-row button[aria-haspopup="menu"]',
]
/** Text that only the account menu (sign out / sign in / settings) carries. */
const ACCOUNT_ITEM_TEXT = /sign\s?-?in|sign\s?-?out|设置|Settings|登录|登入|退出|登出|サインイン|サインアウト|로그인|로그아웃|ログイン/i

/** Element check that survives a test double without `instanceof Element`. */
function isElement(node) {
  return node !== null && typeof node === 'object' && node.nodeType === 1
}

/**
 * The footer occupant owning a node: the `[data-slot]` element the host renders
 * for one `sidebar.footer.action` contribution.
 * @param node - event target inside the sidebar.
 * @returns The occupant element, or null when the node is not a footer entry.
 */
export function footerOccupantOf(node) {
  const element = node && typeof node.closest === 'function' ? node : node?.parentElement
  return typeof element?.closest === 'function' ? element.closest(`[data-slot='${FOOTER_SLOT}']`) : null
}

/** The occupant's primary button: its own labelled button, or the only one inside. */
export function dockButtonOf(occupant) {
  if (!isElement(occupant) || typeof occupant.querySelector !== 'function') return null
  const labelled = occupant.querySelector('button[aria-label]')
  if (labelled) return labelled
  const buttons = occupant.querySelectorAll('button')
  return buttons && buttons.length === 1 ? buttons[0] : null
}

/** The label a footer entry is pinned and listed by (its accessible name). */
export function dockLabelOf(occupant) {
  const button = dockButtonOf(occupant)
  if (!button || typeof button.getAttribute !== 'function') return ''
  return button.getAttribute('aria-label') || button.getAttribute('title') || (button.textContent ?? '').trim()
}

/** Whether a label paints in the column. An empty pin list pins everything. */
export function dockVisible(label, pins) {
  if (label === '') return true
  const list = panelPinList(pins)
  return list.length === 0 || !list.includes(label)
}

/**
 * Turn measured native-menu-item geometry into inline styles for an injected
 * row, so its icon and label start at exactly the same x positions as the
 * host's own items regardless of the host's padding or icon-slot width.
 *
 * Pure (no DOM) so the geometry maths stays testable.
 * @param {object | null | undefined} m - measured metrics.
 * @returns {{row: object, icon: object} | null} style declarations.
 */
export function dockRowAlignment(m) {
  if (!m || !Number.isFinite(m.itemLeft)) return null
  const row = {}
  const icon = {}
  if (m.marginLeft) row.marginLeft = m.marginLeft
  if (m.marginRight) row.marginRight = m.marginRight
  if (Number.isFinite(m.itemHeight) && m.itemHeight > 0) {
    row.minHeight = `${Math.round(m.itemHeight)}px`
  }
  const textOffset = Number.isFinite(m.textLeft) ? m.textLeft - m.itemLeft : null
  if (Number.isFinite(m.iconLeft) && Number.isFinite(m.iconWidth)) {
    const iconOffset = m.iconLeft - m.itemLeft
    if (iconOffset >= 0) row.paddingLeft = `${iconOffset}px`
    if (textOffset != null) {
      // Includes any trailing space inside the host's icon slot, which is
      // exactly what puts the native label at its measured x.
      row.gap = `${Math.max(0, textOffset - (iconOffset + m.iconWidth))}px`
    }
    icon.width = `${m.iconWidth}px`
    icon.height = `${m.iconWidth}px`
  } else if (textOffset != null) {
    // No icon geometry: assume our 16px glyph + 8px gap and solve the padding.
    row.paddingLeft = `${Math.max(0, textOffset - 24)}px`
  }
  return { row, icon }
}

/** Left edge of the item's first non-space text character, when measurable. */
function firstTextLeft(item, doc) {
  if (!doc || typeof doc.createTreeWalker !== 'function' || typeof doc.createRange !== 'function') return null
  let walker
  try {
    // 4 === NodeFilter.SHOW_TEXT; avoids depending on a global NodeFilter.
    walker = doc.createTreeWalker(item, 4, null)
  } catch {
    return null
  }
  let node = walker?.nextNode()
  while (node) {
    const value = node.nodeValue ?? ''
    const offset = value.search(/\S/)
    if (offset >= 0) {
      try {
        const range = doc.createRange()
        range.setStart(node, offset)
        range.setEnd(node, offset + 1)
        return range.getBoundingClientRect()?.left ?? null
      } catch {
        return null
      }
    }
    node = walker.nextNode()
  }
  return null
}

/**
 * Measure the first native button of an account-menu popup. Returns null in
 * test DOMs / before layout, in which case the stylesheet defaults apply.
 */
function measureNativeMenuItem(container, view) {
  const item = container?.querySelector?.('button')
  if (!item || typeof item.getBoundingClientRect !== 'function') return null
  const rect = item.getBoundingClientRect()
  if (!rect || !(rect.width > 0) || !(rect.height > 0)) return null
  const doc = item.ownerDocument
  const computed = view && typeof view.getComputedStyle === 'function' ? view.getComputedStyle(item) : null
  const iconNode = item.querySelector?.('svg')
  const iconRect = iconNode && typeof iconNode.getBoundingClientRect === 'function'
    ? iconNode.getBoundingClientRect()
    : null
  const textLeft = firstTextLeft(item, doc)
  return {
    itemLeft: rect.left,
    itemHeight: rect.height,
    marginLeft: computed?.marginLeft,
    marginRight: computed?.marginRight,
    iconLeft: iconRect && iconRect.width > 0 ? iconRect.left : undefined,
    iconWidth: iconRect && iconRect.width > 0 ? iconRect.width : undefined,
    textLeft: textLeft ?? undefined,
  }
}

/**
 * Mount the sidebar entry dock for the current Client lifetime.
 *
 * @param options - `form` (plugin config form persisting `panelPins`), `t`,
 *   optional `contextMenus` (the shared context-menu service) and `iconKey`.
 * @returns A disposer that clears every marker and listener.
 */
export function mountSidebarEntryDock({ form, t, contextMenus, iconKey = PANEL_UNPIN_ICON_KEY } = {}) {
  if (typeof document === 'undefined' || !document.body) return () => {}
  const translate = typeof t === 'function' ? t : (key, params) => {
    let text = key
    for (const [k, v] of Object.entries(params ?? {})) text = text.replaceAll(`{${k}}`, String(v))
    return text
  }
  const state = {
    disposed: false,
    occupants: new Map(),
    pins: readPanelPins(form),
    writes: Promise.resolve(),
    observer: null,
    scanTimer: null,
    menuObserver: null,
    menuStyle: null,
    pendingUntil: 0,
    accountTrigger: null,
    unregister: null,
    menuReady: false,
  }

  /* --- pin state ---------------------------------------------------------- */

  const persist = (label, hidden) => {
    state.writes = state.writes.then(async () => {
      const current = readPanelPins(form)
      const next = hidden
        ? (current.includes(label) ? current : [...current, label])
        : current.filter(entry => entry !== label)
      if (next.length === current.length && next.every((entry, index) => entry === current[index])) return
      await writePanelPins(form, next)
    }).then(() => {}, () => {})
  }

  const setHidden = (label, hidden) => {
    if (label === '') return
    state.pins = hidden
      ? [...new Set([...state.pins, label])]
      : state.pins.filter(entry => entry !== label)
    apply()
    persist(label, hidden)
  }

  /* --- scan & apply -------------------------------------------------------- */

  const footerOccupants = () => {
    if (typeof document.body.querySelectorAll !== 'function') return []
    return [...document.body.querySelectorAll(`[data-slot='${FOOTER_SLOT}']`)]
  }

  const apply = () => {
    let docked = 0
    for (const occupant of footerOccupants()) {
      const label = dockLabelOf(occupant)
      state.occupants.set(occupant, label)
      const visible = dockVisible(label, state.pins)
      if (typeof occupant.setAttribute === 'function') {
        occupant.setAttribute(DOCK_STATE_ATTR, visible ? DOCKED_VALUE : MENU_VALUE)
      }
      if (visible) docked += 1
    }
    document.documentElement?.style?.setProperty?.(DOCK_COUNT_VAR, String(docked))
  }

  const scan = () => {
    if (state.disposed) return
    // Occupants that left the DOM (plugin disabled, client rebuilt) drop their
    // markers; the disposer no longer needs to clean them.
    for (const occupant of [...state.occupants.keys()]) {
      if (!occupant.isConnected) state.occupants.delete(occupant)
    }
    apply()
  }

  const scheduleScan = () => {
    if (state.scanTimer !== null) clearTimeout(state.scanTimer)
    state.scanTimer = setTimeout(() => {
      state.scanTimer = null
      scan()
    }, SCAN_DEBOUNCE_MS)
  }

  /* --- unpin: shared context menu on a docked entry ------------------------ */

  if (contextMenus && typeof contextMenus.register === 'function' && typeof contextMenus.open === 'function') {
    try {
      state.unregister = contextMenus.register({
        id: 'chat-toolbox/dock-unpin',
        target: DOCK_MENU_KIND,
        order: 10,
        resolve: (target) => {
          const label = target?.label ?? ''
          if (label === '') return []
          return [{
            id: 'unpin',
            label: translate('sidebar.dock.unpin'),
            icon: { key: iconKey },
            run: () => setHidden(label, true),
          }]
        },
      })
      state.menuReady = true
    } catch {
      // Another Client copy already owns this contribution; right-click then
      // unpins directly instead of opening the shared popup.
      state.menuReady = false
    }
  }

  const onContextMenu = (event) => {
    if (!event || event.defaultPrevented || (typeof event.button === 'number' && event.button !== 2)) return
    const occupant = footerOccupantOf(event.target)
    if (!occupant || occupant.getAttribute?.(DOCK_STATE_ATTR) !== DOCKED_VALUE) return
    const label = dockLabelOf(occupant)
    if (label === '') return
    event.preventDefault()
    event.stopPropagation()
    if (!state.menuReady) {
      setHidden(label, true)
      return
    }
    const rect = typeof occupant.getBoundingClientRect === 'function' ? occupant.getBoundingClientRect() : null
    contextMenus.open(
      { kind: DOCK_MENU_KIND, value: { label } },
      { x: event.clientX || (rect?.left ?? 0), y: event.clientY || (rect?.bottom ?? 0) },
    )
  }

  /* --- re-pin: items injected into the account (avatar) menu --------------- */

  const isAccountTrigger = (node) => {
    const element = node && typeof node.closest === 'function' ? node : null
    if (!element) return false
    return ACCOUNT_TRIGGER_SELECTORS.some(selector => {
      try { return element.closest(selector) !== null } catch { return false }
    })
  }

  /**
   * Close the host-owned account menu after a successful pin. The menu's open
   * state lives in React, so the only safe handle is its own trigger button:
   * clicking it toggles `open` back to false. Clicking when the menu is
   * already closed would reopen it, so callers check `aria-expanded` first.
   */
  const closeAccountMenu = () => {
    const trigger = state.accountTrigger
    if (!trigger || trigger.isConnected === false || typeof trigger.click !== 'function') return
    if (typeof trigger.getAttribute === 'function' && trigger.getAttribute('aria-expanded') === 'false') return
    try { trigger.click() } catch { /* the host may have rebuilt the row */ }
  }

  /** Build one menu row for an unpinned footer entry in the avatar menu: the
      entry's own icon plus the entry name, and a pin glyph button that
      reveals itself on row hover and pins the entry back into the nav column. */
  const injectMenuItems = (container) => {
    if (typeof container.setAttribute !== 'function') return
    container.setAttribute(DOCK_MENU_ATTR, '')
    if (!state.menuStyle) return
    const doc = container.ownerDocument ?? (typeof document !== 'undefined' ? document : null)
    if (!doc || typeof doc.createElement !== 'function') return
    const view = typeof window !== 'undefined' ? window : globalThis
    const alignment = dockRowAlignment(measureNativeMenuItem(container, view))
    for (const [occupant, label] of state.occupants) {
      if (label === '' || dockVisible(label, state.pins)) continue
      const row = doc.createElement('div')
      row.setAttribute(DOCK_MENU_ROW_ATTR, '')
      row.setAttribute('role', 'menuitem')
      row.setAttribute('aria-label', label)
      if (alignment?.row) {
        for (const [name, value] of Object.entries(alignment.row)) row.style?.setProperty?.(name, value)
      }
      // The entry's own icon, cloned from the button it paints in the nav bar
      // and pinned to the menu's native icon size (16px), so the row carries
      // the same glyph at the same display size as its native neighbours.
      const navIcon = dockButtonOf(occupant)?.querySelector('svg')
      if (navIcon && typeof navIcon.cloneNode === 'function') {
        const icon = navIcon.cloneNode(true)
        icon.setAttribute('width', '16')
        icon.setAttribute('height', '16')
        icon.setAttribute('aria-hidden', 'true')
        if (alignment?.icon) {
          for (const [name, value] of Object.entries(alignment.icon)) icon.style?.setProperty?.(name, value)
        }
        row.appendChild(icon)
      }
      const text = doc.createElement('span')
      text.className = DOCK_MENU_LABEL_CLASS
      text.textContent = label
      row.appendChild(text)
      // The row mirrors the entry's nav-bar button: clicking it runs whatever
      // the button itself runs (its dialog, state toggle, …), so the menu
      // item behaves exactly like the docked button it stands in for.
      const runEntry = () => {
        const target = dockButtonOf(occupant)
        if (target && typeof target.click === 'function') target.click()
      }
      row.addEventListener('click', runEntry)
      row.tabIndex = 0
      row.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return
        event.preventDefault()
        runEntry()
      })
      const pin = doc.createElement('button')
      pin.type = 'button'
      pin.setAttribute(DOCK_MENU_PIN_ATTR, '')
      const pinTitle = translate('sidebar.dock.pin', { name: label })
      pin.title = pinTitle
      pin.setAttribute('aria-label', pinTitle)
      const pinIcon = createPinIcon(doc)
      if (pinIcon) pin.appendChild(pinIcon)
      pin.addEventListener('click', (event) => {
        event.preventDefault()
        event.stopPropagation()
        setHidden(label, false)
        row.remove()
        closeAccountMenu()
      })
      row.appendChild(pin)
      container.appendChild(row)
    }
  }

  /** The filled pushpin the panel-unpin menu item uses, as a standalone SVG. */
  const createPinIcon = (doc) => {
    if (!doc || typeof doc.createElementNS !== 'function') return null
    const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg')
    if (!svg || typeof svg.setAttribute !== 'function') return null
    svg.setAttribute('viewBox', '0 0 16 16')
    svg.setAttribute('width', '16')
    svg.setAttribute('height', '16')
    svg.setAttribute('fill', 'none')
    svg.setAttribute('stroke-width', '1')
    svg.setAttribute('aria-hidden', 'true')
    const body = doc.createElementNS('http://www.w3.org/2000/svg', 'path')
    body.setAttribute('d', PIN_BODY)
    body.setAttribute('fill', 'currentColor')
    body.setAttribute('stroke', 'currentColor')
    body.setAttribute('stroke-linejoin', 'round')
    const needle = doc.createElementNS('http://www.w3.org/2000/svg', 'path')
    needle.setAttribute('d', PIN_NEEDLE)
    needle.setAttribute('fill', 'currentColor')
    svg.appendChild(body)
    svg.appendChild(needle)
    return svg
  }

  const looksLikeAccountMenu = (node) => {
    if (!isElement(node) || typeof node.querySelectorAll !== 'function') return false
    const buttons = node.querySelectorAll('button')
    if (!buttons || buttons.length === 0 || buttons.length > MENU_BUTTON_LIMIT) return false
    for (const button of buttons) {
      const text = (button.textContent ?? '').trim()
      if (ACCOUNT_ITEM_TEXT.test(text)) return true
    }
    return false
  }

  const onClick = (event) => {
    if (!event || event.defaultPrevented) return
    if (!isAccountTrigger(event.target)) return
    state.pendingUntil = Date.now() + MENU_PENDING_MS
    // Remember the actual trigger button (the click may land on its avatar
    // or label child), so a later pin can close the menu through it.
    const element = event.target && typeof event.target.closest === 'function' ? event.target : null
    state.accountTrigger = ACCOUNT_TRIGGER_SELECTORS
      .map(selector => { try { return element?.closest(selector) ?? null } catch { return null } })
      .find(Boolean) ?? state.accountTrigger
  }

  const onMenuMutation = (records) => {
    if (state.disposed || Date.now() > state.pendingUntil) return
    for (const record of records) {
      for (const node of record.addedNodes ?? []) {
        if (!isElement(node) || node.hasAttribute?.(DOCK_MENU_ATTR)) continue
        // The popup may arrive as the added node itself or nested one level down.
        if (looksLikeAccountMenu(node)) {
          injectMenuItems(node)
          continue
        }
        for (const child of node.querySelectorAll?.('div, section') ?? []) {
          if (child.hasAttribute?.(DOCK_MENU_ATTR)) continue
          if (looksLikeAccountMenu(child)) injectMenuItems(child)
        }
      }
    }
  }

  /* --- mount --------------------------------------------------------------- */

  apply()
  // Injected account-menu rows carry their own hover/pin chrome; mount the
  // stylesheet once so every injected row paints identically.
  if (typeof document.createElement === 'function' && document.head) {
    const style = document.createElement('style')
    style.setAttribute('data-chat-toolbox-dock-menu', '')
    style.textContent = DOCK_MENU_STYLES
    document.head.appendChild(style)
    state.menuStyle = style
  }
  if (typeof MutationObserver === 'function') {
    state.observer = new MutationObserver(scheduleScan)
    state.observer.observe(document.body, { childList: true, subtree: true })
    state.menuObserver = new MutationObserver(onMenuMutation)
    state.menuObserver.observe(document.body, { childList: true, subtree: true })
  }
  document.addEventListener('contextmenu', onContextMenu, true)
  document.addEventListener('click', onClick, true)
  const unsubscribe = typeof form?.subscribe === 'function'
    ? form.subscribe(() => {
      state.pins = readPanelPins(form)
      apply()
    })
    : () => {}

  return () => {
    state.disposed = true
    if (state.scanTimer !== null) clearTimeout(state.scanTimer)
    state.observer?.disconnect()
    state.menuObserver?.disconnect()
    document.removeEventListener('contextmenu', onContextMenu, true)
    document.removeEventListener('click', onClick, true)
    try { unsubscribe() } catch { /* already released */ }
    try { state.unregister?.() } catch { /* already withdrawn */ }
    state.menuStyle?.remove()
    state.menuStyle = null
    for (const occupant of state.occupants.keys()) {
      if (occupant.isConnected && typeof occupant.removeAttribute === 'function') {
        occupant.removeAttribute(DOCK_STATE_ATTR)
      }
    }
    state.occupants.clear()
    state.accountTrigger = null
    document.documentElement?.style?.removeProperty?.(DOCK_COUNT_VAR)
  }
}
