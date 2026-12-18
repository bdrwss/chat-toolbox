import { open, stat } from 'node:fs/promises'
import { isAbsolute, resolve } from 'node:path'
import { MEDIA_ROUTE, publicTask } from './contracts.js'
import { parseRange } from './range.js'
export { parseRange } from './range.js'

const MAX_BODY = 32768
const WINDOW = 1024 * 1024
const MIME = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime',
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })
}

async function bodyJson(request) {
  const text = await request.text()
  if (Buffer.byteLength(text) > MAX_BODY) throw new Error('request body too large')
  if (!text) return {}
  const value = JSON.parse(text)
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('invalid JSON object')
  return value
}

function sessionOf(url, request) {
  return url.searchParams.get('session') || request.headers.get('x-dsh-session-id') || ''
}

/**
 * Authenticated /api routes are registered on connection.fetch. They never
 * accept an arbitrary filesystem path: media is resolved from the task ledger.
 */
export function registerMediaHttp(ctx, runtime, { basePath = '/api/chat-toolbox' } = {}) {
  const connection = ctx.get('connection')
  if (typeof connection?.fetch?.register !== 'function') return () => {}
  const registrations = []
  const register = (path, methods, fetch) => {
    const handle = connection.fetch.register({ path, methods, requestBody: 'buffered', fetch })
    if (typeof handle === 'function') registrations.push(handle)
    else if (handle && typeof handle.dispose === 'function') registrations.push(() => handle.dispose())
  }

  register(`${basePath}/tasks`, ['GET', 'HEAD'], async request => {
    const url = new URL(request.url, 'http://localhost')
    const id = url.searchParams.get('id')
    const sessionId = sessionOf(url, request)
    if (id) {
      const task = await runtime.task(id, sessionId || undefined)
      if (!task) return json({ ok: false, error: 'task not found' }, 404)
      return json({ ok: true, task })
    }
    if (url.searchParams.get('callId')) {
      if (!sessionId) return json({ ok: false, error: 'session required' }, 400)
      const task = runtime.store.findByCallId(sessionId, url.searchParams.get('callId'))
      if (!task) return json({ ok: false, error: 'task not found' }, 404)
      return json({ ok: true, task: publicTask(task) })
    }
    if (!sessionId) return json({ ok: false, error: 'session required' }, 400)
    return json({ ok: true, tasks: runtime.store.listForSession(sessionId, 30).map(publicTask) })
  })

  register(`${basePath}/tasks`, ['POST'], async request => {
    try {
      const body = await bodyJson(request)
      const sessionId = String(body.sessionId ?? '')
      if (!sessionId) return json({ ok: false, error: 'sessionId required' }, 400)
      if (body.action === 'cancel') {
        const ok = await runtime.cancel(String(body.taskId ?? ''), sessionId)
        return json({ ok })
      }
      return json({ ok: false, error: 'unsupported action' }, 400)
    } catch (error) {
      return json({ ok: false, error: String(error?.message ?? error).slice(0, 300) }, 400)
    }
  })

  register(`${basePath}/settings`, ['GET'], async () => json({ ok: true, settings: runtime.publicSettings() }))
  register(`${basePath}/settings`, ['POST'], async request => {
    try {
      const body = await bodyJson(request)
      const saved = await runtime.saveSettings(body)
      return json({ ok: true, settings: saved })
    } catch (error) {
      return json({ ok: false, error: String(error?.message ?? error).slice(0, 500) }, 400)
    }
  })

  register(`${basePath}/credentials`, ['POST'], async request => {
    try {
      const body = await bodyJson(request)
      const kind = body.kind === 'image' || body.kind === 'video' ? body.kind : undefined
      const secret = typeof body.apiKey === 'string' ? body.apiKey.trim() : ''
      if (!kind) return json({ ok: false, error: 'kind must be image or video' }, 400)
      if (secret) await runtime.saveApiKey(kind, secret)
      else await runtime.clearApiKey(kind)
      return json({ ok: true, configured: Boolean(secret) })
    } catch (error) {
      return json({ ok: false, error: String(error?.message ?? error).slice(0, 300) }, 400)
    }
  })

  const mediaHandler = async request => {
    const url = new URL(request.url, 'http://localhost')
    const taskId = url.searchParams.get('task') ?? ''
    const index = Number(url.searchParams.get('index') ?? 0)
    const sessionId = sessionOf(url, request)
    const task = runtime.store.get(taskId)
    if (!sessionId || !task || task.sessionId !== sessionId) return json({ ok: false, error: 'forbidden' }, 403)
    if (!Number.isInteger(index) || index < 0 || index >= (task.artifacts?.length ?? 0)) {
      return json({ ok: false, error: 'artifact not found' }, 404)
    }
    const artifact = task.artifacts[index]
    let info
    try {
      info = await stat(artifact.path)
    } catch {
      return json({ ok: false, error: 'artifact file is unavailable' }, 404)
    }
    if (!info.isFile()) return json({ ok: false, error: 'not a regular file' }, 403)
    const type = artifact.mime || MIME[artifact.path.slice(artifact.path.lastIndexOf('.')).toLowerCase()] || 'application/octet-stream'
    if (!type.startsWith('video/') && !type.startsWith('image/')) return json({ ok: false, error: 'unsupported media type' }, 415)
    const range = parseRange(request.headers.get('range'), info.size)
    if (range === 'unsatisfiable') {
      return new Response(null, { status: 416, headers: { 'content-range': `bytes */${info.size}` } })
    }
    const start = range ? range.start : 0
    const end = range ? range.end : info.size - 1
    const length = info.size === 0 ? 0 : end - start + 1
    const headers = {
      'content-type': type,
      'accept-ranges': 'bytes',
      'cache-control': 'private, no-store',
      'x-content-type-options': 'nosniff',
      ...(range ? { 'content-range': `bytes ${start}-${end}/${info.size}` } : {}),
      'content-length': String(length),
    }
    if (request.method === 'HEAD' || length === 0) return new Response(null, { status: range ? 206 : 200, headers })
    const stream = await rangedBody(artifact.path, start, length, request.signal)
    return new Response(stream, { status: range ? 206 : 200, headers })
  }
  register(MEDIA_ROUTE, ['GET', 'HEAD'], mediaHandler)

  return () => { for (const dispose of registrations.reverse()) dispose() }
}

async function rangedBody(path, start, length, signal) {
  const handle = await open(path, 'r')
  let position = start
  let remaining = length
  return new ReadableStream({
    async pull(controller) {
      if (signal?.aborted) { controller.error(signal.reason); await handle.close(); return }
      if (remaining <= 0) {
        await handle.close()
        controller.close()
        return
      }
      const buffer = Buffer.allocUnsafe(Math.min(WINDOW, remaining))
      const { bytesRead } = await handle.read(buffer, 0, buffer.length, position)
      if (bytesRead <= 0) {
        await handle.close()
        controller.close()
        return
      }
      const part = buffer.subarray(0, bytesRead)
      controller.enqueue(new Uint8Array(part))
      position += bytesRead
      remaining -= bytesRead
      if (remaining === 0) {
        await handle.close()
        controller.close()
      }
    },
    async cancel() { await handle.close().catch(() => {}) },
  })
}

export function isPathInside(root, candidate) {
  const base = resolve(root)
  const target = isAbsolute(candidate) ? resolve(candidate) : resolve(base, candidate)
  return target === base || target.startsWith(base + process.platform.sep)
}
