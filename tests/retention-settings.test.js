import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeRetention, parseIntegerSetting, RETENTION_DEFAULTS } from '../src/retention-settings.js'
import { FileSnapshotStore } from '../src/file-snapshots.js'

test('normalizeRetention falls back per field for invalid values', () => {
  const { settings, issues } = normalizeRetention({ maxMessages: -3, maxRedo: '7', maxAgeDays: 1.5, pruneOnLimit: 'yes', persist: false, pruneIntervalMinutes: { get: () => 30 } })
  assert.equal(settings.maxMessages, RETENTION_DEFAULTS.maxMessages)
  assert.equal(settings.maxRedo, 7)
  assert.equal(settings.maxAgeDays, 0)
  assert.equal(settings.pruneOnLimit, true)
  assert.equal(settings.persist, false)
  assert.equal(settings.pruneIntervalMinutes, 30)
  assert.equal(issues.length, 3)
  assert.deepEqual(normalizeRetention(undefined).settings, RETENTION_DEFAULTS)
})

test('parseIntegerSetting enforces integer and range', () => {
  assert.deepEqual(parseIntegerSetting('maxRedo', '0'), { ok: false, error: 'outOfRange' })
  assert.deepEqual(parseIntegerSetting('maxRedo', 'abc'), { ok: false, error: 'notInteger' })
  assert.deepEqual(parseIntegerSetting('maxAgeDays', ' 0 '), { ok: true, value: 0 })
  for (const raw of [true, false, ['3'], Symbol('invalid'), { valueOf: () => 1 }, '  ']) {
    assert.deepEqual(parseIntegerSetting('maxAgeDays', raw), { ok: false, error: 'notInteger' })
  }
})

test('configure lowers limits and prunes immediately when pruneOnLimit is on', () => {
  const store = new FileSnapshotStore()
  for (const id of ['m1', 'm2', 'm3', 'm4']) store.setActiveMessage('s', id)
  store.configure({ maxMessages: 2 })
  assert.deepEqual([...store.byMessage.keys()], ['m3', 'm4'])
})

test('pruneOnLimit off defers cleanup to an explicit pass', async () => {
  const store = new FileSnapshotStore(undefined, { maxMessages: 1, pruneOnLimit: false })
  store.setActiveMessage('s', 'm1')
  store.setActiveMessage('s', 'm2')
  assert.equal(store.byMessage.size, 2)
  assert.equal(await store.cleanup(), 1)
  assert.deepEqual([...store.byMessage.keys()], ['m2'])
})

test('maxAgeDays removes old snapshots and redo but keeps the running message', async () => {
  let now = 0
  const store = new FileSnapshotStore(undefined, { maxAgeDays: 1, now: () => now })
  store.setActiveMessage('a', 'old')
  store.setActiveMessage('b', 'running')
  await store.setRedo('r', new Map([['x', null]]))
  store.activeMessage.delete('a')
  now = 2 * 86400000
  await store.cleanup()
  assert.deepEqual([...store.byMessage.keys()], ['running'])
  assert.equal(store.redoBySession.size, 0)
})

test('startup cleanup and persist toggle', async () => {
  const { mkdtemp, rm, access } = await import('node:fs/promises')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const dir = await mkdtemp(join(tmpdir(), 'mr-ret-'))
  try {
    const statePath = join(dir, 's.json')
    let store = new FileSnapshotStore(undefined, { statePath })
    for (const id of ['m1', 'm2', 'm3']) store.setActiveMessage('s', id)
    store.activeMessage.clear()
    await store.save()
    store = new FileSnapshotStore(undefined, { statePath, maxMessages: 1, pruneOnStartup: false })
    assert.equal(store.byMessage.size, 3)
    store = new FileSnapshotStore(undefined, { statePath, maxMessages: 1, pruneOnStartup: true })
    assert.deepEqual([...store.byMessage.keys()], ['m3'])
    store.configure({ maxMessages: 1, persist: false })
    await store.saving
    await assert.rejects(access(statePath))
    store = new FileSnapshotStore(undefined, { statePath, persist: false })
    assert.equal(store.byMessage.size, 0)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
