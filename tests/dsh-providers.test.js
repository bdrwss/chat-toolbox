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
  assert.deepEqual(await get(), { protocol: 'openai-images', apiKey: 'rotated', baseUrl: 'https://changed.example/v2', name: 'one' })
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
  assert.deepEqual(group.models, [{ id: 'org/gpt-image-2', name: 'Studio', protocol: 'openai-images' }])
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
    { id: 'mcloud/Seedance-2.0', kind: 'video' }, { id: 'example/voice', kind: 'speech' },
  ] })
  assert.deepEqual((await dsh.list('image'))[0].models, [])
  const images = await dsh.list('image', 'one', true)
  assert.deepEqual(images[0].models, [{ id: 'codex/gpt-image-2', name: 'GPT Image', protocol: 'openai-images' }])
  assert.equal((await dsh.list('audio', 'one', true))[0].models[0].id, 'example/voice')
  models.push('codex/gpt-image-2')
  assert.equal((await dsh.list('image'))[0].models.length, 1)
  globalThis.fetch = async () => new Response(null, { status: 404 })
  assert.equal((await dsh.list('image'))[0].models.length, 1)
  await assert.rejects(dsh.resolve('video', 'one', 'mcloud/Seedance-2.0'))
})

test('native provider maps its compatible chat endpoint to the same-origin media protocol', async () => {
  const { dsh, profiles, models } = fixture()
  profiles.one.baseURL = 'https://dashscope.aliyuncs.com/compatible-mode/v1'
  models.push('qwen3-tts-flash', 'wan2.7-t2v', 'qwen-image-3.0')
  for (const [kind, model, protocol] of [['audio', 'qwen3-tts-flash', 'bailian-tts'], ['video', 'wan2.7-t2v', 'dashscope-video'], ['image', 'qwen-image-3.0', 'dashscope-qwen-image']]) {
    const result = await dsh.resolve(kind, 'one', model)
    assert.equal(result.protocol, protocol)
    assert.equal(new URL(result.baseUrl).origin, 'https://dashscope.aliyuncs.com')
  }
  profiles.one.baseURL = 'http://unsafe.example/v1'
  await assert.rejects(dsh.resolve('image', 'one', 'gpt-image-1'))
})
