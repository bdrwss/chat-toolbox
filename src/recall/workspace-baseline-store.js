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
import { JsonStore, orderedEntries, preservesKeyOrder } from '../shared/json-store.js'

function encodeEntries(files) {
  const table = Object.create(null)
  for (const [path, value] of files) table[path] = [value.mtimeMs, value.size]
  return table
}

// Early v1 writers silently omitted this root filename. No version marker
// distinguishes their documents from later v1 saves. A live scan is definitive.
const restored = new WeakSet()
export const mayHaveSkipped = (record, path) => path === '__proto__' && restored.has(record)

// A fresh scan or a validated disk record owns its table exclusively. Keep
// the latest scan ready for immediate recall. Older scans need only their text.
const packed = new WeakMap()
export function capturedManifest(root, startedAt, files, dirs, content = new Map()) {
  // Numeric filenames move to the front of a JSON object. Preserve scan order in memory.
  if (files instanceof Map && !preservesKeyOrder(files)) return { root, startedAt, entries: files, dirs, content }
  let exposed
  const record = {
    root, startedAt,
    get entries() {
      const saved = packed.get(record)
      if (saved) record.entries = saved.files instanceof Map ? saved.files : decodeEntries(saved.files ?? JSON.parse(saved.text))
      return exposed
    },
    // Exposed maps and their metadata can change in place. Stop caching them.
    set entries(value) { packed.delete(record); exposed = value },
    dirs, content,
  }
  packed.set(record, { files })
  return record
}

function decodeEntries(table) {
  const entries = new Map()
  for (const path of Object.keys(table)) {
    const [mtimeMs, size] = table[path]
    entries.set(path, { mtimeMs, size })
  }
  return entries
}

function entriesText(record, latest) {
  const saved = packed.get(record)
  if (!saved) return JSON.stringify(encodeEntries(record.entries))
  saved.text ??= JSON.stringify(saved.files instanceof Map ? encodeEntries(saved.files) : saved.files)
  if (!latest) saved.files = undefined
  return saved.text
}

export class WorkspaceBaselineStore extends JsonStore {
  /**
   * @param io fs/promises-compatible implementation (injectable for tests).
   * @param options `{ statePath?, persist?, now?, maxMessages?, maxContentMessages? }`
   */
  constructor(io, options = {}) {
    super(io, options)
    this.persistEnabled = options.persist !== false
    this.maxMessages = Number.isSafeInteger(options.maxMessages) && options.maxMessages > 0 ? options.maxMessages : 40
    // Older messages keep their manifest but drop their (memory-only) content pre-images
    // so a long session cannot accumulate unbounded file copies in memory.
    this.maxContentMessages = Number.isSafeInteger(options.maxContentMessages) && options.maxContentMessages >= 0
      ? options.maxContentMessages
      : 6
    /** messageId -> { root, startedAt, entries: Map<rel,{mtimeMs,size}>, dirs: Set<rel>, content: Map<rel,Buffer> } */
    this.map = new Map()
    this.loadOnce('baselines')
    this.prune()
  }

  get persisting() { return this.statePath !== undefined && this.persistEnabled }

  get(messageId) { return this.map.get(messageId) }

  /** Store (and persist) the baseline for one message, then prune old ones. */
  set(messageId, record) {
    this.latest = messageId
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

  /** Persisted turns precede any that were captured while persistence was off. */
  mergeState(data) {
    if (data.version !== undefined && data.version !== 1) throw new Error('Unsupported workspace baseline version')
    const recent = this.map
    this.map = new Map()
    const saved = Object.entries(data.baselines)
    for (const [messageId, record] of saved) {
      if (!record?.root || typeof record.root !== 'string' || !record.entries
        || typeof record.entries !== 'object' || Array.isArray(record.entries)) continue
      // Even one missing entry can misclassify an existing file as newly created.
      const pairs = Object.values(record.entries)
      if (pairs.some(pair => !Array.isArray(pair) || !Number.isFinite(pair[0]) || !Number.isFinite(pair[1]))) continue
      // Older readers keep the first two numbers and discard any trailing data.
      const files = pairs.some(pair => pair.length > 2) ? decodeEntries(record.entries) : record.entries
      const dirs = new Set(Array.isArray(record.dirs) ? record.dirs.filter(d => typeof d === 'string') : [])
      const startedAt = Number.isFinite(record.startedAt) ? record.startedAt : this.now()
      // Content pre-images are intentionally never persisted; recall after a restart
      // still detects created files, but not in-place edits to existing ones.
      const baseline = capturedManifest(record.root, startedAt, files, dirs)
      restored.add(baseline)
      this.map.set(messageId, baseline)
    }
    const incomplete = this.map.size !== saved.length
    // For the same turn and root the disk manifest predates the rescan. A file
    // missing from that rescan may have been deleted and recreated mid-turn.
    for (const [id, record] of recent) {
      if (this.map.get(id)?.root !== record.root) this.map.set(id, record)
    }
    // Valid manifests remain usable, but saving this subset would lose the rest.
    if (incomplete) throw new Error('Incomplete workspace baseline state')
  }

  configure({ persist, maxMessages } = {}) {
    const wasPersisting = this.persisting
    if (typeof persist === 'boolean') this.persistEnabled = persist
    if (Number.isSafeInteger(maxMessages) && maxMessages > 0) this.maxMessages = maxMessages
    this.loadOnce('baselines')
    this.prune()
    if (this.persisting) void this.save()
    else if (wasPersisting) void this.deleteState()
  }

  serialize() {
    const baselines = Object.create(null)
    for (const [id, { root, startedAt, entries, dirs }] of this.map) {
      baselines[id] = { root, startedAt, entries: encodeEntries(entries), dirs: [...dirs] }
    }
    return { version: 1, baselines }
  }

  serializeText() {
    const parts = ['{"version":1,"baselines":{']
    let separator = ''
    for (const [id, record] of orderedEntries(this.map)) {
      const { root, startedAt, dirs } = record
      if (typeof root !== 'string' || !Number.isFinite(startedAt)) return super.serializeText()
      const table = entriesText(record, id === this.latest)
      parts.push(separator, JSON.stringify(id), ':{"root":', JSON.stringify(root), ',"startedAt":', startedAt,
        ',"entries":', table, ',"dirs":', JSON.stringify([...dirs]), '}')
      separator = ','
    }
    parts.push('}}')
    return parts.join('')
  }
}
