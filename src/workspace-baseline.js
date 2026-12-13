/**
 * Workspace baseline manifests for message recall.
 *
 * Record paths, sizes and modification times for changes outside the file tools.
 * The Host compares complete scans, restores small edits and deletions from
 * in-memory pre-images when available, and prunes newly empty directories.
 */
import { promises as nodeFs } from 'node:fs'
import { dirname, isAbsolute, join, relative, sep } from 'node:path'

/**
 * True when a workspace entry should be skipped. `ignore` entries match a
 * basename (`node_modules`), the whole relative path, or a path prefix.
 * @param {string} rel POSIX- or platform-relative path from the workspace root.
 * @param {string} name Basename of the entry.
 * @param {readonly string[]} ignore
 */
export function isIgnored(rel, name, ignore) {
  for (const entry of ignore) {
    if (!entry) continue
    if (name === entry || rel === entry || rel.startsWith(entry + sep)) return true
  }
  return false
}

/**
 * Walk `root` and record every regular file's size and mtime, plus every
 * directory (so pre-existing empty directories are never pruned as "created").
 * Symbolic links are skipped to avoid cycles. The scan stops at `maxFiles`
 * entries and reports `truncated`, in which case the caller should treat the
 * baseline as unavailable rather than half-formed.
 *
 * @param {string} root Absolute workspace root.
 * @param {{ ignore?: readonly string[], maxFiles?: number }} [options]
 * @param {Pick<typeof nodeFs, 'readdir' | 'stat'>} [io] Injectable for tests.
 * @returns {Promise<{ entries: Map<string, { mtimeMs: number, size: number }>, dirs: Set<string>, truncated: boolean, incomplete?: boolean }>}
 */
export async function scanManifest(root, options = {}, io = nodeFs) {
  const ignore = Array.isArray(options.ignore) ? options.ignore : []
  const maxFiles = Number.isSafeInteger(options.maxFiles) && options.maxFiles > 0 ? options.maxFiles : 20000
  const entries = new Map()
  const dirs = new Set()
  let truncated = false

  // Issue bounded groups of stats, but insert in traversal order. That order
  // also decides which files fit the in-memory content budget.
  const batch = []
  let incomplete = false
  async function flush() {
    const stats = await Promise.all(batch.map(async rel => {
      try { return await io.stat(join(root, rel)) } catch { incomplete = true }
    }))
    for (const [i, stat] of stats.entries()) {
      if (stat) entries.set(batch[i], { mtimeMs: stat.mtimeMs, size: stat.size })
    }
    batch.length = 0
  }
  async function walk(prefix) {
    let list
    try {
      list = await io.readdir(prefix ? join(root, prefix) : root, { withFileTypes: true })
    } catch {
      incomplete = true
      return
    }
    for (const dirent of list) {
      if (truncated) return
      if (dirent.isSymbolicLink()) continue
      const rel = prefix ? join(prefix, dirent.name) : dirent.name
      if (isIgnored(rel, dirent.name, ignore)) continue
      if (dirent.isDirectory()) {
        dirs.add(rel)
        await walk(rel)
      } else if (dirent.isFile()) {
        if (entries.size >= maxFiles) { truncated = true; return }
        batch.push(rel)
        if (batch.length === 16 || entries.size + batch.length === maxFiles) await flush()
      }
    }
  }

  await walk('')
  if (batch.length) await flush()
  // Missing metadata cannot prove that a file did not exist at turn start.
  return { entries, dirs, truncated, ...(incomplete && { incomplete }) }
}

/**
 * Classify the difference between two manifests. `created` are paths absent
 * from `before`; `modified` changed size or mtime; `deleted` are gone now.
 * @param {Map<string, { mtimeMs: number, size: number }>} before
 * @param {Map<string, { mtimeMs: number, size: number }>} after
 * @returns {{ created: string[], modified: string[], deleted: string[] }}
 */
export function diffManifest(before, after) {
  const created = []
  const modified = []
  const deleted = []
  for (const [path, entry] of after) {
    const previous = before.get(path)
    if (previous === undefined) created.push(path)
    else if (previous.size !== entry.size || previous.mtimeMs !== entry.mtimeMs) modified.push(path)
  }
  for (const path of before.keys()) {
    if (!after.has(path)) deleted.push(path)
  }
  return { created, modified, deleted }
}

/**
 * Absolute directory paths that already existed when the baseline was taken:
 * the root plus the root of every recorded file and directory.
 * @param {string} root
 * @param {{ entries: Map<string, unknown>, dirs: Set<string> }} baseline
 * @returns {Set<string>}
 */
export function existingDirs(root, baseline) {
  // Older manifests may omit directories. Resolve each distinct parent only once.
  const names = new Set(baseline.dirs)
  for (const rel of baseline.entries.keys()) names.add(dirname(rel))
  const out = new Set([root])
  for (const rel of names) out.add(join(root, rel))
  return out
}

/** True when `child` is strictly inside directory `parent`. */
export function isStrictlyInside(parent, child) {
  const rel = relative(parent, child)
  return rel !== '' && rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel)
}

/**
 * Remove `startAbs` and its ancestors up to (but not including) `stopAbs` while
 * they are empty and did not exist in the baseline. Stops on the first
 * non-empty/existing directory so pre-existing trees are never touched.
 * @param {string} startAbs Directory to start from (exclusive of stopAbs).
 * @param {string} stopAbs Workspace root; never removed.
 * @param {Set<string>} existedDirs Directories present in the baseline.
 * @param {Pick<typeof nodeFs, 'rmdir'>} [io]
 */
export async function pruneEmptyDirsUpTo(startAbs, stopAbs, existedDirs, io = nodeFs) {
  let dir = startAbs
  while (dir && dir !== stopAbs && isStrictlyInside(stopAbs, dir)) {
    if (existedDirs.has(dir)) return
    try {
      await io.rmdir(dir)
    } catch (error) {
      const code = error?.code
      if (code === 'ENOTEMPTY' || code === 'ENOENT' || code === 'EEXIST') return
      throw error
    }
    dir = dirname(dir)
  }
}
