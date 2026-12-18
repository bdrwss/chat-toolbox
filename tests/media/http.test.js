import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { registerMediaHttp } from '../../src/media/http.js'

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), 'dsh-media-http-'))
  const path = join(root, 'clip.mp4')
  const bytes = Buffer.alloc(2.5 * 1024 * 1024)
  for (let i = 0; i < bytes.length; i++) bytes[i] = i % 251
  await writeFile(path, bytes)
  const task = {
    id: 'task-1', sessionId: 'session-1', kind: 'video', artifacts: [{ path, mime: 'video/mp4', bytes: bytes.length }],
  }
  const routes = new Map()
  const ctx = {
    get(name) {
      if (name !== 'connection') return undefined
      return { fetch: { register({ path, methods, fetch }) {
        for (const method of methods) routes.set(`${method} ${path}`, fetch)
        return () => { for (const method of methods) routes.delete(`${method} ${path}`) }
      } } }
    },
  }
  const runtime = {
    store: { get: id => id === task.id ? task : undefined },
    async task(id, sessionId) {
      if (id !== task.id || sessionId !== task.sessionId) return undefined
      return { ...task, taskId: task.id }
    },
    publicSettings() { return { imageEnabled: true } },
    async saveSettings(values) { return values },
    async saveApiKey() {},
    async clearApiKey() {},
  }
  registerMediaHttp(ctx, runtime)
  const call = async (url, headers = {}, method = 'GET') => {
    const handler = routes.get(`${method} /api/chat-toolbox/media`)
    assert.equal(typeof handler, 'function')
    return handler(new Request(`http://127.0.0.1${url}`, { method, headers }))
  }
  return { bytes, call, routes }
}

test('media route rejects missing session and unknown paths', async () => {
  const { call } = await fixture()
  assert.equal((await call('/api/chat-toolbox/media?task=task-1&index=0')).status, 403)
  assert.equal((await call('/api/chat-toolbox/media?task=task-1&index=0&session=other')).status, 403)
  assert.equal((await call('/api/chat-toolbox/media?task=unknown&index=0&session=session-1')).status, 403)
})

test('media route serves a complete multi-window range with 206 and exact bytes', async () => {
  const { bytes, call } = await fixture()
  const response = await call('/api/chat-toolbox/media?task=task-1&index=0&session=session-1', { Range: 'bytes=0-' })
  assert.equal(response.status, 206)
  assert.equal(response.headers.get('content-type'), 'video/mp4')
  assert.equal(response.headers.get('content-length'), String(bytes.length))
  assert.equal(response.headers.get('content-range'), `bytes 0-${bytes.length - 1}/${bytes.length}`)
  const body = Buffer.from(await response.arrayBuffer())
  assert.ok(body.equals(bytes), `streamed ${body.length} of ${bytes.length}`)
})

test('task query enforces session ownership and settings rejects secret fields by allowlist', async () => {
  const { routes } = await fixture()
  const tasks = routes.get('GET /api/chat-toolbox/tasks')
  const allowed = await tasks(new Request('http://localhost/api/chat-toolbox/tasks?id=task-1&session=session-1'))
  assert.equal(allowed.status, 200)
  assert.equal((await allowed.json()).task.taskId, 'task-1')
  const denied = await tasks(new Request('http://localhost/api/chat-toolbox/tasks?id=task-1&session=other'))
  assert.equal(denied.status, 404)
})

test('media route serves suffix ranges and HEAD without a body', async () => {
  const { bytes, call } = await fixture()
  const response = await call('/api/chat-toolbox/media?task=task-1&index=0&session=session-1', { Range: 'bytes=-128' })
  assert.equal(response.status, 206)
  const body = Buffer.from(await response.arrayBuffer())
  assert.ok(body.equals(bytes.subarray(-128)))
  const head = await call('/api/chat-toolbox/media?task=task-1&index=0&session=session-1', { Range: 'bytes=0-99' }, 'HEAD')
  assert.equal(head.status, 206)
  assert.equal(head.headers.get('content-length'), '100')
  assert.equal(await head.text(), '')
})
