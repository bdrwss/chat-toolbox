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
  CHAT_ZH_RETRY_DELAYS,
  CHAT_ZH_MAX_ATTEMPTS,
  CHAT_ZH_BREAKER_MS,
  mountChatZhGuard,
  getChatZhLive,
  setChatZhLive,
  nextChatZhState,
  setChatZhConfigWriter,
  writeChatZhConfig,
  ChatZhToggleButton,
  ChatZhSection,
  chatZhConfigOf,
  normalizeChatZhTarget,
  remoteValueOf,
  uiOptionsAnswerOf,
  normalizeUiOptions,
  createUiOptionsTracker,
} from '../../src/client.js'
import { protectChatText } from '../../src/zh/chat/classify.js'

const { act } = renderer
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const zhOf = text => '译:' + text
const echo = async texts => ({ translations: texts.map(text => ({ text, zh: zhOf(text) })) })
const LIVE_OFF = { ready: true, enabled: true, mode: 'bilingual', translator: undefined, translatorMode: 'host', dict: mergeChatZhDict({}) }

/* ------------------------------------------------------------------ */
/* dictionary and classification                                       */
/* ------------------------------------------------------------------ */

test('the built-in dictionary maps the shipped identifiers and single words to Chinese', () => {
  for (const key of ['runtime-context', 'skill-catalog', 'time-context', 'image_recipes', 'builtin:desk-figurine', 'desk-figurine', 'Error:', 'Running', 'Read']) {
    assert.equal(typeof CHAT_ZH_DEFAULTS[key], 'string', 'missing dictionary entry ' + key)
    assert.ok(/[\u4e00-\u9fff]/.test(CHAT_ZH_DEFAULTS[key]), 'entry ' + key + ' should be Chinese')
  }
  assert.equal(lookupChatZh('running'), '运行中', 'a single word resolves whatever its case')
  assert.equal(classifyChatText('Running'), 'dict', 'a listed word no longer counts as a bare identifier')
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

test('one render shares a folded dictionary without hiding exact keys or later edits', async t => {
  const { root, summary } = buildRow({ summary: 'REad · WRITE · wRiTe · eDIt', title: null })
  let scans = 0
  const dict = new Proxy({ Read: '甲', read: '乙', wRiTe: '丙', Write: '丁', Edit: '戊' }, {
    ownKeys(target) { scans++; return Object.keys(target) },
  })
  const guard = await mountGuard(root, { state: readyState({ dict, translator: false }) })
  t.after(guard.dispose)
  assert.equal(lineOf(root).textContent, '乙 · 丙 · 丙 · 戊')
  assert.equal(scans, 1)
  dict.Edit = '己'
  guard.dom.fire([{ type: 'characterData', target: summary }])
  assert.ok(await until(() => lineOf(root).textContent === '乙 · 丙 · 丙 · 己'))
  assert.equal(scans, 2)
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

test('commands, code, globs, and error codes are data, never prose', () => {
  assert.equal(skipReason('npm test'), 'command')
  assert.equal(skipReason('git status'), 'command')
  assert.equal(skipReason('npm run build && npm test'), 'command')
  assert.equal(skipReason('pytest -q'), 'command', 'a known executable with options stays a command')
  assert.equal(skipReason('git commit -m "fix: typo"'), 'command', 'a known shell invocation stays data')
  assert.equal(skipReason('const value = compute(input)'), 'code')
  assert.equal(skipReason('{"pattern": "**/*.ts"}'), 'code')
  assert.equal(skipReason('pattern: **/*.ts'), 'glob')
  assert.equal(skipReason('AutoReviewDeniedError: AUTO_REVIEW_DENIED'), 'identifier')
  // Prose keeps its colons, semicolons, and single-quoted names.
  assert.equal(skipReason("Cannot find module 'foo'"), null)
  assert.equal(skipReason('I tried X; it failed'), null)
  assert.equal(skipReason('Note: something failed'), null)
})

test('natural-language errors remain translatable even when they quote data-like values', () => {
  for (const text of [
    'Cannot find module "foo"',
    'Failed to parse JSON: unexpected token "x"',
    'The "build" step failed',
    'Click <retry> to continue',
    'The build failed because $PATH is invalid',
  ]) assert.equal(skipReason(text), null, text)
  assert.equal(skipReason('Error: Cannot find module "foo"'), null)
  // Obvious code and shell invocations are still excluded.
  assert.equal(skipReason('const value = compute(input)'), 'code')
  assert.equal(skipReason('git commit -m "fix: typo"'), 'command')
})

test('protected error fragments survive translation and tampering is rejected', () => {
  const original = 'Cannot find module "foo" in C:\\work\\app.js or $PATH'
  const protectedText = protectChatText(original)
  assert.match(protectedText.text, /ZX\d+XZ/)
  assert.equal(protectedText.text.includes('C:\\work\\app.js'), false)
  const translated = protectedText.text.replace('Cannot find module', '找不到模块')
  assert.equal(protectedText.restore(translated), '找不到模块 "foo" in C:\\work\\app.js or $PATH')
  const missing = translated.replace(/ZX\d+XZ/, '')
  assert.equal(protectedText.restore(missing), null, 'dropping a placeholder fails closed')
  assert.equal(protectChatText('Plain error').restore('普通错误'), '普通错误')
})

test('classifyChatText separates dictionary, prose, and skips', () => {
  assert.equal(classifyChatText('image_recipes'), 'dict')
  assert.equal(classifyChatText('runtime-context'), 'dict')
  assert.equal(classifyChatText('Let me get the recipe and generate the image.'), 'translate')
  assert.equal(classifyChatText('Find images plugin config'), 'translate')
  assert.equal(classifyChatText('unknown-tool'), 'skip', 'an unknown identifier is never machine-translated')
  assert.equal(classifyChatText('Thinking'), 'skip', 'an unlisted single word is kept as an identifier')
  assert.equal(classifyChatText('C:\\Users\\ASUS'), 'skip')
  assert.equal(classifyChatText('git status'), 'skip', 'a shell command is never machine-translated')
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

test('normalizeChatZhTarget accepts language tags and rejects everything else', () => {
  assert.equal(normalizeChatZhTarget('zh-CN'), 'zh-CN')
  assert.equal(normalizeChatZhTarget(' en '), 'en')
  assert.equal(normalizeChatZhTarget('zh-Hant-TW'), 'zh-Hant-TW')
  assert.equal(normalizeChatZhTarget('中文'), null)
  assert.equal(normalizeChatZhTarget('zh-CN <script>'), null)
  assert.equal(normalizeChatZhTarget(''), null)
  assert.equal(normalizeChatZhTarget('   '), null)
  assert.equal(normalizeChatZhTarget(42), null)
  assert.equal(normalizeChatZhTarget('zh-' + 'x'.repeat(40)), null)
  assert.equal(normalizeChatZhTarget('zh-' + 'abcdefgh-'.repeat(5)), null, 'a tag may be at most 35 characters')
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
      return echo(texts)
    },
    onResult: (text, zh, error) => results.push({ text, zh, error }),
  })
  try {
    queue.enqueue('First sentence.')
    queue.enqueue('Second sentence.')
    queue.enqueue('First sentence.')
    await sleep(20)
    assert.deepEqual(calls, [['First sentence.', 'Second sentence.']], 'one batch, duplicates dropped')
    assert.equal(queue.get('First sentence.'), zhOf('First sentence.'))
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
      translations: texts.map(text => (text.includes('bad') ? { text, zh: null, error: 'timeout' } : { text, zh: zhOf(text) })),
    }),
    onResult: (text, zh, error) => results.push({ text, zh, error }),
  })
  try {
    queue.enqueue('Good one.')
    queue.enqueue('A bad one.')
    await sleep(20)
    assert.deepEqual(results, [
      { text: 'Good one.', zh: zhOf('Good one.'), error: null },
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
      return echo(texts)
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

test('a fragment that failed waits longer after each failure and stops after too many', async () => {
  let clock = 1_000_000
  let calls = 0
  const queue = createChatZhQueue({
    debounceMs: 1,
    now: () => clock,
    translate: async texts => {
      calls += 1
      return { translations: texts.map(text => ({ text, zh: null, error: 'timeout' })) }
    },
  })
  const askAgain = async () => {
    queue.enqueue('Flaky sentence.')
    queue.flush()
    await sleep(15)
  }
  try {
    await askAgain()
    assert.equal(calls, 1)
    assert.equal(queue.stats().parked, 1)
    // Asking again right away changes nothing: the fragment keeps its waiting time.
    await askAgain()
    assert.equal(calls, 1, 'a failed fragment is not retried at once')
    // Each retry comes once its longer wait is over.
    for (let attempt = 1; attempt <= CHAT_ZH_RETRY_DELAYS.length; attempt += 1) {
      clock += CHAT_ZH_RETRY_DELAYS[attempt - 1] + 1
      await askAgain()
      assert.equal(calls, attempt + 1, 'retry number ' + attempt)
    }
    assert.equal(calls, CHAT_ZH_MAX_ATTEMPTS)
    clock += 365 * 24 * 60 * 60 * 1000
    await askAgain()
    assert.equal(calls, CHAT_ZH_MAX_ATTEMPTS, 'after the last attempt the fragment waits for a reset')
    // The translator came back: every parked fragment starts over.
    queue.reset()
    queue.flush()
    await sleep(15)
    assert.equal(calls, CHAT_ZH_MAX_ATTEMPTS + 1)
  } finally {
    queue.dispose()
  }
})

test('a detached result listener cannot cause another batch or suppress the next item', async t => {
  const received = []
  const queue = createChatZhQueue({ translate: echo, onResult(text) {
    received.push(text)
    if (text === 'first') throw new Error('detached')
  } })
  t.after(() => queue.dispose())
  for (const text of ['first', 'second']) queue.enqueue(text)
  queue.flush()
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(received, ['first', 'second'])
  assert.equal(queue.stats().parked, 0)
  assert.equal(queue.stats().cached, 2)
})

test('a retry already due at batch completion is woken without further input', async t => {
  let calls = 0
  const queue = createChatZhQueue({
    debounceMs: 0, retryDelays: [0], now: () => 0,
    translate: async texts => ++calls === 1 ? [] : echo(texts),
  })
  t.after(() => queue.dispose())
  queue.enqueue('late')
  assert.ok(await until(() => queue.get('late') === zhOf('late')))
  assert.equal(calls, 2)
})

test('three rejected Remote envelopes pause the queue even when calls resolve', async t => {
  const queue = createChatZhQueue({
    batchSize: 1, concurrency: 1, now: () => 10,
    translate: async () => ({ ok: false, error: { code: 'busy' } }),
  })
  t.after(() => queue.dispose())
  for (const text of ['first', 'second', 'third', 'fourth']) queue.enqueue(text)
  queue.flush()
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(queue.stats().requests, 3)
  assert.equal(queue.stats().breaker, true)
  assert.equal(queue.stats().pending, 1)
})

test('invalid cache and rate limits use defaults and zero cache is supported', async t => {
  for (const limit of [-1, 0, NaN]) {
    const queue = createChatZhQueue({ cacheLimit: limit, maxPerMinute: 0, translate: async texts => echo(texts) })
    t.after(() => queue.dispose())
    queue.enqueue('hello')
    queue.flush()
    await new Promise(resolve => setImmediate(resolve))
    assert.equal(queue.stats().cached, limit === 0 ? 0 : 1)
  }
})

test('a rejected batch pauses every request until the pause is over', async () => {
  let clock = 0
  let reject = true
  const calls = []
  const queue = createChatZhQueue({
    debounceMs: 1,
    now: () => clock,
    translate: async (texts) => {
      calls.push(texts)
      if (reject) throw Object.assign(new Error('rejected'), { code: 'chatToolbox/translator-unavailable' })
      return echo(texts)
    },
  })
  try {
    queue.enqueue('First prose.')
    queue.flush()
    await sleep(15)
    assert.equal(calls.length, 1)
    assert.equal(queue.stats().breaker, true, 'an unavailable service pauses the queue')
    queue.enqueue('Second prose.')
    queue.flush()
    await sleep(15)
    assert.equal(calls.length, 1, 'nothing leaves while the queue is paused')
    reject = false
    clock += CHAT_ZH_BREAKER_MS + 1
    queue.enqueue('Second prose.')
    queue.flush()
    await sleep(15)
    assert.deepEqual([...calls[1]].sort(), ['First prose.', 'Second prose.'], 'the pause lifts: the queued fragment and the one whose wait is over both go out')
    assert.equal(queue.get('Second prose.'), zhOf('Second prose.'))
  } finally {
    queue.dispose()
  }
})

test('cancel drops queued work and an aborted request is not a failure', async () => {
  let calls = 0
  const queue = createChatZhQueue({
    debounceMs: 1,
    translate: (texts, signal) => new Promise((_, reject) => {
      calls += 1
      signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })))
    }),
  })
  try {
    queue.enqueue('In flight.')
    queue.flush()
    await sleep(10)
    assert.equal(calls, 1)
    queue.cancel()
    await sleep(10)
    assert.equal(queue.stats().parked, 0, 'the user switching the feature off is not a translation failure')
    assert.equal(queue.stats().inflight, 0)
    queue.enqueue('Queued later.')
    queue.flush()
    await sleep(10)
    assert.equal(calls, 2, 'the queue works again once the feature is back')
  } finally {
    queue.dispose()
  }
})

test('clear forgets every translation for a new target language', async () => {
  const calls = []
  const queue = createChatZhQueue({ debounceMs: 1, translate: async (texts) => { calls.push(texts); return echo(texts) } })
  try {
    queue.enqueue('Same sentence.')
    queue.flush()
    await sleep(15)
    queue.enqueue('Same sentence.')
    queue.flush()
    await sleep(15)
    assert.equal(calls.length, 1, 'a cached translation is reused')
    queue.clear()
    queue.enqueue('Same sentence.')
    queue.flush()
    await sleep(15)
    assert.equal(calls.length, 2, 'another target language asks again')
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

/** One compound selector: an optional tag followed by any number of attributes. */
function matchesSimple(element, selector) {
  const part = selector.trim()
  if (part === '') return false
  const parsed = /^([A-Za-z][\w-]*)?((?:\[[^\]]*\])*)$/.exec(part)
  if (parsed === null) return element.tagName === part.toUpperCase()
  if (parsed[1] !== undefined && element.tagName !== parsed[1].toUpperCase()) return false
  for (const attribute of parsed[2].matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/g)) {
    if (!(attribute[1] in element.attributes)) return false
    if (attribute[2] !== undefined && element.attributes[attribute[1]] !== attribute[2]) return false
  }
  return true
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
    removeAttribute(name) { delete element.attributes[name] },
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
    compareDocumentPosition(other) {
      const path = node => node.parentElement ? [...path(node.parentElement), node] : [node]
      const left = path(element)
      const right = path(other)
      let i = 0
      while (left[i] && left[i] === right[i]) i++
      if (!left[i]) return 4
      if (!right[i]) return 2
      const siblings = left[i - 1].childNodes
      return siblings.indexOf(left[i]) < siblings.indexOf(right[i]) ? 4 : 2
    },
    closest(selector) {
      let node = element
      while (node) {
        if (typeof node.matches === 'function' && node.matches(selector)) return node
        node = node.parentElement
      }
      return null
    },
  }
  const queryAll = (scope, selector) => {
    const found = []
    const walk = (current) => {
      for (const child of current.childNodes) {
        if (child.nodeType !== 1) continue
        if (child.matches(selector)) found.push(child)
        walk(child)
      }
    }
    walk(scope)
    return found
  }
  element.querySelector = selector => queryAll(element, selector)[0] ?? null
  element.querySelectorAll = selector => queryAll(element, selector)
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
  return { body, createElement: tag => createElement(tag) }
}

function installObserver() {
  let callback = null
  const instances = []
  class FakeObserver {
    constructor(cb) { callback = cb; this.disconnected = false; this.options = undefined; instances.push(this) }
    observe(target, options) { this.options = options }
    disconnect() { this.disconnected = true }
  }
  return {
    Observer: FakeObserver,
    fire(records) { callback(records) },
    get instance() { return instances[instances.length - 1] },
  }
}

const addText = (parent, value) => {
  const node = createTextNode(value, parent)
  parent.childNodes.push(node)
  return node
}
const child = (parent, tag, attrs) => parent.appendChild(createElement(tag, attrs))

/**
 * A collapsible row the way DSH renders it: a data-variant root whose header
 * (data-disclosure-header) holds the title and the summary, with the expanded
 * body beside the header once the row is open.
 */
function buildRow({ variant = 'think', preview = true, title = '思考', summary = '', body = [] }) {
  const root = createElement('div', { 'data-variant': variant, 'data-state': 'ok' })
  if (variant === 'think' && preview) root.setAttribute('data-preview', '')
  const header = child(root, 'div', { 'data-disclosure-header': '' })
  if (title !== null) addText(child(header, 'span'), title)
  const summaryNode = addText(child(header, 'span'), summary)
  const bodyNode = body.length > 0 ? child(root, 'div') : null
  for (const text of body) addText(child(bodyNode, 'span'), text)
  return { root, header, summary: summaryNode, body: bodyNode }
}

/** A shell row: no disclosure header, the summary sits directly in the root. */
function buildBashRow(summary) {
  const root = createElement('div', { 'data-variant': 'bash', 'data-state': 'ok' })
  return { root, summary: addText(child(root, 'span'), summary) }
}

/** A context-injection row: the producer name carries its own anchor. */
function buildContextRow(source) {
  const row = createElement('div')
  const span = child(row, 'span')
  span.setAttribute('data-context-source', '')
  return { row, source: addText(span, source) }
}

/** A turn-failure seat: a localized title, the raw error sentence, and an error code. */
function buildTurnError(message) {
  const seat = createElement('div', { 'data-chat-flow-kind': 'turn-error', 'data-chat-node-key': 'node-1' })
  const title = addText(child(seat, 'span'), '任务失败')
  const messageNode = addText(child(seat, 'span'), message)
  addText(child(seat, 'code'), 'E_FAILED')
  return { seat, title, message: messageNode }
}

const readyState = (overrides = {}) => ({
  ready: true,
  enabled: true,
  mode: 'bilingual',
  target: 'zh-CN',
  translator: true,
  dict: mergeChatZhDict({}),
  ...overrides,
})

async function mountGuard(rows, { state, translate, debounceMs = 1 } = {}) {
  const doc = createDocument(Array.isArray(rows) ? rows : [rows])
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

const lineOf = row => row.childNodes.find(node => node.nodeType === 1 && node.hasAttribute('data-dsh-zh-line'))

/** Wait until a condition holds (translations arrive through timers), with a bound. */
async function until(condition, limit = 1500) {
  const start = Date.now()
  while (!condition() && Date.now() - start < limit) await sleep(5)
  return condition()
}

/** Collect every batch the translator was asked for. */
function recorder(translate) {
  const requested = []
  return {
    requested,
    translate: async (texts) => {
      requested.push(texts)
      return translate ? translate(texts) : { translations: [] }
    },
  }
}

test('the guard translates a reasoning preview into one bilingual line', async () => {
  const original = 'Let me get the recipe and generate the image.'
  const { root, summary } = buildRow({ summary: original })
  const rec = recorder(echo)
  const guard = await mountGuard(root, { state: readyState(), translate: rec.translate })
  try {
    assert.ok(await until(() => lineOf(root) !== undefined), 'the translation line arrives')
    assert.deepEqual(rec.requested, [[original]])
    assert.equal(summary.nodeValue, original, 'bilingual mode never touches the original text node')
    const line = lineOf(root)
    assert.ok(line, 'a translation line was appended to the row')
    assert.equal(line.textContent, zhOf(original))

    // A React re-render re-creates the text content; the cached line stays.
    summary.nodeValue = original
    guard.dom.fire([{ type: 'characterData', target: summary }])
    await sleep(10)
    assert.equal(line.textContent, zhOf(original))
    assert.equal(rec.requested.length, 1, 'the cached translation is reused, not re-requested')
  } finally {
    guard.dispose()
  }
})

test('the guard resolves fixed identifiers through the dictionary without a request', async () => {
  const { row } = buildContextRow('runtime-context')
  const rec = recorder()
  const guard = await mountGuard(row, { state: readyState(), translate: rec.translate })
  try {
    await sleep(20)
    assert.equal(rec.requested.length, 0, 'dictionary hits never reach the translator')
    const line = lineOf(row)
    assert.ok(line)
    assert.equal(line.textContent, '运行时上下文')
  } finally {
    guard.dispose()
  }
})

test('a row summary resolves its identifiers segment by segment and keeps the Chinese parts', async () => {
  const { root } = buildRow({ variant: 'others', summary: '玩法 · builtin:desk-figurine · 基于 1 张参考图' })
  const guard = await mountGuard(root, { state: readyState(), translate: async () => ({ translations: [] }) })
  try {
    await sleep(20)
    const line = lineOf(root)
    assert.ok(line)
    assert.equal(line.textContent, '玩法 · 内置·桌面手办 · 基于 1 张参考图')
  } finally {
    guard.dispose()
  }
})

test('an error row shows the Chinese prefix before the machine translation', async () => {
  const { root } = buildRow({ variant: 'others', summary: 'Error: No image model is configured' })
  const guard = await mountGuard(root, {
    state: readyState(),
    translate: async (texts) => ({ translations: texts.map(text => ({ text, zh: '没有配置图片模型' })) }),
  })
  try {
    await sleep(30)
    const line = lineOf(root)
    assert.ok(line)
    assert.equal(line.textContent, '错误：没有配置图片模型')
  } finally {
    guard.dispose()
  }
})

test('a failing translator leaves the row in English and warns once', async () => {
  const original = 'Let me check the plugin config.'
  const { root, summary } = buildRow({ summary: original })
  const warnings = []
  const previousWarn = console.warn
  console.warn = (...args) => { warnings.push(args.join(' ')) }
  const rec = recorder(async () => { throw new Error('fetch failed') })
  const guard = await mountGuard(root, { state: readyState(), translate: rec.translate })
  try {
    await sleep(30)
    assert.equal(summary.nodeValue, original, 'a failed translation keeps the original text')
    assert.equal(lineOf(root), undefined)
    assert.equal(warnings.filter(line => line.includes('chat zh')).length, 1, 'one warning, not one per fragment')
  } finally {
    console.warn = previousWarn
    guard.dispose()
  }
})

test('only the header of a row is read; the expanded body is never translated', async () => {
  const { root } = buildRow({
    variant: 'others',
    summary: 'Search for usages of the guard',
    body: ['Found 12 files matching the pattern', 'Pending review'],
  })
  const rec = recorder()
  const guard = await mountGuard(root, { state: readyState(), translate: rec.translate })
  try {
    await sleep(20)
    assert.deepEqual(rec.requested, [['Search for usages of the guard']], 'tool output inside the body is left alone')
  } finally {
    guard.dispose()
  }
})

test('a shell row without a disclosure header is still read, and a command is never translated', async () => {
  const described = buildBashRow('Run the unit tests for the parser')
  const command = buildBashRow('npm test')
  const rec = recorder()
  const guard = await mountGuard([described.root, command.root], { state: readyState(), translate: rec.translate })
  try {
    await sleep(20)
    assert.deepEqual(rec.requested, [['Run the unit tests for the parser']])
  } finally {
    guard.dispose()
  }
})

test('a reasoning row that hides its preview is skipped until the preview is shown again', async () => {
  const { root } = buildRow({ preview: false, summary: 'Let me look into this first.' })
  const rec = recorder()
  const guard = await mountGuard(root, { state: readyState(), translate: rec.translate })
  try {
    await sleep(20)
    assert.equal(rec.requested.length, 0, 'a hidden summary needs no translation')
    root.setAttribute('data-preview', '')
    guard.dom.fire([{ type: 'attributes', target: root, attributeName: 'data-preview' }])
    assert.ok(await until(() => rec.requested.length === 1), 'the preview is asked for once it is shown')
    assert.deepEqual(rec.requested, [['Let me look into this first.']])
    assert.ok(guard.dom.instance.options.attributeFilter.includes('data-preview'), 'the guard watches the preview attribute')
  } finally {
    guard.dispose()
  }
})

test('a turn failure shows its raw error sentence in Chinese beside the localized title', async () => {
  const { seat, title, message } = buildTurnError('The model request timed out.')
  const guard = await mountGuard(seat, {
    state: readyState(),
    translate: async texts => ({ translations: texts.map(text => ({ text, zh: '模型请求超时。' })) }),
  })
  try {
    await sleep(30)
    assert.equal(title.nodeValue, '任务失败', 'the localized title is untouched')
    assert.equal(message.nodeValue, 'The model request timed out.')
    const line = lineOf(seat)
    assert.ok(line, 'the line is appended to the seat')
    assert.equal(line.textContent, '模型请求超时。')
  } finally {
    guard.dispose()
  }
})

test('nothing is requested before the saved choice is known', async () => {
  const { root, summary } = buildRow({ summary: 'Let me check the plugin config.' })
  const rec = recorder(echo)
  const state = readyState({ ready: false })
  const guard = await mountGuard(root, { state, translate: rec.translate })
  try {
    await sleep(20)
    assert.equal(rec.requested.length, 0, 'the on-by-default guess must not start the translator')
    assert.equal(lineOf(root), undefined)
    assert.equal(summary.nodeValue, 'Let me check the plugin config.')
    state.ready = true
    guard.dom.fire([{ type: 'childList', addedNodes: [] }])
    assert.ok(await until(() => rec.requested.length === 1), 'the row is asked for once the choice is known')
    assert.deepEqual(rec.requested, [['Let me check the plugin config.']])
  } finally {
    guard.dispose()
  }
})

test('while the Host reports no translator service, only the dictionary and the cache apply', async () => {
  const identifier = buildRow({ variant: 'others', summary: 'runtime-context' })
  const prose = buildRow({ summary: 'Free text stays as it is.' })
  const rec = recorder(echo)
  const state = readyState({ translator: false })
  const guard = await mountGuard([identifier.root, prose.root], { state, translate: rec.translate })
  try {
    await sleep(20)
    assert.equal(identifier.summary.nodeValue, 'runtime-context')
    assert.equal(lineOf(identifier.root)?.textContent, '运行时上下文', 'dictionary entries need no translator')
    assert.equal(prose.summary.nodeValue, 'Free text stays as it is.')
    assert.equal(rec.requested.length, 0, 'no request is made while the service is missing')
    state.translator = true
    guard.dom.fire([{ type: 'childList', addedNodes: [] }])
    assert.ok(await until(() => rec.requested.length === 1), 'the prose is asked for once the service is back')
    assert.deepEqual(rec.requested, [['Free text stays as it is.']])
  } finally {
    guard.dispose()
  }
})

test('disabling restores everything and stops requests', async () => {
  const original = 'Let me check the plugin config.'
  const { root, summary } = buildRow({ summary: original })
  const rec = recorder(echo)
  const state = readyState()
  const guard = await mountGuard(root, { state, translate: rec.translate })
  try {
    await sleep(30)
    assert.equal(rec.requested.length, 1)
    state.enabled = false
    guard.dom.fire([{ type: 'childList', addedNodes: [] }])
    await sleep(20)
    assert.equal(lineOf(root), undefined)
    assert.equal(summary.nodeValue, original)
    guard.dom.fire([{ type: 'characterData', target: summary }])
    await sleep(20)
    assert.equal(rec.requested.length, 1, 'a disabled guard never asks again')
    const { getChatZhActivity } = await import('../../src/zh/chat/live.js')
    assert.deepEqual(getChatZhActivity(), { phase: 'idle', failed: 0, skipped: 0, error: null })
  } finally {
    guard.dispose()
  }
})

test('disabled guards do not traverse new subtrees and still notice a late ready provider', async t => {
  const row = buildRow({ title: null, summary: 'Read' })
  const state = readyState({ enabled: false, mode: 'zh', translator: false })
  const guard = await mountGuard(row.root, { state })
  t.after(guard.dispose)
  const fragment = createElement('section')
  fragment.appendChild(buildBashRow('Running').root)
  const local = t.mock.method(fragment, 'querySelectorAll')
  const scans = t.mock.method(guard.doc.body, 'querySelectorAll')
  guard.doc.body.appendChild(fragment)
  const records = [{ type: 'childList', target: guard.doc.body, addedNodes: [fragment] }]
  guard.dom.fire(records)
  await sleep(5)
  assert.equal(local.mock.callCount() + scans.mock.callCount(), 0)
  state.enabled = true
  guard.dom.fire(records)
  assert.ok(await until(() => row.summary.nodeValue === state.dict.Read))
  assert.equal(scans.mock.callCount(), 1)
})

test('unrelated streamed editor changes do not rescan every conversation row', async t => {
  const { root, summary } = buildRow({ summary: 'Read' })
  const guard = await mountGuard(root, { state: readyState({ translator: false }) })
  t.after(guard.dispose)
  const panel = child(guard.doc.body, 'aside')
  const node = addText(panel, 'unrelated')
  const scans = t.mock.method(guard.doc.body, 'querySelectorAll')
  const headers = t.mock.method(root, 'querySelector')
  guard.dom.fire([
    { type: 'characterData', target: node }, { type: 'childList', target: panel, addedNodes: [node] },
    { type: 'attributes', target: panel, attributeName: 'data-open' },
    { type: 'attributes', target: panel, attributeName: 'data-state' },
  ])
  await sleep(10)
  assert.equal(scans.mock.callCount(), 0)
  assert.equal(headers.mock.callCount(), 0)
  summary.nodeValue = 'Running'
  guard.dom.fire([{ type: 'characterData', target: summary }])
  assert.ok(await until(() => lineOf(root).textContent === lookupChatZh('Running', CHAT_ZH_DEFAULTS)))
  assert.equal(scans.mock.callCount(), 0)
})

test('streaming and added fragments only revisit their own rows and never rewrite stable text', async t => {
  const rows = Array.from({ length: 32 }, () => buildRow({ title: null, summary: 'Read', body: ['Tool output'] }))
  const [active, stable] = rows
  const state = readyState({ mode: 'zh', translator: false })
  const guard = await mountGuard(rows.map(row => row.root), { state })
  t.after(guard.dispose)
  const scans = t.mock.method(guard.doc.body, 'querySelectorAll')
  const stableHeaders = t.mock.method(stable.root, 'querySelector')
  const activeHeaders = t.mock.method(active.root, 'querySelector')
  let writes = 0
  let value = active.summary.nodeValue
  Object.defineProperty(active.summary, 'nodeValue', { get: () => value, set(next) { writes++; value = next } })
  const output = addText(active.body, 'Running')
  const ignored = addText(child(active.header, 'code'), 'Running')
  for (let i = 0; i < 4; i++) {
    guard.dom.fire([
      { type: 'characterData', target: output }, { type: 'characterData', target: ignored },
      { type: 'childList', target: active.body, addedNodes: [output] },
      { type: 'characterData', target: active.summary },
    ])
    await sleep(5)
  }
  assert.equal(activeHeaders.mock.callCount(), 0)
  assert.equal(output.nodeValue, 'Running')
  assert.equal(ignored.nodeValue, 'Running')
  for (const word of ['Running', 'Read', 'Running', 'Read']) {
    value = word // the host streams into the same text node
    guard.dom.fire([{ type: 'characterData', target: active.summary }])
    guard.dom.fire([{ type: 'characterData', target: active.summary }])
    await sleep(5)
    assert.equal(value, state.dict[word])
  }
  const fragment = createElement('section')
  const added = buildBashRow('Pending')
  fragment.appendChild(added.root)
  guard.doc.body.appendChild(fragment)
  const local = t.mock.method(fragment, 'querySelectorAll')
  guard.dom.fire([{ type: 'childList', target: guard.doc.body, addedNodes: [fragment] }])
  await sleep(5)
  assert.equal(added.summary.nodeValue, state.dict.Pending)
  assert.equal(local.mock.callCount(), 1)
  assert.equal(scans.mock.callCount(), 0)
  assert.equal(stableHeaders.mock.callCount(), 0)
  assert.equal(writes, 4)
  assert.equal(stable.summary.nodeValue, state.dict.Read)
})

test('shared bilingual lines retain DOM order across records, moves, anchor changes and removal', async t => {
  const first = createElement('section', { 'data-chat-node-key': 'first' })
  const second = createElement('section', { 'data-chat-node-key': 'second' })
  const row = buildRow({ title: null, summary: 'Read' })
  first.appendChild(row.root)
  const nested = child(row.header, 'span', { 'data-context-source': '' })
  const name = addText(nested, 'Running')
  const extra = child(first, 'span', { 'data-context-summary': '' })
  const label = addText(extra, 'Pending')
  const state = readyState({ translator: false })
  const guard = await mountGuard([first, second], { state })
  t.after(guard.dispose)
  const scans = t.mock.method(guard.doc.body, 'querySelectorAll')
  const original = lineOf(first)
  const writes = t.mock.method(original, 'appendChild')
  assert.equal(original.textContent, [state.dict.Read, state.dict.Running, state.dict.Pending].join(' · '))
  guard.dom.fire([{ type: 'characterData', target: name }])
  await sleep(5)
  assert.equal(writes.mock.callCount(), 0)
  label.nodeValue = 'Error'
  name.nodeValue = 'Warning'
  guard.dom.fire([{ type: 'characterData', target: label }])
  guard.dom.fire([{ type: 'characterData', target: name }])
  await sleep(5)
  assert.equal(original.textContent, [state.dict.Read, state.dict.Warning, state.dict.Error].join(' · '))
  assert.equal(writes.mock.callCount(), 1)
  first.removeChild(row.root)
  second.appendChild(row.root)
  guard.dom.fire([
    { type: 'childList', target: first, removedNodes: [row.root] },
    { type: 'childList', target: second, addedNodes: [row.root] },
  ])
  await sleep(5)
  assert.equal(original.textContent, state.dict.Error)
  assert.equal(lineOf(second).textContent, [state.dict.Read, state.dict.Warning].join(' · '))
  original.remove()
  guard.dom.fire([{ type: 'childList', target: first, removedNodes: [original] }])
  await sleep(5)
  assert.equal(lineOf(first).textContent, state.dict.Error)
  extra.removeAttribute('data-context-summary')
  row.root.removeAttribute('data-preview')
  guard.dom.fire([
    { type: 'attributes', target: extra, attributeName: 'data-context-summary' },
    { type: 'attributes', target: row.root, attributeName: 'data-preview' },
  ])
  await sleep(5)
  assert.equal(lineOf(first), undefined)
  assert.equal(lineOf(second).textContent, state.dict.Warning)
  assert.equal(scans.mock.callCount(), 0)
})

test('only-zh reconciles detached, reused and reclassified candidates with in-place dictionary edits', async t => {
  const row = buildRow({ title: null, summary: 'Read' })
  const other = buildBashRow('Running')
  const wrapper = createElement('div')
  wrapper.appendChild(row.root)
  const state = readyState({ mode: 'zh', translator: false })
  const guard = await mountGuard([wrapper, other.root], { state })
  t.after(guard.dispose)
  const { body } = guard.doc
  const scans = t.mock.method(body, 'querySelectorAll')
  for (const name of ['data-state', 'data-variant', 'data-context-source', 'data-context-summary', 'data-chat-flow-kind', 'data-disclosure-header', 'data-chat-node-key']) {
    assert.ok(guard.dom.instance.options.attributeFilter.includes(name), name)
  }
  wrapper.remove()
  guard.dom.fire([{ type: 'childList', target: body, removedNodes: [wrapper] }])
  await sleep(5)
  assert.equal(row.summary.nodeValue, 'Read')
  row.summary.nodeValue = 'Pending'
  body.appendChild(wrapper)
  guard.dom.fire([{ type: 'childList', target: body, addedNodes: [wrapper] }])
  await sleep(5)
  assert.equal(row.summary.nodeValue, state.dict.Pending)
  row.root.removeAttribute('data-state')
  guard.dom.fire([{ type: 'attributes', target: row.root, attributeName: 'data-state' }])
  await sleep(5)
  assert.equal(row.summary.nodeValue, 'Pending')
  row.root.setAttribute('data-state', 'ok')
  state.dict.Running = '正在处理'
  guard.dom.fire([{ type: 'attributes', target: row.root, attributeName: 'data-state' }])
  await sleep(5)
  assert.equal(row.summary.nodeValue, state.dict.Pending)
  assert.equal(other.summary.nodeValue, '正在处理')
  delete state.dict.Running
  row.summary.nodeValue = 'Warning'
  guard.dom.fire([{ type: 'characterData', target: row.summary }])
  await sleep(5)
  assert.equal(other.summary.nodeValue, 'Running')
  assert.equal(row.summary.nodeValue, state.dict.Warning)
  assert.equal(scans.mock.callCount(), 0)
  guard.dispose()
  assert.equal(row.summary.nodeValue, 'Warning')
})

test('overlapping candidates restore only unclaimed text when the header or its anchors change', async t => {
  const row = buildRow({ title: null, summary: 'Read' })
  const label = row.summary.parentElement
  label.setAttribute('data-context-summary', '')
  const state = readyState({ mode: 'zh', translator: false })
  const guard = await mountGuard(row.root, { state })
  t.after(guard.dispose)
  const scans = t.mock.method(guard.doc.body, 'querySelectorAll')
  row.root.removeAttribute('data-preview')
  guard.dom.fire([{ type: 'attributes', target: row.root, attributeName: 'data-preview' }])
  await sleep(5)
  assert.equal(row.summary.nodeValue, state.dict.Read)
  label.removeAttribute('data-context-summary')
  guard.dom.fire([{ type: 'attributes', target: label, attributeName: 'data-context-summary' }])
  await sleep(5)
  assert.equal(row.summary.nodeValue, 'Read')
  row.root.setAttribute('data-preview', '')
  guard.dom.fire([{ type: 'attributes', target: row.root, attributeName: 'data-preview' }])
  await sleep(5)
  assert.equal(row.summary.nodeValue, state.dict.Read)
  row.header.remove()
  row.header.removeAttribute('data-disclosure-header')
  const next = child(row.root, 'div')
  const replacement = addText(next, 'Running')
  guard.dom.fire([{ type: 'childList', target: row.root, removedNodes: [row.header], addedNodes: [next] }])
  await sleep(5)
  assert.equal(row.summary.nodeValue, 'Read')
  assert.equal(replacement.nodeValue, state.dict.Running)
  assert.equal(scans.mock.callCount(), 0)
})

test('translation completions update every waiting row without a body scan or a stale write', async t => {
  const sentence = 'Read the latest change in this project.'
  const rows = [buildBashRow(sentence), buildBashRow('Error: ' + sentence), buildBashRow('Pending'), buildBashRow(sentence)]
  let release
  const translate = texts => new Promise(resolve => { release = () => resolve(echo(texts)) })
  const guard = await mountGuard(rows.map(row => row.root), { state: readyState(), translate })
  t.after(guard.dispose)
  const scans = t.mock.method(guard.doc.body, 'querySelectorAll')
  const stable = t.mock.method(rows[2].root, 'querySelector')
  assert.ok(await until(() => release))
  rows[3].summary.nodeValue = 'Running'
  guard.dom.fire([{ type: 'characterData', target: rows[3].summary }])
  await sleep(5)
  const recycled = t.mock.method(rows[3].root, 'querySelector')
  release()
  assert.ok(await until(() => lineOf(rows[1].root)?.textContent === '错误：' + zhOf(sentence)))
  assert.equal(lineOf(rows[3].root).textContent, CHAT_ZH_DEFAULTS.Running)
  assert.equal(recycled.mock.callCount(), 0)
  assert.equal(lineOf(rows[0].root).textContent, zhOf(sentence))
  assert.equal(scans.mock.callCount(), 0)
  assert.equal(stable.mock.callCount(), 0)
})

test('losing the translator cancels a pending burst and reconnecting requeues it', async t => {
  const state = readyState()
  const { root } = buildRow({ summary: 'Check the plugin settings.' })
  const rec = recorder(echo)
  const guard = await mountGuard(root, { state, translate: rec.translate, debounceMs: 40 })
  t.after(guard.dispose)
  state.translator = false
  guard.dom.fire([{ type: 'attributes', target: root }])
  await sleep(70)
  assert.equal(rec.requested.length, 0)
  state.translator = true
  guard.dom.fire([{ type: 'attributes', target: root }])
  assert.ok(await until(() => rec.requested.length === 1))
})

test('switching the feature off at once cancels what was already queued', async () => {
  const { root } = buildRow({ summary: 'Some private reasoning text.' })
  const rec = recorder()
  const state = readyState()
  const guard = await mountGuard(root, { state, translate: rec.translate, debounceMs: 350 })
  try {
    state.enabled = false
    guard.dom.fire([{ type: 'childList', addedNodes: [] }])
    await sleep(600)
    assert.equal(rec.requested.length, 0, 'the queued fragment never leaves')
  } finally {
    guard.dispose()
  }
})

test('switching the feature off and on again gives a parked fragment its retries back', async () => {
  const { root } = buildRow({ summary: 'This row keeps failing to translate.' })
  let calls = 0
  const state = { ...readyState(), enabled: true }
  const guard = await mountGuard(root, {
    state,
    translate: async (texts) => { calls += 1; return { translations: texts.map(text => ({ text, zh: null, error: 'failed' })) } },
  })
  try {
    assert.ok(await until(() => calls === 1), 'the first attempt is made')
    state.enabled = false
    guard.dom.fire([{ type: 'childList', addedNodes: [] }])
    await sleep(10) // the guard sees the layer switched off
    state.enabled = true
    guard.dom.fire([{ type: 'childList', addedNodes: [] }])
    assert.ok(await until(() => calls === 2), 'the user switching the layer back on retries the parked fragment')
  } finally {
    guard.dispose()
  }
})

test('another target language asks for every translation again', async () => {
  const { root } = buildRow({ summary: 'Let me check the plugin config.' })
  const rec = recorder(echo)
  const state = readyState()
  const guard = await mountGuard(root, { state, translate: rec.translate })
  try {
    await sleep(30)
    assert.equal(rec.requested.length, 1)
    state.target = 'zh-TW'
    guard.dom.fire([{ type: 'childList', addedNodes: [] }])
    assert.ok(await until(() => rec.requested.length === 2), 'translations learned for the old target are void')
  } finally {
    guard.dispose()
  }
})

test('a translation line the host removed is appended again', async () => {
  const original = 'Let me get the recipe and generate the image.'
  const { root } = buildRow({ summary: original })
  const guard = await mountGuard(root, { state: readyState(), translate: echo })
  try {
    assert.ok(await until(() => lineOf(root) !== undefined), 'the translation line arrives')
    const line = lineOf(root)
    root.removeChild(line) // the host rebuilt the row's children
    guard.dom.fire([{ type: 'childList', addedNodes: [] }])
    await sleep(15)
    assert.notEqual(lineOf(root), undefined, 'a fresh line takes its place')
    assert.equal(lineOf(root).textContent, zhOf(original))
  } finally {
    guard.dispose()
  }
})

/* ---------- only-zh mode ---------- */

test('only-zh mode rewrites the text node and restores it when switched back', async () => {
  const original = 'Let me check the plugin config.'
  const { root, summary } = buildRow({ summary: original })
  const guard = await mountGuard(root, { translate: echo })
  try {
    setChatZhLive({ ...LIVE_OFF })
    await sleep(30)
    setChatZhLive({ enabled: true, mode: 'zh', dict: mergeChatZhDict({}) })
    assert.equal(summary.nodeValue, zhOf(original), 'only-zh replaces the node value')
    assert.equal(lineOf(root), undefined)

    setChatZhLive({ enabled: true, mode: 'bilingual', dict: mergeChatZhDict({}) })
    assert.equal(summary.nodeValue, original, 'switching back restores the original')
  } finally {
    setChatZhLive({ ...LIVE_OFF })
    guard.dispose()
  }
})

test('only-zh mode keeps the host text while a changed row waits for its new translation', async () => {
  const first = 'Alpha beta gamma.'
  const second = 'Alpha beta gamma delta.'
  const { root, summary } = buildRow({ summary: first })
  const requested = []
  const gates = []
  const translate = texts => new Promise((resolve) => {
    requested.push(texts)
    gates.push(() => resolve(echo(texts)))
  })
  /** Let every request that has reached the translator so far answer. */
  const release = async () => {
    for (let wait = 0; wait < 100 && gates.length === 0; wait++) await sleep(5)
    for (const open of gates.splice(0)) open()
    await sleep(15)
  }
  const guard = await mountGuard(root, { state: readyState({ mode: 'zh' }), translate })
  try {
    await sleep(15)
    await release()
    assert.equal(summary.nodeValue, zhOf(first))
    summary.nodeValue = second // the host streams more text into the same node
    guard.dom.fire([{ type: 'characterData', target: summary }])
    await sleep(15)
    assert.equal(summary.nodeValue, second, 'the host text stays; no older text is written back')
    await release()
    assert.equal(summary.nodeValue, zhOf(second), 'the row ends on the newest translation')
    assert.deepEqual(requested, [[first], [second]])
  } finally {
    guard.dispose()
  }
})

test('switching the layer off or back to bilingual restores the latest host text, not an older one', async () => {
  const state = readyState({ mode: 'zh' })
  const { root, summary } = buildRow({ variant: 'others', summary: 'runtime-context' })
  const guard = await mountGuard(root, { state, translate: async () => ({ translations: [] }) })
  try {
    assert.equal(summary.nodeValue, '运行时上下文', 'a dictionary hit resolves at once')
    summary.nodeValue = 'skill-catalog' // the host rewrites the same node
    guard.dom.fire([{ type: 'characterData', target: summary }])
    await sleep(10)
    assert.equal(summary.nodeValue, '技能目录')
    state.enabled = false
    guard.dom.fire([{ type: 'childList', addedNodes: [] }])
    await sleep(10)
    assert.equal(summary.nodeValue, 'skill-catalog', 'what the host rendered last comes back')
    state.enabled = true
    guard.dom.fire([{ type: 'childList', addedNodes: [] }])
    await sleep(10)
    assert.equal(summary.nodeValue, '技能目录')
    state.mode = 'bilingual'
    guard.dom.fire([{ type: 'childList', addedNodes: [] }])
    await sleep(10)
    assert.equal(summary.nodeValue, 'skill-catalog', 'leaving only-zh puts the latest host text back')
    assert.equal(lineOf(root)?.textContent, '技能目录')
  } finally {
    guard.dispose()
  }
})

test('only-zh mode puts the host text back into a row that hides its summary', async () => {
  const original = 'Let me check the plugin config.'
  const { root, summary } = buildRow({ summary: original })
  const guard = await mountGuard(root, { state: readyState({ mode: 'zh' }), translate: echo })
  try {
    assert.ok(await until(() => summary.nodeValue === zhOf(original)), 'the row is rewritten')
    root.removeAttribute('data-preview') // the row expands and hides its preview
    guard.dom.fire([{ type: 'attributes', target: root, attributeName: 'data-preview' }])
    await sleep(15)
    assert.equal(summary.nodeValue, original, 'a node the guard no longer manages is restored')
  } finally {
    guard.dispose()
  }
})

test('only-zh mode takes the streaming highlight copy of a summary along', async () => {
  const original = 'Let me check the plugin config.'
  const { root, summary } = buildRow({ summary: original })
  // DSH draws a moving highlight over a streaming summary from a second copy of the text.
  const shimmer = summary.parentElement.parentElement.parentElement
  shimmer.setAttribute('data-shimmer', '')
  const copy = child(shimmer, 'span')
  copy.setAttribute('data-shimmer-text', original)
  const guard = await mountGuard(root, { state: readyState({ mode: 'zh' }), translate: echo })
  try {
    assert.ok(await until(() => summary.nodeValue === zhOf(original)), 'the row is rewritten')
    assert.equal(copy.getAttribute('data-shimmer-text'), zhOf(original), 'the highlight copy shows the translation too')
    guard.dispose()
    assert.equal(copy.getAttribute('data-shimmer-text'), original, 'and the original comes back with it')
  } finally {
    guard.dispose()
  }
})

test('a node the host rewrote is never restored to an older text, even when its row stops being read', async () => {
  const first = 'First paragraph of the reasoning.'
  const settled = 'Last paragraph first line, the final preview.'
  const { root, summary } = buildRow({ summary: first })
  const guard = await mountGuard(root, { state: readyState({ mode: 'zh' }), translate: echo })
  try {
    assert.ok(await until(() => summary.nodeValue === zhOf(first)), 'the streaming preview is translated')
    // The row settles: the host swaps in the final preview text and hides the
    // preview in the same commit (the compact transcript view).
    summary.nodeValue = settled
    root.removeAttribute('data-preview')
    guard.dom.fire([
      { type: 'characterData', target: summary },
      { type: 'attributes', target: root, attributeName: 'data-preview' },
    ])
    await sleep(20)
    assert.equal(summary.nodeValue, settled, 'the host text stays; our older translation is not written back')
    root.setAttribute('data-preview', '')
    guard.dom.fire([{ type: 'attributes', target: root, attributeName: 'data-preview' }])
    assert.ok(await until(() => summary.nodeValue === zhOf(settled)), 'the final preview is translated once it is shown again')
  } finally {
    guard.dispose()
  }
})

test('an attachment button that carries data-variant alone is not read as a row', async () => {
  const message = createElement('div', { 'data-chat-node-key': 'node-2' })
  const button = child(message, 'button', { 'data-variant': 'tile' })
  const label = addText(button, 'Loading image')
  const rec = recorder(echo)
  const guard = await mountGuard(message, { state: readyState(), translate: rec.translate })
  try {
    await sleep(20)
    assert.equal(rec.requested.length, 0, 'the button is not a chat row')
    assert.equal(label.nodeValue, 'Loading image')
    assert.equal(lineOf(message), undefined, 'and no translation line is attached to the message')
  } finally {
    guard.dispose()
  }
})

test('switching the layer off also drops the fragments waiting to be retried', async () => {
  const { root } = buildRow({ summary: 'This row keeps failing to translate.' })
  let calls = 0
  const state = readyState()
  const guard = await mountGuard(root, {
    state,
    debounceMs: 1,
    translate: async (texts) => {
      calls += 1
      if (calls === 1) return { translations: texts.map(text => ({ text, zh: null, error: 'failed' })) }
      return echo(texts) // the later request would reach the translation service
    },
  })
  try {
    assert.ok(await until(() => calls === 1), 'the first attempt is made')
    state.enabled = false
    guard.dom.fire([{ type: 'childList', addedNodes: [] }])
    await sleep(15)
    // The first retry would be due 15 seconds later; a parked fragment must not
    // wake up while the layer is off.
    await sleep(120)
    assert.equal(calls, 1, 'nothing is requested while the layer is off')
  } finally {
    guard.dispose()
  }
})

test('a translation learned for the old target language is discarded after a switch', async () => {
  let release
  const pending = new Promise(resolve => { release = resolve })
  let calls = 0
  const queue = createChatZhQueue({
    debounceMs: 1,
    translate: async (texts) => {
      calls += 1
      if (calls === 1) { await pending; return { translations: texts.map(text => ({ text, zh: 'zh:' + text })) } }
      return { translations: texts.map(text => ({ text, zh: 'ja:' + text })) }
    },
  })
  try {
    queue.enqueue('Sentence to translate.')
    queue.flush()
    await sleep(15)
    assert.equal(calls, 1)
    queue.clear() // the target language changed while the batch is in flight
    release()
    await sleep(20)
    assert.equal(queue.get('Sentence to translate.'), undefined, 'the old target’s answer is not cached')
    queue.enqueue('Sentence to translate.')
    queue.flush()
    assert.ok(await until(() => calls === 2), 'the new target asks again')
    assert.equal(queue.get('Sentence to translate.'), 'ja:Sentence to translate.')
  } finally {
    queue.dispose()
  }
})

test('a target switch immediately requeues identical text and isolates late failures', async t => {
  const runs = []
  const queue = createChatZhQueue({
    concurrency: 1,
    translate: (texts, signal) => new Promise((resolve, reject) => runs.push({ resolve, reject, signal })),
  })
  t.after(() => queue.dispose())
  const submit = () => { queue.enqueue('Same sentence.'); queue.flush() }
  submit()
  queue.clear()
  submit()
  assert.equal(runs.length, 2)
  assert.ok(runs[0].signal.aborted)
  runs[0].reject(new Error('unavailable'))
  await Promise.resolve()
  submit()
  assert.equal(runs.length, 2)
  assert.equal(queue.stats().breaker, false)
  assert.equal(queue.stats().active, 1)
  assert.equal(queue.stats().inflight, 1)
  assert.equal(queue.stats().parked, 0)
  runs[1].resolve([{ text: 'Same sentence.', zh: '新译文' }])
  await Promise.resolve()
  assert.equal(queue.get('Same sentence.'), '新译文')
  assert.equal(queue.stats().active, 0)
})

test('only-zh restores the source when its dictionary entry goes away', async t => {
  const original = 'Task notes from this workspace.'
  const { root, summary } = buildRow({ summary: original })
  const state = readyState({ mode: 'zh', translator: false, dict: mergeChatZhDict({ [original]: '任务笔记' }) })
  const guard = await mountGuard(root, { state, translate: echo })
  t.after(() => guard.dispose())
  assert.equal(summary.nodeValue, '任务笔记')
  state.dict = mergeChatZhDict({})
  guard.dom.fire([{ type: 'childList', addedNodes: [] }])
  assert.ok(await until(() => summary.nodeValue === original))
})

test('the guard disposes cleanly and leaves no line or rewritten text behind', async () => {
  const original = 'Let me check the plugin config.'
  const { root, summary } = buildRow({ summary: original })
  setChatZhLive({ ...LIVE_OFF })
  const guard = await mountGuard(root, { translate: echo })
  try {
    await sleep(30)
    setChatZhLive({ enabled: true, mode: 'zh', dict: mergeChatZhDict({}) })
    assert.notEqual(summary.nodeValue, original)
    guard.dispose()
    assert.equal(summary.nodeValue, original, 'dispose restores the original text')
    assert.equal(lineOf(root), undefined)
  } finally {
    setChatZhLive({ ...LIVE_OFF })
    guard.dispose()
  }
})

test('the guard is a no-op without a DOM', () => {
  const dispose = mountChatZhGuard({ document: undefined, getState: () => readyState() })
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
  try {
    const button = tree.root.findByType('button')
    assert.equal(button.props['aria-label'], 'chatZh.toggleBilingual')
    act(() => { button.props.onClick() })
    assert.deepEqual(writes, [{ chatZh: true, chatZhMode: 'zh' }])
    assert.equal(tree.root.findByType('button').props['aria-label'], 'chatZh.toggleZh · chatZh.toggleSaving')
    act(() => { tree.root.findByType('button').props.onClick() })
    assert.deepEqual(writes[1], { chatZh: false, chatZhMode: 'zh' })
  } finally {
    act(() => { tree.unmount() })
    setChatZhConfigWriter(null)
    setChatZhLive({ ...LIVE_OFF })
  }
})

test('the header toggle returns to the saved choice when the config form refuses the write', async () => {
  setChatZhConfigWriter(() => false)
  setChatZhLive({ ...LIVE_OFF })
  let tree
  act(() => {
    tree = renderer.create(React.createElement(ChatZhToggleButton, { t: key => key }))
  })
  try {
    await act(async () => { tree.root.findByType('button').props.onClick() })
    await act(async () => { await sleep(10) })
    assert.equal(getChatZhLive().mode, 'bilingual', 'a refused write puts the saved choice back')
    assert.equal(tree.root.findByType('button').props['aria-label'], 'chatZh.toggleBilingual · chatZh.toggleSaveFailed')
  } finally {
    act(() => { tree.unmount() })
    setChatZhConfigWriter(null)
    setChatZhLive({ ...LIVE_OFF })
  }
})

test('an older failed header write cannot roll back a newer successful choice', async () => {
  let rejectFirst
  let writes = 0
  setChatZhConfigWriter(() => {
    writes += 1
    return writes === 1
      ? new Promise((_, reject) => { rejectFirst = reject })
      : Promise.resolve(true)
  })
  setChatZhLive({ ...LIVE_OFF })
  let tree
  await act(async () => {
    tree = renderer.create(React.createElement(ChatZhToggleButton, { t: key => key }))
  })
  try {
    await act(async () => { tree.root.findByType('button').props.onClick() })
    await act(async () => { tree.root.findByType('button').props.onClick() })
    rejectFirst(false)
    await act(async () => { await sleep(10) })
    assert.equal(getChatZhLive().enabled, false, 'the newest off state survives the older failure')
    assert.equal(getChatZhLive().mode, 'zh')
    assert.equal(getChatZhLive().write.phase, 'saved')
    assert.equal(tree.root.findByType('button').props['aria-label'].startsWith('chatZh.toggleOff'), true)
  } finally {
    await act(async () => { tree.unmount() })
    setChatZhConfigWriter(null)
    setChatZhLive({ ...LIVE_OFF })
  }
})

test('without a config form the toggle choice lasts for the session', async () => {
  assert.equal(await writeChatZhConfig({ chatZh: true, chatZhMode: 'zh' }), null, 'no writer is not a refusal')
  setChatZhLive({ ...LIVE_OFF })
  let tree
  act(() => {
    tree = renderer.create(React.createElement(ChatZhToggleButton, { t: key => key }))
  })
  try {
    await act(async () => { tree.root.findByType('button').props.onClick() })
    await act(async () => { await sleep(10) })
    assert.equal(getChatZhLive().mode, 'zh', 'the choice is kept for this session')
  } finally {
    act(() => { tree.unmount() })
    setChatZhLive({ ...LIVE_OFF })
  }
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

/** A config form whose snapshot is a stable object, as the real one is. */
function settingsForm(value, mutate) {
  const snapshot = { value, status: 'ready', writable: true }
  return {
    getSnapshot: () => snapshot,
    subscribe: () => () => {},
    mutate,
  }
}

const mountSettings = async (form) => {
  let tree
  await act(async () => {
    tree = renderer.create(React.createElement(ChatZhSection, { form, t: key => key }))
  })
  return tree
}
const saveButton = tree => tree.root.findAllByType('button').find(b => b.props.children === 'chatZhSave')
const targetInput = tree => tree.root.find(el => el.props.id === 'dsh-mr-chatZhTarget')

test('the settings section saves the toggle, mode, and target in one pass', async () => {
  const calls = []
  const form = settingsForm({ chatZh: true, chatZhMode: 'bilingual', chatZhTarget: 'zh-CN' }, async ops => { calls.push(ops); return true })
  const tree = await mountSettings(form)
  try {
    const toggle = tree.root.find(el => el.props.id === 'dsh-mr-chatZh')
    const zhMode = tree.root.find(el => el.props.id === 'dsh-mr-chatZhMode-zh')
    await act(async () => { toggle.props.onChange({ target: { checked: false } }) })
    await act(async () => { zhMode.props.onChange({ target: {} }) })
    await act(async () => { targetInput(tree).props.onChange({ target: { value: 'zh-TW' } }) })
    assert.equal(saveButton(tree).props.disabled, false)
    await act(async () => { await saveButton(tree).props.onClick() })
    assert.deepEqual(calls, [[
      { op: 'set', path: ['chatZh'], value: false },
      { op: 'set', path: ['chatZhMode'], value: 'zh' },
      { op: 'set', path: ['chatZhTarget'], value: 'zh-TW' },
    ]])
    assert.equal(getChatZhLive().enabled, false)
    assert.equal(getChatZhLive().mode, 'zh')
    assert.equal(getChatZhLive().ready, true, 'a saved choice is authoritative')
  } finally {
    act(() => { tree.unmount() })
    setChatZhLive({ ...LIVE_OFF })
  }
})

test('the settings section refuses a target that is not a language tag', async () => {
  const calls = []
  const form = settingsForm({ chatZh: true, chatZhMode: 'bilingual', chatZhTarget: 'zh-CN' }, async ops => { calls.push(ops); return true })
  const tree = await mountSettings(form)
  try {
    await act(async () => { targetInput(tree).props.onChange({ target: { value: '中文' } }) })
    assert.equal(targetInput(tree).props['aria-invalid'], true)
    assert.equal(saveButton(tree).props.disabled, true, 'an invalid tag cannot be saved')
    assert.ok(tree.root.findAll(el => el.props.children === 'chatZhTargetInvalid').length > 0)
    await act(async () => { targetInput(tree).props.onChange({ target: { value: 'ja' } }) })
    assert.equal(saveButton(tree).props.disabled, false)
    assert.equal(calls.length, 0)
  } finally {
    act(() => { tree.unmount() })
  }
})

test('the settings section says when no translator service is mounted', async () => {
  const form = settingsForm({ chatZh: true, chatZhMode: 'bilingual', chatZhTarget: 'zh-CN' }, async () => true)
  setChatZhLive({ ...LIVE_OFF, translator: false })
  const tree = await mountSettings(form)
  try {
    assert.ok(tree.root.findAll(el => el.props.children === 'chatZhNoTranslator').length > 0)
    await act(async () => { setChatZhLive({ translator: true }) })
    assert.equal(tree.root.findAll(el => el.props.children === 'chatZhNoTranslator').length, 0)
    await act(async () => { setChatZhLive({ translator: false, translatorMode: 'dictionary' }) })
    assert.ok(tree.root.findAll(el => typeof el.props.children === 'string'
      && el.props.children === 'chatZhDictionaryActive').length > 0)
    assert.equal(tree.root.findAll(el => el.props.children === 'chatZhNoTranslator').length, 0)
  } finally {
    act(() => { tree.unmount() })
    setChatZhLive({ ...LIVE_OFF })
  }
})

test('a failed save keeps its notice, a successful one fades', async () => {
  let accepted = false
  const form = settingsForm({ chatZh: true, chatZhMode: 'bilingual', chatZhTarget: 'zh-CN' }, async () => accepted)
  const tree = await mountSettings(form)
  try {
    const toggle = tree.root.find(el => el.props.id === 'dsh-mr-chatZh')
    await act(async () => { toggle.props.onChange({ target: { checked: false } }) })
    await act(async () => { await saveButton(tree).props.onClick() })
    assert.ok(tree.root.findAll(el => el.props.role === 'alert').length > 0, 'a refusal is shown')
    await act(async () => { await sleep(2100) })
    assert.ok(tree.root.findAll(el => el.props.role === 'alert').length > 0, 'and stays until the next change')
    assert.equal(getChatZhLive().enabled, true, 'a refused save leaves the live state alone')
    accepted = true
    await act(async () => { await saveButton(tree).props.onClick() })
    assert.ok(tree.root.findAll(el => el.props.children === 'chatZhSaved').length > 0)
    await act(async () => { await sleep(2100) })
    assert.equal(tree.root.findAll(el => el.props.children === 'chatZhSaved').length, 0, 'a success notice fades')
  } finally {
    act(() => { tree.unmount() })
    setChatZhLive({ ...LIVE_OFF })
  }
})

/* ------------------------------------------------------------------ */
/* live state, Remote answer shapes, and the options tracker           */
/* ------------------------------------------------------------------ */

test('a partial live-state update keeps the display mode and what is already known', () => {
  setChatZhLive({ ready: true, enabled: true, mode: 'zh', target: 'zh-CN', translator: false, dict: mergeChatZhDict({}) })
  // A dictionary refresh (or any partial push) must not reset 仅中文 to 双语.
  setChatZhLive({ dict: mergeChatZhDict({ 'runtime-context': '运行时上下文' }) })
  assert.equal(getChatZhLive().mode, 'zh')
  assert.equal(getChatZhLive().enabled, true)
  assert.equal(getChatZhLive().ready, true)
  assert.equal(getChatZhLive().translator, false, 'an unknown field keeps the reported value')
  assert.equal(getChatZhLive().dict['runtime-context'], '运行时上下文')
  setChatZhLive({ translator: true })
  assert.equal(getChatZhLive().translator, true)
  setChatZhLive({ ...LIVE_OFF })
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
    chatZhTranslator: true,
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

test('the Host answer normalizes to the saved display mode and translator report', () => {
  assert.equal(normalizeUiOptions({ chatZhMode: 'zh' }).chatZhMode, 'zh')
  assert.equal(normalizeUiOptions({ chatZhMode: 'bilingual' }).chatZhMode, 'bilingual')
  assert.equal(normalizeUiOptions({}).chatZhMode, 'bilingual')
  assert.equal(normalizeUiOptions({ chatZhMode: 'zh', chatZh: false }).chatZh, false)
  assert.equal(normalizeUiOptions({ chatZhTranslator: false }).chatZhTranslator, false)
  assert.equal(normalizeUiOptions({ chatZhTranslator: true }).chatZhTranslator, true)
  assert.equal(normalizeUiOptions({}).chatZhTranslator, undefined, 'an older Host that does not report it leaves it unknown')
})

test('a Host answer that equals the default guess still counts as the answer', async () => {
  const applied = []
  let ready = false
  // The Host's answer is exactly the on-by-default guess.
  const value = { sidebarActivityBar: true, slashMenuZh: true, chatZh: true, chatZhMode: 'bilingual', chatZhTarget: 'zh-CN' }
  const dispose = createUiOptionsTracker(
    { uiOptions: async () => { if (!ready) throw new Error('host not ready'); return { ok: true, value } } },
    (options, authoritative) => applied.push({ authoritative, chatZh: options.chatZh }),
  )
  try {
    await sleep(30)
    assert.deepEqual(applied, [{ authoritative: false, chatZh: true }])
    ready = true
    await sleep(1100)
    assert.deepEqual(applied[1], { authoritative: true, chatZh: true }, 'the real answer is applied even though the values match')
  } finally {
    dispose()
  }
})

test('a Host answer arriving after dispose is not applied', async () => {
  const applied = []
  let resolveAnswer
  let calls = 0
  const dispose = createUiOptionsTracker(
    {
      uiOptions() {
        calls += 1
        if (calls > 1) return Promise.resolve({ ok: false, error: 'offline' })
        return new Promise(resolve => { resolveAnswer = resolve })
      },
    },
    (value, authoritative) => applied.push({ value, authoritative }),
  )
  try {
    await sleep(30)
    assert.equal(calls, 1, 'the first poll is in flight')
    dispose()
    resolveAnswer({ ok: true, value: { chatZh: false, chatZhMode: 'zh' } })
    await sleep(30)
    assert.deepEqual(applied, [], 'no stale answer mounts guards/styles after the fiber was disposed')
  } finally {
    dispose()
  }
})

test('a rejected options request after disposal cannot reapply defaults or send diagnostics', async () => {
  const calls = []
  let rejectRequest
  const dispose = createUiOptionsTracker({
    uiOptions: () => new Promise((_, reject) => { rejectRequest = reject }),
  }, () => calls.push('apply'), () => calls.push('report'))
  dispose()
  rejectRequest(new Error('connection closed'))
  await Promise.resolve()
  assert.deepEqual(calls, [])
})

test('an options mount failure retries even when the next answer is identical', async () => {
  let attempts = 0
  const warn = console.warn
  console.warn = () => {}
  const dispose = createUiOptionsTracker({ uiOptions: async () => ({ chatZh: true }) }, () => {
    if (++attempts === 1) throw new Error('mount not ready')
  })
  try {
    await sleep(1100)
    assert.equal(attempts, 2)
  } finally { dispose(); console.warn = warn }
})

test('uiOptions is called without a business request (zero-parameter Remote)', async () => {
  const argCounts = []
  const value = { sidebarActivityBar: true, slashMenuZh: true, chatZh: true }
  const dispose = createUiOptionsTracker(
    {
      uiOptions(...args) {
        argCounts.push(args.length)
        if (args.length > 1) throw new Error('client api: chatToolbox/uiOptions expected 0 business argument(s) plus optional AbortSignal, got 2')
        return { ok: true, value }
      },
    },
    () => {},
  )
  try {
    await sleep(30)
    assert.ok(argCounts.length >= 1)
    assert.deepEqual([...new Set(argCounts)], [1])
  } finally {
    dispose()
  }
})

test('before the first Host answer the default guess is applied as a guess', async () => {
  const applied = []
  const reported = []
  let ready = false
  const dispose = createUiOptionsTracker(
    { uiOptions: async () => { if (!ready) throw new Error('host not ready'); return { ok: true, value: { chatZh: false, chatZhMode: 'zh' } } } },
    (value, authoritative) => applied.push({ chatZh: value.chatZh, chatZhMode: value.chatZhMode, authoritative }),
    payload => reported.push(payload),
  )
  try {
    await sleep(30)
    assert.deepEqual(applied, [{ chatZh: true, chatZhMode: 'bilingual', authoritative: false }])
    ready = true
    await sleep(1100)
    assert.deepEqual(applied[1], { chatZh: false, chatZhMode: 'zh', authoritative: true }, 'the saved choice arrives as authoritative')
    const applyEvents = reported.filter(payload => payload.event === 'ui-options-apply')
    assert.equal(applyEvents.length, 2)
    assert.equal(typeof applyEvents[0].bytes, 'number')
    assert.equal('key' in applyEvents[0], false, 'the options key, with both dictionaries, is never reported')
  } finally {
    dispose()
  }
})
