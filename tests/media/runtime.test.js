import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { MediaRuntime, safeErrorMessage } from '../../src/media/runtime.js'
import { MediaTaskStore } from '../../src/media/task-store.js'
import { resolveReferenceSelection } from '../../src/media/session-context.js'
import { parseRange } from '../../src/media/range.js'

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64')

async function fixture(config = {}) {
  const root = await mkdtemp(join(tmpdir(), 'dsh-media-runtime-'))
  const store = new MediaTaskStore(join(root, 'tasks.json'), { logger: { warn() {} } })
  const calls = []
  const provider = {
    supports: { image: true, video: true },
    defaultModel: { image: 'fake-image', video: 'fake-video' },
    async generate(request) {
      calls.push(request)
      request.onRemoteTask?.('remote-1')
      const path = join(request.outputDir, request.kind === 'image' ? `${request.filePrefix}.png` : `${request.filePrefix}.mp4`)
      await writeFile(path, request.kind === 'image' ? png : Buffer.alloc(2048, 7))
      return {
        remoteTaskId: 'remote-1',
        artifacts: [{ path, name: path.split(/[\\/]/).at(-1), mime: request.kind === 'image' ? 'image/png' : 'video/mp4', bytes: request.kind === 'image' ? png.length : 2048 }],
      }
    },
  }
  const refs = new Map()
  const ctx = {
    logger: { warn() {}, debug() {} },
    fiber: { entry: {} },
    get(name) {
      if (name === 'attachments') return {
        async readImage(ref) { return { data: refs.get(ref.attachmentId) ?? png, ref } },
        async saveImage({ data, mediaType, name }) {
          const attachmentId = `att-${data.length}`
          refs.set(attachmentId, Buffer.from(data))
          return { attachmentId, mediaType, bytes: data.length, width: 1, height: 1, name }
        },
      }
      if (name === 'credentials') return { async resolve() { return { value: 'secret' } } }
      return undefined
    },
  }
  const service = { config: { imageEnabled: true, videoEnabled: true, imageProvider: 'fake', videoProvider: 'fake', mediaOutputDir: 'out', ...config } }
  const runtime = new MediaRuntime(ctx, service, { fake: provider }, { image: 'IMG_KEY', video: 'VIDEO_KEY' })
  runtime.store = store
  await runtime.init()
  const session = {
    id: 'session-1', header: { cwd: root }, seq: 1,
    deriveMessages() { return [{ role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text: 'draw' }] }] },
  }
  const exec = { agent: { session }, callId: 'call-1', rootCallId: 'root-1', name: 'media_generate_image', signal: new AbortController().signal }
  return { root, store, calls, runtime, session, exec, service }
}

test('tool definitions keep object identity across declaration and execution lookups', async () => {
  const f = await fixture()
  const first = f.runtime.toolEntries()
  const second = f.runtime.toolEntries()
  assert.deepEqual(first.map(tool => tool.name), ['media_generate_image', 'media_generate_video', 'media_task'])
  for (let i = 0; i < first.length; i++) assert.equal(second[i], first[i])
  f.service.config.mediaToolScopeEnabled = true
  assert.deepEqual(f.runtime.toolEntries(), [first[2]])
  await assert.rejects(f.runtime.generate('image', { prompt: 'test' }, f.exec), /disabled/)
  f.service.config.mediaScopeMode = 'media'
  assert.deepEqual(f.runtime.toolEntries(), first)
})

test('image tool waits, persists attachment and binds task to session', async () => {
  const f = await fixture()
  const task = await f.runtime.generate('image', { prompt: 'a cat', wait: true }, f.exec)
  assert.equal(task.status, 'succeeded')
  assert.equal(task.sessionId, 'session-1')
  assert.equal(task.remoteTaskId, 'remote-1')
  assert.ok(task.artifacts[0].attachment.attachmentId)
  assert.ok(task.artifacts[0].playUrl.includes('task='))
  assert.equal(f.calls[0].references.length, 0)
  assert.equal(f.store.get(task.taskId).callId, 'call-1')
  assert.equal(await f.runtime.task(task.taskId, 'other'), undefined)
})

test('video requests preserve explicit specs, ignore image size and leave missing defaults to the selected provider', async () => {
  const f = await fixture({ videoDuration: 5, videoResolution: '720P', imageSize: '1:1' })
  f.session.deriveMessages = () => [{ role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text: '生成10秒 480P视频' }] }]
  await f.runtime.generate('video', { prompt: 'clip', duration: 5, resolution: '720P', wait: true }, f.exec)
  assert.equal(f.calls[0].duration, 10)
  assert.equal(f.calls[0].resolution, '480P')
  assert.equal(f.calls[0].size, undefined)
  assert.equal((await fixture({ videoDuration: 45 })).runtime.config().videoDuration, 45)
  const empty = (await fixture()).runtime.config()
  assert.equal(empty.videoDuration, undefined)
  assert.equal(empty.videoResolution, '')
})

test('uploaded image is materialized as a provider reference', async () => {
  const f = await fixture()
  f.session.deriveMessages = () => [{ role: 'user', source: { kind: 'user' }, content: [
    { type: 'text', text: 'edit this' },
    { type: 'image', attachment: { attachmentId: 'upload-1', mediaType: 'image/png' } },
  ] }]
  await f.runtime.generate('image', { prompt: 'make it blue', wait: true }, f.exec)
  assert.equal(f.calls[0].references.length, 1)
  assert.match(f.calls[0].references[0], /upload-1|\.png$/)
  assert.ok((await readFile(f.calls[0].references[0])).equals(png))
})

test('explicit reference paths cannot escape the workspace or plugin data', async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'dsh-media-paths-'))
  const f = { runtime: new MediaRuntime({ get() {} }, { config: {} }, {}), session: { header: { cwd } } }
  const inside = resolve(cwd, 'image.png')
  assert.equal(f.runtime.resolveInputPath('image.png', f.session), inside)
  assert.throws(() => f.runtime.resolveInputPath('../../secret.png', f.session), /inside the session workspace/)
  assert.throws(() => f.runtime.resolveInputPath(join(tmpdir(), 'outside.png'), f.session), /inside the session workspace/)
})

test('explicit continuation resolves the latest generated image for a second generation', async () => {
  const f = await fixture()
  const first = await f.runtime.generate('image', { prompt: 'first', wait: true }, f.exec)
  f.session.deriveMessages = () => [{ role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text: 'change the previous image to night' }] }]
  await f.runtime.generate('image', { prompt: 'night', wait: true, use_previous: true }, { ...f.exec, callId: 'call-2' })
  const secondRequest = f.calls.at(-1)
  assert.equal(secondRequest.references.length, 1)
  assert.equal(secondRequest.references[0], first.artifacts[0].path)
  assert.notEqual(f.store.findByCallId('session-1', 'call-2'), undefined)
})

test('previous artifact is used only for explicit continuation', () => {
  const message = { content: [] }
  const latestTask = { artifacts: [{ path: 'a.png' }] }
  assert.equal(resolveReferenceSelection({ message, latestTask }).source, 'none')
  assert.equal(resolveReferenceSelection({ message, latestTask, usePrevious: true }).source, 'previous-generation')
})

test('disabled provider cannot submit and task query is session-scoped', async () => {
  const f = await fixture({ imageEnabled: false })
  await assert.rejects(() => f.runtime.generate('image', { prompt: 'no charge' }, f.exec), /disabled/)
  assert.equal(f.calls.length, 0)
  const task = await f.store.create({ kind: 'image', sessionId: 'session-1', prompt: 'x', provider: 'fake' })
  assert.equal(await f.runtime.task(task.id, 'session-2'), undefined)
  assert.equal((await f.runtime.task(task.id, 'session-1')).taskId, task.id)
})

test('restart marks running work unconfirmed instead of resubmitting', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-media-restart-'))
  const file = join(root, 'tasks.json')
  const first = new MediaTaskStore(file, { logger: { warn() {} } })
  await first.create({ kind: 'video', sessionId: 's', prompt: 'paid', provider: 'openai-videos' })
  const second = new MediaTaskStore(file, { logger: { warn() {} } })
  const runtime = new MediaRuntime({ logger: { warn() {} }, get() {} }, { config: {} }, {}, undefined)
  runtime.store = second
  await runtime.init()
  const [task] = second.listForSession('s')
  assert.equal(task.status, 'unconfirmed')
  assert.match(task.error, /Do not resubmit/)
})

test('error text redacts URL credentials and API keys', () => {
  const text = safeErrorMessage(new Error('https://x?api_key=supersecret Bearer abcdefghijklmnop sk-1234567890'))
  assert.equal(text.includes('supersecret'), false)
  assert.equal(text.includes('abcdefghijklmnop'), false)
  assert.equal(text.includes('sk-1234567890'), false)
})

test('range parser supports suffix, open and bounded requests', () => {
  assert.deepEqual(parseRange('bytes=0-99', 1000), { start: 0, end: 99 })
  assert.deepEqual(parseRange('bytes=900-', 1000), { start: 900, end: 999 })
  assert.deepEqual(parseRange('bytes=-100', 1000), { start: 900, end: 999 })
  assert.equal(parseRange('bytes=5000-', 1000), 'unsatisfiable')
  assert.equal(parseRange('items=0-1', 1000), 'unsatisfiable')
})
