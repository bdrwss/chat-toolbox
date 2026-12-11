import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, writeFile, unlink, access } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { FileSnapshotStore } from '../src/file-snapshots.js'

const exists = p => access(p).then(() => true, () => false)

test('recall restores added, modified, created, and deleted files newest to oldest', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'mr-snap-'))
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
  await store.capture('s', created); await writeFile(created, 'new\n').catch(async () => {
    const { mkdir } = await import('node:fs/promises'); await mkdir(join(dir, 'new')); await writeFile(created, 'new\n')
  })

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

test('recalling only the later message keeps earlier message changes', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'mr-snap-'))
  const f = join(dir, 'x.txt')
  await writeFile(f, 'v0')
  const store = new FileSnapshotStore()
  store.setActiveMessage('s', 'u1'); await store.capture('s', f); await writeFile(f, 'v1')
  store.setActiveMessage('s', 'u2'); await store.capture('s', f); await writeFile(f, 'v2')
  await store.restore(['u2'])
  assert.equal(await readFile(f, 'utf8'), 'v1')
})

test('persists snapshots and redo across store instances', async () => {
  const { mkdtemp, writeFile, readFile, rm } = await import('node:fs/promises')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const assertMod = (await import('node:assert/strict')).default
  const dir = await mkdtemp(join(tmpdir(), 'mr-persist-'))
  try {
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
    assertMod.equal(await readFile(file, 'utf8'), 'orig')
    await assertMod.rejects(readFile(created))
    await store.setRedo('s2', result.redo)
    store = new FileSnapshotStore(undefined, { statePath })
    const redo = await store.takeRedo('s2')
    assertMod.ok(redo)
    await store.reapply(redo)
    assertMod.equal(await readFile(file, 'utf8'), 'changed')
    assertMod.equal(await readFile(created, 'utf8'), 'x')
    store = new FileSnapshotStore(undefined, { statePath })
    assertMod.equal(await store.takeRedo('s2'), undefined)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('reads the pre-rename state file once and saves it under the new path', async () => {
  const { mkdtemp, writeFile, readFile, rm } = await import('node:fs/promises')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const assertMod = (await import('node:assert/strict')).default
  const dir = await mkdtemp(join(tmpdir(), 'mr-migrate-'))
  try {
    const legacyPath = join(dir, 'message-recall-pro', 'file-snapshots.json')
    const statePath = join(dir, 'chat-toolbox', 'file-snapshots.json')
    const file = join(dir, 'f.txt')
    await writeFile(file, 'orig')
    // Persist state under the legacy path, e.g. what the plugin wrote before the rename.
    const seed = new FileSnapshotStore(undefined, { statePath: legacyPath })
    seed.setActiveMessage('s1', 'm1')
    await seed.capture('s1', file)
    await writeFile(file, 'changed')

    const migrated = new FileSnapshotStore(undefined, { statePath, legacyStatePath: legacyPath })
    await migrated.save()
    assertMod.equal(await exists(statePath), true, 'migrated state should be written under the new path')

    // A store that knows nothing about the legacy file must read the migrated state.
    const fromNew = new FileSnapshotStore(undefined, { statePath })
    assertMod.deepEqual([...fromNew.byMessage.keys()], ['m1'])
    const restored = await fromNew.restore(['m1'])
    assertMod.deepEqual(restored.failed, [])
    assertMod.equal(await readFile(file, 'utf8'), 'orig', 'legacy snapshots should still restore files')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('addCreated marks created files for deletion and undo puts them back', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'mr-created-'))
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

test('addOriginal writes a pre-image captured outside the file tools', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'mr-original-'))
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

test('addOriginal can recreate a file deleted outside the file tools', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'mr-original-del-'))
  const file = join(dir, 'gone.txt')
  const store = new FileSnapshotStore()
  store.setActiveMessage('s', 'm1')
  assert.equal(store.addOriginal('m1', file, Buffer.from('keep')), true)
  assert.deepEqual((await store.restore(['m1'])).failed, [])
  assert.equal(await readFile(file, 'utf8'), 'keep')
})

test('baseline pre-images added by addOriginal stay memory-only when persisting', async () => {
  const { mkdtemp, readFile, rm } = await import('node:fs/promises')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const dir = await mkdtemp(join(tmpdir(), 'mr-memoryonly-'))
  try {
    const statePath = join(dir, 'snap.json')
    const store = new FileSnapshotStore(undefined, { statePath })
    store.setActiveMessage('s1', 'm1')
    await store.capture('s1', join(dir, 'tool-captured.txt')).catch(() => {})
    store.addOriginal('m1', join(dir, 'preimage.txt'), Buffer.from('SECRET_PREIMAGE'))
    await store.save()
    const onDisk = await readFile(statePath, 'utf8')
    assert.equal(onDisk.includes('SECRET_PREIMAGE'), false, 'content pre-image bytes must never be persisted')
    assert.equal(onDisk.includes(Buffer.from('SECRET_PREIMAGE').toString('base64')), false)
    const memPaths = [...store.byMessage.get('m1').files.keys()]
    assert.equal(memPaths.filter(p => p.endsWith('preimage.txt')).length, 1, 'the pre-image is still usable in memory')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('peekRedo keeps the entry until clearRedo, so a failed reapply can be retried', async () => {
  const store = new FileSnapshotStore(undefined, {})
  const redo = new Map([['x', Buffer.from('original')]])
  await store.setRedo('s1', redo)
  assert.deepEqual([...store.peekRedo('s1').keys()], ['x'])
  await store.clearRedo('s1')
  assert.equal(store.peekRedo('s1'), undefined)
})

test('prunes oldest message snapshots and redo entries beyond limits', async () => {  const assertMod = (await import('node:assert/strict')).default
  const store = new FileSnapshotStore(undefined, { maxMessages: 2, maxRedo: 1 })
  store.setActiveMessage('s1', 'm1')
  store.setActiveMessage('s1', 'm2')
  store.setActiveMessage('s1', 'm3')
  assertMod.deepEqual([...store.byMessage.keys()], ['m2', 'm3'])
  await store.setRedo('a', new Map([['x', null]]))
  await store.setRedo('b', new Map([['y', null]]))
  assertMod.deepEqual([...store.redoBySession.keys()], ['b'])
})
