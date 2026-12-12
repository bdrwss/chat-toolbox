/**
 * Non-image composer attachments for one enhancement request.
 *
 * DSH keeps the browser File behind non-image draft chips just as it does for
 * images. Only current-composer files are read; historical uploads are never
 * inspected. The Host applies the same count/character limits because a
 * browser must not be trusted to obey them.
 */

import {
  clipDocumentText, DOCUMENT_LIMITS, documentCharLimit, leafName,
} from '../../documents.js'

export const MAX_DRAFT_DOCUMENTS = DOCUMENT_LIMITS.maxDocuments
export const MAX_DRAFT_DOCUMENT_BYTES = DOCUMENT_LIMITS.maxBytes
export const MAX_DRAFT_DOCUMENT_CHARS = DOCUMENT_LIMITS.defaultChars

/** Whether a draft attachment is a non-image file we can read locally. */
export function isSendableDocument(attachment) {
  if (attachment === null || typeof attachment !== 'object' || attachment.kind !== 'file') return false
  const file = attachment.file
  if (file === null || typeof file !== 'object' || typeof file.text !== 'function') return false
  if (typeof file.size === 'number' && file.size > MAX_DRAFT_DOCUMENT_BYTES) return false
  return true
}

/**
 * @returns `{ documents, skipped }`; unreadable files are counted but never
 * fail the whole rewrite. Binary detection is intentionally conservative:
 * NUL bytes and invalid replacement characters after decoding are skipped.
 */
export async function collectDraftDocuments(conversation, attachmentIds, signal, maxChars) {
  const result = { documents: [], skipped: 0 }
  if (!Array.isArray(attachmentIds) || attachmentIds.length === 0) return result
  const charLimit = documentCharLimit(maxChars)
  const resolve = conversation?.resolveDraftAttachments
  if (typeof resolve !== 'function') return result
  let attachments
  try { attachments = resolve.call(conversation, attachmentIds) } catch { return result }
  for (const attachment of Array.isArray(attachments) ? attachments : []) {
    if (signal?.aborted === true) return result
    if (attachment?.kind === 'image') continue
    if (!isSendableDocument(attachment)) {
      if (attachment?.kind === 'file') result.skipped += 1
      continue
    }
    if (result.documents.length >= MAX_DRAFT_DOCUMENTS) {
      result.skipped += 1
      continue
    }
    try {
      const file = attachment.file
      const text = await file.text()
      if (signal?.aborted === true) return result
      if (typeof text !== 'string' || text.trim() === '' || text.includes('\0') || text.includes('\uFFFD')) {
        result.skipped += 1
        continue
      }
      const clipped = clipDocumentText(text, charLimit)
      result.documents.push({
        name: leafName(file.name),
        text: clipped.text,
        ...(clipped.truncated ? { truncated: true } : {}),
      })
    } catch {
      result.skipped += 1
    }
  }
  result.skipped = Math.min(result.skipped, DOCUMENT_LIMITS.maxReportedSkips)
  return result
}
