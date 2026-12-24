import test from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import { act, create } from 'react-test-renderer'
import {
  ComposerMediaMode, MediaModelControl, MediaModelPicker,
  isMediaGenerationModel, mediaModels, mediaOutputKind, mediaParameterSpec, mediaParameterValue, MEDIA_MODE_STYLES,
} from '../src/media-mode.js'

const h = React.createElement
const translate = key => key
const image = { id: 'gpt-image-1', name: 'GPT Image', optionSpec: {
  aspect: { choices: ['auto', '1:1', '16:9'], default: 'auto' },
  quality: { choices: ['auto', 'high'], default: 'auto' },
  background: { choices: ['preserve', 'transparent'], default: 'preserve' },
} }
const video = { id: 'sora-2', name: 'Sora 2', optionSpec: {
  ratio: { choices: ['auto', '16:9'], default: 'auto' },
  duration: { type: 'number', min: 4, max: 15, default: 10, unit: 's' },
} }

function directoryWith(groups, current = { provider: 'magpie', model: 'chat' }) {
  const listeners = new Set()
  let snapshot = { groups, current, status: 'ready' }
  return {
    store: {
      subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
      getSnapshot: () => snapshot,
    },
    load: async () => snapshot,
    update(patch) { snapshot = { ...snapshot, ...patch }; for (const fn of listeners) fn() },
  }
}

function aggregated(directory, kind) {
  const groups = directory.store.getSnapshot().groups.map(group => ({
    provider: { id: group.id, name: group.name || group.id },
    models: [{ id: `${group.id}-${kind}`, name: `${group.id} ${kind}`, providerId: group.id }],
  }))
  return { scope: 'all', groups, models: groups.flatMap(group => group.models) }
}

function composer(draft = '', initial = {}) {
  const listeners = new Set()
  let snapshot = { phase: initial.phase || 'plain', draft, draftRev: 0, ...(initial.claim ? { claim: initial.claim } : {}) }
  let lastCommand = initial.command
  const update = patch => {
    snapshot = { ...snapshot, ...patch, draftRev: snapshot.draftRev + 1 }
    for (const fn of listeners) fn()
  }
  const input = {
    state: { getSnapshot: () => snapshot, subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) } },
    focus() {},
    beginCommand(claim, span) {
      assert.equal(span.start, 0)
      assert.equal(span.draftRev, snapshot.draftRev)
      const rest = snapshot.draft.slice(span.end)
      lastCommand = claim
      update({ claim: { name: claim.name, token: claim.token, ...(claim.hint === undefined ? {} : { hint: claim.hint }) }, phase: 'claimed', draft: (claim.addedSpace ? claim.token : claim.token.trimEnd()) + rest })
      return true
    },
  }
  const scope = { bail(ctx, event, { guard }) {
    assert.equal(ctx, scope)
    assert.equal(event, 'slash/input-consume-token')
    assert.deepEqual(guard.span, { start: 0, end: lastCommand?.addedSpace === false ? 1 : 2, draftRev: snapshot.draftRev })
    update({ phase: 'plain', claim: undefined, draft: snapshot.draft.slice(snapshot.claim.token.trimEnd().length + guard.span.end - 1) })
    return true
  } }
  return { input, scope, update, command: () => lastCommand }
}

function render(t, element, options) {
  let tree
  if (element.type === ComposerMediaMode && !element.props.input) element = React.cloneElement(element, composer())
  act(() => { tree = create(element, options) })
  t.after(() => { act(() => tree.unmount()) })
  return tree
}

test('the native input submits the exact selected provider and options and never delegates on failure', async t => {
  const binding = composer('preserve this draft')
  const sent = [], previews = []
  const directory = directoryWith([{ id: 'a', models: [image] }, { id: 'b', models: [image] }])
  const tree = render(t, h(ComposerMediaMode, {
    ...binding, sessionId: 's', directory, sections: ['image'], t: translate, preview: file => previews.push(file),
    generate: async request => {
      sent.push(request)
      return sent.length === 1 ? { ok: false, error: { code: 'chatToolbox/media-payment', message: 'private' } }
        : { ok: true, value: { path: 'generated-media/test.png' } }
    },
  }))
  act(() => tree.root.findByProps({ className: 'dct-media-more' }).props.onClick())
  act(() => tree.root.findByProps({ role: 'menuitem' }).props.onClick())
  act(() => tree.root.findByType(MediaModelControl).props.onSelect('b/gpt-image-1'))
  act(() => tree.root.findByProps({ className: 'dct-media-options-trigger' }).props.onClick())
  act(() => tree.root.findByType('select').props.onChange({ target: { value: '1' } }))
  const claim = binding.command()
  const { draft } = binding.input.state.getSnapshot()
  assert.deepEqual(Object.keys(binding.input.state.getSnapshot().claim), ['name', 'token', 'hint'])
  assert.equal(draft, claim.token + 'preserve this draft')
  act(() => binding.update({ phase: 'submitting' }))
  assert.deepEqual(await claim.submit('preserve this draft'), { kind: 'error', text: 'media.credit' })
  assert.equal(binding.input.state.getSnapshot().draft, draft)
  assert.deepEqual(sent, [{ sessionId: 's', kind: 'image', providerId: 'b', modelId: image.id,
    prompt: 'preserve this draft', options: { aspect: 'auto', background: 'preserve', quality: 'high' } }])
  assert.deepEqual(previews, [])
  assert.equal((await claim.submit('preserve this draft')).kind, 'success')
  assert.deepEqual(previews, ['generated-media/test.png'])
  act(() => binding.update({ phase: 'plain', draft: '', claim: undefined }))
  assert.equal(tree.root.findAllByProps({ className: 'dct-media-chip' }).length, 0)
  assert.equal((await claim.submit('stale')).kind, 'error')
  assert.equal(sent.length, 2)
})

test('video sends only declared values and exiting preserves preexisting text', async t => {
  const binding = composer(' original')
  const sent = []
  const tree = render(t, h(ComposerMediaMode, {
    ...binding, sessionId: 's', directory: directoryWith([{ id: 'provider', models: [video] }]), sections: ['video'], t: translate,
    generate: async request => { sent.push(request); throw new Error('private') },
  }))
  act(() => tree.root.findByProps({ className: 'dct-media-more' }).props.onClick())
  act(() => tree.root.findByProps({ role: 'menuitem' }).props.onClick())
  const claim = binding.command()
  act(() => tree.root.findByProps({ className: 'dct-media-options-trigger' }).props.onClick())
  act(() => tree.root.findByProps({ type: 'range' }).props.onChange({ target: { value: '8' } }))
  assert.deepEqual(await claim.submit(' '), { kind: 'error', text: 'media.prompt' })
  assert.deepEqual(await claim.submit('original'), { kind: 'error', text: 'media.failed' })
  assert.deepEqual(sent, [{ sessionId: 's', kind: 'video', providerId: 'provider', modelId: video.id,
    prompt: 'original', options: { ratio: 'auto', duration: 8 } }])
  act(() => tree.root.findByProps({ className: 'dct-media-close' }).props.onClick())
  assert.equal(binding.input.state.getSnapshot().draft, ' original')
  assert.equal(binding.input.state.getSnapshot().phase, 'plain')
})

test('restores a media mode left claimed by a hot refresh', async t => {
  const oldClaim = { name: 'dct-image', token: '/dct-image ', hint: 'media.hint' }
  const binding = composer('/dct-image a preserved prompt', { phase: 'claimed', claim: oldClaim })
  const sent = []
  const tree = render(t, h(ComposerMediaMode, {
    ...binding, sessionId: 's', directory: directoryWith([{ id: 'provider', models: [image] }]), sections: ['image'], t: translate,
    generate: async request => { sent.push(request); return { ok: true, value: { path: 'generated-media/test.png' } } },
  }))
  await act(async () => { await new Promise(resolve => queueMicrotask(resolve)) })
  const state = binding.input.state.getSnapshot()
  assert.equal(state.phase, 'claimed')
  assert.notEqual(state.claim, oldClaim)
  assert.match(state.draft, /^\/dct-image a preserved prompt$/)
  assert.equal(tree.root.findByType(MediaModelControl).props.mode, 'image')
  assert.equal((await binding.command().submit('a preserved prompt')).kind, 'success')
  assert.deepEqual(sent[0], { sessionId: 's', kind: 'image', providerId: 'provider', modelId: image.id,
    prompt: 'a preserved prompt', options: { aspect: 'auto', background: 'preserve', quality: 'auto' } })
})

test('claims a persisted media command draft without duplicating its token', async t => {
  const binding = composer('/dct-image a preserved prompt')
  const tree = render(t, h(ComposerMediaMode, {
    ...binding, sessionId: 's', directory: directoryWith([{ id: 'provider', models: [image] }]), sections: ['image'], t: translate,
  }))
  await act(async () => { await new Promise(resolve => queueMicrotask(resolve)) })
  const state = binding.input.state.getSnapshot()
  assert.equal(state.phase, 'claimed')
  assert.equal(state.draft, '/dct-image a preserved prompt')
  assert.equal(tree.root.findByType(MediaModelControl).props.mode, 'image')
})

test('image and video catalogs both aggregate providers', () => {
  const groups = [
    { id: 'magpie', name: 'Magpie', models: [
      { id: 'chat', inputModalities: ['image'] }, image,
      { id: 'declared-image', output_modalities: ['image-generation'] },
      { id: 'declared-video', supported_endpoint_types: ['video-generation'] },
      { id: 'image-output-but-video-name', outputKind: 'image', name: 'sora-2' },
      video,
    ] },
    { id: 'other', models: [{ id: 'dall-e-3' }] },
  ]
  const snapshot = { groups, current: { provider: 'magpie', model: 'chat' } }
  const images = mediaModels(snapshot, 'image')
  assert.equal(images.scope, 'all')
  assert.deepEqual(images.models.map(model => model.id),
    ['gpt-image-1', 'declared-image', 'image-output-but-video-name', 'dall-e-3'])
  assert.deepEqual(images.groups.map(group => group.provider.id), ['magpie', 'other'])
  assert.ok(images.groups.every(group => group.models.every(model => model.providerId === group.provider.id)))
  assert.deepEqual(mediaModels(snapshot, 'video').models.map(model => model.id), ['declared-video', 'sora-2'])
  assert.equal(mediaModels(snapshot, 'image', 'missing').provider, null)
  assert.equal(mediaOutputKind({ architecture: { output_modalities: ['image'] } }), 'image')
  assert.equal(mediaOutputKind({ generationKind: 'video' }), 'video')
  assert.equal(mediaOutputKind({ capabilities: { modalities: { output: ['image'] } } }), 'image')
  assert.equal(isMediaGenerationModel({ id: 'text-vision', inputModalities: ['image', 'text'] }, 'image'), false)
  assert.equal(isMediaGenerationModel({ id: 'unknown-chat' }, 'image'), false)
  assert.equal(isMediaGenerationModel({ id: 'sora-2', outputKind: 'text' }, 'video'), false)
  assert.equal(isMediaGenerationModel({ id: 'doubao-seedream-4-0' }, 'image'), true)
  assert.equal(isMediaGenerationModel({ id: 'doubao-seedance-1-0-pro' }, 'video'), true)
})

test('parameter specs contain only declared choices, ranges and valid defaults', () => {
  assert.deepEqual(mediaParameterSpec('image').fields, [])
  assert.deepEqual(mediaParameterSpec('image', {}).fields, [])
  const spec = mediaParameterSpec('video', { optionSpec: {
    ratio: { choices: ['16:9', '9:16'], default: '9:16' },
    quality: { choices: ['720P', '1080P'] },
    duration: { type: 'number', choices: [5, 10] },
    steps: { type: 'number', min: 5, max: 12, default: 20 },
    ignored: { choices: ['x'], picker: false },
  } })
  assert.deepEqual(spec.fields.map(field => field.key), ['ratio', 'quality', 'duration', 'steps'])
  assert.deepEqual(spec.fields[0].choices.map(choice => choice.value), ['16:9', '9:16'])
  assert.equal(mediaParameterValue(spec.fields[0], {}), '9:16')
  assert.equal(mediaParameterValue(spec.fields[1], {}), undefined)
  assert.equal(spec.fields[2].kind, 'select')
  assert.deepEqual(spec.fields[2].choices.map(choice => choice.value), [5, 10])
  assert.equal(spec.fields[3].kind, 'range')
  assert.equal(mediaParameterValue(spec.fields[3], {}), undefined)
  assert.equal(mediaParameterValue(spec.fields[3], { steps: 20 }), undefined)
  assert.equal(mediaParameterValue(spec.fields[3], { steps: 8 }), 8)
})

test('all media surfaces mirror the native menu material and row metrics', () => {
  for (const pattern of [
    /\.dct-media-popup\{[^}]*padding:4px/,
    /\.dct-media-popup\{[^}]*border-radius:var\(--dsw-radius-lg/,
    /\.dct-media-popup\{[^}]*box-shadow:var\(--dsw-elevation-prominent/,
    /\.dct-media-popup\{[^}]*z-index:1100/,
    /\.dct-media-popup\{[^}]*--dsw-elevation-stroke-color:var\(--dsw-alias-border-l1/,
    /\.dct-media-popup::before\{[^}]*var\(--dsw-menu-surface-fill/,
    /\.dct-media-menu-item\{[^}]*min-height:34px[^}]*padding:6px 8px[^}]*font-size:13px;line-height:20px/,
    /\.dct-media-model-row\{[^}]*min-height:34px[^}]*padding:5px 7px[^}]*font-size:13px;line-height:18px/,
    /\.dct-media-model-row\[aria-checked=true\]\{background:transparent;color:var\(--dsw-alias-label-primary/,
    /\.dct-media-provider\{position:sticky;top:0/,
    /\.dct-media-provider\{[^}]*background:transparent/,
    /\.dct-media-provider\[data-stuck\]\{background:var\(--dsw-alias-menu-group-header-fill/,
    /\.dct-media-error\{[^}]*margin-bottom:3px[^}]*padding:6px 7px[^}]*var\(--dsw-alias-interactive-bg-hover-danger/,
    /\.dct-media-range-track\{[^}]*height:20px[^}]*var\(--dsw-alias-brand-primary/,
    /\.dct-media-range input\[type=range\]:active\{cursor:grabbing/,
  ]) assert.match(MEDIA_MODE_STYLES, pattern)
  assert.doesNotMatch(MEDIA_MODE_STYLES, /\.dct-media-search\{[^}]*border-bottom/)
  assert.match(MEDIA_MODE_STYLES, /@media\(forced-colors:active\)/)
})

test('more, image options and video options all use the shared native surface', t => {
  const directory = directoryWith([{ id: 'magpie', models: [image, video] }])
  const tree = render(t, h(ComposerMediaMode, { sessionId: 's', directory, sections: ['image', 'video'], t: translate, locked: false }))
  act(() => tree.root.findByProps({ className: 'dct-media-more' }).props.onClick())
  assert.equal(tree.root.findByProps({ className: 'dct-media-popup dct-media-menu', role: 'menu' }).props.className,
    'dct-media-popup dct-media-menu')
  act(() => tree.root.findAllByProps({ role: 'menuitem' })[0].props.onClick())
  act(() => tree.root.findByProps({ className: 'dct-media-options-trigger' }).props.onClick())
  assert.ok(tree.root.findByProps({ className: 'dct-media-popup dct-media-params', role: 'dialog' }))
  assert.ok(tree.root.findByProps({ className: 'dct-media-ratio-grid' }))
  act(() => tree.root.findByProps({ className: 'dct-media-close' }).props.onClick())
  act(() => tree.root.findByProps({ className: 'dct-media-more' }).props.onClick())
  act(() => tree.root.findAllByProps({ role: 'menuitem' })[1].props.onClick())
  act(() => tree.root.findByProps({ className: 'dct-media-options-trigger' }).props.onClick())
  assert.ok(tree.root.findByProps({ className: 'dct-media-popup dct-media-params', role: 'dialog' }))
  assert.ok(tree.root.findByProps({ className: 'dct-media-range-control' }))
})

test('more menu enters image or video mode and the close button restores ellipsis', async t => {
  const directory = directoryWith([{ id: 'magpie', models: [image, video] }])
  const tree = render(t, h(ComposerMediaMode, { sessionId: 's', directory, sections: ['image', 'video'], t: translate, locked: false }))
  for (const [index, kind] of ['image', 'video'].entries()) {
    act(() => tree.root.findByProps({ className: 'dct-media-more' }).props.onClick())
    const items = tree.root.findAllByProps({ role: 'menuitem' })
    assert.equal(items.length, 2)
    await act(async () => items[index].props.onClick())
    assert.equal(tree.root.findByProps({ className: 'dct-media-chip' }).props['aria-label'], `media.${kind}`)
    assert.equal(tree.root.findAllByProps({ className: 'dct-media-close' }).length, 1)
    await act(async () => tree.root.findByProps({ className: 'dct-media-close' }).props.onClick())
    assert.equal(tree.root.findByProps({ className: 'dct-media-more' }).children[0], '···')
  }
})

test('image and video parameter popovers update their compact summaries', t => {
  const directory = directoryWith([{ id: 'magpie', models: [image, video] }])
  const tree = render(t, h(ComposerMediaMode, { sessionId: 's', directory, sections: ['image', 'video'], t: translate, locked: false }))
  act(() => tree.root.findByProps({ className: 'dct-media-more' }).props.onClick())
  act(() => tree.root.findAllByProps({ role: 'menuitem' })[0].props.onClick())
  act(() => tree.root.findByProps({ className: 'dct-media-options-trigger' }).props.onClick())
  assert.equal(tree.root.findAllByProps({ className: 'dct-media-ratio' }).length, 3)
  act(() => tree.root.findAllByProps({ className: 'dct-media-ratio' }).find(item => item.children.includes('16:9')).props.onClick())
  act(() => tree.root.findByType('select').props.onChange({ target: { value: '1' } }))
  act(() => tree.root.findAllByProps({ className: 'dct-media-segment' })[0]
    .findAllByType('button')[1].props.onClick())
  assert.equal(tree.root.findAllByProps({ role: 'radio' }).filter(item => item.props['aria-checked']).length, 1)
  assert.match(tree.root.findByProps({ className: 'dct-media-options-trigger' }).children[1].children[0], /16:9 · high/)
  act(() => tree.root.findByProps({ className: 'dct-media-close' }).props.onClick())
  act(() => tree.root.findByProps({ className: 'dct-media-more' }).props.onClick())
  act(() => tree.root.findAllByProps({ role: 'menuitem' })[1].props.onClick())
  act(() => tree.root.findByProps({ className: 'dct-media-options-trigger' }).props.onClick())
  const range = tree.root.findByProps({ type: 'range' })
  assert.equal(range.props.min, 4)
  assert.equal(range.props.max, 15)
  act(() => range.props.onChange({ target: { value: '12' } }))
  assert.match(tree.root.findByProps({ className: 'dct-media-options-trigger' }).children[1].children[0], /12s/)
})

test('parameter controls stay hidden without a selected model or declared parameters', async t => {
  const empty = render(t, h(ComposerMediaMode, { sessionId: 's', directory: directoryWith([]), sections: ['image'], t: translate, locked: false }))
  act(() => empty.root.findByProps({ className: 'dct-media-more' }).props.onClick())
  await act(async () => empty.root.findAllByProps({ role: 'menuitem' })[0].props.onClick())
  assert.equal(empty.root.findAllByProps({ className: 'dct-media-options-trigger' }).length, 0)
  assert.equal(empty.root.findAllByProps({ className: 'dct-media-params' }).length, 0)
  const noMetadata = render(t, h(ComposerMediaMode, {
    sessionId: 's', directory: directoryWith([{ id: 'dall-e-3' }]), sections: ['image'], t: translate, locked: false,
  }))
  act(() => noMetadata.root.findByProps({ className: 'dct-media-more' }).props.onClick())
  await act(async () => noMetadata.root.findAllByProps({ role: 'menuitem' })[0].props.onClick())
  assert.equal(noMetadata.root.findAllByProps({ className: 'dct-media-options-trigger' }).length, 0)
})

test('switching models replaces fields and clears prior values in the same render', async t => {
  const first = { id: 'image-a', outputKind: 'image', optionSpec: {
    aspect: { choices: ['auto', '1:1'], default: 'auto' }, quality: { choices: ['low', 'high'], default: 'low' },
  } }
  const second = { id: 'image-b', outputKind: 'image', optionSpec: { resolution: { choices: ['720P'], default: '720P' } } }
  const tree = render(t, h(ComposerMediaMode, {
    sessionId: 's', directory: directoryWith([{ id: 'magpie', models: [first, second] }]),
    sections: ['image'], t: translate, locked: false,
  }))
  act(() => tree.root.findByProps({ className: 'dct-media-more' }).props.onClick())
  await act(async () => tree.root.findAllByProps({ role: 'menuitem' })[0].props.onClick())
  act(() => tree.root.findByProps({ className: 'dct-media-options-trigger' }).props.onClick())
  act(() => tree.root.findAllByProps({ className: 'dct-media-ratio' })[1].props.onClick())
  act(() => tree.root.findByType('select').props.onChange({ target: { value: '1' } }))
  assert.match(tree.root.findByProps({ className: 'dct-media-options-trigger' }).children[1].children[0], /1:1 · high/)
  act(() => tree.root.findByType(MediaModelControl).props.onSelect('magpie/image-b'))
  assert.equal(tree.root.findAllByProps({ className: 'dct-media-ratio-grid' }).length, 0)
  assert.equal(tree.root.findByType('select').props.value, '0')
  assert.equal(tree.root.findByProps({ className: 'dct-media-options-trigger' }).children[1].children[0], '720P')
  act(() => tree.root.findByType(MediaModelControl).props.onSelect('magpie/image-a'))
  assert.equal(tree.root.findAllByProps({ className: 'dct-media-ratio' })[0].props['aria-pressed'], true)
  assert.equal(tree.root.findByType('select').props.value, '0')
})

test('missing defaults stay unset and invalid ranges never become sliders', async t => {
  const model = { id: 'image-a', outputKind: 'image', optionSpec: {
    quality: { choices: ['low', 'high'] }, duration: { type: 'number', min: 10, max: 5 },
  } }
  const spec = mediaParameterSpec('image', model)
  assert.equal(spec.fields.find(field => field.key === 'duration').kind, 'number')
  const tree = render(t, h(ComposerMediaMode, {
    sessionId: 's', directory: directoryWith([{ id: 'magpie', models: [model] }]),
    sections: ['image'], t: translate, locked: false,
  }))
  act(() => tree.root.findByProps({ className: 'dct-media-more' }).props.onClick())
  await act(async () => tree.root.findAllByProps({ role: 'menuitem' })[0].props.onClick())
  assert.equal(tree.root.findByProps({ className: 'dct-media-options-trigger' }).children[1].children[0], 'media.unset')
  act(() => tree.root.findByProps({ className: 'dct-media-options-trigger' }).props.onClick())
  assert.equal(tree.root.findByType('select').props.value, '')
  assert.equal(tree.root.findAllByProps({ type: 'range' }).length, 0)
  assert.equal(tree.root.findByProps({ type: 'number' }).props.value, '')
  act(() => tree.root.findByType('select').props.onChange({ target: { value: '1' } }))
  assert.equal(tree.root.findByProps({ className: 'dct-media-options-trigger' }).children[1].children[0], 'high')
})

test('generation model picker searches and selects without changing the chat directory', t => {
  const selected = []
  const catalog = { provider: { id: 'magpie', name: 'Magpie' }, models: [image, { id: 'dall-e-3', name: 'DALL E' }] }
  const tree = render(t, h(MediaModelPicker, { kind: 'image', catalog, selected: image, t: translate, locked: false, onSelect: id => selected.push(id) }))
  assert.equal(tree.root.findAllByProps({ role: 'menuitemradio' }).length, 2)
  assert.ok(tree.root.findByProps({ className: 'dct-media-search-row' }))
  assert.ok(tree.root.findByProps({ className: 'dct-media-provider' }))
  assert.equal(tree.root.findByProps({ className: 'dct-media-provider' }).props['data-stuck'], undefined)
  assert.ok(tree.root.findByProps({ className: 'dct-media-model-check' }).findByType('svg'))
  act(() => tree.root.findByType('input').props.onChange({ target: { value: 'dall' } }))
  const rows = tree.root.findAllByProps({ role: 'menuitemradio' })
  assert.equal(rows.length, 1)
  act(() => rows[0].props.onClick())
  assert.deepEqual(selected, ['magpie/dall-e-3'])
  act(() => tree.root.findByProps({ className: 'dct-media-search-clear' }).props.onClick())
  assert.equal(tree.root.findAllByProps({ role: 'menuitemradio' }).length, 2)
  act(() => tree.root.findByProps({ className: 'dct-media-model-list' }).props.onScroll({ currentTarget: { scrollTop: 12 } }))
  assert.equal(tree.root.findByProps({ className: 'dct-media-provider' }).props['data-stuck'], true)
  act(() => tree.root.findByType('input').props.onChange({ target: { value: 'missing' } }))
  assert.equal(tree.root.findByProps({ role: 'status' }).children[0], 'media.noMatches')
  tree.update(h(MediaModelPicker, { key: 'video', kind: 'video', catalog: { provider: { id: 'magpie', name: 'Magpie' }, models: [video] },
    selected: video, t: translate, locked: false, onSelect() {} }))
  assert.equal(tree.root.findByProps({ role: 'menuitemradio' }).children[0].children[0], 'Sora 2')
  assert.ok(tree.root.findByProps({ className: 'dct-media-search-row' }))
  assert.ok(tree.root.findByProps({ className: 'dct-media-provider' }))
})

test('more menu closes on Escape and returns focus to its trigger', t => {
  const ownerDocument = new EventTarget()
  let focused = 0
  const directory = directoryWith([{ id: 'magpie', models: [image] }])
  const tree = render(t, h(ComposerMediaMode, { sessionId: 's', directory, sections: ['image'], t: translate, locked: false }), {
    createNodeMock: node => {
      if (node.props.className === 'dct-media') return { ownerDocument, contains: () => true }
      if (node.props.className === 'dct-media-popup dct-media-menu') return { querySelector: () => null }
      if (node.type === 'button') return { focus: () => { focused += 1 } }
      return null
    },
  })
  act(() => tree.root.findByProps({ className: 'dct-media-more' }).props.onClick())
  assert.equal(tree.root.findAllByProps({ className: 'dct-media-popup dct-media-menu' }).length, 1)
  const event = new Event('keydown', { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'key', { value: 'Escape' })
  act(() => { ownerDocument.dispatchEvent(event) })
  assert.equal(tree.root.findAllByProps({ className: 'dct-media-popup dct-media-menu' }).length, 0)
  assert.equal(focused, 1)
})

test('image aggregation skips chat-only changes and refreshes for new providers', async t => {
  const signals = []
  const directory = directoryWith([{ id: 'magpie', models: [image] }, { id: 'other', models: [image] }])
  const tree = render(t, h(ComposerMediaMode, {
    sessionId: 's', directory, sections: ['image'], t: translate, locked: false,
    loadModels: async (kind, signal) => { signals.push(signal); return aggregated(directory, kind) },
  }))
  act(() => tree.root.findByProps({ className: 'dct-media-more' }).props.onClick())
  await act(async () => { tree.root.findAllByProps({ role: 'menuitem' })[0].props.onClick() })
  assert.deepEqual(tree.root.findByType(MediaModelControl).props.catalog.models.map(model => model.id), ['magpie-image', 'other-image'])
  act(() => directory.update({ current: { provider: 'other', model: 'chat' } }))
  await act(async () => {})
  assert.equal(signals.length, 1)
  assert.equal(signals[0].aborted, false)
  act(() => directory.update({ groups: [...directory.store.getSnapshot().groups, { id: 'third', models: [] }] }))
  await act(async () => {})
  assert.equal(signals.length, 2)
  assert.equal(signals[0].aborted, true)
  assert.deepEqual(tree.root.findByType(MediaModelControl).props.catalog.models.map(model => model.id),
    ['magpie-image', 'other-image', 'third-image'])
  act(() => tree.root.findByProps({ className: 'dct-media-close' }).props.onClick())
  assert.equal(signals.at(-1).aborted, true)
})

test('video aggregation refreshes on provider additions, removals and reconnection', async t => {
  const signals = []
  const directory = directoryWith([{ id: 'magpie', models: [video] }, { id: 'other', models: [video] }])
  const tree = render(t, h(ComposerMediaMode, {
    sessionId: 's', directory, sections: ['video'], t: translate, locked: false,
    loadModels: async (kind, signal) => { signals.push(signal); return aggregated(directory, kind) },
  }))
  act(() => tree.root.findByProps({ className: 'dct-media-more' }).props.onClick())
  await act(async () => { tree.root.findAllByProps({ role: 'menuitem' })[0].props.onClick() })
  assert.deepEqual(tree.root.findByType(MediaModelControl).props.catalog.models.map(model => model.id), ['magpie-video', 'other-video'])
  act(() => directory.update({ current: { provider: 'other', model: 'chat' } }))
  await act(async () => {})
  assert.equal(signals.length, 1)
  act(() => directory.update({ groups: [...directory.store.getSnapshot().groups, { id: 'third', models: [] }] }))
  await act(async () => {})
  assert.equal(signals.length, 2)
  assert.equal(signals[0].aborted, true)
  act(() => directory.update({ groups: directory.store.getSnapshot().groups.filter(group => group.id !== 'other') }))
  await act(async () => {})
  assert.equal(signals.length, 3)
  assert.equal(tree.root.findByType(MediaModelControl).props.selected.providerId, 'magpie')
  act(() => directory.update({ status: 'loading' }))
  act(() => directory.update({ status: 'ready' }))
  await act(async () => {})
  assert.equal(signals.length, 5)
  act(() => tree.root.findByProps({ className: 'dct-media-close' }).props.onClick())
  assert.equal(signals.at(-1).aborted, true)
})

test('model picker exposes loading, failure and retry states without provider details', t => {
  let retries = 0
  const props = { kind: 'video', catalog: { provider: null, models: [video] }, t: translate, locked: false, onSelect() {} }
  const tree = render(t, h(MediaModelPicker, { ...props, failed: true, onRetry: () => { retries += 1 } }))
  assert.equal(tree.root.findByProps({ role: 'alert' }).children[0].children[0], 'media.loadFailed')
  assert.equal(tree.root.findAllByProps({ role: 'menuitemradio' }).length, 1)
  act(() => tree.root.findByProps({ className: 'dct-media-retry' }).props.onClick())
  assert.equal(retries, 1)
  tree.update(h(MediaModelPicker, { ...props, loading: true }))
  assert.equal(tree.root.findByProps({ role: 'status' }).children[0], 'media.loading')
})

test('grouped image models preserve provider identity for duplicate model ids', t => {
  const shared = { id: 'shared-image', name: 'Shared image' }
  const groups = [
    { provider: { id: 'alpha', name: 'Alpha' }, models: [{ ...shared, providerId: 'alpha' }] },
    { provider: { id: 'beta', name: 'Beta' }, models: [{ ...shared, providerId: 'beta' }] },
  ]
  const selected = []
  const tree = render(t, h(MediaModelPicker, {
    kind: 'image', catalog: { scope: 'all', groups, models: groups.flatMap(group => group.models) },
    selected: { ...shared, providerId: 'beta' }, t: translate, locked: false, onSelect: id => selected.push(id),
  }))
  const rows = tree.root.findAllByProps({ role: 'menuitemradio' })
  assert.deepEqual(rows.map(row => row.props['aria-checked']), [false, true])
  act(() => rows[1].props.onClick())
  assert.deepEqual(selected, ['beta/shared-image'])
})

test('an appended model keeps its actual provider key after group deduplication', t => {
  const selected = []
  const models = [{ id: 'gpt-image-1', providerId: 'magpie' }, { id: 'magpie-alt-image', providerId: 'magpie-alt' }]
  const tree = render(t, h(MediaModelPicker, {
    kind: 'image', catalog: { scope: 'all', groups: [{ provider: { id: 'magpie', name: 'Magpie' }, models }], models },
    selected: models[0], t: translate, locked: false, onSelect: id => selected.push(id),
  }))
  act(() => tree.root.findAllByProps({ role: 'menuitemradio' })[1].props.onClick())
  assert.deepEqual(selected, ['magpie-alt/magpie-alt-image'])
})

test('native model trigger is borrowed only in media mode and restored on disposal', async t => {
  const container = () => ({ nodeType: 1, children: [], createNodeMock: () => null })
  const attrs = { title: 'Chat', 'aria-label': 'Select chat', 'aria-haspopup': 'menu', 'aria-expanded': 'false', 'aria-controls': null, 'data-dct-media-model': null }
  const ownerDocument = new EventTarget()
  const trigger = Object.assign(new EventTarget(), container(), {
    parentElement: container(), ownerDocument,
    getAttribute: key => attrs[key] ?? null,
    setAttribute: (key, value) => { attrs[key] = value },
    removeAttribute: key => { attrs[key] = null },
    contains: () => true, focus: () => { focused += 1 },
  })
  let focused = 0
  const card = { querySelector: () => trigger }
  const directory = directoryWith([{ id: 'magpie', models: [image] }])
  const selected = []
  let tree
  act(() => { tree = create(h(MediaModelControl, {
    mode: 'image', directory, catalog: mediaModels(directory.store.getSnapshot(), 'image'), selected: image,
    t: translate, locked: false, onSelect: id => selected.push(id),
  }), { createNodeMock: node => node.type === 'span' && node.props.hidden ? { closest: () => card } : null }) })
  t.after(() => { act(() => tree.unmount()); assert.equal(attrs.title, 'Chat'); assert.equal(attrs['aria-label'], 'Select chat') })
  await act(async () => {})
  assert.equal(attrs.title, 'GPT Image')
  assert.equal(trigger.children[0].props.children, 'GPT Image')
  await act(async () => { trigger.dispatchEvent(new Event('click', { bubbles: true, cancelable: true })) })
  assert.equal(attrs['aria-expanded'], 'true')
  assert.equal(tree.root.findAllByProps({ role: 'menuitemradio' }).length, 1)
  const escape = new Event('keydown', { bubbles: true, cancelable: true })
  Object.defineProperty(escape, 'key', { value: 'Escape' })
  act(() => { ownerDocument.dispatchEvent(escape) })
  assert.equal(attrs['aria-expanded'], 'false')
  assert.equal(focused, 1)
  await act(async () => { trigger.dispatchEvent(new Event('click', { bubbles: true, cancelable: true })) })
  act(() => tree.root.findByProps({ role: 'menuitemradio' }).props.onClick())
  assert.deepEqual(selected, ['magpie/gpt-image-1'])
  assert.equal(attrs['aria-expanded'], 'false')
})

test('composer merges image and video model selection into the native trigger', async t => {
  const previousDocument = globalThis.document
  globalThis.document = new EventTarget()
  const container = () => ({ nodeType: 1, children: [], createNodeMock: () => null })
  const attrs = { title: 'Chat', 'aria-label': 'Select chat', 'aria-expanded': 'false', 'data-dct-media-model': null }
  const trigger = Object.assign(new EventTarget(), container(), {
    parentElement: container(), ownerDocument: new EventTarget(),
    getAttribute: key => attrs[key] ?? null,
    setAttribute: (key, value) => { attrs[key] = value },
    removeAttribute: key => { attrs[key] = null }, focus() {},
  })
  const card = { querySelector: () => trigger }
  const binding = composer()
  let tree
  act(() => { tree = create(h(ComposerMediaMode, {
    ...binding, sessionId: 's', directory: directoryWith([{ id: 'magpie', models: [image, video] }]),
    sections: ['image', 'video'], t: translate, locked: false,
  }), { createNodeMock: node => node.type === 'span'
    && (node.props.hidden || node.props.className === 'dct-media-model-fallback') ? { closest: () => card } : null }) })
  t.after(() => {
    act(() => tree.unmount())
    if (previousDocument === undefined) delete globalThis.document
    else globalThis.document = previousDocument
  })
  for (const [index, mode] of ['image', 'video'].entries()) {
    act(() => tree.root.findByProps({ className: 'dct-media-more' }).props.onClick())
    await act(async () => tree.root.findAllByProps({ role: 'menuitem' })[index].props.onClick())
    assert.equal(tree.root.findAllByProps({ className: 'dct-media-model-fallback' }).length, 0)
    assert.equal(attrs['data-dct-media-model'], mode)
    assert.equal(trigger.children[0].props.children, mode === 'image' ? 'GPT Image' : 'Sora 2')
    await act(async () => { trigger.dispatchEvent(new Event('click', { bubbles: true, cancelable: true })) })
    assert.equal(tree.root.findAllByProps({ role: 'menuitemradio' }).length, 1)
    act(() => tree.root.findByProps({ role: 'menuitemradio' }).props.onClick())
    assert.equal(attrs['aria-expanded'], 'false')
    act(() => tree.root.findByProps({ className: 'dct-media-close' }).props.onClick())
    assert.equal(attrs['data-dct-media-model'], null)
  }
})

test('empty image and video model triggers use three question marks', async () => {
  for (const mode of ['image', 'video']) {
    const container = () => ({ nodeType: 1, children: [], createNodeMock: () => null })
    const attrs = { title: 'Chat', 'aria-label': 'Select chat', 'aria-haspopup': 'menu', 'aria-expanded': 'false', 'aria-controls': null, 'data-dct-media-model': null }
    const trigger = Object.assign(new EventTarget(), container(), {
      parentElement: container(), ownerDocument: new EventTarget(),
      getAttribute: key => attrs[key] ?? null,
      setAttribute: (key, value) => { attrs[key] = value },
      removeAttribute: key => { attrs[key] = null },
    })
    const card = { querySelector: () => trigger }
    const tree = create(h(MediaModelControl, {
      mode, directory: directoryWith([]), catalog: { scope: 'all', groups: [], models: [] },
      selected: undefined, t: translate, locked: false, onSelect() {},
    }), { createNodeMock: node => node.type === 'span' && node.props.hidden ? { closest: () => card } : null })
    await act(async () => {})
    assert.equal(attrs.title, '???')
    assert.equal(trigger.children[0].props.children, '???')
    assert.match(attrs['aria-label'], new RegExp(`^media.select${mode === 'image' ? 'Image' : 'Video'}Model: \\?\\?\\?$`))
    act(() => tree.unmount())
  }
})
