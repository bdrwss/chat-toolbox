/**
 * Persisted sidebar launcher pins.
 *
 * The host keeps its panel pin list in a module-private, in-memory snapshot
 * store (`createPanelPins()`), so a DSH restart returns every unpinned launcher
 * to the column — that is why "取消固定" did not survive a restart. Nothing
 * outside the sidebar plugin can reach that store, and the only handle the DOM
 * offers is each row's own unpin control.
 *
 * This module supplies the missing persistence through the plugin's own
 * `panelPins` config field (a volatile field, so writing it neither reloads the
 * plugin nor restarts anything):
 *
 * 1. every unpin is recorded — whichever control triggered it, our context menu
 *    or the row's native pin button — under the launcher's accessible name;
 * 2. on the next start the recorded names are replayed by clicking those same
 *    native unpin controls, so the host removes the launchers exactly as if the
 *    user had unpinned them again;
 * 3. a recorded launcher that reappears afterwards was re-pinned by the user
 *    through the host's own "更多" list, so its entry is dropped again.
 */

import { findLauncherRow, launcherLabelOf, panelNav, panelRowOf, unpinControlOf } from './panel-menu.js'
import { elementOf } from '../shared/utils.js'
import { observeAncestorPath, SIDEBAR_SEAT } from '../shared/dom-probes.js'

/** Config field that carries the hidden launcher names. */
export const PANEL_PINS_FIELD = 'panelPins'
/** One replay step per tick keeps each click on a live row. */
const REPLAY_STEP_MS = 50
/** Give up replaying after ~4s; the column is normally mounted well before that. */
const REPLAY_MAX_STEPS = 80
/** Let the host settle after the last replay click before watching for re-pins. */
const REPLAY_SETTLE_MS = 400
/** Coalesce the DOM churn of one interaction into a single re-pin scan. */
const REPIN_SCAN_MS = 150
/** Start without the stored list if the config form never delivers it. */
const REPLAY_WAIT_MS = 2000

/** Normalize a config value into a clean list of launcher names. */
export function panelPinList(value) {
  if (!Array.isArray(value)) return []
  const seen = new Set()
  for (const entry of value) {
    if (typeof entry !== 'string' || entry === '') continue
    seen.add(entry)
  }
  return [...seen]
}

/** Read the recorded launcher names from the plugin's config form. */
export function readPanelPins(form) {
  try {
    return panelPinList(form?.getSnapshot?.()?.value?.[PANEL_PINS_FIELD])
  } catch {
    return []
  }
}

/**
 * Persist the recorded launcher names.
 * @param form - plugin config form (`configForms.get('chat-toolbox')`).
 * @param labels - launcher names to keep hidden.
 * @returns The stored list, or null when the write was refused (read-only config).
 */
export async function writePanelPins(form, labels) {
  const clean = panelPinList(labels)
  try {
    const accepted = await form?.mutate?.([{ op: 'set', path: [PANEL_PINS_FIELD], value: clean }])
    return accepted === false ? null : clean
  } catch {
    return null
  }
}

/**
 * Mount pin persistence for the current Client lifetime.
 * @param form - plugin config form that stores `panelPins`.
 * @returns A disposer that removes every listener, timer, and observer.
 */
export function mountPanelPins(form) {
  if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return () => {}
  let labels = readPanelPins(form)
  let disposed = false
  let unsubscribe = null
  let replayStarted = false
  let waitTimer = null
  let stepTimer = null
  let settleTimer = null
  let scanTimer = null
  let observer = null
  let writes = Promise.resolve()
  let clicked = new Set()

  const persist = (next) => {
    labels = next
    writes = writes.then(() => writePanelPins(form, next)).then(() => {}, () => {})
  }
  const remember = (label) => {
    if (typeof label !== 'string' || label === '' || labels.includes(label)) return
    persist([...labels, label])
  }

  // 1. Record every unpin, whichever control the user pressed.
  const onUnpinClick = (event) => {
    const control = elementOf(event?.target)?.closest('button[aria-label]')
    if (!control) return
    const row = panelRowOf(control)
    if (!row || unpinControlOf(row) !== control) return
    remember(launcherLabelOf(row))
  }
  document.addEventListener('click', onUnpinClick, true)

  // 2. Replay the recorded names once the host has mounted its launcher column.
  const previousFocus = typeof document.activeElement === 'object' ? document.activeElement : null
  const startRepinWatch = () => {
    if (disposed || observer || typeof MutationObserver !== 'function' || !document.body) return
    let nav
    let scope, pathChanged
    function observeNav() {
      observer.disconnect()
      nav = panelNav()
      scope = nav ?? document.body.querySelector(SIDEBAR_SEAT) ?? document.body
      observer.observe(scope, { childList: true, subtree: true, attributeFilter: ['aria-label', 'data-sidebar-scrollport'] })
      // Detect a replaced column or shell without observing chat mutations.
      pathChanged = observeAncestorPath(observer, scope, { childList: true, attributeFilter: ['data-sidebar-scrollport'] })
    }
    observer = new MutationObserver((records = []) => {
      if (disposed) return
      if (pathChanged() || (nav && (nav.isConnected === false || !nav.parentElement?.hasAttribute('data-sidebar-scrollport')))) observeNav()
      else if (!nav) {
        if (scope.isConnected !== false && records.length && !records.some(record =>
          record.attributeName === 'data-sidebar-scrollport' || Array.from(record.addedNodes ?? []).some(node =>
            node.matches?.('nav, ' + SIDEBAR_SEAT) || (node.childElementCount && node.querySelector?.('nav, ' + SIDEBAR_SEAT))))) return
        observeNav()
      } else if (records.length && !records.some(record => record.target === nav || nav.contains?.(record.target))) return
      if (!nav || !labels.length || scanTimer !== null) return
      scanTimer = setTimeout(() => {
        scanTimer = null
        if (disposed || !nav || nav.isConnected === false) return
        const visible = new Set(Array.from(nav.children, launcherLabelOf))
        const next = labels.filter(label => !visible.has(label))
        if (next.length !== labels.length) persist(next)
      }, REPIN_SCAN_MS)
    })
    observeNav()
  }
  const finishReplay = () => {
    if (disposed) return
    const active = document.activeElement
    // The host focuses the "更多" launcher on every unpin; hand focus back.
    if (active && active !== previousFocus && typeof active.closest === 'function'
      && active.closest(SIDEBAR_SEAT) !== null) {
      if (previousFocus && typeof previousFocus.focus === 'function') previousFocus.focus({ preventScroll: true })
      else if (typeof active.blur === 'function') active.blur()
    }
    settleTimer = setTimeout(startRepinWatch, REPLAY_SETTLE_MS)
  }
  let steps = 0
  const replayStep = () => {
    stepTimer = null
    if (disposed) return
    if (labels.length === 0 || steps >= REPLAY_MAX_STEPS) {
      finishReplay()
      return
    }
    steps += 1
    if (panelNav() === null) {
      stepTimer = setTimeout(replayStep, REPLAY_STEP_MS)
      return
    }
    const pending = labels.filter(label => !clicked.has(label))
    for (const label of pending) {
      const row = findLauncherRow(label)
      if (!row) {
        // Already hidden, or the launcher's plugin is not registered: nothing to do.
        clicked.add(label)
        continue
      }
      const control = unpinControlOf(row)
      clicked.add(label)
      if (!control) continue
      control.click()
      stepTimer = setTimeout(replayStep, REPLAY_STEP_MS)
      return
    }
    finishReplay()
  }
  const beginReplay = () => {
    if (disposed || replayStarted) return
    replayStarted = true
    waitTimer = null
    // The config snapshot may land after the Client mounts; read it once it is here.
    labels = panelPinList([...labels, ...readPanelPins(form)])
    stepTimer = setTimeout(replayStep, REPLAY_STEP_MS)
  }
  if (configReady(form)) {
    beginReplay()
  } else if (typeof form?.subscribe === 'function') {
    unsubscribe = form.subscribe(() => {
      if (!configReady(form)) return
      unsubscribe?.()
      unsubscribe = null
      beginReplay()
    })
    // A form that never becomes ready must not leave the re-pin watcher unmounted.
    waitTimer = setTimeout(beginReplay, REPLAY_WAIT_MS)
  } else {
    beginReplay()
  }

  return () => {
    disposed = true
    unsubscribe?.()
    unsubscribe = null
    document.removeEventListener('click', onUnpinClick, true)
    if (stepTimer !== null) clearTimeout(stepTimer)
    if (settleTimer !== null) clearTimeout(settleTimer)
    if (scanTimer !== null) clearTimeout(scanTimer)
    if (waitTimer !== null) clearTimeout(waitTimer)
    observer?.disconnect()
    observer = null
  }
}

/** Whether the config form has delivered its value yet. */
function configReady(form) {
  try {
    const value = form?.getSnapshot?.()?.value
    return typeof value === 'object' && value !== null
  } catch {
    return false
  }
}