import './isolated-home.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { mountAnything } from '../src/anything/lib/index.js'
import { liveConfig } from '../src/config/domains.js'

test('Anything mounts private routes, services, skills and live tool switches', async () => {
  const routes = new Map(), services = new Map(), skills = new Map(), prompts = new Map()
  let registry, guard
  const ctx = {
    on() {}, get: key => services.get(key),
    effect: setup => setup(), inject: (_, setup) => setup(ctx),
    provide: (key, value) => services.set(key, value),
    skills: { register: skill => skills.set(skill.name, skill) },
    systemPrompt: { section: section => prompts.set(section.name, section) },
    webServer: { getOrigin: () => 'https://toolbox.example', register: route => routes.set(route.path, route) },
    tools: { include(value) { registry = value }, guard(value) { guard = value } },
  }
  const flags = {}
  const groups = {
    anythingImage: ['mo_image_settings', 'mo_image_generate', 'mo_image_edit'],
    anythingAudio: ['mo_audio_generate', 'mo_audio_edit'],
    anythingVideo: ['mo_video_generate', 'mo_video_edit'],
    anythingAudioRead: ['mo_audio_read'], anythingVideoRead: ['mo_video_read'],
  }
  const tools = Object.fromEntries(Object.keys(groups).map(key => [key, { get: () => flags[key] }]))
  for (const key of ['mediaScopeMode', 'mediaToolScopeEnabled', 'mediaPromptScopeEnabled']) tools[key] = { get: () => flags[key] }
  mountAnything(ctx, liveConfig({ tools }))
  assert.ok(services.get('moImageStatus').describe())
  assert.ok(services.has('moAnythingMedia'))
  assert.equal(skills.size, 8)
  assert.ok(guard({ name: 'write', arguments: { file_path: 'mo-image/config.json' } }))
  assert.equal(routes.has('/api/mo-image/update'), false)
  for (const path of ['/api/mo-image/config', '/api/mo-anything/config', '/api/mo-image/dsh-models']) {
    const route = routes.get(path)
    assert.equal(route.auth, 'required')
    for (const [peer, expected] of [[null, 401], [{ principal: { kind: 'guest' } }, 403]]) {
      let status
      await route.handler({ method: 'GET' }, { writeHead(code) { status = code }, end() {} }, peer)
      assert.equal(status, expected)
    }
    for (const [origin, expected] of [['https://other.example', 403], ['https://toolbox.example', path.endsWith('dsh-models') ? 400 : 200]]) {
      let status
      await route.handler({ method: 'GET', url: path, headers: { host: 'toolbox.example', origin } },
        { writeHead(code) { status = code }, end() {} }, { principal: { kind: 'owner' } })
      assert.equal(status, expected)
    }
  }
  const initial = registry.getAll()
  assert.equal(initial.length, 10)
  flags.mediaToolScopeEnabled = true
  assert.deepEqual(registry.getAll().map(tool => tool.name).sort(), ['mo_audio_read', 'mo_video_read'])
  assert.equal(registry.get('mo_image_generate'), undefined)
  await assert.rejects(initial.find(tool => tool.name === 'mo_image_generate').execute({}), /disabled/)
  assert.ok(prompts.get('mo-anything:media-on-demand').text({}))
  flags.mediaPromptScopeEnabled = true
  for (const prompt of prompts.values()) assert.equal(prompt.text({}), '')
  flags.mediaScopeMode = 'media'
  assert.deepEqual(registry.getAll(), initial)
  assert.ok(prompts.get('mo-anything:media-on-demand').text({}))
  for (const [key, names] of Object.entries(groups)) {
    flags[key] = false
    assert.deepEqual(registry.getAll(), initial.filter(tool => !names.includes(tool.name)))
    for (const name of names) {
      assert.equal(registry.get(name), undefined)
      await assert.rejects(initial.find(tool => tool.name === name).execute({}), /disabled/)
    }
    flags[key] = true
    assert.equal(registry.get(names[0]), initial.find(tool => tool.name === names[0]))
  }
  flags.anythingAudio = false
  await assert.rejects(registry.get('mo_media_settings').execute({ kind: 'audio' }), /disabled/)
  for (const key of Object.keys(groups)) flags[key] = false
  assert.deepEqual(registry.getAll(), [])
  for (const prompt of prompts.values()) assert.equal(prompt.text({}), '')
})
