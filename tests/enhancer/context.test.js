import test from 'node:test'
import assert from 'node:assert/strict'
import {
  CONTEXT_LIMITS, assembleContext, byteLengthUtf8, contextByteBudget, contextEnabled,
  formatDirectoryListing, isEmptyNotes, limitsFromConfig, parseReference, planHistory, readRouteCapabilities,
  renderContextPayload, truncateUtf8,
} from '../../src/enhancer/host/context.js'

const ref = (marker, label, clipboardText, appearance) => ({
  marker, label, clipboardText, ...(appearance === undefined ? {} : { appearance }),
})

const userEvent = (text, extra = {}) => ({
  type: 'user/message',
  seq: 0,
  data: { source: { kind: 'user' }, content: [{ type: 'text', text }] },
  ...extra,
})

const assistantEvent = (text, extra = {}) => ({
  type: 'assistant/message',
  seq: 0,
  data: { message: { content: [{ type: 'text', text }] } },
  ...extra,
})

/** A standard append-only DSH log: seq equals the index, so caching applies. */
const seqLog = (texts) => texts.map((text, seq) => userEvent(text, { seq }))

/** A filesystem provider double: `resolve` returns the path itself as the key. */
function fakeFs(entries) {
  return {
    async resolve(path) { return { targetKey: path, displayPath: path } },
    async stat(target) {
      const entry = entries[target.targetKey]
      if (entry === undefined || entry.kind === 'missing') return undefined
      return { version: 'v1', type: entry.kind, size: entry.size ?? byteLengthUtf8(entry.text ?? '') }
    },
    async readText(target) {
      const entry = entries[target.targetKey]
      if (entry === undefined || entry.kind === 'missing') {
        const error = new Error('missing')
        error.code = 'FS_NOT_FOUND'
        throw error
      }
      if (entry.kind === 'binary') {
        const error = new Error('not text')
        error.code = 'FS_NOT_TEXT'
        throw error
      }
      return entry.text
    },
    async readByteRange(target, range) {
      const entry = entries[target.targetKey]
      return new TextEncoder().encode(entry.text).subarray(0, range.length)
    },
    async listDir(target) {
      return entries[target.targetKey].entries
    },
  }
}

/** Host double: only the services a case supplies answer. */
function fakeCtx({ services = {}, sessionId = 'session-a', events = [] } = {}) {
  const observed = []
  return {
    observed,
    get(name) {
      if (name === 'sessionQuery') {
        return {
          async observeSession(id) {
            observed.push(id)
            return {
              events: id === sessionId ? events : (services.sessions?.[id] ?? []),
              [Symbol.dispose]() {},
            }
          },
        }
      }
      return services[name] ?? null
    },
    sessions: {
      get() { return { header: { cwd: '/workspace' } } },
    },
  }
}

test('parseReference classifies file, folder, and session mentions', () => {
  assert.deepEqual(parseReference(ref('{{1}}', 'a.ts', '@src/a.ts', 'file')), { kind: 'file', path: 'src/a.ts' })
  assert.deepEqual(parseReference(ref('{{1}}', 'a.ts', '@src/a.ts')), { kind: 'file', path: 'src/a.ts' })
  assert.deepEqual(parseReference(ref('{{1}}', 'docs', '@docs', 'folder')), { kind: 'folder', path: 'docs' })
  assert.deepEqual(parseReference(ref('{{1}}', 'spaced', '@"a b/c.ts"', 'file')), { kind: 'file', path: 'a b/c.ts' })
  assert.deepEqual(
    parseReference(ref('{{1}}', 'past', '@[past](dsh-session:sess_1)', 'session')),
    { kind: 'session', sessionId: 'sess_1' },
  )
  assert.deepEqual(
    parseReference(ref('{{1}}', 'past', '@[a%2Fb](dsh-session:sess_2)', 'session')),
    { kind: 'session', sessionId: 'sess_2' },
  )
  assert.deepEqual(parseReference(ref('{{1}}', 'past', 'no uri here', 'session')), { kind: 'session' })
  assert.equal(parseReference(ref('{{1}}', 'plain', 'plain text')), null)
  assert.equal(parseReference(ref('{{1}}', 'multi', '@a\nb')), null)
  assert.equal(parseReference(ref('{{1}}', 'empty', '@')), null)
  assert.equal(parseReference(null), null)
})

test('truncateUtf8 never splits a code point', () => {
  const text = '中文内容' // 12 bytes
  assert.equal(truncateUtf8(text, 12), text)
  assert.equal(truncateUtf8(text, 11), '中文内')
  assert.equal(truncateUtf8(text, 0), '')
  assert.equal(truncateUtf8('', 10), '')
  assert.equal(byteLengthUtf8('ab'), 2)
  assert.equal(byteLengthUtf8(undefined), 0)
})

test('planHistory keeps only readable human and assistant turns', () => {
  const events = [
    userEvent('first question'),
    assistantEvent('first answer'),
    userEvent('injected context', { data: { source: { kind: 'agent' }, content: [{ type: 'text', text: 'injected' }] } }),
    { type: 'tool/call', seq: 3, data: { name: 'read' } },
    { type: 'tool/result', seq: 4, data: { message: { content: [{ type: 'text', text: 'tool output' }] } } },
    assistantEvent('compacted summary', { surfaceOp: { op: 'replace', startSeq: 0, endSeq: 1 } }),
    userEvent('second question'),
  ]
  const plan = planHistory(events, { maxMessages: 24, maxBytes: 48000 })
  assert.deepEqual(plan.messages.map(turn => turn.text), ['first question', 'first answer', 'second question'])
  assert.equal(plan.omitted, 0)
})

test('planHistory respects the turn cap and the byte budget', () => {
  const events = Array.from({ length: 10 }, (_, index) => userEvent(`turn ${index}`))
  const capped = planHistory(events, { maxMessages: 3, maxBytes: 48000 })
  assert.deepEqual(capped.messages.map(turn => turn.text), ['turn 7', 'turn 8', 'turn 9'])
  assert.equal(capped.omitted, 7)

  const budgeted = planHistory(events, { maxMessages: 24, maxBytes: 60 })
  assert.equal(budgeted.messages.length, 1)
  assert.equal(budgeted.messages[0].text, 'turn 9')
})

test('a full history counts older readable turns without joining unused blocks or filling a gap', () => {
  const old = userEvent('old')
  old.data.content.push({ type: 'text', get text() { throw new Error('unused block') } })
  const newest = assistantEvent('  开始  ')
  newest.data.message.content.push(null, { type: 'reasoning', text: 'ignored' }, { type: 'text', text: '  🚀  ' })
  const events = [old, userEvent('   '), assistantEvent('x'.repeat(100)), userEvent('ok'), newest]
  const expected = {
    messages: [{ role: 'user', text: 'ok' }, { role: 'assistant', text: '开始\n🚀' }],
    omitted: 2,
    bytes: 77,
  }
  assert.deepEqual(planHistory(events, { maxMessages: 2 }), expected)
  assert.deepEqual(planHistory(events, { maxBytes: 120 }), expected)
  assert.deepEqual(planHistory([userEvent('a'), assistantEvent('🚀')], { maxBytes: 3 }).messages, [])
})

test('planHistory cuts an oversize newest turn instead of returning nothing', () => {
  const long = 'x'.repeat(200)
  const plan = planHistory([userEvent(long)], { maxMessages: 4, maxBytes: 40 })
  assert.equal(plan.messages.length, 1)
  assert.equal(plan.messages[0].truncated, true)
  assert.equal(plan.messages[0].text.length, 40)
})

test('the newest message stops reading blocks once even its minimum byte size fills the budget', () => {
  const newest = userEvent('x'.repeat(10000))
  newest.data.content.push({ type: 'text', get text() { throw new Error('beyond budget') } })
  const plan = planHistory([userEvent('older'), newest], { maxBytes: 40 })
  assert.equal(plan.omitted, 1)
  assert.deepEqual(plan.messages, [{ role: 'user', text: 'x'.repeat(40), truncated: true }])
})

test('output expansion alone is a reportable context note', () => {
  assert.equal(isEmptyNotes({ expanded: { retries: 1, maxTokens: 8192 } }), false)
  assert.equal(isEmptyNotes({ expanded: false }), true)
})

test('planHistory tolerates a missing or empty log', () => {
  assert.deepEqual(planHistory(undefined).messages, [])
  assert.deepEqual(planHistory([]).messages, [])
  assert.deepEqual(planHistory([userEvent('   ')]).messages, [])
})

test('directory listings summarize entries and mark truncation', () => {
  const listing = formatDirectoryListing([
    { name: 'src', type: 'directory' },
    { name: 'a.ts', type: 'file', size: 2048 },
    { name: 'big.bin', type: 'file', size: 3 * 1024 * 1024 },
  ])
  assert.match(listing.text, /3 entries/)
  assert.match(listing.text, /- src\//)
  assert.match(listing.text, /- a\.ts \(2\.0 KB\)/)
  assert.match(listing.text, /3\.0 MB/)
  assert.equal(listing.truncated, false)

  const cut = formatDirectoryListing(Array.from({ length: 5 }, (_, index) => ({ name: `f${index}`, type: 'file' })), 2)
  assert.equal(cut.truncated, true)
  assert.match(cut.text, /first 2 shown/)
})

test('renderContextPayload omits empty material and keeps both members', () => {
  assert.equal(renderContextPayload({ files: [], conversation: [] }), undefined)
  assert.equal(renderContextPayload({ files: [{ marker: '{{1}}', label: 'a', text: '' }], conversation: [] }), undefined)
  const value = renderContextPayload({
    files: [{ marker: '{{1}}', label: 'a.ts', path: 'a.ts', text: 'code', truncated: true }],
    conversation: [{ role: 'user', text: 'hi' }],
  })
  assert.deepEqual(value, {
    files: [{ marker: '{{1}}', label: 'a.ts', path: 'a.ts', truncated: true, text: 'code' }],
    conversation: [{ role: 'user', text: 'hi' }],
  })
})

test('config readers unwrap volatile handles and fall back per field', () => {
  const live = value => ({ get: () => value })
  const limits = limitsFromConfig({ historyMaxMessages: live(6), fileMaxCount: live(0), fileMaxBytes: live('nope') })
  assert.equal(limits.maxMessages, 6)
  assert.equal(limits.maxFileCount, CONTEXT_LIMITS.maxFileCount)
  assert.equal(limits.maxFileBytes, CONTEXT_LIMITS.maxFileBytes)
  assert.deepEqual(limitsFromConfig(undefined), {
    maxMessages: CONTEXT_LIMITS.maxMessages,
    maxHistoryBytes: CONTEXT_LIMITS.maxHistoryBytes,
    maxContextBytes: CONTEXT_LIMITS.maxContextBytes,
    maxFileBytes: CONTEXT_LIMITS.maxFileBytes,
    maxFileCount: CONTEXT_LIMITS.maxFileCount,
  })
  assert.equal(contextEnabled(undefined), true)
  assert.equal(contextEnabled({ contextEnabled: true }), true)
  assert.equal(contextEnabled({ contextEnabled: live(false) }), false)
  assert.equal(contextEnabled({ contextEnabled: false, referenceImages: true }), true)
})

test('per-source switches inherit legacy contextEnabled and can override it individually', async () => {
  const { contextSwitchEnabled } = await import('../../src/enhancer/host/context.js')
  for (const source of ['history', 'files', 'images']) {
    assert.equal(contextSwitchEnabled(undefined, source), true)
    assert.equal(contextSwitchEnabled({ contextEnabled: false }, source), false)
    assert.equal(contextSwitchEnabled({ contextEnabled: false, [source === 'history' ? 'referenceContext' : source === 'files' ? 'referenceFiles' : 'referenceImages']: true }, source), true)
  }
  const enabledLegacy = { contextEnabled: true, referenceContext: false }
  assert.equal(contextSwitchEnabled(enabledLegacy, 'history'), false)
  assert.equal(contextSwitchEnabled(enabledLegacy, 'files'), true)
  assert.equal(contextSwitchEnabled(enabledLegacy, 'images'), true)
})

test('context budget scales with the window and never exceeds the cap', () => {
  assert.equal(contextByteBudget(64000), Math.floor(64000 * 4 * 0.25))
  assert.equal(contextByteBudget(10_000_000, 1000), 1000)
  assert.ok(contextByteBudget(0) >= 1024)
})

test('route capabilities read the window and image support, degrading to defaults', async () => {
  const withCatalog = fakeCtx({
    services: {
      llm: {
        async resolveModelInfo(provider, model) {
          if (model === 'vision') return { context: { contextWindow: 200000 }, inputModalities: ['text', 'image'] }
          if (model === 'text-only') return { context: { contextWindow: 32000 }, inputModalities: ['text'] }
          throw new Error('unknown model')
        },
      },
    },
  })
  assert.deepEqual(await readRouteCapabilities(withCatalog, { provider: 'p', model: 'vision' }), { window: 200000, images: true })
  assert.deepEqual(await readRouteCapabilities(withCatalog, { provider: 'p', model: 'text-only' }), { window: 32000, images: false })
  assert.deepEqual(await readRouteCapabilities(withCatalog, { provider: 'p', model: 'boom' }), {
    window: CONTEXT_LIMITS.fallbackWindow, images: undefined,
  })
  assert.deepEqual(await readRouteCapabilities(fakeCtx(), { provider: 'p', model: 'm' }), {
    window: CONTEXT_LIMITS.fallbackWindow, images: undefined,
  })
})

test('assembleContext reads a referenced file into the payload', async () => {
  const ctx = fakeCtx({
    services: { fs: fakeFs({ 'src/a.ts': { kind: 'file', text: 'export const a = 1' } }) },
  })
  const result = await assembleContext(ctx, {
    sessionId: 'session-a',
    references: [ref('{{DSH_REF_1}}', 'a.ts', '@src/a.ts', 'file')],
    config: {},
  })
  assert.equal(result.context.files.length, 1)
  assert.equal(result.context.files[0].marker, '{{DSH_REF_1}}')
  assert.equal(result.context.files[0].label, 'a.ts')
  assert.equal(result.context.files[0].text, 'export const a = 1')
  assert.deepEqual(result.notes.files, [{ label: 'a.ts', chars: 18, truncated: false }])
  assert.deepEqual(result.images, [])
})

test('assembleContext reports every unreadable file instead of failing', async () => {
  const ctx = fakeCtx({
    services: {
      fs: fakeFs({
        'missing.ts': { kind: 'missing' },
        'bin.dat': { kind: 'binary' },
        docs: { kind: 'directory', entries: [{ name: 'x.md', type: 'file', size: 12 }] },
      }),
    },
  })
  const result = await assembleContext(ctx, {
    sessionId: 'session-a',
    references: [
      ref('{{1}}', 'missing.ts', '@missing.ts', 'file'),
      ref('{{2}}', 'bin.dat', '@bin.dat', 'file'),
      ref('{{3}}', 'docs', '@docs', 'folder'),
      ref('{{4}}', 'detached', '@detached.ts', 'file'),
    ],
    config: {},
  })
  assert.deepEqual(result.notes.files.map(note => note.reason), ['not-found', 'binary', undefined, 'not-found'])
  assert.match(result.context.files[0].text, /Directory listing: 1 entry/)
  assert.equal(result.context.files[0].label, 'docs')
})

test('assembleContext degrades silently when the filesystem provider is absent', async () => {
  const result = await assembleContext(fakeCtx(), {
    sessionId: 'session-a',
    references: [ref('{{1}}', 'a.ts', '@a.ts', 'file')],
    config: {},
  })
  assert.equal(result.context, undefined)
  assert.deepEqual(result.notes.files, [])
})

test('assembleContext cuts a file larger than the per-file budget', async () => {
  const long = 'y'.repeat(200)
  const ctx = fakeCtx({ services: { fs: fakeFs({ 'big.ts': { kind: 'file', text: long, size: 200 } }) } })
  const result = await assembleContext(ctx, {
    sessionId: 'session-a',
    references: [ref('{{1}}', 'big.ts', '@big.ts', 'file')],
    config: { fileMaxBytes: 50 },
  })
  assert.equal(result.notes.files[0].truncated, true)
  assert.equal(result.context.files[0].text.length, 50)
})

test('assembleContext skips files beyond the count and the byte budget', async () => {
  const ctx = fakeCtx({
    services: { fs: fakeFs({ 'a.ts': { kind: 'file', text: 'a' }, 'b.ts': { kind: 'file', text: 'b' } }) },
  })
  const files = [ref('{{1}}', 'a.ts', '@a.ts', 'file'), ref('{{2}}', 'b.ts', '@b.ts', 'file')]
  const counted = await assembleContext(ctx, { sessionId: 'session-a', references: files, config: { fileMaxCount: 1 } })
  assert.deepEqual(counted.notes.files.map(note => note.reason), [undefined, 'limit'])

  const exhausted = await assembleContext(ctx, {
    sessionId: 'session-a',
    references: files,
    config: { contextMaxBytes: 1, fileMaxBytes: 1 },
    route: { provider: 'p', model: 'small' },
  })
  assert.equal(exhausted.notes.files[1].reason, 'budget')
})

test('assembleContext adds the recent conversation and reports its size', async () => {
  const ctx = fakeCtx({ events: [userEvent('先做 A'), assistantEvent('A 已完成'), userEvent('再做 B')] })
  const result = await assembleContext(ctx, { sessionId: 'session-a', config: {} })
  assert.equal(result.notes.historyMessages, 3)
  assert.deepEqual(result.context.conversation.map(turn => turn.role), ['user', 'assistant', 'user'])
  assert.deepEqual(ctx.observed, ['session-a'])
})

test('planning finishes before the Host releases a borrowed event list', async () => {
  const events = [userEvent('still here')]
  const query = { async observeSession() { return { events, [Symbol.dispose]() { events.length = 0 } } } }
  const ctx = { get: key => key === 'sessionQuery' ? query : null }
  const result = await assembleContext(ctx, { sessionId: 's' })
  assert.equal(events.length, 0)
  assert.equal(result.context.conversation[0].text, 'still here')
})

test('a byte range ending inside an emoji does not inject a replacement character', async () => {
  const text = 'a🚀b'
  const ctx = fakeCtx({ services: { fs: fakeFs({ note: { kind: 'file', text } }) } })
  for (const limit of [1, 2, 3, 4, 5]) {
    const expected = limit === 5 ? 'a🚀' : 'a'
    const result = await assembleContext(ctx, { references: [ref('x', 'note', '@note')], config: { fileMaxBytes: limit } })
    assert.equal(result.context.files[0].text, expected)
    assert.equal(truncateUtf8(text, limit), expected)
  }
})

test('context assembly stops after the needed history and one omission for references', async () => {
  const events = [userEvent('old'), assistantEvent('answer'), userEvent('latest')]
  Object.defineProperty(events, 0, { get() { throw new Error('unused earlier event read') } })
  const ctx = fakeCtx({ events, services: { sessions: { past: events } } })
  const result = await assembleContext(ctx, {
    sessionId: 'session-a', config: { historyMaxMessages: 1 },
    references: [ref('{{1}}', 'past', '@[past](dsh-session:past)', 'session')],
  })
  assert.deepEqual(result.context.conversation, [{ role: 'user', text: 'latest' }])
  assert.equal(result.context.files[0].truncated, true)
  Object.defineProperty(events, 1, { get() { throw new Error('counted omissions for current chat') } })
  assert.equal((await assembleContext(ctx, { sessionId: 'session-a', config: { historyMaxMessages: 1 } })).notes.historyMessages, 1)
})

test('assembleContext renders a referenced session as readable turns', async () => {
  const ctx = fakeCtx({
    services: { sessions: { sess_other: [userEvent('另一段对话的问题'), assistantEvent('另一段对话的回答')] } },
  })
  const result = await assembleContext(ctx, {
    sessionId: 'session-a',
    references: [ref('{{1}}', 'earlier', '@[earlier](dsh-session:sess_other)', 'session')],
    config: {},
  })
  assert.equal(result.context.files.length, 1)
  assert.match(result.context.files[0].text, /Referenced session sess_other:/)
  assert.match(result.context.files[0].text, /User: 另一段对话的问题/)
  assert.match(result.context.files[0].text, /Assistant: 另一段对话的回答/)
})

test('session headings and repeated markers share the remaining UTF-8 budget', async () => {
  const ctx = fakeCtx({ services: { sessions: { past: [userEvent('🚀'.repeat(12))] } } })
  const references = ['first', 'again'].map((label, index) => ref(`{{${index + 1}}}`, label, '@[past](dsh-session:past)', 'session'))
  const full = `Referenced session past:\nUser: ${'🚀'.repeat(12)}`
  const budget = byteLengthUtf8(full) + byteLengthUtf8('Referenced session past:\nUser: 🚀') + 1
  const result = await assembleContext(ctx, { references, config: { contextMaxBytes: budget } })
  assert.deepEqual(ctx.observed, ['past'])
  assert.deepEqual(result.context.files.map(file => file.text), [full, 'Referenced session past:\nUser: 🚀'])
  assert.deepEqual(result.notes.files[1], { label: 'again', chars: 'Referenced session past:\nUser: 🚀'.length, truncated: true })
  const small = await assembleContext(ctx, { references, config: { historyMaxBytes: 39, contextMaxBytes: 39 } })
  assert.equal(small.context.files[0].text, 'Referenced session past:\nUser: 🚀🚀')
  assert.equal(small.context.files[0].truncated, true)
})

test('cancelling a pending observation still disposes it and prevents later attachment writes', async () => {
  const controller = new AbortController()
  let disposed = 0
  let writes = 0
  const services = {
    sessionQuery: {
      async observeSession() {
        controller.abort(new Error('cancelled'))
        return { events: [userEvent('late')], [Symbol.dispose]() { disposed += 1 } }
      },
    },
    attachments: { async saveImage() { writes += 1 } },
  }
  await assert.rejects(assembleContext({ get: key => services[key] }, {
    sessionId: 's', signal: controller.signal, images: [{ mediaType: 'image/png', data: 'eA==' }],
  }), /cancelled/)
  assert.equal(disposed, 1)
  assert.equal(writes, 0)
})

test('assembleContext never sends images without a store and counts the skips', async () => {
  const images = [{ type: 'image', mediaType: 'image/png', data: Buffer.from('x').toString('base64'), name: 'shot.png' }]
  const noStore = await assembleContext(fakeCtx(), { sessionId: 'session-a', images, config: {} })
  assert.deepEqual(noStore.images, [])
  assert.deepEqual(noStore.notes.images, { read: 0, skipped: 1 })

  const textOnly = fakeCtx({
    services: {
      llm: { async resolveModelInfo() { return { context: { contextWindow: 32000 }, inputModalities: ['text'] } } },
      attachments: { imageLimits: {}, async saveImage() { throw new Error('should not be called') } },
    },
  })
  const refused = await assembleContext(textOnly, {
    sessionId: 'session-a', images, config: {}, route: { provider: 'p', model: 'text-only' },
  })
  assert.deepEqual(refused.notes.images, { read: 0, skipped: 1 })
})

test('assembleContext stores images and returns their content blocks', async () => {
  const saved = []
  const ctx = fakeCtx({
    services: {
      attachments: {
        imageLimits: { maxImageBytes: 4096, maxImagesPerMessage: 4, maxMessageImageBytes: 8192, mediaTypes: ['image/png'] },
        async saveImage(input) {
          saved.push(input)
          return { attachmentId: `att-${saved.length}`, mediaType: input.mediaType, bytes: input.data.byteLength, width: 4, height: 4 }
        },
      },
    },
  })
  const result = await assembleContext(ctx, {
    sessionId: 'session-a',
    images: [
      { type: 'image', mediaType: 'image/png', data: Buffer.from('png-bytes').toString('base64'), name: 'shot.png' },
      { type: 'image', mediaType: 'image/gif', data: Buffer.from('gif').toString('base64') },
      { type: 'image', mediaType: 'image/tiff', data: Buffer.from('tiff').toString('base64') },
    ],
    config: {},
  })
  assert.equal(saved.length, 1)
  assert.equal(saved[0].name, 'shot.png')
  assert.deepEqual(result.images, [{ type: 'image', attachment: { attachmentId: 'att-1', mediaType: 'image/png', bytes: 9, width: 4, height: 4 } }])
  assert.deepEqual(result.notes.images, { read: 1, skipped: 2 })
})

test('independent switches skip only their own source while preserving marker-safe references', async () => {
  const ctx = fakeCtx({
    events: [userEvent('recent history')],
    services: {
      fs: fakeFs({ 'a.ts': { kind: 'file', text: 'file body' } }),
      sessions: { sess_other: [userEvent('other session')] },
      attachments: {
        imageLimits: {},
        async saveImage() { return { attachmentId: 'att-1', mediaType: 'image/png' } },
      },
    },
  })
  const references = [
    ref('{{1}}', 'a.ts', '@a.ts', 'file'),
    ref('{{2}}', 'earlier', '@[earlier](dsh-session:sess_other)', 'session'),
  ]
  const images = [{ type: 'image', mediaType: 'image/png', data: Buffer.from('x').toString('base64') }]
  const result = await assembleContext(ctx, {
    sessionId: 'session-a', references, images,
    config: { referenceContext: false, referenceFiles: false, referenceImages: false },
  })
  assert.equal(result.context, undefined)
  assert.deepEqual(result.images, [])
  assert.deepEqual(result.notes, {
    historyMessages: 0,
    files: [],
    documents: { read: 0, skipped: 0, truncated: [] },
    images: { read: 0, skipped: 0 },
  })
  assert.deepEqual(ctx.observed, [], 'neither current nor referenced sessions are read')

  const imagesOnly = await assembleContext(ctx, {
    sessionId: 'session-a', images,
    config: { referenceContext: false, referenceFiles: false, referenceImages: true },
  })
  assert.equal(imagesOnly.context, undefined)
  assert.equal(imagesOnly.images.length, 1)
  assert.deepEqual(imagesOnly.notes.images, { read: 1, skipped: 0 })
})

test('assembleContext works with no references, images, or session services at all', async () => {
  const result = await assembleContext(fakeCtx(), { sessionId: 'session-a', config: {} })
  assert.equal(result.context, undefined)
  assert.deepEqual(result.images, [])
  assert.deepEqual(result.notes, {
    historyMessages: 0,
    files: [],
    documents: { read: 0, skipped: 0, truncated: [] },
    images: { read: 0, skipped: 0 },
  })
})

// --- history plan cache regressions (append-only DSH logs only) ---

test('cached history plans never expose writable internal state', () => {
  const events = seqLog(['a', 'b', 'c'])
  const limits = { maxMessages: 3, maxBytes: 48000 }
  const first = planHistory(events, limits)
  first.messages[0].text = 'mutated'
  first.messages[1].role = 'mutated'
  first.omitted = 99
  const second = planHistory(events, limits)
  assert.deepEqual(second.messages.map(t => [t.role, t.text]), [['user', 'a'], ['user', 'b'], ['user', 'c']])
  assert.equal(second.omitted, 0)
  assert.notStrictEqual(second.messages, first.messages)
  assert.notStrictEqual(second.messages[0], first.messages[0])
})

test('history cache validates length, tail identity, and both budgets', () => {
  const events = seqLog(['a', 'b'])
  const limits = { maxMessages: 2, maxBytes: 48000 }
  assert.deepEqual(planHistory(events, limits).messages.map(t => t.text), ['a', 'b'])
  events.push(userEvent('c', { seq: 2 }))
  assert.deepEqual(planHistory(events, limits).messages.map(t => t.text), ['b', 'c'])
  events.pop()
  assert.deepEqual(planHistory(events, limits).messages.map(t => t.text), ['a', 'b'])
  events[1] = userEvent('B', { seq: 1 })
  assert.deepEqual(planHistory(events, limits).messages.map(t => t.text), ['a', 'B'])
  const byCount = planHistory(events, { maxMessages: 1, maxBytes: 48000 })
  assert.deepEqual([byCount.messages.map(t => t.text), byCount.omitted], [['B'], 1])
  const byBytes = planHistory(events, { maxMessages: 2, maxBytes: 30 })
  assert.deepEqual(byBytes.messages, [{ role: 'user', text: 'B', truncated: true }])
})

test('plain and seq-less arrays never cache: a non-tail edit is re-read', () => {
  const plain = [userEvent('a'), userEvent('b')] // both seq: 0, not length - 1
  assert.deepEqual(planHistory(plain).messages.map(t => t.text), ['a', 'b'])
  plain[0] = userEvent('A')
  assert.deepEqual(planHistory(plain).messages.map(t => t.text), ['A', 'b'])
  const noSeq = plain.map(({ type, data }) => ({ type, data }))
  assert.deepEqual(planHistory(noSeq).messages.map(t => t.text), ['A', 'b'])
  noSeq[0] = { ...noSeq[0], data: { source: { kind: 'user' }, content: [{ type: 'text', text: 'Z' }] } }
  assert.deepEqual(planHistory(noSeq).messages.map(t => t.text), ['Z', 'b'])
})

test('repeated queries and appends reuse exact counts outside the selected window', () => {
  const events = seqLog(['a', 'b', 'c'])
  assert.equal(planHistory(events).messages.length, 3)
  Object.defineProperty(events, 0, { get() { throw new Error('unrelated prefix read') } })
  assert.equal(planHistory(events).messages.length, 3)
  // Changing either budget needs a fresh selection but the same exact count.
  assert.deepEqual(planHistory(events, { maxMessages: 1 }), {
    messages: [{ role: 'user', text: 'c' }], omitted: 2, bytes: 33,
  })
  assert.deepEqual(planHistory(events, { maxMessages: 1, maxBytes: 1 }), {
    messages: [{ role: 'user', text: 'c', truncated: true }], omitted: 2, bytes: 0,
  })
  events.push(userEvent(' ', { seq: 3 }), assistantEvent('d', { seq: 4 }))
  const plan = planHistory(events, { maxMessages: 2 })
  assert.deepEqual(plan.messages.map(m => m.text), ['c', 'd'])
  assert.equal(plan.omitted, 2)
  events.push(...['e', 'f', 'g'].map((text, i) => userEvent(text, { seq: 5 + i })))
  assert.equal(planHistory(events, { maxMessages: 1 }).omitted, 6)
})

test('oversized plans are not retained, including a truncated huge newest turn', () => {
  const many = seqLog(Array.from({ length: 30 }, (_, i) => `turn ${i}`))
  const huge = { maxMessages: 100000, maxBytes: 100000000 }
  assert.equal(planHistory(many, huge).messages.length, 30)
  many[0] = userEvent('FIRST', { seq: 0 })
  assert.equal(planHistory(many, huge).messages[0].text, 'FIRST')

  const clipped = seqLog(['older', 'x'.repeat(60000)])
  const big = { maxMessages: 1, maxBytes: 60000 }
  assert.equal(planHistory(clipped, big).messages[0].truncated, true)
  clipped[0] = userEvent('   ', { seq: 0 })
  assert.equal(planHistory(clipped, big).omitted, 0, 'a fresh scan sees the now-unreadable older turn')
})

test('chat and reference share the log but cache under separate omitted limits', async () => {
  const events = seqLog(['old', 'answer', 'latest'])
  const ctx = fakeCtx({ sessionId: 's', events })
  const base = { sessionId: 's', config: { historyMaxMessages: 1 } }
  assert.deepEqual((await assembleContext(ctx, base)).context.conversation, [{ role: 'user', text: 'latest' }])
  const reference = await assembleContext(ctx, {
    ...base,
    references: [ref('{{1}}', 'past', '@[past](dsh-session:s)', 'session')],
  })
  assert.equal(reference.context.files[0].truncated, true)
  assert.deepEqual(ctx.observed, ['s', 's', 's'])
})

test('repeated production reads reuse the plan without rescanning the prefix', async () => {
  const events = seqLog(['a', 'b', 'c'])
  const ctx = fakeCtx({ sessionId: 's', events })
  const args = { sessionId: 's', config: {} }
  assert.deepEqual((await assembleContext(ctx, args)).context.conversation.map(t => t.text), ['a', 'b', 'c'])
  Object.defineProperty(events, 0, { get() { throw new Error('prefix re-read') } })
  assert.deepEqual((await assembleContext(ctx, args)).context.conversation.map(t => t.text), ['a', 'b', 'c'])
  assert.deepEqual(ctx.observed, ['s', 's'])
})
