/**
 * Pure helpers for the media tool views. No React and no DOM-dependent side
 * effects at import time, so these can be exercised directly with node:test.
 *
 * The host persists a bounded public task projection in `block.meta.mediaTask`.
 * Everything here reads that projection defensively: a malformed or historical
 * block must still produce a usable card instead of throwing.
 */
import {
  isTerminalMediaStatus,
  MEDIA_TOOL_IMAGE,
  MEDIA_TOOL_VIDEO,
} from '../contracts.js'

export const MEDIA_TOOL_SLOT = 'tool.call.toolview'
export const POLL_INTERVAL_MS = 3000
export const MAX_PROMPT_CHARS = 600
export const DEFAULT_MEDIA_ENDPOINT = 'api/chat-toolbox/media'
export const DEFAULT_TASK_ENDPOINT = 'api/chat-toolbox/tasks'

/** Non-sensitive fields persisted by the host. Never add an API key here. */
export const MEDIA_SETTINGS_FIELDS = Object.freeze([
  'imageEnabled', 'videoEnabled',
  'imageProvider', 'imageModel', 'imageBaseUrl', 'imageSize', 'imageCount',
  'videoProvider', 'videoModel', 'videoBaseUrl', 'videoResolution', 'videoRatio', 'videoDuration',
  'mediaOutputDir',
])

const ACTIVE_STATUSES = new Set(['submitting', 'running', 'preparing', 'pending', 'queued', 'processing'])

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/** First value that is actually present (empty strings count as absent). */
export function firstDefined(...values) {
  for (const value of values) {
    if (value !== undefined && value !== null && value !== '') return value
  }
  return undefined
}

/** Bound user-provided prose before it reaches the card. Always rendered as text. */
export function boundText(value, max = MAX_PROMPT_CHARS) {
  if (typeof value !== 'string') return ''
  const text = value.replace(/[\r\n]+/g, ' ')
  return text.length > max ? `${text.slice(0, max)}\u2026` : text
}

function documentBase() {
  try {
    if (typeof document !== 'undefined' && document.baseURI) return document.baseURI
    if (typeof location !== 'undefined' && location.href) return location.href
  } catch { /* non-browser host */ }
  return 'http://localhost/'
}

/**
 * Only http(s), blob, and data:image URLs may become a media src. Absolute local
 * paths (C:\..., \\server\...) and protocol-relative URLs are rejected so a
 * filesystem path can never be mistaken for a remote resource.
 */
export function isSafeMediaUrl(value, kind = 'any') {
  if (typeof value !== 'string' || value === '') return false
  const raw = value.trim()
  // UNC paths begin with two backslashes; reject before URL parsing.
  if (raw.charCodeAt(0) === 92 && raw.charCodeAt(1) === 92) return false
  if (/^(?:[a-zA-Z]:[\\/]|\\\\[\\/])/i.test(raw)) return false
  if (raw.startsWith('//')) return false
  let parsed
  try { parsed = new URL(raw, documentBase()) } catch { return false }
  const protocol = parsed.protocol.toLowerCase()
  if (protocol === 'http:' || protocol === 'https:' || protocol === 'blob:') return true
  if (protocol === 'data:') return kind !== 'video' && /^data:image\//i.test(raw)
  return false
}

/** Resolve a relative endpoint against document.baseURI (never a leading slash). */
function endpointUrl(endpoint, params) {
  let url
  try { url = new URL(endpoint, documentBase()) } catch { return '' }
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, String(value))
  return url.toString()
}

/** Default media src: `api/chat-toolbox/media?task=<id>&index=<n>`. */
export function defaultMediaUrl(taskId, index = 0, options = {}) {
  const safeIndex = Number.isSafeInteger(index) && index >= 0 ? index : 0
  return endpointUrl(DEFAULT_MEDIA_ENDPOINT, {
    task: taskId ?? '', index: safeIndex, ...(options.sessionId ? { session: options.sessionId } : {}),
  })
}

/**
 * Build a media URL, preferring a host-supplied resolver. The result is always
 * scheme-checked before it reaches an <img>/<video> element.
 */
export function mediaUrl(taskId, index = 0, options = {}) {
  const resolver = typeof options?.mediaUrl === 'function' ? options.mediaUrl : defaultMediaUrl
  let value
  try { value = resolver(taskId, index) } catch { return '' }
  return isSafeMediaUrl(value) ? value : ''
}

export function defaultFetchTaskUrl(taskId, options = {}) {
  const query = taskId && typeof taskId === 'object' && taskId.callId
    ? { callId: taskId.callId }
    : { id: taskId ?? '' }
  return endpointUrl(DEFAULT_TASK_ENDPOINT, {
    ...query, ...(options.sessionId ? { session: options.sessionId } : {}),
  })
}

/** Accept a raw task, {task}, {value} or {ok:true,value} from any host bridge. */
export function normalizeFetchedTask(payload) {
  if (!isObject(payload)) return null
  if (payload.ok === false) return null
  const candidate = firstDefined(payload.value, payload.task, payload.result, payload)
  return mediaTaskOf(candidate)
}

/** Same-origin task query. Callers may replace this through `options.fetchTask`. */
export async function defaultFetchTask(taskId, options = {}) {
  const url = defaultFetchTaskUrl(taskId, options)
  if (!url) throw new Error('Invalid task endpoint')
  const response = await fetch(url, { headers: { Accept: 'application/json' } })
  if (!response.ok) throw new Error(`Task query failed (${response.status})`)
  return normalizeFetchedTask(await response.json())
}

/** Normalize any host object that carries a task id into a card-friendly task. */
export function mediaTaskOf(value) {
  if (!isObject(value)) return null
  const id = firstDefined(value.taskId, value.id)
  if (id === undefined) return null
  const task = { ...value, taskId: String(id) }
  if (typeof task.status !== 'string' || !task.status) task.status = 'submitting'
  task.artifacts = Array.isArray(task.artifacts)
    ? task.artifacts.filter(item => isObject(item))
    : []
  return task
}

/** Unknown statuses are not terminal, but only the known active ones poll. */
export function isActiveStatus(status) {
  if (status === undefined || status === null || status === '') return true
  const key = String(status).toLowerCase()
  if (isTerminalMediaStatus(key)) return false
  return ACTIVE_STATUSES.has(key)
}

function textFromContent(content) {
  if (!Array.isArray(content)) return ''
  const parts = []
  for (const item of content) {
    if (!isObject(item)) continue
    if (typeof item.text === 'string' && /^(?:text|input_text)$/i.test(String(item.type ?? 'text'))) parts.push(item.text)
  }
  return parts.join(' ')
}

/** Compatibility with hosts that put image blocks directly in `block.content`. */
function contentImages(content) {
  if (!Array.isArray(content)) return []
  const images = []
  for (const item of content) {
    if (!isObject(item)) continue
    const type = String(item.type ?? '').toLowerCase()
    const mime = String(item.mime ?? item.mediaType ?? '').toLowerCase()
    const attachment = isObject(item.attachment) ? item.attachment
      : isObject(item.image) ? item.image
        : undefined
    const imageUrl = isObject(item.image_url) ? item.image_url.url : undefined
    if (!type.includes('image') && !mime.startsWith('image/') && !attachment && !imageUrl) continue
    images.push({
      path: firstDefined(item.path, item.filePath, attachment?.path),
      name: firstDefined(item.name, attachment?.name),
      mime: mime || 'image/png',
      playUrl: firstDefined(item.playUrl, item.url, imageUrl, attachment?.playUrl, attachment?.url),
      attachment,
    })
  }
  return images
}

/**
 * Read preparing / start / result / replay blocks into one stable fact object.
 * Pure: no timers, no network, no React.
 */
export function mediaCardModel(block) {
  const callId = block && typeof block === 'object' && typeof block.callId === 'string' ? block.callId : ''
  const source = isObject(block) ? block : {}
  const meta = isObject(source.meta) ? source.meta : {}
  const data = isObject(source.data) ? source.data : {}
  const args = isObject(source.args) ? source.args
    : isObject(source.input) ? source.input : {}
  const callState = firstDefined(source.status, source.state, meta.status, data.status)

  const taskCandidate = firstDefined(
    meta.mediaTask, meta.task, data.mediaTask, data.task, source.task, source.mediaTask,
  )
  const task = mediaTaskOf(taskCandidate)
  const taskId = firstDefined(task?.taskId, meta.taskId, meta.id, data.taskId, args.taskId, source.taskId)

  const phase = source.kind === 'tool-result' || source.kind === 'tool_result' ? 'result'
    : callState === 'preparing' || source.phase === 'preparing' ? 'preparing'
      : source.kind === 'tool-call' || source.kind === 'tool_call' ? 'start'
        : 'unknown'
  const status = (typeof task?.status === 'string' && task.status)
    || (typeof callState === 'string' && callState)
    || (phase === 'preparing' ? 'submitting' : 'running')

  const toolName = firstDefined(source.name, source.tool, meta.tool, args.tool)
  const artifactList = [...(task?.artifacts ?? []), ...contentImages(source.content)]
  const artifactKind = artifactList.some(item => String(item.mime ?? '').startsWith('video/')) ? 'video'
    : artifactList.some(item => String(item.mime ?? '').startsWith('image/')) ? 'image'
      : undefined
  const kind = firstDefined(task?.kind, meta.kind, data.kind, args.kind,
    toolName === MEDIA_TOOL_VIDEO ? 'video' : undefined,
    toolName === MEDIA_TOOL_IMAGE ? 'image' : undefined,
    artifactKind, 'image')

  return {
    phase,
    callId,
    kind: String(kind),
    taskId: taskId === undefined ? undefined : String(taskId),
    status: String(status),
    active: isActiveStatus(status),
    prompt: boundText(firstDefined(task?.prompt, args.prompt, args.text, source.prompt, textFromContent(source.content))),
    provider: firstDefined(task?.provider, args.provider, meta.provider, data.provider),
    model: firstDefined(task?.model, args.model, meta.model, data.model),
    error: firstDefined(task?.error, source.error, meta.error, data.error),
    artifacts: artifactList,
    task,
    replay: Boolean(taskCandidate === undefined && taskId !== undefined && phase === 'result'),
  }
}

/** State for the visibility-gated, backoff-aware task poller. */
export function initialPollState(taskId, revision = 0) {
  return {
    taskId: taskId ?? null,
    active: Boolean(taskId),
    terminal: false,
    attempts: 0,
    delayMs: POLL_INTERVAL_MS,
    revision,
    error: null,
    task: null,
  }
}

/**
 * Reducer kept separate from the component so the "never poll in a terminal
 * state" rule is directly unit-testable.
 */
export function pollReducer(state, action) {
  const current = state ?? initialPollState(null)
  switch (action?.type) {
    case 'start':
      return initialPollState(action.taskId, (current.revision ?? 0) + 1)
    case 'stop':
      return { ...current, active: false, delayMs: 0, revision: (current.revision ?? 0) + 1 }
    case 'manual':
      return { ...current, attempts: 0, delayMs: POLL_INTERVAL_MS, error: null, revision: (current.revision ?? 0) + 1 }
    case 'success': {
      const task = mediaTaskOf(action.task)
      const terminal = task ? !isActiveStatus(task.status) : false
      return {
        ...current,
        task,
        error: null,
        attempts: 0,
        delayMs: POLL_INTERVAL_MS,
        terminal,
        active: current.active && !terminal,
        revision: (current.revision ?? 0) + 1,
      }
    }
    case 'failure': {
      const attempts = (current.attempts ?? 0) + 1
      const factor = 2 ** Math.min(attempts, 5)
      return {
        ...current,
        error: action.error,
        attempts,
        delayMs: Math.min(POLL_INTERVAL_MS * factor, POLL_INTERVAL_MS * 32),
        revision: (current.revision ?? 0) + 1,
      }
    }
    default:
      return current
  }
}

/** One predicate for "may schedule another query": terminal cards never poll. */
export function shouldPoll(state, visible) {
  return Boolean(state && state.active && !state.terminal && visible && state.taskId)
}

/** First usable src among artifact URLs, before falling back to mediaUrl(). */
export function firstSafeUrl(...candidates) {
  for (const candidate of candidates) {
    if (isSafeMediaUrl(candidate)) return candidate
  }
  return ''
}

/** Non-sensitive draft sent to the host's onSave; secrets stay separate keys. */
export function settingsDraft(value) {
  const source = isObject(value) ? value : {}
  const draft = {}
  for (const key of MEDIA_SETTINGS_FIELDS) {
    if (source[key] !== undefined) draft[key] = source[key]
  }
  for (const key of ['imageApiKey', 'videoApiKey']) {
    if (typeof source[key] === 'string') draft[key] = source[key]
  }
  return draft
}
