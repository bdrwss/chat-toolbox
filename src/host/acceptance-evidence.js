import { acceptanceItems } from './acceptance-state.js'
import { relatedTest, toolEvidence } from './test-evidence.js'

const pathPattern = /[\w-][\w.-]*(?:\/[\w.-]+)*\.[a-z0-9]{1,12}\b/giu

// Keep only references to successful edits and paired, scoped test runs.
export function observations(events, cwd) {
  const calls = new Map(), rows = []
  for (const event of events) {
    const { type, seq, surfaceOp, data } = event
    if (!Number.isSafeInteger(seq) || !data || (surfaceOp !== undefined && surfaceOp !== 'append')) continue
    if (type === 'session/end-seed') { calls.clear(); rows.length = 0; continue }
    const row = toolEvidence(calls, event, cwd)
    if (!row || row.kind === 'shell') continue
    const { files, ...evidence } = row
    if (row.kind === 'test' && (files.length !== 1 || !['node --test', 'pytest', 'python -m pytest'].includes(row.runner))) continue
    for (const file of files) rows.push({ ...evidence, file })
  }
  return rows
}

export function acceptanceSnapshot(sessionId, events, { evidence = false, cwd, reviews = [] } = {}) {
  const items = acceptanceItems(sessionId, events)
  if (!evidence || !cwd) return items
  const rows = observations(events, cwd)
  for (const item of items) {
    if (item.status !== 'pending') continue
    const files = new Set(item.description.match(pathPattern))
    if (!files.size) continue
    const task = item.description.replace(/`/gu, '').trim()
    const run = /^(?:运行|执行|验证|run\b|execute\b)\s*(?:(node --test|pytest|python -m pytest)\s+)?([\w./-]+)\.?$/iu.exec(task)
    let changed = item.updatedSeq, tested = -1
    for (const row of rows) {
      const related = !!run && item.kind === 'test' && row.kind === 'edit' && [...files].some(path => relatedTest(path, row.file))
      if (row.seq <= changed || (!files.has(row.file) && !related)) continue
      // An edit changes the version when it finishes. A test must start on that version.
      if (row.kind === 'test' && (row.start <= Math.max(changed, tested) || (run?.[1] && run[1] !== row.runner))) continue
      item.evidence.push({ kind: row.kind, seq: row.seq })
      if (row.kind === 'edit') {
        changed = row.seq
        item.status = item.kind === 'constraint' ? 'uncertain' : 'modified'
      } else if (item.kind === 'test' && files.size === 1 && run?.[2].replace(/\.$/u, '') === row.file) {
        tested = row.start
        item.status = row.status
      }
    }
    for (const row of reviews) {
      if (row.seq >= changed && files.has(row.file)) item.evidence.push({ kind: 'review', seq: row.seq })
    }
    item.evidence = item.evidence.slice(-6)
  }
  return items
}
