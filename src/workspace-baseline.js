/**
 * Workspace baseline manifests for message recall.
 *
 * The file-tool hooks in `file-snapshots.js` only see writes made through DeepSeek
 * Harness file tools. Files created by shell commands, the design workbench
 * (`use_icons`, `preview_page`, `save_frame`, …) or arbitrary scripts never fire
 * those events, so their bytes are never captured and recall cannot undo them.
 *
 * This module closes the "created file" half of that gap without hooking each
 * producer: at the start of a turn we scan the workspace into a lightweight
 * manifest (`path -> { mtimeMs, size }`), and at recall we diff it against the
 * current tree. Anything that appeared during the message and was not already
 * tracked is treated as "absent before the message", so recall unlinks it. Empty
 * directories the message introduced are pruned afterwards.
 *
 * Only `created` files are handled here; an in-place edit made outside the file
 * tools has no pre-image to restore, so the caller only warns about those.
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
 * @returns {Promise<{ entries: Map<string, { mtimeMs: number, size: number }>, dirs: Set<string>, truncated: boolean }>}
 */
export async function scanManifest(root, options = {}, io = nodeFs) {
  const ignore = Array.isArray(options.ignore) ? options.ignore : []
  const maxFiles = Number.isSafeInteger(options.maxFiles) && options.maxFiles > 0 ? options.maxFiles : 20000
  const entries = new Map()
  const dirs = new Set()
  let truncated = false

  const walk = async (dir) => {
    let list
    try {
      list = await io.readdir(dir, { withFileTypes: true })
    } catch {
      return // unreadable directory: skip, never fail the whole scan
    }
    for (const dirent of list) {
      if (truncated) return
      if (dirent.isSymbolicLink()) continue
      const full = join(dir, dirent.name)
      const rel = relative(root, full)
      if (isIgnored(rel, dirent.name, ignore)) continue
      if (dirent.isDirectory()) {
        dirs.add(rel)
        await walk(full)
      } else if (dirent.isFile()) {
        if (entries.size >= maxFiles) { truncated = true; return }
        try {
          const stat = await io.stat(full)
          entries.set(rel, { mtimeMs: stat.mtimeMs, size: stat.size })
        } catch {
          // file vanished between readdir and stat: ignore
        }
      }
    }
  }

  await walk(root)
  return { entries, dirs, truncated }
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
  const out = new Set([root])
  for (const rel of baseline.dirs) out.add(join(root, rel))
  for (const rel of baseline.entries.keys()) out.add(join(root, dirname(rel)))
  return out
}

/** True when `child` is strictly inside directory `parent`. */
function isStrictlyInside(parent, child) {
  const rel = relative(parent, child)
  return rel !== '' && !rel.startsWith('..') && !isAbsolute(rel)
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
