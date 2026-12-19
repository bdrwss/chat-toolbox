import { enabled } from '../config/domains.js'
import { failure } from '../shared/remote-error.js'

const stores = new WeakMap()
const counters = () => ({ advisor: 0, review: 0, elapsedMs: 0, bytes: 0, omissions: 0,
  manual: 0, plan: 0, decision: 0, failures: 0, changes: 0, complex: 0, delivery: 0, duplicate: 0, budget: 0 })

export function diagnosticsEnabled(service) {
  if (enabled(service.config, 'codingDiagnosticsEnabled')) return true
  stores.delete(service)
  return false
}

export function recordCost(service, agent, reason, context = '') {
  if (!agent || !diagnosticsEnabled(service)) return
  if (!stores.has(service)) stores.set(service, new WeakMap())
  const store = stores.get(service)
  if (!store.has(agent)) store.set(agent, counters())
  const row = store.get(agent)
  if (!Object.hasOwn(row, reason)) return
  row[reason]++
  if (reason === 'duplicate' || reason === 'budget') return
  if (reason !== 'review') row.advisor++
  row.bytes += Buffer.byteLength(context)
  row.omissions += context.match(/\[Evidence truncated\]|\[Some earlier context omitted\]|\[Some workspace evidence unavailable or excluded\]|…/gu)?.length ?? 0
  const start = Date.now()
  return () => {
    if (diagnosticsEnabled(service) && stores.get(service) === store) row.elapsedMs += Math.max(0, Date.now() - start)
  }
}

export async function measureReview(service, agent, patch, run) {
  const finish = recordCost(service, agent, 'review', patch)
  try { return await run() } finally { finish?.() }
}

export function codingReport(service, { sessionId }, signal) {
  signal?.throwIfAborted()
  service.assertSessionAccess(sessionId)
  if (!diagnosticsEnabled(service)) throw failure('disabled', 'Diagnostics disabled')
  const agent = service.ctx.agents.get(sessionId)
  if (agent?.session?.id !== sessionId) throw failure('unavailable', 'Open the session first')
  return { ...(stores.get(service)?.get(agent) ?? counters()) }
}
