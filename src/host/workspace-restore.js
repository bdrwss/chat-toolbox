/** Turn-start manifests and file restoration, independent of the RPC layer. */
import { dirname, join, relative } from 'node:path'
import { open } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { diffManifest, existingDirs, pruneEmptyDirsUpTo, scanManifest } from '../workspace-baseline.js'
import { capturedManifest, mayHaveSkipped } from '../workspace-baseline-store.js'
import { isRecallableUserMessage } from '../recall-plan.js'

/**
 * Directory names the workspace baseline never walks. They are large, generated, or
 * version-control internals, and none of them is a place a recalled message should
 * clean up. Matching is by basename or relative-path prefix (see workspace-baseline.js).
 *
 * `__pycache__` is deliberately NOT ignored: Python writes it as a side effect of the
 * turn (e.g. a `pip --target .pdflibs` + import), so ignoring it would leave the
 * bytecode behind and keep the created directory non-empty (and therefore unpruned).
 */
const WORKSPACE_SCAN_IGNORES = Object.freeze([
  'node_modules', '.git', '.hg', '.svn', 'dist', 'build', 'out', '.next', '.turbo',
  '.cache', '.tmp', '.venv', 'venv', '.dsh',
])
/**
 * Upper bound on files per baseline scan. A workspace that exceeds it is skipped
 * for that turn (the baseline is treated as unavailable) rather than risking a slow
 * scan; recall then falls back to file-tool snapshots only, exactly like today.
 */
const WORKSPACE_SCAN_MAX_FILES = 20000
/** Largest single file whose original bytes are kept for content-level restore. */
const BASELINE_CONTENT_MAX_FILE_BYTES = 128 * 1024
/** Per-message ceiling on the bytes kept for content-level restore. */
const BASELINE_CONTENT_MAX_MESSAGE_BYTES = 4 * 1024 * 1024
/** Binary/media extensions whose bytes are never kept for content-level restore. */
const BASELINE_CONTENT_SKIP_EXT = new Set([
  '.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp', '.ico', '.pdf', '.zip', '.gz', '.tgz',
  '.tar', '.7z', '.rar', '.mp3', '.mp4', '.mov', '.wav', '.woff', '.woff2', '.ttf', '.otf',
  '.eot', '.wasm', '.exe', '.dll', '.so', '.dylib', '.node', '.bin', '.class', '.jar',
  '.pyc', '.pyo',
])

const options = { ignore: WORKSPACE_SCAN_IGNORES, maxFiles: WORKSPACE_SCAN_MAX_FILES }

// A file may grow, shrink, or change between the scan and the first read.
// Keep the saved bytes consistent with the manifest and cap allocation up front.
async function readPreimage(path, { size, mtimeMs }) {
  const file = await open(path, 'r')
  try {
    const buffer = Buffer.alloc(size)
    let offset = 0
    while (offset < size) {
      const { bytesRead } = await file.read({ buffer, offset, length: size - offset, position: offset })
      if (!bytesRead) return null
      offset += bytesRead
    }
    const after = await file.stat()
    return after.size === size && after.mtimeMs === mtimeMs ? buffer : null
  } finally { await file.close() }
}

/** Read a bounded window at a time and charge the budget in manifest order. */
async function captureContent(root, entries) {
  const content = new Map()
  let remaining = BASELINE_CONTENT_MAX_MESSAGE_BYTES
  const batch = []
  async function readBatch() {
    const buffers = await Promise.all(batch.map(rel => readPreimage(join(root, rel), entries.get(rel)).catch(() => null)))
    for (const [index, bytes] of buffers.entries()) {
      if (!bytes || bytes.length > remaining) continue
      content.set(batch[index], bytes)
      remaining -= bytes.length
    }
    batch.length = 0
  }
  for (const [rel, info] of entries) {
    if (info.size > BASELINE_CONTENT_MAX_FILE_BYTES || info.size > remaining) continue
    const dot = rel.lastIndexOf('.')
    if (dot >= 0 && BASELINE_CONTENT_SKIP_EXT.has(rel.slice(dot).toLowerCase())) continue
    batch.push(rel)
    if (batch.length === 8) await readBatch()
    if (!remaining) break
  }
  if (batch.length) await readBatch()
  return content
}

export async function captureBaseline(root, startedAt) {
  const { entries, dirs, truncated, incomplete } = await scanManifest(root, options)
  if (truncated || incomplete) return undefined
  return capturedManifest(root, startedAt, entries, dirs, await captureContent(root, entries))
}

/** Compare the current tree to the first complete manifest for each root. */
async function collectChanges(ids, { snapshots, baselines }, warn, signal) {
  const scans = new Map()
  // A diff belongs to this recall only. Undo puts back the exact tool records,
  // so the next recall can rescan created files and prune their directories.
  const additions = new Map()
  const createdFiles = new Map()
  const untrackedModified = new Set()
  const untrackedDeleted = new Set()
  const removedBaselines = []
  for (const id of ids) {
    // The first manifest can disprove a tool's later observation of a missing file.
    const pending = snapshots.byMessage.get(id)?.baselineScan
    if (pending && !baselines.get(id)) await pending
    signal?.throwIfAborted()
    const before = baselines.get(id)
    if (!before) continue
    removedBaselines.push({ id, record: before })
    const { root, startedAt, content } = before
    if (scans.has(root)) continue
    const snapshot = snapshots.byMessage.get(id)
    scans.set(root, { before, order: snapshot?.order ?? -Infinity })
    try {
      const after = await scanManifest(root, options)
      if (after.truncated || after.incomplete) continue
      const { created, modified, deleted } = diffManifest(before.entries, after.entries)
      const extra = new Map()
      if (snapshot) additions.set(snapshot, extra)
      const tracked = new Set()
      for (const path of snapshot?.files.keys() ?? []) tracked.add(relative(root, path))
      for (const [paths, missing] of [[modified, untrackedModified], [deleted, untrackedDeleted]]) {
        for (const rel of paths) {
          if (tracked.has(rel)) continue
          const path = join(root, rel)
          const bytes = content?.get(rel)
          if (snapshot && bytes !== undefined) extra.set(path, bytes)
          else missing.add(path)
        }
      }
      // Ignore an old file that the initial scan might have missed. Keep 2s
      // of slack for coarse filesystem clocks, as in the original guard.
      const threshold = (Number.isFinite(startedAt) ? startedAt : 0) - 2000
      let existed
      for (const rel of created) {
        if (tracked.has(rel) || after.entries.get(rel).mtimeMs < threshold) continue
        const abs = join(root, rel)
        if (mayHaveSkipped(before, rel)) { untrackedModified.add(abs); continue }
        if (!snapshot || createdFiles.has(abs)) continue
        extra.set(abs, null)
        existed ??= existingDirs(root, before)
        createdFiles.set(abs, { root, existed })
      }
    } catch (error) {
      warn('diff', error)
    }
  }
  // A shell command may have deleted the file before the first tool touched it,
  // even in the same turn. Trust the earlier bytes or leave the path alone.
  function resolveAbsence(path, order) {
    for (const [root, first] of scans) {
      if (order < first.order) continue
      const rel = relative(root, path)
      if (!first.before.entries.has(rel) && !mayHaveSkipped(first.before, rel)) continue
      const bytes = first.before.content?.get(rel)
      if (bytes !== undefined) return bytes
      if (existsSync(path)) untrackedModified.add(path)
      else untrackedDeleted.add(path)
      return undefined
    }
    return null
  }
  return { createdFiles, untrackedModified, untrackedDeleted, removedBaselines, additions, resolveAbsence, signal, changesOnly: true }
}

export async function restoreWorkspace(stores, events, targetSeq, undoSessionId, warn, signal) {
  const ids = []
  for (let i = targetSeq; i < events.length; i++) {
    const event = events[i]
    if (isRecallableUserMessage(event) && event.data?.id !== undefined) ids.push(String(event.data.id))
  }
  const changes = await collectChanges(ids, stores, warn, signal)
  const { createdFiles, untrackedModified, untrackedDeleted, removedBaselines } = changes
  const { restored, failed, redo } = await stores.snapshots.restore(ids, undoSessionId, changes)
  for (const { id, record } of removedBaselines) {
    // After a partial write the retry holds only the failed paths. Replaying
    // the entire baseline would overwrite later edits to successful paths.
    if (stores.baselines.get(id) === record && (restored.length || redo.size || !stores.snapshots.byMessage.has(id))) stores.baselines.delete(id)
  }
  const remainingCreated = []
  const pruned = new Set()
  for (const [abs, { root, existed }] of createdFiles) {
    if (existsSync(abs)) { remainingCreated.push(abs); continue }
    const dir = dirname(abs)
    if (existed.has(dir) || pruned.has(dir)) continue
    pruned.add(dir)
    try { await pruneEmptyDirsUpTo(dir, root, existed) } catch (error) { warn('pruning', error) }
  }
  // A later turn can list an untracked edit to a file already restored by
  // an earlier one. Report only residues the user still needs to handle.
  for (const path of restored) {
    untrackedModified.delete(path)
    untrackedDeleted.delete(path)
  }
  if (untrackedModified.size + untrackedDeleted.size) warn('restore', `no pre-image for ${[...untrackedModified, ...untrackedDeleted].join(', ')}`)
  for (const item of failed) {
    warn('restore', item)
    if (createdFiles.has(item.path)) continue
    if (item.absent) untrackedDeleted.add(item.path)
    else if (!untrackedDeleted.has(item.path)) untrackedModified.add(item.path)
  }
  return {
    restored, failed, redo, baselines: removedBaselines,
    cleanedCount: createdFiles.size - remainingCreated.length,
    untracked: { created: remainingCreated, modified: [...untrackedModified], deleted: [...untrackedDeleted] },
  }
}
