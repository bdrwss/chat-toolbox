import '../isolated-home.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { loadRecalledAttachments } from '../../index.js'
import { applyComposerBackfill, recalledAttachmentsToFiles, unrestoredAttachmentCount } from '../../src/recall/client-workflow.js'

const b64 = s => Buffer.from(s).toString('base64')

test('host loads image and file attachments in original order with bytes', async () => {
  const store = {
    async readImage(ref) { return { ref, data: new Uint8Array(Buffer.from('IMG' + ref.attachmentId)) } },
    async *readFileStream(ref) { yield new Uint8Array(Buffer.from('F')); yield new Uint8Array(Buffer.from(ref.attachmentId)) },
  }
  const content = [
    { type: 'file', attachment: { attachmentId: 'a', name: 'a.txt', bytes: 2 } },
    { type: 'text', text: 'hi' },
    { type: 'image', attachment: { attachmentId: 'b', mediaType: 'image/png', name: 'b.png' } },
    { type: 'file', attachment: { attachmentId: 'c', name: 'c.pdf', bytes: 2 } },
  ]
  const out = await loadRecalledAttachments(store, content)
  assert.deepEqual(out.map(x => [x.type, x.name]), [['file', 'a.txt'], ['image', 'b.png'], ['file', 'c.pdf']])
  assert.equal(Buffer.from(out[0].data, 'base64').toString(), 'Fa')
  assert.equal(Buffer.from(out[1].data, 'base64').toString(), 'IMGb')
  assert.equal(out[1].mediaType, 'image/png')
})

test('an attachment provider that ignores cancellation cannot complete a recalled message', async () => {
  for (const type of ['file', 'image']) {
    const controller = new AbortController()
    const store = {
      async readImage(ref) { controller.abort(); return { ref, data: Buffer.from('image') } },
      async *readFileStream() { controller.abort(); yield Buffer.from('file') },
    }
    await assert.rejects(loadRecalledAttachments(store, [{ type, attachment: {} }], controller.signal), { name: 'AbortError' })
  }
})

test('unreadable attachment is reported, not dropped silently', async () => {
  const store = { async readImage() { throw new Error('gone') } }
  const out = await loadRecalledAttachments(store, [{ type: 'image', attachment: { attachmentId: 'x', mediaType: 'image/png' } }])
  assert.deepEqual(out, [{ type: 'image', error: true }])
})

test('oversized attachments are reported as errors and stop reading early', async () => {
  let chunksRead = 0
  const store = {
    async *readFileStream() {
      for (let i = 0; i < 4; i += 1) {
        chunksRead += 1
        yield new Uint8Array(4 * 1024 * 1024) // 4 MiB each: stops after the 3rd
      }
    },
    async readImage() { return { ref: { mediaType: 'image/png' }, data: new Uint8Array(9 * 1024 * 1024) } },
  }
  const out = await loadRecalledAttachments(store, [
    { type: 'file', attachment: { attachmentId: 'big', name: 'big.bin' } },
    { type: 'image', attachment: { attachmentId: 'bigimg', name: 'big.png' } },
  ])
  assert.deepEqual(out, [
    { type: 'file', name: 'big.bin', error: true },
    { type: 'image', name: 'big.png', error: true },
  ])
  assert.equal(chunksRead, 3, 'stream stops as soon as the ceiling is crossed')
})

test('recalled attachments become Files with correct type, name, order', () => {
  const files = recalledAttachmentsToFiles([
    { type: 'image', mediaType: 'image/jpeg', data: b64('1'), name: 'p.jpg' },
    { type: 'file', data: b64('22'), name: 'doc.pdf' },
    { type: 'file', error: true, name: 'lost' },
  ])
  assert.deepEqual(files.map(f => [f.name, f.type, f.size]), [['p.jpg', 'image/jpeg', 1], ['doc.pdf', '', 2]])
})

function fakeEnv() {
  const state = { draft: '', attachmentIds: [] }
  const facade = {
    state: { getSnapshot: () => state },
    setDraft(t) { state.draft = t },
    addAttachments(ids) { state.attachmentIds.push(...ids); return true },
    removeAttachment(id) { state.attachmentIds = state.attachmentIds.filter(x => x !== id); return true },
    focus() {},
  }
  const created = []
  const conversation = {
    input: { for: () => facade },
    createDrafts(sessionId, files, ordinary) {
      created.push({ sessionId, files, ordinary })
      return files.map((f, i) => ({ id: `d${created.length}-${i}`, kind: f.type.startsWith('image/') ? 'image' : 'file', file: f }))
    },
    releaseDraftAttachment() {},
  }
  const sessions = {
    scope: () => ({}),
    binding: () => ({ session: { getSnapshot: () => ({ subagent: null }) } }),
  }
  return { state, conversation, sessions, created }
}

test('backfill restores text and all attachments in order', () => {
  const env = fakeEnv()
  const report = {}
  const recalled = [
    { type: 'image', mediaType: 'image/png', data: b64('i'), name: 'i.png' },
    { type: 'file', data: b64('f'), name: 'f.txt' },
  ]
  const status = applyComposerBackfill(env.sessions, env.conversation, 's1', 'hello', { recalledAttachments: recalled, report })
  assert.equal(status, 'filled')
  assert.equal(env.state.draft, 'hello')
  assert.deepEqual(env.state.attachmentIds, ['d1-0', 'd1-1'])
  assert.deepEqual(env.created[0].files.map(f => f.name), ['i.png', 'f.txt'])
  assert.equal(env.created[0].ordinary, true)
  assert.equal(report.restoredAttachmentCount, 2)
  assert.equal(unrestoredAttachmentCount({ attachmentCount: 2, recalledAttachments: recalled }, status, report), 0)
})

test('backfill releases unclaimed drafts even when the composer throws during intake', () => {
  const env = fakeEnv()
  const facade = env.conversation.input.for()
  facade.addAttachments = () => { throw new Error('detached') }
  const released = []
  env.conversation.releaseDraftAttachments = drafts => released.push(...drafts)
  const report = {}
  applyComposerBackfill(env.sessions, env.conversation, 's1', 'draft', {
    recalledAttachments: [{ type: 'file', data: b64('f'), name: 'f.txt' }], report,
  })
  assert.equal(report.restoredAttachmentCount, 0)
  assert.deepEqual(released.map(item => item.id), ['d1-0'])
})

test('attachment-only message is restored too', () => {
  const env = fakeEnv()
  const status = applyComposerBackfill(env.sessions, env.conversation, 's1', '', {
    recalledAttachments: [{ type: 'file', data: b64('f'), name: 'f.txt' }],
  })
  assert.equal(status, 'filled')
  assert.equal(env.state.attachmentIds.length, 1)
})

test('text-only recall unchanged', () => {
  const env = fakeEnv()
  const status = applyComposerBackfill(env.sessions, env.conversation, 's1', 'only text', { recalledAttachments: [] })
  assert.equal(status, 'filled')
  assert.equal(env.state.draft, 'only text')
  assert.equal(env.created.length, 0)
})
