/**
 * Bounds and normalization for non-image files attached to the composer.
 *
 * The browser reads the current draft's File objects; the Host independently
 * applies the same limits because RPC input is untrusted. Names are reduced to
 * their leaf component so a local directory path never leaves the machine.
 */

export const DOCUMENT_LIMITS = Object.freeze({
  maxDocuments: 2,
  maxBytes: 5 * 1024 * 1024,
  defaultChars: 6000,
  minChars: 1000,
  maxChars: 100000,
  choices: Object.freeze([6000, 20000, 50000, 100000]),
  maxNameChars: 160,
  /** UTF-16 units: 100000 astral code points take two units each in zod. */
  wireChars: 200000,
  /** Upper bound for client-reported skips; this number only feeds a toast. */
  maxReportedSkips: 100,
})

/** Resolve the live per-document character cap, falling back per invalid value. */
export function documentCharLimit(value) {
  const raw = value && typeof value === 'object' && typeof value.get === 'function'
    ? (() => { try { return value.get() } catch { return undefined } })()
    : value
  return typeof raw === 'number' && Number.isFinite(raw)
    ? Math.min(DOCUMENT_LIMITS.maxChars, Math.max(DOCUMENT_LIMITS.minChars, Math.floor(raw)))
    : DOCUMENT_LIMITS.defaultChars
}

/** True only for a value the settings form itself offers. */
export function isDocumentCharChoice(value) {
  return DOCUMENT_LIMITS.choices.includes(value)
}

export function leafName(name) {
  if (typeof name !== 'string') return ''
  return name.split(/[\\/]/u).at(-1) ?? ''
}

/** Cut by Unicode code points without splitting a surrogate pair. */
export function clipDocumentText(text, maxChars = DOCUMENT_LIMITS.defaultChars) {
  if (typeof text !== 'string') return { text: '', truncated: false }
  let length = 0
  let end = 0
  for (const character of text) {
    if (length >= maxChars) return { text: text.slice(0, end), truncated: true }
    end += character.length
    length += 1
  }
  return { text, truncated: false }
}

export function documentDisplayName(name) {
  const leaf = leafName(name).trim()
  return leaf === '' ? 'document.txt' : clipDocumentText(leaf, DOCUMENT_LIMITS.maxNameChars).text
}

/**
 * Validate and clip request documents.
 *
 * Extra documents, malformed entries, empty text and NUL-containing text are
 * counted as skipped rather than failing the rewrite. `reportedSkipped` comes
 * from the browser's own pre-filter (size, read errors, binary detection) and
 * is clamped because it is only display metadata.
 *
 * @returns `{ documents, skipped }`; each accepted document keeps its flag.
 */
export function normalizeRequestDocuments(value, {
  enabled = true, reportedSkipped = 0, maxChars = DOCUMENT_LIMITS.defaultChars,
} = {}) {
  if (!enabled) return { documents: [], skipped: 0 }
  const list = Array.isArray(value) ? value : []
  const documents = []
  let skipped = clampSkips(reportedSkipped)
  for (const entry of list) {
    if (documents.length >= DOCUMENT_LIMITS.maxDocuments) {
      skipped += 1
      continue
    }
    if (entry === null || typeof entry !== 'object' || typeof entry.text !== 'string') {
      skipped += 1
      continue
    }
    if (entry.text.trim() === '' || entry.text.includes('\0')) {
      skipped += 1
      continue
    }
    const clipped = clipDocumentText(entry.text, maxChars)
    documents.push({
      name: documentDisplayName(entry.name),
      text: clipped.text,
      ...(entry.truncated === true || clipped.truncated ? { truncated: true } : {}),
    })
  }
  return { documents, skipped }
}

function clampSkips(value) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? Math.min(DOCUMENT_LIMITS.maxReportedSkips, Math.floor(value))
    : 0
}
