import './isolated-home.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createMediaConfigStore, mediaModelOptions } from '../src/anything/lib/media-config.js'
import { generateMedia } from '../src/anything/lib/media-providers.js'

async function fixture(t, kind) {
  const directory = await mkdtemp(join(tmpdir(), 'media-ref-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const model = kind === 'audio' ? 'tts-1' : 'sora-2'
  const protocol = kind === 'audio' ? 'openai-compatible-speech' : 'vllm-omni-video'
  const provider = { id: 'binding', name: 'Fixture', dshProvider: 'host', protocol, models: [model], baseUrl: 'https://dsh.invalid/v1' }
  const config = { active: { providerId: provider.id, model }, providers: [provider] }
  const source = { protocol, baseUrl: 'https://fixture.invalid/v1', apiKey: 'fixture-one' }
  let credentialOps = 0
  const dsh = {
    discoveries: [],
    list: async (type, id) => {
      dsh.discoveries.push([type, id])
      return [{ id: 'host', name: 'Fixture', models: [{ id: model, protocol }] }]
    },
    resolve: async (type, id, requested) => {
      assert.deepEqual([type, id, requested], [kind, 'host', model])
      return source
    },
  }
  const open = () => createMediaConfigStore({ directory, dsh, log: () => {}, credentials: () => new Proxy({}, {
    get: () => () => { credentialOps++ },
  }) })
  t.after(() => assert.equal(credentialOps, 0))
  return { open, config, source, dsh, disk: () => readFile(join(directory, 'config.json'), 'utf8') }
}

for (const kind of ['audio', 'video']) {
  test(`DSH ${kind} reloads host credentials for the selected model and keeps them off disk`, async t => {
    const { open, config, source, disk, dsh } = await fixture(t, kind)
    config.providers[0].names = { [config.active.model]: 'Media model' }
    const view = await open().save(kind, config)
    const store = open()
    assert.deepEqual((await store.selection(kind)).provider.names, config.providers[0].names)
    await store.save(kind, view[kind])
    await store.save(kind, { ...config, providers: [{ ...config.providers[0], names: undefined }] })
    assert.deepEqual((await open().selection(kind)).provider.names, config.providers[0].names)
    assert.deepEqual(dsh.discoveries, [[kind, 'host']])
    assert.equal((await store.selection(kind)).apiKey, 'fixture-one')
    source.apiKey = 'fixture-two'
    source.baseUrl = 'https://second.invalid/v1'
    const { provider, model, apiKey } = await store.selection(kind)
    for (const data of [JSON.stringify(view), JSON.stringify(await store.catalog()), await disk()]) {
      assert.doesNotMatch(data, /fixture-one|fixture-two|invalid|keyRef|apiKey/)
    }
    const calls = []
    await generateMedia({ providerId: provider.protocol, model, apiKey, baseUrl: provider.baseUrl, prompt: 'test', options: {},
      fetch: async (url, init) => {
        calls.push({ url: String(url), headers: new Headers(init.headers), body: init.body })
        if (kind === 'audio') return new Response('ID3fixture', { headers: { 'content-type': 'audio/mpeg' } })
        if (init.method === 'POST') return Response.json({ id: 'job', status: 'completed' })
        return new Response(Buffer.from('000000186674797069736f6d0000020069736f6d', 'hex'), { headers: { 'content-type': 'video/mp4' } })
      },
    })
    assert.equal(calls[0].headers.get('authorization'), 'Bearer fixture-two')
    if (kind === 'audio') {
      assert.equal(calls[0].url, `${source.baseUrl}/audio/speech`)
      assert.equal(JSON.parse(calls[0].body).model, model)
    } else {
      assert.deepEqual(calls.map(call => call.url), [`${source.baseUrl}/videos`, `${source.baseUrl}/videos/job/content`])
      assert.deepEqual(Object.fromEntries(calls[0].body), { model, prompt: 'test' })
    }
    await store.save(kind, { ...config, active: { ...config.active, model: 'auto' } })
    assert.equal((await store.selection(kind)).apiKey, undefined)
    assert.equal((await store.selectModel(kind, provider.id, model)).apiKey, 'fixture-two')
    source.apiKey = ''
    assert.ok((await store.selectModel(kind, provider.id, model)).issue)
    source.baseUrl = 'http://[::1]:2222/v1'
    assert.equal((await store.selectModel(kind, provider.id, model)).apiKey, '')
    dsh.resolve = async () => { throw new Error('fixture-two') }
    assert.match((await store.selectModel(kind, provider.id, model)).issue, /^DSH media provider/)
    await store.save(kind, { providers: [] })
  })
}

test('video polling accepts Magpie job IDs but rejects path injection before polling', async () => {
  const run = async (id, calls) => generateMedia({
    providerId: 'vllm-omni-video', model: 'wan3.0-video', baseUrl: 'https://fixture.invalid/v1',
    prompt: 'test', options: {}, pollIntervalMs: 1, fetch: async (url, init) => {
      calls.push(new URL(url).pathname)
      if (init.method === 'POST') return Response.json({ id, status: 'queued' })
      if (!String(url).endsWith('/content')) return Response.json({ id, status: 'completed' })
      return new Response(Buffer.from('000000186674797069736f6d0000020069736f6d', 'hex'), { headers: { 'content-type': 'video/mp4' } })
    },
  })
  const id = 'video_mcloud.YWJjZA.1797576116.abc123'
  const calls = []
  await run(id, calls)
  assert.deepEqual(calls, ['/v1/videos', `/v1/videos/${id}`, `/v1/videos/${id}/content`])
  for (const invalid of ['..', `${id}/../other`, `${id}?key`, `${id}%2f`, 'video_x..123.y']) {
    const rejected = []
    await assert.rejects(run(invalid, rejected), /Invalid or missing video job ID/)
    assert.equal(rejected.length, 1)
  }
})

test('DSH bindings reject endpoint, protocol, template, credential and model overrides including catalog probes', async t => {
  const { open, config } = await fixture(t, 'audio')
  const store = open()
  const [provider] = config.providers
  const put = patch => store.save('audio', { ...config, providers: [{ ...provider, ...patch }] })
  await assert.rejects(put({ models: ['unknown'] }))
  await put({})
  for (const patch of [{ baseUrl: 'https://other.invalid' }, { protocol: 'custom-audio' }, { dshProvider: 'other' },
    { request: {} }, { modelOptions: { 'tts-1': { request: {} } } }, { keyRef: 'x' }, { auth: {} }, { apiKey: 'x' }, { modelsPath: '/other' }]) {
    await assert.rejects(put(patch))
  }
  await assert.rejects(store.connection('audio', provider))
  const { dshProvider, ...unbound } = provider
  assert.equal(dshProvider, 'host')
  await assert.rejects(store.connection('audio', unbound))
  await assert.rejects(store.save('audio', { ...config, providers: [unbound] }))
})

test('DSH video capability metadata reaches the v1 videos request', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'media-capability-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const optionSpec = {
    duration: { type: 'number', default: 5, choices: [5, 10, 15] },
    resolution: { type: 'string', default: '720P', choices: ['480P', '720P'] },
  }
  const dsh = {
    list: async () => [{ id: 'host', name: 'Fixture', models: [{ id: 'wan3.0-video', protocol: 'vllm-omni-video', optionSpec }] }],
    resolve: async () => ({ protocol: 'vllm-omni-video', baseUrl: 'https://fixture.invalid/v1', apiKey: 'fixture', optionSpec }),
  }
  const store = createMediaConfigStore({ directory, dsh, log: () => {}, credentials: () => ({ resolve: async () => ({ value: 'fixture' }) }) })
  await store.save('video', {
    active: { providerId: 'binding', model: 'wan3.0-video' },
    providers: [{ id: 'binding', name: 'Fixture', dshProvider: 'host', protocol: 'vllm-omni-video',
      baseUrl: 'https://dsh.invalid/v1', models: ['wan3.0-video'] }],
  })
  const config = (await store.get()).video
  assert.deepEqual(config.providers[0].modelOptions['wan3.0-video'].optionSpec.duration.choices, [5, 10, 15])
  config.providers[0].modelOptions = { 'wan3.0-video': { optionSpec: { duration: { type: 'number', choices: [300] } } } }
  await store.save('video', config)
  assert.deepEqual((await store.get()).video.providers[0].modelOptions['wan3.0-video'].optionSpec.duration.choices, [5, 10, 15])
  optionSpec.duration.choices = [10, 20]
  optionSpec.duration.default = 20
  const selected = await store.selection('video')
  const resolved = mediaModelOptions(selected.provider, selected.model)
  assert.deepEqual(resolved.optionSpec.duration.choices, [10, 20])
  const calls = []
  await generateMedia({ providerId: selected.provider.protocol, model: selected.model, baseUrl: selected.provider.baseUrl,
    apiKey: selected.apiKey, prompt: 'cat', optionSpec: resolved.optionSpec, options: { duration: 10, resolution: '480P' }, pollIntervalMs: 1,
    fetch: async (url, init) => {
      calls.push({ url: String(url), body: init.body })
      if (init.method === 'POST') return Response.json({ id: 'job', status: 'completed' })
      return new Response(Buffer.from('000000186674797069736f6d0000020069736f6d', 'hex'), { headers: { 'content-type': 'video/mp4' } })
    },
  })
  assert.deepEqual(Object.fromEntries(calls[0].body), {
    model: 'wan3.0-video', prompt: 'cat', duration: '10', resolution: '480P',
  })
})
