// Private helpers shared by media providers. No config/credential files are read here.

import { mkdir, stat, writeFile } from 'node:fs/promises'
import { basename, dirname, extname, resolve } from 'node:path'

export const MAX_ARTIFACT_BYTES = 256 * 1024 * 1024

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

export function truncate(value, max = 300) {
  const text = String(value ?? '')
  return text.length <= max ? text : `${text.slice(0, max)}…(truncated)`
}

export function boundedError(message, code = 'MEDIA_PROVIDER_ERROR', hint) {
  const error = new Error(truncate(message, 400))
  error.code = code
  if (hint) error.hint = truncate(hint, 240)
  return error
}

export function isRecord(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

export function sleep(ms, signal) {
  return new Promise((resolveSleep, reject) => {
    if (signal?.aborted) {
      reject(signal.reason ?? new Error('aborted'))
      return
    }
    let timer
    const onAbort = () => {
      clearTimeout(timer)
      reject(signal.reason ?? new Error('aborted'))
    }
    timer = setTimeout(() => {
      signal?.removeEventListener?.('abort', onAbort)
      resolveSleep()
    }, Math.max(0, Number(ms) || 0))
    signal?.addEventListener?.('abort', onAbort, { once: true })
  })
}

/** AbortSignal that merges a caller signal with a deadline. */
export function deadlineSignal(signal, timeoutMs) {
  const controller = new AbortController()
  let timedOut = false
  const onAbort = () => controller.abort(signal.reason)
  if (signal) {
    if (signal.aborted) controller.abort(signal.reason)
    else signal.addEventListener('abort', onAbort, { once: true })
  }
  const timer = Number.isFinite(timeoutMs) && timeoutMs > 0
    ? setTimeout(() => {
      timedOut = true
      controller.abort(new Error('timeout'))
    }, timeoutMs)
    : null
  return {
    signal: controller.signal,
    didTimeout: () => timedOut,
    cleanup() {
      if (timer) clearTimeout(timer)
      if (signal) signal.removeEventListener('abort', onAbort)
    },
  }
}

export function normalizeCount(value) {
  const count = Number(value)
  return Number.isInteger(count) && count >= 1 && count <= 6 ? count : null
}

export function normalizeSize(value) {
  const size = String(value ?? '').trim()
  return size && size.toLowerCase() !== 'auto' ? size : ''
}

export function normalizeReferences(value) {
  if (!Array.isArray(value)) return []
  return value
    .map(item => (typeof item === 'string' ? item : item?.path))
    .filter(item => typeof item === 'string' && item.trim())
    .map(item => resolve(item.trim()))
}

export function sanitizePrefix(value, fallback = 'media') {
  const prefix = String(value ?? '').replace(/[^a-zA-Z0-9_-]/g, '_')
  return prefix || fallback
}

export function detectImageMime(input) {
  const buffer = Buffer.isBuffer(input) ? input : Buffer.from(input ?? [])
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(PNG_MAGIC)) return 'image/png'
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg'
  if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF'
      && buffer.toString('ascii', 8, 12) === 'WEBP') return 'image/webp'
  return ''
}

export function guessMime(pathOrUrl, fallback = 'application/octet-stream') {
  const clean = String(pathOrUrl ?? '').split(/[?#]/)[0].toLowerCase()
  if (clean.endsWith('.png')) return 'image/png'
  if (clean.endsWith('.jpg') || clean.endsWith('.jpeg')) return 'image/jpeg'
  if (clean.endsWith('.webp')) return 'image/webp'
  if (clean.endsWith('.mp4')) return 'video/mp4'
  if (clean.endsWith('.mov')) return 'video/quicktime'
  if (clean.endsWith('.webm')) return 'video/webm'
  return fallback
}

export function extForMime(mime) {
  if (mime === 'image/jpeg') return '.jpg'
  if (mime === 'image/webp') return '.webp'
  if (mime === 'video/mp4') return '.mp4'
  if (mime === 'video/webm') return '.webm'
  return '.png'
}

export function extForUrl(url, fallback = '.png') {
  try {
    const ext = extname(new URL(String(url)).pathname).toLowerCase()
    return ['.png', '.jpg', '.jpeg', '.webp', '.mp4'].includes(ext) ? ext : fallback
  } catch {
    return fallback
  }
}

export function assertImageBuffer(buffer, label = 'image') {
  const mime = detectImageMime(buffer)
  if (!mime) throw boundedError(`${label} is not a supported PNG/JPEG/WebP image`, 'MEDIA_BAD_IMAGE')
  if (buffer.length > MAX_ARTIFACT_BYTES) throw boundedError(`${label} exceeds 256MiB`, 'MEDIA_TOO_LARGE')
  return mime
}

/** Always stats the file so callers never report a phantom artifact. */
export async function artifactFromPath(filePath, extra = {}) {
  const target = resolve(filePath)
  const info = await stat(target).catch(() => null)
  if (!info?.isFile()) throw boundedError(`Artifact is not a file: ${basename(target)}`, 'MEDIA_NOT_FILE')
  if (info.size > MAX_ARTIFACT_BYTES) throw boundedError(`Artifact exceeds 256MiB: ${basename(target)}`, 'MEDIA_TOO_LARGE')
  return {
    path: target,
    name: basename(target),
    mime: extra.mime || guessMime(target),
    bytes: info.size,
    ...(Number.isSafeInteger(extra.width) ? { width: extra.width } : {}),
    ...(Number.isSafeInteger(extra.height) ? { height: extra.height } : {}),
  }
}

export async function writeBufferToFile(buffer, filePath, mime) {
  const target = resolve(filePath)
  await mkdir(dirname(target), { recursive: true })
  await writeFile(target, buffer)
  return artifactFromPath(target, { mime })
}

/** http(s) only, bounded size, caller signal + deadline. */
export async function downloadToFile(url, filePath, options = {}) {
  const {
    signal, timeout = 120000, headers = {}, fetchImpl = globalThis.fetch,
    expectMime, maxBytes = MAX_ARTIFACT_BYTES,
  } = options
  if (typeof fetchImpl !== 'function') throw boundedError('fetch is not available', 'MEDIA_NO_FETCH')
  let parsed
  try {
    parsed = new URL(String(url))
  } catch {
    throw boundedError('Invalid download URL', 'MEDIA_BAD_URL')
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw boundedError('Download URL must use http(s)', 'MEDIA_BAD_URL')
  }

  const timing = deadlineSignal(signal, timeout)
  try {
    const response = await fetchImpl(parsed.href, {
      method: 'GET', headers, signal: timing.signal,
    })
    if (!response?.ok) {
      throw boundedError(`Download failed with HTTP ${response?.status ?? 'unknown'}`, 'MEDIA_DOWNLOAD_HTTP')
    }
    const declared = Number(response.headers?.get?.('content-length'))
    if (Number.isFinite(declared) && declared > maxBytes) {
      throw boundedError('Download exceeds 256MiB', 'MEDIA_TOO_LARGE')
    }
    const chunks = []
    let total = 0
    if (response.body && typeof response.body.getReader === 'function') {
      const reader = response.body.getReader()
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = Buffer.from(value)
        total += chunk.length
        if (total > maxBytes) {
          await reader.cancel().catch(() => {})
          throw boundedError('Download exceeds 256MiB', 'MEDIA_TOO_LARGE')
        }
        chunks.push(chunk)
      }
    } else {
      const buffer = Buffer.from(await response.arrayBuffer())
      total = buffer.length
      if (total > maxBytes) throw boundedError('Download exceeds 256MiB', 'MEDIA_TOO_LARGE')
      chunks.push(buffer)
    }
    if (timing.didTimeout()) throw boundedError('Download timed out', 'MEDIA_TIMEOUT')
    const buffer = Buffer.concat(chunks, total)
    let mime = response.headers?.get?.('content-type')?.split(';')[0]?.trim() || guessMime(parsed.href)
    if (expectMime === 'image') {
      mime = assertImageBuffer(buffer, 'downloaded image')
    } else if (expectMime === 'video' && !/^video\//i.test(mime) && mime !== 'application/mp4') {
      mime = guessMime(filePath, 'video/mp4')
    }
    return await writeBufferToFile(buffer, filePath, mime)
  } catch (error) {
    if (error?.code?.startsWith?.('MEDIA_')) throw error
    if (timing.didTimeout() || error?.name === 'AbortError') {
      throw boundedError('Download timed out', 'MEDIA_TIMEOUT')
    }
    throw boundedError(`Download failed: ${truncate(error?.message || 'unknown', 200)}`, 'MEDIA_DOWNLOAD_FAILED')
  } finally {
    timing.cleanup()
  }
}

/** JSON request helper; never echoes request headers (which carry auth). */
export async function requestJson(url, options = {}) {
  const {
    method = 'GET', headers = {}, body, signal, timeout = 120000,
    fetchImpl = globalThis.fetch, provider = 'provider',
  } = options
  const timing = deadlineSignal(signal, timeout)
  try {
    const response = await fetchImpl(url, { method, headers, body, signal: timing.signal })
    const text = await response.text()
    let json = {}
    try {
      json = text ? JSON.parse(text) : {}
    } catch {
      json = {}
    }
    if (!response?.ok) {
      const detail = json?.error?.message || json?.message || text
      throw boundedError(`${provider} HTTP ${response?.status ?? 'unknown'}: ${truncate(detail, 240)}`, 'MEDIA_HTTP_ERROR')
    }
    if (!isRecord(json)) throw boundedError(`${provider} returned non-object JSON`, 'MEDIA_BAD_JSON')
    return json
  } catch (error) {
    if (error?.code?.startsWith?.('MEDIA_')) throw error
    if (timing.didTimeout() || error?.name === 'AbortError') {
      throw boundedError(`${provider} request timed out`, 'MEDIA_TIMEOUT')
    }
    throw boundedError(`${provider} request failed: ${truncate(error?.message || 'unknown', 200)}`, 'MEDIA_REQUEST_FAILED')
  } finally {
    timing.cleanup()
  }
}

/** Accepts full endpoint URLs as a convenience base without duplicating paths. */
export function normalizeOpenAIBaseUrl(value, defaultBase = 'https://api.openai.com/v1') {
  let base = String(value ?? '').trim() || defaultBase
  base = base.replace(/\/+$/, '')
  base = base.replace(/\/images\/(generations|edits)$/i, '')
  base = base.replace(/\/videos(?:\/[^/]+)?(?:\/content)?$/i, '')
  base = base.replace(/\/+$/, '')
  if (/^https:\/\/api\.openai\.com$/i.test(base)) base += '/v1'
  return base
}
