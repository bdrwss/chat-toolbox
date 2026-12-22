import { scratch } from './isolated-home.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { inferVideoOptions, installMediaPlugin } from '../src/anything/lib/media-plugin.js'
import { createMediaConfigStore, mediaModelOptions } from '../src/anything/lib/media-config.js'
import { generateMedia } from '../src/anything/lib/media-providers.js'
import { createSettingsMemory } from '../src/anything/lib/settings-memory.js'
import { createOutputAuthorization } from '../src/anything/lib/output-authorization.js'

test('video instructions preserve supported duration and resolution values', () => {
  const spec = {
    duration: { type: 'number', choices: [5, 10, 15], default: 5 },
    resolution: { type: 'string', choices: ['480P', '720P'], default: '720P' },
  }
  assert.deepEqual(inferVideoOptions('再生成一版10秒钟的480P视频', spec), { duration: 10, resolution: '480P' })
  assert.deepEqual(inferVideoOptions('10s480p', spec), { duration: 10, resolution: '480P' })
  assert.deepEqual(inferVideoOptions('10秒、480P，不要默认的5秒720P', spec), { duration: 10, resolution: '480P' })
  assert.deepEqual(inferVideoOptions('场景', spec, { duration: '10' }), { duration: 10 })
  assert.throws(() => inferVideoOptions('场景', spec, { duration: '0xA' }), /不支持/)
})

test('unsupported user requests fail instead of falling back to the first choice', () => {
  const spec = {
    duration: { type: 'number', choices: [5], default: 5 },
    resolution: { type: 'string', choices: ['720P'], default: '720P' },
  }
  assert.throws(() => inferVideoOptions('生成10秒视频', spec), /10.*5/)
  assert.throws(() => inferVideoOptions('生成480P视频', spec), /480P.*720P/)
})

test('explicit video options take precedence over prompt inference', () => {
  const spec = {
    duration: { type: 'number', choices: [5, 10], default: 5 },
    resolution: { type: 'string', choices: ['480P', '720P'], default: '720P' },
  }
  assert.deepEqual(inferVideoOptions('生成10秒、480P视频', spec, { duration: 5, resolution: '720P' }), {})
})

test('video instructions use the selected model limits and ignore shot timings', () => {
  const spec = (protocol, id) => mediaModelOptions({ protocol }, id).optionSpec
  const wan = spec('dashscope-wan3', 'wan3.0-video')
  assert.deepEqual(inferVideoOptions('30-second video, 480p', wan), { duration: 30, resolution: '480P' })
  const ark = spec('seedance-ark', 'doubao-seedance-2-0-260128')
  assert.deepEqual(inferVideoOptions('15s 4K', ark), { duration: 15, resolution: '4k' })
  assert.throws(() => inferVideoOptions('30 秒', ark), /30.*15/)
  assert.deepEqual(inferVideoOptions('最长时长、最高分辨率', spec('kling', 'kling-4.0')), { duration: 30, resolution: '4k' })
  assert.deepEqual(inferVideoOptions('最长时长、最高分辨率', spec('kling', 'kling-2.6')), { duration: 10, resolution: '1080p' })
  assert.deepEqual(inferVideoOptions('第2秒转身，最后3秒定格，24 shots，480 pixels', wan), {})
  assert.deepEqual(inferVideoOptions('第 2 秒转身，0 - 5 秒定格', wan), {})
  assert.deepEqual(inferVideoOptions('10 秒钟 480 p，前 3 秒向上，后 7 秒停留', wan), { duration: 10, resolution: '480P' })
  assert.deepEqual(inferVideoOptions('上次5秒720P，这次改为10秒480P', wan), { duration: 10, resolution: '480P' })
  assert.deepEqual(inferVideoOptions('时长十秒，分辨率480P', wan), { duration: 10, resolution: '480P' })
  assert.deepEqual(inferVideoOptions('前5秒走动，后5秒停下，总时长10秒，480P', wan), { duration: 10, resolution: '480P' })
  assert.deepEqual(inferVideoOptions('按模型的最长生成时长和最高的分辨率生成视频', wan), { duration: 30, resolution: '1080P' })
  assert.deepEqual(inferVideoOptions('输出分辨率为480P，时长10秒。拍摄一块4K显示器。', wan), { duration: 10, resolution: '480P' })
  const zhipu = spec('zhipu-video', 'cogvideox-3')
  assert.deepEqual(inferVideoOptions('10秒 1080P', zhipu), { duration: 10, size: '1920x1080' })
  assert.deepEqual(inferVideoOptions('最高分辨率', zhipu), { size: '3840x2160' })
  assert.throws(() => inferVideoOptions('10秒 480P', zhipu), /480P.*1280x720/)
  assert.throws(() => inferVideoOptions('10秒', spec('zhipu-video', 'cogvideox-2')), /时长/)
  assert.deepEqual(inferVideoOptions('最长时长、最高分辨率', spec('seedance-ark', 'doubao-seedance-2-5-260628')), { duration: 30, resolution: '4k' })
  assert.deepEqual(inferVideoOptions('最长时长、最高分辨率', spec('minimax-video', 'MiniMax-H3')), { duration: 15, resolution: '2K' })
  assert.deepEqual(inferVideoOptions('最长时长、最高分辨率', spec('minimax-video-fast', 'MiniMax-H3-Lite')), { duration: 15, resolution: '768P' })
})

test('native video adapters send the selected model values in the actual JSON body', async () => {
  const maximum = '最长时长、最高分辨率'
  for (const [providerId, model, instruction, duration, resolution] of [
    ['dashscope-wan3', 'wan3.0-video', '10秒、480P', 10, '480P'],
    ['dashscope-video', 'wan2.7-t2v', maximum, 15, '1080P'],
    ['seedance-ark', 'doubao-seedance-2-0-260128', maximum, 15, '4k'],
    ['seedance-ark', 'doubao-seedance-2-5-260628', maximum, 30, '4k'],
    ['kling', 'kling-2.6', maximum, 10, '1080p'],
    ['kling', 'kling-4.0', maximum, 30, '4k'],
    ['minimax-video-fast', 'MiniMax-H3-Lite', '10秒、480P', 10, '480P'],
    ['zhipu-video', 'cogvideox-3', maximum, 10, '3840x2160'],
  ]) {
    const { autoSpec, optionSpec } = mediaModelOptions({ protocol: providerId }, model)
    const options = inferVideoOptions(instruction, autoSpec)
    const calls = []
    await assert.rejects(generateMedia({
      providerId, model, options, optionSpec, baseUrl: 'https://fixture.invalid/v1', prompt: 'clip', apiKey: 'fixture',
      fetch: async (_, init) => {
        calls.push(JSON.parse(init.body))
        return Response.json({}, { status: 400 })
      },
    }), /HTTP 400/)
    assert.equal(calls.length, 1)
    const body = calls[0].parameters ?? calls[0].settings ?? calls[0]
    assert.deepEqual([body.duration, body.resolution ?? body.size], [duration, resolution], model)
  }
})

async function videoTool({ optionSpec, saved, auto = false, stream, upstreamMaximum, rejection } = {}) {
  const directory = await scratch()
  const model = 'catalog/future-video'
  const protocol = 'vllm-omni-video'
  const dsh = {
    list: async () => [{ id: 'gateway', models: [{ id: model, protocol, ...(optionSpec ? { optionSpec } : {}) }] }],
    resolve: async () => ({ protocol, baseUrl: 'https://fixture.invalid/v1', apiKey: 'fixture', optionSpec, upstreamMaximum }),
  }
  const provider = { id: 'video', name: 'Video', protocol, models: [model], dshProvider: 'gateway' }
  if (saved) provider.modelOptions = { [model]: { options: saved } }
  const host = { directory, dsh, credentials: () => ({}), log() {} }
  await createMediaConfigStore(host).save('video', {
    active: { providerId: provider.id, model: auto ? 'auto' : model }, providers: [provider],
  })
  const listeners = [], tools = new Map(), calls = []
  const ctx = { effect() {}, on(name, listener) { if (name === 'session/event') listeners.push(listener) },
    get: name => name === 'subprocess' && stream ? {
      resolveExecutable: async () => 'fixture-probe',
      spawn: () => ({ done: Promise.resolve({ exitCode: 0 }), stderr: [],
        stdout: [Buffer.from(JSON.stringify({ streams: [stream], format: { duration: 10 } }))] }),
    } : undefined }
  const session = {}
  let concluded = false
  installMediaPlugin(ctx, {
    ...host, active: () => true, settingsMemory: createSettingsMemory(ctx), register: tool => tools.set(tool.name, tool),
    proactiveRead: () => false, invocationKey: () => '', cwd: () => directory, makeSignal: () => AbortSignal.timeout(3000),
    authorizeOutput: stream || rejection ? createOutputAuthorization(ctx) : () => ({ submit: work => work() }),
    present() {},
    async fetch(url, init) {
      if (String(url).endsWith('/job/content') && stream) {
        return new Response(Buffer.from('000000186674797069736f6d0000020069736f6d', 'hex'), { headers: { 'content-type': 'video/mp4' } })
      }
      assert.equal(new URL(url).pathname, '/v1/videos')
      calls.push(Object.fromEntries(init.body))
      if (stream) return Response.json({ id: 'job', status: 'completed' })
      return Response.json({ error: { message: rejection ?? 'test stop' } }, { status: 400 })
    },
  })
  return {
    calls,
    get concluded() { return concluded },
    render: result => tools.get('mo_video_generate').output.render({}, result),
    message(text) {
      for (const listener of listeners) listener(session, { type: 'turn/start' })
      for (const listener of listeners) listener(session, { type: 'user/message',
        data: { source: { kind: 'user' }, content: [{ type: 'text', text }] } })
    },
    settings: async () => (await tools.get('mo_media_settings').execute({ kind: 'video', model, refresh: true }, {})).video,
    async run(prompt, options) {
      const exec = { agent: { session }, toolSet: {}, concludeTurn: () => { concluded = true } }
      await tools.get('mo_media_settings').execute({ kind: 'video', refresh: true }, exec)
      return tools.get('mo_video_generate').execute({ model, prompt, options, output_count: 1, output_index: 1 },
        { ...exec, toolSet: {} })
    },
  }
}

test('an unsupported user specification stops retries until the user changes it', async () => {
  const optionSpec = { duration: { type: 'number', choices: [5, 10], default: 5 }, resolution: { type: 'string', choices: ['480P', '720P'], default: '720P' } }
  const tool = await videoTool({ optionSpec, rejection: '模型 future-video 不支持分辨率 480P，支持 720P、1080P' })
  tool.message('生成10秒 480P')
  await assert.rejects(tool.run('clip'), error => /不支持分辨率/.test(error.message) && !/还可重试/.test(error.message))
  await assert.rejects(tool.run('clip', { resolution: '720P' }), /确认/)
  assert.equal(tool.calls.length, 1)
  tool.message('改为10秒720P')
  await assert.rejects(tool.run('clip'), /不支持分辨率/)
  assert.equal(tool.calls[1].resolution, '720P')
  const other = await videoTool({ rejection: 'invalid prompt' })
  other.message('场景')
  await assert.rejects(other.run('clip'), /还可重试/)
})

test('completed video metadata reports a format mismatch and prevents paid resubmission', async () => {
  const optionSpec = { duration: { type: 'number', choices: [5, 10], default: 5 }, resolution: { type: 'string', choices: ['480P', '720P'], default: '720P' } }
  const tool = await videoTool({ optionSpec, stream: { duration: '5.038', width: 1280, height: 720 } })
  tool.message('10秒 480P')
  const result = await tool.run('clip')
  assert.ok(result.path.endsWith('.mp4'))
  assert.match(result.note, /10.*5\.04/)
  assert.match(result.note, /480P.*1280.720/)
  assert.match(tool.render(result)[0].text, /不符/)
  assert.equal(tool.concluded, false)
  await assert.rejects(tool.run('clip'), /不能重复/)
  assert.equal(tool.calls.length, 1)
  const ok = await videoTool({ optionSpec, stream: { duration: '10.033', width: 480, height: 854 } })
  ok.message('10秒 480P')
  const success = await ok.run('clip')
  assert.equal(success.note, undefined)
  assert.equal(ok.concluded, true)
})

test('legacy DSH selection and a gateway without metadata reject unverified parameters', async () => {
  const tool = await videoTool()
  const settings = await tool.settings()
  assert.deepEqual(settings, JSON.parse(JSON.stringify(settings)), 'DSH tool results must be lossless JSON')
  tool.message('再生成一版10秒钟的480P的')
  await assert.rejects(tool.run('cat'), /没有提供可设置的时长/)
  assert.equal(tool.calls.length, 0)
  tool.message('请重新生成')
  await assert.rejects(tool.run('cat'), /test stop/)
  assert.deepEqual(tool.calls[0], { model: 'catalog/future-video', prompt: 'cat' })
  tool.message('最长时长、最高分辨率')
  await assert.rejects(tool.run('clip'), /没有提供可设置的时长/)
  assert.equal(tool.calls.length, 1)
})

test('the actual generation tool uses live model metadata, ahead of saved defaults, including Auto', async () => {
  const optionSpec = {
    duration: { type: 'number', choices: [5, 10, 42], default: 5 },
    resolution: { type: 'string', choices: ['480P', '720P', '1440P'], default: '720P' },
  }
  for (const auto of [false, true]) {
    const tool = await videoTool({ optionSpec, auto, saved: { duration: 5, resolution: '720P' } })
    const settings = await tool.settings()
    assert.deepEqual(settings, JSON.parse(JSON.stringify(settings)))
    assert.deepEqual(settings.options.duration.choices, [5, 10, 42])
    await assert.rejects(tool.run('10 秒 480p'), /test stop/)
    assert.equal(tool.calls[0].duration, '10')
    assert.equal(tool.calls[0].resolution, '480P')
    await assert.rejects(tool.run('cat', { duration: 42, resolution: '1440P' }), /test stop/)
    assert.equal(tool.calls[1].duration, '42')
    assert.equal(tool.calls[1].resolution, '1440P')
    await assert.rejects(tool.run('43秒视频'), /43.*42/)
    assert.equal(tool.calls.length, 2)
    await assert.rejects(tool.run('cat', { duration: 10, resolution: '480p' }), /test stop/)
    assert.equal(tool.calls[2].resolution, '480P')
    tool.message('请生成10秒、480P分辨率的视频')
    await assert.rejects(tool.run('short 5-second 720p scene', { duration: 4, resolution: '1080P' }), /test stop/)
    assert.equal(tool.calls[3].duration, '10')
    assert.equal(tool.calls[3].resolution, '480P')
    tool.message('请生成最长时长、最高分辨率的视频')
    await assert.rejects(tool.run('cat'), /test stop/)
    assert.equal(tool.calls[4].duration, '42')
    assert.equal(tool.calls[4].resolution, '1440P')
    tool.message('请生成20秒视频')
    await assert.rejects(tool.run('cat', { duration: 5 }), /20.*42/)
    assert.equal(tool.calls.length, 5)
  }
})
