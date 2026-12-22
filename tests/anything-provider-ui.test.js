import test from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import { act, create } from 'react-test-renderer'
import { readFileSync } from 'node:fs'
import { mountAnything, MediaModelPicker, OPEN_MEDIA_MODEL_EVENT } from '../src/anything/lib/client.js'

function settings(enabled) {
  const slots = []
  let messages
  const ctx = {
    effect: run => run(),
    locale: { register: (_, locale) => { messages = locale.en }, bind: () => key => messages[key], getSnapshot: () => ({ active: 'en' }) },
    slots: { inject: (_, run) => run(), register: (slot, view) => { if (slot.name === 'settings.models.footer') slots.push({ ...slot, view }) } },
  }
  mountAnything({ set: (_, active, start) => { if (active) start(ctx) } }, { anythingDshProviders: enabled })
  return slots
}

test('media panels bind a DSH provider, preserve manual entries and keep bindings read-only', async t => {
  const panels = settings(true)
  const disabled = settings(false)
  const original = globalThis.fetch
  globalThis.window = new EventTarget()
  const opened = []
  window.addEventListener(OPEN_MEDIA_MODEL_EVENT, event => opened.push(event.detail.kind))
  t.after(() => { delete globalThis.window; globalThis.fetch = original })
  const manual = { id: 'manual', name: 'Manual', models: ['original'], baseUrl: 'https://manual.invalid' }
  const initial = { providers: [manual], active: { providerId: manual.id, model: 'original' } }
  const state = { image: initial, audio: initial, video: initial }
  const catalog = kind => [
    { id: 'host', name: 'Host', models: ['first', 'second'].map(id => ({ id, name: id, protocol: kind + '-test' })) },
    { id: 'local/host', name: 'Local', models: [] },
  ]
  let discover
  globalThis.fetch = async (url, options) => {
    if (url.startsWith('/api/mo-image/dsh-models?')) return discover(url)
    const image = url === '/api/mo-image/config'
    if (options.body) {
      const { kind, config } = JSON.parse(options.body)
      state[image ? 'image' : kind] = config
    }
    return Response.json(image ? { config: state.image, dshProviders: catalog('image') }
      : { config: { audio: state.audio, video: state.video }, dshProviders: { audio: catalog('audio'), video: catalog('video') } })
  }
  const ids = new Set()
  for (const panel of panels) {
    const props = panel.inject()
    const { kind } = props
    let view
    await act(async () => { view = create(React.createElement(panel.view, props)) })
    const root = view.root
    const click = async node => act(async () => { await node.props.onClick() })
    const change = (key, value) => act(() => root.findByProps({ 'data-mo-dsh-select': key }).props.onChange({ target: { value } }))
    const button = text => root.findAllByType('button').findLast(node => node.children.includes(text))
    await click(root.findByProps({ 'data-mo-dsh-add': '' }))
    change('provider', 'host')
    assert.ok(button('Save').props.disabled)
    change('model', 'first')
    await click(button('Save'))
    const [first, binding] = state[kind].providers
    assert.equal(first.id, manual.id)
    assert.equal(binding.dshProvider, 'host')
    assert.equal(binding.protocol, kind + '-test')
    assert.notEqual(binding.id, 'host')
    assert.deepEqual(state[kind].active, { providerId: binding.id, model: 'first' })
    ids.add(binding.id)
    const editButtons = root.findAllByType('button').filter(node => node.children.includes('Edit'))
    assert.equal(editButtons.length, 2)
    assert.ok(root.findByProps({ 'data-mo-image-delete-provider': binding.id }))
    assert.equal(root.findAllByType('input').length, 0)
    const dshEdit = editButtons.findLast(node => Object.hasOwn(node.props, 'aria-expanded'))
    await click(dshEdit)
    assert.equal(root.findByProps({ 'data-mo-dsh-select': 'provider' }).props.value, 'host')
    assert.equal(root.findByProps({ 'data-mo-dsh-select': 'model' }).props.value, 'first')
    await click(button('Cancel'))
    await click(root.findByProps({ 'data-mo-dsh-add': '' }))
    const fetchButton = () => root.findByProps({ 'data-mo-dsh-discover': '' })
    const modelOptions = () => root.findByProps({ 'data-mo-dsh-select': 'model' }).findAllByType('option').map(item => item.props.value)
    const model = { id: 'vendor/model-2', name: 'Model Two', protocol: kind + '-test' }
    change('provider', 'host')
    discover = () => Response.json({ ok: true, models: [model] })
    await click(fetchButton())
    assert.deepEqual(modelOptions(), ['', 'first', 'second', model.id])
    let finish, pending
    discover = () => new Promise(resolve => { finish = resolve })
    act(() => { pending = fetchButton().props.onClick() })
    assert.equal(fetchButton().props.disabled, true)
    change('provider', 'local/host')
    await act(async () => { finish(Response.json({ ok: true, models: [model] })); await pending })
    assert.deepEqual(modelOptions(), [''])
    discover = () => Response.json({ ok: false }, { status: 503 })
    await click(fetchButton())
    assert.ok(root.findByProps({ role: 'alert' }))
    discover = () => Response.json({ ok: true, models: [] })
    await click(fetchButton())
    assert.ok(root.findByProps({ role: 'status' }))
    assert.ok(button('Save').props.disabled)
    let requested
    discover = url => { requested = url; return Response.json({ ok: true, models: [model] }) }
    await click(fetchButton())
    assert.equal(requested, `/api/mo-image/dsh-models?kind=${kind}&provider=local%2Fhost`)
    change('model', model.id)
    await click(button('Save'))
    const linked = state[kind].providers.at(-1)
    assert.equal(linked.dshProvider, 'local/host')
    assert.deepEqual(linked.names, { [model.id]: model.name })
    assert.deepEqual(state[kind].active, { providerId: linked.id, model: model.id })
    assert.ok(root.findAllByType('span').some(node => node.children.includes('DSH · Model Two · vendor/model-2')))
    act(() => view.update(React.createElement(panel.view, disabled.find(p => p.inject().kind === kind).inject())))
    assert.equal(root.findAllByProps({ 'data-mo-dsh-add': '' }).length, 0)
    assert.ok(root.findAllByType('button').some(node => node.children[0]?.startsWith?.('+ ')))
    await click(root.findByProps({ 'data-mo-media-options': kind }))
    assert.equal(opened.at(-1), kind)
    act(() => view.unmount())
  }
  assert.equal(ids.size, 3)
})

test('embedded image model picker manages providers and keeps the same saved config', async t => {
  const originalFetch = globalThis.fetch
  const previousWindow = globalThis.window
  const previousDocument = globalThis.document
  globalThis.window = new EventTarget()
  const fakeDocument = new EventTarget()
  fakeDocument.documentElement = { getAttribute: () => null }
  fakeDocument.body = { nodeType: 1, childNodes: [], appendChild(node) { this.childNodes.push(node); return node },
    removeChild(node) { this.childNodes = this.childNodes.filter(item => item !== node); return node },
    insertBefore(node) { this.childNodes.push(node); return node }, contains() { return false } }
  globalThis.document = fakeDocument
  t.after(() => {
    globalThis.fetch = originalFetch
    if (previousWindow) globalThis.window = previousWindow
    else delete globalThis.window
    if (previousDocument) globalThis.document = previousDocument
    else delete globalThis.document
  })
  let image = { providers: [], active: { providerId: '', model: '' } }
  const catalog = [{ id: 'host', name: 'Host', models: [{ id: 'model-1', name: 'Model One', protocol: 'image-test' }] }]
  globalThis.fetch = async (url, options) => {
    if (url === '/api/mo-image/config') {
      if (options?.body) image = JSON.parse(options.body).config
      return Response.json({ config: image, dshProviders: catalog })
    }
    if (url === '/api/mo-anything/config') return Response.json({ config: {}, presets: {}, dshProviders: { image: catalog } })
    if (url.startsWith('/api/mo-image/dsh-models?')) return Response.json({ ok: true,
      models: [{ id: 'model-2', name: 'Model Two', protocol: 'image-test' }] })
    return Response.json({})
  }
  const tText = key => key
  let view
  await act(async () => {
    view = create(React.createElement(MediaModelPicker, {
      embedded: true, sections: [{ kind: 'image', menu: 'media.category.image', title: 'nav' }],
      t: tText, language: 'en', dshEnabled: true,
      store: image, setStore: () => {}, media: { config: {}, presets: {}, loaded: true, error: '' },
      onClose: () => {},
    }), { createNodeMock: () => ({ addEventListener() {}, removeEventListener() {}, showModal() {},
      close() {}, querySelector() { return null }, querySelectorAll() { return [] },
      contains() { return false }, focus() {}, getBoundingClientRect() { return { top: 0, left: 0, right: 0, bottom: 0 } } }) })
  })
  const root = view.root
  const menuStyle = root.findByProps({ id: 'mo-media-model-menu' }).props.style
  assert.equal(menuStyle.maxHeight, 'none')
  assert.equal(menuStyle.overflow, 'visible')
  const click = async node => act(async () => { await node.props.onClick() })
  const byText = text => root.findAllByType('button').findLast(node =>
    node.children.includes(text) || node.findAllByType('span').some(span => span.children.includes(text)))
  assert.equal(byText('media.category.image'), undefined, 'do not ask for the selected category twice')
  const providerRow = byText('form.provider')
  assert.ok(providerRow, 'provider row is present in the embedded image picker')
  await click(providerRow)
  assert.equal(root.findAllByProps({ 'data-mo-media-options': 'image' }).length, 0, 'do not nest the picker inside itself')
  await click(root.findByProps({ 'data-mo-dsh-add': '' }))
  const change = (key, value) => act(() => root.findByProps({ 'data-mo-dsh-select': key })
    .props.onChange({ target: { value } }))
  change('provider', 'host')
  const fetchButton = () => root.findByProps({ 'data-mo-dsh-discover': '' })
  await click(fetchButton())
  change('model', 'model-2')
  await click(byText('form.save'))
  assert.equal(image.providers.at(-1).dshProvider, 'host')
  assert.deepEqual(image.active, { providerId: image.providers.at(-1).id, model: 'model-2' })
  act(() => view.unmount())
})

test('embedded provider add forms use a marked nested dialog', () => {
  const source = readFileSync(new URL('../src/anything/lib/client.js', import.meta.url), 'utf8')
  const rows = source.slice(source.indexOf('function providerSettingsRows'), source.indexOf('function ModelSettingsPage'))
  assert.match(rows, /dialogAdd/)
  assert.match(rows, /PresetDialog/)
  assert.match(rows, /marker: 'data-mo-provider-dialog'/)
  const menu = source.slice(source.indexOf('function ModelPickerView'), source.indexOf('function MediaModelPicker'))
  assert.match(menu, /closest\('\[data-mo-provider-dialog\]'\)/)
  assert.match(menu, /data-mo-provider-dialog\]\[open\]/)
})

test('media dialog host renders from its own props only', () => {
  const source = readFileSync(new URL('../src/anything/lib/client.js', import.meta.url), 'utf8')
  const start = source.indexOf('function MediaModelDialogHost')
  const end = source.indexOf('function ModelSelectChevron', start)
  assert.ok(start >= 0 && end > start)
  const body = source.slice(start, end)
  assert.match(body, /dshEnabled/)
  assert.doesNotMatch(body, /props\./, 'the host must not reference a destructured props object')
})
