import test from 'node:test'
import assert from 'node:assert/strict'
import { createDshProviders } from '../src/anything/lib/dsh-providers.js'

function fixture() {
  const profiles = {
    one: { baseURL: 'https://one.example/v1', apiKeyEnv: 'FIRST' },
    two: { baseURL: 'https://two.example/v1', apiKeyEnv: 'SECOND' },
  }
  const keys = { FIRST: 'first-fixture', SECOND: 'second-fixture' }
  const models = ['vision-chat', 'gpt-image-1', 'tts-1', 'sora-2']
  const services = {
    settings: { describe: () => [{ ns: 'llm', value: { providers: profiles } }] },
    credentials: { resolve: ref => ({ value: keys[ref] }) },
    llm: {
      listConfigurableProviders: () => Object.keys(profiles).map(provider => ({ provider, settingsNs: 'llm', settingsPath: ['providers', provider] })),
      listProviders: () => Object.keys(profiles).map(id => ({ id, name: id })),
      listModels: () => models.map(id => ({ id, inputModalities: ['text', 'image'] })),
    },
  }
  const config = {}
  return { profiles, keys, models, config, services, dsh: createDshProviders({ get: key => services[key] }, config) }
}

test('DSH only exposes media models, resolves current endpoint and key, and fails closed', async () => {
  const { dsh, profiles, keys, models, config } = fixture()
  for (const [kind, model] of Object.entries({ image: 'gpt-image-1', audio: 'tts-1', video: 'sora-2' })) {
    const list = await dsh.list(kind)
    assert.deepEqual(list.map(p => p.models.map(m => m.id)), [[model], [model]])
    assert.doesNotMatch(JSON.stringify(list), /example|FIRST|SECOND|fixture/)
    assert.equal((await dsh.resolve(kind, 'two', model)).apiKey, keys.SECOND)
  }
  const get = () => dsh.resolve('image', 'one', 'gpt-image-1')
  profiles.one.baseURL = 'https://changed.example/v2/'
  keys.FIRST = 'rotated'
  const resolved = await get()
  assert.deepEqual({ ...resolved, optionSpec: undefined }, { protocol: 'openai-images', apiKey: 'rotated', baseUrl: 'https://changed.example/v2', name: 'one', optionSpec: undefined })
  assert.equal(resolved.optionSpec.size.default, '1024x1024')
  assert.deepEqual(resolved.optionSpec.quality.choices, ['low', 'medium', 'high', 'auto'])
  config.anythingDshProviders = false
  assert.deepEqual(await dsh.list('image'), [])
  await assert.rejects(get)
  config.anythingDshProviders = true
  delete keys.FIRST
  await assert.rejects(get, /凭据/)
  keys.FIRST = 'restored'
  models.splice(1, 1)
  await assert.rejects(get)
  models.push('gpt-image-1')
  delete profiles.one
  await assert.rejects(get)
})

test('remote-only image model uses native discovery and fresh credentials after restart', async () => {
  const { services, models, keys, dsh } = fixture()
  models.splice(1)
  const calls = []
  services.llm.discoverModels = async (ns, request) => {
    calls.push([ns, request.baseURL, request.apiKey])
    return [{ id: 'org/gpt-image-2', name: 'Studio' }, { id: 'vision-chat' }]
  }
  assert.equal((await dsh.list('image')).length, 2)
  assert.equal(calls.length, 0)
  const [group] = await dsh.list('image', 'two', true)
  assert.equal(group.models[0].id, 'org/gpt-image-2')
  assert.equal(group.models[0].optionSpec.size.default, '1024x1024')
  assert.deepEqual(group.models[0].optionSpec.quality.choices, ['low', 'medium', 'high', 'auto'])
  keys.SECOND = 'new-key'
  const restarted = createDshProviders({ get: key => services[key] }, {})
  const target = await restarted.resolve('image', 'two', group.models[0].id)
  assert.equal(target.apiKey, keys.SECOND)
  assert.deepEqual(calls, [['llm', 'https://two.example/v1', 'second-fixture'], ['llm', target.baseUrl, 'new-key']])
  services.llm.discoverModels = async () => { throw new Error('sensitive details') }
  await assert.rejects(dsh.list('image', 'two', true), /^Error: Model discovery failed$/)
})

test('Magpie supplements the chat catalog with typed models and preserves fallback on failure', async t => {
  const { dsh, profiles, models } = fixture()
  profiles.one.baseURL = 'http://127.0.0.1:3425/v1'
  models.splice(1)
  const original = globalThis.fetch
  t.after(() => { globalThis.fetch = original })
  globalThis.fetch = async () => Response.json({ data: [
    { id: 'codex/gpt-image-2', kind: 'image', display_name: 'GPT Image' },
    { id: 'mcloud/Seedance-2.0', kind: 'video', mediaOptions: {
      duration: { type: 'number', default: 5, choices: [5, 10, 15] },
      resolution: { type: 'string', default: '720P', choices: ['480P', '720P'] },
    } }, { id: 'example/voice', kind: 'speech' },
  ] })
  assert.deepEqual((await dsh.list('image'))[0].models, [])
  const images = await dsh.list('image', 'one', true)
  assert.equal(images[0].models[0].id, 'codex/gpt-image-2')
  assert.deepEqual(images[0].models[0].optionSpec.quality.choices, ['low', 'medium', 'high', 'auto'])
  assert.equal((await dsh.list('audio', 'one', true))[0].models[0].id, 'example/voice')
  assert.deepEqual((await dsh.list('video', 'one', true))[0].models[0].optionSpec.duration.choices, [5, 10, 15])
  assert.deepEqual((await dsh.list('video', 'one', true))[0].models[0].optionSpec.resolution.choices, ['480P', '720P'])
  assert.deepEqual((await dsh.resolve('video', 'one', 'mcloud/Seedance-2.0')).optionSpec.duration.choices, [5, 10, 15])
  globalThis.fetch = async () => Response.json({ data: [{ id: 'mcloud/future-clip', kind: 'video' }, { id: 'other/new', kind: 'video' }] })
  assert.equal((await dsh.resolve('video', 'one', 'mcloud/future-clip')).upstreamMaximum, undefined)
  assert.equal((await dsh.resolve('video', 'one', 'other/new')).upstreamMaximum, undefined)
  models.push('codex/gpt-image-2')
  assert.equal((await dsh.list('image'))[0].models.length, 1)
  globalThis.fetch = async () => new Response(null, { status: 404 })
  assert.equal((await dsh.list('image'))[0].models.length, 1)
  await assert.rejects(dsh.resolve('video', 'one', 'mcloud/Seedance-2.0'))
})

test('new video models keep their own capabilities and cannot inject extra request fields', async () => {
  const { dsh, services, profiles } = fixture()
  services.llm.listModels = () => [{ id: 'new-movie-v3', kind: 'video', mediaOptions: {
    duration: { type: 'number', min: 6, max: 61, default: 7, url: 'invalid' },
    resolution: { type: 'string', choices: ['480P', '4K', 'invalid'], default: '720P' },
    apiKey: { type: 'string', default: 'invalid' },
  } }]
  const { optionSpec } = await dsh.resolve('video', 'one', 'new-movie-v3')
  assert.equal(optionSpec.duration.max, 61)
  assert.equal(optionSpec.duration.default, 7)
  assert.deepEqual(optionSpec.resolution.choices, ['480P', '4K'])
  assert.equal(optionSpec.resolution.default, undefined)
  assert.doesNotMatch(JSON.stringify(optionSpec), /invalid|apiKey/)
  services.llm.listModels = () => [
    { id: 'future', kind: 'video', capabilities: { supportedDurations: [7, 10, 45], supportedResolutions: ['480p', '1440p'] } },
    { id: 'another', kind: 'video', mediaOptions: { duration: { min: 1, max: 75 }, resolution: { choices: ['8K'] } } },
  ]
  const future = (await dsh.resolve('video', 'one', 'future')).optionSpec
  assert.deepEqual(future.duration.choices, [7, 10, 45])
  assert.deepEqual(future.resolution.choices, ['480p', '1440p'])
  assert.deepEqual(future, JSON.parse(JSON.stringify(future)))
  const another = (await dsh.resolve('video', 'one', 'another')).optionSpec
  assert.equal(another.duration.max, 75)
  assert.deepEqual(another.resolution.choices, ['8K'])
  profiles.one.baseURL = 'https://dashscope.aliyuncs.com/compatible-mode/v1'
  await assert.rejects(dsh.resolve('video', 'one', 'future'))
})

test('video capability fields without bounded choices do not create editable guesses', async () => {
  const { dsh, services } = fixture()
  services.llm.listModels = () => [{ id: 'unbounded', kind: 'video', mediaOptions: {
    duration: { type: 'number', default: 5 },
    resolution: { type: 'string', default: '720P' },
  } }]
  const model = (await dsh.resolve('video', 'one', 'unbounded')).optionSpec
  assert.equal(model, undefined)
})

test('video discovery uses the source response modality instead of the model name', async () => {
  const { dsh, services } = fixture()
  services.llm.listModels = () => []
  services.llm.discoverModels = async () => [{
    id: 'provider/model-42', supported_endpoint_types: ['openai-video'], name: 'Motion 42',
    capabilities: { supportedDurations: [6, 10], supportedResolutions: ['480P', '720P'] },
  }]
  const [group] = await dsh.list('video', 'one', true)
  assert.equal(group.models[0].id, 'provider/model-42')
  assert.equal(group.models[0].protocol, 'vllm-omni-video')
  assert.deepEqual(group.models[0].optionSpec.duration.choices, [6, 10])
  assert.deepEqual(group.models[0].optionSpec.resolution.choices, ['480P', '720P'])
})

test('a selected video model from generic Host discovery does not need a video-shaped id', async () => {
  const { dsh, services } = fixture()
  services.llm.listModels = () => []
  services.llm.discoverModels = async () => [{ id: 'provider/production-42', name: 'Production 42' }]
  const resolved = await dsh.resolve('video', 'one', 'provider/production-42')
  assert.deepEqual(resolved, {
    name: 'one', protocol: 'vllm-omni-video', baseUrl: 'https://one.example/v1', apiKey: 'first-fixture',
  })
})

test('video capability metadata from listModels is retained when discovery has no metadata', async () => {
  const { dsh, services } = fixture()
  services.llm.listModels = () => [{ id: 'provider/model-42', outputModalities: ['video'], optionSpec: {
    duration: { type: 'number', choices: [5, 10] },
  } }]
  services.llm.discoverModels = async () => [{ id: 'provider/model-42', kind: 'video' }]
  const resolved = await dsh.resolve('video', 'one', 'provider/model-42')
  assert.deepEqual(resolved.optionSpec.duration.choices, [5, 10])
})

test('DSH video without capability metadata exposes no inferred model limits', async t => {
  const { dsh, profiles, models } = fixture()
  profiles.one.baseURL = 'http://127.0.0.1:3425/v1'
  models.splice(1)
  const original = globalThis.fetch
  t.after(() => { globalThis.fetch = original })
  globalThis.fetch = async () => Response.json({ data: [{
    id: 'mcloud/Seedance-2.0-Mini', kind: 'video'
  }] })
  const model = (await dsh.list('video', 'one', true))[0].models[0]
  assert.equal(model.optionSpec, undefined)
})

test('unknown DSH video does not expose unrestricted empty controls', async t => {
  const { dsh, profiles, models } = fixture()
  profiles.one.baseURL = 'http://127.0.0.1:3425/v1'
  models.splice(1)
  const original = globalThis.fetch
  t.after(() => { globalThis.fetch = original })
  globalThis.fetch = async () => Response.json({ data: [{ id: 'mcloud/future-video', kind: 'video' }] })
  const model = (await dsh.list('video', 'one', true))[0].models[0]
  assert.equal(model.optionSpec, undefined)
})

test('native provider maps its compatible chat endpoint to the same-origin media protocol', async () => {
  const { dsh, profiles, models } = fixture()
  profiles.one.baseURL = 'https://dashscope.aliyuncs.com/compatible-mode/v1'
  models.push('qwen3-tts-flash', 'wan2.7-t2v', 'wan3.0-video', 'qwen-image-3.0')
  for (const [kind, model, protocol] of [['audio', 'qwen3-tts-flash', 'bailian-tts'], ['video', 'wan2.7-t2v', 'dashscope-video'],
    ['video', 'wan3.0-video', 'dashscope-wan3'], ['image', 'qwen-image-3.0', 'dashscope-qwen-image']]) {
    const result = await dsh.resolve(kind, 'one', model)
    assert.equal(result.protocol, protocol)
    assert.equal(new URL(result.baseUrl).origin, 'https://dashscope.aliyuncs.com')
    if (model === 'wan3.0-video') {
      const listed = (await dsh.list(kind)).find(group => group.id === 'one').models.find(item => item.id === model)
      assert.deepEqual({ default: listed.optionSpec.duration.default, min: listed.optionSpec.duration.min, max: listed.optionSpec.duration.max }, { default: 5, min: 2, max: 30 })
      assert.deepEqual(listed.optionSpec.resolution.choices, ['720P', '480P', '1080P'])
      assert.deepEqual(listed.optionSpec.ratio.choices, ['adaptive', '16:9', '9:16', '1:1', '4:3', '3:4', '21:9'])
    }
  }
  profiles.one.baseURL = 'http://unsafe.example/v1'
  await assert.rejects(dsh.resolve('image', 'one', 'gpt-image-1'))
})
