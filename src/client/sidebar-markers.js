/**
 * Structural markers for the sidebar activity bar.
 *
 * The activity bar styles the host's own sidebar, whose class names are
 * generated at build time, so its selectors are structural. Expressing that
 * structure with `:has()` puts a document-wide subtree query in the ancestor
 * chain of hundreds of selectors. Measured in an isolated page (see
 * `e2e/nav-performance.mjs`), the guarded form costs 2.8x the flat form for
 * identical declarations, and the cost is paid on every mutation even when no
 * rule matches.
 *
 * This module evaluates the same predicates once per sidebar change and
 * records the result as attributes, so the stylesheet can match with plain
 * attribute selectors. Specificity is preserved: one attribute replaces one
 * class-level `:has()`/`:not(:has())`, and `[data-ctb-sb]` is repeated on the
 * two anchors whose old selector carried two class-level parts.
 *
 * The pass is skipped for mutations inside the main conversation, so streaming
 * chat output never re-runs it.
 */
import { FOOTER_SLOT } from './sidebar-entry.js'

/** Present on every node this module marks: lets a selector spend one attribute. */
export const MARKER_ATTR = 'data-ctb-sb'
/** Set on <html> while no DS Bot shell is mounted. */
export const AGENT_ATTR = 'data-ctb-agent'

/** One attribute per structural anchor the stylesheet needs. */
export const MARKS = Object.freeze({
  wide: 'data-ctb-sb-wide',
  region: 'data-ctb-sb-region',
  logo: 'data-ctb-sb-logo',
  sessionAction: 'data-ctb-sb-new',
  settings: 'data-ctb-sb-foot',
  footerLane: 'data-ctb-sb-footlane',
  scrollport: 'data-ctb-sb-scrollport',
  workspaces: 'data-ctb-sb-wsbox',
  current: 'data-ctb-sb-current',
  returnLane: 'data-ctb-sb-return',
  hasReturn: 'data-ctb-sb-hasreturn',
  railColumn: 'data-ctb-sb-railcol',
  railCenter: 'data-ctb-sb-railcenter',
  rail: 'data-ctb-sb-rail',
  railRegion: 'data-ctb-sb-railregion',
  railLogo: 'data-ctb-sb-raillogo',
  railSessionAction: 'data-ctb-sb-railnew',
  railFoot: 'data-ctb-sb-railfoot',
  railSettings: 'data-ctb-sb-railfootrow',
  railFooterLane: 'data-ctb-sb-railfootlane',
  compact: 'data-ctb-sb-compact',
})

const ALL_MARKS = Object.values(MARKS)
const SIDEBAR = "[data-slot='sidebar']"
const SCROLLPORT = '[data-sidebar-scrollport]'
const WORKSPACES = "[data-slot='sidebar.workspaces']"
const SESSION_ACTION = "[data-slot='sidebar.session.action']"
const SETTINGS_SLOT = "[data-slot='sidebar.settings']"
const BRAND = "[data-slot='sidebar.brand.name']"
const FOOTER = "[data-slot='" + FOOTER_SLOT + "']"
const COLLAPSED_FRAME = "[data-sidebar-collapsed='true']:not([data-sidebar-drawer])"
/** Any of these means a DS Bot shell owns the frame; the activity bar stays inert. */
export const DS_BOT_SELECTOR = '.bt-title-toggle, .bt-leftcol, .bt-foot-account, [data-bt-layout], [data-bt-motion]'

/** First direct child satisfying the predicate. */
function directChild(parent, predicate) {
  for (const child of parent?.children ?? []) if (predicate(child)) return child
  return null
}

/**
 * Every direct child satisfying the predicate. The selectors these markers
 * replace used `:has()`, which matches every sibling of a role, not just the
 * first one the host happens to mount.
 */
function directChildren(parent, predicate) {
  const found = []
  for (const child of parent?.children ?? []) if (predicate(child)) found.push(child)
  return found
}

/** `:scope > selector`, which is how every anchor checks a direct child. */
function owns(el, selector) {
  try { return Boolean(el?.querySelector?.(':scope > ' + selector)) } catch { return false }
}

/** `:has(selector)` over the whole subtree. */
function contains(el, selector) {
  return Boolean(el?.querySelector?.(selector))
}

/** Every descendant at any depth. */
function childrenDeep(el) {
  return el?.children ? [...el.children] : []
}

/**
 * Evaluate every anchor predicate against one DOM.
 * Returns a Map of element -> Set of markers, plus the DS Bot verdict.
 * Kept pure so tests and the browser checks can assert the anchors directly.
 */
export function sidebarMarks(doc = globalThis.document) {
  const marks = new Map()
  const add = (el, name) => {
    if (!el || !name) return
    const set = marks.get(el) ?? new Set()
    set.add(name)
    marks.set(el, set)
  }
  const addAll = (elements, name) => { for (const element of elements) add(element, name) }
  const agentMode = !doc?.querySelector?.(DS_BOT_SELECTOR)
  const sidebar = doc?.querySelector?.(SIDEBAR)
  const root = directChild(sidebar, () => true)
  // The wide column is the root that carries the scroll region.
  const scrollport = root?.querySelector?.(SCROLLPORT) ?? null
  const wide = scrollport ? root : null
  const railRoot = root && !scrollport ? root : null
  // Both marks below need the collapsed frame, evaluated once.

  if (wide) {
    add(wide, MARKS.wide)
    // The scroll region that owns the workspace list is the one the column
    // rules retune; other scrollports keep the host layout.
    if (contains(scrollport, WORKSPACES)) add(scrollport, MARKS.scrollport)
    if (scrollport.parentElement?.parentElement === wide) add(scrollport.parentElement, MARKS.region)
    addAll(directChildren(wide, child => owns(child, 'button[data-sidebar-toggle]') && contains(child, BRAND)), MARKS.logo)
    addAll(directChildren(wide, child => owns(child, SESSION_ACTION)), MARKS.sessionAction)
    // Either the list box is the scrollport's own child or its child's child.
    const listBox = directChild(scrollport, child => owns(child, WORKSPACES))
    add(listBox, MARKS.workspaces)
    const nav = scrollport.querySelector(':scope > nav') ?? scrollport.querySelector('nav')
    for (const row of nav ? [...nav.children] : []) {
      if (contains(row, "button[aria-current='page']")) add(row, MARKS.current)
    }
    for (const lane of childrenDeep(wide)) {
      for (const box of childrenDeep(lane)) {
        if (owns(box, SETTINGS_SLOT)) add(box, MARKS.settings)
        if (owns(box, FOOTER)) add(box, MARKS.footerLane)
        if (contains(box, 'button.bt-return') && !owns(box, SETTINGS_SLOT)) add(box, MARKS.returnLane)
      }
    }
    if (contains(wide, 'button.bt-return')) add(wide, MARKS.hasReturn)
  }

  const frame = doc?.querySelector?.(COLLAPSED_FRAME)
  const railColumn = directChild(frame, child => owns(child, SIDEBAR))
  const railCenter = directChild(frame, child => contains(child, 'div [data-slot=\'main\']'))
  add(railColumn, MARKS.railColumn)
  add(railCenter, MARKS.railCenter)
  if (railRoot) {
    add(railRoot, MARKS.rail)
    addAll(directChildren(railRoot, child => owns(child, SESSION_ACTION)), MARKS.railSessionAction)
    addAll(directChildren(railRoot, child => owns(child, 'button[data-sidebar-toggle]')), MARKS.railLogo)
    addAll(directChildren(railRoot, child => owns(child, 'div > nav')), MARKS.railRegion)
    // The foot lane is the ancestor whose grandchild is the settings slot.
    for (const foot of directChildren(railRoot, child => owns(child, 'div ' + SETTINGS_SLOT))) {
      add(foot, MARKS.railFoot)
      addAll(directChildren(foot, child => owns(child, SETTINGS_SLOT)), MARKS.railSettings)
      addAll(directChildren(foot, child => owns(child, FOOTER)), MARKS.railFooterLane)
    }
    for (const nav of railRoot.querySelectorAll?.('nav') ?? []) {
      for (const row of [...nav.children]) {
        if (contains(row, "button[aria-current='page']")) add(row, MARKS.current)
      }
    }
    if (contains(railRoot, 'button.bt-return')) add(railRoot, MARKS.hasReturn)
  }

  // Non-Windows narrow rail: the collapsed root that has no scroll region.
  if (railRoot && frame) add(railRoot, MARKS.compact)
  return { marks, agentMode }
}

/** Apply one pass, writing only differences so a steady DOM causes no invalidation. */
export function applySidebarMarks(doc, state) {
  const { marks, agentMode } = sidebarMarks(doc)
  const root = doc.documentElement
  if (root) {
    const has = root.hasAttribute(AGENT_ATTR)
    if (agentMode && !has) root.setAttribute(AGENT_ATTR, '')
    else if (!agentMode && has) root.removeAttribute(AGENT_ATTR)
  }
  const previous = state?.previous ?? new Map()
  for (const [element, set] of previous) {
    if (marks.get(element) === set) continue
    if (marks.has(element)) continue
    for (const name of set) element.removeAttribute?.(name)
    element.removeAttribute?.(MARKER_ATTR)
  }
  let written = 0
  for (const [element, set] of marks) {
    const before = previous.get(element)
    if (before === set) continue
    if (!element.hasAttribute?.(MARKER_ATTR)) { element.setAttribute?.(MARKER_ATTR, ''); written++ }
    for (const name of set) {
      if (before?.has(name)) continue
      element.setAttribute?.(name, '')
      written++
    }
    for (const name of before ?? []) {
      if (set.has(name)) continue
      element.removeAttribute?.(name)
      written++
    }
  }
  return { state: { previous: marks, agentMode }, written, marked: marks.size }
}

const NOOP = () => {}

/**
 * Keep the markers current while the sidebar shell changes.
 *
 * One pass runs synchronously so the stylesheet never sees an unmarked shell,
 * then at most once per animation frame after a relevant mutation. Mutations
 * inside the conversation are ignored: chat streaming must not re-run it.
 */
export function mountSidebarMarkers(options = {}) {
  const doc = options.document ?? globalThis.document
  const win = options.window ?? globalThis.window
  if (!doc || typeof doc.querySelector !== 'function' || !doc.body) return NOOP
  let state = { previous: new Map(), agentMode: undefined }
  let scheduled = false
  let frame = null
  let observer = null
  let disposed = false

  const run = () => {
    scheduled = false
    frame = null
    if (disposed) return
    try { state = applySidebarMarks(doc, state).state } catch { /* keep the last good markers */ }
  }
  const schedule = () => {
    if (scheduled || disposed) return
    scheduled = true
    if (win && typeof win.requestAnimationFrame === 'function') frame = win.requestAnimationFrame(run)
    else queueMicrotask(run)
  }
  // The layout switches live on the frame above the sidebar, so they cannot be
  // filtered by subtree: any change to them can move every anchor.
  const LAYOUT_ATTRS = new Set(['data-sidebar-collapsed', 'data-sidebar-drawer', 'data-bt-layout', 'data-bt-motion'])
  const relevant = record => {
    const target = record.target
    if (record.type === 'attributes') {
      if (LAYOUT_ATTRS.has(record.attributeName)) return true
      if (target === doc.body || target === doc.documentElement) return true
      return Boolean(target.nodeType === 1 && (target.matches?.(SIDEBAR) || target.closest?.(SIDEBAR)))
    }
    if (target === doc.body || target === doc.documentElement) return true
    if (target.nodeType === 1 && target.closest?.(SIDEBAR)) return true
    for (const node of [...record.addedNodes, ...record.removedNodes]) {
      if (node.nodeType !== 1) continue
      if (node.matches?.(SIDEBAR + ', ' + DS_BOT_SELECTOR) || node.querySelector?.(SIDEBAR + ', ' + DS_BOT_SELECTOR)) return true
    }
    return false
  }

  run()
  if (typeof MutationObserver === 'function') {
    observer = new MutationObserver(records => { if (records.some(relevant)) schedule() })
    observer.observe(doc.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-sidebar-collapsed', 'data-sidebar-drawer', 'data-bt-layout', 'data-bt-motion', 'class'],
    })
  }
  return () => {
    disposed = true
    observer?.disconnect()
    observer = null
    if (frame !== null && typeof win?.cancelAnimationFrame === 'function') win.cancelAnimationFrame(frame)
    frame = null
    for (const [element, set] of state.previous) {
      for (const name of set) element.removeAttribute?.(name)
      element.removeAttribute?.(MARKER_ATTR)
    }
    state = { previous: new Map(), agentMode: undefined }
    doc.documentElement?.removeAttribute?.(AGENT_ATTR)
  }
}

export { ALL_MARKS }