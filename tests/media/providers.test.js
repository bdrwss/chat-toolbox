import { scratch } from '../isolated-home.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import {
  bailianProvider, buildBailianArgs, parseBailianOutput,
} from '../../src/media/providers/bailian.js'
import { openaiImagesProvider, normalizeOpenAIBaseUrl } from '../../src/media/providers/openai-images.js'
import { openaiVideosProvider } from '../../src/media/providers/openai-videos.js'
import { fakeProvider } from '../../src/media/providers/fake.js'
import { TINY_PNG_BASE64 } from '../../src/media/providers/tiny-png.js'
import { getProvider, listProviderOptions, PROVIDER_IDS, TEST_PROVIDER_IDS } from '../../src/media/providers/index.js'

const TINY_PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg=='
const pngBytes = Buffer.from(TINY_PNG_BASE64, 'base64')

function flagValue(args, flag) {
  const index = args.indexOf(flag)
  return index < 0 ? undefined : args[index + 1]
}

test('buildBailianArgs: text-to-image with all explicit options', () => {
  const args = buildBailianArgs({
    kind: 'image',
    prompt: 'a cat',
    model: 'qwen-image-3.0',
    size: '1:1',
    count: 2,
    negativePrompt: 'blurry',
    seed: 7,
    watermark: false,
    outputDir: '/tmp/media-out',
    filePrefix: 'art',
    pollInterval: 2000,
    timeoutMs: 90000,
  })
  assert.deepEqual(args.slice(0, 2), ['image', 'generate'])
  assert.equal(flagValue(args, '--prompt'), 'a cat')
  assert.equal(flagValue(args, '--model'), 'qwen-image-3.0')
  assert.equal(flagValue(args, '--size'), '1:1')
  assert.equal(flagValue(args, '--n'), '2')
  assert.equal(flagValue(args, '--negative-prompt'), 'blurry')
  assert.equal(flagValue(args, '--seed'), '7')
  assert.equal(flagValue(args, '--watermark'), 'false')
  assert.equal(flagValue(args, '--out-dir'), resolve('/tmp/media-out'))
  assert.equal(flagValue(args, '--out-prefix'), 'art')
  assert.equal(flagValue(args, '--output'), 'json')
  assert.equal(flagValue(args, '--poll-interval'), '2')
  assert.equal(flagValue(args, '--timeout'), '90')
  assert.equal(args.includes('--image'), false)
  assert.equal(args.includes('--api-key'), false)
})

test('buildBailianArgs: image edit repeats absolute --image paths', () => {
  const args = buildBailianArgs({
    kind: 'image',
    prompt: 'merge',
    references: ['./a.png', './b.png'],
  })
  assert.deepEqual(args.slice(0, 2), ['image', 'edit'])
  const images = []
  for (let i = 0; i < args.length; i += 1) if (args[i] === '--image') images.push(args[i + 1])
  assert.equal(images.length, 2)
  assert.ok(images.every(path => path.startsWith('/') || /^[A-Za-z]:[\\/]/.test(path)))
  assert.equal(flagValue(args, '--size'), undefined)
  assert.equal(flagValue(args, '--n'), undefined)
})

test('buildBailianArgs: video routes generate/ref/edit and downloads to exact path', () => {
  const one = buildBailianArgs({ kind: 'video', prompt: 'x', references: ['./a.png'], outputPath: 'C:\\out\\v.mp4' })
  assert.deepEqual(one.slice(0, 3), ['video', 'generate', '--image'])
  assert.ok(/^(?:[A-Za-z]:[\\/]|\/)/.test(one[3]))

  const many = buildBailianArgs({ kind: 'video', prompt: 'x', references: ['./a.png', './b.png', './c.png'] })
  assert.deepEqual(many.slice(0, 2), ['video', 'ref'])
  assert.equal(many.filter(item => item === '--image').length, 3)

  const edit = buildBailianArgs({
    kind: 'video', prompt: 'restyle', videoReference: './clip.mp4',
    resolution: '720P', ratio: '16:9', duration: 5, outputPath: './exact.mp4',
  })
  assert.deepEqual(edit.slice(0, 4), ['video', 'edit', '--video', edit[3]])
  assert.equal(flagValue(edit, '--resolution'), '720P')
  assert.equal(flagValue(edit, '--ratio'), '16:9')
  assert.equal(flagValue(edit, '--duration'), '5')
  assert.equal(flagValue(edit, '--download'), resolve('./exact.mp4'))
  assert.equal(edit.includes('--async'), false)
})

test('parseBailianOutput: success shapes and bounded CLI errors', () => {
  const image = parseBailianOutput(JSON.stringify({
    urls: ['https://example.com/a.png'], saved: ['/tmp/a.png'], task_id: 't1',
  }))
  assert.deepEqual(image.urls, ['https://example.com/a.png'])
  assert.deepEqual(image.saved, ['/tmp/a.png'])
  assert.deepEqual(image.taskIds, ['t1'])

  const video = parseBailianOutput(JSON.stringify({
    task_ids: ['v1', 'v2'], video_url: 'https://example.com/v.mp4',
  }))
  assert.deepEqual(video.taskIds, ['v1', 'v2'])
  assert.equal(video.videoUrl, 'https://example.com/v.mp4')

  assert.throws(() => parseBailianOutput(JSON.stringify({
    error: { code: 'E1', message: 'quota exceeded', hint: 'check quota' },
  })), error => {
    assert.equal(error.code, 'BAILIAN_CLI_ERROR')
    assert.equal(error.hint, 'check quota')
    assert.match(error.message, /quota exceeded/)
    return true
  })
  assert.throws(() => parseBailianOutput('{oops'), /not JSON/)
  assert.throws(() => parseBailianOutput('{"unexpected":1}'), /Unrecognized/)
})

test('bailianProvider.generate: spawns CLI, reports task early, stats saved file', async () => {
  const dir = await scratch('bailian-provider-')
  const out = join(dir, 'out')
  await mkdir(out, { recursive: true })
  const savedFile = join(out, 'image-1.png')
  const payload = JSON.stringify({ urls: [], saved: [savedFile], task_id: 'task-9' })
  const script = join(dir, 'fake-cli.mjs')
  await writeFile(script, [
    "import { writeFileSync } from 'node:fs'",
    `writeFileSync(${JSON.stringify(savedFile)}, Buffer.from(${JSON.stringify(TINY_PNG_BASE64)}, 'base64'))`,
    `process.stdout.write(${JSON.stringify(payload)})`,
  ].join('\n'))

  const seen = []
  const result = await bailianProvider.generate({
    kind: 'image', prompt: 'x', cliPath: script, outputDir: out,
    onRemoteTask: id => seen.push(id),
  })
  assert.deepEqual(seen, ['task-9'])
  assert.equal(result.remoteTaskId, 'task-9')
  assert.equal(result.artifacts.length, 1)
  assert.equal(result.artifacts[0].mime, 'image/png')
  assert.equal((await stat(result.artifacts[0].path)).size, pngBytes.length)

  const queryScript = join(dir, 'fake-query.mjs')
  await writeFile(queryScript, [
    `process.stdout.write(${JSON.stringify(JSON.stringify({
      task_status: 'succeeded', video_url: 'https://example.com/v.mp4',
    }))})`,
  ].join('\n'))
  const queried = await bailianProvider.queryRemoteTask('task-9', { cliPath: queryScript })
  assert.deepEqual(queried, { status: 'succeeded', videoUrl: 'https://example.com/v.mp4' })
})

test('normalizeOpenAIBaseUrl tolerates a full endpoint suffix', () => {
  assert.equal(normalizeOpenAIBaseUrl('https://example.com/v1/images/generations'), 'https://example.com/v1')
  assert.equal(normalizeOpenAIBaseUrl('https://api.openai.com'), 'https://api.openai.com/v1')
  assert.equal(normalizeOpenAIBaseUrl(''), 'https://api.openai.com/v1')
})

test('openaiImagesProvider: JSON generation decodes b64 and omits auto size', async () => {
  const dir = await scratch('openai-images-')
  const calls = []
  const fetchImpl = async (url, init) => {
    calls.push({ url, init })
    return new Response(JSON.stringify({ data: [{ b64_json: TINY_PNG_BASE64 }, { b64_json: TINY_PNG_BASE64 }] }), {
      status: 200, headers: { 'content-type': 'application/json' },
    })
  }
  const result = await openaiImagesProvider.generate({
    kind: 'image', prompt: 'two cats', apiKey: 'sk-test',
    baseUrl: 'https://example.com/v1/images/generations',
    model: 'gpt-image-1', size: 'auto', n: 2,
    outputDir: dir, fetchImpl,
  })
  assert.equal(calls.length, 1)
  assert.equal(calls[0].url, 'https://example.com/v1/images/generations')
  assert.equal(calls[0].init.headers.Authorization, 'Bearer sk-test')
  assert.deepEqual(JSON.parse(calls[0].init.body), {
    model: 'gpt-image-1', prompt: 'two cats', n: 2,
  })
  assert.equal(result.artifacts.length, 2)
  for (const artifact of result.artifacts) {
    assert.equal(artifact.mime, 'image/png')
    assert.equal((await stat(artifact.path)).size, pngBytes.length)
  }
})

test('openaiImagesProvider: edits use multipart image[] for every reference', async () => {
  const dir = await scratch('openai-edits-')
  const refs = []
  for (let i = 0; i < 2; i += 1) {
    const path = join(dir, `ref-${i}.png`)
    await writeFile(path, pngBytes)
    refs.push(path)
  }
  let captured
  const fetchImpl = async (url, init) => {
    captured = { url, init }
    return new Response(JSON.stringify({ data: [{ b64_json: TINY_PNG }] }), {
      status: 200, headers: { 'content-type': 'application/json' },
    })
  }
  await openaiImagesProvider.generate({
    kind: 'image', prompt: 'merge', apiKey: 'sk-test', references: refs,
    baseUrl: 'https://api.openai.com/v1', outputDir: join(dir, 'out'), fetchImpl,
  })
  assert.equal(captured.url, 'https://api.openai.com/v1/images/edits')
  assert.ok(captured.init.body instanceof FormData)
  assert.equal(captured.init.body.getAll('image[]').length, 2)
  assert.equal(captured.init.body.get('prompt'), 'merge')
})

test('openaiVideosProvider: single POST, polling, content download', async () => {
  const dir = await scratch('openai-videos-')
  const mp4 = Buffer.from('fake-video-bytes')
  const calls = []
  let polls = 0
  const fetchImpl = async (url, init) => {
    calls.push({ url, method: init.method })
    if (init.method === 'POST') {
      return new Response(JSON.stringify({ id: 'vid-1' }), {
        status: 200, headers: { 'content-type': 'application/json' },
      })
    }
    if (url.endsWith('/content')) {
      return new Response(mp4, { status: 200, headers: { 'content-type': 'video/mp4' } })
    }
    polls += 1
    const status = polls < 3 ? 'in_progress' : 'succeeded'
    return new Response(JSON.stringify({ id: 'vid-1', status, progress: polls * 0.3 }), {
      status: 200, headers: { 'content-type': 'application/json' },
    })
  }
  const remote = []
  const progress = []
  const result = await openaiVideosProvider.generate({
    kind: 'video', prompt: 'wave', apiKey: 'sk-test',
    baseUrl: 'https://example.com/v1', model: 'sora-2', seconds: 4,
    outputDir: dir, fetchImpl, pollInterval: 1, timeoutMs: 5000,
    onRemoteTask: id => remote.push(id),
    onProgress: value => progress.push(value),
  })
  assert.deepEqual(remote, ['vid-1'])
  assert.equal(calls.filter(call => call.method === 'POST').length, 1)
  assert.ok(polls >= 3)
  assert.ok(progress.some(value => value.status === 'in_progress' && value.progress > 0))
  assert.equal(result.remoteTaskId, 'vid-1')
  assert.equal(result.artifacts.length, 1)
  assert.equal(result.artifacts[0].mime, 'video/mp4')
  assert.deepEqual(await readFile(result.artifacts[0].path), mp4)
})

test('openaiVideosProvider: timeout never resubmits the creation POST', async () => {
  const dir = await scratch('openai-video-timeout-')
  let posts = 0
  const fetchImpl = async (url, init) => {
    if (init.method === 'POST') {
      posts += 1
      return new Response(JSON.stringify({ id: 'vid-2' }), {
        status: 200, headers: { 'content-type': 'application/json' },
      })
    }
    await new Promise(resolveWait => setTimeout(resolveWait, 80))
    return new Response(JSON.stringify({ status: 'queued', progress: 0 }), {
      status: 200, headers: { 'content-type': 'application/json' },
    })
  }
  await assert.rejects(openaiVideosProvider.generate({
    kind: 'video', prompt: 'x', apiKey: 'sk-test', outputDir: dir,
    fetchImpl, pollInterval: 1, timeoutMs: 30,
  }), /timed out/)
  assert.equal(posts, 1)
})

test('openaiVideosProvider forwards the requested time and resolution without truncation', async () => {
  const calls = []
  const run = duration => openaiVideosProvider.generate({
    kind: 'video', prompt: 'test', apiKey: 'fixture', baseUrl: 'https://fixture.invalid/v1',
    model: 'future', resolution: '480P', duration,
    fetchImpl: async (_url, init) => {
      calls.push(JSON.parse(init.body))
      return Response.json({ error: { message: 'fixture' } }, { status: 400 })
    },
  })
  for (const duration of [10, 42]) await assert.rejects(run(duration))
  assert.deepEqual(calls.map(({ seconds, resolution }) => [seconds, resolution]), [['10', '480P'], ['42', '480P']])
  await assert.rejects(run(5.9), /seconds/)
  assert.equal(calls.length, 2)
})

test('fakeProvider writes real files, reports progress, and can fail', async () => {
  const dir = await scratch('fake-provider-')
  const source = join(dir, 'source.mp4')
  await writeFile(source, Buffer.from('source-video-bytes'))

  const remote = []
  const progress = []
  const image = await fakeProvider.generate({
    kind: 'image', outputDir: dir, filePrefix: 'img', fakeDelayMs: 1,
    onRemoteTask: id => remote.push(id),
    onProgress: value => progress.push(value),
  })
  assert.match(image.remoteTaskId, /^fake-\d+$/)
  assert.deepEqual(remote, [image.remoteTaskId])
  assert.equal(image.artifacts[0].mime, 'image/png')
  assert.equal((await stat(image.artifacts[0].path)).size, pngBytes.length)

  const video = await fakeProvider.generate({
    kind: 'video', outputDir: dir, outputPath: join(dir, 'exact.mp4'),
    fakeVideoSource: source,
  })
  assert.equal(video.artifacts[0].path, join(dir, 'exact.mp4'))
  assert.equal((await readFile(video.artifacts[0].path)).toString(), 'source-video-bytes')
  assert.ok(progress.some(value => value.status === 'completed' && value.progress === 1))

  await assert.rejects(fakeProvider.generate({ kind: 'image', outputDir: dir, fakeFail: true }), /fake failure/)
})

test('getProvider resolves config ids and listProviderOptions hides fake', () => {
  assert.equal(getProvider('image', {}).id, 'bailian')
  assert.equal(getProvider('image', { imageProvider: 'openai' }).id, 'openai')
  assert.equal(getProvider('video', { videoProvider: 'openai-videos' }).id, 'openai-videos')
  assert.equal(getProvider('image', { imageProvider: 'fake' }).id, 'fake')
  assert.throws(() => getProvider('image', { imageProvider: 'unknown' }), /Unknown image provider/)
  assert.deepEqual([...PROVIDER_IDS], ['bailian', 'openai', 'openai-videos'])
  assert.deepEqual([...TEST_PROVIDER_IDS], ['fake'])
  const options = listProviderOptions()
  assert.ok(options.some(option => option.id === 'bailian'))
  assert.ok(!options.some(option => option.id === 'fake'))
  assert.ok(!listProviderOptions('video').some(option => option.id === 'openai'))
})
