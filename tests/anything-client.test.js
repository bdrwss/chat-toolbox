import test from 'node:test'
import assert from 'node:assert/strict'
import { mountAnything, mediaModelValue, imageModelValue } from '../src/anything/lib/client.js'

function mounted(options = {}) {
  const slots = []
  let translations
  const ctx = {
    effect: run => run(),
    locale: {
      register: (_, messages) => { translations = messages },
      bind: () => key => translations.en[key],
      getSnapshot: () => ({ active: 'en' }),
    },
    slots: {
      inject: (_, run) => run(),
      register: (slot, view) => slots.push({ ...slot, view }),
    },
  }
  mountAnything({ set: (_, enabled, activate) => { if (enabled) activate(ctx) } }, options)
  return { slots, translations }
}

test('model settings and picker use the same generation switches independently of readers', () => {
  const kinds = ['image', 'audio', 'video']
  for (let mask = 0; mask < 8; mask++) {
    const { slots } = mounted({ anythingImage: !!(mask & 1), anythingAudio: !!(mask & 2),
      anythingVideo: !!(mask & 4), anythingAudioRead: false, anythingVideoRead: false })
    const expected = kinds.filter((_, i) => mask & (1 << i))
    const settings = slots.filter(s => s.name === 'settings.models.footer')
    assert.deepEqual(settings.map(s => s.inject().kind), expected)
    assert.equal(slots.some(s => s.name === 'settings.section' || s.id.includes('update')), false)
    assert.equal(slots.some(s => s.name === 'conversation.input.right'), false)
    const host = slots.find(s => s.id === 'mo-anything-media-model-host')
    assert.deepEqual(host?.inject().sections.map(s => s.kind) ?? [], expected)
    assert.equal(slots.some(s => s.name === 'shell.overlay'), !!mask)
  }
})

test('default media headings and picker labels exist in each locale', () => {
  const { slots, translations } = mounted()
  const sections = slots.find(s => s.id === 'mo-anything-media-model-host').inject().sections
  assert.equal(sections.length, 3)
  for (const messages of Object.values(translations)) {
    assert.deepEqual(Object.keys(messages).sort(), Object.keys(translations.en).sort())
    assert.equal(Object.keys(messages).some(key => key.startsWith('update.')), false)
    for (const { title, menu, intro } of sections) assert.ok(messages[title] && messages[menu] && messages[intro])
  }
})

test('media model summaries distinguish unconfigured, unselected and selected models', () => {
  const t = key => key
  assert.equal(mediaModelValue('audio', { config: {} }, t), 'media.notConfigured')
  const providers = [{ id: 'dsh', models: ['voice-1'], names: { 'voice-1': 'My Voice' } }]
  assert.equal(mediaModelValue('audio', { config: { audio: { providers, active: { providerId: '', model: '' } } } }, t), 'seat.notSelected')
  assert.equal(mediaModelValue('audio', { config: { audio: { providers, active: { providerId: 'dsh', model: 'missing' } } } }, t), 'seat.notSelected')
  assert.equal(mediaModelValue('audio', { config: { audio: { providers, active: { providerId: 'dsh', model: 'voice-1' } } } }, t), 'My Voice')
  assert.equal(mediaModelValue('audio', { config: { audio: { providers, active: { providerId: 'dsh', model: 'auto' } } } }, t), 'seat.auto')
})

test('image model summary reads the image store used by image generation', () => {
  const t = key => key
  assert.equal(imageModelValue(null, t), 'media.notConfigured')
  const store = { providers: [{ id: 'dsh', models: ['codex/gpt-image-2'], names: { 'codex/gpt-image-2': 'GPT Image' } }],
    active: { providerId: 'dsh', model: 'codex/gpt-image-2' } }
  assert.equal(imageModelValue(store, t), 'GPT Image')
})

test('historical previews deduplicate valid results and ignore untrusted tokens with all generation off', () => {
  const { slots } = mounted({ anythingImage: false, anythingAudio: false, anythingVideo: false })
  const tail = slots.find(s => s.name === 'conversation.chat.turnTail')
  const token = 'video.' + 'a'.repeat(43)
  const nodes = new Map([token, token, '../unsafe'].map((value, i) => [i, {
    kind: 'tool-call', location: { turn: { turn: 1 } }, data: { root: {
      kind: 'tool-result', name: 'mo_video_generate', meta: { moAnythingMedia: { kind: 'video', token: value } },
    } },
  }]))
  const previews = tail.view({ ...tail.inject(), turn: { turn: 1 }, useChat: select => select({ nodes }) })
  assert.deepEqual(previews.props.children.map(child => child.props.preview.token), [token])
})
