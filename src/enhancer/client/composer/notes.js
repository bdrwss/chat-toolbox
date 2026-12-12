/**
 * Turn a Host context report into one readable toast line.
 *
 * The Host already makes the per-item decisions (what was read, what was cut
 * short, what was skipped). This module only picks what a user can act on and
 * keeps the line short: read counts lead, problems follow, and anything worse
 * than two problems collapses into a count.
 */

const MAX_LISTED_PROBLEMS = 2

/** Keys the Host may report for a reference that could not be read. */
const REASON_KEYS = ['not-found', 'binary', 'too-large', 'unreadable', 'outside-workspace', 'limit', 'budget']

/** Human label for one reported reason. */
export function reasonLabel(t, reason) {
  if (typeof reason !== 'string' || reason === '') return t('contextReasonUnknown')
  if (REASON_KEYS.includes(reason)) return t(`contextReason.${reason}`)
  return t('contextReasonUnknown')
}

/**
 * One summary line for the notes a successful enhancement returned.
 * @param t - the plugin's localized translator.
 * @param notes - the optional `notes` member of an enhancement result.
 * @returns the summary, or an empty string when there is nothing to say.
 */
export function describeContextNotes(t, notes) {
  if (notes === undefined || notes === null || typeof notes !== 'object') return ''
  if (notes.failed === true) return t('contextFailed')
  const parts = []
  const files = Array.isArray(notes.files) ? notes.files : []

  const read = files.filter(file => file.reason === undefined && file.chars > 0)
  if (read.length > 0) parts.push(t('contextFiles', { n: read.length }))

  const documentRead = notes.documents?.read ?? 0
  if (documentRead > 0) parts.push(t('contextDocuments', { n: documentRead }))
  const documentSkipped = notes.documents?.skipped ?? 0
  if (documentSkipped > 0) parts.push(t('contextDocumentsSkipped', { n: documentSkipped }))

  if (notes.historyMessages > 0) parts.push(t('contextHistory', { n: notes.historyMessages }))

  const imageRead = notes.images?.read ?? 0
  if (imageRead > 0) parts.push(t('contextImages', { n: imageRead }))
  const imageSkipped = notes.images?.skipped ?? 0
  if (imageSkipped > 0) parts.push(t('contextImagesSkipped', { n: imageSkipped }))

  const problems = []
  for (const file of files) {
    if (file.reason !== undefined) {
      problems.push(t('contextMissing', { label: file.label, reason: reasonLabel(t, file.reason) }))
    } else if (file.truncated === true) {
      problems.push(t('contextTruncated', { label: file.label, n: file.chars }))
    }
  }
  for (const document of Array.isArray(notes.documents?.truncated) ? notes.documents.truncated : []) {
    if (typeof document?.name !== 'string') continue
    problems.push(t('contextDocumentTruncated', { label: document.name, n: document.chars }))
  }
  if (notes.expanded !== undefined && notes.expanded !== null) {
    parts.push(t('outputExpanded', { n: notes.expanded.retries, tokens: notes.expanded.maxTokens }))
  }
  const shown = problems.slice(0, MAX_LISTED_PROBLEMS)
  const rest = problems.length - shown.length
  parts.push(...shown)
  if (rest > 0) parts.push(t('contextMore', { n: rest }))

  return parts.join(t('contextSeparator'))
}
