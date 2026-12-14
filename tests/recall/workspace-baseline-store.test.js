import { scratch } from '../isolated-home.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { capturedManifest, WorkspaceBaselineStore } from '../../src/recall/workspace-baseline-store.js'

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
  const dir = await scratch()
  const statePath = join(dir, 'baselines.json')
  const store = new WorkspaceBaselineStore(undefined, { statePath })
  const { entries, dirs, content } = record('/ws', { 'a.txt': 'hello' })
  store.set('m1', capturedManifest('/ws', 1000, entries, dirs, content))
  await store.close()
  const document = '{"version":1,"baselines":{"m1":{"root":"/ws","startedAt":1000,"entries":{"a.txt":[1,5]},"dirs":["sub"]}}}'
  assert.equal(await readFile(statePath, 'utf8'), document)
  const reloaded = new WorkspaceBaselineStore(undefined, { statePath })
  reloaded.statePath = join(dir, 'resaved.json')
  await reloaded.save()
  assert.equal(await readFile(reloaded.statePath, 'utf8'), document)
  const got = reloaded.get('m1')
  assert.ok(got, 'manifest survives a reload')
  assert.equal(got.root, '/ws')
  assert.deepEqual([...got.entries.keys()], ['a.txt'])
  assert.equal(got.entries.get('a.txt').size, 5)
  assert.equal(got.startedAt, 1000)
  assert.ok(got.dirs.has('sub'))
  assert.equal(got.content.size, 0, 'content pre-images are never persisted')
})

test('successive saves preserve scan order, mutable entries and the version 1 document', () => {
  const store = new WorkspaceBaselineStore()
  const owned = paths => capturedManifest('C:\\目录', 0, new Map(paths.map((path, i) => [path, { mtimeMs: i + 0.25, size: i }])), new Set(['sub']))
  const numeric = owned(['first', '10', '2'])
  const scanned = owned(['__proto__', 'a"b', '\ud800', '汉字'])
  const plain = record('/ws', { a: 'old' })
  store.set('late', numeric)
  store.set('10', scanned)
  store.set('2', plain)
  const first = store.serializeText()
  assert.equal(store.serializeText(), first)
  const loaded = new WorkspaceBaselineStore()
  loaded.mergeState(JSON.parse(first))
  assert.equal(loaded.serializeText(), first)
  assert.equal(loaded.get('10').entries.get('__proto__').mtimeMs, 0.25)
  assert.deepEqual([...numeric.entries.keys()], ['first', '10', '2'])
  const files = scanned.entries
  assert.equal(scanned.entries, files)
  const matches = () => assert.equal(store.serializeText(), JSON.stringify(store.serialize()))
  matches()
  files.get('__proto__').size = 4
  files.delete('a"b')
  files.set('added', { mtimeMs: 3.5, size: 2 })
  scanned.dirs.add('folder')
  plain.entries.get('a').mtimeMs = 7
  matches()
  scanned.entries = new Map()
  delete plain.startedAt
  matches()
})

test('saved scans reuse private tables and expose editable maps without stale data', () => {
  let reads = 0
  const store = new WorkspaceBaselineStore()
  const make = () => capturedManifest('/ws', 1, new Map([['a', { get size() { reads++; return 1 }, mtimeMs: 4 }]]), new Set())
  store.set('older', make())
  store.serializeText()
  store.set('latest', make())
  const text = store.serializeText()
  assert.equal(store.serializeText(), text)
  assert.equal(reads, 2)
  assert.equal(store.get('older').entries.get('a').size, 1)
  store.get('latest').entries.clear()
  assert.deepEqual(JSON.parse(store.serializeText()).baselines.latest.entries, {})
  const disk = JSON.parse(text)
  disk.baselines.older.entries.a.push('discard')
  store.mergeState(disk)
  assert.equal(store.serializeText(), text)
  assert.deepEqual(store.get('older').entries.get('a'), { size: 1, mtimeMs: 4 })
})

test('an incomplete persisted manifest cannot establish that a file was created', async () => {
  const dir = await scratch()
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

test('turning persistence off clears the old manifest and respects a rapid re-enable', async () => {
  const dir = await scratch()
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

test('mkdir runs only when the parent is absent, and recreating it keeps every baseline', async () => {
  const fs = await import('node:fs/promises')
  const parent = join(await scratch(), 'states')
  const statePath = join(parent, 'store.json')
  let calls = 0
  const store = new WorkspaceBaselineStore({ ...fs, mkdir(...args) { calls++; return fs.mkdir(...args) } }, { statePath })
  for (const [id, text, expected] of [['a', 'one', 1], ['b', 'two', 1], ['c', 'three', 2]]) {
    if (id === 'c') await fs.rename(parent, `${parent}-previous`)
    store.set(id, record('/ws', { [id]: text }))
    await store.saving
    assert.equal(calls, expected)
    assert.deepEqual(JSON.parse(await readFile(statePath, 'utf8')), JSON.parse(JSON.stringify(store.serialize())))
  }
  const { baselines } = JSON.parse(await readFile(statePath, 'utf8'))
  assert.deepEqual(Object.keys(baselines), ['a', 'b', 'c'])
  assert.deepEqual(Object.values(baselines).map(({ entries }, i) => entries['abc'[i]][1]), [3, 3, 5])
})

for (const code of ['EACCES', 'EEXIST']) test(`temporary write failure ${code} is reported once without retrying`, async () => {
  const errors = [], attempts = [], removed = []
  const io = {
    async writeFile(path) { attempts.push(path); throw Object.assign(new Error(code), { code }) },
    async unlink(path) { removed.push(path) }, async mkdir() {},
  }
  const store = new WorkspaceBaselineStore(io, { onError: error => errors.push(error.code) })
  store.statePath = 'fixture-only'
  store.set('m', record('/ws', { a: 'x' }))
  await store.close()
  assert.equal(attempts.length, 1)
  if (code === 'EEXIST') assert.deepEqual(removed, [], 'preserve the other writer’s file')
  assert.deepEqual(errors, [code])
})
