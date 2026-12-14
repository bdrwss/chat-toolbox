import { readJson, writeJson } from '../shared/json-store.js'
import { extractMessageContentSummary, isRecallableUserMessage, findLatestTitleEvent } from '../recall/recall-plan.js'
import { failure } from '../shared/remote-error.js'

// Only links are durable. Message text always comes from a fresh, authorised observation.
const MAX_LINKS = 256
const validId = id => typeof id === 'string' && id.trim() !== '' && id.length <= 512
function parseLinks(value) {
  if (value?.format !== 1 || !Array.isArray(value.links)) throw new Error('Invalid session version index')
  if (!value.links.every(link => validId(link?.id) && validId(link.parentId)
    && link.id !== link.parentId && Number.isSafeInteger(link.at) && link.at >= 0)) {
    throw new Error('Invalid session version link')
  }
  return value.links.slice(-MAX_LINKS).map(({ id, parentId, at }) => ({ id, parentId, at }))
}

export class VersionHistory {
  constructor(path, persist, warn = () => {}) {
    this.path = path
    this.warn = warn
    this.links = []
    this.configure(persist)
  }

  configure(persist) {
    if (this.persist === persist) return
    this.persist = persist
    if (!persist) return
    const { value, error } = readJson(this.path, null, parseLinks, [])
    this.readFailed = Boolean(error)
    if (error) this.warn(error)
    const byId = new Map([...value, ...this.links].map(link => [link.id, link]))
    this.links = [...byId.values()].slice(-MAX_LINKS)
  }

  record(parentId, id, at = Date.now()) {
    if (!validId(id) || !validId(parentId) || id === parentId || !Number.isSafeInteger(at) || at < 0) return
    this.links = [...this.links.filter(link => link.id !== id), { id, parentId, at }].slice(-MAX_LINKS)
    if (this.persist && !this.readFailed) {
      try { writeJson(this.path, { format: 1, links: this.links }) } catch (error) { this.warn(error) }
    }
  }

  // A forbidden intermediary also cuts the graph. Do not leak its ID via a child.
  family(current, allowed) {
    const graph = new Map()
    const add = (a, b) => {
      if (!graph.has(a)) graph.set(a, [])
      graph.get(a).push(b)
    }
    for (const { id, parentId } of this.links) {
      add(id, parentId)
      add(parentId, id)
    }
    const ids = new Set([current])
    for (const id of ids) {
      for (const next of graph.get(id) ?? []) if (!ids.has(next) && allowed(next)) ids.add(next)
    }
    const byId = new Map(this.links.map(link => [link.id, link]))
    return [...ids].map(id => {
      const link = byId.get(id)
      const at = link?.at ?? this.links.find(item => item.parentId === id)?.at ?? 0
      return { id, at, ...(ids.has(link?.parentId) && { parentId: link.parentId }) }
    }).sort((a, b) => b.at - a.at)
  }
}

function family(host, current) {
  host.assertSessionAccess(current)
  return host.history.family(current, id => {
    try { host.assertSessionAccess(id); return true } catch { return false }
  })
}

async function describe(host, link, signal) {
  signal?.throwIfAborted()
  host.assertSessionAccess(link.id)
  const observation = await host.ctx.sessionQuery.observeSession(link.id)
  try {
    signal?.throwIfAborted()
    if (observation.header?.origin === 'subagent') throw failure('subagent-unsupported', 'Subagent sessions have no version history')
    const events = observation.events ?? []
    const messages = events.filter(isRecallableUserMessage)
    const preview = messages.slice(-4).map(event => extractMessageContentSummary(event.data.content).text.slice(0, 280)).join('\n')
    const title = findLatestTitleEvent(events)?.title ?? messages[0]?.data?.content?.find(block => block.type === 'text')?.text ?? ''
    return { ...link, title: title.slice(0, 100), preview, messageCount: messages.length,
      archived: host.ctx.workspaceRegistry.archivedSessionIds?.includes(link.id) === true }
  } finally { observation[Symbol.dispose]?.() }
}

export async function listVersions(host, sessionId, signal) {
  const rows = []
  const links = family(host, sessionId)
  // Limit concurrent log reads, including on long-lived, branched conversations.
  for (let i = 0; i < links.length; i += 4) {
    signal?.throwIfAborted()
    const batch = await Promise.all(links.slice(i, i + 4).map(async link => {
      try { return await describe(host, link, signal) } catch (error) {
        if (signal?.aborted || link.id === sessionId) throw error
        return null
      }
    }))
    rows.push(...batch.filter(Boolean))
  }
  const present = new Set(rows.map(row => row.id))
  for (const row of rows) if (!present.has(row.parentId)) delete row.parentId
  return { currentId: sessionId, versions: rows }
}

export async function openVersion(host, { sessionId, versionId }, signal) {
  signal?.throwIfAborted()
  const target = family(host, sessionId).find(row => row.id === versionId)
  if (!target) throw failure('not-found', 'This version is unavailable in this conversation')
  const ids = new Set([sessionId, versionId])
  if ([...ids].some(id => host.inFlight.has(id))) throw failure('busy', 'A session change is in progress')
  for (const id of ids) host.inFlight.add(id)
  try {
    const row = await describe(host, target, signal)
    signal?.throwIfAborted()
    host.assertSessionAccess(sessionId)
    host.assertSessionAccess(versionId)
    if (row.archived) await host.ctx.workspaceRegistry.unarchiveSession(versionId)
    return { sessionId: versionId }
  } finally { for (const id of ids) host.inFlight.delete(id) }
}
