import { mkdirSync, promises as nodeFs, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

/** Small, user-editable documents. Never confuse an unreadable file with an absent one. */
export function readJson(path, cache, parse, fallback) {
  try {
    const { mtimeMs, ctimeMs, size } = statSync(path)
    if (cache?.path === path && cache.mtimeMs === mtimeMs && cache.ctimeMs === ctimeMs && cache.size === size) return cache
    // A just-written value has no trusted file metadata yet. Reuse it only
    // after comparing the complete document, then release the serialized copy.
    const text = readFileSync(path, 'utf8')
    const value = cache?.path === path && cache.text === text ? cache.value : parse(JSON.parse(text))
    return { path, mtimeMs, ctimeMs, size, value }
  } catch (error) {
    return { value: fallback, error: error?.code === 'ENOENT' ? undefined : error }
  }
}

let writeId = 0
const temporaryPath = path => `${path}.${process.pid}.${Date.now()}.${++writeId}.tmp`
const createOnly = { flag: 'wx', mode: 0o600 }

/** Replace only after writing the complete document next to the destination. */
export function writeJson(path, value) {
  const data = `${JSON.stringify(value, null, 2)}\n`
  mkdirSync(dirname(path), { recursive: true })
  const tmp = temporaryPath(path)
  try {
    writeFileSync(tmp, data, createOnly)
    renameSync(tmp, path)
    return data
  } catch (error) {
    if (error.code !== 'EEXIST') {
      try { unlinkSync(tmp) } catch { /* Preserve the original error. */ }
    }
    throw error
  }
}

// JSON object keys put array indices first. Ordinary paths keep Map order.
export function preservesKeyOrder(map) {
  for (const key of map.keys()) {
    if (typeof key !== 'string' || (key.length <= 10 && /^\d+$/.test(key))) return false
  }
  return true
}

export function orderedEntries(map) {
  return preservesKeyOrder(map) ? map : Object.entries(Object.fromEntries(map))
}

/** Ordered, best-effort persistence shared by the two recall stores. */
export class JsonStore {
  constructor(io = nodeFs, { statePath, now, onError } = {}) {
    this.io = io
    this.statePath = typeof statePath === 'string' && statePath !== '' ? statePath : undefined
    this.now = typeof now === 'function' ? now : () => Date.now()
    this.onError = onError
    this.saving = Promise.resolve()
  }

  // A store may start with persistence off. Read its existing state before the
  // first save on enable, without reviving state after an explicit deletion.
  loadOnce(field, legacyPath) {
    if (this.loaded || this.closed || !this.persisting) return
    this.loaded = true
    if (this.readState(this.statePath, field) === undefined && this.readState(legacyPath, field)) void this.save()
  }

  // Only a missing file permits a legacy migration. On read or parse failure
  // leave the existing state untouched until reload or explicit deletion.
  readState(path, field) {
    if (!path) return undefined
    try {
      const data = JSON.parse(readFileSync(path, 'utf8'))
      if (!data?.[field] || typeof data[field] !== 'object' || Array.isArray(data[field])) {
        throw new Error(`Invalid recall state: expected a ${field} map`)
      }
      this.mergeState(data)
      return true
    } catch (error) {
      if (error?.code === 'ENOENT') return undefined
      if (path === this.statePath) this.readFailed = true
      this.onError?.(error)
      return false
    }
  }

  enqueue(run) {
    this.saving = this.saving.then(run, run).catch(error => this.onError?.(error))
    return this.saving
  }

  close() {
    this.closed = true
    return this.saving
  }

  /**
   * JSON text of this store's state. The default builds an object graph first;
   * a store with large encoded payloads can override this to emit the text in one
   * pass and keep an unchanged payload from being encoded again.
   */
  serializeText() {
    return JSON.stringify(this.serialize())
  }

  save() {
    if (this.closed || !this.persisting) return this.saving
    if (this.queued) return this.saving
    // Changes made before serialization share this write. Once serialization
    // starts, a new caller gets a separate promise covering its own changes.
    const write = async () => {
      if (this.queued !== write) return
      this.queued = undefined
      if (!this.persisting || this.readFailed) return
      const data = this.serializeText()
      const path = this.statePath
      const tmp = temporaryPath(path)
      try {
        // Most captures share an existing directory. Retry only a missing
        // parent on create, never a failed rename or an exclusive collision.
        try { await this.io.writeFile(tmp, data, createOnly) } catch (error) {
          if (error?.code !== 'ENOENT') throw error
          await this.io.mkdir(dirname(path), { recursive: true })
          await this.io.writeFile(tmp, data, createOnly)
        }
        await this.io.rename(tmp, path)
      } catch (error) {
        if (error?.code !== 'EEXIST') {
          try { await this.io.unlink(tmp) } catch { /* Preserve the original error. */ }
        }
        throw error
      }
    }
    this.queued = write
    return this.enqueue(write)
  }

  deleteState() {
    if (this.closed || !this.statePath) return this.saving
    this.queued = undefined
    return this.enqueue(async () => {
      for (const path of [this.statePath, `${this.statePath}.tmp`]) {
        try { await this.io.unlink(path) } catch (error) { if (error?.code !== 'ENOENT') throw error }
      }
      this.readFailed = false
    })
  }
}
