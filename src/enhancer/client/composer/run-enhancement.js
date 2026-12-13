import {
  createEnhancementRun, enhancementBlockReason,
} from '../../workflow.js'
import { preferenceEnabled } from '../settings/preferences.js'
import { DOCUMENT_LIMITS } from '../../documents.js'

/** Read the current semantic input from a SessionInput facade. */
export function readFacadeInput(input) {
  const state = input?.state?.getSnapshot?.()
  if (state === undefined || state === null || typeof state !== 'object') return null
  return {
    ...state,
    removed: state.removed === true,
    // Facades expose queue state separately in some DSH builds; enhancement
    // only needs the submit plane and semantic occurrences.
    phase: state.phase ?? 'plain',
  }
}

/**
 * The composer's images for one enhancement run, in draft order.
 * The switch is Host-owned and read from the profile snapshot; an absent value
 * still sends the attachments, because "not loaded yet" is not "off".
 */
export function collectRequestAttachments(input, profileSnapshot, collectImages, signal) {
  const ids = input.attachmentIds
  if (!Array.isArray(ids) || ids.length === 0) return []
  if (!preferenceEnabled(profileSnapshot.value, 'images')) return []
  if (typeof collectImages !== 'function') return []
  return collectImages(ids, signal)
}

/**
 * Non-image chips in the same draft. The @-reference switch also owns these:
 * both are file material, and one toggle must be enough to keep them out.
 */
export async function collectRequestDocuments(input, profileSnapshot, collectDocuments, signal) {
  const ids = input.attachmentIds
  const empty = { documents: [], skipped: 0 }
  if (!Array.isArray(ids) || ids.length === 0) return empty
  if (!preferenceEnabled(profileSnapshot.value, 'files')) return empty
  if (typeof collectDocuments !== 'function') return empty
  const result = await collectDocuments(ids, signal, profileSnapshot.value?.documentMaxChars)
  return result && Array.isArray(result.documents)
    ? result
    : empty
}

/**
 * Prepare one request from the current input. Returns `{ reason }` when the
 * draft cannot be enhanced, or `{ prepared, attachments, draftDocuments, request }`.
 */
export async function prepareEnhancement({
  input, profileSnapshot, collectImages, collectDocuments, signal,
}) {
  const reason = enhancementBlockReason(input, input.removed === true)
  if (reason !== null) return { reason }
  const prepared = createEnhancementRun(input)
  if (prepared === null) return { reason: 'unsupported' }
  signal?.throwIfAborted()
  const attachments = await collectRequestAttachments(input, profileSnapshot, collectImages, signal)
  signal?.throwIfAborted()
  const draftDocuments = await collectRequestDocuments(input, profileSnapshot, collectDocuments, signal)
  signal?.throwIfAborted()
  return {
    prepared,
    attachments,
    draftDocuments,
    request: {
      prompt: prepared.prompt,
      ...(prepared.command === undefined ? {} : { command: { name: prepared.command.name } }),
      ...(prepared.requestReferences.length === 0 ? {} : { references: prepared.requestReferences }),
      ...(attachments.length === 0 ? {} : { attachments }),
      ...(draftDocuments.documents.length === 0 ? {} : { documents: draftDocuments.documents }),
      ...(draftDocuments.skipped > 0 ? {
        documentSkipped: Math.min(draftDocuments.skipped, DOCUMENT_LIMITS.maxReportedSkips),
      } : {}),
    },
  }
}
