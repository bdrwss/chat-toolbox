/**
 * Composer images for one enhancement request.
 *
 * The composer owns the browser `File` objects behind its attachment chips; the
 * enhancement Host has no way to reach them. This module turns the images the
 * user already put in the draft into base64 payloads, and refuses everything the
 * Host would refuse anyway (too many, too large, not an accepted raster type)
 * rather than sending a request that can only fail.
 *
 * Nothing here reads history: images the user sent earlier never ride a rewrite.
 */

/** Raster types the attachment service accepts for a message. */
const ACCEPTED_MEDIA_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif'])

/** A request never carries more images than this, whatever the draft holds. */
export const MAX_DRAFT_IMAGES = 4

/** One image larger than this is refused before it is encoded. */
export const MAX_DRAFT_IMAGE_BYTES = 5 * 1024 * 1024

const BASE64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

/**
 * Base64-encode bytes without a browser-only helper, so the same code runs in
 * the client bundle and in the test runner.
 * @param bytes - raw bytes.
 * @returns the canonical base64 string.
 */
export function bytesToBase64(bytes) {
  let out = ''
  for (let index = 0; index < bytes.length; index += 3) {
    const first = bytes[index]
    const second = index + 1 < bytes.length ? bytes[index + 1] : undefined
    const third = index + 2 < bytes.length ? bytes[index + 2] : undefined
    out += BASE64_ALPHABET[first >> 2]
    out += BASE64_ALPHABET[((first & 0x03) << 4) | ((second ?? 0) >> 4)]
    out += second === undefined ? '=' : BASE64_ALPHABET[((second & 0x0f) << 2) | ((third ?? 0) >> 6)]
    out += third === undefined ? '=' : BASE64_ALPHABET[third & 0x3f]
  }
  return out
}

/** Whether one attachment is an image this request can carry. */
export function isSendableImage(attachment) {
  if (attachment === null || typeof attachment !== 'object') return false
  if (attachment.kind !== 'image') return false
  const file = attachment.file
  if (file === null || typeof file !== 'object') return false
  if (!ACCEPTED_MEDIA_TYPES.has(file.type)) return false
  return !(typeof file.size === 'number' && file.size > MAX_DRAFT_IMAGE_BYTES)
}

/**
 * Read the draft's images as request attachments.
 *
 * @param conversation - the conversation service, when the build exposes it.
 * @param attachmentIds - the composer's ordered attachment ids.
 * @param signal - cancels the read when the draft changes.
 * @returns ordered `{ type, mediaType, data, name? }` payloads; never throws.
 */
export async function collectDraftImages(conversation, attachmentIds, signal) {
  if (!Array.isArray(attachmentIds) || attachmentIds.length === 0) return []
  const resolve = conversation?.resolveDraftAttachments
  if (typeof resolve !== 'function') return []
  let attachments
  try {
    attachments = resolve.call(conversation, attachmentIds)
  } catch {
    return []
  }
  const images = []
  for (const attachment of Array.isArray(attachments) ? attachments : []) {
    if (signal?.aborted === true) return []
    if (images.length >= MAX_DRAFT_IMAGES) break
    if (!isSendableImage(attachment)) continue
    const file = attachment.file
    try {
      if (typeof file.arrayBuffer !== 'function') continue
      const buffer = await file.arrayBuffer()
      if (signal?.aborted === true) return []
      images.push({
        type: 'image',
        mediaType: file.type,
        data: bytesToBase64(new Uint8Array(buffer)),
        ...(typeof file.name === 'string' && file.name !== '' ? { name: file.name } : {}),
      })
    } catch {
      // An unreadable browser file is skipped; the rest of the request stands.
    }
  }
  return images
}
