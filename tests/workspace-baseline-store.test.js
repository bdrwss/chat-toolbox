import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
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

test('an incomplete persisted manifest cannot establish that a file was created', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'wbs-incomplete-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const statePath = join(dir, 'state.json')
  await writeFile(statePath, JSON.stringify({ baselines: {
    missing: { root: dir },
    broken: { root: dir, entries: { 'a.txt': [1, 2], 'b.txt': [3] } },
    empty: { root: dir, entries: {} },
  } }))
  const before = await readFile(statePath, 'utf8')
  const store = new WorkspaceBaselineStore(undefined, { statePath })
  assert.deepEqual([...store.map.keys()], ['empty'])
  store.set('next', record(dir, {}))
  await store.close()
  assert.equal(await readFile(statePath, 'utf8'), before)
})

test('coalesces queued saves but schedules a new write for changes during I/O', async () => {
  const written = []
  const io = {
    async mkdir() {}, async rename() {},
    async writeFile(_path, data) {
      written.push(Object.keys(JSON.parse(data).baselines))
      if (written.length === 1) store.set('later', record('/ws', {}))
    },
  }
  const store = new WorkspaceBaselineStore(io)
  store.statePath = 'fixture-only'
  store.set('first', record('/ws', {}))
  store.set('second', record('/ws', {}))
  await store.saving
  await store.saving
  assert.deepEqual(written, [['first', 'second'], ['first', 'second', 'later']])
})

test('closing drains the last write and refuses stale updates after unload', async () => {
  const writes = []
  const errors = []
  const io = {
    async mkdir() {},
    async writeFile(path) { writes.push(path) },
    async rename() { throw new Error('busy') },
    async unlink(path) { assert.equal(path, writes[0]) },
  }
  const store = new WorkspaceBaselineStore(io, { onError: error => errors.push(error.message) })
  store.statePath = 'fixture-only'
  store.set('first', record('/ws', {}))
  await store.close()
  assert.deepEqual(errors, ['busy'])
  assert.equal(writes.length, 1)
  store.set('late', record('/ws', {}))
  await store.saving
  assert.equal(writes.length, 1)
})

test('turning persistence off clears the old manifest and respects a rapid re-enable', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'wbs-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const statePath = join(dir, 'state.json')
  const store = new WorkspaceBaselineStore(undefined, { statePath })
  store.set('first', record('/ws', { x: '1' }))
  await store.saving
  store.configure({ persist: false, maxMessages: 1 })
  await store.saving
  assert.equal(new WorkspaceBaselineStore(undefined, { statePath }).map.size, 0)
  store.configure({ persist: true, maxMessages: 1 })
  store.configure({ persist: false, maxMessages: 1 })
  store.set('second', record('/ws', { y: '2' }))
  store.configure({ persist: true, maxMessages: 1 })
  await store.saving
  assert.deepEqual([...new WorkspaceBaselineStore(undefined, { statePath }).map.keys()], ['second'])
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

test('partial or invalid baseline settings keep the previous retention limit and persistence mode', () => {
  const store = new WorkspaceBaselineStore(undefined, { maxMessages: 2, persist: false })
  for (const maxMessages of [-1, 0, undefined, 1.2]) store.configure({ maxMessages })
  assert.equal(store.maxMessages, 2)
  assert.equal(store.persistEnabled, false)
})

test('does not persist without a state path', async () => {
  const store = new WorkspaceBaselineStore()
  assert.equal(store.persisting, false)
  store.set('m1', record('/ws', { 'a.txt': 'a' }))
  assert.ok(store.get('m1'))
  await store.saving
})
