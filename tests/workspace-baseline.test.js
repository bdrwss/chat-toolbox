import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, rm, writeFile, unlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { scanManifest, diffManifest, existingDirs, pruneEmptyDirsUpTo, isIgnored } from '../src/workspace-baseline.js'

async function tempDir() {
  return mkdtemp(join(tmpdir(), 'wb-'))
}

test('isIgnored matches basenames, whole paths, and prefixes', () => {
  assert.equal(isIgnored(join('node_modules', 'x.js'), 'x.js', ['node_modules']), true)
  assert.equal(isIgnored(join('src', 'game', 'x.js'), 'x.js', ['node_modules']), false)
  assert.equal(isIgnored('build', 'build', ['build']), true)
  assert.equal(isIgnored(join('a', 'b', 'c.js'), 'c.js', [join('a', 'b')]), true)
  assert.equal(isIgnored('', 'file.txt', ['']), false)
})

test('scanManifest records files and dirs while skipping ignored trees', async () => {
  const dir = await tempDir()
  try {
    await mkdir(join(dir, 'src'))
    await mkdir(join(dir, 'node_modules', 'pkg'), { recursive: true })
    await writeFile(join(dir, 'index.html'), 'hi')
    await writeFile(join(dir, 'src', 'app.js'), 'x')
    await writeFile(join(dir, 'node_modules', 'pkg', 'index.js'), 'dep')
    const manifest = await scanManifest(dir, { ignore: ['node_modules'] })
    assert.equal(manifest.truncated, false)
    assert.deepEqual([...manifest.entries.keys()].sort(), ['index.html', join('src', 'app.js')].sort())
    assert.ok(manifest.dirs.has('src'))
    assert.ok(![...manifest.dirs].some(d => d.startsWith('node_modules')))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('scanManifest reports truncation at maxFiles', async () => {
  const dir = await tempDir()
  try {
    for (let i = 0; i < 5; i += 1) await writeFile(join(dir, `f${i}.txt`), 'x')
    const manifest = await scanManifest(dir, { maxFiles: 2 })
    assert.equal(manifest.truncated, true)
    assert.ok(manifest.entries.size <= 2)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('scanManifest bounds concurrent reads and preserves order despite late or missing stats', async () => {
  const names = Array.from({ length: 40 }, (_, i) => `file-${i}`)
  let active = 0
  let peak = 0
  const manifest = await scanManifest('root', { maxFiles: 32 }, {
    async readdir() {
      return names.map(name => ({ name, isSymbolicLink: () => false, isDirectory: () => false, isFile: () => true }))
    },
    async stat(path) {
      peak = Math.max(peak, ++active)
      if (path.endsWith('-0')) await new Promise(resolve => setImmediate(resolve))
      active--
      if (path.endsWith('-4')) throw new Error('unreadable')
      return { size: 1, mtimeMs: 1 }
    },
  })
  assert.ok(peak > 1 && peak <= 16)
  assert.equal(manifest.truncated, true)
  assert.equal(manifest.incomplete, true)
  assert.deepEqual([...manifest.entries.keys()], names.filter(name => name !== 'file-4').slice(0, 32))
})

test('diffManifest classifies created, modified, and deleted paths', async () => {
  const dir = await tempDir()
  try {
    await writeFile(join(dir, 'keep.txt'), 'a')
    await writeFile(join(dir, 'gone.txt'), 'b')
    const before = (await scanManifest(dir)).entries
    await writeFile(join(dir, 'keep.txt'), 'changed-len')
    await unlink(join(dir, 'gone.txt'))
    await writeFile(join(dir, 'new.png'), 'png')
    const after = (await scanManifest(dir)).entries
    const diff = diffManifest(before, after)
    assert.deepEqual(diff.created, ['new.png'])
    assert.deepEqual(diff.modified, ['keep.txt'])
    assert.deepEqual(diff.deleted, ['gone.txt'])
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('existingDirs names the root and every pre-existing directory', async () => {
  const dir = await tempDir()
  try {
    await mkdir(join(dir, 'src', 'deep'), { recursive: true })
    await writeFile(join(dir, 'src', 'deep', 'f.js'), 'x')
    const baseline = await scanManifest(dir)
    const dirs = existingDirs(dir, baseline)
    assert.ok(dirs.has(dir))
    assert.ok(dirs.has(join(dir, 'src')))
    assert.ok(dirs.has(join(dir, 'src', 'deep')))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('pruneEmptyDirsUpTo removes new empty dirs but keeps existing or non-empty ones', async () => {
  const dir = await tempDir()
  try {
    await mkdir(join(dir, 'existingEmpty'))
    await mkdir(join(dir, 'keep', 'sub'), { recursive: true })
    await writeFile(join(dir, 'keep', 'sub', 'f.txt'), 'x')
    // Baseline taken before the "created" directory exists.
    const baseline = await scanManifest(dir)
    const existed = existingDirs(dir, baseline)

    // A directory the message created, now emptied: should be pruned.
    await mkdir(join(dir, 'newdir'))
    await writeFile(join(dir, 'newdir', 'a.txt'), 'a')
    await unlink(join(dir, 'newdir', 'a.txt'))
    await pruneEmptyDirsUpTo(join(dir, 'newdir'), dir, existed)
    const { existsSync } = await import('node:fs')
    assert.equal(existsSync(join(dir, 'newdir')), false)

    // Pre-existing empty dir: must survive.
    await pruneEmptyDirsUpTo(join(dir, 'existingEmpty'), dir, existed)
    assert.equal(existsSync(join(dir, 'existingEmpty')), true)

    // Non-empty dir: must survive.
    await pruneEmptyDirsUpTo(join(dir, 'keep', 'sub'), dir, existed)
    assert.equal(existsSync(join(dir, 'keep', 'sub')), true)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
