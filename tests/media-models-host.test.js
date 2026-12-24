import test from 'node:test'
import assert from 'node:assert/strict'
import { discoverMediaModels, resolveMediaModel } from '../src/host/media-models.js'

function fixture(overrides = {}) {
  const calls = []
  const route = {
    provider: 'custom', settingsNs: 'custom', settingsPath: ['providers', 'custom'], declared: true,
  }
  const service = {
    assertSessionAccess(id) { assert.equal(id, 's') },
    config: { imageGenerationEnabled: true, videoGenerationEnabled: true, ...overrides.config },
    ctx: {
      agents: { get: () => ({ model: { current: () => ({ provider: 'custom', model: 'chat' }) } }) },
      agentDefaultModel: { currentSelection: () => ({ provider: 'fallback', model: 'chat' }) },
      llm: {
        listProviders: async () => [{ id: 'custom', name: 'Custom' }, { id: 'other', name: 'Other' }],
        listConfigurableProviders: () => [route],
        listModels: async id => {
          calls.push(['list', id])
          if (overrides.listError || (overrides.failOther && id === 'other')) throw new Error('private list failure')
          if (overrides.empty) return []
          if (id === 'other') return [
            { id: 'listed-image', name: 'Other same model', outputKind: 'image' },
            { id: 'other-image', name: 'Other image', outputKind: 'image' },
            { id: 'other-video', name: 'Other video', outputKind: 'video' },
          ]
          return [{ id: 'chat' }, { id: 'listed-image', outputKind: 'image', name: 'Listed image',
            optionSpec: { aspect: { choices: ['1:1'] } } }]
        },
        discoverModels: async (ns, request, signal) => {
          calls.push(['discover', ns, request, signal])
          if (overrides.empty) return []
          return [{ id: 'listed-video', outputModalities: ['video'] }, { id: 'discovered-image', output_modalities: ['image'] }]
        },
      },
      get(name) {
        if (name === 'settings') return { describe: () => [{ ns: 'custom', value: { providers: { custom: {
          baseURL: 'https://custom.invalid/v1', api: 'openai-completions', apiKeyEnv: 'CUSTOM_KEY', displayName: 'Custom',
        } } } }] }
        if (name === 'credentials') return { resolve: async ref => {
          calls.push(['credential', ref])
          return { value: 'secret-token' }
        } }
      },
    },
  }
  return { service, calls }
}

test('image and video discovery both aggregate all providers', async () => {
  const { service, calls } = fixture()
  const result = await discoverMediaModels(service, { sessionId: 's', kind: 'image' })
  assert.equal(result.scope, 'all')
  assert.equal(result.provider, undefined)
  assert.deepEqual(result.models.map(model => model.id), ['listed-image', 'discovered-image', 'listed-image', 'other-image'])
  assert.deepEqual(result.groups.map(group => [group.provider.id, group.models.map(model => model.id)]),
    [['custom', ['listed-image', 'discovered-image']], ['other', ['listed-image', 'other-image']]])
  assert.ok(result.groups.every(group => group.models.every(model => model.providerId === group.provider.id)))
  assert.deepEqual(result.models[0].optionSpec, { aspect: { choices: ['1:1'] } })
  assert.ok(calls.some(call => call[0] === 'list' && call[1] === 'custom'))
  assert.ok(calls.some(call => call[0] === 'list' && call[1] === 'other'))
  const discovery = calls.find(call => call[0] === 'discover')
  assert.equal(discovery[1], 'custom')
  assert.deepEqual(discovery[2], {
    provider: 'custom', baseURL: 'https://custom.invalid/v1', api: 'openai-completions', apiKey: 'secret-token',
  })
  assert.ok(discovery[3] instanceof AbortSignal)
  assert.ok(!JSON.stringify(result).includes('secret-token'))
  assert.ok(!JSON.stringify(result).includes('custom.invalid'))
  const video = await discoverMediaModels(service, { sessionId: 's', kind: 'video' })
  assert.equal(video.scope, 'all')
  assert.equal(video.provider, undefined)
  assert.deepEqual(video.groups.map(group => [group.provider.id, group.models.map(model => model.id)]),
    [['custom', ['listed-video']], ['other', ['other-video']]])
  assert.deepEqual(video.models.map(model => model.id), ['listed-video', 'other-video'])
})

test('image discovery keeps partial successes, empty catalogs and no selected chat provider', async () => {
  const partial = fixture({ failOther: true })
  const result = await discoverMediaModels(partial.service, { sessionId: 's', kind: 'image' })
  assert.deepEqual(result.groups.map(group => group.provider.id), ['custom'])
  assert.deepEqual(result.models.map(model => model.id), ['listed-image', 'discovered-image'])

  const empty = fixture({ empty: true })
  const emptyResult = await discoverMediaModels(empty.service, { sessionId: 's', kind: 'image' })
  assert.deepEqual(emptyResult, { scope: 'all', groups: [], models: [] })

  const noSelection = fixture()
  noSelection.service.ctx.agents.get = () => undefined
  noSelection.service.ctx.agentDefaultModel.currentSelection = () => undefined
  assert.equal((await discoverMediaModels(noSelection.service, { sessionId: 's', kind: 'image' })).scope, 'all')
  assert.equal((await discoverMediaModels(noSelection.service, { sessionId: 's', kind: 'video' })).scope, 'all')
})

test('one provider timeout does not discard another provider catalog', async t => {
  const { service } = fixture()
  const timeout = AbortSignal.timeout
  t.mock.method(AbortSignal, 'timeout', ms => timeout(ms === 2500 ? 1 : ms))
  service.ctx.llm.listModels = async id => id === 'other' ? [{ id: 'other-image', outputKind: 'image' }] : []
  service.ctx.llm.discoverModels = async () => new Promise(() => {})
  const result = await discoverMediaModels(service, { sessionId: 's', kind: 'image' })
  assert.deepEqual(result.groups.map(group => group.provider.id), ['other'])
  assert.deepEqual(result.models.map(model => model.id), ['other-image'])
})

test('catalog and grouped selections keep models beyond the former 500-item boundary', async () => {
  const { service } = fixture()
  service.ctx.llm.listModels = async id => id === 'custom'
    ? Array.from({ length: 501 }, (_, index) => ({ id: `gpt-image-${index}`, outputKind: 'image' })) : []
  service.ctx.llm.discoverModels = async () => []
  const result = await discoverMediaModels(service, { sessionId: 's', kind: 'image' })
  assert.equal(result.models.length, 501)
  assert.equal(result.models.at(-1).id, 'gpt-image-500')
  assert.equal(result.groups[0].models.at(-1).providerId, 'custom')
})

test('one refresh merges sparse rows without retaining capabilities across refreshes', async () => {
  const { service } = fixture()
  service.ctx.llm.listModels = async id => id === 'custom'
    ? [{ id: 'gpt-image-1', outputKind: 'image', optionSpec: { quality: { choices: ['high'] } } }] : []
  service.ctx.llm.discoverModels = async () => [{ id: 'gpt-image-1', outputKind: 'image' }]
  const result = await discoverMediaModels(service, { sessionId: 's', kind: 'image' })
  assert.deepEqual(result.models[0].optionSpec, { quality: { choices: ['high'] } })
  service.ctx.llm.listModels = async () => []
  const next = await discoverMediaModels(service, { sessionId: 's', kind: 'image' })
  assert.equal(next.models[0].optionSpec, undefined)
})

function identityFixture({ conflict = false, anonymous = false, differentEndpoint = false, differentCredential = false } = {}) {
  const { service } = fixture()
  const providers = [{ id: 'magpie', name: 'Magpie' }, { id: 'magpie-alt', name: 'Magpie Responses' }]
  service.ctx.llm.listProviders = async () => providers
  service.ctx.llm.listConfigurableProviders = () => providers.map(provider => ({
    provider: provider.id, settingsNs: provider.id, settingsPath: [], declared: true,
  }))
  service.ctx.llm.listModels = async id => [
    { id: 'gpt-image-1', outputKind: 'image', optionSpec: { quality: { choices: [conflict && id === 'magpie-alt' ? 'low' : 'high'] } } },
    { id: `${id}-image`, outputKind: 'image' },
  ]
  service.ctx.llm.discoverModels = async () => []
  service.ctx.get = name => {
    if (name === 'settings') return { describe: () => providers.map(provider => ({ ns: provider.id, value: {
      baseURL: `https://same.invalid/${differentEndpoint && provider.id === 'magpie-alt' ? 'v2' : 'v1'}`, apiKeyEnv: provider.id,
    } })) }
    if (name === 'credentials') return { resolve: async ref => anonymous ? undefined
      : { value: differentCredential && ref === 'magpie-alt' ? 'other-secret' : 'shared-secret' } }
  }
  return service
}

test('image groups dedupe only the same endpoint, credential and model definition', async () => {
  const result = await discoverMediaModels(identityFixture(), { sessionId: 's', kind: 'image' })
  assert.deepEqual(result.groups.map(group => group.provider.id), ['magpie'])
  assert.deepEqual(result.models.map(model => model.id), ['gpt-image-1', 'magpie-image', 'magpie-alt-image'])
  assert.equal(result.models.at(-1).providerId, 'magpie-alt')
  assert.deepEqual(result.models[0].optionSpec, { quality: { choices: ['high'] } })
})

test('conflicting capabilities, credentials and endpoints stay separate', async () => {
  for (const options of [{ conflict: true }, { anonymous: true }, { differentEndpoint: true }, { differentCredential: true }]) {
    const result = await discoverMediaModels(identityFixture(options), { sessionId: 's', kind: 'image' })
    assert.deepEqual(result.groups.map(group => group.provider.id), ['magpie', 'magpie-alt'])
  }
})

test('video groups use the same identity dedupe and preserve appended model providers', async () => {
  const service = identityFixture()
  service.ctx.llm.listModels = async id => [
    { id: 'sora-2', outputKind: 'video', optionSpec: { duration: { choices: [5, 10] } } },
    { id: `${id}-video`, outputKind: 'video' },
  ]
  const result = await discoverMediaModels(service, { sessionId: 's', kind: 'video' })
  assert.deepEqual(result.groups.map(group => group.provider.id), ['magpie'])
  assert.deepEqual(result.models.map(model => model.id), ['sora-2', 'magpie-video', 'magpie-alt-video'])
  assert.equal(result.models.at(-1).providerId, 'magpie-alt')
  assert.deepEqual(result.models[0].optionSpec, { duration: { choices: [5, 10] } })
})

test('video models with conflicting parameter definitions remain in separate groups', async () => {
  const service = identityFixture({ conflict: true })
  service.ctx.llm.listModels = async id => [
    { id: 'sora-2', outputKind: 'video', optionSpec: { duration: { choices: [id === 'magpie-alt' ? 5 : 10] } } },
  ]
  const result = await discoverMediaModels(service, { sessionId: 's', kind: 'video' })
  assert.deepEqual(result.groups.map(group => group.provider.id), ['magpie', 'magpie-alt'])
})

test('local Magpie media directory is merged without sending credentials or logging connection details', async t => {
  const { service } = fixture()
  service.ctx.get = name => name === 'settings' ? { describe: () => [{ ns: 'custom', value: { providers: { custom: {
    baseURL: 'http://127.0.0.1:3425/v1', displayName: 'Magpie Responses',
  } } } }] } : undefined
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => ({
    ok: true, json: async () => ({ data: [{ id: 'gateway-image', kind: 'image', display_name: 'Gateway image' }] }),
  }))
  const result = await discoverMediaModels(service, { sessionId: 's', kind: 'image' })
  assert.ok(result.models.some(model => model.id === 'gateway-image' && model.name === 'Gateway image'))
  assert.equal(fetchMock.mock.calls[0].arguments[0], 'http://127.0.0.1:3425/v1/models?kind=image,video')
  assert.deepEqual(fetchMock.mock.calls[0].arguments[1].headers, {})
})

test('a Magpie provider id can reuse its configured local route during generation authorization', async t => {
  const { service } = fixture()
  service.ctx.llm.listProviders = async () => [{ id: 'magpie-responses', name: 'Magpie Responses' }]
  service.ctx.llm.listConfigurableProviders = () => [{
    provider: 'custom', settingsNs: 'custom', settingsPath: ['providers', 'custom'], declared: true,
  }]
  service.ctx.llm.listModels = async () => [{ id: 'codex/gpt-image-2', kind: 'image' }]
  service.ctx.get = name => name === 'settings' ? { describe: () => [{ ns: 'custom', value: { providers: { custom: {
    baseURL: 'http://127.0.0.1:3425/v1', displayName: 'Magpie Responses',
  } } } }] } : undefined
  t.mock.method(globalThis, 'fetch', async () => ({
    ok: true, json: async () => ({ data: [] }),
  }))
  const route = await resolveMediaModel(service, {
    sessionId: 's', kind: 'image', providerId: 'magpie-responses', modelId: 'codex/gpt-image-2',
  }, AbortSignal.timeout(1000))
  assert.equal(route.baseURL, 'http://127.0.0.1:3425/v1')
  assert.equal(route.model.id, 'codex/gpt-image-2')
})

test('an unusable exact provider route falls back to a validated local Magpie route', async t => {
  const { service } = fixture()
  service.ctx.llm.listProviders = async () => [{ id: 'magpie-responses', name: 'Magpie Responses' }]
  service.ctx.llm.listConfigurableProviders = () => [
    { provider: 'magpie-responses', settingsNs: 'missing', settingsPath: [], declared: true },
    { provider: 'custom', settingsNs: 'custom', settingsPath: ['providers', 'custom'], declared: true },
  ]
  service.ctx.llm.listModels = async () => [{ id: 'codex/gpt-image-2', kind: 'image' }]
  service.ctx.get = name => name === 'settings' ? { describe: () => [{ ns: 'custom', value: { providers: { custom: {
    baseURL: 'http://127.0.0.1:3425/v1', displayName: 'Magpie Responses',
  } } } }] } : undefined
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, json: async () => ({ data: [] }) }))
  const route = await resolveMediaModel(service, {
    sessionId: 's', kind: 'image', providerId: 'magpie-responses', modelId: 'codex/gpt-image-2',
  }, AbortSignal.timeout(1000))
  assert.equal(route.baseURL, 'http://127.0.0.1:3425/v1')
})

test('an unrelated provider cannot borrow a local Magpie route', async t => {
  const { service } = fixture()
  service.ctx.llm.listProviders = async () => [{ id: 'other', name: 'Other' }]
  service.ctx.llm.listConfigurableProviders = () => [{
    provider: 'custom', settingsNs: 'custom', settingsPath: [], declared: true,
  }]
  service.ctx.llm.listModels = async () => [{ id: 'codex/gpt-image-2', kind: 'image' }]
  service.ctx.get = name => name === 'settings' ? { describe: () => [{ ns: 'custom', value: {
    baseURL: 'http://127.0.0.1:3425/v1', displayName: 'Magpie Responses',
  } }] } : undefined
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, json: async () => ({ data: [] }) }))
  await assert.rejects(resolveMediaModel(service, {
    sessionId: 's', kind: 'image', providerId: 'other', modelId: 'codex/gpt-image-2',
  }, AbortSignal.timeout(1000)), error => error.code === 'chatToolbox/media-model')
})

test('disabled discovery and provider failures use coded errors without raw connection details', async () => {
  const disabled = fixture({ config: { imageGenerationEnabled: false } })
  await assert.rejects(disabled.service && discoverMediaModels(disabled.service, { sessionId: 's', kind: 'image' }),
    error => error.code === 'chatToolbox/disabled')
  assert.equal(disabled.calls.length, 0)
  const failed = fixture({ listError: true })
  failed.service.ctx.llm.listConfigurableProviders = () => []
  await assert.rejects(discoverMediaModels(failed.service, { sessionId: 's', kind: 'image' }),
    error => error.code === 'chatToolbox/unavailable' && !error.message.includes('private'))
})
