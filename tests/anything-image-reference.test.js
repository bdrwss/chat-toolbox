import './isolated-home.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { TINY_PNG_BASE64 } from '../src/media/providers/tiny-png.js'
import { pollRequestHeaders, requestProvider } from '../src/anything/lib/request-auth.js'
import { callImageApi } from '../src/anything/lib/index.js'
import { resolveAdapter } from '../src/anything/lib/adapters.js'
import { createConfigStore, publicConfig, readConfig, resolveProviderCredential, saveConfigWithCredentials } from '../src/anything/lib/config-store.js'

const model = 'codex/gpt-image-2'
const binding = { id: 'bound', name: 'DSH', protocol: 'openai-images', models: [model], dshProvider: 'host' }

test('image bindings persist only a reference and resolve the host credential per actual request', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'bound-image-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const configFile = join(directory, 'image.json')
  const baseUrl = 'http://127.0.0.1:5678/v1'
  let resolves = 0, writes = 0
  const discoveries = []
  const dsh = {
    list: async (kind, id) => {
      discoveries.push([kind, id])
      return [{ id: 'host', models: [{ id: model, protocol: binding.protocol }] }]
    },
    resolve: async (...args) => {
      assert.deepEqual(args, ['image', 'host', model])
      return { baseUrl, protocol: binding.protocol, apiKey: `fixture-${++resolves}` }
    },
  }
  const open = () => createConfigStore({ configFile, dsh, ensureDirs() {}, logHost() {},
    credentialsAccessor: () => ({ describe() {}, set() { writes++ }, unset() { writes++ } }),
  })
  const save = provider => saveConfigWithCredentials(open(), { providers: [provider], active: { providerId: 'bound', model } })
  await assert.rejects(save({ ...binding, models: ['unavailable'] }))
  await save({ ...binding, names: { [model]: 'GPT Image', unrelated: 'ignored' } })
  const store = open(), restored = await readConfig(store)
  const [provider] = restored.providers
  assert.deepEqual(provider.names, { [model]: 'GPT Image' })
  await save((await publicConfig(store, restored)).providers[0])
  await save(binding)
  assert.deepEqual((await readConfig(open())).providers[0].names, provider.names)
  assert.deepEqual(discoveries, [['image', 'host'], ['image', 'host']])
  assert.equal(provider.dshProvider, 'host')
  assert.deepEqual(restored.active, { providerId: 'bound', model })
  for (const patch of [{ baseUrl: 'https://example.invalid' }, { operations: {} }, { modelOptions: {} }, { key: 'test' }, { auth: {} }, { adapter: 'custom' }, { dshProvider: 'changed' }]) {
    await assert.rejects(save({ ...provider, ...patch }))
  }
  await assert.rejects(resolveProviderCredential(store, provider))
  await assert.rejects(resolveProviderCredential(store, provider, 'unknown'))
  assert.equal(resolves, 0)
  const original = globalThis.fetch
  t.after(() => { globalThis.fetch = original })
  const calls = []
  globalThis.fetch = async (url, init) => {
    calls.push([String(url), new Headers(init.headers).get('authorization'), JSON.parse(init.body).model])
    return Response.json({ data: [{ b64_json: TINY_PNG_BASE64 }] })
  }
  for (let i = 1; i <= 2; i++) {
    const target = await resolveProviderCredential(store, provider, model)
    const other = 'https://example.invalid'
    assert.throws(() => requestProvider(other, {}, target, {}), /destination/)
    assert.deepEqual(pollRequestHeaders({ operationOrigin: other }, target, other), {})
    await callImageApi('generate', resolveAdapter(target, model), target, {
      model, prompt: 'test', fitted: { size: '1024x1024', width: 1024, height: 1024 },
    }, AbortSignal.timeout(3000))
    assert.deepEqual(calls[i - 1], [`${baseUrl}/images/generations`, `Bearer fixture-${i}`, model])
  }
  for (const value of [await readFile(configFile, 'utf8'), JSON.stringify(await publicConfig(store, restored))]) {
    assert.doesNotMatch(value, /fixture-|127\.0\.0\.1|apiKeyEnv/)
  }
  await saveConfigWithCredentials(store, { providers: [] })
  assert.equal(writes, 0)
})
