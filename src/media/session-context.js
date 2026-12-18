import { basename } from 'node:path'

/** Return only real human messages, never skill/job/advisor injected context. */
export function humanMessages(session) {
  if (!session || typeof session.deriveMessages !== 'function') return []
  return session.deriveMessages().filter(message => message?.role === 'user' && message.source?.kind === 'user')
}

export function latestHumanMessage(session) {
  return humanMessages(session).at(-1)
}

export function messageText(message) {
  return (message?.content ?? [])
    .filter(block => block?.type === 'text' && typeof block.text === 'string')
    .map(block => block.text)
    .join('\n')
}

export function messageImages(message) {
  return (message?.content ?? [])
    .filter(block => block?.type === 'image' && block.attachment)
    .map(block => block.attachment)
}

/**
 * Explicit attachments win over the previous generated artifact. Historical
 * generated images are resolved by the tool through its own task ledger, not
 * by trusting arbitrary paths embedded in model arguments.
 */
export function resolveReferenceSelection({ message, requestedReferences = [], latestTask, usePrevious = false }) {
  const attachments = messageImages(message)
  if (requestedReferences.length > 0) {
    return { attachmentRefs: [], requestedReferences: requestedReferences.map(String), source: 'arguments' }
  }
  if (attachments.length > 0) return { attachmentRefs: attachments, requestedReferences: [], source: 'upload' }
  if (usePrevious && latestTask?.artifacts?.length) {
    return {
      attachmentRefs: [],
      generatedTaskId: latestTask.id,
      artifactIndexes: latestTask.kind === 'image' ? latestTask.artifacts.map((_, i) => i) : [0],
      source: 'previous-generation',
    }
  }
  return { attachmentRefs: [], requestedReferences: [], source: 'none' }
}

export function safeFileName(name, fallback = 'media') {
  // Strip C0 controls by code point without embedding a control-range regex.
  const base = Array.from(basename(String(name ?? ''))).map(char => {
    const code = char.codePointAt(0)
    return code <= 0x1f || '<>:"/\\|?*'.includes(char) ? '-' : char
  }).join('').slice(0, 120)
  return base || fallback
}

export function extensionForMime(mime) {
  if (mime === 'image/jpeg') return '.jpg'
  if (mime === 'image/webp') return '.webp'
  if (mime === 'image/gif') return '.gif'
  if (mime === 'video/webm') return '.webm'
  if (mime === 'video/quicktime') return '.mov'
  if (mime === 'video/mp4') return '.mp4'
  return '.png'
}
