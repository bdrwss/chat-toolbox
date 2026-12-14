/** Host DOM contracts shared by the live guards and the settings self-check. */
export const SIDEBAR_SEAT = "[data-slot='sidebar']"
export const SCROLLPORT_ATTR = 'data-sidebar-scrollport'
export const PANEL_NAV = `${SIDEBAR_SEAT} [${SCROLLPORT_ATTR}] > nav`
export const SIDEBAR_FRAME = '[data-sidebar-collapsed], [data-sidebar-drawer]'
export const SIDEBAR_SETTINGS = "[data-slot='sidebar.settings']"
export const FOOTER_SLOT = 'sidebar.footer.action'
export const FOOTER_SEAT = `[data-slot='${FOOTER_SLOT}']`
export const SESSION_ACTION = `${SIDEBAR_SEAT} [data-slot='sidebar.session.action'] button[aria-label]`
export const ACCOUNT_LAUNCHER = "[data-slot='settings.launcher']"
export const ACCOUNT_NOTICES = "[data-slot='settings.launcher.notifications']"
// A notice owns the entire card, including buttons beside its status text. A
// live badge *inside* a button does not change the owning button's semantics.
export const NOTICE_OWNER = [ACCOUNT_NOTICES, 'aside[data-front]', "[role='status']", "[role='alert']", "[role='alertdialog']"].join(', ')
export const NATIVE_SURFACE = [NOTICE_OWNER, "[role='dialog']", "[role='menu']", "[role='listbox']", '[inert]', '[hidden]'].join(', ')
export const MENU_POPUP_SELECTOR = '[data-context-menu]'
export const TOOLTIP_SELECTOR = '[data-side]:is([role="tooltip"], :not([role])):not(:has([role="menu"], [role="dialog"], [role="listbox"], button, input, a[href]))'
export const HEADER_SELECTOR = '[data-sidebar-workspace-header]'
export const ROW_KEY_SELECTOR = '[data-row-key]'
export const PROJECT_ROW_SELECTOR = '[data-row-key^="workspace:"]'
export const LIST_AREA_SELECTOR = '[data-sidebar-list-area]'
export const TREE_ITEM_SELECTOR = '[role="treeitem"]'

// The shared .bt-settings-row also exists in Classic Agent mode.
export const DS_BOT_SELECTOR = '.bt-title-toggle, .bt-leftcol, .bt-foot-account, [data-bt-layout], [data-bt-motion]'

/** Use only bindings advertised by the host. A hidden kbd can hold the display form. */
export function buttonHint(button, label) {
  const shortcut = button?.getAttribute?.('aria-keyshortcuts')?.trim()
    || button?.getAttribute?.('data-shortcut')?.trim()
    || button?.querySelector?.('kbd')?.textContent?.trim()
  return shortcut && !label.includes(shortcut) ? `${label} · ${shortcut}` : label
}

export const SLASH_MENU = '[data-trigger-menu]'
export const SLASH_OPTION = 'button[role="option"]'
export const SLASH_OPTION_ID = /^dsh-slash-option-(.+)-(\d+)$/
export function slashSource(row) {
  const source = SLASH_OPTION_ID.exec(row.id ?? '')?.[1]
  return source === 'skill' || source === 'command' ? source : null
}

export function isSlashTextSpan(el) {
  return el.tagName === 'SPAN' && !el.querySelector?.('svg') && !el.querySelector?.('kbd')
}

// The state attribute excludes attachment buttons, which also carry a variant.
export const ROW_SELECTOR = '[data-variant][data-state]'
export const CONTEXT_SELECTOR = '[data-context-source], [data-context-summary]'
export const MESSAGE_SEAT_SELECTOR = '[data-chat-flow-kind="turn-error"], [data-chat-flow-kind="model-retry"]'
export const CANDIDATE_SELECTOR = `${ROW_SELECTOR}, ${CONTEXT_SELECTOR}, ${MESSAGE_SEAT_SELECTOR}`
export const CHAT_HEADER = '[data-disclosure-header]'
export const CHAT_NODE = '[data-chat-node-key]'
export const CHAT_ROW_HINT = `[data-variant] ${CHAT_HEADER}, [data-chat-flow-kind] ${CHAT_HEADER}`
export const SHIMMER_SELECTOR = '[data-shimmer]'
export const SHIMMER_TEXT_SELECTOR = '[data-shimmer-text]'

function first(root, selector) {
  try {
    return typeof root?.querySelector === 'function'
      ? root.querySelector(selector) : root?.querySelectorAll?.(selector)?.[0]
  } catch { return null }
}

export function dsBotMarker(doc = globalThis.document) {
  const body = doc?.body
  return body?.matches?.(DS_BOT_SELECTOR) ? body : first(doc?.documentElement ?? body, DS_BOT_SELECTOR)
}

export function isDsBotActive(doc = globalThis.document) {
  return Boolean(dsBotMarker(doc))
}

// A live subtree can move between two valid containers without disconnecting.
// Observe only direct ancestor changes and remember exactly which links we saw.
export function observeAncestorPath(observer, scope, options) {
  const links = []
  for (let child = scope; child.parentElement; child = child.parentElement) {
    const parent = child.parentElement
    links.push([child, parent])
    observer.observe(parent, options)
  }
  return () => links.some(([child, parent]) => child.parentElement !== parent)
}

function slashState(body) {
  const menu = first(body, SLASH_MENU)
  if (!menu) return first(body, '[id^="dsh-slash-option-"]') ? 'missing' : 'inactive'
  if (menu.hidden || menu.getAttribute?.('aria-hidden') === 'true' || menu.getAttribute?.('aria-busy') === 'true') return 'inactive'
  // The same popup serves @ references. Only slash skill/command rows are ours.
  try {
    const rows = Array.from(menu.querySelectorAll(SLASH_OPTION))
    if (!rows.length) return 'missing'
    for (const row of rows) {
      if (!SLASH_OPTION_ID.test(row.id ?? '')) return 'missing'
      if (slashSource(row) && !Array.from(row.children ?? []).some(isSlashTextSpan)) return 'missing'
    }
    return rows.some(slashSource) ? 'ok' : 'inactive'
  } catch { return 'missing' }
}

/** Inspect structural anchors only. A closed or irrelevant surface has no contract to check. */
export function collectDiagnostics(doc = globalThis.document) {
  const body = doc?.body
  const sidebar = first(body, SIDEBAR_SEAT)
  const frame = sidebar?.closest?.(SIDEBAR_FRAME) ?? first(body, SIDEBAR_FRAME)
  const available = Boolean(body) && !isDsBotActive(doc) && !frame?.hasAttribute?.('data-sidebar-drawer')
  const expanded = available && sidebar && frame?.getAttribute?.('data-sidebar-collapsed') !== 'true'
  const check = (id, active, node) => ({ id, state: !active ? 'inactive' : node ? 'ok' : 'missing' })
  const chat = first(body, CANDIDATE_SELECTOR)
  // Plain user/assistant messages need no translation. A recognizable row header
  // without its expected candidate, on the other hand, suggests a host change.
  const rowHint = chat || first(body, CHAT_ROW_HINT)
  return [
    check('sidebar', available, sidebar),
    check('sidebarNav', expanded, first(body, PANEL_NAV)),
    check('sidebarSettings', available && sidebar, first(sidebar, SIDEBAR_SETTINGS)),
    check('workspace', expanded, first(sidebar, HEADER_SELECTOR) && first(sidebar, LIST_AREA_SELECTOR)),
    { id: 'slashMenu', state: slashState(body) },
    check('chatRows', rowHint, chat),
  ]
}
