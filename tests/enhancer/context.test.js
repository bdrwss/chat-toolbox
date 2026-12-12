import test from 'node:test'
import assert from 'node:assert/strict'
import {
  CONTEXT_LIMITS, assembleContext, byteLengthUtf8, contextByteBudget, contextEnabled,
  formatDirectoryListing, limitsFromConfig, parseReference, planHistory, readRouteCapabilities,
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

test('planHistory cuts an oversize newest turn instead of returning nothing', () => {
  const long = 'x'.repeat(200)
  const plan = planHistory([userEvent(long)], { maxMessages: 4, maxBytes: 40 })
  assert.equal(plan.messages.length, 1)
  assert.equal(plan.messages[0].truncated, true)
  assert.equal(plan.messages[0].text.length, 40)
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
