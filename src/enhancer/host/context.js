/**
 * Context assembly for prompt enhancement.
 *
 * One enhancement may read four inputs besides the draft itself: the text of
 * every `@`-referenced file, non-image files still in the composer, the recent
 * conversation, and the images attached to the composer. Everything is bounded,
 * and every piece that is skipped or cut short becomes a note instead of an
 * error: one unreadable file must never cost the user the whole rewrite.
 *
 * The pure planners in this module take plain data (session events, reference
 * metadata, byte budgets) so the budgeting rules are testable without a Host.
 */

import { documentCharLimit, normalizeRequestDocuments } from '../documents.js'

/** Bounds shared by the config defaults and this planner. */
export const CONTEXT_LIMITS = Object.freeze({
  maxMessages: 24,
  maxHistoryBytes: 48000,
  maxContextBytes: 786432,
  maxFileBytes: 262144,
  maxFileCount: 8,
  maxDirectoryEntries: 200,
  maxSessionRefMessages: 8,
  maxImages: 4,
  /** Share of the model window the assembled context may claim. */
  windowRatio: 0.25,
  /** Assumed window when neither the token meter nor the catalog answers. */
  fallbackWindow: 64000,
  /** Rough characters per token used to turn a token window into a byte budget. */
  bytesPerToken: 4,
})

const SESSION_URI = /\(dsh-session:([^)\s]+)\)/u

/** Bytes of one UTF-8 string, without depending on `Buffer` in planners. */
export function byteLengthUtf8(text) {
  if (typeof text !== 'string') return 0
  return new TextEncoder().encode(text).length
}

/** Cut text to at most `maxBytes` UTF-8 bytes without splitting a code point. */
export function truncateUtf8(text, maxBytes) {
  if (typeof text !== 'string' || maxBytes <= 0) return ''
  const encoded = new TextEncoder().encode(text)
  if (encoded.length <= maxBytes) return text
  let end = maxBytes
  // Walk back over continuation bytes (10xxxxxx) so the tail stays decodable.
  while (end > 0 && (encoded[end] & 0xc0) === 0x80) end -= 1
  return new TextDecoder().decode(encoded.subarray(0, end))
}

/** Read one live (volatile) config value; plain values pass through. */
function liveValue(value) {
  if (value !== null && typeof value === 'object' && typeof value.get === 'function') {
    try { return value.get() } catch { return undefined }
  }
  return value
}

/** Resolve the effective planner bounds from the merged plugin config. */
export function limitsFromConfig(config) {
  const positive = (key, fallback) => {
    const value = liveValue(config?.[key])
    return typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : fallback
  }
  return {
    maxMessages: positive('historyMaxMessages', CONTEXT_LIMITS.maxMessages),
    maxHistoryBytes: positive('historyMaxBytes', CONTEXT_LIMITS.maxHistoryBytes),
    maxContextBytes: positive('contextMaxBytes', CONTEXT_LIMITS.maxContextBytes),
    maxFileBytes: positive('fileMaxBytes', CONTEXT_LIMITS.maxFileBytes),
    maxFileCount: positive('fileMaxCount', CONTEXT_LIMITS.maxFileCount),
  }
}

/**
 * Independent material switches. Each new key is tri-state internally:
 * absent inherits the legacy `contextEnabled` value, whose own absence means
 * on. Thus an old `contextEnabled: false` installation stays fully off after
 * upgrading instead of being silently re-enabled by per-source defaults.
 */
export const CONTEXT_SWITCHES = Object.freeze({
  history: 'referenceContext',
  files: 'referenceFiles',
  images: 'referenceImages',
})

export function contextSwitchEnabled(config, source) {
  const key = CONTEXT_SWITCHES[source]
  if (key === undefined) return false
  const explicit = liveValue(config?.[key])
  if (explicit === false) return false
  if (explicit === true) return true
  return liveValue(config?.contextEnabled) !== false
}

/** Whether at least one context source may be read. */
export function contextEnabled(config) {
  return Object.keys(CONTEXT_SWITCHES).some(source => contextSwitchEnabled(config, source))
}

/**
 * Classify one reference occurrence from the enhancement request.
 *
 * A file and a folder reference carry their mention text (`@path`, `@"a b"`); a
 * session reference carries a Markdown mention whose target holds the session
 * uri. Anything else is not context.
 * @param reference - one entry of the request's `references`.
 * @returns the kind plus the path or session id when one can be read.
 */
export function parseReference(reference) {
  if (reference === null || typeof reference !== 'object') return null
  const text = typeof reference.clipboardText === 'string' ? reference.clipboardText.trim() : ''
  if (reference.appearance === 'session') {
    const match = SESSION_URI.exec(text)
    if (match === null) return { kind: 'session' }
    let sessionId = match[1]
    try { sessionId = decodeURIComponent(sessionId) } catch { /* keep the raw id */ }
    return { kind: 'session', sessionId }
  }
  // An unlabelled mention is still a file mention: older clients omit appearance.
  if (reference.appearance !== undefined && reference.appearance !== 'file' && reference.appearance !== 'folder') return null
  if (!text.startsWith('@')) return null
  let path = text.slice(1)
  if (path.length >= 2 && path.startsWith('"') && path.endsWith('"')) path = path.slice(1, -1)
  if (path === '' || path.includes('\n')) return null
  return { kind: reference.appearance === 'folder' ? 'folder' : 'file', path }
}

/** Text blocks of one message content array, joined readably. */
function messageText(content) {
  const blocks = Array.isArray(content) ? content : []
  const parts = []
  for (const block of blocks) {
    if (block === null || typeof block !== 'object') continue
    if (block.type !== 'text' || typeof block.text !== 'string') continue
    const text = block.text.trim()
    if (text !== '') parts.push(text)
  }
  return parts.join('\n')
}

/**
 * One conversation turn worth showing the rewriter, or null.
 *
 * Human prompts and assistant prose carry the intent; tool traffic, reasoning,
 * synthetic context injections, and compaction replacements are noise that
 * costs the same to send and says less.
 */
function historyEntry(event) {
  if (event === null || typeof event !== 'object') return null
  // A surface replacement is a compaction checkpoint over text already read;
  // counting both would send the same turns twice.
  if (event.surfaceOp !== undefined && event.surfaceOp !== 'append') return null
  if (event.type === 'user/message') {
    if (event.data?.source?.kind !== 'user') return null
    const text = messageText(event.data?.content)
    return text === '' ? null : { role: 'user', text }
  }
  if (event.type === 'assistant/message') {
    const text = messageText(event.data?.message?.content)
    return text === '' ? null : { role: 'assistant', text }
  }
  return null
}

/**
 * Pick the newest readable turns that fit one budget.
 * @param events - the session log, oldest first.
 * @param limits - `maxMessages` and `maxBytes`.
 * @returns the chosen turns in order plus how many readable turns were dropped.
 */
export function planHistory(events, limits = {}) {
  const maxMessages = Number.isInteger(limits.maxMessages) && limits.maxMessages > 0
    ? limits.maxMessages
    : CONTEXT_LIMITS.maxMessages
  const maxBytes = Number.isInteger(limits.maxBytes) && limits.maxBytes > 0
    ? limits.maxBytes
    : CONTEXT_LIMITS.maxHistoryBytes
  const list = Array.isArray(events) ? events : []
  const readable = []
  for (const event of list) {
    const entry = historyEntry(event)
    if (entry !== null) readable.push(entry)
  }
  const picked = []
  let bytes = 0
  for (let index = readable.length - 1; index >= 0; index -= 1) {
    const entry = readable[index]
    const size = byteLengthUtf8(entry.text) + 32
    if (picked.length >= maxMessages) break
    if (bytes + size > maxBytes) {
      // The newest turn alone can still be worth sending, cut to fit; everything
      // older than a turn that did not fit is older still.
      if (picked.length === 0 && maxBytes > 0) {
        const cut = truncateUtf8(entry.text, maxBytes)
        if (cut !== '') picked.unshift({ role: entry.role, text: cut, truncated: true })
      }
      break
    }
    picked.unshift(entry)
    bytes += size
  }
  return { messages: picked, omitted: readable.length - picked.length, bytes }
}

/** Compact one directory listing for the model. */
export function formatDirectoryListing(entries, maxEntries = CONTEXT_LIMITS.maxDirectoryEntries) {
  const list = Array.isArray(entries) ? entries : []
  const shown = list.slice(0, maxEntries)
  const lines = shown.map((entry) => {
    const suffix = entry?.type === 'directory' ? '/' : ''
    const size = typeof entry?.size === 'number' ? ` (${formatBytes(entry.size)})` : ''
    return `- ${String(entry?.name ?? '')}${suffix}${size}`
  })
  const head = `Directory listing: ${list.length} entr${list.length === 1 ? 'y' : 'ies'}${list.length > shown.length ? `, first ${shown.length} shown` : ''}`
  return { text: [head, ...lines].join('\n'), truncated: list.length > shown.length }
}

/** Human-readable byte size for a directory listing line. */
function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '?'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10240 ? 1 : 0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/**
 * The `context` member of the model payload, or undefined when nothing was read.
 * @param files - readable file material keyed by its reference marker.
 * @param conversation - planned turns, oldest first.
 * @param documents - text from non-image chips still in the composer.
 */
export function renderContextPayload({ files, conversation, documents }) {
  const fileList = Array.isArray(files) ? files.filter(file => typeof file?.text === 'string' && file.text !== '') : []
  const turnList = Array.isArray(conversation) ? conversation : []
  const documentList = Array.isArray(documents)
    ? documents.filter(document => typeof document?.text === 'string' && document.text !== '')
    : []
  if (fileList.length === 0 && turnList.length === 0 && documentList.length === 0) return undefined
  return {
    ...(fileList.length === 0 ? {} : {
      files: fileList.map(file => ({
        marker: file.marker,
        label: file.label,
        ...(file.path === undefined ? {} : { path: file.path }),
        ...(file.truncated === true ? { truncated: true } : {}),
        text: file.text,
      })),
    }),
    ...(documentList.length === 0 ? {} : {
      documents: documentList.map(document => ({
        name: document.name,
        ...(document.truncated === true ? { truncated: true } : {}),
        text: document.text,
      })),
    }),
    ...(turnList.length === 0 ? {} : {
      conversation: turnList.map(turn => ({
        role: turn.role,
        text: turn.text,
        ...(turn.truncated === true ? { truncated: true } : {}),
      })),
    }),
  }
}

/** A fresh report so callers never share mutable note arrays between runs. */
export function emptyContextNotes() {
  return {
    historyMessages: 0,
    files: [],
    documents: { read: 0, skipped: 0, truncated: [] },
    images: { read: 0, skipped: 0 },
  }
}

/** Whether an assembly read nothing worth reporting to the user. */
export function isEmptyNotes(notes) {
  if (notes === undefined || notes === null) return true
  if (notes.failed === true || notes.expanded === true) return false
  if (notes.historyMessages > 0) return false
  if (Array.isArray(notes.files) && notes.files.length > 0) return false
  if ((notes.documents?.read ?? 0) > 0 || (notes.documents?.skipped ?? 0) > 0) return false
  return (notes.images?.read ?? 0) === 0 && (notes.images?.skipped ?? 0) === 0
}

/** Host services are optional: an unmounted one degrades instead of throwing. */
function optionalService(ctx, name) {
  try {
    return typeof ctx?.get === 'function' ? ctx.get(name) ?? null : null
  } catch {
    return null
  }
}

/** Workspace directory this Session's relative mentions resolve against. */
function sessionCwd(ctx, sessionId) {
  try {
    const cwd = ctx?.sessions?.get?.(sessionId)?.header?.cwd
    return typeof cwd === 'string' && cwd !== '' ? cwd : undefined
  } catch {
    return undefined
  }
}

/**
 * Model capabilities the assembly depends on: how much room the window has and
 * whether the route can read images at all.
 * @param ctx - Host context.
 * @param route - the provider/model pair the enhancement will use.
 * @returns the context window in tokens and `images: false` only when the route
 *   positively declares it cannot take images.
 */
export async function readRouteCapabilities(ctx, route) {
  const fallback = { window: CONTEXT_LIMITS.fallbackWindow, images: undefined }
  if (typeof route?.provider !== 'string' || typeof route?.model !== 'string') return fallback
  const llm = optionalService(ctx, 'llm')
  if (llm === null || typeof llm.resolveModelInfo !== 'function') return fallback
  try {
    const info = await llm.resolveModelInfo(route.provider, route.model)
    const window = info?.context?.contextWindow
    const modalities = info?.inputModalities
    return {
      window: typeof window === 'number' && Number.isFinite(window) && window > 0 ? window : fallback.window,
      images: Array.isArray(modalities) ? modalities.includes('image') : undefined,
    }
  } catch {
    return fallback
  }
}

/** Context bytes one request may carry for the given window. */
export function contextByteBudget(window, limit = CONTEXT_LIMITS.maxContextBytes) {
  const sized = Number.isFinite(window) && window > 0 ? window : CONTEXT_LIMITS.fallbackWindow
  const fromWindow = Math.floor(sized * CONTEXT_LIMITS.bytesPerToken * CONTEXT_LIMITS.windowRatio)
  return Math.min(limit, Math.max(1024, fromWindow))
}

/** Map a filesystem failure onto the note vocabulary the client localizes. */
function fileFailureReason(error) {
  const code = typeof error?.code === 'string' ? error.code : ''
  if (code === 'FS_NOT_FOUND' || code === 'FS_NOT_DIRECTORY') return 'not-found'
  if (code === 'FS_NOT_TEXT' || code === 'FS_NOT_REGULAR_FILE') return 'binary'
  if (code === 'FS_TOO_LARGE') return 'too-large'
  if (code === 'FS_PERMISSION_DENIED' || code === 'FS_SANDBOX_DENIED') return 'unreadable'
  return 'unreadable'
}

/** Absolute path resolved by the filesystem provider, or a failure note. */
async function resolveTarget(fs, path, cwd, signal) {
  try {
    return { target: await fs.resolve(path, { ...(cwd === undefined ? {} : { cwd }), signal }) }
  } catch (error) {
    if (signal?.aborted) throw error
    return { reason: fileFailureReason(error) }
  }
}

/** Read one regular file, cutting it to the remaining budget when it does not fit. */
async function readFileMaterial(fs, target, info, budget, signal) {
  const size = typeof info.size === 'number' && info.size >= 0 ? info.size : 0
  if (size > budget) {
    const bytes = await fs.readByteRange(target, { offset: 0, length: budget }, signal)
    return { text: new TextDecoder().decode(bytes), truncated: true }
  }
  return { text: await fs.readText(target, signal), truncated: false }
}

/**
 * Assemble everything one enhancement may carry besides the draft.
 *
 * Order of claim on the budget is deliberate: files the user explicitly
 * referenced come first, the conversation gets what remains.
 *
 * @param ctx - Host context with optional `fs`, `sessionQuery`, `attachments`, `llm`.
 * @param options - `{ sessionId, references, images, config, route, signal }`.
 * @returns the payload `context`, the image content blocks, and the notes to report.
 */
export async function assembleContext(ctx, {
  sessionId, references, images, documents, documentSkipped, config, route, signal,
} = {}) {
  const limits = limitsFromConfig(config)
  const historyOn = contextSwitchEnabled(config, 'history')
  const filesOn = contextSwitchEnabled(config, 'files')
  const imagesOn = contextSwitchEnabled(config, 'images')
  const notes = emptyContextNotes()
  const list = Array.isArray(references) ? references : []
  const capabilities = imagesOn
    ? await readRouteCapabilities(ctx, route)
    : { window: CONTEXT_LIMITS.fallbackWindow, images: false }
  let remaining = Math.min(limits.maxContextBytes, contextByteBudget(capabilities.window))

  const documentResult = normalizeRequestDocuments(documents, {
    enabled: filesOn,
    reportedSkipped: documentSkipped,
    maxChars: documentCharLimit(config?.documentMaxChars),
  })
  const budgetedDocuments = []
  for (const document of documentResult.documents) {
    if (remaining <= 0) {
      documentResult.skipped += 1
      continue
    }
    // Keep whole Unicode code points and respect the same UTF-8 budget used
    // for @-referenced files. A document cut here is reported as truncated.
    const text = truncateUtf8(document.text, remaining)
    if (text === '') {
      documentResult.skipped += 1
      continue
    }
    remaining -= byteLengthUtf8(text)
    budgetedDocuments.push({
      ...document,
      text,
      ...(text !== document.text ? { truncated: true } : {}),
    })
  }
  documentResult.documents = budgetedDocuments
  notes.documents = {
    read: budgetedDocuments.length,
    skipped: documentResult.skipped,
    truncated: budgetedDocuments
      .filter(document => document.truncated === true)
      .map(document => ({ name: document.name, chars: [...document.text].length })),
  }

  const files = []
  const fileEntries = []
  if (filesOn) for (const reference of list) {
    const parsed = parseReference(reference)
    if (parsed === null) continue
    if (parsed.kind === 'file' || parsed.kind === 'folder') fileEntries.push({ reference, parsed })
  }
  const cwd = filesOn ? sessionCwd(ctx, sessionId) : undefined
  const fs = optionalService(ctx, 'fs')

  for (const [index, { reference, parsed }] of fileEntries.entries()) {
    const label = typeof reference.label === 'string' && reference.label !== ''
      ? reference.label
      : String(reference.clipboardText ?? '')
    const marker = typeof reference.marker === 'string' ? reference.marker : undefined
    if (index >= limits.maxFileCount) {
      notes.files.push({ label, chars: 0, truncated: false, reason: 'limit' })
      continue
    }
    if (remaining <= 0) {
      notes.files.push({ label, chars: 0, truncated: false, reason: 'budget' })
      continue
    }
    if (fs === null || typeof fs.resolve !== 'function') {
      // A composition without a filesystem provider cannot read any reference:
      // reporting one note per reference on every click is noise the user cannot
      // act on, so this degrades silently. A provider that exists but refuses a
      // specific path is reported below.
      continue
    }
    const resolved = await resolveTarget(fs, parsed.path, cwd, signal)
    if (resolved.target === undefined) {
      notes.files.push({ label, chars: 0, truncated: false, reason: resolved.reason ?? 'unreadable' })
      continue
    }
    let info
    try {
      info = await fs.stat(resolved.target, signal)
    } catch (error) {
      if (signal?.aborted) throw error
      notes.files.push({ label, chars: 0, truncated: false, reason: fileFailureReason(error) })
      continue
    }
    if (info === undefined) {
      notes.files.push({ label, chars: 0, truncated: false, reason: 'not-found' })
      continue
    }
    try {
      if (info.type === 'directory') {
        const listing = formatDirectoryListing(await fs.listDir(resolved.target, signal))
        const text = truncateUtf8(listing.text, remaining)
        const truncated = listing.truncated || text !== listing.text
        remaining -= byteLengthUtf8(text)
        files.push({ marker, label, path: parsed.path, text, truncated })
        notes.files.push({ label, chars: text.length, truncated })
        continue
      }
      if (info.type !== 'file') {
        notes.files.push({ label, chars: 0, truncated: false, reason: 'binary' })
        continue
      }
      const fileBudget = Math.min(limits.maxFileBytes, remaining)
      const material = await readFileMaterial(fs, resolved.target, info, fileBudget, signal)
      const text = truncateUtf8(material.text, fileBudget)
      const truncated = material.truncated === true || text !== material.text
      remaining -= byteLengthUtf8(text)
      files.push({ marker, label, path: parsed.path, text, truncated })
      notes.files.push({ label, chars: text.length, truncated })
    } catch (error) {
      if (signal?.aborted) throw error
      notes.files.push({ label, chars: 0, truncated: false, reason: fileFailureReason(error) })
    }
  }

  // A session reference names another conversation: read its readable turns
  // under the same budget as this one, once per referenced session.
  const sessionCache = new Map()
  if (filesOn) for (const reference of list) {
    const parsed = parseReference(reference)
    if (parsed === null || parsed.kind !== 'session' || parsed.sessionId === undefined) continue
    if (remaining <= 0) break
    const label = typeof reference.label === 'string' ? reference.label : parsed.sessionId
    if (!sessionCache.has(parsed.sessionId)) {
      sessionCache.set(parsed.sessionId, await readSessionTranscript(ctx, parsed.sessionId, Math.min(remaining, limits.maxHistoryBytes), limits, signal))
    }
    const transcript = sessionCache.get(parsed.sessionId)
    if (transcript.text === '') {
      notes.files.push({ label, chars: 0, truncated: false, reason: 'not-found' })
      continue
    }
    remaining -= byteLengthUtf8(transcript.text)
    files.push({
      marker: typeof reference.marker === 'string' ? reference.marker : undefined,
      label,
      path: parsed.sessionId,
      text: transcript.text,
      truncated: transcript.truncated,
    })
    notes.files.push({ label, chars: transcript.text.length, truncated: transcript.truncated })
  }

  const history = historyOn
    ? await readHistory(ctx, sessionId, Math.min(remaining, limits.maxHistoryBytes), limits, signal)
    : { messages: [] }
  notes.historyMessages = history.messages.length

  const context = renderContextPayload({
    files,
    conversation: history.messages,
    documents: documentResult.documents,
  })
  const imageResult = imagesOn
    ? await readImages(ctx, images, capabilities, signal)
    : { blocks: [], skipped: 0 }
  notes.images = { read: imageResult.blocks.length, skipped: imageResult.skipped }

  return { context, images: imageResult.blocks, notes }
}

/** Read this Session's own log and plan its readable turns. */
async function readHistory(ctx, sessionId, maxBytes, limits, signal) {
  if (typeof sessionId !== 'string' || sessionId === '' || maxBytes <= 0) return planHistory([], {})
  const events = await readSessionEvents(ctx, sessionId, signal)
  if (events === null) return planHistory([], {})
  return planHistory(events, { maxMessages: limits.maxMessages, maxBytes })
}

/** One referenced Session's turns, rendered as a fenced transcript. */
async function readSessionTranscript(ctx, targetSessionId, maxBytes, limits, signal) {
  const events = await readSessionEvents(ctx, targetSessionId, signal)
  if (events === null) return { text: '', truncated: false }
  const plan = planHistory(events, {
    maxMessages: Math.min(limits.maxMessages, CONTEXT_LIMITS.maxSessionRefMessages),
    maxBytes,
  })
  if (plan.messages.length === 0) return { text: '', truncated: false }
  const lines = plan.messages.map(turn => `${turn.role === 'user' ? 'User' : 'Assistant'}: ${turn.text}`)
  return {
    text: [`Referenced session ${targetSessionId}:`, ...lines].join('\n'),
    truncated: plan.omitted > 0 || plan.messages.some(turn => turn.truncated === true),
  }
}

/** Observe one Session log through the optional query service. */
async function readSessionEvents(ctx, sessionId, signal) {
  const query = optionalService(ctx, 'sessionQuery')
  if (query === null || typeof query.observeSession !== 'function') return null
  let observation
  try {
    observation = await query.observeSession(sessionId)
  } catch (error) {
    if (signal?.aborted) throw error
    return null
  }
  try {
    return Array.isArray(observation?.events) ? observation.events : null
  } finally {
    observation?.[Symbol.dispose]?.()
  }
}

/**
 * Persist the composer's images so they can ride the request as content blocks.
 *
 * Ids are content-addressed by the attachment service, so the same screenshot
 * is stored once no matter how many times it is sent. A refused image is
 * skipped and counted; a missing attachment service disables images entirely.
 */
async function readImages(ctx, images, capabilities, signal) {
  const list = Array.isArray(images) ? images : []
  const blocks = []
  let skipped = 0
  if (list.length === 0) return { blocks, skipped }
  if (capabilities.images === false) return { blocks, skipped: list.length }
  const store = optionalService(ctx, 'attachments')
  if (store === null || typeof store.saveImage !== 'function') return { blocks, skipped: list.length }
  const limits = store.imageLimits ?? {}
  const maxImages = Math.min(
    Number.isInteger(limits.maxImagesPerMessage) && limits.maxImagesPerMessage > 0 ? limits.maxImagesPerMessage : CONTEXT_LIMITS.maxImages,
    CONTEXT_LIMITS.maxImages,
  )
  let totalBytes = 0
  const maxTotal = Number.isFinite(limits.maxMessageImageBytes) ? limits.maxMessageImageBytes : undefined
  for (const image of list) {
    if (blocks.length >= maxImages) { skipped += 1; continue }
    if (image === null || typeof image !== 'object' || typeof image.data !== 'string') { skipped += 1; continue }
    if (typeof image.mediaType !== 'string' || (Array.isArray(limits.mediaTypes) && !limits.mediaTypes.includes(image.mediaType))) {
      skipped += 1
      continue
    }
    const bytes = Buffer.from(image.data, 'base64')
    if (Number.isFinite(limits.maxImageBytes) && bytes.length > limits.maxImageBytes) { skipped += 1; continue }
    if (maxTotal !== undefined && totalBytes + bytes.length > maxTotal) { skipped += 1; continue }
    try {
      const ref = await store.saveImage({
        data: new Uint8Array(bytes),
        mediaType: image.mediaType,
        ...(typeof image.name === 'string' && image.name !== '' ? { name: image.name } : {}),
      })
      totalBytes += bytes.length
      blocks.push({ type: 'image', attachment: ref })
    } catch (error) {
      if (signal?.aborted) throw error
      skipped += 1
    }
  }
  return { blocks, skipped }
}
