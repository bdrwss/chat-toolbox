import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MAX_DRAFT_IMAGE_BYTES, MAX_DRAFT_IMAGES, bytesToBase64, collectDraftImages, isSendableImage,
} from '../../src/enhancer/client/composer/images.js'
import { describeContextNotes, reasonLabel } from '../../src/enhancer/client/composer/notes.js'
import { zh as zhDict } from '../../src/enhancer/client/locale.js'

/** The DSH locale interpolates `{name}` placeholders in a template. */
const t = (key, params) => {
  const template = zhDict[key] ?? key
  return params === undefined
    ? template
    : template.replace(/\{(\w+)\}/gu, (match, name) => (name in params ? String(params[name]) : match))
}

/** A browser File double with an ArrayBuffer read. */
function fakeFile(content, name = 'shot.png', type = 'image/png') {
  return {
    name,
    type,
    size: content.length,
    arrayBuffer: async () => content.buffer.slice(content.byteOffset, content.byteOffset + content.byteLength),
  }
}

const attachment = file => ({ id: 'att-1', kind: 'image', file })

test('bytesToBase64 encodes the canonical alphabet and pads correctly', () => {
  assert.equal(bytesToBase64(new Uint8Array()), '')
  assert.equal(bytesToBase64(new Uint8Array([0])), 'AA==')
  assert.equal(bytesToBase64(new Uint8Array([0, 0])), 'AAA=')
  assert.equal(bytesToBase64(new Uint8Array([0, 0, 0])), 'AAAA')
  assert.equal(bytesToBase64(new Uint8Array([255])), '/w==')
  assert.equal(bytesToBase64(new Uint8Array([0x61, 0x62, 0x63])), 'YWJj')
  assert.equal(bytesToBase64(new Uint8Array([0x61, 0x62])), 'YWI=')
  assert.equal(bytesToBase64(new Uint8Array([0x61])), 'YQ==')
  assert.equal(
    bytesToBase64(Buffer.from('png-bytes', 'utf8')),
    Buffer.from('png-bytes', 'utf8').toString('base64'),
  )
})

test('isSendableImage keeps raster files and refuses everything else', () => {
  for (const type of ['image/png', 'image/jpeg', 'image/webp', 'image/gif']) {
    assert.equal(isSendableImage(attachment(fakeFile(new Uint8Array(4), 'a.png', type))), true)
  }
  assert.equal(isSendableImage(attachment(fakeFile(new Uint8Array(4), 'a.txt', 'text/plain'))), false)
  assert.equal(isSendableImage({ kind: 'file', file: fakeFile(new Uint8Array(4), 'a.txt') }), false)
  assert.equal(isSendableImage({ kind: 'image', file: fakeFile(new Uint8Array(4), 'a.png'), invalid: true }), true)
  assert.equal(isSendableImage({ kind: 'image', file: null }), false)
  assert.equal(isSendableImage(null), false)
  assert.equal(isSendableImage({
    kind: 'image',
    file: { type: 'image/png', size: MAX_DRAFT_IMAGE_BYTES + 1, arrayBuffer: async () => new ArrayBuffer(0) },
  }), false)
})

test('collectDraftImages reads the draft attachments in order', async () => {
  const ids = ['img-1', 'img-2']
  const conversation = {
    resolveDraftAttachments: resolve => {
      assert.deepEqual(resolve, ids)
      return [
        attachment(fakeFile(Buffer.from('first'), 'first.png')),
        { kind: 'file', file: fakeFile(Buffer.from('x'), 'notes.txt') },
        attachment(fakeFile(Buffer.from('second'), 'second.jpg', 'image/jpeg')),
      ]
    },
  }
  const images = await collectDraftImages(conversation, ids)
  assert.equal(images.length, 2)
  assert.equal(images[0].mediaType, 'image/png')
  assert.equal(images[0].name, 'first.png')
  assert.equal(images[0].data, Buffer.from('first', 'utf8').toString('base64'))
  assert.equal(images[1].mediaType, 'image/jpeg')
})

test('collectDraftImages refuses to run without a conversation or a draft', async () => {
  assert.deepEqual(await collectDraftImages(undefined, []), [])
  assert.deepEqual(await collectDraftImages(undefined, ['img-1']), [])
  assert.deepEqual(await collectDraftImages({ resolveDraftAttachments: () => { throw new Error('boom') } }, ['img-1']), [])
  assert.deepEqual(await collectDraftImages({}, ['img-1']), [])
})

test('collectDraftImages stops at the per-request image cap', async () => {
  const files = Array.from({ length: MAX_DRAFT_IMAGES + 3 }, (_, index) => attachment(fakeFile(Buffer.from(`f${index}`))))
  const conversation = { resolveDraftAttachments: () => files }
  const images = await collectDraftImages(conversation, ['a', 'b', 'c', 'd', 'e', 'f', 'g'])
  assert.equal(images.length, MAX_DRAFT_IMAGES)
})

test('collectDraftImages aborts with an empty result and never touches the draft', async () => {
  const controller = new AbortController()
  controller.abort()
  const conversation = {
    resolveDraftAttachments: () => [attachment(fakeFile(Buffer.from('x')))],
  }
  assert.deepEqual(await collectDraftImages(conversation, ['img-1'], controller.signal), [])
})

test('describeContextNotes returns nothing when the report is empty', () => {
  assert.equal(describeContextNotes(t, undefined), '')
  assert.equal(describeContextNotes(t, null), '')
  assert.equal(describeContextNotes(t, {
    historyMessages: 0, files: [], images: { read: 0, skipped: 0 }, documents: { read: 0, skipped: 0, truncated: [] },
  }), '')
})

test('describeContextNotes reports the assembly that actually happened', () => {
  const summary = describeContextNotes(t, {
    historyMessages: 8,
    files: [{ label: 'a.ts', chars: 100, truncated: false }],
    images: { read: 2, skipped: 0 },
  })
  assert.match(summary, /读取 1 个引用文件/)
  assert.match(summary, /最近 8 条对话/)
  assert.match(summary, /2 张输入框图片/)
})

test('describeContextNotes lists problems and caps the line', () => {
  const summary = describeContextNotes(t, {
    historyMessages: 0,
    files: [
      { label: 'a.ts', chars: 40, truncated: true },
      { label: 'b.ts', chars: 0, truncated: false, reason: 'too-large' },
      { label: 'c.ts', chars: 0, truncated: false, reason: 'not-found' },
      { label: 'd.ts', chars: 0, truncated: false, reason: 'binary' },
    ],
    images: { read: 0, skipped: 3 },
  })
  assert.match(summary, /跳过 3 张图片/)
  assert.match(summary, /a\.ts 只读取了前 40 个字符/)
  assert.match(summary, /b\.ts：文件过大/)
  // Two problems listed, the rest collapsed into a count.
  assert.match(summary, /等 2 项/)
  assert.equal(summary.split(t('contextSeparator')).length, 5)
  assert.doesNotMatch(summary, /c\.ts/)
  assert.doesNotMatch(summary, /d\.ts/)
})

test('describeContextNotes reports composer documents and automatic output expansion', () => {
  const summary = describeContextNotes(t, {
    historyMessages: 0,
    files: [],
    images: { read: 0, skipped: 0 },
    documents: {
      read: 1,
      skipped: 2,
      truncated: [{ name: 'long.txt', chars: 6000 }],
    },
    expanded: { retries: 1, maxTokens: 1500 },
  })
  assert.match(summary, /读取 1 个输入框文档/)
  assert.match(summary, /跳过 2 个附件/)
  assert.match(summary, /long\.txt 只读取了前 6000 个字符/)
  assert.match(summary, /自动扩容并重试 1 次/)
})

test('describeContextNotes reports a failed assembly directly', () => {
  assert.equal(describeContextNotes(t, {
    historyMessages: 0, files: [], images: { read: 0, skipped: 0 }, documents: { read: 0, skipped: 0, truncated: [] }, failed: true,
  }), t('contextFailed'))
})

test('reasonLabel falls back to the unknown reason', () => {
  assert.equal(reasonLabel(t, 'not-found'), t('contextReason.not-found'))
  assert.equal(reasonLabel(t, 'binary'), t('contextReason.binary'))
  assert.equal(reasonLabel(t, 'limit'), t('contextReason.limit'))
  assert.equal(reasonLabel(t, 'budget'), t('contextReason.budget'))
  assert.equal(reasonLabel(t, 'outside-workspace'), t('contextReason.outside-workspace'))
  assert.equal(reasonLabel(t, 'unreadable'), t('contextReason.unreadable'))
  assert.equal(reasonLabel(t, 'too-large'), t('contextReason.too-large'))
  assert.equal(reasonLabel(t, 'surprise'), t('contextReasonUnknown'))
  assert.equal(reasonLabel(t, ''), t('contextReasonUnknown'))
})
