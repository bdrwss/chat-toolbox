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
  const originals = new WeakMap()
  const tracked = new Set()
  let timer = null
  let disposed = false

  const applyRow = (row, dict) => {
    const match = OPTION_ID.exec(row.id ?? '')
    if (!match) return
    const source = match[1]
    if (!TRANSLATED_SOURCES.has(source)) return
    const elements = []
    const descriptors = []
    for (const child of row.children) {
      if (child.tagName !== 'SPAN') continue
      elements.push(child)
      descriptors.push({
        text: child.textContent ?? '',
        hasSvg: typeof child.querySelector === 'function' && child.querySelector('svg') !== null,
        hasKbd: typeof child.querySelector === 'function' && child.querySelector('kbd') !== null,
      })
    }
    // Rebuild the eligible element list in the same order classifySpans uses.
    const eligibleEls = elements.filter((el, i) => !descriptors[i].hasSvg && !descriptors[i].hasKbd)
    const classified = classifySpans(descriptors, source, dict)
    if (!classified || classified.descriptionIndex < 0) return
    // Host already localizes built-in commands; never overwrite their curated copy.
    if (source === 'command' && isBuiltinCommand(classified.name)) return
    const target = eligibleEls[classified.descriptionIndex]
    if (!target) return
    const current = target.textContent ?? ''
    const next = translateDescription(source, classified.name, current, dict)
    if (next === null || next === current) return
    if (!originals.has(target)) originals.set(target, current)
    tracked.add(target)
    target.textContent = next
  }

  const restoreAll = () => {
    for (const el of tracked) {
      if (el.isConnected !== false && originals.has(el)) {
        try { el.textContent = originals.get(el) } catch { /* node may be gone */ }
      }
    }
    tracked.clear()
  }

  const applyAll = () => {
    if (disposed) return
    const state = getState()
    if (!state || state.enabled === false) { restoreAll(); return }
    const dict = state.dict ?? {}
    let menus
    try { menus = document.body.querySelectorAll(MENU_SELECTOR) } catch { return }
    for (const menu of menus) {
      let rows
      try { rows = menu.querySelectorAll('button[role="option"]') } catch { continue }
      for (const row of rows) {
        try { applyRow(row, dict) } catch { /* one bad row must not starve the rest */ }
      }
    }
    // Drop detached nodes so the tracked set does not grow without bound.
    for (const el of tracked) {
      if (el.isConnected === false) { tracked.delete(el); originals.delete(el) }
    }
  }

  const schedule = () => {
    if (disposed || timer !== null) return
    timer = setTimeout(() => { timer = null; applyAll() }, 0)
  }

  const touchesMenu = (node) => {
    if (!node) return false
    // characterData records target text nodes; climb to the owning element.
    const el = node.nodeType === 1 ? node : node.parentElement
    if (!el) return false
    if (typeof el.closest === 'function' && el.closest(MENU_SELECTOR)) return true
    if (typeof el.querySelector === 'function' && el.querySelector(MENU_SELECTOR)) return true
    return false
  }

  const observer = new MutationObserver((records) => {
    for (const record of records) {
      if (touchesMenu(record.target)) { schedule(); return }
      for (const node of record.addedNodes ?? []) {
        if (touchesMenu(node)) { schedule(); return }
      }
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
    restoreAll()
  }
}