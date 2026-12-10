import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { WorkspaceBaselineStore } from '../src/workspace-baseline-store.js'

/** Build a baseline record with one file (and its in-memory content pre-image). */
function record(root, files) {
  return {
    root,
    startedAt: 1000,
    entries: new Map(Object.entries(files).map(([rel, text]) => [rel, { mtimeMs: 1, size: text.length }])),
    dirs: new Set(['sub']),
    content: new Map(Object.entries(files).map(([rel, text]) => [rel, Buffer.from(text)])),
  }
}

test('persists manifests but not content, and reloads them', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'wbs-'))
  try {
    const statePath = join(dir, 'baselines.json')
    const store = new WorkspaceBaselineStore(undefined, { statePath })
    store.set('m1', record('/ws', { 'a.txt': 'hello' }))
    await store.saving

    const reloaded = new WorkspaceBaselineStore(undefined, { statePath })
    const got = reloaded.get('m1')
    assert.ok(got, 'manifest survives a reload')
    assert.equal(got.root, '/ws')
    assert.deepEqual([...got.entries.keys()], ['a.txt'])
    assert.equal(got.entries.get('a.txt').size, 5)
    assert.equal(got.startedAt, 1000)
    assert.ok(got.dirs.has('sub'))
    assert.equal(got.content.size, 0, 'content pre-images are never persisted')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('prunes old baselines and trims content to the newest few', () => {
  const store = new WorkspaceBaselineStore(undefined, { maxMessages: 2, maxContentMessages: 1 })
  store.set('b1', record('/ws', { 'a.txt': 'a' }))
  store.set('b2', record('/ws', { 'b.txt': 'b' }))
  store.set('b3', record('/ws', { 'c.txt': 'c' }))
  assert.deepEqual([...store.map.keys()], ['b2', 'b3'], 'oldest baseline pruned past maxMessages')
  assert.equal(store.get('b2').content.size, 0, 'older content pre-images are trimmed')
  assert.equal(store.get('b3').content.size, 1, 'newest content pre-image is kept')

  store.delete('b2')
  assert.equal(store.get('b2'), undefined)
})

test('does not persist without a state path', async () => {
  const store = new WorkspaceBaselineStore()
  assert.equal(store.persisting, false)
  store.set('m1', record('/ws', { 'a.txt': 'a' }))
  assert.ok(store.get('m1'))
  await store.saving
})
