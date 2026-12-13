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
import { JsonStore } from './host/json-store.js'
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

const encode = content => (content === null ? null : (Buffer.isBuffer(content) ? content : Buffer.from(content)).toString('base64'))

/** JSON text of a number; a non-finite one serializes as `null`, like JSON.stringify. */
const numberText = value => (Number.isFinite(value) ? String(value) : 'null')

/** Array-index keys lead in ascending order, then the rest keep insertion order. */
function propertyOrder(keys) {
  const indexes = []
  const others = []
  for (const key of keys) {
    if (/^(?:0|[1-9]\d*)$/.test(key) && Number(key) < 4294967295) indexes.push(key)
    else others.push(key)
  }
  indexes.sort((a, b) => Number(a) - Number(b))
  return indexes.concat(others)
}

/** One short map (`activeMessage`) as JSON text, matching JSON.stringify of the same object. */
function mapText(map) {
  const entries = new Map()
  for (const [key, value] of map) entries.set(String(key), value)
  const keys = propertyOrder([...entries.keys()])
  return `{${keys.map(key => `${JSON.stringify(key)}:${JSON.stringify(entries.get(key))}`).join(',')}}`
}

/** One short map (`redo` entry ordered `createdAt` then `files`) as JSON text. */
const redoText = entry => `{"createdAt":${numberText(entry.createdAt)},"files":${filesText(entry)}}`

/** `{"order":…,"createdAt":…,"files":{…}}` as JSON text. */
const messageText = record => `{"order":${numberText(record.order)},"createdAt":${numberText(record.createdAt)},"files":${filesText(record)}}`

/**
 * The `files` object as JSON text. Encoding a large pre-image is the expensive
 * part of a save, and a capture never changes an existing entry, so each path
 * keeps its fragment until a different value replaces it.
 */
function filesText(record) {
  const cache = record.parts ??= new Map()
  const parts = []
  for (const [path, content] of record.files) {
    // A placeholder marks a read still in progress, and a memory-only pre-image
    // must never reach the file.
    if (content === undefined || record.memoryOnly?.has(path)) continue
    let part = cache.get(path)
    if (part?.content !== content) {
      // Base64 uses no character JSON escapes, so its fragment needs no quoting pass.
      const text = content === null ? 'null' : `"${encode(content)}"`
      part = { content, text: `${JSON.stringify(path)}:${text}` }
      cache.set(path, part)
    }
    parts.push(part.text)
  }
  return `{${parts.join(',')}}`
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

  /**
   * The same document `serialize()` describes, written in one pass. This is the
   * hot path: every capture saves, and most of the state is unchanged pre-images
   * that would otherwise be re-encoded on each save.
   */
  serializeText() {
    const byMessage = new Map()
    for (const [id, record] of this.byMessage) byMessage.set(id, messageText(record))
    const redo = new Map()
    for (const [id, entry] of this.redoBySession) redo.set(id, redoText(entry))
    const body = map => propertyOrder([...map.keys()])
      .map(key => `${JSON.stringify(key)}:${map.get(key)}`).join(',')
    return `{"version":2,"counter":${numberText(this.counter)},"activeMessage":${mapText(this.activeMessage)}`
      + `,"byMessage":{${body(byMessage)}},"redo":{${body(redo)}}}`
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
   */
  async restore(messageIds, undoSessionId, { additions, resolveAbsence, createdFiles } = {}) {
    const originals = new Map()
    for (const id of messageIds) {
      const record = this.byMessage.get(id)
      if (record) originals.set(id, record)
    }
    const records = [...originals.values()].sort((a, b) => b.order - a.order)
    for (const record of records) {
      if (record.pending?.size) await Promise.allSettled(record.pending.values())
    }
    // Newest -> oldest: later entries overwrite earlier ones, so the oldest original wins.
    const plan = new Map()
    for (const record of records) {
      const extra = additions?.get(record)
      if (extra) for (const [path, bytes] of extra) plan.set(path, bytes)
      for (const [path, content] of record.files) {
        if (content === undefined) continue
        const original = content === null && resolveAbsence ? resolveAbsence(path, record.order) : content
        if (original === undefined) plan.delete(path)
        else plan.set(path, original)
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
    for (const [path, content] of plan) {
      try {
        redo.set(path, await readOriginal(path, this.io))
        await restoreContent(path, content, this.io)
        restored.push(path)
      } catch (error) {
        failed.push({ path, message: error?.message ?? String(error) })
      }
    }
    // When every current file was unreadable there is no redo record to hold
    // the originals. Keep them available for another attempt from the source.
    if (redo.size || !failed.length) {
      for (const [id, record] of originals) {
        if (this.byMessage.get(id) === record) this.byMessage.delete(id)
      }
    }
    for (const [session, id] of this.activeMessage) {
      if (originals.has(id)) this.releaseMessage(session)
    }
    // Publish the undo record and consume the old snapshots in one state write.
    if (undoSessionId && redo.size) await this.setRedo(undoSessionId, redo, originals)
    else if (originals.size) await this.save()
    return { restored, failed, redo }
  }

  /** Retain the original records in memory for a second recall after undo. */
  async setRedo(sessionId, redo, originals) {
    if (typeof sessionId !== 'string' || !redo || redo.size === 0) return
    this.redoBySession.delete(sessionId)
    this.redoBySession.set(sessionId, { createdAt: this.now(), files: redo, originals })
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

  /** Retry only failed paths. A later edit to an already restored file must survive. */
  async restoreRedo(sessionId) {
    const entry = this.redoBySession.get(sessionId)
    if (!entry) return []
    const failed = await this.reapply(entry.files)
    if (entry !== this.redoBySession.get(sessionId)) return failed
    if (failed.length === 0) await this.clearRedo(sessionId)
    else {
      entry.files = new Map(failed.map(({ path }) => [path, entry.files.get(path)]))
      await this.save()
    }
    return failed
  }

  /** Drop the redo map for `sessionId` after a fully successful reapply. */
  async clearRedo(sessionId) {
    const entry = this.redoBySession.get(sessionId)
    if (!entry) return
    this.redoBySession.delete(sessionId)
    for (const [id, record] of entry.originals ?? []) {
      if (!this.byMessage.has(id)) this.byMessage.set(id, record)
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
