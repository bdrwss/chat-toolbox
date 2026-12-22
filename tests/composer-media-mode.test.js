import test from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import { act, create } from 'react-test-renderer'
import { ComposerMediaMode, ComposerMediaModelControl, composerMediaModeStore, isMediaModelAllowed } from '../src/composer-media-mode.js'
import { createDshMediaCatalog } from '../src/multimodal-media-picker.js'
import { observeMediaSaves } from '../src/anything/lib/client.js'

const translate = key => key
const model = (id, protocol, optionSpec) => ({ id, name: id + ' model', protocol, ...(optionSpec ? { optionSpec } : {}) })

function catalogReply({ videoAvailable = false, videoWithoutCapabilities = false, videoModel = 'video-one' } = {}) {
  const providers = {
    image: [{ id: 'image-provider', name: 'Image provider', models: [model('image-one', 'openai-images', {
      quality: { type: 'string', choices: ['low', 'high'], default: 'high', labelZh: '质量' },
      size: { type: 'string', default: '1024x1024', labelZh: '尺寸' },
      aspect: { type: 'string', choices: ['auto', '16:9', '1:1'], default: 'auto', labels: { auto: '自动' }, labelZh: '比例' },
    })] }],
    video: [{ id: 'video-provider', name: 'Video provider', models: videoAvailable ? [model(videoModel, 'vllm-omni-video', videoWithoutCapabilities ? undefined : {
      ratio: { type: 'string', choices: ['16:9', '9:16'], default: '16:9', labelZh: '比例' },
      resolution: { type: 'string', choices: ['480P', '720P'], default: '720P', labelZh: '分辨率' },
      duration: { type: 'number', choices: [5, 10], default: 5, labelZh: '时长' }
    })] : [] }],
    audio: [{ id: 'audio-provider', name: 'Audio provider', models: [model('audio-one', 'openai-compatible-speech')] }],
  }
  const mediaConfig = {
    image: { providers: [] }, video: { providers: [] }, audio: { providers: [] },
  }
  return (url, init) => {
    const parsed = new URL(url, 'http://localhost')
    if (parsed.pathname === '/api/mo-image/config') {
      if (init?.method === 'POST') {
        const body = JSON.parse(init.body)
        mediaConfig.image = body.config
        return Promise.resolve(Response.json({ ok: true, config: body.config, dshProviders: providers.image }))
      }
      return Promise.resolve(Response.json({ config: mediaConfig.image, dshProviders: providers.image }))
    }
    if (parsed.pathname === '/api/mo-anything/config') {
      if (init?.method === 'PUT') {
        const body = JSON.parse(init.body)
        mediaConfig[body.kind] = body.config
        return Promise.resolve(Response.json({ ok: true, config: { ...mediaConfig, [body.kind]: body.config }, dshProviders: providers }))
      }
      return Promise.resolve(Response.json({ config: mediaConfig, dshProviders: providers }))
    }
    if (parsed.pathname === '/api/mo-image/dsh-models') {
      return Promise.resolve(Response.json({ ok: true, models: [] }))
    }
    return Promise.resolve(Response.json({ ok: true, models: [] }))
  }
}

async function settle() {
  await act(async () => {
    for (let index = 0; index < 5; index++) await new Promise(resolve => setTimeout(resolve, 0))
  })
}

async function renderMode(t, options = {}) {
  const originalWindow = globalThis.window
  globalThis.window = new EventTarget()
  t.mock.method(globalThis, 'fetch', catalogReply(options))
  const catalogs = Object.fromEntries(['image', 'video', 'audio'].map(kind => [kind, createDshMediaCatalog(kind)]))
  const off = observeMediaSaves((kind, config) => catalogs[kind]?.saved(config))
  const tree = create(React.createElement(ComposerMediaMode, {
    sessionId: 'session-1', t: translate, tMedia: translate,
    sections: ['image', 'video', 'audio'], catalogs, locked: false,
    reportFailure() {},
  }), { createNodeMock: options.createNodeMock })
  t.after(() => {
    act(() => tree.unmount())
    for (const catalog of Object.values(catalogs)) catalog.dispose()
    off()
    composerMediaModeStore.clear()
    if (originalWindow === undefined) delete globalThis.window
    else globalThis.window = originalWindow
  })
  await settle()
  return { tree, catalogs }
}

test('the more menu enables only categories with DSH models and exits back to the neutral button', async t => {
  const { tree } = await renderMode(t)
  assert.doesNotMatch(tree.root.findByType('style').children[0], /data-model-menu.*display:none/)
  const more = () => tree.root.findByProps({ className: 'dsh-composer-media-more' })
  assert.equal(more().children[0], '···')
  assert.equal(tree.root.findAllByType(ComposerMediaModelControl).length, 1)
  act(() => more().props.onClick())
  const options = tree.root.findAllByProps({ role: 'menuitem' })
  assert.equal(options.length, 3)
  assert.equal(options[0].props.disabled, false)
  assert.equal(options[1].props.disabled, true)
  assert.equal(options[2].props.disabled, false)

  await act(async () => options[0].props.onClick())
  assert.equal(tree.root.findAllByProps({ className: 'dsh-composer-media-menu' }).length, 0)
  act(() => tree.root.findByProps({ className: 'dsh-composer-media-close' }).props.onClick())
  assert.equal(tree.root.findByProps({ className: 'dsh-composer-media-more' }).children[0], '···')
})

test('only the image, video or audio label contains the exit button, never the model selector', async t => {
  const { tree } = await renderMode(t, { videoAvailable: true })
  for (const [index, kind] of ['image', 'video', 'audio'].entries()) {
    act(() => tree.root.findByProps({ className: 'dsh-composer-media-more' }).props.onClick())
    await act(async () => tree.root.findAllByProps({ role: 'menuitem' })[index].props.onClick())
    const group = tree.root.findByProps({ className: 'dsh-composer-media-category-group' })
    const label = 'composerMediaMode.category.' + kind
    assert.equal(group.findByProps({ className: 'dsh-composer-media-category' }).children[0], label)
    const close = group.findByType('button')
    assert.equal(close.props['aria-label'], 'composerMediaMode.clear')
    assert.equal(close.children[0], '×')
    assert.equal(tree.root.findAllByProps({ className: 'dsh-composer-media-close' }).length, 1)
    const selector = tree.root.findByType(ComposerMediaModelControl)
    assert.equal(selector.findAllByProps({ className: 'dsh-composer-media-close' }).length, 0)
    assert.equal(selector.findAll(node => node.children.includes(label)).length, 0)
    act(() => close.props.onClick())
    assert.equal(tree.root.findAllByProps({ className: 'dsh-composer-media-category-group' }).length, 0)
    assert.equal(tree.root.findByProps({ className: 'dsh-composer-media-more' }).children[0], '···')
  }
})

test('native model filtering accepts only the active media catalog rows', () => {
  const snapshot = { groups: [{ id: 'image-provider', models: [{ id: 'image-one' }] }] }
  assert.equal(isMediaModelAllowed(snapshot, 'image-provider', 'image-one'), true)
  assert.equal(isMediaModelAllowed(snapshot, 'video-provider', 'image-one'), false)
  assert.equal(isMediaModelAllowed(snapshot, 'image-provider', 'video-one'), false)
})

test('media modes reuse the current composer’s native model trigger, labels and click target', async t => {
  const container = () => ({ nodeType: 1, children: [], createNodeMock: () => null })
  const original = { title: 'Chat · Default', 'aria-label': 'Select model, Chat', 'aria-haspopup': 'menu', 'aria-expanded': 'false' }
  const attrs = { ...original }
  const trigger = Object.assign(new EventTarget(), container(), {
    parentElement: container(), ownerDocument: new EventTarget(), className: 'native-trigger',
    querySelector: () => ({ className: 'native-caption' }),
    getAttribute: key => attrs[key] ?? null,
    setAttribute: (key, value) => { attrs[key] = value },
    removeAttribute: key => { delete attrs[key] },
  })
  const card = { querySelector: selector => selector.includes('--dsh-model-anchor') ? trigger : null }
  const { tree, catalogs } = await renderMode(t, {
    videoAvailable: true,
    createNodeMock: node => node.props.className === 'dsh-composer-media-control-anchor' ? { closest: () => card } : null,
  })
  assert.doesNotMatch(tree.root.findByType('style').children[0], /dsh-composer-media-(native-hidden|model-trigger|model-chevron)/)
  for (const [index, kind] of ['image', 'video', 'audio'].entries()) {
    const provider = { id: 'saved', dshProvider: kind + '-provider' }
    act(() => catalogs[kind].saved({ providers: [provider], active: { providerId: provider.id, model: kind + '-one' } }))
    act(() => tree.root.findByProps({ className: 'dsh-composer-media-more' }).props.onClick())
    act(() => tree.root.findAllByProps({ role: 'menuitem' })[index].props.onClick())
    assert.equal(trigger.className, 'native-trigger')
    assert.equal(trigger.children.length, 1)
    assert.equal(trigger.children[0].props.className, 'native-caption')
    assert.equal(trigger.children[0].props.children, kind + '-one model')
    assert.equal(attrs.title, kind + '-one model')
    assert.equal(trigger.parentElement.children.length, 0)
    act(() => trigger.dispatchEvent(new Event('click', { bubbles: true })))
    assert.equal(attrs['aria-expanded'], 'true')
    assert.equal(tree.root.findByProps({ 'data-dsh-media-picker': kind }).type, 'div')
    act(() => tree.root.findByProps({ className: 'dsh-composer-media-close' }).props.onClick())
    assert.equal(trigger.children.length, 0)
    assert.equal(trigger.parentElement.children.length, 0)
    assert.deepEqual(attrs, original)
  }
})

test('entering a mode automatically saves the first available DSH model', async t => {
  const { tree } = await renderMode(t)
  assert.match(tree.root.findByType('style').children[0], /options-panel label\{display:flex/)
  act(() => tree.root.findByProps({ className: 'dsh-composer-media-more' }).props.onClick())
  await act(async () => tree.root.findAllByProps({ role: 'menuitem' })[0].props.onClick())
  await settle()
  const posts = globalThis.fetch.mock.calls.filter(call => call.arguments[1]?.method === 'POST')
  assert.equal(posts.length, 1)
  const body = JSON.parse(posts[0].arguments[1].body)
  assert.equal(body.config.active.model, 'image-one')
  assert.equal(body.config.providers[0].dshProvider, 'image-provider')
})

test('media model capabilities render parameters and save selected values', async t => {
  const { tree } = await renderMode(t, { videoAvailable: true })
  act(() => tree.root.findByProps({ className: 'dsh-composer-media-more' }).props.onClick())
  await act(async () => tree.root.findAllByProps({ role: 'menuitem' })[1].props.onClick())
  await settle()
  const trigger = tree.root.findByProps({ className: 'dsh-composer-media-options-trigger' })
  assert.match(trigger.children[0], /16:9/)
  act(() => trigger.props.onClick())
  assert.equal(tree.root.findAllByProps({ role: 'radio' }).some(item => item.children.includes('16:9')), true)
  const ratio = tree.root.findAllByProps({ role: 'radio' }).find(item => item.children.includes('9:16'))
  await act(async () => ratio.props.onClick())
  await settle()
  assert.equal(tree.root.findByProps({ 'data-dsh-media-size-mode': 'aspect' }).props['aria-pressed'], true)
  act(() => tree.root.findByProps({ 'data-dsh-media-size-mode': 'size' }).props.onClick())
  assert.equal(tree.root.findAllByProps({ role: 'radio' }).some(item => item.children.includes('720P')), true)
  const resolution = tree.root.findAllByProps({ role: 'radio' }).find(item => item.children.includes('480P'))
  await act(async () => resolution.props.onClick())
  await settle()
  const put = globalThis.fetch.mock.calls.filter(call => call.arguments[1]?.method === 'PUT').at(-1)
  assert.equal(JSON.parse(put.arguments[1].body).config.providers[0].modelOptions['video-one'].options.resolution, '480P')
})

test('video models without declared capabilities show a disabled status instead of editable parameters', async t => {
  const { tree } = await renderMode(t, { videoAvailable: true, videoWithoutCapabilities: true })
  act(() => tree.root.findByProps({ className: 'dsh-composer-media-more' }).props.onClick())
  await act(async () => tree.root.findAllByProps({ role: 'menuitem' })[1].props.onClick())
  await settle()
  const trigger = tree.root.findByProps({ className: 'dsh-composer-media-options-trigger' })
  assert.equal(trigger.props.disabled, true)
  assert.equal(trigger.children[0], 'composerMediaMode.capabilitiesUnavailable')
  assert.equal(tree.root.findAllByProps({ className: 'dsh-composer-media-options-panel' }).length, 0)
})

test('Wan 3.0 keeps video parameters when its catalog capability is missing', async t => {
  const { tree } = await renderMode(t, { videoAvailable: true, videoWithoutCapabilities: true, videoModel: 'wan3.0-video' })
  await settle()
  act(() => tree.root.findByProps({ className: 'dsh-composer-media-more' }).props.onClick())
  await act(async () => tree.root.findAllByProps({ role: 'menuitem' })[1].props.onClick())
  await settle()
  const trigger = tree.root.findByProps({ className: 'dsh-composer-media-options-trigger' })
  assert.equal(trigger.props.disabled, false)
  assert.match(trigger.children[0], /seat\.auto/)
})


test('Wan 3.0 aliases keep parameters when the model ID uses separators', async t => {
  const { tree } = await renderMode(t, { videoAvailable: true, videoWithoutCapabilities: true, videoModel: 'wan-3-0-video' })
  await settle()
  act(() => tree.root.findByProps({ className: 'dsh-composer-media-more' }).props.onClick())
  await act(async () => tree.root.findAllByProps({ role: 'menuitem' })[1].props.onClick())
  await settle()
  const trigger = tree.root.findByProps({ className: 'dsh-composer-media-options-trigger' })
  assert.equal(trigger.props.disabled, false)
})

test('video duration range tracks during drag and saves on release', async t => {
  const { tree } = await renderMode(t, { videoAvailable: true, videoWithoutCapabilities: true, videoModel: 'wan3.0-video' })
  act(() => tree.root.findByProps({ className: 'dsh-composer-media-more' }).props.onClick())
  await act(async () => tree.root.findAllByProps({ role: 'menuitem' })[1].props.onClick())
  await settle()
  act(() => tree.root.findByProps({ className: 'dsh-composer-media-options-trigger' }).props.onClick())
  const range = tree.root.findByProps({ type: 'range' })
  const options = tree.root.findByProps({ className: 'dsh-composer-media-options' })
  let stopped = 0
  options.props.onPointerDown({ stopPropagation() { stopped++ } })
  options.props.onClick({ stopPropagation() { stopped++ } })
  assert.equal(stopped, 2)
  assert.equal(range.props.min, 2)
  assert.equal(range.props.max, 30)
  assert.equal(range.props.step, 1)
  const before = globalThis.fetch.mock.calls.filter(call => call.arguments[1]?.method === 'PUT').length
  act(() => {
    for (const value of ['7', '15', '23']) {
      const event = { currentTarget: { value } }
      range.props.onChange(event)
      event.currentTarget = null // React clears this after each listener returns.
    }
  })
  const during = tree.root.findByProps({ type: 'range' })
  assert.equal(during.props.value, 23)
  assert.equal(during.props.disabled, false)
  assert.equal(globalThis.fetch.mock.calls.filter(call => call.arguments[1]?.method === 'PUT').length, before)
  await act(async () => range.props.onPointerUp({ currentTarget: { value: '23' } }))
  await settle()
  const writes = globalThis.fetch.mock.calls.filter(call => call.arguments[1]?.method === 'PUT').slice(before)
  assert.equal(writes.length, 1)
  assert.equal(JSON.parse(writes[0].arguments[1].body).config.providers[0].modelOptions['wan3.0-video'].options.duration, 23)
  assert.equal(tree.root.findByProps({ type: 'range' }).props.value, 23)
  assert.equal(tree.root.findByProps({ className: 'dsh-composer-media-options-trigger' }).props['aria-expanded'], true)
  assert.equal(tree.root.findByProps({ 'data-dsh-composer-media-mode': 'video' }).props['data-dsh-composer-media-mode'], 'video')
})

test('Magpie video families keep common parameters without a capability payload', async t => {
  const { tree } = await renderMode(t, { videoAvailable: true, videoWithoutCapabilities: true, videoModel: 'HappyHorse1.1' })
  act(() => tree.root.findByProps({ className: 'dsh-composer-media-more' }).props.onClick())
  await act(async () => tree.root.findAllByProps({ role: 'menuitem' })[1].props.onClick())
  await settle()
  const trigger = tree.root.findByProps({ className: 'dsh-composer-media-options-trigger' })
  assert.equal(trigger.props.disabled, false)
})

test('image parameters keep a stable order and quality selection persists', async t => {
  const { tree } = await renderMode(t)
  act(() => tree.root.findByProps({ className: 'dsh-composer-media-more' }).props.onClick())
  await act(async () => tree.root.findAllByProps({ role: 'menuitem' })[0].props.onClick())
  await settle()
  const trigger = tree.root.findByProps({ className: 'dsh-composer-media-options-trigger' })
  assert.match(trigger.children[0], /^自动 · high$/)
  act(() => trigger.props.onClick())
  const panel = tree.root.findByProps({ className: 'dsh-composer-media-options-panel' })
  assert.equal(panel.findByProps({ className: 'dsh-composer-media-ratio-grid' }).findAllByProps({ role: 'radio' }).length, 3)
  assert.equal(tree.root.findByProps({ 'data-dsh-media-size-mode': 'aspect' }).props['aria-pressed'], true)
  act(() => tree.root.findByProps({ 'data-dsh-media-size-mode': 'size' }).props.onClick())
  assert.equal(tree.root.findByType('input').props.value, '1024x1024')
  act(() => tree.root.findByProps({ 'data-dsh-media-size-mode': 'aspect' }).props.onClick())
  const select = tree.root.findAllByType('select').find(item => item.props.value === 'high')
  await act(async () => select.props.onChange({ target: { value: 'low' } }))
  await settle()
  assert.match(tree.root.findByProps({ className: 'dsh-composer-media-options-trigger' }).children[0], /自动 · low/)
  const post = globalThis.fetch.mock.calls.filter(call => call.arguments[1]?.method === 'POST').at(-1)
  assert.equal(JSON.parse(post.arguments[1].body).config.defaults.quality, 'low')
})

test('image ratio presets save a concrete size for generation', async t => {
  const { tree } = await renderMode(t)
  act(() => tree.root.findByProps({ className: 'dsh-composer-media-more' }).props.onClick())
  await act(async () => tree.root.findAllByProps({ role: 'menuitem' })[0].props.onClick())
  await settle()
  act(() => tree.root.findByProps({ className: 'dsh-composer-media-options-trigger' }).props.onClick())
  const ratio = tree.root.findAllByProps({ role: 'radio' }).find(item => item.children.includes('16:9'))
  await act(async () => ratio.props.onClick())
  await new Promise(resolve => setTimeout(resolve, 60))
  const post = globalThis.fetch.mock.calls.filter(call => call.arguments[1]?.method === 'POST').at(-1)
  const defaults = JSON.parse(post.arguments[1].body).config.defaults
  assert.equal(defaults.aspect, '16:9')
  assert.equal(defaults.auto, false)
  assert.equal(defaults.width, 1360)
  assert.equal(defaults.height, 768)
})
