/**
 * VS Code-style sidebar activity bar: an icon column overlaid on the host's own
 * sidebar. Selectors are structural because host styles are CSS modules whose
 * class names are generated at build time.
 */

import { CHAT_BUBBLE_MASK } from '../icons.js'
import { DOCK_STATE_ATTR, DOCK_COUNT_VAR, STATUS_COUNT_VAR, FOOTER_SLOT, MENU_VALUE, STATUS_DOCK_ATTR, DOCK_HOST_ATTR, UPDATE_ACTIVE_ATTR } from '../sidebar-entry.js'

/* Sidebar shell selectors. The expanded column is the one carrying
   [data-sidebar-scrollport]; the collapsed rail is the same root without it.
   DS Bot mode mounts its own sidebar shell (.bt-leftcol / .bt-title-toggle /
   .bt-foot-account and body[data-bt-layout] / body[data-bt-motion]) and
   collapses DSH's sidebar track to zero width on Windows/macOS. Guard every
   activity-bar rule out of DS Bot mode so DSH's hidden sidebar keeps its true
   0px track width (otherwise ds-bot measures the rail width on _sidebarCol and
   under-offsets _centerCol by the same amount) and its collapsed footer never paints a
   duplicate settings button over DS Bot.
   Classic Agent mode withdraws DS Bot's shell and shows button.bt-return
   instead, while ds-bot's shared SettingsShell (.bt-settings-row) stays mounted
   in both modes — so never guard on .bt-settings-row, or the activity bar
   disappears upon exiting DS Bot mode. */
const NOT_DS_BOT_GUARD = `:not(:has(.bt-title-toggle, .bt-leftcol, .bt-foot-account, [data-bt-layout], [data-bt-motion]))`
const NOT_DS_BOT_HTML = `html${NOT_DS_BOT_GUARD}`
const SB_ROOT = `[data-slot='sidebar'] > div`
const SB_WIDE = `${NOT_DS_BOT_HTML} ${SB_ROOT}:has([data-sidebar-scrollport])`
const SB_REGION = `${SB_WIDE} > div:has(> [data-sidebar-scrollport])`
const SB_NAV = `${SB_WIDE} [data-sidebar-scrollport] > nav`
/* The brand row is the one holding both the brand slot and the collapse toggle;
   anchoring on the brand keeps macOS's window-drag top strip out of it. */
const SB_LOGO_ROW = `${SB_WIDE} > div:has(> button[data-sidebar-toggle]):has([data-slot='sidebar.brand.name'])`
const SB_TOGGLE = `${SB_LOGO_ROW} > button[data-sidebar-toggle]`
const SB_NEW_SESSION = `${SB_WIDE} > div:has(> [data-slot='sidebar.session.action'])`
const SB_SETTINGS = `${SB_WIDE} > div > div:has(> [data-slot='sidebar.settings'])`
/* The toggle itself, in either sidebar state: it is the same button either way. */
const SB_TOGGLE_ANY = `[data-slot='sidebar'] [data-sidebar-toggle]`
/* Windows' native caption layout deliberately removes the whole sidebar track
   when collapsed. Keep the plugin's activity bar as a 46px rail in that state:
   the original navigation and settings controls stay mounted and keep their
   own handlers, while the centre column gives back the rail's width. Drawer
   mode is excluded because its sidebar is an overlay rather than a rail, and
   DS Bot mode is excluded because DS Bot owns the collapsed frame and sidebar. */
const SB_RAIL_FRAME = `html[data-windows-titlebar]${NOT_DS_BOT_GUARD} [data-sidebar-collapsed='true']:not([data-sidebar-drawer])`
const SB_RAIL_COLUMN = `${SB_RAIL_FRAME} > div:has(> [data-slot='sidebar'])`
const SB_RAIL_CENTER = `${SB_RAIL_FRAME} > div:has(> div [data-slot='main'])`
const SB_RAIL = `${SB_RAIL_COLUMN} > [data-slot='sidebar'] > div:not(:has([data-sidebar-scrollport]))`
const SB_RAIL_NEW_SESSION = `${SB_RAIL} > div:has(> [data-slot='sidebar.session.action'])`
const SB_RAIL_NEW_SESSION_BUTTON = `${SB_RAIL_NEW_SESSION} > [data-slot='sidebar.session.action'] > button:first-child`
const SB_RAIL_LOGO_ROW = `${SB_RAIL} > div:has(> button[data-sidebar-toggle])`
const SB_RAIL_TOGGLE = `${SB_RAIL_LOGO_ROW} > button[data-sidebar-toggle]`
const SB_RAIL_REGION = `${SB_RAIL} > div:has(> div > nav)`
const SB_RAIL_NAV = `${SB_RAIL_REGION} > div > nav`
const SB_RAIL_FOOT = `${SB_RAIL} > div:has(> div > [data-slot='sidebar.settings'])`
const SB_RAIL_SETTINGS = `${SB_RAIL_FOOT} > div:has(> [data-slot='sidebar.settings'])`
/* DS Bot's "Back to DS Bot" footer action, guarded to the expanded sidebar or the collapsed rail. */
const SB_RETURN = `:is(${SB_WIDE}, ${SB_RAIL}) button.bt-return`
const ACTIVITY_NAV_SELECTOR = `${SB_NAV}, ${SB_RAIL_NAV}`
/* Sidebar footer dock: the footer lane (sidebar.footer.action occupants) and
   its per-occupant wrapper, in the expanded column and on the Windows rail. */
const SB_FOOT_LANE = `${SB_WIDE} > div > div:has(> [data-slot='${FOOTER_SLOT}'])`
const SB_FOOT_OCC = `${SB_FOOT_LANE} > [data-slot='${FOOTER_SLOT}']`
const SB_FOOT_RAIL_LANE = `${SB_RAIL_FOOT} > div:has(> [data-slot='${FOOTER_SLOT}'])`
const SB_FOOT_RAIL_OCC = `${SB_FOOT_RAIL_LANE} > [data-slot='${FOOTER_SLOT}']`
/* The collapsed rail is the same 46px activity-bar band as the expanded
   column, not a wider 56px strip: one width and one icon centre in both
   states, so toggling the sidebar cannot shift the navigation or the canvas. */
const RAIL_WIDTH = 46
const RAIL_WIDTH_PX = `${RAIL_WIDTH}px`
/* (46 - 36) / 2 = 5px, matching the expanded toggle and account button. */
const RAIL_ICON_INSET = 5
const RAIL_ICON_INSET_PX = `${RAIL_ICON_INSET}px`
/* The stable body-level host is positioned from the account button's actual
   box: the dock sets --dsh-mr-status-left / -bottom after measuring, so both
   sidebar states share the same icon centre and 4px rhythm. */
const STATUS_ICON_BASES = [`${NOT_DS_BOT_HTML} body > [${DOCK_HOST_ATTR}] > button[${STATUS_DOCK_ATTR}]`]
/** Append a suffix to every seat. */
const statusSeat = (suffix = '') => STATUS_ICON_BASES.map(base => base + suffix).join(',\n')
/* The native pill and blue dot are hidden structurally as soon as <html> gets
   the active flag — before any MutationObserver scan — so React remounts
   during a sidebar transition cannot flash them for a frame. */
const NATIVE_UPDATE_DOT = `${SB_TOGGLE_ANY} [role='img']`
/* Prefix every comma-separated selector with the document flag. */
const withUpdateActive = selectors => selectors
  .split(',\n')
  .map((selector) => {
    // Merge into an existing leading `html` so the rule never nests html.
    if (selector.startsWith('html')) return selector.replace(/^html/, `html[${UPDATE_ACTIVE_ATTR}]`)
    return `html[${UPDATE_ACTIVE_ATTR}] ${selector}`
  })
  .join(',\n')
/* Set for the layout frame that hosts the sidebar transition. It disables the
   grid-track transition only for a sidebar toggle, so the centre column cannot
   slide across the rail while the column is still narrower than it. */
export const SIDEBAR_SNAP_ATTR = 'data-mr-sidebar-snap'

/* The same compact contract also applies to non-Windows collapsed rails.
   These selectors intentionally set visual metrics only: the existing rail
   width, padding and anchor geometry stay owned by the rules above. */
const SB_COMPACT_ROOT = `${NOT_DS_BOT_HTML} [data-sidebar-collapsed='true']:not([data-sidebar-drawer]) [data-slot='sidebar'] > div:not(:has([data-sidebar-scrollport]))`
const SB_COMPACT_NAV = `${SB_COMPACT_ROOT} nav`
const SB_COMPACT_SETTINGS = `${SB_COMPACT_ROOT} [data-slot='sidebar.settings']`
const SB_COMPACT_FOOT = `${SB_COMPACT_ROOT} [data-slot='${FOOTER_SLOT}']`
const SB_COMPACT_SESSION = `${SB_COMPACT_ROOT} [data-slot='sidebar.session.action']`
/* The settings slot can mount the full Settings page (channel selectors and
   other menu buttons) below the account trigger row. Style only that first
   direct row; broad "any menu button in sidebar.settings" selectors would
   compact unrelated panel controls. */
const SETTINGS_TRIGGER_BUTTONS = [
  "button[aria-haspopup='menu']",
  "button[aria-haspopup='dialog']",
  'button.bt-settings-trigger',
]
const ACCOUNT_TRIGGER_ROOTS = [SB_SETTINGS, SB_RAIL_SETTINGS, SB_COMPACT_SETTINGS]
const ACCOUNT_TRIGGER_ROWS = ACCOUNT_TRIGGER_ROOTS.map(root =>
  `${root} > [data-slot='sidebar.settings'] > div:first-child`)
const SB_ACCOUNT_BUTTONS = ACCOUNT_TRIGGER_ROOTS.flatMap(root =>
  SETTINGS_TRIGGER_BUTTONS.map(button =>
    `${root} > [data-slot='sidebar.settings'] > div:first-child ${button}`))
/* The account button lives inside the launcher occupant's own wrapper. Centre
   that wrapper itself instead of relying on the flex row's leftover space,
   which changes when a status occupant is mounted in only one sidebar state. */
const ACCOUNT_LAUNCHER_ROOTS = ACCOUNT_TRIGGER_ROWS.map(row =>
  `${row} > div:has(button[aria-haspopup])`).join(',\n')
const SB_ACCOUNT_BUTTON = SB_ACCOUNT_BUTTONS.join(',\n')
/* Appending a suffix to a multi-line selector list would only decorate its last
   entry. Always generate suffixed variants per selector. */
const accountButtonsWith = suffix => SB_ACCOUNT_BUTTONS.map(selector => `${selector}${suffix}`).join(',\n')
const ACTIVITY_BAR_BUTTON_SELECTOR = [
  `${SB_NAV} button[aria-label]`,
  ...SB_ACCOUNT_BUTTONS.map(selector => `${selector}[aria-label]`),
].join(', ')
const NATIVE_UPDATE_PILL = `${SB_SETTINGS} button[aria-disabled],
${SB_RAIL_SETTINGS} button[aria-disabled],
${SB_COMPACT_SETTINGS} button[aria-disabled]`
/* Generic status sources cloned into the fixed host are hidden in place. */
const STATUS_SOURCE = `${SB_SETTINGS} button[${STATUS_DOCK_ATTR}],
${SB_RAIL_SETTINGS} button[${STATUS_DOCK_ATTR}],
${SB_COMPACT_SETTINGS} button[${STATUS_DOCK_ATTR}]`
const SB_SNAP_BASE = `html[${SIDEBAR_SNAP_ATTR}]${NOT_DS_BOT_GUARD}:not([data-platform='darwin'])`
const SB_SNAP_FRAME = `${SB_SNAP_BASE} [data-animating]:not([data-sidebar-drawer])`
const SB_SNAP_SHELL = `${SB_SNAP_FRAME} [data-slot='sidebar'] > div`

const ACTIVITY_ICON_BUTTON_SELECTORS = [
  // first-of-type excludes the host's second (unpin) button in a panel row.
  `${SB_NAV} button:first-of-type`,
  `${SB_RAIL_NAV} button:first-of-type`,
  `${SB_COMPACT_NAV} button:first-of-type`,
  SB_TOGGLE,
  SB_RAIL_TOGGLE,
  `${SB_COMPACT_ROOT} [data-sidebar-toggle]`,
  `${SB_NEW_SESSION} [data-slot='sidebar.session.action'] button`,
  `${SB_RAIL_NEW_SESSION} [data-slot='sidebar.session.action'] button`,
  `${SB_COMPACT_SESSION} button`,
  ...SB_ACCOUNT_BUTTONS,
  `${SB_FOOT_OCC} button:first-of-type`,
  `${SB_FOOT_RAIL_OCC} button:first-of-type`,
  `${SB_COMPACT_FOOT} button:first-of-type`,
  SB_RETURN,
  statusSeat(),
]
const ICON_BUTTON_LIST = ACTIVITY_ICON_BUTTON_SELECTORS.join(',\n')
const iconButtonsWith = suffix => ACTIVITY_ICON_BUTTON_SELECTORS
  .map(selector => `${selector}${suffix}`)
  .join(',\n')
const SNAP_ICON_BUTTONS = `${SB_SNAP_SHELL} nav button:first-of-type,
${SB_SNAP_SHELL} [data-slot='sidebar.session.action'] button:first-child,
${SETTINGS_TRIGGER_BUTTONS.map(button => `${SB_SNAP_SHELL} [data-slot='sidebar.settings'] > div:first-child ${button}`).join(',\n')},
${SB_SNAP_SHELL} [data-slot='${FOOTER_SLOT}'] button:first-of-type,
${SB_SNAP_SHELL} [data-sidebar-toggle],
${NOT_DS_BOT_HTML} body > [${DOCK_HOST_ATTR}] > button[${STATUS_DOCK_ATTR}]`

export const ACTIVITY_NAV_SELECTOR_EXPORT = ACTIVITY_NAV_SELECTOR
export const ACTIVITY_BAR_BUTTON_SELECTOR_EXPORT = ACTIVITY_BAR_BUTTON_SELECTOR

export const SIDEBAR_ACTIVITY_BAR_STYLES = `
/* Windows caption menu (应用 / 编辑): the desktop preload positions it with
   --dsh-windows-menu-start (48px expanded, 84px collapsed by the host sidebar).
   The activity bar keeps the caption's left edge free in both states, so pin
   the menu flush left at the rail's icon inset and never shift it on toggle.
   DS Bot mode replaces the activity bar with its own team view and puts its
   sidebar switch (.bt-title-toggle) at the caption's left edge, so there the
   host's own offset must stand: skip the pin whenever DS Bot mode is active. */
html[data-windows-titlebar]${NOT_DS_BOT_GUARD},
html[data-windows-titlebar]${NOT_DS_BOT_GUARD}:has([data-sidebar-collapsed='true']) {
  --dsh-windows-menu-start: 6px !important;
}

/* VS Code-style activity bar: a 46px icon column down the left edge of the
   sidebar. The chat button at its head is the sidebar's existing collapse
   toggle, re-skinned; the global panel navigation follows below it and the
   account/settings launcher sits at its foot. The workspace/session list
   scrolls independently to the right of the column, and the whole column
   survives the sidebar collapsing to its rail.

   The activity bar keeps the sidebar's own fill: the two columns read as one
   surface, and the divider drawn on the column's inner edge is what separates
   them. Reusing the token keeps light/dark themes correct without a second
   colour to maintain. */
${SB_WIDE} {
  --dsh-mr-activity-bar-fill: var(--dsw-specific-sidebar-fill);
  position: relative;
}

/* Paint the column with that fill (z-index 0: above the sidebar's own
   background, below nav at 1 and the toggle/settings controls at 2). The
   divider is a separate opaque 1px rule at a fixed x instead of a subpixel
   border: 0.5px borders are rasterized across two device pixels and look
   blurred. It sits at 45px — the last physical pixel INSIDE the 46px band —
   not at 46px, which is the first pixel of the centre column. Painting at 46
   let the composer/status-bar surfaces (higher stacking contexts) cover the
   bottom half of the line, so it appeared to end above the account avatar. */
${SB_WIDE}::before {
  content: '';
  position: absolute;
  z-index: 0;
  inset-block: 0;
  inset-inline-start: 0;
  box-sizing: border-box;
  width: 46px;
  background: var(--dsh-mr-activity-bar-fill);
  pointer-events: none;
}

${SB_WIDE}::after {
  content: '';
  position: absolute;
  z-index: 40;
  top: 0;
  bottom: 0;
  inset-inline-start: 45px;
  width: 1px;
  background: var(--dsw-alias-border-l3);
  pointer-events: none;
}

/* The icon column spans the whole sidebar, so the navigation must anchor to the
   sidebar root rather than to the scroll region that begins below the brand row
   and the New Session bar. That region is styled by a host CSS module, so it
   carries a generated class name and declares both position: relative and
   container-type: size; either declaration alone makes it the containing
   block for the absolutely positioned navigation, which is why a literal
   .scrollRegion selector never reached it and left the icons anchored a
   full 90px down the column. Reach the region structurally instead and release
   both declarations so the nav resolves against the sidebar root. */

${SB_REGION} {
  position: static;
  container-type: normal;
  /* Offset the content column to make room for the icon column. */
  padding-inline-start: 46px;
}

/* The region's bottom fade goes with the released containing block: anchored to
   the root it would paint its gradient over the account button. The region no
   longer scrolls either, so it has nothing left to fade. */
${SB_REGION} > span[aria-hidden='true'] {
  display: none;
}

/* The scrolling viewport no longer owns the navigation row: the nav is lifted
   into the icon column and the workspace list keeps the full height. Its own
   size/scroll-state containment must go too, or it becomes the navigation's
   containing block in the region's place. */
${NOT_DS_BOT_HTML} [data-slot='sidebar'] > div [data-sidebar-scrollport]:has([data-slot='sidebar.workspaces']) {
  grid-template-rows: 8px 0 2px minmax(0, 1fr);
  align-content: stretch;
  container-type: normal;
  overflow-x: clip;
  overflow-y: clip;
}

${SB_NAV} {
  position: absolute;
  z-index: 1;
  inset-block: 0;
  /* Center the 40px nav inside the 46px activity-bar band painted on the root:
     (46 - 40) / 2 = 3px. The band is the visible column, so its centre is what
     the icons must line up with; anchoring to the host's inline padding instead
     left the icons flush against the band's right edge. */
  inset-inline-start: 3px;
  /* Repaint the column here as well as on the root strip above: the nav sits at
     z-index 1, above the host's sidebar region, so this keeps the column one
     uniform fill over whatever background the host puts on the scrollport. */
  background: var(--dsh-mr-activity-bar-fill);
  box-sizing: border-box;
  width: 40px;
  min-height: 0;
  margin: 0;
  /* Head: the chat toggle (8px + 36px), then the New Session row's 38px bar
     plus its 6px top gap, so the first panel button starts below that row in
     the expanded column (y=128). The collapsed rail reserves the same band for
     its New Session icon, keeping the panel navigation at one position in both
     states. Foot: the account button (36px + 8px). */
  padding: 88px 0 48px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
}

${SB_NAV}::-webkit-scrollbar {
  display: none;
}

${SB_NAV} > div {
  position: relative;
  flex: none;
  width: 36px;
  margin: 0;
  border-inline: 0;
}

${SB_NAV} > div > :nth-child(n + 2) {
  display: none;
}

/* Keep the panel glyph at one size in both sidebar states. The host passes 16
   while expanded and 18 while collapsed; without this the icons pop when the
   sidebar toggles even though their boxes do not move. */
${SB_NAV} button svg {
  width: 18px;
  height: 18px;
}

${SB_NAV} button {
  width: 36px;
  height: 36px;
  min-height: 36px;
  margin: 0;
  padding: 0;
  justify-content: center;
  gap: 0;
  border-inline: 0;
  background-clip: border-box;
}

${SB_NAV} button > span:not(:first-child) {
  display: none;
}

${SB_NAV} > div:has(button[aria-current='page'])::before {
  content: '';
  position: absolute;
  inset-block: 9px;
  inset-inline-start: -2px;
  width: 2px;
  border-radius: 1px;
  background: var(--dsw-alias-state-business-primary);
  pointer-events: none;
}

/* Head of the column: the existing collapse toggle, moved out of the brand row
   into the first activity-bar slot and drawn as a chat bubble. It keeps its own
   click handler and accessible name, so it is one button serving both
   purposes: expand while collapsed, collapse while expanded. */
${SB_TOGGLE} {
  position: absolute;
  z-index: 2;
  top: 8px;
  /* Same centre line as the nav: the 36px toggle centres in the 46px band with
     (46 - 36) / 2 = 5px. */
  inset-inline-start: 5px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: var(--dsw-radius-md, 12px);
  color: var(--dsw-alias-label-primary);
}

/* Hide the host's own glyphs. The declaration is marked important because the
   collapsed rail swaps its mark for a panel icon on hover through a more
   specific rule. */
${SB_TOGGLE_ANY} > svg,
${SB_TOGGLE_ANY} > span:not([data-slot]) {
  display: none !important;
}

${SB_TOGGLE_ANY}::before {
  content: '';
  width: 18px;
  height: 18px;
  background-color: currentColor;
  -webkit-mask-image: ${CHAT_BUBBLE_MASK};
  mask-image: ${CHAT_BUBBLE_MASK};
  -webkit-mask-position: center;
  mask-position: center;
  -webkit-mask-size: 18px 18px;
  mask-size: 18px 18px;
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
}

/* Foot of the column: the account/settings launcher leaves the sidebar flow and
   anchors to the bottom of the icon column. */
${SB_SETTINGS} {
  position: absolute;
  z-index: 2;
  bottom: 8px;
  /* Center the 40px launcher box in the 46px band: (46 - 40) / 2 = 3px. Its
     36px button then centres with margin-inline: auto. */
  inset-inline-start: 3px;
  width: 40px;
  align-items: center;
}

${SB_ACCOUNT_BUTTON} {
  width: 36px;
  height: 36px;
  margin-inline: auto;
  padding: 0;
  justify-content: center;
  gap: 0;
  border-inline: 0;
  background-clip: border-box;
}

/* Stronger than the generic label rule above: the host's CSS-module label is
   wide-only and must never leak out of the 36px icon button. Zeroing the text
   size also suppresses any future text child that bypasses the span selector. */
${SB_ACCOUNT_BUTTON} {
  font-size: 0 !important;
  overflow: hidden !important;
}

${accountButtonsWith(' > :not(:first-child)')} {
  display: none !important;
}

${ACCOUNT_LAUNCHER_ROOTS} {
  flex: 0 0 36px !important;
  width: 36px !important;
  min-width: 36px !important;
  margin-inline: auto !important;
}

/* Footer actions (DS Bot's "Back to DS Bot") share the foot area with the
   account launcher. Lifting the launcher into the icon column left them in the
   sidebar flow below the full-height workspace region, i.e. off screen. Pin them
   into the column just above the account button, and push the additive session
   actions (import) up one slot to make room. */
${SB_WIDE} > div > div:has(button.bt-return):not(:has([data-slot='sidebar.settings'])) {
  position: absolute;
  z-index: 2;
  bottom: 52px;
  /* Same band centre as the account launcher: (46 - 40) / 2 = 3px. */
  inset-inline-start: 3px;
  width: 40px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  margin: 0;
  padding: 0;
}

${SB_WIDE}:has(button.bt-return) > div:has(> [data-slot='sidebar.session.action']) {
  inset-block-end: 92px;
}

/* Brand row and New Session keep clear of the icon column. */
${SB_LOGO_ROW} {
  padding-inline-start: 46px;
}

/* Expanded: lift the New Session row out of the sidebar head into the icon
   column, matching the collapsed rail. The row spans the column (top to just
   above the account button) without intercepting clicks; its real New Session
   button takes the second slot (y=48, the band the nav already reserves) and
   additive actions such as DeepSeek chat import stack at the column foot. */
${SB_NEW_SESSION} {
  position: absolute;
  z-index: 2;
  inset-block: 0 52px;
  /* Center the 40px row in the 46px band: (46 - 40) / 2 = 3px. The New Session
     button inside sits at +2px, so its 36px box keeps the same centre. */
  inset-inline-start: 3px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: center;
  width: 40px;
  /* Override the host's (0,4,0) Windows rule on .newSessionRow (margin-top: 6px)
     so the row's padding box starts at y=0 and its New Session button
     (inset-block-start: 48px) aligns with the collapsed rail. */
  margin: 0 !important;
  padding: 0;
  pointer-events: none;
}

${SB_NEW_SESSION} > [data-slot='sidebar.session.action'] {
  position: static;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  width: 40px;
}

${SB_NEW_SESSION} > [data-slot='sidebar.session.action'] > *,
${SB_NEW_SESSION} > :not([data-slot='sidebar.session.action']) {
  pointer-events: auto;
}

${SB_NEW_SESSION} > [data-slot='sidebar.session.action'] > button:first-child {
  position: absolute;
  inset-block-start: 48px;
  inset-inline-start: 2px;
  width: 36px;
  height: 36px;
  min-height: 36px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-md, 12px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  cursor: pointer;
}

${SB_NEW_SESSION} > [data-slot='sidebar.session.action'] > button:first-child:hover {
  background-color: var(--dsw-alias-interactive-bg-hover);
}

${SB_NEW_SESSION} > [data-slot='sidebar.session.action'] > button:first-child:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}

${SB_NEW_SESSION} > [data-slot='sidebar.session.action'] > button:first-child > span {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  min-width: 0;
  overflow: visible;
  mask-image: none;
}

${SB_NEW_SESSION} > [data-slot='sidebar.session.action'] > button:first-child > span > span {
  width: auto;
  gap: 0;
  justify-content: center;
}

${SB_NEW_SESSION} > [data-slot='sidebar.session.action'] > button:first-child > span > span > span,
${SB_NEW_SESSION} > [data-slot='sidebar.session.action'] > button:first-child > span + span {
  display: none;
}

/* Additive session actions (for example DeepSeek chat import) sit at the foot
   of the icon column in both states. The host renders them as a 38px bordered
   elevated card with a 14px glyph when expanded vs a flat 36px transparent
   rail icon with an 18px glyph when collapsed; match the rail look in wide
   mode so toggling keeps the button's size, chrome, and position identical. */
${SB_NEW_SESSION} > [data-slot='sidebar.session.action'] > button:not(:first-child) {
  width: 36px;
  height: 36px;
  min-height: 36px;
  padding: 0;
  border: 0.5px solid transparent;
  border-radius: var(--dsw-radius-md, 12px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
}

${SB_NEW_SESSION} > [data-slot='sidebar.session.action'] > button:not(:first-child):hover {
  background: var(--dsw-alias-interactive-bg-hover);
}

${SB_RETURN} {
  width: 36px;
  height: 36px;
  min-height: 36px;
  padding: 0;
  border: 0.5px solid transparent;
  border-radius: var(--dsw-radius-md, 12px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
}

${SB_RETURN}:hover {
  background: var(--dsw-alias-interactive-bg-hover);
}

/* DS Bot's "Back to DS Bot" footer action (rendered only outside DS-Bot mode)
   ships its own pill: 999px radius, tinted fill, label + swap glyph and a
   scale-down press. Reuse the activity-bar icon look above instead: an icon-only
   36px square, the same hover fill, no press transform, and the shared focus
   ring. Its accessible name and title still carry the label. */
${SB_RETURN} {
  justify-content: center;
  gap: 0;
  font: inherit;
  transition: background-color 0.12s ease;
}

${SB_RETURN}:active {
  transform: none;
}

${SB_RETURN}:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}

${SB_RETURN} > .bt-return-name,
${SB_RETURN} > .bt-return-swap {
  display: none;
}

${SB_RETURN} > .bt-mark {
  width: 18px !important;
  height: 18px !important;
}

${SB_NEW_SESSION} > [data-slot='sidebar.session.action'] > button:not(:first-child) svg,
${SB_RAIL_NEW_SESSION} > [data-slot='sidebar.session.action'] > button:not(:first-child) svg {
  width: 18px;
  height: 18px;
}

${NOT_DS_BOT_HTML} [data-slot='sidebar'] [data-sidebar-scrollport] > div:has(> [data-slot='sidebar.workspaces']) {
  height: 100%;
  min-height: 0;
}

${NOT_DS_BOT_HTML} [data-slot='sidebar'] [data-sidebar-scrollport] > div > [data-slot='sidebar.workspaces'] > * {
  flex: 1 1 0%;
  height: 100%;
  max-height: 100%;
  min-height: 0;
}

${NOT_DS_BOT_HTML} [data-slot='sidebar'] [data-sidebar-scrollport] [data-slot='sidebar.workspaces'] [data-sidebar-list-area] {
  overflow-y: auto;
}

/* Windows caption collapse: AppFrame computes a zero-width sidebar track and
   SidebarRoot hides panelList/footArea with CSS-module selectors. Give the
   existing sidebar column a visible 46px box instead of changing the frame's
   inline grid tracks (the third track belongs to the live right panel). The
   centre's stretch size subtracts this margin, moving BOTH its normal-flow
   header and its content clear of the rail. Its selector must look through the
   MainPanel wrapper: the frame child is CenterColumn, while [data-slot=main]
   is its grandchild, not its direct child. */
${SB_RAIL_COLUMN} {
  box-sizing: border-box;
  width: ${RAIL_WIDTH_PX};
  overflow: visible;
  background: var(--dsw-specific-sidebar-fill);
  /* The crisp divider is painted once by the rail ::after rule below. */
  border-inline-end: 0;
}

/* Same x and same opaque 1px color as the expanded ::after divider: the last
   pixel inside the rail, never under the centre column's surfaces. */
${SB_RAIL}::after {
  content: '';
  position: absolute;
  z-index: 40;
  top: 0;
  bottom: 0;
  inset-inline-start: 45px;
  width: 1px;
  background: var(--dsw-alias-border-l3);
  pointer-events: none;
}

${SB_RAIL_CENTER} {
  margin-inline-start: ${RAIL_WIDTH_PX};
}

${SB_RAIL} {
  position: relative;
  box-sizing: border-box;
  width: ${RAIL_WIDTH_PX};
  height: 100%;
  padding: 0;
}

/* The expanded activity bar's first control sits at y=48-84 and the panel list
   starts at y=88. Windows instead fixes the same chat/collapse toggle in the
   caption (y=2-38), so collapsing moved the whole navigation up by 46px. Put
   the toggle back into the rail's first 36px slot in both states. The 20px
   mask compensates for the chat glyph's narrower drawn bounds, matching the
   visible size of the 18px panel icons. */
${SB_RAIL_LOGO_ROW} {
  flex: none;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  box-sizing: border-box;
  width: ${RAIL_WIDTH_PX};
  height: 44px;
  margin: 0;
  padding: 8px 0 0;
  overflow: visible;
}

${SB_RAIL_TOGGLE} {
  position: static;
  flex: none;
  width: 36px;
  height: 36px;
  margin: 0;
  border-radius: var(--dsw-radius-md, 12px);
  color: var(--dsw-alias-label-primary);
}

${SB_RAIL_TOGGLE}::before {
  width: 18px;
  height: 18px;
  -webkit-mask-size: 18px 18px;
  mask-size: 18px 18px;
}

/* Windows fixes the New Session button in the caption. Move that real button
   into the rail's second slot, directly below the chat/collapse toggle; its
   handlers and label travel with it. The row itself stays at the foot so
   additive actions (for example DeepSeek chat import) remain reachable above
   the account button without sitting between the rail's navigation controls. */
${SB_RAIL_NEW_SESSION_BUTTON} {
  position: absolute;
  z-index: 31;
  inset-block-start: 48px;
  inset-inline-start: ${RAIL_ICON_INSET_PX};
  width: 36px;
  height: 36px;
  min-height: 36px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-md, 12px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  cursor: pointer;
}

/* Match the rail's panel rows (.collapsed .panelRow): hover fill and inset
   focus ring. */
/* Keep the New Session glyph at one size in both sidebar states, matching the
   panel icons: the host passes a different size while expanded/collapsed. */
${SB_NEW_SESSION} > [data-slot='sidebar.session.action'] > button:first-child svg,
${SB_RAIL_NEW_SESSION_BUTTON} svg {
  width: 18px;
  height: 18px;
}

${SB_RAIL_NEW_SESSION_BUTTON}:hover {
  background-color: var(--dsw-alias-interactive-bg-hover);
}

${SB_RAIL_NEW_SESSION_BUTTON}:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}

/* The host keeps the bar's label layout in the rail: a 100cqw content row with
   a 6px gap before the zero-width label, plus a shortcut hint that appears on
   hover. Both push the glyph off-centre. Centre the glyph alone, as
   .panelGlyph does, and keep the hint and label out of the 36px box. */
${SB_RAIL_NEW_SESSION_BUTTON} > span {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  min-width: 0;
  overflow: visible;
  mask-image: none;
}

${SB_RAIL_NEW_SESSION_BUTTON} > span > span {
  width: auto;
  gap: 0;
  justify-content: center;
}

${SB_RAIL_NEW_SESSION_BUTTON} > span > span > span,
${SB_RAIL_NEW_SESSION_BUTTON} > span + span {
  display: none;
}

${SB_RAIL_NEW_SESSION} {
  order: 2;
  flex: none;
  align-items: center;
  box-sizing: border-box;
  width: ${RAIL_WIDTH_PX};
  margin: 0 0 52px;
}

${SB_RAIL}:has(button.bt-return) > div:has(> [data-slot='sidebar.session.action']) {
  margin-bottom: 92px;
}

/* The workspace region stays hidden by the host's collapsed layout. Its top
   edge clears the chat toggle and the New Session slot above, so the panel
   navigation starts at the same y=128 as it does in the expanded column. */
${SB_RAIL_REGION} {
  order: 1;
  position: static;
  flex: 1 1 auto;
  min-height: 0;
  margin-top: 44px;
}

${SB_RAIL_REGION} > div {
  flex: 1 1 auto;
  min-height: 0;
}

${SB_RAIL_REGION} > span[aria-hidden='true'] {
  display: none;
}

${SB_RAIL_NAV} {
  position: static;
  box-sizing: border-box;
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  width: ${RAIL_WIDTH_PX};
  min-height: 0;
  margin: 0;
  padding: 0 0 52px;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
}

${SB_RAIL_NAV}::-webkit-scrollbar {
  display: none;
}

${SB_RAIL_NAV} > div {
  position: relative;
  flex: none;
  width: 36px;
  margin: 0;
  border-inline: 0;
}

${SB_RAIL_NAV} button {
  width: 36px;
  height: 36px;
  min-height: 36px;
  margin: 0;
  padding: 0;
  justify-content: center;
  gap: 0;
  border-inline: 0;
  background-clip: border-box;
}

${SB_RAIL_NAV} > div:has(button[aria-current='page'])::before {
  content: '';
  position: absolute;
  inset-block: 9px;
  inset-inline-start: -2px;
  width: 2px;
  border-radius: 1px;
  background: var(--dsw-alias-state-business-primary);
  pointer-events: none;
}

/* Restore the footer that the Windows collapsed host hides, and pin the real
   settings/account launcher (plus any additive footer actions) to the rail. */
${SB_RAIL_FOOT} {
  position: absolute;
  z-index: 31;
  inset-inline: 0;
  bottom: 8px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: ${RAIL_WIDTH_PX};
}

${SB_RAIL_SETTINGS} {
  display: flex;
  justify-content: center;
  width: 36px;
}

/* Host SettingsRoot sets different vertical margins on .triggerRow in wide
   (4px 0) vs collapsed rail (8px 0 10px), shifting the account button by 6px
   on toggle and crowding it against the 52px import action while collapsed.
   Pin both states to 4px 0 so the 36x36 account button stays fixed at
   bottom: 12px with a uniform 4px gap below the import action. */
${SB_SETTINGS} > [data-slot='sidebar.settings'] > div:first-child,
${SB_RAIL_SETTINGS} > [data-slot='sidebar.settings'] > div:first-child,
${SB_COMPACT_SETTINGS} > [data-slot='sidebar.settings'] > div:first-child {
  margin: 4px 0;
}

/* When AccountMenu is unavailable in Classic Agent mode, DS Bot's SettingsShell
   renders button.bt-settings-trigger inside .bt-settings-row; match the 36x36
   activity-bar icon square in both wide and rail states. */
${SB_ACCOUNT_BUTTON} {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  margin-inline: auto;
  padding: 0;
  gap: 0;
}

${SB_ACCOUNT_BUTTON} > .bt-settings-trigger-label {
  display: none;
}

/* --- sidebar entry dock -----------------------------------------------------
   Plugin buttons contributed to the sidebar footer (ds-harness-remote's
   「Remote」seat and any other plugin's) dock into the icon column above the
   account launcher. src/client/sidebar-entry.js marks each footer occupant
   with [data-chat-toolbox-dock-state]: "docked" paints here, "menu" is
   unpinned and lives in the account (avatar) menu instead.

   The occupant wrapper is a 40px nowrap row: one item on a 40px row is far
   below the host footer-lane contract's 112px labelled seat, so a labelled
   entry (Remote renders name + exit link when there is room) renders itself
   icon-only through the host's own logic — no per-plugin styling needed. The
   lane stacks those rows vertically, one 4px gap above the avatar exactly like
   the nav's own 4px icon spacing, and the docked-entry count
   (--dsh-mr-dock-count, set by the dock module) shifts the neighbouring pinned
   stacks (session import, DS Bot's return action) above the column. */
${SB_FOOT_LANE} {
  position: absolute;
  z-index: 2;
  inset-inline-start: 3px;
  /* Leave room for the fixed status host (update / connection icons) between
     this lane and the account button: each status icon is a 36px box + 4px. */
  inset-block-end: calc(52px + var(${STATUS_COUNT_VAR}, 0) * 40px);
  box-sizing: border-box;
  width: 40px;
  flex-direction: column;
  flex-wrap: nowrap;
  align-items: center;
  gap: 4px;
  margin: 0;
  padding: 0;
}

/* Shift the neighbouring pinned stacks above the docked icons; with no docked
   entries (count 0) these are the exact offsets the activity bar already used. */
${SB_WIDE} > div > div:has(button.bt-return):not(:has([data-slot='sidebar.settings'])) {
  inset-block-end: calc(52px + var(${DOCK_COUNT_VAR}, 0) * 40px);
}

${SB_NEW_SESSION} {
  inset-block: 0 calc(52px + var(${DOCK_COUNT_VAR}, 0) * 40px);
}

${SB_WIDE}:has(button.bt-return) > div:has(> [data-slot='sidebar.session.action']) {
  inset-block-end: calc(92px + var(${DOCK_COUNT_VAR}, 0) * 40px);
}

${SB_FOOT_OCC} {
  display: flex;
  flex-direction: row;
  flex-wrap: nowrap;
  justify-content: center;
  align-items: center;
  width: 40px;
  min-width: 0;
  margin: 0;
}

${SB_FOOT_OCC}[${DOCK_STATE_ATTR}='${MENU_VALUE}'] {
  display: none !important;
}

${SB_FOOT_OCC} > * {
  margin: 0;
  max-width: 100%;
}

/* ds-harness-remote keeps a 42px isWide root even though this dock hides
   its label and forces the button to 36px. With the root's extra 6px sitting
   below the top-aligned button, Remote→update measured 10px while
   update→avatar was 4px. Flatten the entry root to the same 36px box as the
   status icon so both neighbours of the update button share the lane's 4px
   rhythm. */
${SB_FOOT_OCC} > .dshRemoteSidebarEntry,
${SB_FOOT_RAIL_OCC} > .dshRemoteSidebarEntry {
  flex: none;
  box-sizing: border-box;
  width: 36px;
  height: 36px;
  min-width: 0;
  margin: 0;
}

${SB_FOOT_OCC} button {
  width: 36px;
  height: 36px;
  min-height: 36px;
  min-width: 0;
  flex: none;
  margin: 0;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0;
  border: 0;
  border-inline: 0;
  border-radius: var(--dsw-radius-md, 12px);
  background: transparent;
  background-clip: border-box;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 14px;
  line-height: 22px;
  cursor: pointer;
  overflow: hidden;
}

${SB_FOOT_OCC} button:hover:not(:disabled) {
  background-color: var(--dsw-alias-interactive-bg-hover);
}

${SB_FOOT_OCC} button:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}

/* Icon-only: the accessible name and the host tooltip carry the label. Keep
   the first child (a badge/dot wrapper) and hide label text after it. */
${SB_FOOT_OCC} button > span:not(:first-child),
${SB_FOOT_OCC} .dshRemoteSidebarLabel,
${SB_FOOT_OCC} .dshRemoteExitLink {
  display: none;
}

${SB_FOOT_OCC} svg {
  width: 18px;
  height: 18px;
  flex: none;
}

/* Collapsed Windows rail: the host hides the whole foot area there. Restore it
   so the docked icons stack above the avatar inside the same pinned foot. */
${SB_RAIL_FOOT} {
  display: flex;
}

${SB_FOOT_RAIL_LANE} {
  position: static;
  box-sizing: border-box;
  width: ${RAIL_WIDTH_PX};
  flex-direction: column;
  flex-wrap: nowrap;
  align-items: center;
  gap: 4px;
  /* In the rail this lane is in flow inside the pinned foot; reserve the
     fixed status host's height below it so Remote never overlaps the update
     icon (the wide lane is absolutely positioned and uses inset-block-end). */
  margin: 0 0 calc(var(${STATUS_COUNT_VAR}, 0) * 40px);
  padding: 0;
}

${SB_FOOT_RAIL_OCC} {
  display: flex;
  flex-direction: row;
  flex-wrap: nowrap;
  justify-content: center;
  align-items: center;
  width: ${RAIL_WIDTH_PX};
  min-width: 0;
  margin: 0;
}

${SB_FOOT_RAIL_OCC}[${DOCK_STATE_ATTR}='${MENU_VALUE}'] {
  display: none !important;
}

${SB_FOOT_RAIL_OCC} > * {
  margin: 0;
  max-width: 100%;
}

${SB_FOOT_RAIL_OCC} button {
  width: 36px;
  height: 36px;
  min-height: 36px;
  min-width: 0;
  flex: none;
  margin: 0;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0;
  border: 0;
  border-inline: 0;
  border-radius: var(--dsw-radius-md, 12px);
  background: transparent;
  background-clip: border-box;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 14px;
  line-height: 22px;
  cursor: pointer;
  overflow: hidden;
}

${SB_FOOT_RAIL_OCC} button:hover:not(:disabled) {
  background-color: var(--dsw-alias-interactive-bg-hover);
}

${SB_FOOT_RAIL_OCC} button:focus-visible {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}

${SB_FOOT_RAIL_OCC} button > span:not(:first-child),
${SB_FOOT_RAIL_OCC} .dshRemoteSidebarLabel,
${SB_FOOT_RAIL_OCC} .dshRemoteExitLink {
  display: none;
}

${SB_FOOT_RAIL_OCC} svg {
  width: 18px;
  height: 18px;
  flex: none;
}

/* --- status buttons in the icon lane ----------------------------------------
   DSH renders transient status controls beside the account launcher: the
   desktop update indicator (新版本 / 下载中 … / 重试), the connection
   indicator, and any future sibling of the same shape. sidebar-entry.js
   marks them with [data-chat-toolbox-status-dock] and paints an icon in the
   footer lane. The source pill is hidden, the icon matches the Remote button
   above it, and there is deliberately no pin/unpin affordance: status is not
   a launcher and must not enter panelPins or the context/account menus. */
/* Generic status sources cloned into the fixed host are hidden in place. */
${STATUS_SOURCE} {
  display: none !important;
}

${withUpdateActive(NATIVE_UPDATE_PILL)},
${withUpdateActive(NATIVE_UPDATE_DOT)} {
  display: none !important;
}

/* Stable body-level stack: fixed so React sidebar re-renders and width
   transitions cannot move or remove it. The dock measures the account button
   and writes the left/bottom offsets; defaults match the 46px band. */
${NOT_DS_BOT_HTML} body > [${DOCK_HOST_ATTR}] {
  position: fixed;
  z-index: 40;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  width: 36px;
  /* Same centre as the expanded toggle/account box: (46 - 36) / 2 = 5px. */
  left: 5px;
  bottom: 52px;
  margin: 0;
  padding: 0;
  pointer-events: none;
}

${NOT_DS_BOT_HTML} body > [${DOCK_HOST_ATTR}] > button {
  pointer-events: auto;
}

/* The collapsed host moves the update state into a non-interactive blue dot
   inside the expand toggle. The dock owns the real update icon in BOTH states,
   so suppress that dot to avoid a duplicate indicator. */
${SB_TOGGLE_ANY} [${STATUS_DOCK_ATTR}] {
  display: none !important;
}

${statusSeat()} {
  box-sizing: border-box;
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  min-height: 36px;
  min-width: 0;
  margin: 0;
  padding: 0;
  gap: 0;
  border: 0;
  border-radius: var(--dsw-radius-md, 12px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  line-height: 22px;
  cursor: pointer;
  overflow: hidden;
}

${statusSeat(':hover:not(:disabled)')} {
  background-color: var(--dsw-alias-interactive-bg-hover);
}

${statusSeat(':focus-visible')} {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}

${statusSeat("[aria-disabled='true']")} {
  cursor: default;
}

${statusSeat(' > svg')} {
  width: 18px;
  height: 18px;
  flex: none;
}

${statusSeat(' > span')} {
  font-size: 18px;
  line-height: 1;
}

${statusSeat("[data-update-spinning='true'] > svg")} {
  animation: dsh-mr-status-spin 1s linear infinite;
}

@keyframes dsh-mr-status-spin {
  to { transform: rotate(360deg); }
}

@media (prefers-reduced-motion: reduce) {
  ${statusSeat("[data-update-spinning='true'] > svg")} {
    animation: none;
  }
}

/* --- one icon-button contract in every sidebar state -----------------------
   DSH's own wide controls are 28px with secondary ink, while the rail switches
   to 36px and primary ink. Its panel gaps and glyph sizes change too. The
   activity bar already hides every label, so those differences can only make
   identical commands grow, shrink and change colour during a toggle. Pin the
   complete box and paint here, after the per-seat layout rules, without touching
   the 46px band, the nav anchors, the divider or the footer count variables. */
${ICON_BUTTON_LIST} {
  box-sizing: border-box !important;
  display: inline-flex !important;
  flex: 0 0 36px !important;
  align-items: center !important;
  justify-content: center !important;
  width: 36px !important;
  height: 36px !important;
  min-width: 36px !important;
  max-width: 36px !important;
  min-height: 36px !important;
  max-height: 36px !important;
  margin: 0 !important;
  padding: 0 !important;
  gap: 0 !important;
  border: 0 !important;
  border-radius: var(--dsw-radius-md, 12px) !important;
  background-color: transparent !important;
  background-image: none !important;
  background-clip: border-box !important;
  color: var(--dsw-alias-label-primary) !important;
  opacity: 1 !important;
  transform: none !important;
  font: inherit;
  font-size: 14px;
  line-height: 22px;
  text-align: center;
  cursor: pointer;
  -webkit-appearance: none;
  appearance: none;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 120ms ease, color 120ms ease !important;
  transition-delay: 0s !important;
}

${SB_ACCOUNT_BUTTON} {
  /* Keep the button block-level flex so it fills its fixed 36px launcher
     wrapper; the wrapper owns the centring in both sidebar states. */
  display: flex !important;
  margin: 0 !important;
}

${iconButtonsWith(':hover:not(:disabled):not([aria-disabled="true"])')} {
  background-color: var(--dsw-alias-interactive-bg-hover) !important;
  color: var(--dsw-alias-label-primary) !important;
}

${iconButtonsWith("[aria-expanded='true']")} {
  background-color: var(--dsw-alias-interactive-bg-hover) !important;
  color: var(--dsw-alias-label-primary) !important;
}

${iconButtonsWith(':focus-visible')} {
  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}

${iconButtonsWith(':active:not(:disabled):not([aria-disabled="true"])')} {
  background-color: var(--dsw-alias-interactive-bg-hover) !important;
  color: var(--dsw-alias-label-primary) !important;
  transform: none !important;
}

${iconButtonsWith(":disabled")},
${iconButtonsWith("[aria-disabled='true']")} {
  opacity: 0.48 !important;
  cursor: default;
}

/* Remote renders a second, labelled exit button beside its mode button when
   the wide entry has enough room. It is not the docked icon and must stay
   hidden even though the shared contract uses !important on the primary
   button's display. */
${SB_FOOT_OCC} button.dshRemoteExitLink,
${SB_FOOT_RAIL_OCC} button.dshRemoteExitLink,
${SB_COMPACT_FOOT} button.dshRemoteExitLink {
  display: none !important;
  width: 0 !important;
  height: 0 !important;
  min-width: 0 !important;
  min-height: 0 !important;
  margin: 0 !important;
  padding: 0 !important;
  overflow: hidden !important;
  pointer-events: none !important;
}

/* Panel wrappers, gaps and glyph boxes use the same rhythm in the expanded
   column, the Windows rail and the host's ordinary narrow rail. */
${SB_NAV},
${SB_RAIL_NAV},
${SB_COMPACT_NAV} {
  gap: 4px;
}

${SB_NAV} > div,
${SB_RAIL_NAV} > div,
${SB_COMPACT_NAV} > div {
  flex: none;
  width: 36px;
  margin: 0;
  border: 0;
}

${SB_COMPACT_NAV} {
  margin-bottom: 0;
}

${SB_NAV} button > span:first-child,
${SB_RAIL_NAV} button > span:first-child,
${SB_COMPACT_NAV} button > span:first-child,
${SB_NEW_SESSION} [data-slot='sidebar.session.action'] button > span,
${SB_RAIL_NEW_SESSION} [data-slot='sidebar.session.action'] button > span,
${SB_COMPACT_SESSION} button > span,
${SB_FOOT_OCC} button > span:first-child,
${SB_FOOT_RAIL_OCC} button > span:first-child,
${SB_COMPACT_FOOT} button > span:first-child,
${statusSeat(' > span:first-child')} {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  min-width: 0;
  margin: 0;
  padding: 0;
  color: inherit;
  opacity: 1;
  transform: none;
  transition: none;
}

${SB_NAV} button svg,
${SB_RAIL_NAV} button svg,
${SB_COMPACT_NAV} button svg,
${SB_NEW_SESSION} [data-slot='sidebar.session.action'] button svg,
${SB_RAIL_NEW_SESSION} [data-slot='sidebar.session.action'] button svg,
${SB_COMPACT_SESSION} button svg,
${SB_FOOT_OCC} button svg,
${SB_FOOT_RAIL_OCC} button svg,
${SB_COMPACT_FOOT} button svg,
${SB_SETTINGS} button.bt-settings-trigger svg,
${SB_RAIL_SETTINGS} button.bt-settings-trigger svg,
${SB_COMPACT_SETTINGS} button.bt-settings-trigger svg,
${statusSeat(' > svg')} {
  display: block;
  flex: none;
  width: 18px !important;
  height: 18px !important;
  min-width: 18px;
  min-height: 18px;
  max-width: 18px;
  max-height: 18px;
  margin: 0;
  padding: 0;
  color: inherit;
  opacity: 1;
  transform: none;
  transition: none;
}

/* The chat/collapse glyph is a mask rather than an SVG. The old Windows rail
   used 20px while the expanded state used 18px; use one optical size. */
${SB_TOGGLE}::before,
${SB_RAIL_TOGGLE}::before,
${SB_COMPACT_ROOT} [data-sidebar-toggle]::before {
  flex: none;
  width: 18px !important;
  height: 18px !important;
  -webkit-mask-size: 18px 18px !important;
  mask-size: 18px 18px !important;
  opacity: 1;
  transform: none;
  transition: none;
}

/* A collapse commit keeps the already-icon-only activity controls painted at
   full opacity and at their final geometry. The host fades each direct shell
   child and animates the rail in from x=49; disabling only the button animation
   cannot cancel a parent opacity transition. Scope this to the short snap mark
   installed by mountSidebarSnapGuard, so ordinary workspace behaviour outside
   a sidebar toggle is unchanged. */
${SB_SNAP_SHELL} > * {
  opacity: 1 !important;
  transform: none !important;
  transition: none !important;
  animation: none !important;
}

${SNAP_ICON_BUTTONS} {
  transform: none !important;
  transition: none !important;
  animation: none !important;
}

/* Non-Windows narrow rails share the same discrete swap; macOS keeps its
   native fully-hidden collapse and is deliberately excluded. */
${SB_SNAP_FRAME},
${SB_SNAP_SHELL} {
  transition: none !important;
}

/* Rail offsets shift above the docked icons the same way. */
${SB_RAIL_NAV} {
  padding: 0 0 calc(52px + var(${DOCK_COUNT_VAR}, 0) * 40px);
}

${SB_RAIL_NEW_SESSION} {
  margin: 0 0 calc(52px + var(${DOCK_COUNT_VAR}, 0) * 40px);
}

${SB_RAIL}:has(button.bt-return) > div:has(> [data-slot='sidebar.session.action']) {
  margin-bottom: calc(92px + var(${DOCK_COUNT_VAR}, 0) * 40px);
}

/* The host fades and slides the collapsed rail's controls in (.railIn:
   opacity 0 plus a 49px translation). The activity bar now occupies the same
   coordinates in both states, so that entry animation reads as the navigation
   blinking out and back in. Keep the controls visually stable and let only the
   column track animate. */
${SB_NAV},
${SB_RAIL_NAV},
${SB_FOOT_LANE},
${SB_FOOT_OCC},
${SB_FOOT_RAIL_LANE},
${SB_FOOT_RAIL_OCC},
${statusSeat()},
${SB_RAIL_LOGO_ROW},
${SB_RAIL_TOGGLE},
${SB_RAIL_NEW_SESSION} > [data-slot='sidebar.session.action'] > *,
${SB_RAIL_FOOT},
${SB_RAIL_FOOT} * {
  animation: none !important;
}

/* The centre column is drawn above the sidebar while the frame's grid track
   animates from 0 to the expanded width. Before the track passes 56px, that
   white window edge therefore covers the rail instead of being covered by it.
   The sidebar toggle is a discrete state swap: suppress only the track and root
   width transitions for that commit, so the rail and the centre change place
   atomically. Other frame transitions (right panel, fold, viewport) keep their
   animation. */
html[data-windows-titlebar][${SIDEBAR_SNAP_ATTR}] [data-animating]:not([data-sidebar-drawer]) {
  transition: none !important;
}

html[data-windows-titlebar][${SIDEBAR_SNAP_ATTR}] [data-animating]:not([data-sidebar-drawer]) [data-slot='sidebar'] > div {
  transition: none !important;
}
`
