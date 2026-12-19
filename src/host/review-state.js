import { createHash, randomUUID } from 'node:crypto'
import { enabled } from '../config/domains.js'
import { failure } from '../shared/remote-error.js'
import { evidenceWorkspace, readDiff } from './change-evidence.js'

// Only the most recent review for a live agent can authorize a later operation.
const reviews = new WeakMap()
const lifetime = 15 * 60_000

function fingerprint(diff) {
  if (!diff.trim() || diff.includes('[Evidence truncated]') || diff.includes('�') || /^Binary files /m.test(diff)) return
  return createHash('sha256').update(diff).digest('hex')
}

export function selectedPatch(diff, rows) {
  const headers = new Set(rows.map(row => `diff --git a/${row.file} b/${row.file}`))
  return diff.split('\n\nUntracked files (names only')[0].split(/(?=^diff --git )/m)
    .filter(chunk => headers.has(chunk.split('\n', 1)[0])).map(chunk => chunk.trimEnd()).join('\n')
}

export function fileRevision(diff, row) {
  return fingerprint(selectedPatch(diff, [row]))
}

export function beginReview(agent) {
  if (!agent) return
  const batch = { seq: agent.session?.seq }
  reviews.set(agent, batch)
  return batch
}

export function issueFindings(batch, agent, sessionId, cwd, diff, findings) {
  const revision = fingerprint(diff)
  if (!batch || reviews.get(agent) !== batch || !revision) return findings.map(item => ({ ...item, status: 'stale' }))
  const rows = findings.map(item => ({ ...item, id: randomUUID(), revision, status: 'pending' }))
  Object.assign(batch, { sessionId, cwd, revision, expires: Date.now() + lifetime, rows })
  return rows.map(row => ({ ...row }))
}

export function reviewReferences(agent, sessionId, cwd) {
  const batch = reviews.get(agent)
  if (!batch?.rows || batch.sessionId !== sessionId || batch.cwd !== cwd || Date.now() >= batch.expires
    || !Number.isSafeInteger(batch.seq) || batch.seq > agent.session.seq) return []
  return batch.rows.filter(row => row.status !== 'stale').map(row => ({ file: row.file, seq: batch.seq }))
}

export async function currentFindings(service, sessionId, ids, signal, tracking = false) {
  const { agent, cwd } = evidenceWorkspace(service, sessionId)
  const batch = reviews.get(agent)
  const stale = () => failure('stale', 'Run a new review before using these findings')
  function check() {
    signal.throwIfAborted()
    if (!enabled(service.config, 'reviewEnabled') || !enabled(service.config, 'reviewFindingsEnabled')) throw failure('disabled', 'Structured review is off')
    if (!batch?.rows || batch.sessionId !== sessionId || batch.cwd !== cwd || reviews.get(agent) !== batch || Date.now() >= batch.expires) throw stale()
  }
  check()
  const selected = batch.rows.filter(row => ids.includes(row.id))
  if (!ids.length || selected.length !== ids.length) throw stale()
  const diff = await readDiff(cwd, signal)
  const revision = fingerprint(diff)
  check()
  const current = evidenceWorkspace(service, sessionId)
  if (current.agent !== agent || current.cwd !== cwd || !revision || (!tracking && revision !== batch.revision)) {
    for (const row of batch.rows) row.status = 'stale'
    throw stale()
  }
  if (selected.some(row => row.status === 'stale')) throw stale()
  return { agent, rows: selected, diff, cwd, revision, batch }
}
