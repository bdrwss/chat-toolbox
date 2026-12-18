import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

const FORMAT = 1
const MAX_TASKS = 500

/** Durable JSON ledger for paid/remote generation work. */
export class MediaTaskStore {
  constructor(filePath, { now = () => Date.now(), logger = console } = {}) {
    this.filePath = filePath
    this.now = now
    this.logger = logger
    this.tasks = new Map()
    this.loaded = false
    this.writeChain = Promise.resolve()
  }

  async load() {
    if (this.loaded) return this
    this.loaded = true
    try {
      const raw = JSON.parse(await readFile(this.filePath, 'utf8'))
      for (const row of Array.isArray(raw?.tasks) ? raw.tasks : []) {
        if (validTask(row)) this.tasks.set(row.id, row)
      }
    } catch (error) {
      if (error?.code !== 'ENOENT') this.logger?.warn?.('chat-toolbox: media task ledger ignored invalid data: %s', error?.message ?? error)
    }
    return this
  }

  get(taskId) {
    return typeof taskId === 'string' ? this.tasks.get(taskId) : undefined
  }

  listForSession(sessionId, limit = 30) {
    return [...this.tasks.values()]
      .filter(task => task.sessionId === sessionId)
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, limit)
  }

  findByCallId(sessionId, callId) {
    if (!sessionId || !callId) return undefined
    return [...this.tasks.values()]
      .filter(task => task.sessionId === sessionId && task.callId === callId)
      .sort((a, b) => b.createdAt - a.createdAt)[0]
  }

  latestForSession(sessionId, kind) {
    return this.listForSession(sessionId, 100).find(task => task.kind === kind && task.artifacts?.length)
  }

  async create(input) {
    await this.load()
    const now = this.now()
    const id = `media-${now.toString(36)}-${randomUUID().slice(0, 8)}`
    const task = {
      id,
      kind: input.kind,
      sessionId: input.sessionId,
      callId: input.callId,
      turn: input.turn,
      provider: input.provider,
      model: input.model,
      prompt: String(input.prompt ?? '').slice(0, 12000),
      status: 'submitting',
      remoteTaskId: undefined,
      artifacts: [],
      error: undefined,
      request: input.request ? safeRequest(input.request) : undefined,
      outputRoot: input.outputRoot,
      createdAt: now,
      updatedAt: now,
    }
    this.tasks.set(id, task)
    await this.persist()
    return structuredClone(task)
  }

  async update(taskId, patch) {
    const current = this.tasks.get(taskId)
    if (!current) throw new Error(`Unknown media task: ${taskId}`)
    const next = {
      ...current,
      ...patch,
      id: current.id,
      sessionId: current.sessionId,
      kind: current.kind,
      createdAt: current.createdAt,
      updatedAt: this.now(),
    }
    for (const key of ['error', 'remoteTaskId', 'jobId']) {
      if (next[key] === null) delete next[key]
    }
    this.tasks.set(taskId, next)
    await this.persist()
    return structuredClone(next)
  }

  /** Serialize ledger writes; a failed write leaves the in-memory row usable. */
  persist() {
    const snapshot = JSON.stringify({
      format: FORMAT,
      tasks: [...this.tasks.values()]
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(0, MAX_TASKS),
    }, null, 2)
    this.writeChain = this.writeChain.then(async () => {
      await mkdir(dirname(this.filePath), { recursive: true })
      const tmp = join(dirname(this.filePath), `.tasks-${process.pid}-${randomUUID()}.tmp`)
      await writeFile(tmp, snapshot, { encoding: 'utf8', mode: 0o600 })
      await rename(tmp, this.filePath)
    }).catch(error => {
      this.logger?.warn?.('chat-toolbox: could not persist media task ledger: %s', error?.message ?? error)
    })
    return this.writeChain
  }
}

function validTask(row) {
  return row && typeof row.id === 'string' && typeof row.sessionId === 'string'
    && (row.kind === 'image' || row.kind === 'video')
    && typeof row.createdAt === 'number'
    && Array.isArray(row.artifacts)
}

function safeRequest(request) {
  // Never persist credentials or complete base64 payloads.
  return {
    size: request.size,
    ratio: request.ratio,
    resolution: request.resolution,
    duration: request.duration,
    count: request.count,
    referenceCount: request.referencePaths?.length ?? 0,
    hasVideoReference: Boolean(request.videoReference),
    outputDir: request.outputDir,
  }
}
