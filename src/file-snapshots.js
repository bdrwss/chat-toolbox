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
import { promises as nodeFs } from 'node:fs'
import { JsonStore, orderedEntries } from './host/json-store.js'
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

function sameContent(a, b) {
  return a === b || (a !== null && b !== null && Buffer.compare(a, b) === 0)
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

const encode = content => (content === null ? null : (Buffer.isBuffer(content) ? content : Buffer.from(content)).toString('base64'))

/** Append directly to one list so each large pre-image is copied only at the final join. */
function appendRecords(parts, records, messages) {
  let separator = ''
  for (const [id, record] of orderedEntries(records)) {
    parts.push(separator, JSON.stringify(id), ':{')
    if (messages) parts.push('"order":', Number.isFinite(record.order) ? record.order : 'null', ',')
    parts.push('"createdAt":', Number.isFinite(record.createdAt) ? record.createdAt : 'null', ',"files":{')
    // Captures append in order. Check both fields in case a loaded original replaces a slot.
    const cache = record.parts ??= []
    let index = 0
    for (const [path, content] of orderedEntries(record.files)) {
      if (content === undefined || record.memoryOnly?.has(path)) continue
      let part = cache[index]
      if (part?.path !== path || part.content !== content) {
        const text = content === null ? 'null' : `"${encode(content)}"`
        part = cache[index] = { path, content, text: `${index ? ',' : ''}${JSON.stringify(path)}:${text}` }
      }
      parts.push(part.text)
      index++
    }
    if (index < cache.length) cache.length = index
    parts.push('}}')
    separator = ','
  }
}

function encodeFiles(files, skip) {
  const out = Object.create(null)
  for (const [path, content] of files) {
    if (skip?.has(path)) continue
    if (content !== undefined) out[path] = encode(content)
  }
  return out
}

function entriesOf(map = {}) {
  if (!map || typeof map !== 'object' || Array.isArray(map)) throw new Error('Invalid snapshot map')
  return Object.entries(map)
}

function decodeFiles(obj) {
  const files = new Map()
  for (const [path, value] of entriesOf(obj)) {
    // A permissive decoder can turn damaged text into an empty or partial file.
    const bytes = typeof value === 'string' ? Buffer.from(value, 'base64') : null
    if (encode(bytes) !== value) throw new Error('Invalid snapshot bytes')
    files.set(path, bytes)
  }
  return files
}

// Keep each turn's own tool bytes. Workspace-only data must stay in memory,
// including bytes that replaced a mistaken “did not exist” marker.
function retryRecord(record, failed, extra, resolved) {
  const files = new Map()
  const memoryOnly = new Set()
  for (const [path, content] of record.files) {
    if (!failed.has(path)) continue
    const original = resolved?.has(path) ? resolved.get(path) : content
    if (original === undefined) continue
    files.set(path, original)
    if (original !== content || record.memoryOnly?.has(path)) memoryOnly.add(path)
  }
  for (const [path, bytes] of extra ?? []) {
    if (!failed.has(path) || record.files.has(path)) continue
    files.set(path, bytes)
    memoryOnly.add(path)
  }
  if (files.size) return { order: record.order, createdAt: record.createdAt, files, memoryOnly }
}

export class FileSnapshotStore extends JsonStore {
  /**
   * @param io fs/promises-compatible implementation (injectable for tests).
   * @param options `{ statePath?: string, legacyStatePath?: string }` — JSON file used to
   *   persist state across reloads, plus an optional pre-rename file to read once so earlier
   *   snapshots survive the plugin's rename.
   */
  constructor(io, options = {}) {
    super(io, options)
    this.legacyStatePath = typeof options.legacyStatePath === 'string' && options.legacyStatePath !== ''
      ? options.legacyStatePath
      : undefined
    /** Retention settings; see `retention-settings.js`. Invalid values fall back to defaults. */
    this.settings = normalizeRetention(options).settings
    /** sessionId -> message id of the turn currently running. */
    this.activeMessage = new Map()
    /** messageId -> { order: number, createdAt: number, files: Map<path, Buffer|null> } */
    this.byMessage = new Map()
    /** replacement sessionId -> { createdAt: number, files: Map<path, Buffer|null> } holding pre-recall contents for undo. */
    this.redoBySession = new Map()
    this.counter = 0
    this.loadOnce('byMessage', this.legacyStatePath)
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
    this.loadOnce('byMessage', this.legacyStatePath)
    if (this.loaded) this.finishedBeforeLoad = undefined
    if (settings.pruneOnLimit) this.prune()
    if (this.persisting) this.save()
    else if (wasPersisting) this.deleteState()
    return issues
  }

  /** Restore earlier turns before any captured while persistence was off. */
  mergeState(data) {
    if (![undefined, 1, 2].includes(data.version)) throw new Error('Unsupported file snapshot version')
    // Decode the entire document before replacing any in-memory records. A
    // malformed last entry must not leave a partially loaded restore plan.
    const messages = new Map()
    const redos = new Map()
    let lastOrder = Number.isFinite(data.counter) ? data.counter : 0
    for (const [messageId, record] of Object.entries(data.byMessage)) {
      if (!record || typeof record !== 'object' || Array.isArray(record)) throw new Error('Invalid message snapshot')
      const order = Number.isFinite(record.order) ? record.order : 0
      // Records predating timestamps start their retention period on load.
      const createdAt = Number.isFinite(record.createdAt) ? record.createdAt : this.now()
      messages.set(messageId, { order, createdAt, files: decodeFiles(record.files), memoryOnly: new Set() })
      if (order > lastOrder) lastOrder = order
    }
    for (const [sessionId, entry] of entriesOf(data.redo)) {
      // v1 stored the files map directly. v2 wraps it with a timestamp.
      const wrapped = entry?.files !== undefined && typeof entry.files === 'object'
      const createdAt = wrapped && Number.isFinite(entry.createdAt) ? entry.createdAt : this.now()
      redos.set(sessionId, { createdAt, files: decodeFiles(wrapped ? entry.files : entry) })
    }
    const active = entriesOf(data.activeMessage)
    const { byMessage, redoBySession, counter } = this
    this.byMessage = messages
    this.redoBySession = redos
    this.counter = lastOrder
    for (const [sessionId, messageId] of active) {
      if (this.finishedBeforeLoad?.has(sessionId) || this.activeMessage.has(sessionId)) continue
      if (typeof messageId === 'string' && messages.has(messageId)) this.activeMessage.set(sessionId, messageId)
    }
    // A resumed message can span both stores. Preserve its first capture for
    // each file and the record identity held by any read still in progress.
    const merge = (id, record) => {
      const previous = this.byMessage.get(id)
      record.order = previous?.order ?? record.order + this.counter
      if (!previous) return
      record.createdAt = previous.createdAt
      for (const [path, bytes] of previous.files) {
        record.files.set(path, bytes)
        record.memoryOnly.delete(path)
      }
    }
    for (const [id, entry] of redoBySession) {
      for (const [messageId, record] of entry.originals ?? []) {
        merge(messageId, record)
        this.byMessage.delete(messageId)
      }
      this.redoBySession.delete(id)
      this.redoBySession.set(id, entry)
    }
    for (const [id, record] of byMessage) {
      merge(id, record)
      this.byMessage.set(id, record)
    }
    this.counter += counter
  }

  serialize() {
    const byMessage = Object.create(null)
    const redo = Object.create(null)
    for (const [id, { order, createdAt, files, memoryOnly }] of this.byMessage) {
      byMessage[id] = { order, createdAt, files: encodeFiles(files, memoryOnly) }
    }
    for (const [id, { createdAt, files }] of this.redoBySession) {
      redo[id] = { createdAt, files: encodeFiles(files) }
    }
    return { version: 2, counter: this.counter, activeMessage: Object.fromEntries(this.activeMessage), byMessage, redo }
  }

  /** Match serialize() without re-encoding unchanged pre-images on every capture. */
  serializeText() {
    const parts = ['{"version":2,"counter":', JSON.stringify(this.counter),
      ',"activeMessage":', JSON.stringify(Object.fromEntries(this.activeMessage)), ',"byMessage":{']
    appendRecords(parts, this.byMessage, true)
    parts.push('},"redo":{')
    appendRecords(parts, this.redoBySession, false)
    parts.push('}}')
    return parts.join('')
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

  // A completed or recalled turn supersedes any older claim still on disk.
  releaseMessage(sessionId) {
    if (!this.loaded && this.statePath) (this.finishedBeforeLoad ??= new Set()).add(sessionId)
    return this.activeMessage.delete(sessionId)
  }

  /** End attribution only once the turn has actually closed, including after a resume. */
  finishTurn(sessionId) {
    if (this.closing || !this.releaseMessage(sessionId)) return
    if (this.settings.pruneOnLimit) this.prune()
    void this.save()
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
      for (const [id, record] of this.byMessage) {
        if (!active.has(id) && record.createdAt < cutoff) this.byMessage.delete(id)
      }
      for (const [id, entry] of this.redoBySession) {
        if (!entry.restoring && entry.createdAt < cutoff) this.redoBySession.delete(id)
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
    // Skip active undos. A newly created entry must survive until the caller
    // receives its toast, even if another session is still being unarchived.
    if (this.redoBySession.size > this.maxRedo) {
      const idle = [...this.redoBySession].filter(([, entry]) => !entry.restoring)
      for (let i = 0; i < idle.length - this.maxRedo; i++) this.redoBySession.delete(idle[i][0])
    }
    return this.byMessage.size + this.redoBySession.size !== before
  }

  /** Run a cleanup pass now and persist the result. Returns the number of removed entries. */
  async cleanup() {
    const before = this.byMessage.size + this.redoBySession.size
    if (this.prune()) await this.save()
    return before - (this.byMessage.size + this.redoBySession.size)
  }

  /** A tool may be waiting for its pre-image read when the Host unloads. */
  async close() {
    this.closing = true
    const pending = []
    for (const record of this.byMessage.values()) {
      if (record.pending?.size) pending.push(...record.pending.values())
    }
    if (pending.length) await Promise.allSettled(pending)
    return super.close()
  }

  /** Capture the pre-change content of `path` for the active message of `sessionId` (first capture wins). */
  async capture(sessionId, path) {
    if (this.closing) return false
    const messageId = this.activeMessage.get(sessionId)
    if (messageId === undefined || typeof path !== 'string' || path === '') return false
    const record = this.byMessage.get(messageId)
    if (!record) return false
    // A second tool touching the same file must also wait for the first read
    // and save. Otherwise it can overwrite the file before the read completes.
    if (record.pending?.has(path)) {
      await record.pending.get(path)
      return false
    }
    if (record.files.has(path)) return false
    record.pending ??= new Map()
    record.files.set(path, undefined)
    const capture = readOriginal(path, this.io).then(content => {
      // Loading persisted state can fill the placeholder while we are reading.
      if (record.files.get(path) === undefined) record.files.set(path, content)
      return this.save()
    })
    record.pending.set(path, capture)
    try {
      await capture
      return true
    } catch (error) {
      if (record.files.get(path) === undefined) record.files.delete(path)
      throw error
    } finally {
      record.pending.delete(path)
    }
  }

  /**
   * Mark `paths` as "absent before this message" so `restore` unlinks them.
   * Existing captures win. Workspace scans pass temporary additions directly
   * to restore so repeated recalls compare the tree again after Undo.
   *
   * The Host detects these by diffing the turn-start baseline and passes them to
   * `restore` as null additions (`src/host/workspace-restore.js`); this entry
   * point is for a caller that knows the created path directly.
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
   *
   * The Host seeds the same bytes through `restore({ additions })` from its
   * baseline content. This entry point is for a caller holding the bytes already,
   * and it is the only path that marks an entry memory-only.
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
   * later undo can put the files back. Narrow the caller's `createdFiles` map
   * to paths that still qualify for deletion after all captures are merged.
   * `changesOnly` limits writes and Undo to changed paths. Direct callers
   * otherwise receive the full pre-restore map for the entire plan.
   */
  async restore(messageIds, undoSessionId, { additions, resolveAbsence, createdFiles, signal, changesOnly } = {}) {
    const originals = new Map()
    for (const id of messageIds) {
      const record = this.byMessage.get(id)
      if (record) originals.set(id, record)
    }
    const records = [...originals.values()].sort((a, b) => b.order - a.order)
    for (const record of records) {
      if (record.pending?.size) await Promise.allSettled(record.pending.values())
    }
    signal?.throwIfAborted()
    // Newest -> oldest: later entries overwrite earlier ones, so the oldest original wins.
    const plan = new Map()
    const resolved = new Map()
    for (const record of records) {
      // A partial retry no longer has a manifest to classify these deletions.
      if (createdFiles && record.retryCreated) {
        for (const [path, info] of record.retryCreated) if (!createdFiles.has(path)) createdFiles.set(path, info)
      }
      const extra = additions?.get(record)
      if (extra) for (const [path, bytes] of extra) plan.set(path, bytes)
      for (const [path, content] of record.files) {
        if (content === undefined) continue
        const original = content === null && resolveAbsence ? resolveAbsence(path, record.order) : content
        if (original === undefined) plan.delete(path)
        else plan.set(path, original)
        // A workspace pre-image correcting a tool's absence marker belongs
        // to this turn only. Never substitute another turn's bytes on retry.
        if (original !== content) {
          if (!resolved.has(record)) resolved.set(record, new Map())
          resolved.get(record).set(path, original)
        }
      }
    }
    // An older tool original can predate the first available manifest. Even
    // when its write fails, never offer that path for manual deletion.
    for (const path of createdFiles?.keys() ?? []) {
      if (plan.get(path) !== null) createdFiles.delete(path)
    }
    const redo = new Map()
    const restored = []
    const failed = []
    let attempted = false
    for (const [path, content] of plan) {
      try {
        const current = await readOriginal(path, this.io)
        // After the first write attempt, finish the plan even if it failed.
        if (!attempted && signal?.aborted) break
        // A tool can capture a path and never change it. Replaying that path
        // on Undo would overwrite an edit made after this recall.
        if (changesOnly && sameContent(current, content)) {
          if (current === null) createdFiles?.delete(path)
        } else {
          attempted = true
          redo.set(path, current)
          await restoreContent(path, content, this.io)
        }
        restored.push(path)
      } catch (error) {
        const before = redo.get(path)
        failed.push({ path, message: error?.message ?? String(error), ...(before === null && { absent: true }) })
        // A rejected write can still truncate a file. Only drop its undo when
        // a second read proves nothing changed, so later edits survive Undo.
        if (before !== undefined) {
          try {
            if (sameContent(before, await readOriginal(path, this.io))) redo.delete(path)
          } catch { /* Unknown outcome. Retain the recovery bytes. */ }
        }
      }
    }
    if (!attempted) signal?.throwIfAborted()
    const completed = redo.size || restored.length
    const trimmed = failed.length && completed ? new Map() : undefined
    // Retire completed paths even when they already had the desired contents.
    if (completed || !failed.length) {
      const failedPaths = trimmed && new Set(failed.map(item => item.path))
      for (const [id, record] of originals) {
        record.parts = undefined
        if (this.byMessage.get(id) !== record) continue
        const kept = failedPaths && retryRecord(record, failedPaths, additions?.get(record), resolved.get(record))
        if (kept) {
          // Carry only failed workspace deletions and their directory guards in memory.
          for (const path of kept.memoryOnly) {
            const info = createdFiles?.get(path)
            if (info && kept.files.get(path) === null) (kept.retryCreated ??= new Map()).set(path, info)
          }
          this.byMessage.set(id, kept)
          trimmed.set(id, kept)
        } else this.byMessage.delete(id)
      }
    }
    for (const [session, id] of this.activeMessage) {
      if (originals.has(id)) this.releaseMessage(session)
    }
    // Publish the undo record and consume the old snapshots in one state write.
    if (undoSessionId && redo.size) await this.setRedo(undoSessionId, redo, originals, trimmed)
    else if (originals.size) await this.save()
    return { restored, failed, redo }
  }

  /** Retain the original records in memory for a second recall after undo. */
  async setRedo(sessionId, redo, originals, trimmed) {
    if (typeof sessionId !== 'string' || !redo || redo.size === 0) return
    this.redoBySession.delete(sessionId)
    this.redoBySession.set(sessionId, { createdAt: this.now(), files: redo, originals, trimmed })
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

  /** Pin the undo across asynchronous session restoration and retry only failed paths. */
  async restoreRedo(sessionId, prepare) {
    const entry = this.redoBySession.get(sessionId)
    if (entry) entry.restoring = true
    try {
      if (prepare) await prepare(entry?.files)
      if (!entry) return []
      const failed = await this.reapply(entry.files)
      if (entry !== this.redoBySession.get(sessionId)) return failed
      if (failed.length === 0) await this.clearRedo(sessionId)
      else {
        entry.files = new Map(failed.map(({ path }) => [path, entry.files.get(path)]))
        entry.parts = undefined // Release both the bytes and base64 for completed paths.
        await this.save()
      }
      return failed
    } finally {
      if (entry) delete entry.restoring
    }
  }

  /** Drop the redo map for `sessionId` after a fully successful reapply. */
  async clearRedo(sessionId) {
    const entry = this.redoBySession.get(sessionId)
    if (!entry) return
    this.redoBySession.delete(sessionId)
    for (const [id, record] of entry.originals ?? []) {
      const current = this.byMessage.get(id)
      // Replace only the trimmed record we left for a retry. A record created
      // concurrently under the same id belongs to a newer turn and must survive.
      if (current === undefined || current === entry.trimmed?.get(id)) this.byMessage.set(id, record)
    }
    if (this.settings.pruneOnLimit) this.prune()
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
