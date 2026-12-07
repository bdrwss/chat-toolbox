import test from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import renderer from 'react-test-renderer'
import {
  CHAT_ZH_DEFAULTS,
  mergeChatZhDict,
  lookupChatZh,
  classifyChatText,
  skipReason,
  splitChatSegments,
  stripErrorPrefix,
  createChatZhQueue,
  mountChatZhGuard,
  getChatZhLive,
  setChatZhLive,
  nextChatZhState,
  setChatZhConfigWriter,
  ChatZhToggleButton,
  ChatZhSection,
  chatZhConfigOf,
  remoteValueOf,
  uiOptionsAnswerOf,
  normalizeUiOptions,
} from '../src/client.js'

const { act } = renderer
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

/* ------------------------------------------------------------------ */
/* dictionary and classification                                       */
/* ------------------------------------------------------------------ */

test('the built-in dictionary maps the shipped identifiers to Chinese', () => {
  for (const key of ['runtime-context', 'skill-catalog', 'time-context', 'image_recipes', 'builtin:desk-figurine', 'desk-figurine', 'Error:']) {
    assert.equal(typeof CHAT_ZH_DEFAULTS[key], 'string', `missing dictionary entry ${key}`)
    assert.ok(/[\u4e00-\u9fff]/.test(CHAT_ZH_DEFAULTS[key]), `entry ${key} should be Chinese`)
  }
})

test('mergeChatZhDict layers overrides without mutating the defaults', () => {
  const merged = mergeChatZhDict({ 'runtime-context': '自定义', bad: 42, '': 'x', empty: '' })
  assert.equal(merged['runtime-context'], '自定义')
  assert.equal(merged.bad, undefined)
  assert.equal(merged[''], undefined)
  assert.equal(merged.empty, undefined)
  assert.equal(merged['image_recipes'], CHAT_ZH_DEFAULTS['image_recipes'])
  assert.deepEqual(mergeChatZhDict(null), { ...CHAT_ZH_DEFAULTS })
})

test('lookupChatZh matches whole text and is case-insensitive', () => {
  assert.equal(lookupChatZh('runtime-context'), '运行时上下文')
  assert.equal(lookupChatZh('  runtime-context  '), '运行时上下文')
  assert.equal(lookupChatZh('ERROR:'), '错误：')
  assert.equal(lookupChatZh('unknown-id'), null)
  assert.equal(lookupChatZh(''), null)
  assert.equal(lookupChatZh(42), null)
})

test('skipReason protects paths, URLs, files, short text, and Chinese rows', () => {
  assert.equal(skipReason(''), 'empty')
  assert.equal(skipReason('the'), 'short')
  assert.equal(skipReason('C:\\Users\\ASUS\\notes.txt'), 'path')
  assert.equal(skipReason('https://example.com/a'), 'url')
  assert.equal(skipReason('src/client.js'), 'file')
  assert.equal(skipReason('--verbose flag'), 'flag')
  assert.equal(skipReason('工具调用'), 'no-latin')
  assert.equal(skipReason('玩法 · builtin:desk-figurine'), 'cjk')
  assert.equal(skipReason('Let me get the recipe.'), null)
})

test('classifyChatText separates dictionary, prose, and skips', () => {
  assert.equal(classifyChatText('image_recipes'), 'dict')
  assert.equal(classifyChatText('runtime-context'), 'dict')
  assert.equal(classifyChatText('Let me get the recipe and generate the image.'), 'translate')
  assert.equal(classifyChatText('Find images plugin config'), 'translate')
  assert.equal(classifyChatText('unknown-tool'), 'skip', 'an unknown identifier is never machine-translated')
  assert.equal(classifyChatText('C:\\Users\\ASUS'), 'skip')
})

test('splitChatSegments splits row summaries and keeps single segments whole', () => {
  assert.deepEqual(splitChatSegments('玩法 · builtin:desk-figurine · 基于 1 张参考图'), ['玩法', 'builtin:desk-figurine', '基于 1 张参考图'])
  assert.deepEqual(splitChatSegments('Let me check.'), ['Let me check.'])
  assert.deepEqual(splitChatSegments(''), [])
})

test('stripErrorPrefix recognizes the error rows without inventing entries per message', () => {
  assert.deepEqual(stripErrorPrefix('Error: No image model is configured'), {
    prefix: 'Error', prefixZh: '错误：', rest: 'No image model is configured',
  })
  assert.deepEqual(stripErrorPrefix('错误：没有配置模型'), {
    prefix: '错误', prefixZh: '错误：', rest: '没有配置模型',
  })
  assert.equal(stripErrorPrefix('No error here'), null)
  assert.equal(stripErrorPrefix('Error:   '), null)
})

/* ------------------------------------------------------------------ */
/* translation queue                                                   */
/* ------------------------------------------------------------------ */

test('the queue batches a burst, dedupes, and caches results', async () => {
  const calls = []
  const results = []
  const queue = createChatZhQueue({
    debounceMs: 1,
    translate: async (texts) => {
      calls.push(texts)
      return { translations: texts.map(text => ({ text, zh: `译:${text}` })) }
    },
    onResult: (text, zh, error) => results.push({ text, zh, error }),
  })
  try {
    queue.enqueue('First sentence.')
    queue.enqueue('Second sentence.')
    queue.enqueue('First sentence.')
    await sleep(20)
    assert.deepEqual(calls, [['First sentence.', 'Second sentence.']], 'one batch, duplicates dropped')
    assert.equal(queue.get('First sentence.'), '译:First sentence.')
    queue.enqueue('First sentence.')
    await sleep(10)
    assert.equal(calls.length, 1, 'a cached fragment is never requested twice')
    assert.equal(results.length, 2)
  } finally {
    queue.dispose()
  }
})

test('the queue reports per-fragment failures without dropping the batch', async () => {
  const results = []
  const queue = createChatZhQueue({
    debounceMs: 1,
    translate: async (texts) => ({
      translations: texts.map(text => (text.includes('bad') ? { text, zh: null, error: 'timeout' } : { text, zh: `译:${text}` })),
    }),
    onResult: (text, zh, error) => results.push({ text, zh, error }),
  })
  try {
    queue.enqueue('Good one.')
    queue.enqueue('A bad one.')
    await sleep(20)
    assert.deepEqual(results, [
      { text: 'Good one.', zh: '译:Good one.', error: null },
      { text: 'A bad one.', zh: null, error: 'timeout' },
    ])
  } finally {
    queue.dispose()
  }
})

test('the queue rejects a Remote envelope and maps its error code', async () => {
  const results = []
  const queue = createChatZhQueue({
    debounceMs: 1,
    translate: async () => ({ ok: false, error: { code: 'chatToolbox/translator-unavailable' } }),
    onResult: (text, zh, error) => results.push({ text, zh, error }),
  })
  try {
    queue.enqueue('Some prose here.')
    await sleep(20)
    assert.deepEqual(results, [{ text: 'Some prose here.', zh: null, error: 'unavailable' }])
  } finally {
    queue.dispose()
  }
})

test('the queue keeps one batch in flight per slot and defers past the rate limit', async () => {
  let clock = 0
  const calls = []
  const queue = createChatZhQueue({
    debounceMs: 0,
    concurrency: 1,
    maxPerMinute: 1,
    now: () => clock,
    translate: async (texts) => {
      calls.push(texts)
      clock += 1000
      return { translations: texts.map(text => ({ text, zh: `译:${text}` })) }
    },
  })
  try {
    queue.enqueue('First prose.')
    await sleep(10)
    assert.equal(calls.length, 1)
    queue.enqueue('Second prose.')
    await sleep(10)
    assert.equal(calls.length, 1, 'the second batch waits for a rate-limit window')
  } finally {
    queue.dispose()
  }
})

/* ------------------------------------------------------------------ */
/* guard with a minimal fake DOM                                       */
/* ------------------------------------------------------------------ */

function createTextNode(value, parent) {
  return {
    nodeType: 3,
    nodeValue: value,
    parentElement: parent ?? null,
    isConnected: true,
  }
}

function matchesSimple(element, selector) {
  const part = selector.trim()
  if (part === '') return false
  if (part.startsWith('[') && part.endsWith(']')) {
    const name = part.slice(1, -1).split('=')[0]
    return name in element.attributes
  }
  return element.tagName === part.toUpperCase()
}

function createElement(tag, attrs = {}) {
  const element = {
    tagName: tag.toUpperCase(),
    nodeType: 1,
    childNodes: [],
    parentElement: null,
    isConnected: true,
    attributes: { ...attrs },
    className: '',
    setAttribute(name, value) { element.attributes[name] = value === '' ? '' : String(value) },
    getAttribute(name) { return name in element.attributes ? element.attributes[name] : null },
    hasAttribute(name) { return name in element.attributes },
    appendChild(child) {
      child.parentElement = element
      child.isConnected = true
      element.childNodes.push(child)
      return child
    },
    removeChild(child) {
      const index = element.childNodes.indexOf(child)
      if (index >= 0) element.childNodes.splice(index, 1)
      child.parentElement = null
      child.isConnected = false
    },
    remove() { element.parentElement?.removeChild(element) },
    matches(selector) { return selector.split(',').some(part => matchesSimple(element, part)) },
    closest(selector) {
      let node = element
      while (node) {
        if (typeof node.matches === 'function' && node.matches(selector)) return node
        node = node.parentElement
      }
      return null
    },
  }
  Object.defineProperty(element, 'textContent', {
    get() {
      return element.childNodes.map(child => (child.nodeType === 3 ? child.nodeValue : child.textContent ?? '')).join('')
    },
    set(value) {
      element.childNodes.length = 0
      if (value !== '') element.appendChild(createTextNode(String(value), element))
    },
  })
  return element
}

function createDocument(rows) {
  const body = createElement('body')
  for (const row of rows) body.appendChild(row)
  body.querySelectorAll = (selector) => {
    const found = []
    const walk = (element) => {
      for (const child of element.childNodes) {
        if (child.nodeType !== 1) continue
        if (child.matches(selector)) found.push(child)
        walk(child)
      }
    }
    walk(body)
    return found
  }
  return { body, createElement: tag => createElement(tag) }
}

function installObserver() {
  let callback = null
  const instances = []
  class FakeObserver {
    constructor(cb) { callback = cb; this.disconnected = false; instances.push(this) }
    observe() {}
    disconnect() { this.disconnected = true }
  }
  return {
    Observer: FakeObserver,
    fire(records) { callback(records) },
    get instance() { return instances[instances.length - 1] },
  }
}

/** Build a transcript row: `[data-variant]` for think/tool rows, context spans otherwise. */
function buildRow({ variant = 'think', parts }) {
  const row = createElement('div', variant === null ? {} : { 'data-variant': variant })
  const nodes = []
  for (const part of parts) {
    if (typeof part === 'string') {
      const node = createTextNode(part, row)
      row.childNodes.push(node)
      nodes.push(node)
      continue
    }
    const span = createElement('span', { [part.attr]: '' })
    row.appendChild(span)
    const node = createTextNode(part.text, span)
    span.childNodes.push(node)
    nodes.push(node)
  }
  return { row, nodes }
}

async function mountGuard(element, { state, translate, debounceMs = 1 } = {}) {
  const doc = createDocument([element])
  const dom = installObserver()
  const dispose = mountChatZhGuard({
    document: doc,
    MutationObserver: dom.Observer,
    ...(state === undefined ? {} : { getState: () => state }),
    translate,
    debounceMs,
  })
  return { doc, dom, dispose }
}

const STATE = { enabled: true, mode: 'bilingual', dict: mergeChatZhDict({}) }

test('the guard translates a reasoning preview into one bilingual line', async () => {
  const original = 'Let me get the recipe and generate the image.'
  const { row, nodes } = buildRow({ parts: [{ attr: 'data-streaming', text: original }] })
  const requests = []
  const state = { ...STATE }
  const translate = async (texts) => {
    requests.push(texts)
    return { translations: texts.map(text => ({ text, zh: '让我获取配方并生成图片。' })) }
  }
  const guard = await mountGuard(row, { state, translate })
  try {
    await sleep(30)
    assert.deepEqual(requests, [[original]])
    assert.equal(nodes[0].nodeValue, original, 'bilingual mode never touches the original text node')
    const line = row.childNodes.find(child => child.nodeType === 1 && child.hasAttribute('data-dsh-zh-line'))
    assert.ok(line, 'a translation line was appended to the row')
    assert.equal(line.textContent, '让我获取配方并生成图片。')

    // A React re-render re-creates the text content; the cached line stays.
    nodes[0].nodeValue = original
    guard.dom.fire([{ type: 'characterData', target: nodes[0] }])
    await sleep(10)
    assert.equal(line.textContent, '让我获取配方并生成图片。')
    assert.equal(requests.length, 1, 'the cached translation is reused, not re-requested')
  } finally {
    guard.dispose()
  }
})

test('the guard resolves fixed identifiers through the dictionary without a request', async () => {
  const { row } = buildRow({ variant: null, parts: [{ attr: 'data-context-source', text: 'runtime-context' }] })
  let requests = 0
  const guard = await mountGuard(row, {
    state: { ...STATE },
    translate: async () => { requests += 1; return { translations: [] } },
  })
  try {
    await sleep(20)
    assert.equal(requests, 0, 'dictionary hits never reach the translator')
    const line = row.childNodes.find(child => child.nodeType === 1 && child.hasAttribute('data-dsh-zh-line'))
    assert.ok(line)
    assert.equal(line.textContent, '运行时上下文')
  } finally {
    guard.dispose()
  }
})

test('a row summary resolves its identifiers segment by segment and keeps the Chinese parts', async () => {
  const { row } = buildRow({ variant: 'others', parts: ['玩法 · builtin:desk-figurine · 基于 1 张参考图'] })
  const guard = await mountGuard(row, { state: { ...STATE }, translate: async () => ({ translations: [] }) })
  try {
    await sleep(20)
    const line = row.childNodes.find(child => child.nodeType === 1 && child.hasAttribute('data-dsh-zh-line'))
    assert.ok(line)
    assert.equal(line.textContent, '玩法 · 内置·桌面手办 · 基于 1 张参考图')
  } finally {
    guard.dispose()
  }
})

test('an error row shows the Chinese prefix before the machine translation', async () => {
  const original = 'Error: No image model is configured'
  const { row } = buildRow({ variant: 'others', parts: [original] })
  const guard = await mountGuard(row, {
    state: { ...STATE },
    translate: async (texts) => ({ translations: texts.map(text => ({ text, zh: '没有配置图片模型' })) }),
  })
  try {
    await sleep(30)
    const line = row.childNodes.find(child => child.nodeType === 1 && child.hasAttribute('data-dsh-zh-line'))
    assert.ok(line)
    assert.equal(line.textContent, '错误：没有配置图片模型')
  } finally {
    guard.dispose()
  }
})

test('a failing translator leaves the row in English and warns once', async () => {
  const original = 'Let me check the plugin config.'
  const { row, nodes } = buildRow({ parts: [original] })
  const warnings = []
  const previousWarn = console.warn
  console.warn = (...args) => { warnings.push(args.join(' ')) }
  const guard = await mountGuard(row, {
    state: { ...STATE },
    translate: async () => { throw new Error('fetch failed') },
  })
  try {
    await sleep(30)
    assert.equal(nodes[0].nodeValue, original, 'a failed translation keeps the original text')
    assert.equal(row.childNodes.some(child => child.nodeType === 1 && child.hasAttribute('data-dsh-zh-line')), false)
    assert.equal(warnings.filter(line => line.includes('chat zh')).length, 1, 'one warning, not one per fragment')
  } finally {
    console.warn = previousWarn
    guard.dispose()
  }
})

test('only-zh mode rewrites the text node and restores it when switched back', async () => {
  const original = 'Let me check the plugin config.'
  const { row, nodes } = buildRow({ parts: [original] })
  const translate = async (texts) => ({ translations: texts.map(text => ({ text, zh: '让我检查插件配置。' })) })
  setChatZhLive({ enabled: true, mode: 'bilingual', dict: mergeChatZhDict({}) })
  const guard = await mountGuard(row, { translate })
  try {
    await sleep(30)
    setChatZhLive({ enabled: true, mode: 'zh', dict: mergeChatZhDict({}) })
    assert.equal(nodes[0].nodeValue, '让我检查插件配置。', 'only-zh replaces the node value')
    assert.equal(row.childNodes.some(child => child.nodeType === 1 && child.hasAttribute('data-dsh-zh-line')), false)

    setChatZhLive({ enabled: true, mode: 'bilingual', dict: mergeChatZhDict({}) })
    assert.equal(nodes[0].nodeValue, original, 'switching back restores the original')
  } finally {
    setChatZhLive({ enabled: true, mode: 'bilingual', dict: mergeChatZhDict({}) })
    guard.dispose()
  }
})

test('disabling restores everything and stops requests', async () => {
  const original = 'Let me check the plugin config.'
  const { row, nodes } = buildRow({ parts: [original] })
  let requests = 0
  const state = { ...STATE }
  const guard = await mountGuard(row, {
    state,
    translate: async (texts) => { requests += 1; return { translations: texts.map(text => ({ text, zh: '让我检查插件配置。' })) } },
  })
  try {
    await sleep(30)
    assert.equal(requests, 1)
    state.enabled = false
    guard.dom.fire([{ type: 'childList', addedNodes: [] }])
    await sleep(20)
    assert.equal(row.childNodes.some(child => child.nodeType === 1 && child.hasAttribute('data-dsh-zh-line')), false)
    assert.equal(nodes[0].nodeValue, original)
    guard.dom.fire([{ type: 'characterData', target: nodes[0] }])
    await sleep(20)
    assert.equal(requests, 1, 'a disabled guard never asks again')
  } finally {
    guard.dispose()
  }
})

test('the guard disposes cleanly and leaves no line or rewritten text behind', async () => {
  const original = 'Let me check the plugin config.'
  const { row, nodes } = buildRow({ parts: [original] })
  setChatZhLive({ enabled: true, mode: 'bilingual', dict: mergeChatZhDict({}) })
  const guard = await mountGuard(row, {
    translate: async (texts) => ({ translations: texts.map(text => ({ text, zh: '让我检查插件配置。' })) }),
  })
  try {
    await sleep(30)
    setChatZhLive({ enabled: true, mode: 'zh', dict: mergeChatZhDict({}) })
    assert.notEqual(nodes[0].nodeValue, original)
    guard.dispose()
    assert.equal(nodes[0].nodeValue, original, 'dispose restores the original text')
    assert.equal(row.childNodes.some(child => child.nodeType === 1 && child.hasAttribute('data-dsh-zh-line')), false)
  } finally {
    setChatZhLive({ enabled: true, mode: 'bilingual', dict: mergeChatZhDict({}) })
    guard.dispose()
  }
})

test('the guard is a no-op without a DOM', () => {
  const dispose = mountChatZhGuard({ document: undefined, getState: () => STATE })
  assert.equal(typeof dispose, 'function')
  dispose()
})

/* ------------------------------------------------------------------ */
/* header toggle and settings section                                  */
/* ------------------------------------------------------------------ */

test('the header toggle cycles bilingual, Chinese-only, off and persists the choice', () => {
  assert.deepEqual(nextChatZhState({ enabled: true, mode: 'bilingual' }), { enabled: true, mode: 'zh' })
  assert.deepEqual(nextChatZhState({ enabled: true, mode: 'zh' }), { enabled: false, mode: 'zh' })
  assert.deepEqual(nextChatZhState({ enabled: false, mode: 'zh' }), { enabled: true, mode: 'bilingual' })

  const writes = []
  setChatZhConfigWriter(patch => { writes.push(patch); return true })
  let tree
  act(() => {
    tree = renderer.create(React.createElement(ChatZhToggleButton, { t: key => key }))
  })
  const button = tree.root.findByType('button')
  assert.equal(button.props['aria-label'], 'chatZh.toggleBilingual')
  act(() => { button.props.onClick() })
  assert.deepEqual(writes, [{ chatZh: true, chatZhMode: 'zh' }])
  assert.equal(tree.root.findByType('button').props['aria-label'], 'chatZh.toggleZh')
  act(() => { tree.root.findByType('button').props.onClick() })
  assert.deepEqual(writes[1], { chatZh: false, chatZhMode: 'zh' })
  act(() => { tree.unmount() })
  setChatZhConfigWriter(null)
  setChatZhLive({ enabled: true, mode: 'bilingual', dict: mergeChatZhDict({}) })
})

test('chatZhConfigOf normalizes schemastery refs and plain config values', () => {
  assert.deepEqual(chatZhConfigOf({}), { enabled: true, mode: 'bilingual', target: 'zh-CN' })
  assert.deepEqual(chatZhConfigOf({ chatZh: { get: () => false }, chatZhMode: { get: () => 'zh' }, chatZhTarget: { get: () => ' zh-TW ' } }), {
    enabled: false, mode: 'zh', target: 'zh-TW',
  })
  assert.deepEqual(chatZhConfigOf({ chatZh: false, chatZhMode: 'nonsense', chatZhTarget: 42 }), {
    enabled: false, mode: 'bilingual', target: 'zh-CN',
  })
})

test('the settings section saves the toggle, mode, and target in one pass', async () => {
  const calls = []
  // A stable snapshot: `useSyncExternalStore` compares snapshots with Object.is.
  const snapshot = { value: { chatZh: true, chatZhMode: 'bilingual', chatZhTarget: 'zh-CN' }, status: 'ready', writable: true }
  const form = {
    getSnapshot: () => snapshot,
    subscribe: () => () => {},
    async mutate(ops) { calls.push(ops); return true },
  }
  let tree
  await act(async () => {
    tree = renderer.create(React.createElement(ChatZhSection, { form, t: key => key }))
  })
  const toggle = tree.root.find(el => el.props.id === 'dsh-mr-chatZh')
  const zhMode = tree.root.find(el => el.props.id === 'dsh-mr-chatZhMode-zh')
  const target = tree.root.find(el => el.props.id === 'dsh-mr-chatZhTarget')
  await act(async () => { toggle.props.onChange({ target: { checked: false } }) })
  await act(async () => { zhMode.props.onChange({ target: {} }) })
  await act(async () => { target.props.onChange({ target: { value: 'zh-TW' } }) })
  const save = tree.root.findAllByType('button').find(b => b.props.children === 'chatZhSave')
  assert.equal(save.props.disabled, false)
  await act(async () => { await save.props.onClick() })
  assert.deepEqual(calls, [[
    { op: 'set', path: ['chatZh'], value: false },
    { op: 'set', path: ['chatZhMode'], value: 'zh' },
    { op: 'set', path: ['chatZhTarget'], value: 'zh-TW' },
  ]])
  assert.equal(getChatZhLive().enabled, false)
  assert.equal(getChatZhLive().mode, 'zh')
  act(() => { tree.unmount() })
  setChatZhLive({ enabled: true, mode: 'bilingual', dict: mergeChatZhDict({}) })
})

/* ------------------------------------------------------------------ */
/* Remote answer shapes and live-state updates                         */
/* ------------------------------------------------------------------ */

test('a partial live-state update keeps the display mode', () => {
  setChatZhLive({ enabled: true, mode: 'zh', target: 'zh-CN', dict: mergeChatZhDict({}) })
  // A dictionary refresh (or any partial push) must not reset 仅中文 to 双语.
  setChatZhLive({ dict: mergeChatZhDict({ 'runtime-context': '运行时上下文' }) })
  assert.equal(getChatZhLive().mode, 'zh')
  assert.equal(getChatZhLive().enabled, true)
  assert.equal(getChatZhLive().dict['runtime-context'], '运行时上下文')
  setChatZhLive({ enabled: true, mode: 'bilingual', dict: mergeChatZhDict({}) })
})

test('a Remote answer is read from an envelope, a value frame, or a bare value', () => {
  const options = {
    sidebarActivityBar: true,
    slashMenuZh: true,
    slashZhOverrides: {},
    chatZh: true,
    chatZhMode: 'zh',
    chatZhTarget: 'zh-CN',
    chatZhDict: {},
  }
  assert.deepEqual(uiOptionsAnswerOf({ ok: true, value: options }), { value: options })
  assert.deepEqual(uiOptionsAnswerOf({ value: options }), { value: options })
  assert.deepEqual(uiOptionsAnswerOf(options), { value: options })
  assert.deepEqual(uiOptionsAnswerOf({ ok: false, error: { code: 'chatToolbox/unauthorized' } }), {
    error: 'chatToolbox/unauthorized',
  })
  assert.equal(uiOptionsAnswerOf(null), null)
  assert.equal(uiOptionsAnswerOf({ ok: true, value: 'nope' }), null)
  assert.deepEqual(remoteValueOf({ ok: true, value: { rows: [] } }), { rows: [] })
  assert.deepEqual(remoteValueOf({ rows: [] }), { rows: [] })
  assert.equal(remoteValueOf({ ok: false, error: {} }), undefined)
})

test('the Host answer normalizes to the saved display mode', () => {
  assert.equal(normalizeUiOptions({ chatZhMode: 'zh' }).chatZhMode, 'zh')
  assert.equal(normalizeUiOptions({ chatZhMode: 'bilingual' }).chatZhMode, 'bilingual')
  assert.equal(normalizeUiOptions({}).chatZhMode, 'bilingual')
  assert.equal(normalizeUiOptions({ chatZhMode: 'zh', chatZh: false }).chatZh, false)
})