/**
 * Both display modes of the conversation-area Chinese layer, in one place.
 *
 * - `bilingual` appends one grey line under the row (`data-dsh-zh-line`), keeping
 *   the original text. Appending a sibling is safe for React reconciliation: the
 *   original text node is never touched.
 * - `zh` rewrites the text node itself and remembers the text it replaced in a
 *   Map, so switching back — or flipping the feature off — restores every value.
 *   The remembered text is the source the guard resolved on the latest pass, so a
 *   restore always puts back what the host last rendered, never an older value.
 *
 * Nothing here decides *what* to translate; the guard calls these methods after
 * resolving a text through the dictionary or the translation queue.
 */

import { SHIMMER_SELECTOR, SHIMMER_TEXT_SELECTOR } from '../../shared/dom-probes.js'

/** Marks the appended translation line, both for styling and for "our own node" checks. */
export const ZH_LINE_ATTR = 'data-dsh-zh-line'
export const ZH_LINE_CLASS = 'dsh-chat-zh-line'

/**
 * While a row streams, DSH draws a moving highlight over its summary: a second
 * copy of the same text, rendered from the `data-shimmer-text` attribute. A node
 * that is rewritten must take that copy along, or the highlight keeps sweeping the
 * original English across the Chinese text. Returns the copy that mirrors the
 * node, or null when the row is not streaming.
 * @param {Text} node
 * @param {string} [source] the text the copy is expected to hold
 * @returns {Element | null}
 */
function shimmerCopyOf(node, source) {
  const root = node?.parentElement?.closest?.(SHIMMER_SELECTOR)
  if (!root || typeof root.querySelectorAll !== 'function') return null
  let copies
  try { copies = root.querySelectorAll(SHIMMER_TEXT_SELECTOR) } catch { return null }
  const expected = typeof source === 'string' ? source.trim() : ''
  const current = (node.nodeValue ?? '').trim()
  for (const copy of copies) {
    const value = copy.getAttribute?.('data-shimmer-text')
    if (value === expected || value === current) return copy
  }
  return null
}

/**
 * @param {Document | undefined} doc
 */
export function createChatZhRenderer(doc) {
  /** @type {Map<Element, Element>} */
  const rowLines = new Map()
  /**
   * @type {Map<Text, { original: string, applied: string | null }>} rewritten text
   * node -> the text it replaced and the translation written over it. A node whose
   * value is no longer `applied` was rewritten by the host in the meantime, so it
   * must not be restored: our translation is not in it any more.
   */
  const originals = new Map()

  const removeElement = (element) => {
    if (!element) return
    try {
      if (typeof element.remove === 'function') element.remove()
      else element.parentNode?.removeChild?.(element)
    } catch { /* node may already be detached */ }
  }

  return {
    /** Show (or update) the bilingual translation line under a row. */
    showLine(row, zh) {
      const text = typeof zh === 'string' ? zh.trim() : ''
      if (!text) { this.hideLine(row); return }
      const existing = rowLines.get(row)
      if (existing) {
        // The host can rebuild the row's children, which drops a line it does not
        // own. Such a line is gone for the reader, so append a fresh one.
        if (existing.isConnected === false) rowLines.delete(row)
        else {
          if (existing.textContent !== text) existing.textContent = text
          return
        }
      }
      if (!doc || typeof doc.createElement !== 'function' || typeof row?.appendChild !== 'function') return
      const line = doc.createElement('span')
      line.setAttribute(ZH_LINE_ATTR, '')
      line.className = ZH_LINE_CLASS
      line.textContent = text
      row.appendChild(line)
      rowLines.set(row, line)
    },
    /** Remove the translation line of one row. */
    hideLine(row) {
      const line = rowLines.get(row)
      if (line === undefined) return
      removeElement(line)
      rowLines.delete(row)
    },
    /** Remove every translation line (mode switch, disable, dispose). */
    hideAllLines() {
      for (const line of rowLines.values()) removeElement(line)
      rowLines.clear()
    },
    /** Rows that currently carry a translation line. */
    rows() {
      return [...rowLines.keys()]
    },
    /**
     * Replace a text node's value with Chinese. `source` is the text being
     * replaced as the host last rendered it; it is what a restore writes back.
     */
    applyText(node, zh, source) {
      if (!node || typeof zh !== 'string' || zh === '') return
      const known = originals.get(node)
      const original = typeof source === 'string' ? source : known?.original
      if (original !== undefined && (known?.original !== original || known?.applied !== zh)) {
        originals.set(node, { original, applied: zh })
      }
      const copy = shimmerCopyOf(node, original)
      if (node.nodeValue !== zh) node.nodeValue = zh
      if (copy && copy.getAttribute('data-shimmer-text') !== zh.trim()) copy.setAttribute('data-shimmer-text', zh.trim())
    },
    forgetText(node) {
      originals.delete(node)
    },
    /** Only edits that still match our last write belong to the renderer. */
    isApplied(node) {
      const entry = originals.get(node)
      return entry !== undefined && entry.applied === node.nodeValue
    },
    sourceText(node) {
      const entry = originals.get(node)
      if (entry && node.nodeValue === entry.applied) return entry.original
      if (entry) originals.delete(node)
      return node.nodeValue ?? ''
    },
    /** Text nodes whose value is currently a translation of ours. */
    rewritten() {
      return [...originals.keys()]
    },
    /**
     * Put one text node's original value back — unless the host has rewritten the
     * node since, in which case what it shows is the host's text and must stay.
     */
    restoreText(node) {
      const entry = originals.get(node)
      if (entry === undefined) return
      originals.delete(node)
      const current = node?.nodeValue
      if (entry.applied !== null && current !== entry.applied) return
      const copy = shimmerCopyOf(node)
      try { node.nodeValue = entry.original } catch { /* detached node */ }
      copy?.setAttribute('data-shimmer-text', entry.original.trim())
    },
    /** Put every rewritten text node back. */
    restoreAllTexts() {
      for (const node of originals.keys()) this.restoreText(node)
    },
    lineCount() {
      return rowLines.size
    },
    textCount() {
      return originals.size
    },
    dispose() {
      this.hideAllLines()
      this.restoreAllTexts()
    },
  }
}
