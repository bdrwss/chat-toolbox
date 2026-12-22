import test from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import { act, create } from 'react-test-renderer'
import { observeMediaSaves, useImageModels, useMediaModels } from '../src/anything/lib/client.js'
import {
  createDshMediaCatalog,
  DshMediaModelPicker,
  dshCatalogGroups,
  dshSelection,
  mediaConfigForSelection,
} from '../src/multimodal-media-picker.js'

const translate = key => key

async function renderPicker(t, kind, fetch, props = {}) {
  const original = globalThis.window
  globalThis.window = new EventTarget()
  const catalogs = Object.fromEntries(['image', 'video', 'audio'].map(kind => [kind, createDshMediaCatalog(kind)]))
  const off = observeMediaSaves((kind, config) => catalogs[kind].saved(config))
  t.after(() => {
    off()
    for (const directory of Object.values(catalogs)) directory.dispose()
    if (original === undefined) delete globalThis.window
    else globalThis.window = original
  })
  t.mock.method(globalThis, 'fetch', fetch)
  let tree
  const render = kind => React.createElement(DshMediaModelPicker, { kind, catalogs, t: translate, tMedia: translate, ...props })
  await act(async () => { tree = create(render(kind)) })
  tree.reopen = async (next = kind) => {
    await act(async () => tree.update(null))
    await act(async () => tree.update(render(next)))
  }
  tree.catalogs = catalogs
  t.after(() => act(() => tree.unmount()))
  return tree
}

test('an empty chat catalog discovers image models on opening the image entry', async t => {
  const urls = []
  const tree = await renderPicker(t, 'image', async url => {
    urls.push(url)
    if (url === '/api/mo-image/config') return Response.json({
      config: { providers: [] }, dshProviders: [{ id: 'local/host', name: 'Local', models: [] }],
    })
    return Response.json({ ok: true, models: [{ id: 'gpt-image-1', name: 'Image One', protocol: 'openai-images' }] })
  })
  assert.match(JSON.stringify(tree.toJSON()), /Image One/)
  assert.deepEqual(urls, ['/api/mo-image/config', '/api/mo-image/dsh-models?kind=image&provider=local%2Fhost'])
})

const model = (id, protocol = 'openai-images') => ({ id, name: 'Label ' + id, protocol })
const rows = tree => tree.root.findAllByProps({ role: 'menuitemradio' })
const click = node => act(async () => { await node.props.onClick() })
const search = (tree, value) => act(() => tree.root.findByProps({ role: 'searchbox' }).props.onChange({ target: { value } }))
const catalog = groups => Response.json({ config: { providers: [] }, dshProviders: groups })

test('catalog keeps empty providers, deduplicates IDs and drops private and invalid data', () => {
  assert.deepEqual(dshCatalogGroups([
    null, { id: '' }, { id: 'local', endpoint: 'private' }, { id: 'local' },
    { id: 'voice', name: 'Voice', models: [null, { id: 'bad' }, model('auto'), model('voice-1'), { id: 'voice-1', protocol: 'speech' }] },
  ]), [
    { id: 'local', name: 'local', models: [] },
    { id: 'voice', name: 'Voice', models: [{ id: 'voice-1', name: 'voice-1', protocol: 'speech' }] },
  ])
})

test('discovery keeps model parameter capabilities after the async provider response', async t => {
  const tree = await renderPicker(t, 'video', async url => url.endsWith('/config')
    ? Response.json({ config: { video: { providers: [] } }, dshProviders: { video: [{ id: 'video', models: [{ ...model('wan', 'vllm-omni-video'), optionSpec: { duration: { choices: [5, 10] } } }] }] } })
    : Response.json({ ok: true, models: [{ ...model('wan', 'vllm-omni-video') }] }))
  const row = tree.catalogs.video.getSnapshot().groups[0].models[0]
  assert.deepEqual(row.optionSpec.duration.choices, [5, 10])
})

test('video picker falls back to the native preset when the catalog omits capabilities', async t => {
  const tree = await renderPicker(t, 'video', async url => url.endsWith('/config')
    ? Response.json({ config: { video: { providers: [] } }, presets: {
      'dashscope-wan3': { options: { duration: { type: 'number', min: 2, max: 30, default: 5 }, resolution: { type: 'string', choices: ['480P', '720P'] } } }
    }, dshProviders: { video: [{ id: 'video', models: [model('wan3.0-video', 'dashscope-wan3')] }] } })
    : Response.json({ ok: true, models: [{ ...model('wan3.0-video', 'dashscope-wan3') }] }))
  const row = tree.catalogs.video.getSnapshot().groups[0].models[0]
  assert.equal(row.optionSpec.duration.max, 30)
  assert.deepEqual(row.optionSpec.resolution.choices, ['480P', '720P'])
})

test('video picker recognizes a stale Wan protocol by model ID', async t => {
  const tree = await renderPicker(t, 'video', async url => url.endsWith('/config')
    ? Response.json({ config: { video: { providers: [] } }, presets: {
      'dashscope-wan3': { models: ['wan3.0-video'], options: { duration: { type: 'number', min: 2, max: 30, default: 5 } } }
    }, dshProviders: { video: [{ id: 'video', models: [model('wan3.0-video', 'vllm-omni-video')] }] } })
    : Response.json({ ok: true, models: [{ ...model('wan3.0-video', 'vllm-omni-video') }] }))
  const row = tree.catalogs.video.getSnapshot().groups[0].models[0]
  assert.equal(row.optionSpec.duration.max, 30)
})

test('a saved binding does not restore stale parameters when the catalog omits them', async t => {
  const tree = await renderPicker(t, 'video', async url => url.endsWith('/config')
    ? Response.json({ config: { video: { providers: [{ id: 'saved', dshProvider: 'video', protocol: 'vllm-omni-video', models: ['wan'], modelOptions: { wan: { optionSpec: { duration: { choices: [5, 10] } } } } }], active: { providerId: 'saved', model: 'wan' } } }, dshProviders: { video: [{ id: 'video', models: [{ ...model('wan', 'vllm-omni-video') }] }] } })
    : Response.json({ ok: true, models: [{ ...model('wan', 'vllm-omni-video') }] }))
  const row = tree.catalogs.video.getSnapshot().groups[0].models[0]
  assert.equal(row.optionSpec, undefined)
})

test('a slow or failed provider cannot block cached and discovered models, retry only reloads failures', async t => {
  const slow = Promise.withResolvers()
  const calls = []
  const tree = await renderPicker(t, 'image', async url => {
    if (url.endsWith('/config')) return catalog([
      { id: 'first', models: [model('local')] }, { id: 'slow' }, { id: 'unavailable' },
    ])
    const id = new URL(url, 'http://localhost').searchParams.get('provider')
    calls.push(id)
    if (id === 'slow') return slow.promise
    if (id === 'unavailable' && calls.length === 3) return Response.json({ ok: false, error: 'private message' }, { status: 403 })
    return Response.json({ ok: true, models: [model(id), model(id)] })
  })
  assert.deepEqual(calls, ['first', 'slow', 'unavailable'])
  assert.equal(rows(tree).length, 2)
  assert.deepEqual(tree.root.findByProps({ role: 'status' }).children, ['media.loading'])
  assert.doesNotMatch(JSON.stringify(tree.toJSON()), /private message/)
  await click(tree.root.findByProps({ role: 'menuitem' }))
  assert.deepEqual(calls, ['first', 'slow', 'unavailable', 'unavailable'])
  assert.equal(rows(tree).length, 3)
  await act(async () => slow.resolve(Response.json({ ok: true, models: [model('second')] })))
  assert.equal(tree.root.findAllByProps({ role: 'status' }).length, 0)
  assert.equal(tree.root.findAllByProps({ role: 'alert' }).length, 0)
  assert.deepEqual(rows(tree).map(row => row.findAllByType('span')[1].children[0]), ['Label local', 'Label first', 'Label second', 'Label unavailable'])
  search(tree, 'SLOW')
  assert.equal(rows(tree).length, 1)
  search(tree, 'not found')
  assert.deepEqual(tree.root.findByProps({ role: 'status' }).children, ['picker.noMatches'])
  await click(tree.root.findByProps({ 'aria-label': 'seat.clearSearch' }))
  assert.equal(rows(tree).length, 4)
})

test('a fresh list renders immediately, expiry refreshes in place and drops removed models', async t => {
  let now = 1_000_000
  t.mock.method(Date, 'now', () => now)
  const config = Promise.withResolvers(), discovery = Promise.withResolvers()
  const initial = [{ id: 'one' }, { id: 'removed' }]
  let reads = 0, discoveries = 0
  const tree = await renderPicker(t, 'image', async url => {
    if (url.endsWith('/config')) return ++reads === 1 ? catalog(initial) : config.promise
    if (++discoveries > 2) return discovery.promise
    return Response.json({ ok: true, models: [model('initial')] })
  })
  assert.equal(rows(tree).length, 2)
  now += 299_999
  await tree.reopen()
  assert.deepEqual([reads, discoveries], [1, 2])
  now++
  await tree.reopen()
  assert.equal(rows(tree).length, 2)
  assert.equal(tree.root.findAllByProps({ role: 'status' }).length, 0)
  assert.equal(tree.root.findByProps({ 'aria-label': 'dsh.refresh' }).props.disabled, true)
  await tree.reopen()
  assert.equal(reads, 2)
  await act(async () => config.resolve(catalog([{ id: 'one' }])))
  assert.equal(rows(tree).length, 1)
  assert.match(JSON.stringify(tree.toJSON()), /Label initial/)
  await act(async () => discovery.resolve(Response.json({ ok: true, models: [model('latest')] })))
  assert.equal(rows(tree).length, 1)
  assert.doesNotMatch(JSON.stringify(tree.toJSON()), /Label initial/)
  assert.match(JSON.stringify(tree.toJSON()), /Label latest/)
  assert.deepEqual([reads, discoveries], [2, 3])
})

test('manual refresh works before expiry, keeps results on temporary failure and clears them on access denial', async t => {
  const replies = [
    catalog([{ id: 'one' }]), Response.json({ ok: true, models: [model('original')] }),
    catalog([{ id: 'one' }]), Response.json({}, { status: 503 }),
    Response.json({ ok: true, models: [model('recovered')] }),
    Response.json({}, { status: 403 }),
  ]
  const tree = await renderPicker(t, 'image', async () => replies.shift())
  const refresh = () => click(tree.root.findByProps({ 'aria-label': 'dsh.refresh' }))
  await refresh()
  assert.equal(rows(tree).length, 1)
  assert.ok(tree.root.findByProps({ role: 'alert' }))
  await tree.reopen()
  assert.equal(replies.length, 2)
  await click(tree.root.findByProps({ role: 'menuitem' }))
  assert.match(JSON.stringify(tree.toJSON()), /Label recovered/)
  assert.doesNotMatch(JSON.stringify(tree.toJSON()), /Label original/)
  await refresh()
  assert.equal(rows(tree).length, 0)
  assert.ok(tree.root.findByProps({ role: 'alert' }))
  assert.equal(replies.length, 0)
})

test('failed providers retry on a later visit without reloading successful or empty providers', async t => {
  let now = 1_000_000
  t.mock.method(Date, 'now', () => now)
  const calls = []
  const tree = await renderPicker(t, 'image', async url => {
    const id = new URL(url, 'http://localhost').searchParams.get('provider')
    calls.push(id)
    if (!id) return catalog([{ id: 'empty' }, { id: 'failed' }])
    if (id === 'failed' && calls.length === 3) return Response.json({}, { status: 502 })
    return Response.json({ ok: true, models: [] })
  })
  now += 29_999
  await tree.reopen()
  assert.deepEqual(calls, [null, 'empty', 'failed'])
  now++
  await tree.reopen()
  await tree.reopen()
  assert.deepEqual(calls, [null, 'empty', 'failed', 'failed'])
  assert.deepEqual(tree.root.findByProps({ role: 'status' }).children, ['dsh.empty'])
})

test('access failures, invalid responses and an empty directory are distinct', async t => {
  const replies = [
    Response.json({}, { status: 401 }), Response.json({}), catalog([{ id: 'one' }]),
    Response.json({ ok: true, models: {} }), Response.json({ ok: true, models: [] }), catalog([]),
  ]
  const tree = await renderPicker(t, 'image', async () => replies.shift())
  for (let i = 0; i < 3; i++) {
    assert.ok(tree.root.findByProps({ role: 'alert' }))
    await click(tree.root.findByProps({ role: 'menuitem' }))
  }
  assert.deepEqual(tree.root.findByProps({ role: 'status' }).children, ['dsh.empty'])
  await click(tree.root.findByProps({ role: 'menuitem' }))
  assert.equal(globalThis.fetch.mock.callCount(), 6)
})

test('a late settings read cannot replace a saved model in the menu summary', async t => {
  let summary, image, audio
  t.after(() => act(() => summary?.unmount()))
  const initialImage = Promise.withResolvers()
  const initialMedia = Promise.withResolvers()
  const delayed = new Map()
  const saved = { image: { providers: [] }, audio: { providers: [] } }
  const view = kind => {
    const dshProviders = [{ id: 'cloud', models: [model('selected', kind === 'image' ? 'openai-images' : 'openai-compatible-speech')] }]
    return Response.json(kind === 'image' ? { config: saved.image, dshProviders }
      : { config: { audio: saved.audio }, dshProviders: { audio: dshProviders } })
  }
  const tree = await renderPicker(t, 'image', async (url, init) => {
    if (url.includes('dsh-models')) return Response.json({ ok: true, models: [] })
    const kind = url === '/api/mo-image/config' ? 'image' : 'audio'
    if (delayed.has(kind)) {
      const pending = delayed.get(kind)
      delayed.delete(kind)
      return pending.promise
    }
    if (init.method) saved[kind] = JSON.parse(init.body).config
    return view(kind)
  }, { dismiss() {} })
  const oldImage = view('image'), oldMedia = view('audio')
  delayed.set('image', initialImage)
  delayed.set('audio', initialMedia)
  function Summary() {
    image = useImageModels(translate).store.active.model
    audio = useMediaModels(translate).config.audio?.active?.model
    return null
  }
  await act(async () => { summary = create(React.createElement(Summary)) })
  await click(rows(tree)[0])
  await tree.reopen('audio')
  await click(rows(tree)[0])
  assert.deepEqual([image, audio], ['selected', 'selected'])
  await act(async () => { initialImage.resolve(oldImage); initialMedia.resolve(oldMedia) })
  assert.deepEqual([image, audio], ['selected', 'selected'])
})

test('keyboard selection submits once, skips composing input and cannot dismiss a reopened picker', async t => {
  const pending = Promise.withResolvers()
  let dismissed = 0
  const writes = []
  const props = { dismiss: () => dismissed++ }
  const tree = await renderPicker(t, 'image', async (url, init) => {
    if (init.method) {
      writes.push(JSON.parse(init.body).config)
      return pending.promise
    }
    return url.endsWith('/config') ? catalog([{ id: 'one', models: [model('first'), model('second')] }])
      : Response.json({ ok: true, models: [] })
  }, props)
  const key = (key, isComposing) => tree.root.findByProps({ 'data-dsh-media-picker': 'image' }).props.onKeyDown({
    key, target: null, nativeEvent: { isComposing }, preventDefault() {}, stopPropagation() {},
  })
  act(() => key('Enter', true))
  act(() => key('ArrowDown'))
  assert.equal(rows(tree)[1].props['data-highlighted'], '')
  const select = rows(tree)[1].props.onClick
  await act(async () => { key('Enter'); void select() })
  assert.equal(rows(tree)[0].props.disabled, true)
  assert.equal(writes[0].active.model, 'second')
  act(() => key('Escape'))
  assert.equal(dismissed, 1)
  await tree.reopen()
  await act(async () => pending.resolve(Response.json({ config: writes[0] })))
  assert.equal(writes.length, 1)
  assert.equal(dismissed, 1)
})

test('switching categories shares in-flight discovery without mixing responses', async t => {
  let signal
  const slow = Promise.withResolvers()
  const tree = await renderPicker(t, 'image', async (url, init) => {
    if (url.endsWith('/mo-image/config')) return catalog([{ id: 'slow' }])
    if (url.endsWith('/mo-anything/config')) return Response.json({ config: { video: { providers: [] } }, dshProviders: { video: [] } })
    signal = init.signal
    return slow.promise
  })
  await tree.reopen()
  assert.equal(globalThis.fetch.mock.callCount(), 2)
  await tree.reopen('video')
  assert.equal(signal.aborted, false)
  await act(async () => slow.resolve(Response.json({ ok: true, models: [model('late')] })))
  assert.equal(rows(tree).length, 0)
  await tree.reopen('image')
  assert.equal(rows(tree).length, 1)
  assert.equal(globalThis.fetch.mock.callCount(), 3)
})

test('reset cancels pending reads and a late result cannot replace the new provider list', async t => {
  const pending = Promise.withResolvers()
  const last = Promise.withResolvers()
  const signals = []
  const tree = await renderPicker(t, 'image', async (url, init) => {
    if (url.endsWith('/config')) return catalog([{ id: 'local' }])
    signals.push(init.signal)
    if (signals.length === 1) return pending.promise
    if (signals.length === 3) return last.promise
    return Response.json({ ok: true, models: [model('current')] })
  })
  await act(async () => tree.catalogs.image.reset())
  assert.equal(signals.length, 2)
  assert.equal(signals[0].aborted, true)
  await act(async () => pending.resolve(Response.json({ ok: true, models: [model('obsolete')] })))
  assert.match(JSON.stringify(tree.toJSON()), /Label current/)
  assert.doesNotMatch(JSON.stringify(tree.toJSON()), /Label obsolete/)
  await act(async () => tree.catalogs.image.reset())
  await act(async () => tree.update(null))
  tree.catalogs.image.dispose()
  assert.equal(signals[2].aborted, true)
  await act(async () => last.resolve(Response.json({ ok: true, models: [model('disposed')] })))
  assert.deepEqual(tree.catalogs.image.getSnapshot().groups[0].models, [])
})

test('a settings save wins over an earlier refresh and does not start another discovery', async t => {
  const pending = Promise.withResolvers()
  let reads = 0
  const tree = await renderPicker(t, 'image', async url => {
    if (url.endsWith('/config')) return ++reads === 1 ? catalog([{ id: 'cloud' }]) : pending.promise
    return Response.json({ ok: true, models: [model('one'), model('two')] })
  })
  act(() => { void tree.root.findByProps({ 'aria-label': 'dsh.refresh' }).props.onClick() })
  await act(async () => tree.catalogs.image.saved({
    active: { providerId: 'link', model: 'two' }, providers: [{ id: 'link', dshProvider: 'cloud' }],
  }))
  await act(async () => pending.resolve(catalog([{ id: 'cloud' }])))
  await tree.reopen()
  assert.deepEqual(rows(tree).map(row => row.props['aria-checked']), [false, true])
  assert.equal(globalThis.fetch.mock.callCount(), 4)
  await act(async () => tree.catalogs.image.saved({
    active: { providerId: 'custom', model: 'two' }, providers: [{ id: 'custom' }],
  }))
  assert.deepEqual(rows(tree).map(row => row.props['aria-checked']), [false, false])
})

test('selecting a new model from settings updates the next menu without waiting for expiry', async t => {
  let config = { providers: [] }
  const tree = await renderPicker(t, 'image', async url => url.endsWith('/config')
    ? Response.json({ config, dshProviders: [{ id: 'one' }] })
    : Response.json({ ok: true, models: config.active ? [model('new')] : [] }))
  assert.equal(rows(tree).length, 0)
  await act(async () => tree.update(null))
  config = { providers: [{ id: 'link', dshProvider: 'one' }], active: { providerId: 'link', model: 'new' } }
  tree.catalogs.image.saved(config)
  assert.equal(globalThis.fetch.mock.callCount(), 2)
  await tree.reopen()
  assert.equal(rows(tree)[0].props['aria-checked'], true)
  assert.equal(globalThis.fetch.mock.callCount(), 4)
})

for (const [kind, protocol] of Object.entries({
  image: 'openai-images', audio: 'openai-compatible-speech', video: 'vllm-omni-video',
})) {
  test(kind + ' saves the discovered choice and reopens checked, preserving newer settings and credentials', async t => {
    let config = { providers: [] }
    const groups = [{ id: 'source', name: 'Cloud', models: [] }]
    const writes = []
    let dismissed = 0
    const props = { dismiss: () => dismissed++ }
    const tree = await renderPicker(t, kind, async (url, init) => {
      if (url === '/api/mo-image/dsh-models?kind=' + kind + '&provider=source') {
        return Response.json({ ok: true, models: [model('chosen', protocol)] })
      }
      assert.equal(url, kind === 'image' ? '/api/mo-image/config' : '/api/mo-anything/config')
      if (init.method) {
        writes.push([init.method, JSON.parse(init.body)])
        if (writes.length === 1) return Response.json({ error: 'private error' }, { status: 403 })
        config = writes.at(-1)[1].config
      }
      return Response.json(kind === 'image' ? { config, dshProviders: groups }
        : { config: { [kind]: config }, dshProviders: { [kind]: groups } })
    }, props)
    config = { providers: [{ id: 'manual', models: ['manual'], key: 'private', apiKey: 'private', credentials: { secret: 'private' }, keyConfigured: true }] }
    assert.equal(rows(tree)[0].props['aria-checked'], false)
    await click(rows(tree)[0])
    assert.equal(dismissed, 0)
    assert.deepEqual(tree.root.findByProps({ role: 'alert' }).children, ['saveFailed'])
    await click(rows(tree)[0])
    assert.equal(dismissed, 1)
    assert.equal(writes.length, 2)
    assert.doesNotMatch(JSON.stringify(writes), /private|keyConfigured|credentials/)
    assert.equal(writes[1][0], kind === 'image' ? 'POST' : 'PUT')
    assert.equal(writes[1][1].kind, kind === 'image' ? undefined : kind)
    assert.deepEqual(config.providers[0], { id: 'manual', models: ['manual'] })
    assert.equal(config.providers[1].protocol, protocol)
    assert.deepEqual(dshSelection(config), { providerId: 'source', model: 'chosen' })
    const before = globalThis.fetch.mock.callCount()
    await tree.reopen()
    assert.equal(globalThis.fetch.mock.callCount(), before)
    assert.equal(rows(tree)[0].props['aria-checked'], true)
    assert.equal(tree.root.findByProps({ role: 'searchbox' }).props['aria-activedescendant'], rows(tree)[0].props.id)
  })
}

test('selection reuses immutable bindings with aliases and options and never overwrites another model', () => {
  const source = { id: 'motion', name: 'New name' }
  const binding = { id: 'dsh-video-motion', dshProvider: 'motion', name: 'Motion', models: ['one', 'two'],
    names: { two: 'Alias' }, options: { size: '720p' }, protocol: 'vllm-omni-video' }
  const config = { providers: [binding], active: { providerId: binding.id, model: 'one' } }
  const choose = id => mediaConfigForSelection('video', config, source, model(id, binding.protocol))
  assert.deepEqual(choose('two'), { ...config, active: { providerId: binding.id, model: 'two' } })
  const next = choose('three')
  assert.equal(next.providers.length, 2)
  assert.notEqual(next.active.providerId, binding.id)
  assert.deepEqual(next.providers[0], binding)
  assert.equal(next.providers[1].baseUrl, 'https://dsh.invalid/v1')
})
