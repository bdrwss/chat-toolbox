import test from 'node:test'
import assert from 'node:assert/strict'
import { createRewriteController, createRewriteSource, readRewriteInput } from '../../src/enhancer/client/composer/rewrite.js'
import { zh } from '../../src/enhancer/client/locale.js'

const t = (key, params) => {
  const template = zh[key] ?? key
  return params === undefined
    ? template
    : template.replace(/\{(\w+)\}/gu, (match, name) => name in params ? String(params[name]) : match)
}

function state(overrides = {}) {
  return {
    draft: '/rewrite 请改进',
    draftRev: 3,
    phase: 'plain',
    attachmentIds: [],
    occurrences: [],
    ...overrides,
  }
}

function facadeOf(initial) {
  let current = structuredClone(initial)
  const notices = []
  const drafts = []
  let detectText = current.draft
  let rejectEdits = false
  const rebuildDetect = () => {
    let result = ''
    let cursor = 0
    for (const ref of current.occurrences) {
      result += current.draft.slice(cursor, ref.offset) + '\uFFFC'
      cursor = ref.offset + ref.length
    }
    return result + current.draft.slice(cursor)
  }
  detectText = rebuildDetect()
  const detectToClipboard = position => {
    let detectCursor = 0
    let clipboardCursor = 0
    for (const ref of current.occurrences) {
      const plainLength = ref.offset - clipboardCursor
      const plainEnd = detectCursor + plainLength
      if (position <= plainEnd) return clipboardCursor + position - detectCursor
      const atomicEnd = plainEnd + 1
      if (position <= atomicEnd) return ref.offset + ref.length
      detectCursor = atomicEnd
      clipboardCursor = ref.offset + ref.length
    }
    return clipboardCursor + position - detectCursor
  }
  const actions = {
    insertText(text, span) {
      if (rejectEdits || span.draftRev !== current.draftRev
        || span.start < 0 || span.end < span.start || span.end > detectText.length) return false
      const start = detectToClipboard(span.start)
      const end = detectToClipboard(span.end)
      const delta = text.length - (end - start)
      const occurrences = current.occurrences.map(ref => ({
        ...ref,
        ...(ref.offset >= start && end <= ref.offset ? { offset: ref.offset + delta } : {}),
      }))
      const draft = current.draft.slice(0, start) + text + current.draft.slice(end)
      drafts.push(draft)
      current = { ...current, draft, occurrences, draftRev: current.draftRev + 1 }
      detectText = rebuildDetect()
      return true
    },
    captureInsertion() { return { start: 0, end: 0, draftRev: current.draftRev } },
    persistDraft() {},
  }
  return {
    actions,
    notices,
    drafts,
    state: { getSnapshot: () => current },
    notify(level, text) { notices.push({ level, text }) },
    rejectAtomicBlocks() { rejectEdits = true },
    setDraft(draft) {
      const text = typeof draft === 'string' ? draft : draft.text
      drafts.push(text)
      current = { ...current, draft: text, draftRev: current.draftRev + 1 }
      detectText = text
    },
  }
}

function harness({ enhance, input } = {}) {
  const initial = state()
  const facade = input ?? facadeOf(initial)
  const calls = []
  const controller = createRewriteController({
    t,
    profileForm: { getSnapshot: () => ({ value: { activeProfile: 'default' } }) },
    enhance: enhance ?? (async request => {
      calls.push(request)
      return { ok: true, value: { text: '增强后的正文', notes: undefined } }
    }),
    collectImages: async () => [],
    collectDocuments: async () => ({ documents: [], skipped: 0 }),
    inputFor: () => facade,
  })
  return { controller, facade, calls, initial }
}

test('only a leading bare /rewrite token is claimed', () => {
  assert.notEqual(readRewriteInput(state()), null)
  assert.equal(readRewriteInput(state({ draft: '/rewrite' })).input.draft, '')
  assert.equal(readRewriteInput(state({ draft: '  /rewrite\n正文' })), null)
  for (const draft of ['/other 正文', '请看 /rewrite 正文', '/rewrite-old 正文', '/usr/bin/rewrite']) {
    assert.equal(readRewriteInput(state({ draft })), null, draft)
  }
  assert.equal(readRewriteInput(state({ claim: { name: 'rewrite', token: '/rewrite ' } })), null)
})

test('reference offsets are rebased after the removed command token', () => {
  const occurrence = {
    source: 'file', ref: 'f1', offset: 9, length: 7, label: '报告',
    clipboardText: '@report',
  }
  const parsed = readRewriteInput(state({
    draft: '/rewrite @report 分析',
    occurrences: [occurrence],
  }))
  assert.equal(parsed.input.draft, '@report 分析')
  assert.equal(parsed.input.occurrences[0].offset, 0)
  assert.equal(parsed.input.command, undefined)
  assert.equal(readRewriteInput(state({
    draft: '/rewrite 正文',
    occurrences: [{ ...occurrence, offset: 0 }],
  })), null, 'a chip inside the removed token is invalid')
})

test('Enter requires an explicit review before consuming the command and supports exact undo', async () => {
  const { controller, facade, calls } = harness()
  const outcome = await controller.matchEnter(
    { sessionId: 's1' },
    '/rewrite 请改进',
    new AbortController().signal,
  )
  assert.equal(outcome, 'handled')
  await controller.settled('s1')
  assert.equal(calls.length, 1)
  assert.equal(calls[0].sessionId, 's1')
  assert.equal(calls[0].prompt, '请改进')
  assert.equal('command' in calls[0], false)
  assert.equal(facade.drafts.length, 0)
  const { review } = controller.getSnapshot('s1')
  assert.ok(review)
  assert.equal(controller.accept('s1', review), true)
  assert.deepEqual(facade.drafts, ['增强后的正文'])
  assert.equal(controller.accept('s1', review), false)
  assert.equal(controller.undo('s1'), true)
  assert.equal(facade.drafts.at(-1), '/rewrite 请改进')
  assert.ok(facade.notices.some(notice => notice.level === 'info' && notice.text.includes(t('applied'))))
  assert.equal(facade.notices.some(notice => notice.text.includes('/rewrite 增强后的正文')), false)
})

test('successful write-back preserves reference chips at their new offsets', async () => {
  const occurrence = {
    source: 'file', ref: 'f1', offset: 9, length: 7, label: '报告',
    clipboardText: '@report',
  }
  const initial = state({ draft: '/rewrite @report 分析', occurrences: [occurrence] })
  const facade = facadeOf(initial)
  const controller = createRewriteController({
    t,
    profileForm: { getSnapshot: () => ({ value: {} }) },
    enhance: async () => ({ ok: true, value: { text: '请分析 {{DSH_REF_1}} 的用途' } }),
    collectImages: async () => [],
    collectDocuments: async () => ({ documents: [], skipped: 0 }),
    inputFor: () => facade,
  })
  await controller.matchEnter({ sessionId: 's1' }, initial.draft, new AbortController().signal)
  await controller.settled('s1')
  assert.equal(facade.drafts.length, 0)
  const { review } = controller.getSnapshot('s1')
  assert.equal(controller.accept('s1', review), true)
  assert.equal(facade.drafts.at(-1), '请分析 @report 的用途')
  const current = facade.state.getSnapshot()
  assert.equal(current.occurrences.length, 1)
  assert.equal(current.occurrences[0].offset, 4)
  assert.equal(current.occurrences[0].clipboardText, '@report')
  assert.equal(current.claim, undefined)
  assert.equal(controller.undo('s1'), true)
  assert.equal(facade.state.getSnapshot().draft, initial.draft)
  assert.deepEqual(facade.state.getSnapshot().occurrences, [occurrence])
})

test('a changed draft is never overwritten when the result arrives', async () => {
  let release
  const pending = new Promise(resolve => { release = resolve })
  const { controller, facade } = harness({ enhance: () => pending })
  await controller.matchEnter({ sessionId: 's1' }, '/rewrite 请改进', new AbortController().signal)
  await new Promise(resolve => setTimeout(resolve, 0))
  facade.state.getSnapshot().draft = '/rewrite 用户后来改了'
  release({ ok: true, value: { text: '新结果' } })
  await controller.settled('s1')
  assert.equal(facade.state.getSnapshot().draft, '/rewrite 用户后来改了')
  assert.ok(facade.notices.some(notice => notice.level === 'error' && notice.text === t('conflict')))
})

test('a background result is written and notified only in its original session', async () => {
  const sessions = new Map()
  const original = facadeOf(state())
  const visible = facadeOf(state({ draft: '/rewrite 另一个会话', draftRev: 8 }))
  sessions.set('s1', original)
  sessions.set('s2', visible)
  let release
  const pending = new Promise(resolve => { release = resolve })
  const controller = createRewriteController({
    t,
    profileForm: { getSnapshot: () => ({ value: {} }) },
    enhance: () => pending,
    collectImages: async () => [],
    collectDocuments: async () => ({ documents: [], skipped: 0 }),
    inputFor: sessionId => sessions.get(sessionId),
  })
  await controller.matchEnter({ sessionId: 's1' }, '/rewrite 请改进', new AbortController().signal)
  release({ ok: true, value: { text: 'A 的结果' } })
  await controller.settled('s1')
  assert.equal(original.drafts.length, 0)
  const { review } = controller.getSnapshot('s1')
  assert.equal(controller.accept('s2', review), false)
  assert.equal(controller.accept('s1', review), true)
  assert.equal(original.drafts.at(-1), 'A 的结果')
  assert.equal(visible.drafts.length, 0, 'the visible session B is never touched')
  assert.ok(original.notices.some(notice => notice.text.includes(t('applied'))))
  assert.equal(visible.notices.length, 0)
})

test('business and transport failures notify the original session and preserve the draft', async () => {
  const business = harness({ enhance: async () => ({ ok: false, error: { code: 'promptEnhancer/timeout' } }) })
  await business.controller.matchEnter({ sessionId: 's1' }, '/rewrite 请改进', new AbortController().signal)
  await business.controller.settled('s1')
  assert.equal(business.facade.state.getSnapshot().draft, '/rewrite 请改进')
  assert.ok(business.facade.notices.at(-1).text.includes(t('error.timeout')))
  assert.ok(business.facade.notices.at(-1).text.includes('promptEnhancer/timeout'))

  const thrown = harness({ enhance: async () => { throw new Error('provider secret') } })
  await thrown.controller.matchEnter({ sessionId: 's1' }, '/rewrite 请改进', new AbortController().signal)
  await thrown.controller.settled('s1')
  assert.equal(thrown.facade.state.getSnapshot().draft, '/rewrite 请改进')
  assert.equal(thrown.facade.notices.at(-1).text.includes('provider secret'), false)
  assert.ok(thrown.facade.notices.at(-1).text.includes('promptEnhancer/failed'))
})

test('missing input fails closed instead of allowing the default model submission', async () => {
  const controller = createRewriteController({
    t,
    profileForm: { getSnapshot: () => ({ value: {} }) },
    enhance: async () => ({ ok: true, value: { text: 'x' } }),
    inputFor: () => undefined,
  })
  await assert.rejects(
    controller.matchEnter({ sessionId: 'gone' }, '/rewrite 正文', new AbortController().signal),
    error => error.message === t('rewriteUnavailable'),
  )
})

test('the slash menu offers only the leading rewrite candidate and inserts plain text', async () => {
  const controller = {
    matchEnter: async (_session, line) => line.startsWith('/rewrite') ? 'handled' : undefined,
  }
  const source = createRewriteSource(controller, t)
  const signal = new AbortController().signal
  assert.equal((await source.candidates({}, { position: 'inline', query: 'rew', signal })).length, 0)
  const pending = source.candidates({}, { position: 'leading', query: 'rew', signal })
  assert.equal(typeof pending.then, 'function', 'DSH chains .then before visiting the next slash source')
  const rows = await pending
  assert.equal(rows.length, 1)
  assert.equal(rows[0].name, 'rewrite')
  assert.deepEqual(source.onPick({ candidate: rows[0] }), { text: '/rewrite ' })
  assert.equal(await source.matchEnter({ sessionId: 's' }, '/rewrite x', signal, { attachments: 0 }), 'handled')
  assert.equal(await source.matchEnter({ sessionId: 's' }, '/other x', signal, { attachments: 0 }), undefined)
  assert.equal(await source.matchEnter({ sessionId: 's' }, ' /rewrite x', signal, { attachments: 0 }), undefined)
})
