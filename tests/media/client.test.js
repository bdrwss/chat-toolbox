import test from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import { registerRetentionSettings } from '../../src/settings-page.js'
import renderer from 'react-test-renderer'
import {
  MEDIA_CLIENT_STYLES,
  MediaGenerationRow,
  MediaSettingsCard,
  defaultFetchTaskUrl,
  initialPollState,
  isActiveStatus,
  isSafeMediaUrl,
  mediaCardModel,
  mediaClientEn,
  mediaClientZh,
  mediaUrl,
  mountMediaToolViews,
  pollReducer,
  settingsDraft,
  shouldPoll,
} from '../../src/media/client/index.js'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
const { act } = renderer
const h = React.createElement
const t = key => mediaClientZh[key] ?? mediaClientEn[key] ?? key

function textOf(node) {
  if (node === null || node === undefined || node === false) return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  return textOf(node.props?.children)
}

function buttonWithText(root, needle) {
  const button = root.findAllByType('button').find(candidate => textOf(candidate).includes(needle))
  assert.ok(button, `missing button containing ${needle}`)
  return button
}

test('mediaCardModel reads preparing, start, result and replay blocks', () => {
  const preparing = mediaCardModel({
    kind: 'tool-call', name: 'media_generate_image', status: 'preparing',
    args: { prompt: 'a red fox', provider: 'bailian', model: 'wanx' },
  })
  assert.equal(preparing.phase, 'preparing')
  assert.equal(preparing.status, 'preparing')
  assert.equal(preparing.prompt, 'a red fox')
  assert.equal(preparing.provider, 'bailian')
  assert.equal(preparing.model, 'wanx')
  assert.equal(preparing.active, true)

  const start = mediaCardModel({
    kind: 'tool-call', name: 'media_generate_video', state: 'running',
    args: { prompt: 'a drifting boat', provider: 'bailian', model: 'wanx2.1' },
    meta: { taskId: 'start-1' },
  })
  assert.equal(start.phase, 'start')
  assert.equal(start.taskId, 'start-1')
  assert.equal(start.status, 'running')
  assert.equal(start.kind, 'video')
  assert.equal(start.active, true)

  const result = mediaCardModel({
    kind: 'tool-result', name: 'media_generate_image',
    meta: {
      mediaTask: {
        id: 'res-1', kind: 'image', status: 'succeeded', prompt: 'a cat',
        provider: 'bailian', model: 'm',
        artifacts: [{ path: 'C:\\out\\a.png', mime: 'image/png', attachment: { id: 'att-1' } }],
      },
    },
  })
  assert.equal(result.phase, 'result')
  assert.equal(result.taskId, 'res-1')
  assert.equal(result.status, 'succeeded')
  assert.equal(result.active, false)
  assert.equal(result.artifacts.length, 1)
  assert.equal(result.replay, false)

  const replay = mediaCardModel({
    kind: 'tool-result',
    meta: { taskId: 'old-9', kind: 'video', status: 'running', prompt: 'historic clip' },
  })
  assert.equal(replay.replay, true)
  assert.equal(replay.taskId, 'old-9')
  assert.equal(replay.kind, 'video')
  assert.equal(replay.active, true)

  const fromContent = mediaCardModel({
    kind: 'tool-result', content: [{ type: 'image', path: 'C:\\out\\b.png', mime: 'image/png' }],
  })
  assert.equal(fromContent.artifacts.length, 1)
  assert.equal(fromContent.kind, 'image')
})

test('polling reducer stops at terminal status and backs off on failures', () => {
  let state = initialPollState('t-1')
  assert.equal(shouldPoll(state, true), true)
  assert.equal(shouldPoll(state, false), false, 'hidden cards never poll')

  state = pollReducer(state, { type: 'success', task: { id: 't-1', status: 'running' } })
  assert.equal(state.terminal, false)
  assert.equal(shouldPoll(state, true), true)

  state = pollReducer(state, { type: 'success', task: { id: 't-1', status: 'succeeded' } })
  assert.equal(state.terminal, true)
  assert.equal(state.active, false)
  assert.equal(shouldPoll(state, true), false)

  const failed = pollReducer(initialPollState('t-2'), { type: 'failure', error: 'boom' })
  assert.equal(failed.delayMs, 6000)
  assert.equal(failed.attempts, 1)
  assert.equal(shouldPoll(failed, true), true)
  const again = pollReducer(failed, { type: 'failure', error: 'boom' })
  assert.equal(again.delayMs, 12000)
  assert.equal(pollReducer(again, { type: 'manual' }).attempts, 0)
  assert.equal(pollReducer(state, { type: 'stop' }).active, false)
  assert.equal(isActiveStatus('unconfirmed'), false)
  assert.equal(isActiveStatus('queued'), true)
})

test('mediaUrl encodes ids, honours document base and rejects unsafe schemes', () => {
  const previous = globalThis.document
  globalThis.document = { baseURI: 'https://example.test/sub/' }
  try {
    const url = mediaUrl('task/1 & 2', 3)
    const parsed = new URL(url)
    assert.equal(parsed.pathname, '/sub/api/chat-toolbox/media')
    assert.equal(parsed.searchParams.get('task'), 'task/1 & 2')
    assert.equal(parsed.searchParams.get('index'), '3')
    assert.equal(url.startsWith('/'), false)
    assert.equal(defaultFetchTaskUrl('a b').includes('/sub/api/chat-toolbox/tasks?id=a+b'), true)
    assert.equal(isSafeMediaUrl('C:\\out\\a.png'), false)
    assert.equal(isSafeMediaUrl('\\\\server\\share\\a.png'), false)
    assert.equal(isSafeMediaUrl('data:text/html,<script>'), false)
    assert.equal(isSafeMediaUrl('data:image/png;base64,AAA'), true)
    assert.equal(mediaUrl('t', 0, { mediaUrl: () => 'javascript:alert(1)' }), '')
    assert.equal(mediaUrl('t', 0, { mediaUrl: () => 'https://cdn.test/ok.mp4' }), 'https://cdn.test/ok.mp4')
  } finally {
    if (previous === undefined) delete globalThis.document
    else globalThis.document = previous
  }
})

test('successful image renders a native-loaded thumbnail and an open-file button', async () => {
  const opened = []
  const block = {
    kind: 'tool-result',
    meta: {
      mediaTask: {
        id: 'img-1', kind: 'image', status: 'succeeded', prompt: 'a cat',
        artifacts: [{ path: 'C:\\out\\cat.png', name: 'cat.png', mime: 'image/png', attachment: { id: 'att-1' } }],
      },
    },
  }
  let tree
  await act(async () => {
    tree = renderer.create(h(MediaGenerationRow, {
      block,
      t,
      loadImage: async attachment => {
        assert.equal(attachment.id, 'att-1')
        return 'blob:https://host.test/image/att-1'
      },
      openFile: path => opened.push(path),
    }))
  })
  await act(async () => {})

  const images = tree.root.findAllByType('img')
  assert.equal(images.length, 1)
  assert.equal(images[0].props.src, 'blob:https://host.test/image/att-1')
  assert.equal(tree.root.findAllByType('video').length, 0)
  act(() => { buttonWithText(tree.root, t('media.openFile')).props.onClick() })
  assert.deepEqual(opened, ['C:\\out\\cat.png'])
  act(() => { tree.unmount() })
})

test('successful video renders a native video element with a safe media URL', () => {
  const opened = []
  const fetched = []
  const block = {
    kind: 'tool-result',
    meta: {
      mediaTask: {
        id: 'vid-1', kind: 'video', status: 'succeeded', prompt: 'a boat',
        artifacts: [{ path: 'C:\\out\\clip.mp4', name: 'clip.mp4', mime: 'video/mp4' }],
      },
    },
  }
  let tree
  act(() => {
    tree = renderer.create(h(MediaGenerationRow, {
      block,
      t,
      fetchTask: async id => { fetched.push(id); return null },
      mediaUrl: (id, index) => `https://cdn.test/${id}/${index}.mp4`,
      openFile: path => opened.push(path),
    }))
  })
  const video = tree.root.findByType('video')
  assert.equal(video.props.src, 'https://cdn.test/vid-1/0.mp4')
  assert.equal(video.props.controls, true)
  assert.equal(video.props.preload, 'metadata')
  assert.equal(video.props.playsInline, true)
  assert.equal(video.props.style.maxWidth, 520)
  assert.equal(video.props.style.backgroundColor, '#000')
  assert.deepEqual(fetched, [], 'a terminal card must not query the task')
  act(() => { buttonWithText(tree.root, t('media.openFile')).props.onClick() })
  assert.deepEqual(opened, ['C:\\out\\clip.mp4'])
  act(() => { tree.unmount() })
})

test('unconfirmed result warns against resubmitting and offers a manual query', async () => {
  const calls = []
  const block = {
    kind: 'tool-result',
    meta: { mediaTask: { id: 'unconfirmed-1', kind: 'image', status: 'unconfirmed', prompt: 'lost result' } },
  }
  let tree
  await act(async () => {
    tree = renderer.create(h(MediaGenerationRow, {
      block,
      t,
      fetchTask: async id => { calls.push(id); return { id, status: 'running' } },
    }))
  })
  const text = JSON.stringify(tree.toJSON())
  assert.match(text, /不要重复提交/)
  assert.equal(tree.root.findAllByType('video').length, 0)
  assert.equal(tree.root.findAllByType('img').length, 0)
  await act(async () => { buttonWithText(tree.root, t('media.queryTask')).props.onClick() })
  assert.deepEqual(calls, ['unconfirmed-1'])
  act(() => { tree.unmount() })
})

test('failed status shows the error without a player', () => {
  const block = {
    kind: 'tool-result',
    meta: {
      mediaTask: {
        id: 'failed-1', kind: 'video', status: 'failed', prompt: 'bad clip',
        error: 'provider quota exceeded',
        artifacts: [{ path: 'C:\\out\\partial.mp4', mime: 'video/mp4' }],
      },
    },
  }
  let tree
  act(() => { tree = renderer.create(h(MediaGenerationRow, { block, t })) })
  assert.match(JSON.stringify(tree.toJSON()), /provider quota exceeded/)
  assert.equal(tree.root.findAllByType('video').length, 0)
  assert.equal(tree.root.findAllByType('img').length, 0)
  act(() => { tree.unmount() })
})

test('legacy model footer keeps prior values, respects read-only access and retries failed saves', async () => {
  let snapshot = { value: { imageModel: 'prior', unrelated: true }, writable: false }
  const writes = []
  const form = {
    getSnapshot: () => snapshot, subscribe: () => () => {},
    async mutate(ops) { writes.push(ops); return writes.length > 1 },
  }
  let footer
  registerRetentionSettings({ locale: { bind: () => t }, slots: {
    inject: (_, run) => run(),
    register(options, component) {
      if (options.name === 'settings.models.footer') footer = h(component, { ...options.inject(), t })
    },
  } }, form)
  let tree
  act(() => { tree = renderer.create(footer) })
  const card = () => tree.root.findByType(MediaSettingsCard).props
  assert.equal(card().value.imageModel, 'prior')
  assert.equal(card().disabled, true)
  await act(async () => card().onSave(card().value))
  assert.equal(writes.length, 0)
  act(() => { tree.unmount() })
  snapshot = { ...snapshot, writable: true }
  act(() => { tree = renderer.create(footer) })
  act(() => card().onChange({ imageModel: 'edited' }))
  await act(async () => card().onSave(card().value))
  assert.equal(card().error, t('media.settings.error'))
  assert.equal(card().value.imageModel, 'edited')
  await act(async () => card().onSave(card().value))
  assert.equal(card().status, t('media.settings.saved'))
  assert.deepEqual(writes[1], [{ op: 'set', path: ['imageModel'], value: 'edited' }])
  act(() => { tree.unmount() })
})

test('settings card emits allowlisted fields and never echoes a saved API key', () => {
  const patches = []
  const saved = []
  const tested = []
  const value = {
    imageEnabled: true, imageProvider: 'bailian', imageModel: 'wanx', imageBaseUrl: '',
    imageSize: '1:1', imageCount: 2,
    videoEnabled: false, videoProvider: 'bailian', videoModel: '', videoBaseUrl: '',
    videoResolution: '720P', videoRatio: '16:9', videoDuration: 5,
    mediaOutputDir: 'generated-media',
    imageApiKey: 'super-secret', videoApiKey: 'another-secret', intruder: 'drop-me',
  }
  let tree
  act(() => {
    tree = renderer.create(h(MediaSettingsCard, {
      value, t,
      onChange: patch => patches.push(patch),
      onSave: patch => saved.push(patch),
      onTest: kind => tested.push(kind),
    }))
  })
  const passwords = tree.root.findAll(el => el.type === 'input' && el.props.type === 'password')
  assert.equal(passwords.length, 2)
  assert.equal(passwords[0].props.value, undefined)
  assert.equal(passwords[1].props.value, undefined)
  assert.equal(JSON.stringify(tree.toJSON()).includes('super-secret'), false)

  act(() => { tree.root.findByProps({ id: 'dsh-media-image-model' }).props.onChange({ target: { value: 'new-model' } }) })
  assert.deepEqual(patches[0], { imageModel: 'new-model' })

  const optionValues = tree.root.findAllByType('option').map(option => option.props.value)
  assert.equal(optionValues.filter(value => value === 'openai-videos').length, 1, 'only the video provider offers openai-videos')
  assert.equal(optionValues.includes('fake'), true)
  assert.equal(optionValues.includes('bailian'), true)

  act(() => { buttonWithText(tree.root, t('media.settings.test')).props.onClick() })
  assert.deepEqual(tested, ['image'])
  act(() => { buttonWithText(tree.root, t('media.settings.save')).props.onClick() })
  assert.deepEqual(saved[0], settingsDraft(value))
  assert.equal(saved[0].intruder, undefined)
  assert.equal(saved[0].imageApiKey, 'super-secret')
  act(() => { tree.unmount() })
})

test('mountMediaToolViews registers the three keys and returns a disposer', () => {
  const injected = []
  const registered = []
  const disposed = []
  const ctx = {
    slots: {
      inject(name, factory) {
        injected.push(name)
        const inner = factory()
        return () => disposed.push(inner)
      },
      register(config, component) {
        registered.push({ config, component })
        return 'inner-disposer'
      },
    },
  }
  const dispose = mountMediaToolViews(ctx, { locale: 'en' })
  assert.deepEqual(injected, ['tool.call.toolview', 'tool.call.toolview', 'tool.call.toolview'])
  assert.deepEqual(registered.map(entry => entry.config.key), ['media_generate_image', 'media_generate_video', 'media_task'])
  assert.ok(registered.every(entry => entry.config.locale === 'chat-toolbox'))
  assert.ok(registered[0].component, 'a React component is registered for each key')
  dispose()
  assert.deepEqual(disposed, ['inner-disposer', 'inner-disposer', 'inner-disposer'])
})

test('media client stylesheet uses theme tokens and an indeterminate progress animation', () => {
  assert.match(MEDIA_CLIENT_STYLES, /--dsw-alias-border-l2/)
  assert.match(MEDIA_CLIENT_STYLES, /@keyframes dsh-media-indeterminate/)
  assert.equal(MEDIA_CLIENT_STYLES.includes('width: 42%'), false, 'no fabricated percentage')
})
