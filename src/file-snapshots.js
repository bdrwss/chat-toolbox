/**
 * Per-message file snapshots for message recall.
 *
 * Before an agent's tool writes, edits, or deletes a file, the original bytes
 * (or "absent") are captured once per (message, file) and attributed to the
 * user message whose turn is currently running. Recalling a message replays
 * the snapshots of that message and every later removed message from newest
 * to oldest, so each file ends in the state it had before the earliest
 * recalled message touched it.
 *
 * When a `statePath` is given, snapshots and undo (redo) data are persisted to
 * that JSON file so recall and undo keep working after a plugin reload or a
 * DSH restart.
 */
import { promises as nodeFs, readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { normalizeRetention } from './retention-settings.js'

/** Read a file's bytes, or `null` when it does not exist. */
export async function readOriginal(path, io = nodeFs) {
  try {
    return await io.readFile(path)
  } catch (error) {
    if (error && (error.code === 'ENOENT' || error.code === 'ENOTDIR')) return null
    throw error
  }
}

/** Write `content` back to `path`, or delete `path` when `content` is `null`. */
export async function restoreContent(path, content, io = nodeFs) {
  if (content === null) {
    try {
      await io.unlink(path)
    } catch (error) {
      if (!error || error.code !== 'ENOENT') throw error
    }
    return
  }
  await io.mkdir(dirname(path), { recursive: true })
  await io.writeFile(path, content)
}

const encode = content => (content === null ? null : Buffer.from(content).toString('base64'))
const decode = value => (value === null ? null : Buffer.from(value, 'base64'))

function encodeFiles(files, skip) {
  const out = {}
  for (const [path, content] of files) {
    if (skip?.has(path)) continue
    if (content !== undefined) out[path] = encode(content)
  }
  return out
}

function decodeFiles(obj) {
  const files = new Map()
  for (const [path, value] of Object.entries(obj ?? {})) {
    if (value === null || typeof value === 'string') files.set(path, decode(value))
  }
  return files
}

export class FileSnapshotStore {
  /**
   * @param io fs/promises-compatible implementation (injectable for tests).
   * @param options `{ statePath?: string, legacyStatePath?: string }` — JSON file used to
   *   persist state across reloads, plus an optional pre-rename file to read once so earlier
   *   snapshots survive the plugin's rename.
   */
  constructor(io = nodeFs, options = {}) {
    this.io = io
    this.statePath = typeof options.statePath === 'string' && options.statePath !== '' ? options.statePath : undefined
    this.legacyStatePath = typeof options.legacyStatePath === 'string' && options.legacyStatePath !== ''
      ? options.legacyStatePath
      : undefined
    /** Clock, injectable for tests. */
    this.now = typeof options.now === 'function' ? options.now : () => Date.now()
    /** Retention settings; see `retention-settings.js`. Invalid values fall back to defaults. */
    this.settings = normalizeRetention(options).settings
    /** sessionId -> message id of the turn currently running. */
    this.activeMessage = new Map()
    /** messageId -> { order: number, createdAt: number, files: Map<path, Buffer|null> } */
    this.byMessage = new Map()
    /** replacement sessionId -> { createdAt: number, files: Map<path, Buffer|null> } holding pre-recall contents for undo. */
    this.redoBySession = new Map()
    this.counter = 0
    this.saving = Promise.resolve()
    this.load()
    if (this.settings.pruneOnStartup && this.prune()) this.save()
  }

  get maxMessages() { return this.settings.maxMessages }
  get maxRedo() { return this.settings.maxRedo }

  /** Persistence is active only with a state path and the `persist` setting on. */
  get persisting() { return this.statePath !== undefined && this.settings.persist }

  /**
   * Apply new retention settings at runtime. Returns the validation issues.
   * Turning persistence off deletes the state file; turning it on writes it.
   */
  configure(config) {
    const { settings, issues } = normalizeRetention(config)
    const wasPersisting = this.persisting
    this.settings = settings
    if (settings.pruneOnLimit) this.prune()
    if (this.persisting) this.save()
    else if (wasPersisting) this.deleteState()
    return issues
  }

  /** Remove the persisted state file (used when persistence is turned off). */
  deleteState() {
    if (this.statePath === undefined) return Promise.resolve()
    const path = this.statePath
    const run = async () => {
      for (const target of [path, `${path}.tmp`]) {
        try { await this.io.unlink(target) } catch (error) { if (!error || error.code !== 'ENOENT') throw error }
      }
    }
    this.saving = this.saving.then(run, run).catch(() => {})
    return this.saving
  }

  /** Load persisted state synchronously; a missing or corrupt file starts empty. */
  load() {
    if (!this.persisting) return
    let data
    let migrated = false
    try {
      data = JSON.parse(readFileSync(this.statePath, 'utf8'))
    } catch {
      // The current file is missing or unreadable: fall back to the pre-rename file once.
      data = this.readLegacyState()
      migrated = data !== undefined
    }
    if (data === undefined) return
    if (!data || typeof data !== 'object') return
    this.counter = Number.isFinite(data.counter) ? data.counter : 0
    for (const [sessionId, messageId] of Object.entries(data.activeMessage ?? {})) {
      if (typeof messageId === 'string') this.activeMessage.set(sessionId, messageId)
    }
    for (const [messageId, record] of Object.entries(data.byMessage ?? {})) {
      if (!record || typeof record !== 'object') continue
      const order = Number.isFinite(record.order) ? record.order : 0
      // State written before timestamps existed counts as created now, so age cleanup never wipes it at once.
      const createdAt = Number.isFinite(record.createdAt) ? record.createdAt : this.now()
      this.byMessage.set(messageId, { order, createdAt, files: decodeFiles(record.files), memoryOnly: new Set() })
      if (order > this.counter) this.counter = order
    }
    for (const [sessionId, entry] of Object.entries(data.redo ?? {})) {
      if (!entry || typeof entry !== 'object') continue
      // v1 stored the files map directly; v2 wraps it with a timestamp.
      const wrapped = entry.files !== undefined && typeof entry.files === 'object'
      const createdAt = wrapped && Number.isFinite(entry.createdAt) ? entry.createdAt : this.now()
      this.redoBySession.set(sessionId, { createdAt, files: decodeFiles(wrapped ? entry.files : entry) })
    }
    // Write the migrated state under the current path so the legacy file is read only once.
    if (migrated) void this.save()
  }

  /** Parse the pre-rename state file. Returns undefined when absent or unreadable. */
  readLegacyState() {
    if (this.legacyStatePath === undefined) return undefined
    try {
      return JSON.parse(readFileSync(this.legacyStatePath, 'utf8'))
    } catch {
      return undefined
    }
  }

  /** Persist the current state (serialized, atomic via temp file + rename). */
  save() {
    if (!this.persisting) return Promise.resolve()
    const run = async () => {
      if (!this.persisting) return
      const data = {
        version: 2,
        counter: this.counter,
        activeMessage: Object.fromEntries(this.activeMessage),
        byMessage: Object.fromEntries([...this.byMessage].map(([id, record]) => [
          id, { order: record.order, createdAt: record.createdAt, files: encodeFiles(record.files, record.memoryOnly) },
        ])),
        redo: Object.fromEntries([...this.redoBySession].map(([id, entry]) => [
          id, { createdAt: entry.createdAt, files: encodeFiles(entry.files) },
        ])),
      }
      const tmp = `${this.statePath}.tmp`
      await this.io.mkdir(dirname(this.statePath), { recursive: true })
      await this.io.writeFile(tmp, JSON.stringify(data))
      await this.io.rename(tmp, this.statePath)
    }
    this.saving = this.saving.then(run, run).catch(() => {})
    return this.saving
  }

  /** Attribute later file changes in `sessionId` to `messageId`. */
  setActiveMessage(sessionId, messageId) {
    if (typeof sessionId !== 'string' || typeof messageId !== 'string' || messageId === '') return
    this.activeMessage.set(sessionId, messageId)
    if (!this.byMessage.has(messageId)) {
      this.byMessage.set(messageId, { order: (this.counter += 1), createdAt: this.now(), files: new Map(), memoryOnly: new Set() })
    }
    if (this.settings.pruneOnLimit) this.prune()
    this.save()
  }

  /**
   * Drop message snapshots and undo entries that are older than `maxAgeDays`
   * (when set) or beyond the count limits, oldest first. The message whose turn
   * is running is never dropped. Returns true when anything was removed.
   */
  prune() {
    const before = this.byMessage.size + this.redoBySession.size
    const active = new Set(this.activeMessage.values())
    const { maxAgeDays } = this.settings
    if (maxAgeDays > 0) {
      const cutoff = this.now() - maxAgeDays * 86400000
      for (const [id, record] of [...this.byMessage]) {
        if (!active.has(id) && record.createdAt < cutoff) this.byMessage.delete(id)
      }
      for (const [id, entry] of [...this.redoBySession]) {
        if (entry.createdAt < cutoff) this.redoBySession.delete(id)
      }
    }
    if (this.byMessage.size > this.maxMessages) {
      const oldest = [...this.byMessage]
        .filter(([id]) => !active.has(id))
        .sort((a, b) => a[1].order - b[1].order)
      let excess = this.byMessage.size - this.maxMessages
      for (const [id] of oldest) {
        if (excess <= 0) break
        this.byMessage.delete(id)
        excess -= 1
      }
    }
    // Map iteration order is insertion order, so the first keys are the oldest recalls.
    while (this.redoBySession.size > this.maxRedo) {
      this.redoBySession.delete(this.redoBySession.keys().next().value)
    }
    return this.byMessage.size + this.redoBySession.size !== before
  }

  /** Run a cleanup pass now and persist the result. Returns the number of removed entries. */
  async cleanup() {
    const before = this.byMessage.size + this.redoBySession.size
    if (this.prune()) await this.save()
    return before - (this.byMessage.size + this.redoBySession.size)
  }

  /** Capture the pre-change content of `path` for the active message of `sessionId` (first capture wins). */
  async capture(sessionId, path) {
    const messageId = this.activeMessage.get(sessionId)
    if (messageId === undefined || typeof path !== 'string' || path === '') return false
    const record = this.byMessage.get(messageId)
    if (!record || record.files.has(path)) return false
    // Reserve the slot synchronously so concurrent writes to the same file keep the first original.
    record.files.set(path, undefined)
    try {
      record.files.set(path, await readOriginal(path, this.io))
    } catch (error) {
      record.files.delete(path)
      throw error
    }
    // Persist before the tool is allowed to change the file.
    await this.save()
    return true
  }

  /**
   * Mark `paths` as "absent before this message" so `restore` unlinks them.
   * Used by the workspace-baseline diff to undo files created outside the file
   * tools (shell commands, the design workbench, scripts). An existing capture
   * wins, so a path already tracked as edited is never turned into a delete.
   * @param {string} messageId
   * @param {readonly string[]} paths Absolute paths.
   * @returns {number} How many new entries were added.
   */
  addCreated(messageId, paths) {
    const record = this.byMessage.get(messageId)
    if (!record || !Array.isArray(paths)) return 0
    let added = 0
    for (const path of paths) {
      if (typeof path !== 'string' || path === '' || record.files.has(path)) continue
      record.files.set(path, null)
      added += 1
    }
    return added
  }

  /**
   * Seed a pre-image captured outside the file tools (a workspace-baseline content
   * snapshot) so `restore` writes it back. Used to undo an in-place edit or a
   * deletion made by a shell command. An existing capture wins.
   * @param {string} messageId
   * @param {string} path Absolute path.
   * @param {Buffer} content Original bytes (use `null` to mean "did not exist").
   * @returns {boolean} Whether a new entry was added.
   */
  addOriginal(messageId, path, content) {
    const record = this.byMessage.get(messageId)
    if (!record || typeof path !== 'string' || path === '' || record.files.has(path)) return false
    if (content === undefined) return false
    record.files.set(path, content)
    // A baseline pre-image is a memory-only convenience; unlike a file-tool
    // capture it must never be base64-encoded into the persisted state file.
    if (record.memoryOnly === undefined) record.memoryOnly = new Set()
    record.memoryOnly.add(path)
    return true
  }

  /**
   * Restore every file touched by `messageIds`, replaying snapshots newest to oldest.
   * Returns `{ restored, failed, redo }`; `redo` holds the pre-restore contents so a
   * later undo can put the files back.
   */
  async restore(messageIds) {
    const records = [...new Set(messageIds)]
      .map(id => this.byMessage.get(id))
      .filter(Boolean)
      .sort((a, b) => b.order - a.order)
    // Newest -> oldest: later entries overwrite earlier ones, so the oldest original wins.
    const plan = new Map()
    for (const record of records) {
      for (const [path, content] of record.files) {
        if (content !== undefined) plan.set(path, content)
      }
    }
    const redo = new Map()
    const restored = []
    const failed = []
    for (const [path, content] of plan) {
      try {
        redo.set(path, await readOriginal(path, this.io))
        await restoreContent(path, content, this.io)
        restored.push(path)
      } catch (error) {
        failed.push({ path, message: error?.message ?? String(error) })
      }
    }
    for (const id of messageIds) this.byMessage.delete(id)
    await this.save()
    return { restored, failed, redo }
  }

  /** Remember `redo` for the replacement session `sessionId` so undo can use it later. */
  async setRedo(sessionId, redo) {
    if (typeof sessionId !== 'string' || !redo || redo.size === 0) return
    this.redoBySession.delete(sessionId)
    this.redoBySession.set(sessionId, { createdAt: this.now(), files: redo })
    if (this.settings.pruneOnLimit) this.prune()
    await this.save()
  }

  /**
   * Read the redo map for `sessionId` without removing it. Keeping it until the
   * reapply succeeds lets a later undo retry the files that failed the first time.
   * @param {string} sessionId
   * @returns {Map<string, Buffer|null> | undefined}
   */
  peekRedo(sessionId) {
    return this.redoBySession.get(sessionId)?.files
  }

  /** Drop the redo map for `sessionId` after a fully successful reapply. */
  async clearRedo(sessionId) {
    if (!this.redoBySession.delete(sessionId)) return
    await this.save()
  }

  /** Remove and return the redo map stored for `sessionId`, if any. */
  async takeRedo(sessionId) {
    const entry = this.redoBySession.get(sessionId)
    if (entry === undefined) return undefined
    this.redoBySession.delete(sessionId)
    await this.save()
    return entry.files
  }

  /** Re-apply a `redo` map produced by `restore` (used by undo). */
  async reapply(redo) {
    const failed = []
    for (const [path, content] of redo ?? []) {
      try {
        await restoreContent(path, content, this.io)
      } catch (error) {
        failed.push({ path, message: error?.message ?? String(error) })
      }
    }
    return failed
  }
}
