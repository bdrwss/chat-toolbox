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
import { elementOf } from '../shared/utils.js'
import {
  ACCOUNT_LAUNCHER, ACCOUNT_NOTICES, buttonHint, DS_BOT_SELECTOR, FOOTER_SEAT, FOOTER_SLOT,
  dsBotMarker, NATIVE_SURFACE, NOTICE_OWNER, SIDEBAR_SEAT, SIDEBAR_SETTINGS,
} from '../shared/dom-probes.js'

export { FOOTER_SLOT }
/** State marker set on a footer occupant; also the stylesheet's hook. */
export const DOCK_STATE_ATTR = 'data-chat-toolbox-dock-state'
/** The occupant paints in the icon column above the avatar. */
export const DOCKED_VALUE = 'docked'
/** The occupant is unpinned: hidden from the column, listed in the account menu. */
export const MENU_VALUE = 'menu'
/** Root CSS variable carrying the docked-entry count, so neighbouring pinned
    stacks (session import, DS Bot's return action) shift above the column. */
export const DOCK_COUNT_VAR = '--dsh-mr-dock-count'
/** Number of status icons in the stable body-level host. The React-owned
    footer lane is shifted up by this many 40px slots so the two stacks do not
    overlap; `DOCK_COUNT_VAR` remains the total used by neighbouring stacks. */
export const STATUS_COUNT_VAR = '--dsh-mr-status-count'
/* Bottom edge of the non-account icon lanes, measured from the native
   account button. One variable is relative to the sidebar root (the in-flow
   lanes), the other to the viewport (the body-level fixed status host). */
export const LANE_BASE_VAR = '--dsh-mr-lane-base'
export const LANE_FIXED_BASE_VAR = '--dsh-mr-lane-fixed-base'
/** Read-only anchors for the native account trigger. Never marked or styled. */
const ACCOUNT_BUTTON_SELECTOR = [
  `${SIDEBAR_SETTINGS} button[aria-haspopup='menu']`,
  `${SIDEBAR_SETTINGS} button[aria-haspopup='dialog']`,
  `${SIDEBAR_SETTINGS} button.bt-settings-trigger`,
  ACCOUNT_LAUNCHER,
  `${ACCOUNT_LAUNCHER} button`,
].join(', ')
/** Gap kept between the account button and the lowest docked icon. */
const LANE_GAP = 4
/**
 * Transient status buttons in the settings row (DSH's DesktopUpdateIndicator
 * 「新版本」 / 「下载中 …」 / 「重试」, the connection indicator, …) dock into
 * the same icon column as footer launchers, but are never pinnable: they are
 * status, not launchers, so they get no context-menu item, no account-menu row
 * and no `panelPins` entry. The attribute marks both the source button (hidden)
 * and the icon we paint in its place.
 */
export const STATUS_DOCK_ATTR = 'data-chat-toolbox-status-dock'
/** Lane we create when a profile has no `sidebar.footer.action` occupant at all. */
export const STATUS_LANE_ATTR = 'data-chat-toolbox-status-lane'
/** Marks an account-menu popup this module already injected items into. */
const DOCK_MENU_ATTR = 'data-chat-toolbox-dock-menu'
/**
 * React-independent host for docked status/update icons. It is appended to
 * `document.body` (not into a slot container), so sidebar collapse/expand
 * re-renders cannot remove its children; fixed positioning keeps it aligned
 * with the activity bar in both states without taking part in sidebar layout.
 */
export const DOCK_HOST_ATTR = 'data-chat-toolbox-dock-host'
/** Set on <html> while an update entry is live; hides the collapsed blue dot
    from the very first frame after React mounts it (no per-node scan delay). */
export const UPDATE_ACTIVE_ATTR = 'data-chat-toolbox-update-active'
/** Marks the dock icon driven by the settings shell's desktop-update face. */
export const UPDATE_ICON_ATTR = 'data-chat-toolbox-update-icon'
/** Only direct controls of the settings row belong to its status lane. Both
 * launcher wrappers and their nested notices, dialogs and menus are opaque.
 * Validate the glyph/label contract as well as ownership, including the host's
 * error dot. Unknown markup stays interactive in its original location. */
function statusKind(button, row) {
  if (button?.tagName !== 'BUTTON' || button.parentElement !== row || !row
    || button.closest?.(NATIVE_SURFACE) || button.classList?.contains('bt-settings-trigger')
    || button.hasAttribute?.('aria-haspopup') || button.hasAttribute?.('aria-pressed')
    || button.hasAttribute?.('aria-expanded') || button.getAttribute?.('aria-hidden') === 'true'
    || (button.getAttribute?.('role') || 'button') !== 'button'
    || !button.getAttribute?.('aria-label')?.trim() || button.children?.length !== 2) return null
  const [glyph, label] = button.children
  if (glyph.tagName !== 'SPAN' || label.tagName !== 'SPAN' || !label.textContent?.trim()
    || glyph.getAttribute('aria-hidden') !== 'true') return null
  const update = button.hasAttribute('aria-disabled')
  const dot = update && glyph.children?.length === 1 && glyph.children[0].tagName === 'SPAN'
  if (!dot && !glyph.querySelector?.('svg')) return null
  return update ? 'update' : 'status'
}

function settingsRow(slot) {
  const row = slot?.children?.[0]
  return row?.tagName === 'DIV' ? row : null
}

function currentStatus(button) {
  const slot = button?.parentElement?.parentElement
  return slot?.matches?.(SIDEBAR_SETTINGS) && statusKind(button, settingsRow(slot))
}

/** Update phases that mean an action is running and the icon must not re-open. */
const UPDATE_BUSY_PHASES = new Set(['checking', 'downloading', 'verifying', 'installing'])
/** English fallback copy; the active DSH `settings` dictionary normally wins. */
const UPDATE_FALLBACK_LABELS = {
  checking: 'Checking for updates…',
  available: 'New version',
  downloading: '{percent}%',
  verifying: 'Verifying update…',
  installing: 'Preparing to restart…',
  ready: 'Install and restart',
  error: 'Retry update',
  failed: 'Retry update',
  unavailable: 'Update unavailable',
}
const UPDATE_VERSION_DETAIL = '{label}: {version}'
const UPDATE_DOWNLOAD_DETAIL = 'Downloading update: {percent}%\nTarget version: {version}'
/** Failure-specific tooltip copy, keyed like DSH's DesktopUpdateIndicator. */
const UPDATE_FAILURE_KEYS = {
  configuration: 'desktop.update.configurationFailed',
  check: 'desktop.update.checkFailed',
  'check-network': 'desktop.update.checkNetworkFailed',
  download: 'desktop.update.downloadFailed',
  'download-space': 'desktop.update.downloadSpaceFailed',
  'download-permission': 'desktop.update.downloadPermissionFailed',
  'download-busy': 'desktop.update.downloadBusyFailed',
  'download-network': 'desktop.update.downloadNetworkFailed',
  install: 'desktop.update.installFailed',
  'install-network': 'desktop.update.installNetworkFailed',
  'stop-failed': 'desktop.update.stopFailed',
  'tasks-changed': 'desktop.update.tasksChanged',
  'tasks-unavailable': 'desktop.update.tasksUnavailable',
  'fullscreen-timeout': 'desktop.update.fullscreenTimeout',
}
/** Marker on one injected menu row (an unpinned footer entry). */
export const DOCK_MENU_ROW_ATTR = 'data-chat-toolbox-dock-menu-row'
/** Class of the row's label span. */
export const DOCK_MENU_LABEL_CLASS = 'chat-toolbox-dock-menu-label'
/** Marker on the row's pin glyph button, revealed on hover or focus. */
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
  color: var(--dsw-alias-label-primary,CanvasText);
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
  background: var(--dsw-alias-interactive-bg-hover,color-mix(in srgb,CanvasText 7%,transparent));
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

/* On hover or focus, reveal the pin without increasing the row's 22px height. */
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
  color: var(--dsw-alias-label-secondary,GrayText);
  cursor: pointer;
}

[${DOCK_MENU_ROW_ATTR}]:hover [${DOCK_MENU_PIN_ATTR}],
[${DOCK_MENU_ROW_ATTR}]:focus-within [${DOCK_MENU_PIN_ATTR}] {
  display: inline-flex;
}

[${DOCK_MENU_ROW_ATTR}]:focus-visible,
[${DOCK_MENU_PIN_ATTR}]:focus-visible {
  outline: var(--dsw-focus-ring-width, 1.5px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary,Highlight));
  outline-offset: -2px;
}

[${DOCK_MENU_PIN_ATTR}]:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover,color-mix(in srgb,CanvasText 7%,transparent));
  color: var(--dsw-alias-label-primary,CanvasText);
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
  return elementOf(node)?.closest(FOOTER_SEAT) ?? null
}

/** The occupant's primary button: its own labelled button, or the only one inside. */
export function dockButtonOf(occupant) {
  if (!isElement(occupant) || typeof occupant.querySelector !== 'function') return null
  // Leave compound occupants alone. Otherwise unpinning a launcher could
  // also hide an unrelated surface that shares the same React subtree.
  if (occupant.matches?.(NATIVE_SURFACE)) return null
  for (const notice of occupant.querySelectorAll(NOTICE_OWNER)) {
    if (!notice.closest?.('button')) return null
  }
  const buttons = Array.from(occupant.querySelectorAll('button')).filter(button =>
    !button.closest?.(NATIVE_SURFACE) && button.closest?.(FOOTER_SEAT) === occupant)
  return buttons.find(button => button.getAttribute?.('aria-label')) ?? (buttons.length === 1 ? buttons[0] : null)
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

/** Scan only the direct children of a known row. The number of stacked cards,
 * their actions and their changing copy never affect the work per row. */
export function settingsStatusButtons(slots = globalThis.document?.body?.querySelectorAll?.(SIDEBAR_SETTINGS)) {
  const found = []
  for (const slot of slots ?? []) {
    const row = settingsRow(slot)
    for (const child of row?.children ?? []) if (statusKind(child, row)) found.push(child)
  }
  return found
}

/** Cache the resolved face per slot entry: `inject()` is a factory and the
    settings shell ignores positional args, so re-running it on every DOM
    mutation would only allocate throwaway closures. */
const updateFaceCache = new WeakMap()

/**
 * Read the settings shell's injected face from its slot registration. DSH
 * publishes `openDesktopUpdate` plus a `hooks.desktopUpdate` observable there
 * (the renderer binds `hooks` into the `useDesktopUpdate` prop), so the dock can
 * drive the update entry without importing React or reaching into a private
 * store. `entry.inject` is the raw factory; the root-scoped shell ignores the
 * positional store/session arguments.
 *
 * @param slots - Client slot registry (`ctx.slots`), optional.
 * @returns {{open: Function, update: object}|null}
 */
export function desktopUpdateFaceOf(slots) {
  if (!slots || typeof slots.entries !== 'function') return null
  let entries = []
  try { entries = slots.entries('sidebar.settings') ?? [] } catch { return null }
  for (const entry of entries) {
    if (!entry || typeof entry.inject !== 'function') continue
    const cached = updateFaceCache.get(entry)
    if (cached) return cached
    let face
    try { face = entry.inject() } catch { continue }
    // Raw registration face: `hooks.desktopUpdate`; a bound/test face may
    // expose the observable directly.
    const update = face?.desktopUpdate ?? face?.hooks?.desktopUpdate
    if (face && typeof face.openDesktopUpdate === 'function') {
      const resolved = { open: face.openDesktopUpdate, update }
      updateFaceCache.set(entry, resolved)
      return resolved
    }
  }
  return null
}

/**
 * Localized label + detail for one desktop-update snapshot, mirroring DSH's
 * own `updateCopy`: the visible label follows the phase and the detail carries
 * the target version / download percentage for the tooltip.
 *
 * @param view - `DesktopUpdateView` from the settings injected face.
 * @param t - DSH locale translator bound to the `settings` namespace.
 * @returns {{label: string, detail: string, busy: boolean, available: boolean}|null}
 */
export function desktopUpdateCopy(view, t) {
  const state = view && typeof view === 'object' ? view : {}
  const presentation = state.presentation
  const failed = state.failed === true
  const phase = presentation?.phase
  const configurationError = presentation?.configurationError
  if (!failed && (presentation === undefined
    || (phase === 'idle' && configurationError === undefined))) return null
  const translate = (key, params, fallback) => {
    if (typeof t === 'function') {
      try {
        const text = t(key, params)
        if (typeof text === 'string' && text !== key) return text
      } catch { /* fall through to English copy */ }
    }
    return String(fallback ?? key).replaceAll(/\{(\w+)\}/g, (match, name) =>
      (params && name in params) ? String(params[name]) : match)
  }
  const failedState = failed || phase === 'error'
  const phaseKeys = {
    checking: 'desktop.update.checking',
    available: 'desktop.update.available',
    downloading: 'desktop.update.progress',
    verifying: 'desktop.update.verifying',
    installing: 'desktop.update.installing',
    ready: 'desktop.update.ready',
  }
  const key = failedState
    ? 'desktop.update.retry'
    : configurationError !== undefined
      ? 'desktop.channel.unavailable'
      : phaseKeys[phase]
  if (!key) return null
  const label = translate(
    key,
    { percent: presentation?.percent ?? 0 },
    failedState
      ? UPDATE_FALLBACK_LABELS.failed
      : configurationError !== undefined
        ? UPDATE_FALLBACK_LABELS.unavailable
        : UPDATE_FALLBACK_LABELS[phase],
  )
  let detail = label
  if (failed) {
    // The desktop bridge itself failed: DSH shows the same retry copy.
    detail = label
  } else if (phase === 'error') {
    const failure = presentation?.failure ?? 'install'
    const failureKey = UPDATE_FAILURE_KEYS[failure]
    if (failureKey) detail = translate(failureKey, undefined, label)
  } else if (configurationError !== undefined) {
    const configKeys = {
      read: 'desktop.update.configuration.read',
      format: 'desktop.update.configuration.format',
      channel: 'desktop.update.configuration.channel',
      cleanup: 'desktop.update.configuration.cleanup',
    }
    const configKey = configKeys[configurationError] ?? 'desktop.update.configurationFailed'
    detail = translate(configKey, undefined, label)
  } else if (phase === 'checking' || phase === 'verifying' || phase === 'installing') {
    detail = presentation?.version ?? label
  } else if (phase === 'downloading' && presentation?.version !== undefined) {
    detail = translate('desktop.update.downloadDetail', {
      percent: presentation?.percent ?? 0,
      version: presentation.version,
    }, UPDATE_DOWNLOAD_DETAIL)
  } else if (presentation.version !== undefined) {
    detail = translate('desktop.update.versionDetail', { label, version: presentation.version }, UPDATE_VERSION_DETAIL)
  }
  const busy = state.opening === true
    || (configurationError === undefined && UPDATE_BUSY_PHASES.has(phase))
  return {
    label,
    detail,
    busy,
    available: true,
    disabled: state.opening === true || (busy && phase !== 'downloading'),
  }
}

/**
 * Toggle the document-level flag for the collapsed update dot. Active pills
 * are hidden only by their own source marker. A document attribute applies to nodes
 * React mounts later in the same commit, so there is no one-frame flash while
 * a MutationObserver waits to tag them.
 *
 * @param {boolean} active - Whether the dock owns the update presentation.
 * @returns {() => void} Removes the attribute.
 */
export function setUpdatePresentationActive(active) {
  const root = typeof document !== 'undefined' ? document.documentElement : null
  if (!root || typeof root.setAttribute !== 'function') return () => {}
  if (active === true) root.setAttribute(UPDATE_ACTIVE_ATTR, '')
  else root.removeAttribute?.(UPDATE_ACTIVE_ATTR)
  return () => { root.removeAttribute?.(UPDATE_ACTIVE_ATTR) }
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
 *   optional `settingsT` (translator for DSH's `settings` namespace), `slots`
 *   (client slot registry, for the desktop-update face), `contextMenus` and
 *   `iconKey`.
 * @returns A disposer that clears every marker and listener.
 */
export function mountSidebarEntryDock({ form, t, settingsT, slots, active, contextMenus, iconKey = PANEL_UNPIN_ICON_KEY } = {}) {
  if (typeof document === 'undefined' || !document.body) return () => {}
  const translate = typeof t === 'function' ? t : (key, params) => {
    let text = key
    for (const [k, v] of Object.entries(params ?? {})) text = text.replaceAll(`{${k}}`, String(v))
    return text
  }
  const state = {
    disposed: false,
    occupants: new Map(),
    status: new Map(),
    host: null,
    updateIcon: null,
    updateSource: null,
    updateSources: new Set(),
    settings: [],
    updateUnsubscribe: null,
    updateSlotsUnsubscribe: null,
    updateCopy: null,
    releaseUpdateAttr: null,
    suspended: false,
    botMarker: null,
    botObserver: null,
    pins: readPanelPins(form),
    writes: Promise.resolve(),
    observer: null,
    scanTimer: null,
    menuObserver: null,
    menuTimer: null,
    menuStyle: null,
    pendingUntil: 0,
    accountTrigger: null,
    unregister: null,
    menuReady: false,
    laneBase: undefined,
    laneFixedBase: undefined,
    laneTimer: null,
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
    return [...document.body.querySelectorAll(FOOTER_SEAT)]
  }

  /**
   * Stable host for injected status/update buttons. It lives directly under
   * `document.body`, outside every React-owned sidebar container: collapsing
   * or expanding the sidebar unmounts/remounts the host's footer children but
   * cannot remove this node. CSS gives it fixed coordinates above the account
   * button, independent of sidebar width transitions.
   */
  const dockHost = () => {
    if (state.host?.isConnected) return state.host
    if (typeof document === 'undefined' || !document.body || typeof document.createElement !== 'function') return null
    const host = document.createElement('div')
    host.setAttribute(DOCK_HOST_ATTR, '')
    document.body.appendChild(host)
    state.host = host
    return host
  }

  const statusHint = (icon, source, detail) => {
    const description = typeof t === 'function' ? t('sidebar.dock.status') : 'Status indicator. Cannot be pinned.'
    const title = `${buttonHint(source, detail)}\n${description}`
    if (icon.title !== title) icon.title = title
    if (icon.getAttribute('aria-description') !== description) icon.setAttribute('aria-description', description)
  }

  /** Keep an injected status icon's accessible name and glyph in step with its
      source button as DSH re-renders the update phase (新版本 → 下载中 … → 重试). */
  const syncStatusIcon = (source, icon) => {
    const label = source.getAttribute?.('aria-label') || source.getAttribute?.('title') || (source.textContent ?? '').trim()
    if (icon.getAttribute?.('aria-label') !== label) icon.setAttribute('aria-label', label)
    statusHint(icon, source, label)
    const disabled = source.getAttribute?.('aria-disabled') === 'true' || source.disabled === true
    if (disabled && icon.getAttribute('aria-disabled') !== 'true') icon.setAttribute('aria-disabled', 'true')
    else if (!disabled && icon.hasAttribute('aria-disabled')) icon.removeAttribute('aria-disabled')
    const svg = source.querySelector?.('svg')
    if (!svg || typeof svg.cloneNode !== 'function' || icon.children.length > 0) return
    const glyph = svg.cloneNode(true)
    glyph.setAttribute?.('width', '18')
    glyph.setAttribute?.('height', '18')
    glyph.setAttribute?.('aria-hidden', 'true')
    icon.appendChild(glyph)
  }

  /** Build one nav icon for a status button. Clicking it runs the source
      button itself, so React/DSH keeps ownership of the action and tooltip. */
  const createStatusIcon = (source, doc) => {
    if (!doc || typeof doc.createElement !== 'function') return null
    const icon = doc.createElement('button')
    icon.type = 'button'
    icon.setAttribute(STATUS_DOCK_ATTR, '')
    syncStatusIcon(source, icon)
    if (icon.children.length === 0 && typeof doc.createElement === 'function') {
      const fallback = doc.createElement('span')
      fallback.setAttribute?.('aria-hidden', 'true')
      fallback.textContent = '•'
      icon.appendChild(fallback)
    }
    icon.addEventListener('click', () => {
      if (icon.getAttribute('aria-disabled') === 'true' || source.disabled || source.getAttribute?.('aria-disabled') === 'true') return
      if (!state.disposed && !state.suspended && state.status.get(source) === icon
        && source.isConnected !== false && currentStatus(source) && typeof source.click === 'function') source.click()
    })
    return icon
  }

  /** Dock the generic status buttons into the icon lane. The desktop-update
      indicator is handled separately below so it survives the collapsed state,
      where DSH unmounts the labelled pill and renders only a dot. Nothing here
      touches the pin list or context-menu service: status is never pinnable. */
  const syncStatus = () => {
    const generic = new Set(settingsStatusButtons(state.settings))
    // A settings face can arrive after an earlier fallback scan. Release the
    // clone before hiding its source on behalf of the live update icon.
    const controlled = state.updateFace?.update ? [...generic].filter(source => currentStatus(source) === 'update') : []
    for (const source of controlled) generic.delete(source)
    for (const [source, icon] of state.status) {
      if (generic.has(source) && source.isConnected !== false && icon.isConnected !== false) continue
      icon.remove()
      source.removeAttribute?.(STATUS_DOCK_ATTR)
      state.status.delete(source)
    }
    const next = new Set(state.updateCopy ? controlled : [])
    for (const previous of state.updateSources) {
      if (!next.has(previous)) previous.removeAttribute?.(STATUS_DOCK_ATTR)
    }
    state.updateSources = next
    state.updateSource = next.values().next().value ?? null
    for (const source of next) {
      if (!source.hasAttribute(STATUS_DOCK_ATTR)) source.setAttribute(STATUS_DOCK_ATTR, '')
    }
    const host = generic.size ? dockHost() : null
    if (!host) return
    const doc = host.ownerDocument ?? document
    for (const source of generic) {
      const existing = state.status.get(source)
      if (existing) {
        syncStatusIcon(source, existing)
        continue
      }
      const icon = createStatusIcon(source, doc)
      if (!icon) continue
      host.appendChild(icon)
      source.setAttribute(STATUS_DOCK_ATTR, '')
      state.status.set(source, icon)
    }
  }

  /* --- desktop update: live state + action from the settings slot --------- */

  const updateGlyph = (doc, spinning) => {
    if (!doc || typeof doc.createElementNS !== 'function') return null
    const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('viewBox', '0 0 16 16')
    svg.setAttribute('width', '18')
    svg.setAttribute('height', '18')
    svg.setAttribute('fill', 'none')
    svg.setAttribute('aria-hidden', 'true')
    if (spinning) {
      const circle = doc.createElementNS('http://www.w3.org/2000/svg', 'circle')
      circle.setAttribute('cx', '8')
      circle.setAttribute('cy', '8')
      circle.setAttribute('r', '6')
      circle.setAttribute('stroke', 'currentColor')
      circle.setAttribute('stroke-width', '1.5')
      circle.setAttribute('opacity', '0.25')
      const arc = doc.createElementNS('http://www.w3.org/2000/svg', 'path')
      arc.setAttribute('d', 'M8 2a6 6 0 0 1 6 6')
      arc.setAttribute('stroke', 'currentColor')
      arc.setAttribute('stroke-width', '1.5')
      arc.setAttribute('stroke-linecap', 'round')
      svg.appendChild(circle)
      svg.appendChild(arc)
    } else {
      const shaft = doc.createElementNS('http://www.w3.org/2000/svg', 'path')
      shaft.setAttribute('d', 'M8 2.6v7.6M4.9 7.4L8 10.5l3.1-3.1')
      shaft.setAttribute('stroke', 'currentColor')
      shaft.setAttribute('stroke-width', '1.5')
      shaft.setAttribute('stroke-linecap', 'round')
      shaft.setAttribute('stroke-linejoin', 'round')
      const tray = doc.createElementNS('http://www.w3.org/2000/svg', 'path')
      tray.setAttribute('d', 'M3 11.4v1.2c0 .6.4 1 1 1h8c.6 0 1-.4 1-1v-1.2')
      tray.setAttribute('stroke', 'currentColor')
      tray.setAttribute('stroke-width', '1.5')
      tray.setAttribute('stroke-linecap', 'round')
      svg.appendChild(shaft)
      svg.appendChild(tray)
    }
    return svg
  }

  const renderUpdateIcon = () => {
    const icon = state.updateIcon
    const copy = state.updateCopy
    if (!icon) return
    if (!copy) {
      icon.style?.setProperty?.('display', 'none', 'important')
      return
    }
    icon.style?.removeProperty?.('display')
    if (icon.getAttribute('aria-label') !== copy.label) {
      icon.setAttribute('aria-label', copy.label)
    }
    // Detail includes the version and, while downloading, the percentage;
    // refresh it on every snapshot, not only when the phase label changes.
    statusHint(icon, state.updateSource, copy.detail)
    const phase = state.updateView?.presentation?.phase ?? (state.updateView?.failed ? 'error' : 'unknown')
    if (icon.getAttribute('data-update-phase') !== phase) {
      icon.setAttribute('data-update-phase', phase)
    }
    const disabled = copy.disabled === true
    if (disabled && icon.getAttribute('aria-disabled') !== 'true') icon.setAttribute('aria-disabled', 'true')
    else if (!disabled && icon.hasAttribute('aria-disabled')) icon.removeAttribute('aria-disabled')
    const spinning = copy.busy === true && state.updateView?.presentation?.phase !== 'downloading'
    if (icon.getAttribute('data-update-spinning') !== String(spinning)) {
      icon.setAttribute('data-update-spinning', String(spinning))
      const glyph = updateGlyph(icon.ownerDocument ?? document, spinning)
      if (glyph) {
        for (const child of [...icon.children]) child.remove()
        icon.appendChild(glyph)
      }
    }
  }

  const ensureUpdateIcon = () => {
    if (state.updateIcon?.isConnected) return state.updateIcon
    const host = dockHost()
    if (!host) return null
    const doc = host.ownerDocument ?? document
    const icon = doc.createElement('button')
    icon.type = 'button'
    icon.setAttribute(STATUS_DOCK_ATTR, '')
    icon.setAttribute(UPDATE_ICON_ATTR, '')
    icon.addEventListener('click', () => {
      if (state.disposed || state.suspended || !state.updateCopy || state.updateCopy.disabled) return
      // This icon is created only by a live host face. A generic DOM fallback
      // has its own ownership-checked icon. Never click an arbitrary disabled control.
      try { state.updateFace?.open?.() } catch { /* the shell reports its own failure */ }
    })
    host.appendChild(icon)
    state.updateIcon = icon
    return icon
  }

  const readUpdateView = () => {
    const observable = state.updateFace?.update
    if (!observable || typeof observable.getSnapshot !== 'function') return null
    try { return observable.getSnapshot() } catch { return null }
  }

  /** Apply a new update snapshot completely and synchronously. Creating the
      icon and hiding the native indicator belong to the same callback: doing
      only the latter first leaves a visible gap while idle → available. */
  const syncUpdatePresentation = () => {
    if (state.suspended || state.disposed) return
    state.updateView = readUpdateView()
    state.updateCopy = desktopUpdateCopy(state.updateView, settingsT)
    if (state.updateCopy) ensureUpdateIcon()
    syncStatus()
    renderUpdateIcon()
    syncNativeUpdateVisibility()
    updateCount()
  }

  const syncUpdateSubscription = () => {
    if (state.suspended || state.disposed) return
    const face = desktopUpdateFaceOf(slots)
    // `open` is a fresh closure on every inject() call; key subscriptions on
    // the observable identity only, and keep the latest action separately.
    if (face?.update !== state.updateFace?.update) {
      try { state.updateUnsubscribe?.() } catch { /* already released */ }
      state.updateUnsubscribe = null
      state.updateFace = face
      const observable = face?.update
      if (observable && typeof observable.subscribe === 'function') {
        state.updateUnsubscribe = observable.subscribe(syncUpdatePresentation)
      }
    } else {
      state.updateFace = face
    }
    syncUpdatePresentation()
  }

  /** Suppress only the toggle badge from the first frame. */
  const syncNativeUpdateVisibility = () => {
    const shouldHide = Boolean(state.updateCopy)
    if (shouldHide && !state.releaseUpdateAttr) {
      state.releaseUpdateAttr = setUpdatePresentationActive(true)
    } else if (!shouldHide && state.releaseUpdateAttr) {
      state.releaseUpdateAttr()
      state.releaseUpdateAttr = null
    }
  }

  const updateCount = () => {
    let docked = 0
    for (const occupant of state.occupants.keys()) {
      if (occupant.isConnected !== false && occupant.getAttribute?.(DOCK_STATE_ATTR) === DOCKED_VALUE) docked += 1
    }
    const statusCount = state.status.size + (state.updateCopy ? 1 : 0)
    const root = document.documentElement
    if (state.totalCount !== docked + statusCount) {
      state.totalCount = docked + statusCount
      root?.style?.setProperty?.(DOCK_COUNT_VAR, String(state.totalCount))
    }
    if (state.statusCount !== statusCount) {
      state.statusCount = statusCount
      root?.style?.setProperty?.(STATUS_COUNT_VAR, String(statusCount))
    }
  }


  /** Remove every visual trace of the dock while keeping observers and the
      update subscription alive, so re-enabling the activity bar restores it. */
  const suspendDock = () => {
    stopMenuWatch()
    state.accountTrigger = null
    state.suspended = true
    state.totalCount = state.statusCount = undefined
    for (const [source, icon] of state.status) {
      icon.remove()
      source.removeAttribute?.(STATUS_DOCK_ATTR)
    }
    state.status.clear()
    for (const occupant of state.occupants.keys()) {
      if (occupant.isConnected) occupant.removeAttribute?.(DOCK_STATE_ATTR)
    }
    state.occupants.clear()
    state.updateIcon?.remove()
    state.updateIcon = null
    for (const source of state.updateSources) source.removeAttribute?.(STATUS_DOCK_ATTR)
    state.updateSources.clear()
    state.updateSource = null
    state.settings = []
    state.host?.remove()
    state.host = null
    state.releaseUpdateAttr?.()
    state.releaseUpdateAttr = null
    const root = document.documentElement
    root?.style?.removeProperty?.(DOCK_COUNT_VAR)
    root?.style?.removeProperty?.(STATUS_COUNT_VAR)
    root?.style?.removeProperty?.(LANE_BASE_VAR)
    root?.style?.removeProperty?.(LANE_FIXED_BASE_VAR)
    state.laneBase = state.laneFixedBase = undefined
  }

  /**
   * Measure the native account button without touching it. Every other icon
   * lane is placed from these two offsets, so changing the account icon's
   * appearance can never move the docked buttons into it.
   */
  const measureLaneAnchor = () => {
    if (state.disposed || state.suspended || typeof document === 'undefined') return
    const root = document.documentElement
    if (!root?.style || typeof document.body?.querySelectorAll !== 'function') return
    const account = document.body.querySelectorAll(ACCOUNT_BUTTON_SELECTOR)[0]
    if (typeof account?.getBoundingClientRect !== 'function') return
    const rect = account.getBoundingClientRect()
    if (!Number.isFinite(rect.top) || typeof window === 'undefined') return
    const clamp = value => Math.max(24, Math.min(200, Math.round(value * 100) / 100))
    const fixedBase = clamp(window.innerHeight - rect.top + LANE_GAP)
    const sidebar = document.body.querySelectorAll(SIDEBAR_SEAT)[0]?.firstElementChild
    const sidebarBottom = sidebar?.getBoundingClientRect?.().bottom
    const absoluteBase = Number.isFinite(sidebarBottom) ? clamp(sidebarBottom - rect.top + LANE_GAP) : fixedBase
    if (state.laneBase !== absoluteBase) {
      state.laneBase = absoluteBase
      root.style.setProperty(LANE_BASE_VAR, `${absoluteBase}px`)
    }
    if (state.laneFixedBase !== fixedBase) {
      state.laneFixedBase = fixedBase
      root.style.setProperty(LANE_FIXED_BASE_VAR, `${fixedBase}px`)
    }
  }

  const apply = () => {
    // The dock follows the activity-bar switch: when the user turns the bar
    // off, remove every marker and injected icon and leave the host layout
    // untouched until it is enabled again.
    if (state.disposed) return
    const disabled = typeof active === 'function' && active() === false
    const marker = disabled ? null : dsBotMarker(document)
    if (marker !== state.botMarker) {
      state.botObserver?.disconnect()
      state.botMarker = marker
      // Class-only shells may exit without removing any nodes. Watch just the
      // active marker, never class churn in a streaming transcript.
      if (marker && typeof MutationObserver === 'function') {
        state.botObserver ??= new MutationObserver(() => {
          if (state.botMarker && !state.botMarker.matches?.(DS_BOT_SELECTOR)) apply()
        })
        state.botObserver.observe(marker, { attributeFilter: ['class'] })
      }
    }
    if (disabled || marker) return suspendDock()
    state.settings = Array.from(document.body.querySelectorAll?.(SIDEBAR_SETTINGS) ?? [])
    const previous = state.occupants
    state.occupants = new Map()
    for (const occupant of footerOccupants()) {
      const label = dockLabelOf(occupant)
      if (!label) continue
      state.occupants.set(occupant, label)
      const value = dockVisible(label, state.pins) ? DOCKED_VALUE : MENU_VALUE
      if (occupant.getAttribute?.(DOCK_STATE_ATTR) !== value) occupant.setAttribute?.(DOCK_STATE_ATTR, value)
    }
    for (const occupant of previous.keys()) {
      if (!state.occupants.has(occupant)) occupant.removeAttribute?.(DOCK_STATE_ATTR)
    }
    state.suspended = false
    syncUpdateSubscription()
    measureLaneAnchor()
  }

  const anchors = [FOOTER_SEAT, SIDEBAR_SETTINGS, DS_BOT_SELECTOR].join(', ')
  const content = "main, [data-slot='main'], [data-sidebar-list-area]"
  const scheduleScan = (records = []) => {
    if (state.disposed) return
    // A whole shell can disappear inside a normally ignored output surface.
    // Only the marker that suspended us needs a liveness check on this path.
    if (state.botMarker?.isConnected === false) return apply()
    let full = !records.length
    let settings = false
    for (const { target, attributeName, addedNodes, removedNodes } of records) {
      const el = target.nodeType === 1 ? target : target.parentElement
      if (attributeName === 'data-bt-layout' || attributeName === 'data-bt-motion') return apply()
      // Another Client copy can clear our markers while it disposes. Re-apply
      // instead of leaving the footer entries in their native horizontal flow.
      if (attributeName === DOCK_STATE_ATTR || attributeName === STATUS_DOCK_ATTR) return apply()
      if (attributeName === 'data-sidebar-collapsed' || attributeName === 'data-sidebar-drawer') {
        clearTimeout(state.laneTimer)
        state.laneTimer = setTimeout(() => { state.laneTimer = null; measureLaneAnchor() }, 220)
      }
      if (!el || el.closest?.(ACCOUNT_NOTICES) || el.closest?.('[' + DOCK_HOST_ATTR + ']')) continue
      // Known output surfaces cannot host a footer or a replacement sidebar.
      if (el.closest?.(content)) {
        if (!state.suspended) {
          for (const node of addedNodes ?? []) {
            if (node.nodeType === 1 && node.matches?.(DS_BOT_SELECTOR)) return apply()
          }
        }
        continue
      }
      const slot = el.closest?.(SIDEBAR_SETTINGS)
      if (slot && state.settings.includes(slot)) {
        settings = true
        continue
      }
      if (slot || el.closest?.(FOOTER_SEAT) || state.occupants.has(el) || state.settings.includes(el)) {
        full = true
        continue
      }
      for (const nodes of [addedNodes, removedNodes]) {
        for (const node of nodes ?? []) {
          if (node === state.host) {
            if (node.isConnected === false) full = true
          } else if (node.nodeType === 1 && (node.matches?.(anchors)
            || (node.children?.length && node.querySelector?.(anchors)))) full = true
        }
      }
    }
    // A React commit can mount a new pill after the update snapshot. Mark only
    // its verified source in the same microtask, before the browser paints.
    if (settings && !state.suspended) syncUpdatePresentation()
    if (!full || state.scanTimer !== null) return
    state.scanTimer = setTimeout(() => {
      state.scanTimer = null
      apply()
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

  const accountTriggerOf = node => {
    const button = node?.closest?.("button[aria-haspopup='menu']")
    if (!button || button.closest(NATIVE_SURFACE)) return null
    const row = settingsRow(button.closest(SIDEBAR_SETTINGS))
    const root = button.closest('[data-inset]')
    if (row && (button === row.children[0] || (root && (root.parentElement === row
      || (root.parentElement?.matches?.(ACCOUNT_LAUNCHER) && root.parentElement.parentElement === row))
      && (button.parentElement === root || button.parentElement?.parentElement === root)))) return button
    return button.closest('.bt-settings-row') && button.classList?.contains('bt-settings-trigger') ? button : null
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
        if (event.target !== row || (event.key !== 'Enter' && event.key !== ' ')) return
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
    if (!isElement(node) || !node.matches?.("[role='menu']") || node.closest?.(NOTICE_OWNER)
      || typeof node.querySelectorAll !== 'function') return false
    const buttons = node.querySelectorAll('button')
    if (!buttons || buttons.length === 0 || buttons.length > MENU_BUTTON_LIMIT) return false
    for (const button of buttons) {
      const text = (button.textContent ?? '').trim()
      if (ACCOUNT_ITEM_TEXT.test(text)) return true
    }
    return false
  }

  const onClick = (event) => {
    if (state.suspended || !event || event.defaultPrevented) return
    const trigger = accountTriggerOf(event.target)
    stopMenuWatch()
    if (!trigger || !Array.from(state.occupants.keys()).some(item => item.getAttribute(DOCK_STATE_ATTR) === MENU_VALUE)) return
    state.pendingUntil = Date.now() + MENU_PENDING_MS
    state.accountTrigger = trigger
    state.menuObserver?.observe(document.body, { childList: true, subtree: true })
    state.menuTimer = setTimeout(stopMenuWatch, MENU_PENDING_MS)
  }

  function stopMenuWatch() {
    if (!state.pendingUntil) return
    state.pendingUntil = 0
    state.menuObserver?.disconnect()
    clearTimeout(state.menuTimer)
    state.menuTimer = null
  }

  const onMenuMutation = (records) => {
    if (state.disposed || state.suspended || !state.pendingUntil || Date.now() > state.pendingUntil) return
    for (const record of records) {
      for (const node of record.addedNodes ?? []) {
        if (!isElement(node) || node.hasAttribute?.(DOCK_MENU_ATTR)) continue
        // The popup may arrive as the added node itself or nested one level down.
        if (looksLikeAccountMenu(node)) {
          injectMenuItems(node)
          return stopMenuWatch()
        }
        if (node.closest?.(NOTICE_OWNER)) continue
        for (const child of node.querySelectorAll?.("[role='menu']") ?? []) {
          if (child.hasAttribute?.(DOCK_MENU_ATTR)) continue
          if (looksLikeAccountMenu(child)) {
            injectMenuItems(child)
            return stopMenuWatch()
          }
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
    state.observer.observe(document.body, {
      childList: true, subtree: true, characterData: true, attributes: true,
      attributeFilter: [
        'aria-label', 'aria-disabled', 'aria-haspopup', 'aria-keyshortcuts', 'data-shortcut',
        'disabled', 'title', 'data-slot', 'data-bt-layout', 'data-bt-motion', 'role',
        'aria-pressed', 'aria-expanded', 'aria-hidden', 'hidden', 'inert',
        DOCK_STATE_ATTR, STATUS_DOCK_ATTR, 'data-sidebar-collapsed', 'data-sidebar-drawer',
      ],
    })
    state.menuObserver = new MutationObserver(onMenuMutation)
  }
  document.addEventListener('contextmenu', onContextMenu, true)
  document.addEventListener('click', onClick, true)
  if (typeof window !== 'undefined') window.addEventListener?.('resize', measureLaneAnchor)
  const unsubscribe = typeof form?.subscribe === 'function'
    ? form.subscribe(() => {
      state.pins = readPanelPins(form)
      apply()
    })
    : () => {}
  // The settings shell registers lazily (it waits for `settings/describe`
  // access). Re-read its injected face whenever the slot ledger changes.
  if (slots && typeof slots.subscribe === 'function') {
    try {
      state.updateSlotsUnsubscribe = slots.subscribe('sidebar.settings', syncUpdateSubscription)
    } catch { /* older registries without this event rely on the DOM scan */ }
  }

  const dispose = () => {
    if (state.disposed) return
    state.disposed = true
    if (state.scanTimer !== null) clearTimeout(state.scanTimer)
    if (state.laneTimer !== null) clearTimeout(state.laneTimer)
    if (typeof window !== 'undefined') window.removeEventListener?.('resize', measureLaneAnchor)
    state.observer?.disconnect()
    state.menuObserver?.disconnect()
    document.removeEventListener('contextmenu', onContextMenu, true)
    document.removeEventListener('click', onClick, true)
    try { unsubscribe() } catch { /* already released */ }
    try { state.updateUnsubscribe?.() } catch { /* already released */ }
    try { state.updateSlotsUnsubscribe?.() } catch { /* already released */ }
    try { state.unregister?.() } catch { /* already withdrawn */ }
    state.menuStyle?.remove()
    state.menuStyle = null
    state.accountTrigger = null
    state.botObserver?.disconnect()
    state.botObserver = state.botMarker = null
    suspendDock()
  }
  // Host option changes can arrive without any sidebar DOM changes.
  dispose.refresh = apply
  return dispose
}
