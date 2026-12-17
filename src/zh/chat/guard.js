/**
 * Display-layer guard for the conversation transcript: shows the English text of
 * chat *rows* (reasoning previews, tool calls, shell command descriptions, row
 * errors, context producers, turn failures) in Chinese, in place and in real time.
 *
 * It is a guard, not a renderer: it never replaces a shipped node renderer, so the
 * tool views, icons, disclosures and streaming states stay exactly the host's. It
 * reads only the text of a row's *header* — the title and the collapsed summary —
 * and
 * - resolves fixed identifiers through the built-in dictionary (instant, free),
 * - machine-translates prose through the Host `translateChat` Remote (debounced,
 *   cached, rate-limited, and backed off after failures by `queue.js`),
 * - appends one grey line per row (bilingual) or rewrites the text node (only-zh),
 *   restoring everything when switched off or unmounted.
 *
 * The expanded body of a row is never read. DSH renders every collapsible row as
 * a header (`data-disclosure-header`) followed by the body, and the body holds
 * code, file contents, tool output, or the official CoT layer's reasoning.
 *
 * Anchors are the semantic `data-*` attributes the chat rows already carry
 * (`data-variant`, `data-context-source`, `data-context-summary`,
 * `data-chat-flow-kind`); a future DSH build that drops them degrades to a no-op
 * instead of corrupting the transcript.
 *
 * Nothing is requested before the live state is `ready` (the Host poll or the
 * config form has answered once), so a user who saved the feature off never has a
 * transcript sent out during start-up. Nothing is requested either while the Host
 * reports that no translator service is mounted; the dictionary and the cache
 * still apply.
 */
import { CHAT_ZH_DEFAULTS, createChatZhLookup } from './dict.js'
import { isChatProse, splitChatSegments, stripErrorPrefix } from './classify.js'
import { createChatZhQueue } from './queue.js'
import { createChatZhRenderer, ZH_LINE_ATTR } from './render.js'
import {
  addChatZhRefreshHook, addChatZhRetryHook, getChatZhLive, setChatZhActivity,
} from './live.js'
import { CANDIDATE_SELECTOR, CHAT_HEADER, CHAT_NODE, CHAT_ROW_HINT, CONTEXT_SELECTOR, ROW_SELECTOR } from '../../shared/dom-probes.js'

/** Expanded bodies and code are never read: the official CoT layer owns reasoning bodies. */
const SKIP_SELECTOR = [
  'pre',
  'code',
  'kbd',
  'svg',
  'input',
  'textarea',
  'script',
  'style',
  '[data-text-interaction-source]',
  '[data-shimmer-decoration]',
  '[data-context-injection-body]',
  '[data-step-process-body]',
  '[data-system-prompt-body]',
  `[${ZH_LINE_ATTR}]`,
].join(', ')
const SKIP_TAGS = new Set(['PRE', 'CODE', 'KBD', 'SVG', 'INPUT', 'TEXTAREA', 'SCRIPT', 'STYLE'])
// A recycled element can gain or lose its role without any child-list changes.
const ROLE_ATTRIBUTES = ['data-variant', 'data-state', 'data-context-source', 'data-context-summary', 'data-chat-flow-kind']
const SCOPE_ATTRIBUTES = ['data-disclosure-header', 'data-text-interaction-source', 'data-shimmer-decoration',
  'data-context-injection-body', 'data-step-process-body', 'data-system-prompt-body']
const WATCHED_ATTRIBUTES = ['data-preview', 'data-open', 'data-expanded', 'data-chat-node-key', ...ROLE_ATTRIBUTES, ...SCOPE_ATTRIBUTES]
const SCOPE_SELECTOR = `${CHAT_HEADER}, [data-shimmer-text]`

function contains(root, node) {
  if (!root || !node) return false
  if (root.contains) return root.contains(node)
  for (let current = node; current; current = current.parentElement) if (current === root) return true
  return false
}

function link(index, key, element) {
  if (!index.has(key)) index.set(key, new Set())
  index.get(key).add(element)
}

function unlink(index, key, element) {
  const group = index.get(key)
  if (group?.delete(element) && !group.size) index.delete(key)
}

/** Re-attach the whitespace React left around a text value. */
function withWhitespace(original, zh) {
  const match = /^(\s*)([\s\S]*?)(\s*)$/.exec(original)
  return match ? `${match[1]}${zh}${match[3]}` : zh
}

/** Join one row's pieces without repeating a phrase the row shows twice. */
function joinPieces(pieces) {
  const seen = new Set()
  const out = []
  for (const piece of pieces) {
    const value = typeof piece === 'string' ? piece.trim() : ''
    if (value === '' || seen.has(value)) continue
    seen.add(value)
    out.push(value)
  }
  return out.join(' · ')
}

/** A settled reasoning row hides its preview unless it carries `data-preview`; a hidden text needs no translation. */
function hidesItsSummary(element) {
  if (typeof element?.getAttribute !== 'function' || typeof element.hasAttribute !== 'function') return false
  return element.getAttribute('data-variant') === 'think' && !element.hasAttribute('data-preview')
}

/**
 * Mount the guard. `getState()` returns `{ ready, enabled, mode, target, translator, dict }`
 * on every pass (defaults to the shared live state), so toggling reacts at once.
 *
 * @param {object} [options]
 * @param {(texts: string[], signal?: AbortSignal) => Promise<unknown>} [options.translate]
 * @param {() => { ready?: boolean, enabled?: boolean, mode?: string, target?: string, translator?: boolean, dict?: Record<string, string> }} [options.getState]
 * @param {Document} [options.document]
 * @param {typeof MutationObserver} [options.MutationObserver]
 * @param {number} [options.debounceMs]
 * @returns {() => void} disposer
 */
export function mountChatZhGuard(options = {}) {
  const doc = options.document ?? (typeof document === 'undefined' ? undefined : document)
  const Observer = options.MutationObserver ?? (typeof MutationObserver === 'function' ? MutationObserver : undefined)
  const getState = options.getState ?? getChatZhLive
  if (!doc || !doc.body || typeof Observer !== 'function') return () => {}

  const renderer = createChatZhRenderer(doc)
  const warned = new Set()
  let diagnosed = false
  let disposed = false
  let timer = null
  let wasActive = false
  let lastTarget
  let lastCanRequest = false
  let lastMode
  let lastDict = []
  let lookup
  let rescan = false
  // Each candidate contributes independently. Nested candidates can share both
  // a text node and a line host, and one translation can serve several rows.
  const candidates = new Map()
  const owners = new Map()
  const lines = new Map()
  const waiting = new Map()
  const dirty = new Set()
  const dirtyLines = new Set()
  let activityTimer = null
  let lastActivityKey = ''

  const publishActivity = () => {
    activityTimer = null
    if (disposed) return
    const stats = queue.stats()
    const error = [...warned].at(-1) ?? null
    const phase = stats.breaker ? 'paused'
      : stats.failed > 0 ? (stats.active > 0 || stats.pending > 0 ? 'translating' : 'partial')
        : stats.active > 0 ? 'translating'
          : stats.pending > 0 || stats.parked > 0 ? 'waiting' : 'idle'
    const nextError = phase === 'paused' || phase === 'partial' || phase === 'error' ? error : null
    const key = JSON.stringify([phase, stats.failed, stats.skipped, nextError])
    if (key === lastActivityKey) return
    lastActivityKey = key
    setChatZhActivity({ phase, failed: stats.failed, skipped: stats.skipped, error: nextError })
  }
  const scheduleActivity = () => {
    if (activityTimer !== null) return
    activityTimer = setTimeout(publishActivity, 250)
  }

  const queue = createChatZhQueue({
    translate: options.translate ?? (async () => ({ translations: [] })),
    onResult: (text, zh, error) => {
      // One console warning per failure kind: a dead endpoint must not spam the
      // console, and the row simply stays in its original language.
      if (error && !warned.has(error)) {
        warned.add(error)
        try { console.warn(`chat-toolbox: chat zh translation failed (${error})`) } catch { /* no console */ }
      }
      scheduleActivity()
      if (zh && waiting.has(text)) {
        for (const element of waiting.get(text)) dirty.add(element)
        schedule()
      }
    },
    debounceMs: options.debounceMs,
  })

  /** The part of a candidate that holds the row's own text: its header, or the whole element when it has none. */
  const scopeOf = (element) => {
    if (typeof element?.querySelector !== 'function') return element
    try {
      return element.querySelector(CHAT_HEADER) ?? element
    } catch { /* selector unsupported */ }
    return element
  }

  /**
   * Resolve one text node's value: dictionary first (whole text, then `·`
   * segments), then the translation cache. What still needs prose translation is
   * queued, unless `canRequest` is false. Returns the Chinese string, or null
   * while nothing is known yet.
   */
  const resolveText = (text, canRequest, fragments) => {
    const value = typeof text === 'string' ? text.trim() : ''
    if (value === '') return null
    const direct = lookup(value)
    if (direct !== null) return direct

    const errorPrefix = stripErrorPrefix(value)
    if (errorPrefix !== null) {
      const inner = resolveText(errorPrefix.rest, canRequest, fragments)
      return inner === null ? null : `${errorPrefix.prefixZh}${inner}`
    }

    /** The cached translation of a fragment, or null (queueing it when allowed). */
    const cached = (fragment) => {
      const known = queue.get(fragment)
      if (known !== undefined) return known
      if (canRequest) {
        fragments.add(fragment)
        queue.enqueue(fragment)
      }
      return null
    }

    const segments = splitChatSegments(value)
    if (segments.length > 1) {
      let changed = false
      const parts = segments.map((segment) => {
        const known = lookup(segment)
        if (known !== null) { changed = true; return known }
        if (!isChatProse(segment)) return segment
        const zh = cached(segment)
        if (zh === null) return segment
        changed = true
        return zh
      })
      return changed ? parts.join(' · ') : null
    }

    if (!isChatProse(value)) return null
    return cached(value)
  }

  /** Depth-first collection of live text nodes, skipping bodies, code, and our own lines. */
  const collectTextNodes = (element, out) => {
    const children = element?.childNodes
    if (!children || typeof children[Symbol.iterator] !== 'function') return
    for (const child of children) {
      if (!child) continue
      if (child.nodeType === 3) { out.push(child); continue }
      if (child.nodeType !== 1) continue
      const tag = typeof child.tagName === 'string' ? child.tagName.toUpperCase() : ''
      if (SKIP_TAGS.has(tag)) continue
      if (typeof child.matches === 'function') {
        try { if (child.matches(SKIP_SELECTOR)) continue } catch { /* selector unsupported */ }
      }
      collectTextNodes(child, out)
    }
  }

  /** The row element a translation line belongs to when no chat seat wraps it. */
  const rowRootOf = (element) => {
    if (typeof element?.closest !== 'function') return element?.parentElement ?? null
    try {
      const row = element.closest(ROW_SELECTOR)
      if (row) return row
      const context = element.closest(CONTEXT_SELECTOR)
      if (context) return context.parentElement ?? context
    } catch { /* selector unsupported */ }
    return element.parentElement ?? null
  }

  /**
   * The element the bilingual line is appended to: the chat seat that wraps the
   * whole row. Appending *inside* a row is not safe — a collapsed reasoning row is
   * `contain: size layout` with a fixed 24px height, so an inner line would be
   * clipped. A sibling under the seat wrapper always lays out below the row.
   */
  const lineHostOf = (element) => {
    if (typeof element?.closest === 'function') {
      try {
        const seat = element.closest(CHAT_NODE)
        if (seat) return seat
      } catch { /* selector unsupported */ }
    }
    return rowRootOf(element)
  }

  const reset = () => {
    candidates.clear()
    owners.clear()
    lines.clear()
    waiting.clear()
    dirty.clear()
    dirtyLines.clear()
    rescan = false
  }

  const reconcile = (mode, canRequest) => {
    const restore = new Set()
    for (const element of dirty) {
      const old = candidates.get(element)
      if (old) {
        for (const fragment of old.fragments) unlink(waiting, fragment, element)
        for (const node of old.rewritten) {
          unlink(owners, node, element)
          restore.add(node)
        }
        if (old.pieces.length) {
          unlink(lines, old.host, element)
          dirtyLines.add(old.host)
        }
        candidates.delete(element)
      }
      // Check final membership and hosting after all removals, moves and reuse.
      if (!contains(doc.body, element) || !element.matches(CANDIDATE_SELECTOR)) continue
      const host = lineHostOf(element)
      const scope = host && !hidesItsSummary(element) ? scopeOf(element) : null
      const entry = { host, scope, fragments: new Set(), rewritten: [], pieces: [] }
      candidates.set(element, entry)
      if (!scope) continue
      const nodes = []
      collectTextNodes(scope, nodes)
      for (const node of nodes) {
        const source = renderer.sourceText(node)
        const zh = resolveText(source, canRequest, entry.fragments)
        if (zh === null) continue
        if (mode === 'zh') {
          link(owners, node, element)
          entry.rewritten.push(node)
          renderer.applyText(node, withWhitespace(source, zh), source)
        } else entry.pieces.push(zh)
      }
      for (const fragment of entry.fragments) link(waiting, fragment, element)
      if (entry.pieces.length) {
        link(lines, host, element)
        dirtyLines.add(host)
      }
    }
    dirty.clear()
    // Delay restoration until every candidate has claimed its current nodes.
    for (const node of restore) if (!owners.has(node)) renderer.restoreText(node)
    for (const host of dirtyLines) {
      const group = lines.get(host)
      if (!group) { renderer.hideLine(host); continue }
      // Mutation order need not match the order of siblings in the transcript.
      const ordered = [...group].sort((a, b) => a.compareDocumentPosition(b) & 2 ? 1 : -1)
      renderer.showLine(host, joinPieces(ordered.flatMap(element => candidates.get(element).pieces)))
    }
    dirtyLines.clear()
  }

  const applyAll = () => {
    if (disposed) return
    const state = getState() ?? {}
    if (state.enabled === false || state.ready === false) {
      renderer.hideAllLines()
      renderer.restoreAllTexts()
      if (wasActive) queue.cancel()
      wasActive = false
      warned.clear()
      lastActivityKey = ''
      setChatZhActivity({ phase: 'idle', failed: 0, skipped: 0, error: null })
      reset()
      return
    }
    const mode = state.mode === 'zh' ? 'zh' : 'bilingual'
    const canRequest = state.translator !== false
    // Compare values and order, including edits made through the same dictionary
    // reference. A fresh snapshot also keeps the folded lookup consistent.
    const dict = Object.entries(state.dict ?? CHAT_ZH_DEFAULTS)
    const changed = !lookup || dict.length !== lastDict.length
      || dict.some(([key, value], i) => key !== lastDict[i][0] || value !== lastDict[i][1])
    if (changed) {
      lastDict = dict
      lookup = createChatZhLookup(Object.fromEntries(dict))
    }
    if (!wasActive || rescan) {
      let found
      try { found = doc.body.querySelectorAll(CANDIDATE_SELECTOR) } catch { return }
      for (const element of found) dirty.add(element)
      if (!diagnosed) {
        diagnosed = true
        try {
          if (found.length === 0 && doc.body.querySelector(CHAT_ROW_HINT)) {
            console.warn('chat-toolbox: chat zh row anchors not found; the guard stays passive')
          }
        } catch { /* selector unsupported */ }
      }
    }
    if (rescan || changed || mode !== lastMode || state.target !== lastTarget || canRequest !== lastCanRequest) {
      for (const element of candidates.keys()) dirty.add(element)
    }
    if (state.target !== lastTarget) queue.clear()
    if (!canRequest && lastCanRequest) queue.cancel()
    else if (!wasActive || (canRequest && !lastCanRequest)) queue.reset()
    if (mode !== lastMode && mode === 'bilingual') renderer.restoreAllTexts()
    lastTarget = state.target
    lastCanRequest = canRequest
    lastMode = mode
    wasActive = true
    rescan = false
    reconcile(mode, canRequest)
  }

  const schedule = () => {
    if (disposed || timer !== null) return
    timer = setTimeout(() => { timer = null; applyAll() }, 0)
  }

  const isOwnLine = node => node?.nodeType === 1 && node.hasAttribute(ZH_LINE_ATTR)

  // Visit every enclosing candidate, not just the closest one. A context label
  // can be part of a row header as well as an independently anchored fragment.
  const markAncestors = (target, scopeChanged = false) => {
    let element = target?.closest?.(CANDIDATE_SELECTOR)
    if (!element) return
    const skipped = target.closest(SKIP_SELECTOR)
    while (element && element !== doc.body) {
      const entry = candidates.get(element)
      if (scopeChanged || !entry || (entry.scope && !contains(element, entry.scope))
        || (contains(entry.scope, target) && !contains(entry.scope, skipped))) dirty.add(element)
      element = element.parentElement?.closest?.(CANDIDATE_SELECTOR)
    }
  }

  const markBranch = root => {
    if (root.nodeType !== 1) return false
    let scopeChanged = root.matches(SCOPE_SELECTOR)
    if (candidates.has(root) || root.matches(CANDIDATE_SELECTOR)) dirty.add(root)
    if (root.childElementCount === 0) return scopeChanged
    for (const child of root.querySelectorAll(`${CANDIDATE_SELECTOR}, ${SCOPE_SELECTOR}`)) {
      if (child.matches(CANDIDATE_SELECTOR)) dirty.add(child)
      if (child.matches(SCOPE_SELECTOR)) scopeChanged = true
    }
    return scopeChanged
  }

  const observer = new Observer(records => {
    if (disposed) return
    if (!wasActive) {
      // The live-state hook performs a fresh scan on enable. A custom state
      // provider can also become ready between mutations without firing a hook.
      const state = getState() ?? {}
      if (state.enabled !== false && state.ready !== false) schedule()
      return
    }
    for (const record of records) {
      const target = record.target
      if (!target) { rescan = true; continue }
      if (record.type === 'characterData') {
        if (!renderer.isApplied(target)) markAncestors(target.parentElement)
        continue
      }
      if (isOwnLine(target)) continue
      if (record.type === 'attributes') {
        const name = record.attributeName
        if (candidates.has(target)) dirty.add(target)
        if (name === 'data-chat-node-key' || (ROLE_ATTRIBUTES.includes(name)
          && (candidates.has(target) || target.matches(CANDIDATE_SELECTOR)))) {
          // Changing a seat or a row can also move its descendants' line host.
          const nested = target === doc.body ? candidates.keys() : target.querySelectorAll(CANDIDATE_SELECTOR)
          for (const element of nested) dirty.add(element)
        }
        markAncestors(target, SCOPE_ATTRIBUTES.includes(name))
        continue
      }
      let changed = false
      let scopeChanged = false
      const added = record.addedNodes ?? []
      const removed = record.removedNodes ?? []
      for (const node of [...added, ...removed]) {
        if (isOwnLine(node)) continue
        changed = true
        if (markBranch(node)) scopeChanged = true
      }
      if (removed.length && lines.has(target) && Array.from(removed).some(isOwnLine)) dirtyLines.add(target)
      if (changed) markAncestors(target, scopeChanged)
    }
    if (rescan || dirty.size || dirtyLines.size) schedule()
  })
  observer.observe(doc.body, {
    childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: WATCHED_ATTRIBUTES,
  })
  const removeHook = addChatZhRefreshHook(applyAll)
  const removeRetryHook = addChatZhRetryHook(() => {
    if (!disposed && wasActive && getState().enabled !== false) queue.reset()
    lastActivityKey = ''
    scheduleActivity()
  })
  applyAll()

  return () => {
    disposed = true
    removeHook()
    removeRetryHook()
    observer.disconnect()
    if (timer !== null) { clearTimeout(timer); timer = null }
    if (activityTimer !== null) { clearTimeout(activityTimer); activityTimer = null }
    queue.dispose()
    reset()
    renderer.dispose()
  }
}
