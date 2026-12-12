import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MAX_DRAFT_DOCUMENT_BYTES, MAX_DRAFT_DOCUMENT_CHARS, MAX_DRAFT_DOCUMENTS,
  collectDraftDocuments, isSendableDocument,
} from '../../src/enhancer/client/composer/documents.js'
import {
  DOCUMENT_LIMITS, clipDocumentText, documentCharLimit, isDocumentCharChoice, normalizeRequestDocuments,
} from '../../src/enhancer/documents.js'
import { assembleContext } from '../../src/enhancer/host/context.js'

function textFile(text, name = 'C:\\work\\notes.txt', extra = {}) {
  return {
    name,
    size: Buffer.byteLength(text, 'utf8'),
    text: async () => text,
    ...extra,
  }
}

function fileAttachment(file) {
  return { kind: 'file', id: file.name, file }
}

function conversation(attachments) {
  return { resolveDraftAttachments: ids => attachments.filter(item => ids.includes(item.id)) }
}

test('draft documents keep leaf names, skip images, and clip by code point', async () => {
  const long = `😀${'a'.repeat(MAX_DRAFT_DOCUMENT_CHARS)}`
  const attachments = [
    { kind: 'image', file: { name: 'shot.png', text: async () => 'not a document' } },
    fileAttachment(textFile('first', '/home/me/first.md')),
    fileAttachment(textFile(long)),
  ]
  const result = await collectDraftDocuments(conversation(attachments), attachments.map(item => item.id))
  assert.equal(result.documents.length, 2)
  assert.equal(result.documents[0].name, 'first.md')
  assert.equal(result.documents[0].text, 'first')
  assert.equal(result.documents[1].truncated, true)
  assert.equal([...result.documents[1].text].length, MAX_DRAFT_DOCUMENT_CHARS)
  assert.equal(result.skipped, 0, 'the image is not counted as a skipped document')
})

test('draft documents skip oversized, binary, empty and unreadable files and enforce the count', async () => {
  const attachments = [
    fileAttachment(textFile('too large', 'large.bin', { size: MAX_DRAFT_DOCUMENT_BYTES + 1 })),
    fileAttachment(textFile('a\0b', 'binary.dat')),
    fileAttachment(textFile('', 'empty.txt')),
    fileAttachment(textFile('okay', 'one.txt')),
    fileAttachment(textFile('okay', 'two.txt')),
    fileAttachment(textFile('okay', 'three.txt')),
    fileAttachment(textFile('unreadable', 'denied.txt', { text: async () => { throw new Error('denied') } })),
  ]
  const result = await collectDraftDocuments(conversation(attachments), attachments.map(item => item.id))
  assert.equal(result.documents.length, MAX_DRAFT_DOCUMENTS)
  assert.deepEqual(result.documents.map(document => document.name), ['one.txt', 'two.txt'])
  assert.equal(result.skipped, 5)
})

test('draft document collection degrades quietly and honours cancellation', async () => {
  assert.deepEqual(await collectDraftDocuments(undefined, ['a']), { documents: [], skipped: 0 })
  assert.deepEqual(await collectDraftDocuments({}, ['a']), { documents: [], skipped: 0 })
  assert.deepEqual(await collectDraftDocuments({ resolveDraftAttachments() { throw new Error('boom') } }, ['a']), { documents: [], skipped: 0 })
  assert.deepEqual(await collectDraftDocuments(conversation([fileAttachment(textFile('x'))]), []), { documents: [], skipped: 0 })
  const controller = new AbortController()
  controller.abort()
  const aborted = await collectDraftDocuments(conversation([fileAttachment(textFile('x'))]), ['C:\\work\\notes.txt'], controller.signal)
  assert.deepEqual(aborted, { documents: [], skipped: 0 })
})

test('isSendableDocument requires a readable text File within the byte cap', () => {
  assert.equal(isSendableDocument(fileAttachment(textFile('x'))), true)
  assert.equal(isSendableDocument({ kind: 'image', file: textFile('x') }), false)
  assert.equal(isSendableDocument({ kind: 'file', file: { name: 'x', text: 'not a function' } }), false)
  assert.equal(isSendableDocument(null), false)
})

test('Host normalization strips paths, clips oversized input, and counts rejected entries', () => {
  const normalized = normalizeRequestDocuments([
    { name: 'C:\\secret\\report.txt', text: 'valid' },
    { name: 'x.txt', text: '😀'.repeat(DOCUMENT_LIMITS.maxChars + 1) },
    { name: 'bad.txt', text: 'a\0b' },
    null,
  ], { reportedSkipped: 3 })
  assert.equal(normalized.documents.length, 2)
  assert.equal(normalized.documents[0].name, 'report.txt')
  assert.equal(normalized.documents[1].truncated, true)
  assert.equal(normalized.skipped, 5)

  const off = normalizeRequestDocuments([{ name: 'x', text: 'y' }], { enabled: false, reportedSkipped: 4 })
  assert.deepEqual(off, { documents: [], skipped: 0 })
})

test('Host context includes documents only when the file switch is on and reports clipping', async () => {
  const documents = [{ name: 'notes.txt', text: 'remember this', truncated: true }]
  const enabled = await assembleContext({ get: () => null }, {
    sessionId: 's1', documents, documentSkipped: 1, config: {},
  })
  assert.deepEqual(enabled.context.documents, documents)
  assert.deepEqual(enabled.notes.documents, {
    read: 1,
    skipped: 1,
    truncated: [{ name: 'notes.txt', chars: 13 }],
  })

  const disabled = await assembleContext({ get: () => null }, {
    sessionId: 's1', documents, documentSkipped: 1, config: { referenceFiles: false },
  })
  assert.equal(disabled.context, undefined)
  assert.deepEqual(disabled.notes.documents, { read: 0, skipped: 0, truncated: [] })
})

test('draft collection honours a configured cap instead of always using 6000', async () => {
  const text = 'a'.repeat(25000)
  const attachments = [fileAttachment(textFile(text))]
  const atDefault = await collectDraftDocuments(conversation(attachments), [attachments[0].id])
  assert.equal(atDefault.documents[0].text.length, 6000)

  const at20k = await collectDraftDocuments(conversation(attachments), [attachments[0].id], undefined, 20000)
  assert.equal(at20k.documents[0].text.length, 20000)
  assert.equal(at20k.documents[0].truncated, true)

  const invalid = documentCharLimit({ get: () => 'bad' })
  assert.equal(invalid, 6000)
  assert.equal(documentCharLimit(999999), DOCUMENT_LIMITS.maxChars)
  assert.equal(documentCharLimit(1), DOCUMENT_LIMITS.minChars)
  assert.equal(documentCharLimit({ get() { throw new Error('volatile read failed') } }), 6000)
  assert.equal(isDocumentCharChoice(20000), true)
  assert.equal(isDocumentCharChoice(1500), false)
})

test('Host normalization uses the live character cap', () => {
  const normalized = normalizeRequestDocuments([{ name: 'x.txt', text: 'a'.repeat(12000) }], { maxChars: 10000 })
  assert.equal(normalized.documents[0].text.length, 10000)
  assert.equal(normalized.documents[0].truncated, true)
})

test('Host context clips documents to the total UTF-8 budget and reports actual chars', async () => {
  const text = '中'.repeat(5000)
  const result = await assembleContext({ get: () => null }, {
    sessionId: 's1',
    documents: [{ name: 'budget.txt', text }],
    config: { referenceImages: false, contextMaxBytes: 3000 },
  })
  assert.ok(result.context.documents[0].text.length < 5000)
  assert.equal(result.context.documents[0].truncated, true)
  assert.deepEqual(result.notes.documents.truncated, [{
    name: 'budget.txt', chars: result.context.documents[0].text.length,
  }])
})

test('clipDocumentText handles non-strings and exact boundaries', () => {
  assert.deepEqual(clipDocumentText(undefined), { text: '', truncated: false })
  assert.deepEqual(clipDocumentText('abc', 3), { text: 'abc', truncated: false })
  assert.deepEqual(clipDocumentText('abcd', 3), { text: 'abc', truncated: true })
})
