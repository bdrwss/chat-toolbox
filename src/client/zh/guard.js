/**
 * Display-layer guard for the conversation transcript: shows the English text of
 * chat *rows* (reasoning previews, tool calls, shell commands, row errors, context
 * producers) in Chinese, in place and in real time.
 *
 * It is a guard, not a renderer: it never replaces a shipped node renderer, so the
 * tool views, icons, disclosures and streaming states stay exactly the host's. It
 * only reads text nodes inside row roots and
 * - resolves fixed identifiers through the built-in dictionary (instant, free),
 * - machine-translates prose through the Host `translateChat` Remote (debounced,
 *   cached, rate-limited by `queue.js`),
 * - appends one grey line per row (bilingual) or rewrites the text node (only-zh),
 *   restoring everything when switched off or unmounted.
 *
 * Anchors are the semantic `data-*` attributes the chat rows already carry
 * (`data-variant`, `data-context-source`, `data-context-summary`); a future DSH
 * build that drops them degrades to a no-op instead of corrupting the transcript.
 */
import { CHAT_ZH_DEFAULTS, lookupChatZh } from './dict.js'
import { classifyChatText, splitChatSegments, stripErrorPrefix } from './classify.js'
import { createChatZhQueue } from './queue.js'
import { createChatZhRenderer, ZH_LINE_ATTR } from './render.js'
import { addChatZhRefreshHook, getChatZhLive } from './live.js'

/** Row roots: every tool/reasoning/command row carries `data-variant`. */
const ROW_SELECTOR = '[data-variant]'
/** Context-injection rows carry no `data-variant`; their producer/summary spans do. */
const CONTEXT_SELECTOR = '[data-context-source], [data-context-summary]'
const CANDIDATE_SELECTOR = `${ROW_SELECTOR}, ${CONTEXT_SELECTOR}`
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

/**
 * Mount the guard. `getState()` returns `{ enabled, mode, dict }` on every pass
 * (defaults to the shared live state), so toggling reacts at once.
 *
 * @param {object} [options]
 * @param {(texts: string[], signal?: AbortSignal) => Promise<unknown>} [options.translate]
 * @param {() => { enabled?: boolean, mode?: string, dict?: Record<string, string> }} [options.getState]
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

  /**
   * Resolve one text node's value: dictionary first (whole text, then `·`
   * segments), then the translation cache, then enqueue what still needs prose
   * translation. Returns the Chinese string, or null while nothing is known yet.
   */
  const resolveText = (text, dict) => {
    const value = typeof text === 'string' ? text.trim() : ''
    if (value === '') return null
    const direct = lookupChatZh(value, dict)
    if (direct !== null) return direct

    const errorPrefix = stripErrorPrefix(value)
    if (errorPrefix !== null) {
      const inner = resolveText(errorPrefix.rest, dict)
      return inner === null ? null : `${errorPrefix.prefixZh}${inner}`
    }

    const segments = splitChatSegments(value)
    if (segments.length > 1) {
      let changed = false
      const parts = segments.map((segment) => {
        const known = lookupChatZh(segment, dict)
        if (known !== null) { changed = true; return known }
        if (classifyChatText(segment, dict) !== 'translate') return segment
        const cached = queue.get(segment)
        if (cached !== undefined) { changed = true; return cached }
        queue.enqueue(segment)
        return segment
      })
      return changed ? parts.join(' · ') : null
    }

    if (classifyChatText(value, dict) !== 'translate') return null
    const cached = queue.get(value)
    if (cached !== undefined) return cached
    queue.enqueue(value)
    return null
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

  /** The row element a translation line belongs to. */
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
    if (state.enabled === false) {
      renderer.hideAllLines()
      renderer.restoreAllTexts()
      nodeState.clear()
      return
    }
    const dict = state.dict ?? CHAT_ZH_DEFAULTS
    const mode = state.mode === 'zh' ? 'zh' : 'bilingual'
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
    for (const element of candidates) {
      const row = rowRootOf(element)
      if (!row) continue
      const host = lineHostOf(element) ?? row
      const nodes = []
      collectTextNodes(element, nodes)
      for (const node of nodes) {
        const raw = node.nodeValue ?? ''
        if (raw.trim() === '') continue
        let record = nodeState.get(node)
        if (record === undefined) {
          record = { original: raw }
          nodeState.set(node, record)
        } else if (record.applied !== undefined && raw === record.applied) {
          // Our own only-zh write: resolve from the remembered original.
        } else if (record.original !== raw) {
          record.original = raw
          record.applied = undefined
        }
        const source = record.applied !== undefined && raw === record.applied ? record.original : raw
        const zh = resolveText(source, dict)
        if (zh === null) {
          if (mode === 'zh') renderer.restoreText(node)
          continue
        }
        if (mode === 'zh') {
          renderer.applyText(node, withWhitespace(source, zh))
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
      if (record?.type === 'characterData') {
        const target = record.target
        const record0 = target ? nodeState.get(target) : undefined
        if (record0?.applied !== undefined && target.nodeValue === record0.applied) continue
        schedule()
        return
      }
      const added = record?.addedNodes ? [...record.addedNodes] : []
      if (added.length > 0 && added.every(isOwnLine)) continue
      schedule()
      return
    }
  })
  observer.observe(doc.body, { childList: true, subtree: true, characterData: true })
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