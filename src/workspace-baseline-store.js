/**
 * Persisted workspace baselines for message recall.
 *
 * A baseline is the lightweight manifest captured at the start of a turn (see
 * `workspace-baseline.js`): file paths with size/mtime plus the directories that
 * existed. It lets recall tell files *created* during a message (to delete them)
 * apart from files that already existed.
 *
 * This store keeps those manifests across plugin reloads and DSH restarts so the
 * created-file cleanup still works for messages from an earlier process. Only the
 * manifest is persisted — never file contents — so the state file stays small and
 * carries no file bytes. In-process content pre-images (for optional content-level
 * restore) live on the record as `content`, memory only, and are dropped on load.
 */
import { promises as nodeFs, readFileSync } from 'node:fs'
import { dirname } from 'node:path'

export class WorkspaceBaselineStore {
  /**
   * @param io fs/promises-compatible implementation (injectable for tests).
   * @param options `{ statePath?, persist?, now?, maxMessages?, maxContentMessages? }`
   */
  constructor(io = nodeFs, options = {}) {
    this.io = io
    this.statePath = typeof options.statePath === 'string' && options.statePath !== '' ? options.statePath : undefined
    this.persistEnabled = options.persist !== false
    this.now = typeof options.now === 'function' ? options.now : () => Date.now()
    this.maxMessages = Number.isSafeInteger(options.maxMessages) && options.maxMessages > 0 ? options.maxMessages : 40
    // Older messages keep their manifest but drop their (memory-only) content pre-images
    // so a long session cannot accumulate unbounded file copies in memory.
    this.maxContentMessages = Number.isSafeInteger(options.maxContentMessages) && options.maxContentMessages >= 0
      ? options.maxContentMessages
      : 6
    /** messageId -> { root, startedAt, entries: Map<rel,{mtimeMs,size}>, dirs: Set<rel>, content: Map<rel,Buffer> } */
    this.map = new Map()
    this.saving = Promise.resolve()
    this.load()
  }

  get persisting() { return this.statePath !== undefined && this.persistEnabled }

  get(messageId) { return this.map.get(messageId) }

  /** Store (and persist) the baseline for one message, then prune old ones. */
  set(messageId, record) {
    this.map.set(messageId, record)
    this.prune()
    void this.save()
  }

  delete(messageId) {
    if (this.map.delete(messageId)) void this.save()
  }

  /** Drop the oldest baselines past `maxMessages` and trim memory-only content. */
  prune() {
    while (this.map.size > this.maxMessages) this.map.delete(this.map.keys().next().value)
    if (this.maxContentMessages <= 0) {
      for (const record of this.map.values()) record.content = new Map()
      return
    }
    const records = [...this.map.values()]
    let kept = 0
    for (let i = records.length - 1; i >= 0; i -= 1) {
      const record = records[i]
      if (!(record.content instanceof Map) || record.content.size === 0) continue
      kept += 1
      if (kept > this.maxContentMessages) record.content = new Map()
    }
  }

  /** Load persisted manifests synchronously; a missing or corrupt file starts empty. */
  load() {
    if (!this.persisting) return
    let data
    try {
      data = JSON.parse(readFileSync(this.statePath, 'utf8'))
    } catch {
      return
    }
    if (!data || typeof data !== 'object' || !data.baselines || typeof data.baselines !== 'object') return
    for (const [messageId, record] of Object.entries(data.baselines)) {
      if (!record || typeof record !== 'object' || typeof record.root !== 'string') continue
      const entries = new Map()
      for (const [rel, pair] of Object.entries(record.entries ?? {})) {
        if (Array.isArray(pair) && Number.isFinite(pair[0]) && Number.isFinite(pair[1])) {
          entries.set(rel, { mtimeMs: pair[0], size: pair[1] })
        }
      }
      const dirs = new Set(Array.isArray(record.dirs) ? record.dirs.filter(d => typeof d === 'string') : [])
      const startedAt = Number.isFinite(record.startedAt) ? record.startedAt : this.now()
      // Content pre-images are intentionally never persisted; recall after a restart
      // still detects created files, but not in-place edits to existing ones.
      this.map.set(messageId, { root: record.root, startedAt, entries, dirs, content: new Map() })
    }
    this.prune()
  }

  /** Persist manifests atomically (temp file + rename). */
  save() {
    if (!this.persisting) return Promise.resolve()
    const run = async () => {
      if (!this.persisting) return
      const baselines = {}
      for (const [messageId, record] of this.map) {
        const entries = {}
        for (const [rel, value] of record.entries) entries[rel] = [value.mtimeMs, value.size]
        baselines[messageId] = { root: record.root, startedAt: record.startedAt, entries, dirs: [...record.dirs] }
      }
      const tmp = `${this.statePath}.tmp`
      await this.io.mkdir(dirname(this.statePath), { recursive: true })
      await this.io.writeFile(tmp, JSON.stringify({ version: 1, baselines }))
      await this.io.rename(tmp, this.statePath)
    }
    this.saving = this.saving.then(run, run).catch(() => {})
    return this.saving
  }
}
