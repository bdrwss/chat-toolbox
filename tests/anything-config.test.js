import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createMediaConfigStore } from '../src/anything/lib/media-config.js'
import { generateMedia } from '../src/anything/lib/media-providers.js'
import { createConfigStore, readConfig, saveConfigWithCredentials, publicConfig, resolveProviderCredential } from '../src/anything/lib/config-store.js'

async function fixture(t) {
  const directory = await mkdtemp(join(tmpdir(), 'toolbox-models-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const keys = new Map()
  const credentials = () => ({
    set: (id, value) => keys.set(id, value), unset: id => keys.delete(id),
    describe: id => ({ configured: keys.has(id) }), resolve: id => ({ value: keys.get(id) }),
  })
  const configFile = join(directory, 'image.json')
  const log = () => {}
  return {
    media: (access = credentials) => createMediaConfigStore({ directory, credentials: access, log }),
    image: () => createConfigStore({ configFile, credentialsAccessor: credentials, ensureDirs: log, logHost: log }),
    disk: (name) => readFile(join(directory, name), 'utf8'),
  }
}

const baseUrl = 'https://example.invalid/v1'
const draft = (protocol, model) => ({
  active: { providerId: 'fixture', model }, outputLimit: false,
  providers: [{ id: 'fixture', name: 'Fixture', protocol, baseUrl, models: [model], apiKey: 'fixture-secret' }],
})

test('media model settings survive a failed credential write, retry, restart and request', async t => {
  const { media, disk } = await fixture(t)
  const audio = draft('openai-compatible-speech', 'test-speech')
  audio.providers[0].options = { voice: 'echo', format: 'mp3' }
  const video = draft('runway', 'gen4.5')
  await assert.rejects(media(() => undefined).save('audio', audio), { status: 503 })
  const store = media()
  await store.save('audio', audio)
  const view = await store.save('video', video)
  assert.ok(!JSON.stringify(view).includes('fixture-secret'))
  assert.ok(!(await disk('config.json')).includes('fixture-secret'))
  const restarted = media()
  const selected = await restarted.selection('video')
  assert.equal(selected.model, video.active.model)
  assert.equal(selected.outputLimit, false)
  const { provider, apiKey, model } = await restarted.selection('audio')
  let request
  await generateMedia({ ...provider, providerId: provider.protocol, apiKey, model, prompt: 'test',
    fetch: async (url, init) => {
      request = { url: String(url), body: JSON.parse(init.body), headers: new Headers(init.headers) }
      return new Response(Buffer.from('ID3fixture'), { headers: { 'Content-Type': 'audio/mpeg' } })
    },
  })
  assert.equal(request.url, `${baseUrl}/audio/speech`)
  assert.equal(request.body.model, 'test-speech')
  assert.equal(request.body.voice, 'echo')
  assert.equal(request.headers.get('authorization'), 'Bearer fixture-secret')
})

test('image settings restore selected model and size without publishing keys', async t => {
  const { image, disk } = await fixture(t)
  const input = draft('openai-images', 'gpt-image-1')
  input.providers[0].key = input.providers[0].apiKey
  delete input.providers[0].apiKey
  input.defaults = { width: 1536, height: 1024 }
  await saveConfigWithCredentials(image(), input)
  const store = image()
  const config = await readConfig(store)
  assert.deepEqual(config.active, input.active)
  assert.equal(config.defaults.width, 1536)
  assert.ok(!(await disk('image.json')).includes('fixture-secret'))
  assert.ok(!JSON.stringify(await publicConfig(store, config)).includes('fixture-secret'))
  assert.ok(await resolveProviderCredential(store, config.providers[0]))
})
