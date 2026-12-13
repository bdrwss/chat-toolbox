/**
 * Differential test for the recall/undo state machine.
 *
 * The targeted tests cover the cases their authors thought of. This one drives
 * capture, creation markers, shell deletions and recalls through a seeded random
 * sequence and keeps an independent ledger of what every message should hold, so
 * a combination nobody wrote a test for still fails with the seed to reproduce it.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, unlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { FileSnapshotStore } from '../src/file-snapshots.js'

async function readDisk(path) {
  try {
    return await readFile(path, 'utf8')
  } catch (error) {
    if (error?.code === 'ENOENT') return null
    throw error
  }
}

/** Deterministic generator: a failure names the seed that reproduces the sequence. */
function generator(seed) {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let value = Math.imul(state ^ (state >>> 15), state | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

async function runSeed(seed, dir) {
  const random = generator(seed)
  const pick = list => list[Math.floor(random() * list.length)]
  const where = `seed ${String(seed)}`
  const paths = ['a', 'b', 'c', 'd'].map(name => join(dir, `${name}.txt`))
  let clock = 1
  const store = new FileSnapshotStore(undefined, { statePath: join(dir, 'state.json'), now: () => clock++ })
  // messageId -> Map<path, content | null>; null means "absent before this message".
  const ledger = new Map()
  const messages = []
  let active
  let content = 0
  let turns = 0
  const seeds = []

  // Message ids are unique: a real turn never reuses the id of a recalled one,
  // and the store deliberately keeps an existing record for a resumed message.
  const newTurn = () => {
    const id = `m${String(++turns)}`
    messages.push(id)
    ledger.set(id, new Map())
    active = id
    store.setActiveMessage('s', id)
  }
  const mark = (path, value) => {
    if (active === undefined) return false
    const entries = ledger.get(active)
    if (entries.has(path)) return false
    entries.set(path, value)
    return true
  }
  const write = async path => {
    await writeFile(path, `value ${String(++content)}`)
  }

  newTurn()
  for (let phase = 0; phase < 4; phase += 1) {
    for (let step = 0; step < 8; step += 1) {
      if (messages.length === 0) newTurn()
      const roll = random()
      if (roll < 0.16) {
        newTurn()
        continue
      }
      const path = pick(paths)
      const before = await readDisk(path)
      if (roll < 0.46) {
        // A file tool edits an existing file: the original is captured first.
        if (before === null) continue
        const recorded = mark(path, before)
        assert.equal(await store.capture('s', path), recorded, `${where}: capture result`)
        await write(path)
      } else if (roll < 0.64) {
        // A file tool creates a new file: mark it absent before the write.
        if (before !== null) continue
        const recorded = mark(path, null)
        assert.equal(store.addCreated(active, [path]), recorded ? 1 : 0, `${where}: created marker`)
        await write(path)
      } else if (roll < 0.84) {
        // A shell command deletes the file outside the file tools.
        if (before === null) continue
        await unlink(path)
      } else if (roll < 0.93) {
        // A baseline pre-image captured outside the file tools must stay in memory.
        const preImage = `SEED-PREIMAGE-${String(seeds.length)}`
        const recorded = mark(path, preImage)
        assert.equal(store.addOriginal(active, path, Buffer.from(preImage)), recorded, `${where}: pre-image`)
        if (recorded) seeds.push(preImage)
      } else {
        // An untracked write the store never sees.
        await write(path)
      }
      assert.equal(store.serializeText(), JSON.stringify(store.serialize()), `${where}: state text`)
      for (const preImage of seeds) {
        assert.equal(store.serializeText().includes(Buffer.from(preImage).toString('base64')), false,
          `${where}: a memory-only pre-image reached the document`)
      }
    }

    if (messages.length === 0) continue
    // Recall a suffix of the conversation, oldest original winning per file.
    const start = Math.floor(random() * messages.length)
    const ids = messages.slice(start)
    const plan = new Map()
    for (let index = ids.length - 1; index >= 0; index -= 1) {
      for (const [path, value] of ledger.get(ids[index])) plan.set(path, value)
    }
    const preRecall = new Map()
    for (const path of plan.keys()) preRecall.set(path, await readDisk(path))
    const result = await store.restore(ids, `undo-${String(phase)}`)
    assert.deepEqual(result.failed, [], `${where}: restore failures`)
    for (const [path, value] of plan) assert.equal(await readDisk(path), value, `${where}: recalled ${path}`)
    assert.equal(result.redo.size, plan.size, `${where}: undo entry count`)
    for (const [path, value] of preRecall) {
      const entry = result.redo.get(path)
      if (value === null) assert.equal(entry, null, `${where}: undo of an absent ${path}`)
      else assert.equal(entry?.toString('utf8'), value, `${where}: undo of ${path}`)
    }
    // A recalled message is gone, including the turn that was still running.
    messages.splice(start)
    for (const id of ids) ledger.delete(id)
    active = undefined
    // Undo writes the pre-recall state back, then clears the entry.
    assert.deepEqual(await store.reapply(result.redo), [], `${where}: undo failures`)
    for (const [path, value] of preRecall) assert.equal(await readDisk(path), value, `${where}: undone ${path}`)
    await store.clearRedo(`undo-${String(phase)}`)
  }

  // The document on disk must load back into the same document.
  await store.save()
  const reloaded = new FileSnapshotStore(undefined, { statePath: join(dir, 'state.json') })
  assert.equal(reloaded.serializeText(), store.serializeText(), `${where}: reloaded state`)
  for (const preImage of seeds) {
    assert.equal(reloaded.serializeText().includes(Buffer.from(preImage).toString('base64')), false,
      `${where}: a memory-only pre-image was persisted`)
  }
  await reloaded.close()
  await store.close()
}

test('random capture, recall and undo sequences agree with an independent model', async t => {
  for (const seed of [3, 11, 29, 47, 83, 101, 149, 211, 307, 401, 503, 601]) {
    const dir = await mkdtemp(join(tmpdir(), 'mr-recall-model-'))
    t.after(() => rm(dir, { recursive: true, force: true }))
    await runSeed(seed, dir)
  }
})
