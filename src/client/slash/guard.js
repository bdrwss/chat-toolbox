/**
 * Display-only DOM guard for the `/` slash menu. Swaps ONLY the description span
 * text for a Chinese translation, leaving names, aliases, icons, and every
 * host/RPC/model-visible value untouched. Anchors are the stable
 * `data-trigger-menu` attribute and the `dsh-slash-option-<source>-<index>` option
 * ids; if a future DSH build changes the structure the guard degrades to a no-op.
 */
import { isBuiltinCommand, translateDescription } from './dict.js'
import { addSlashRefreshHook, getSlashLive } from './live.js'
import { classifySpans } from './rows.js'

/** Sources whose rows this guard translates; `@` reference sources are skipped. */
const TRANSLATED_SOURCES = new Set(['skill', 'command'])
const MENU_SELECTOR = '[data-trigger-menu]'
const OPTION_ID = /^dsh-slash-option-(.+)-(\d+)$/

/**
 * Mount the display-layer guard. `getState()` returns `{ enabled, dict }` read on
 * every pass (defaults to the shared live toggle). While enabled it swaps
 * descriptions; while disabled it restores originals, so flipping the live toggle
 * reacts at once. Returns a disposer that disconnects the observer and restores
 * the original text of every tracked node still in the DOM.
 * @param {() => {enabled:boolean, dict:Record<string,string>}} [getState]
 * @returns {() => void}
 */
export function mountSlashZhGuard(getState = getSlashLive) {
  if (typeof document === 'undefined' || typeof MutationObserver !== 'function' || !document.body) {
    return () => {}
  }
  let tracked = new Map()
  let timer = null
  let disposed = false

  const applyRow = (row, dict, next) => {
    const source = OPTION_ID.exec(row.id ?? '')?.[1]
    if (!TRANSLATED_SOURCES.has(source)) return
    const spans = []
    for (const el of row.children) {
      if (el.tagName !== 'SPAN' || el.querySelector?.('svg') || el.querySelector?.('kbd')) continue
      const current = el.textContent ?? ''
      const old = tracked.get(el)
      // A recycled row can keep the same element while receiving new Host text.
      spans.push({ el, current, text: old?.rendered === current ? old.original : current })
    }
    const classified = classifySpans(spans, source, dict)
    if (!classified || classified.descriptionIndex < 0) return
    if (source === 'command' && isBuiltinCommand(classified.name)) return
    const { el, current, text } = spans[classified.descriptionIndex]
    const rendered = translateDescription(source, classified.name, text, dict)
    if (rendered === null) return
    if (current !== rendered) el.textContent = rendered
    next.set(el, { original: text, rendered })
  }

  const reconcile = (next = new Map()) => {
    for (const [el, { original, rendered }] of tracked) {
      if (!next.has(el) && el.isConnected !== false && el.textContent === rendered) {
        try { el.textContent = original } catch { /* node may be gone */ }
      }
    }
    tracked = next
  }

  const applyAll = () => {
    if (disposed) return
    const state = getState()
    if (!state || state.enabled === false) return reconcile()
    const next = new Map()
    const dict = state.dict ?? {}
    let menus
    try { menus = document.body.querySelectorAll(MENU_SELECTOR) } catch { return }
    for (const menu of menus) {
      let rows
      try { rows = menu.querySelectorAll('button[role="option"]') } catch { continue }
      for (const row of rows) {
        try { applyRow(row, dict, next) } catch { /* one bad row must not starve the rest */ }
      }
    }
    reconcile(next)
  }

  const schedule = () => {
    if (disposed || timer !== null) return
    timer = setTimeout(() => { timer = null; applyAll() }, 0)
  }

  const containsMenu = node => node.nodeType === 1 && (node.matches?.(MENU_SELECTOR) || node.querySelector?.(MENU_SELECTOR))
  const observer = new MutationObserver(records => {
    if (disposed || timer !== null) return
    for (const { target, addedNodes, removedNodes } of records) {
      // Avoid searching the whole chat subtree on every streaming text change.
      const el = target.nodeType === 1 ? target : target.parentElement
      if (el?.closest?.(MENU_SELECTOR)) return schedule()
      for (const node of addedNodes ?? []) if (containsMenu(node)) return schedule()
      if (tracked.size) for (const node of removedNodes ?? []) if (containsMenu(node)) return schedule()
    }
  })
  observer.observe(document.body, { childList: true, subtree: true, characterData: true })
  // Let setSlashLive re-apply / restore synchronously, without waiting for a mutation.
  const removeHook = addSlashRefreshHook(applyAll)
  applyAll()

  return () => {
    disposed = true
    removeHook()
    observer.disconnect()
    if (timer !== null) { clearTimeout(timer); timer = null }
    reconcile()
  }
}