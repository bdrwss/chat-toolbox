import { advisorText } from './advisor-context.js'

// Source determines trust. Never accept a caller-supplied confidence or status.
const sources = {
  user: { constraint: 'required', decision: 'confirmed', task: 'pending', next: 'pending', uncertain: 'unverified' },
  tool: { failure: 'observed', test: 'passed' },
  assistant: { hypothesis: 'unverified', excluded: 'unverified', next: 'proposed' },
  advisor: { suggestion: 'proposed' },
}
const priority = ['constraint', 'decision', 'task', 'uncertain', 'test', 'failure', 'next', 'excluded', 'hypothesis', 'suggestion']
const limits = new Map([['decision', 12], ['failure', 8], ['test', 10]])

export function continuityRecord(source, kind, seq, text, version, time) {
  if (!Object.hasOwn(sources, source) || !Object.hasOwn(sources[source], kind) || !Number.isSafeInteger(seq) || seq < 0) return
  if (typeof text !== 'string' || text.includes('\0') || /```|~~~|-----BEGIN/u.test(text)) return
  const summary = advisorText(text, 512).replace(/\s+/gu, ' ')
  if (!summary) return
  const row = { source, kind, seq, summary, status: sources[source][kind] }
  if (source === 'tool') {
    if (!Number.isSafeInteger(version) || version < 0 || version > seq) return
    row.version = version
    if (Number.isSafeInteger(time) && time >= 0) row.time = time
  }
  return row
}

// Rebuilt only from the current branch. Keep the most recent evidence per item.
export function activeRecords(rows, version) {
  const selected = [], seen = new Set(), counts = new Map()
  const rank = row => row.source === 'tool' && row.version !== version ? priority.length : priority.indexOf(row.kind)
  for (const row of rows.filter(Boolean).sort((a, b) => rank(a) - rank(b) || b.seq - a.seq)) {
    const key = row.kind + '\n' + row.summary
    const count = counts.get(row.kind) ?? 0
    if (seen.has(key) || count >= (limits.get(row.kind) ?? 64)) continue
    seen.add(key)
    counts.set(row.kind, count + 1)
    selected.push(row.source === 'tool' && row.version !== version ? { ...row, status: 'historical' } : row)
    if (selected.length === 64) break
  }
  return selected
}
