/**
 * Both display modes of the conversation-area Chinese layer, in one place.
 *
 * - `bilingual` appends one grey line under the row (`data-dsh-zh-line`), keeping
 *   the original text. Appending a sibling is safe for React reconciliation: the
 *   original text node is never touched.
 * - `zh` rewrites the text node itself and remembers the original in a Map, so
 *   switching back — or flipping the feature off — restores every value.
 *
 * Nothing here decides *what* to translate; the guard calls these methods after
 * resolving a text through the dictionary or the translation queue.
 */

/** Marks the appended translation line, both for styling and for "our own node" checks. */
export const ZH_LINE_ATTR = 'data-dsh-zh-line'
export const ZH_LINE_CLASS = 'dsh-chat-zh-line'

/**
 * @param {Document | undefined} doc
 */
export function createChatZhRenderer(doc) {
  /** @type {Map<Element, Element>} */
  const rowLines = new Map()
  /** @type {Map<Text, string>} */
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
        if (existing.textContent !== text) existing.textContent = text
        return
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
    /** Replace a text node's value with Chinese, remembering the original once. */
    applyText(node, zh) {
      if (!node || typeof zh !== 'string' || zh === '') return
      if (!originals.has(node)) originals.set(node, node.nodeValue ?? '')
      node.nodeValue = zh
    },
    /** Put one text node's original value back. */
    restoreText(node) {
      if (!originals.has(node)) return
      const original = originals.get(node)
      originals.delete(node)
      try { node.nodeValue = original } catch { /* detached node */ }
    },
    /** Put every rewritten text node back. */
    restoreAllTexts() {
      for (const [node, original] of originals) {
        try { node.nodeValue = original } catch { /* detached node */ }
      }
      originals.clear()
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