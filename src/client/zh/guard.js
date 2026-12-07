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
import { CHAT_ZH_DEFAULTS, lookupChatZh } from './dict.js'
import { classifyChatText, splitChatSegments, stripErrorPrefix } from './classify.js'
import { createChatZhQueue } from './queue.js'
import { createChatZhRenderer, ZH_LINE_ATTR } from './render.js'
import { addChatZhRefreshHook, getChatZhLive } from './live.js'

/**
 * Row roots: every tool, reasoning and command row carries `data-variant` together
 * with `data-state`. The state attribute matters: an attachment button inside a
 * message also carries `data-variant` alone, and it is not a row.
 */
const ROW_SELECTOR = '[data-variant][data-state]'
/** Context-injection rows carry no `data-variant`; their producer/summary spans do. */
const CONTEXT_SELECTOR = '[data-context-source], [data-context-summary]'
/**
 * Chat seats that hold exactly one message: a turn failure or a model retry
 * shows a localized title next to the raw error sentence.
 */
const MESSAGE_SEAT_SELECTOR = '[data-chat-flow-kind="turn-error"], [data-chat-flow-kind="model-retry"]'
const CANDIDATE_SELECTOR = `${ROW_SELECTOR}, ${CONTEXT_SELECTOR}, ${MESSAGE_SEAT_SELECTOR}`
/**
 * The header of a collapsible row: DSH places the title and the collapsed summary
 * in it and renders the expanded body beside it, outside the header.
 */
const HEADER_SELECTOR = '[data-disclosure-header]'
/** Expanded bodies and code are never read: the official CoT layer owns reasoning bodies. */
const SKIP_SELECTOR = [
  'pre',
  'code',
  'kbd',
  'svg',
  'input',
  'textarea',
  '[data-text-interaction-source]',
  '[data-shimmer-decoration]',
  '[data-context-injection-body]',
  '[data-step-process-body]',
  '[data-system-prompt-body]',
  `[${ZH_LINE_ATTR}]`,
].join(', ')
const SKIP_TAGS = new Set(['PRE', 'CODE', 'KBD', 'SVG', 'INPUT', 'TEXTAREA', 'SCRIPT', 'STYLE'])
/** Attribute changes that show or hide a row's summary without touching its text. */
const WATCHED_ATTRIBUTES = ['data-preview', 'data-open', 'data-expanded']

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
  /** @type {Map<Text, { original: string, applied?: string }>} */
  const nodeState = new Map()
  const warned = new Set()
  let diagnosed = false
  let disposed = false
  let timer = null
  let wasActive = false
  let lastTarget
  let lastCanRequest = false

  const queue = createChatZhQueue({
    translate: options.translate ?? (async () => ({ translations: [] })),
    onResult: (text, zh, error) => {
      // One console warning per failure kind: a dead endpoint must not spam the
      // console, and the row simply stays in its original language.
      if (error && !warned.has(error)) {
        warned.add(error)
        try { console.warn(`chat-toolbox: chat zh translation failed (${error})`) } catch { /* no console */ }
      }
      schedule()
    },
    debounceMs: options.debounceMs,
  })

  /** The part of a candidate that holds the row's own text: its header, or the whole element when it has none. */
  const scopeOf = (element) => {
    if (typeof element?.querySelector !== 'function') return element
    try {
      return element.querySelector(HEADER_SELECTOR) ?? element
    } catch { /* selector unsupported */ }
    return element
  }

  /**
   * Resolve one text node's value: dictionary first (whole text, then `·`
   * segments), then the translation cache. What still needs prose translation is
   * queued, unless `canRequest` is false. Returns the Chinese string, or null
   * while nothing is known yet.
   */
  const resolveText = (text, dict, canRequest) => {
    const value = typeof text === 'string' ? text.trim() : ''
    if (value === '') return null
    const direct = lookupChatZh(value, dict)
    if (direct !== null) return direct

    const errorPrefix = stripErrorPrefix(value)
    if (errorPrefix !== null) {
      const inner = resolveText(errorPrefix.rest, dict, canRequest)
      return inner === null ? null : `${errorPrefix.prefixZh}${inner}`
    }

    /** The cached translation of a fragment, or null (queueing it when allowed). */
    const cached = (fragment) => {
      const known = queue.get(fragment)
      if (known !== undefined) return known
      if (canRequest) queue.enqueue(fragment)
      return null
    }

    const segments = splitChatSegments(value)
    if (segments.length > 1) {
      let changed = false
      const parts = segments.map((segment) => {
        const known = lookupChatZh(segment, dict)
        if (known !== null) { changed = true; return known }
        if (classifyChatText(segment, dict) !== 'translate') return segment
        const zh = cached(segment)
        if (zh === null) return segment
        changed = true
        return zh
      })
      return changed ? parts.join(' · ') : null
    }

    if (classifyChatText(value, dict) !== 'translate') return null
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
        const seat = element.closest('[data-chat-node-key]')
        if (seat) return seat
      } catch { /* selector unsupported */ }
    }
    return rowRootOf(element)
  }

  const applyAll = () => {
    if (disposed) return
    const state = getState() ?? {}
    // Not ready (the saved choice is still unknown) or switched off: show exactly
    // what the host rendered, and drop whatever was waiting for the translator.
    if (state.enabled === false || state.ready === false) {
      renderer.hideAllLines()
      renderer.restoreAllTexts()
      nodeState.clear()
      if (wasActive) queue.cancel()
      wasActive = false
      return
    }
    // Coming back from off (or from the not-ready state) is a fresh start: a
    // fragment parked after its failures gets its retries back.
    const resumed = !wasActive
    wasActive = true
    const dict = state.dict ?? CHAT_ZH_DEFAULTS
    const mode = state.mode === 'zh' ? 'zh' : 'bilingual'
    // Prose is only requested while a translator service can answer. While the
    // Host reports none, the dictionary and already-cached translations still apply.
    const canRequest = state.translator !== false
    if (state.target !== lastTarget) {
      // Another target language voids every translation learned so far.
      lastTarget = state.target
      queue.clear()
    }
    if (resumed || (canRequest && !lastCanRequest)) queue.reset()
    lastCanRequest = canRequest
    if (mode === 'bilingual' && renderer.textCount() > 0) {
      // Leaving only-zh: put every rewritten value back before building lines.
      renderer.restoreAllTexts()
      for (const record of nodeState.values()) record.applied = undefined
    }

    let candidates
    try { candidates = doc.body.querySelectorAll(CANDIDATE_SELECTOR) } catch { return }
    if (!diagnosed) {
      diagnosed = true
      // Self-check: if the chat flow is on screen but no row carries the anchors,
      // a future DSH build changed the structure. Stay passive and say so once.
      try {
        if (candidates.length === 0 && doc.body.querySelector('[data-chat-flow]')) {
          console.warn('chat-toolbox: chat zh row anchors not found; the guard stays passive')
        }
      } catch { /* selector unsupported */ }
    }

    /** @type {Map<Element, string[]>} */
    const pieces = new Map()
    const visited = new Set()
    for (const element of candidates) {
      if (hidesItsSummary(element)) continue
      const host = lineHostOf(element)
      if (!host) continue
      const nodes = []
      collectTextNodes(scopeOf(element), nodes)
      for (const node of nodes) {
        const raw = node.nodeValue ?? ''
        if (raw.trim() === '') continue
        visited.add(node)
        let record = nodeState.get(node)
        if (record === undefined) {
          record = { original: raw }
          nodeState.set(node, record)
        } else if (record.applied !== undefined && raw === record.applied) {
          // Our own only-zh write: resolve from the remembered source below.
        } else if (record.original !== raw) {
          // The host wrote new content over what we last saw. Nothing of ours is
          // in the node any more, so there is nothing of ours to restore either.
          record.original = raw
          record.applied = undefined
          renderer.forgetText(node)
        }
        const rewritten = record.applied !== undefined && raw === record.applied
        const source = rewritten ? record.original : raw
        const zh = resolveText(source, dict, canRequest)
        if (zh === null) {
          // Nothing to show yet. The node keeps whatever the host last rendered
          // there; writing an older text back would show content that is gone.
          continue
        }
        if (mode === 'zh') {
          renderer.applyText(node, withWhitespace(source, zh), source)
          record.applied = node.nodeValue ?? undefined
        } else {
          const list = pieces.get(host)
          if (list === undefined) pieces.set(host, [zh])
          else list.push(zh)
        }
      }
    }

    if (mode === 'zh') {
      renderer.hideAllLines()
      // A node the pass did not visit is no longer managed (its row is gone or
      // hides its summary): put the host's text back rather than leave a stale
      // translation in place.
      for (const node of renderer.rewritten()) {
        if (!visited.has(node)) renderer.restoreText(node)
      }
    } else {
      for (const row of renderer.rows()) {
        if (!pieces.has(row)) renderer.hideLine(row)
      }
      for (const [row, list] of pieces) renderer.showLine(row, joinPieces(list))
    }

    // Drop entries for rows that left the (virtualized) transcript.
    for (const node of nodeState.keys()) {
      if (node.isConnected === false) {
        nodeState.delete(node)
        renderer.restoreText(node)
      }
    }
  }

  const schedule = () => {
    if (disposed || timer !== null) return
    timer = setTimeout(() => { timer = null; applyAll() }, 0)
  }

  const isOwnLine = (node) => node?.nodeType === 1
    && typeof node.hasAttribute === 'function'
    && node.hasAttribute(ZH_LINE_ATTR)

  const observer = new Observer((records) => {
    for (const record of records) {
      // A row that starts or stops showing its summary changes no text.
      if (record?.type === 'attributes') { schedule(); return }
      if (record?.type === 'characterData') {
        const target = record.target
        const state = target ? nodeState.get(target) : undefined
        if (state?.applied !== undefined && target.nodeValue === state.applied) continue
        schedule()
        return
      }
      const added = record?.addedNodes ? [...record.addedNodes] : []
      if (added.length > 0 && added.every(isOwnLine)) continue
      schedule()
      return
    }
  })
  observer.observe(doc.body, {
    childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: WATCHED_ATTRIBUTES,
  })
  const removeHook = addChatZhRefreshHook(applyAll)
  applyAll()

  return () => {
    disposed = true
    removeHook()
    observer.disconnect()
    if (timer !== null) { clearTimeout(timer); timer = null }
    queue.dispose()
    renderer.dispose()
    nodeState.clear()
  }
}
