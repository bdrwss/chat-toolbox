import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm, writeFile, unlink, access } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { FileSnapshotStore } from '../src/file-snapshots.js'

async function scratch(t) {
  const dir = await mkdtemp(join(tmpdir(), 'mr-snap-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  return dir
}

const exists = p => access(p).then(() => true, () => false)

test('concurrent tools wait for the same original before either write proceeds', async () => {
  let release
  let reads = 0
  const store = new FileSnapshotStore({ readFile() {
    reads++
    return new Promise(resolve => { release = resolve })
  } })
  store.setActiveMessage('s', 'm')
  const first = store.capture('s', 'x')
  let done = false
  const second = store.capture('s', 'x').then(result => { done = true; return result })
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(done, false)
  release(Buffer.from('before'))
  assert.deepEqual(await Promise.all([first, second]), [true, false])
  assert.equal(reads, 1)
  assert.equal(store.byMessage.get('m').files.get('x').toString(), 'before')
})

test('a failed shared capture clears the pending read and permits a retry', async () => {
  let reads = 0
  const store = new FileSnapshotStore({ async readFile() {
    if (++reads === 1) throw new Error('locked')
    return Buffer.from('retry')
  } })
  store.setActiveMessage('s', 'm')
  const capture = () => store.capture('s', 'file')
  await Promise.all([assert.rejects(capture(), /locked/), assert.rejects(capture(), /locked/)])
  assert.equal(store.byMessage.get('m').files.has('file'), false)
  assert.equal(await capture(), true)
  assert.equal(reads, 2)
  assert.equal(store.byMessage.get('m').files.get('file').toString(), 'retry')
})

for (const phase of ['capture', 'read', 'write']) test(`cancelling recall during ${phase} respects the first write`, async () => {
  const controller = new AbortController()
  const writes = []
  const store = new FileSnapshotStore({
    async readFile(path) { return Buffer.from(path) },
    async unlink(path) { writes.push(path); controller.abort() },
  })
  store.setActiveMessage('s', 'm')
  const capture = phase === 'capture' && store.capture('s', 'pending')
  store.addCreated('m', ['first', 'second'])
  const result = store.restore(['m'], 'child', { signal: controller.signal })
  if (phase === 'write') {
    assert.deepEqual((await result).restored, ['first', 'second'])
    assert.deepEqual(writes, ['first', 'second'])
    assert.deepEqual([...store.peekRedo('child').keys()], writes)
    return
  }
  controller.abort(new Error('cancelled'))
  await assert.rejects(result, /cancelled/)
  if (capture) assert.equal(await capture, true)
  assert.deepEqual(writes, [])
  assert.equal(store.activeMessage.get('s'), 'm')
  assert.equal(store.peekRedo('child'), undefined)
  assert.ok(store.byMessage.has('m'))
})

test('a failed pre-restore read leaves the original available for another recall', async () => {
  let blocked = true
  let value = Buffer.from('after')
  const store = new FileSnapshotStore({
    async readFile() { if (blocked) throw new Error('busy'); return value },
    async mkdir() {}, async writeFile(_, content) { value = content },
  })
  store.setActiveMessage('s', 'm')
  store.addOriginal('m', 'file', Buffer.from('before'))
  const result = await store.restore(['m'], 'child')
  assert.equal(result.failed.length, 1)
  assert.equal(store.peekRedo('child'), undefined)
  assert.equal(store.activeMessage.has('s'), false)
  blocked = false
  assert.deepEqual((await store.restore(['m'], 'child-2')).restored, ['file'])
  assert.equal(value.toString(), 'before')
})

test('recall restores added, modified, created, and deleted files newest to oldest', async t => {
  const dir = await scratch(t)
  const edited = join(dir, 'a.js')
  const created = join(dir, 'new', 'b.js')
  const removed = join(dir, 'c.js')
  await writeFile(edited, 'line1\n')
  await writeFile(removed, 'keep me\n')
  const store = new FileSnapshotStore()

  // Message u1: append + delete-file
  store.setActiveMessage('s', 'u1')
  await store.capture('s', edited); await writeFile(edited, 'line1\nadded\n')
  await store.capture('s', removed); await unlink(removed)
  // Message u2: modify again + create a file
  store.setActiveMessage('s', 'u2')
  await store.capture('s', edited); await writeFile(edited, 'changed\n')
  await store.capture('s', created)
  await mkdir(join(dir, 'new'))
  await writeFile(created, 'new\n')

  const result = await store.restore(['u1', 'u2'])
  assert.deepEqual(result.failed, [])
  assert.equal(await readFile(edited, 'utf8'), 'line1\n')
  assert.equal(await readFile(removed, 'utf8'), 'keep me\n')
  assert.equal(await exists(created), false)

  // Undo re-applies the recalled state.
  assert.deepEqual(await store.reapply(result.redo), [])
  assert.equal(await readFile(edited, 'utf8'), 'changed\n')
  assert.equal(await exists(removed), false)
  assert.equal(await readFile(created, 'utf8'), 'new\n')
})

test('recalling only the later message keeps earlier message changes', async t => {
  const dir = await scratch(t)
  const f = join(dir, 'x.txt')
  await writeFile(f, 'v0')
  const store = new FileSnapshotStore()
  store.setActiveMessage('s', 'u1'); await store.capture('s', f); await writeFile(f, 'v1')
  store.setActiveMessage('s', 'u2'); await store.capture('s', f); await writeFile(f, 'v2')
  await store.restore(['u2'])
  assert.equal(await readFile(f, 'utf8'), 'v1')
})

test('persists snapshots and redo across store instances', async t => {
  const dir = await scratch(t)
  const statePath = join(dir, 'state', 'snap.json')
  const file = join(dir, 'f.txt')
  const created = join(dir, 'new.txt')
  await writeFile(file, 'orig')
  let store = new FileSnapshotStore(undefined, { statePath })
  store.setActiveMessage('s1', 'm1')
  await store.capture('s1', file)
  await store.capture('s1', created)
  await writeFile(file, 'changed')
  await writeFile(created, 'x')
  // Simulate plugin reload.
  store = new FileSnapshotStore(undefined, { statePath })
  const result = await store.restore(['m1'])
  assert.equal(await readFile(file, 'utf8'), 'orig')
  await assert.rejects(readFile(created))
  await store.setRedo('s2', result.redo)
  store = new FileSnapshotStore(undefined, { statePath })
  const redo = await store.takeRedo('s2')
  assert.ok(redo)
  await store.reapply(redo)
  assert.equal(await readFile(file, 'utf8'), 'changed')
  assert.equal(await readFile(created, 'utf8'), 'x')
  store = new FileSnapshotStore(undefined, { statePath })
  assert.equal(await store.takeRedo('s2'), undefined)
})

test('a damaged current state stays intact even when a legacy file is present', async t => {
  const dir = await scratch(t)
  const statePath = join(dir, 'current.json')
  const legacyStatePath = join(dir, 'legacy.json')
  await writeFile(legacyStatePath, '{"byMessage":{"old":{"order":1,"files":{}}}}')
  for (const text of ['{', '{"byMessage":null}']) {
    await writeFile(statePath, text)
    const errors = []
    const store = new FileSnapshotStore(undefined, { statePath, legacyStatePath, onError: error => errors.push(error) })
    store.setActiveMessage('s', 'new')
    await store.saving
    assert.deepEqual([...store.byMessage.keys()], ['new'])
    assert.equal(errors.length, 1)
    assert.equal(await readFile(statePath, 'utf8'), text)
  }
})

test('damaged file bytes and unknown formats never replace a workspace file or the saved state', async t => {
  const dir = await scratch(t)
  const statePath = join(dir, 'state.json')
  const path = join(dir, 'keep.txt')
  await writeFile(path, 'keep')
  const broken = { files: { [path]: '!!!' } }
  for (const data of [
    { byMessage: { old: broken } },
    { byMessage: {}, redo: { undo: broken } },
    { version: 3, byMessage: { old: { files: { [path]: null } } } },
  ]) {
    const text = JSON.stringify(data)
    await writeFile(statePath, text)
    const store = new FileSnapshotStore(undefined, { statePath, persist: false })
    store.setActiveMessage('s', 'new')
    store.configure({ persist: true })
    await store.restore(['old'])
    await store.restoreRedo('undo')
    await store.close()
    assert.equal(await readFile(path, 'utf8'), 'keep')
    assert.equal(await readFile(statePath, 'utf8'), text)
    assert.deepEqual([...store.byMessage.keys()], ['new'])
  }
})

test('late persistence preserves redo order and refuses to overwrite an unreadable state', async t => {
  const dir = await scratch(t)
  const statePath = join(dir, 'state.json')
  await writeFile(statePath, '{')
  const damaged = new FileSnapshotStore(undefined, { statePath, persist: false })
  damaged.configure({ persist: true })
  await damaged.close()
  assert.equal(await readFile(statePath, 'utf8'), '{')

  await writeFile(statePath, JSON.stringify({ counter: 15, byMessage: { old: { order: 4, files: {} } } }))
  const store = new FileSnapshotStore(undefined, { statePath, persist: false })
  const file = join(dir, 'file.txt')
  store.setActiveMessage('s', 'first')
  await store.capture('s', file)
  await writeFile(file, 'new')
  await store.restore(['first'], 'child')
  store.setActiveMessage('s', 'last')
  store.configure({ persist: true })
  assert.deepEqual(await store.restoreRedo('child'), [])
  assert.equal(await readFile(file, 'utf8'), 'new')
  assert.deepEqual(['old', 'first', 'last'].map(id => store.byMessage.get(id).order), [4, 16, 17])
})

test('recall before enabling persistence releases the earlier disk claim for the same session', async t => {
  const dir = await scratch(t)
  const statePath = join(dir, 'state.json')
  await writeFile(statePath, JSON.stringify({ activeMessage: { s: 'old' }, byMessage: { old: {} } }))
  const store = new FileSnapshotStore(undefined, { statePath, persist: false })
  store.setActiveMessage('s', 'recent')
  await store.restore(['recent'], 'child')
  store.configure({ persist: true })
  await store.close()
  const saved = JSON.parse(await readFile(statePath, 'utf8'))
  assert.deepEqual(saved.activeMessage, {})
  assert.deepEqual(Object.keys(saved.byMessage), ['old'])
})

test('a resumed message keeps the earliest file bytes when persistence turns on mid-capture', async t => {
  const dir = await scratch(t)
  const statePath = join(dir, 'state.json')
  const files = { finished: 'QQ==', pending: 'Qg==', disk: null }
  await writeFile(statePath, JSON.stringify({ byMessage: { resumed: { order: 1, files } } }))
  const io = { ...await import('node:fs/promises'), async readFile() { return Buffer.from('later') } }
  const store = new FileSnapshotStore(io, { statePath, persist: false })
  store.setActiveMessage('s', 'resumed')
  await store.capture('s', 'finished')
  await store.capture('s', 'recent')
  const pending = store.capture('s', 'pending')
  store.configure({ persist: true })
  await pending
  await store.close()
  const saved = JSON.parse(await readFile(statePath, 'utf8')).byMessage.resumed
  assert.deepEqual(saved.files, { ...files, recent: Buffer.from('later').toString('base64') })
})

test('closing waits for the original read already promised to a file tool', async () => {
  let release
  let last
  const store = new FileSnapshotStore({
    readFile: () => new Promise(resolve => { release = resolve }),
    async mkdir() {}, async rename() {}, async writeFile(_, data) { last = JSON.parse(data) },
  })
  store.statePath = 'fixture-only'
  store.setActiveMessage('s', 'm')
  const capture = store.capture('s', 'file')
  const close = store.close()
  await new Promise(resolve => setImmediate(resolve))
  release(Buffer.from('original'))
  await Promise.all([close, capture])
  assert.equal(last.byMessage.m.files.file, Buffer.from('original').toString('base64'))
  assert.equal(await store.capture('s', 'late'), false)
})

test('reads the pre-rename state file once and saves it under the new path', async t => {
  const dir = await scratch(t)
  const legacyPath = join(dir, 'message-recall-pro', 'file-snapshots.json')
  const statePath = join(dir, 'chat-toolbox', 'file-snapshots.json')
  const file = join(dir, 'f.txt')
  await writeFile(file, 'orig')
  // Persist state under the legacy path, e.g. what the plugin wrote before the rename.
  const seed = new FileSnapshotStore(undefined, { statePath: legacyPath })
  seed.setActiveMessage('s1', 'm1')
  await seed.capture('s1', file)
  await writeFile(file, 'changed')

  const deferred = new FileSnapshotStore(undefined, { statePath: join(dir, 'late.json'), legacyStatePath: legacyPath, persist: false })
  assert.equal(deferred.byMessage.size, 0)
  deferred.configure({ persist: true })
  await deferred.close()
  assert.equal(deferred.byMessage.get('m1')?.files.get(file)?.toString(), 'orig')

  const migrated = new FileSnapshotStore(undefined, { statePath, legacyStatePath: legacyPath })
  await migrated.save()
  assert.equal(await exists(statePath), true, 'migrated state should be written under the new path')

  // A store that knows nothing about the legacy file must read the migrated state.
  const fromNew = new FileSnapshotStore(undefined, { statePath })
  assert.deepEqual([...fromNew.byMessage.keys()], ['m1'])
  const restored = await fromNew.restore(['m1'])
  assert.deepEqual(restored.failed, [])
  assert.equal(await readFile(file, 'utf8'), 'orig', 'legacy snapshots should still restore files')
})

test('addCreated marks created files for deletion and undo puts them back', async t => {
  const dir = await scratch(t)
  const created = join(dir, 'shot.png')
  await writeFile(created, 'bytes')
  const store = new FileSnapshotStore()
  store.setActiveMessage('s', 'm1')
  // Duplicate and empty entries are ignored, so exactly one new path is added.
  assert.equal(store.addCreated('m1', [created, created, '']), 1)
  // An unknown message has no record to attach to.
  assert.equal(store.addCreated('missing', [created]), 0)

  const result = await store.restore(['m1'])
  assert.deepEqual(result.failed, [])
  assert.equal(await exists(created), false)

  // Undo re-applies the pre-recall content captured for the created file.
  assert.deepEqual(await store.reapply(result.redo), [])
  assert.equal(await readFile(created, 'utf8'), 'bytes')
})

test('addOriginal writes a pre-image captured outside the file tools', async t => {
  const dir = await scratch(t)
  const file = join(dir, 'edited.txt')
  await writeFile(file, 'after')
  const store = new FileSnapshotStore()
  store.setActiveMessage('s', 'm1')
  assert.equal(store.addOriginal('m1', file, Buffer.from('before')), true)
  assert.equal(store.addOriginal('m1', file, Buffer.from('again')), false, 'first capture wins')
  const result = await store.restore(['m1'])
  assert.deepEqual(result.failed, [])
  assert.equal(await readFile(file, 'utf8'), 'before')
})

test('addOriginal can recreate a file deleted outside the file tools', async t => {
  const dir = await scratch(t)
  const file = join(dir, 'gone.txt')
  const store = new FileSnapshotStore()
  store.setActiveMessage('s', 'm1')
  assert.equal(store.addOriginal('m1', file, Buffer.from('keep')), true)
  assert.deepEqual((await store.restore(['m1'])).failed, [])
  assert.equal(await readFile(file, 'utf8'), 'keep')
})

test('baseline pre-images added by addOriginal stay memory-only when persisting', async t => {
  const dir = await scratch(t)
  const statePath = join(dir, 'snap.json')
  const store = new FileSnapshotStore(undefined, { statePath })
  store.setActiveMessage('s1', 'm1')
  assert.equal(await store.capture('s1', join(dir, 'tool-captured.txt')), true)
  store.addOriginal('m1', join(dir, 'preimage.txt'), Buffer.from('SECRET_PREIMAGE'))
  await store.save()
  const onDisk = await readFile(statePath, 'utf8')
  assert.equal(onDisk.includes('SECRET_PREIMAGE'), false, 'content pre-image bytes must never be persisted')
  assert.equal(onDisk.includes(Buffer.from('SECRET_PREIMAGE').toString('base64')), false)
  const memPaths = [...store.byMessage.get('m1').files.keys()]
  assert.equal(memPaths.filter(p => p.endsWith('preimage.txt')).length, 1, 'the pre-image is still usable in memory')
})

test('peekRedo keeps the entry until clearRedo, so a failed reapply can be retried', async () => {
  const store = new FileSnapshotStore(undefined, {})
  const redo = new Map([['x', Buffer.from('original')]])
  await store.setRedo('s1', redo)
  assert.deepEqual([...store.peekRedo('s1').keys()], ['x'])
  await store.clearRedo('s1')
  assert.equal(store.peekRedo('s1'), undefined)
})

test('the direct writer produces exactly the document serialize() describes', async () => {
  const store = new FileSnapshotStore(undefined, { now: () => 0 })
  // Numeric message ids change own-key order, and paths need real JSON escaping.
  store.setActiveMessage('s1', '10')
  store.setActiveMessage('s1', '2')
  store.setActiveMessage('s1', 'm\u00e9 "q" \\ \u{1F600}')
  const record = store.byMessage.get('m\u00e9 "q" \\ \u{1F600}')
  record.files.set('a b/\u4e2d.txt', Buffer.from([0, 255, 128, 10]))
  record.files.set('empty.txt', Buffer.alloc(0))
  record.files.set('gone.txt', null)
  record.files.set('pending.txt', undefined)
  // Canonical integer keys sort first, including inside a message or undo map.
  for (const path of ['10', '2', '01', '0', '__proto__', '4294967295', '4294967294']) record.files.set(path, null)
  store.addOriginal('2', 'memory-only.txt', Buffer.from('never on disk'))
  await store.setRedo('session', new Map([['redo.txt', null], ['keep.txt', Buffer.from('k')], ['1', null]]))
  assert.equal(store.serializeText(), JSON.stringify(store.serialize()))
  // Reordering equal values must refresh cached paths, including the comma on the first slot.
  record.files.delete('0')
  record.files.set('1', null)
  record.files.delete('empty.txt')
  assert.equal(store.serializeText(), JSON.stringify(store.serialize()))
  const parsed = JSON.parse(store.serializeText())
  assert.equal(parsed.byMessage['2'].files['memory-only.txt'], undefined, 'pre-images stay in memory')
  assert.equal(parsed.byMessage['m\u00e9 "q" \\ \u{1F600}'].files['pending.txt'], undefined)
  assert.deepEqual(parsed.byMessage['m\u00e9 "q" \\ \u{1F600}'].files['gone.txt'], null)
})

test('a replaced pre-image is re-encoded instead of reusing the cached fragment', () => {
  const store = new FileSnapshotStore(undefined, { now: () => 0 })
  store.setActiveMessage('s', 'm')
  const record = store.byMessage.get('m')
  record.files.set('file', Buffer.from('first'))
  assert.equal(store.serializeText(),
    '{"version":2,"counter":1,"activeMessage":{"s":"m"},'
    + '"byMessage":{"m":{"order":1,"createdAt":0,"files":{"file":"Zmlyc3Q="}}},"redo":{}}')
  record.files.set('file', Buffer.from('second'))
  assert.equal(JSON.parse(store.serializeText()).byMessage.m.files.file, Buffer.from('second').toString('base64'))
  assert.equal(store.serializeText(), JSON.stringify(store.serialize()))
})

test('partial undo keeps only pending file data and releases the recalled encoding', async () => {
  const store = new FileSnapshotStore({
    async readFile() { return Buffer.from('after') },
    async writeFile(path) { if (path === 'blocked') throw new Error('busy') },
    async mkdir() {}, async unlink() {},
  })
  store.setActiveMessage('s', 'm')
  store.addCreated('m', ['done', 'blocked'])
  store.serializeText()
  const original = store.byMessage.get('m')
  await store.restore(['m'], 'undo')
  assert.equal(original.parts, undefined, 'the in-memory original needs no encoded copy')
  assert.equal(store.serializeText(), JSON.stringify(store.serialize()))
  assert.deepEqual(await store.restoreRedo('undo'), [{ path: 'blocked', message: 'busy' }])
  assert.equal(store.serializeText(), JSON.stringify(store.serialize()))
  const pending = store.redoBySession.get('undo')
  assert.deepEqual([...pending.files.keys()], ['blocked'])
  assert.deepEqual(pending.parts.map(part => part.path), ['blocked'])
})

test('a version 2 document loads, writes back byte for byte and restores files', async t => {
  const dir = await scratch(t)
  const alpha = join(dir, 'alpha.txt')
  const created = join(dir, 'created.txt')
  const statePath = join(dir, 'state.json')
  const original = Buffer.from('alpha-original')
  const undoBytes = Buffer.from('before-undo')
  // Version 2 wraps undo entries and uses null for files absent before capture.
  const document = '{"version":2,"counter":2,"activeMessage":{"s":"m2"},"byMessage":{'
    + `"m1":{"order":1,"createdAt":7,"files":{${JSON.stringify(alpha)}:"${original.toString('base64')}",${JSON.stringify(created)}:null}},`
    + '"m2":{"order":2,"createdAt":9,"files":{}}},'
    + `"redo":{"undo-old":{"createdAt":5,"files":{${JSON.stringify(alpha)}:"${undoBytes.toString('base64')}"}}}}`
  await writeFile(statePath, document)
  await writeFile(alpha, 'changed-after-the-release')
  await writeFile(created, 'made-after-the-release')
  const store = new FileSnapshotStore(undefined, { statePath, now: () => 100 })
  store.statePath = join(dir, 'resaved.json')
  await store.save()
  assert.equal(await readFile(store.statePath, 'utf8'), document, 'the persisted document is reproduced byte for byte')
  assert.deepEqual(store.peekRedo('undo-old').get(alpha), undoBytes, 'an older undo record stays readable')
  const recall = await store.restore(['m1', 'm2'], 'undo-new')
  assert.deepEqual(recall.failed, [])
  assert.equal(await readFile(alpha, 'utf8'), original.toString(), 'the captured pre-image is restored')
  assert.equal(await exists(created), false, 'the created-file marker still removes the file')
  assert.equal(recall.redo.size, 2, 'undo covers the restored file and the removed one')
  const onDisk = JSON.parse(await readFile(store.statePath, 'utf8'))
  assert.equal(onDisk.redo['undo-new'].files[alpha], Buffer.from('changed-after-the-release').toString('base64'))
  assert.equal(onDisk.redo['undo-old'].files[alpha], undoBytes.toString('base64'))
})

test('prunes oldest message snapshots and redo entries beyond limits', async () => {
  const store = new FileSnapshotStore(undefined, { maxMessages: 2, maxRedo: 1 })
  store.setActiveMessage('s1', 'm1')
  store.setActiveMessage('s1', 'm2')
  store.setActiveMessage('s1', 'm3')
  assert.deepEqual([...store.byMessage.keys()], ['m2', 'm3'])
  await store.setRedo('a', new Map([['x', null]]))
  await store.setRedo('b', new Map([['y', null]]))
  assert.deepEqual([...store.redoBySession.keys()], ['b'])
})
