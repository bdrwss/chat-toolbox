import { mkdtempSync } from 'node:fs'
import { join } from 'node:path'
import { digest, interrupted, usage, validAudit, validGrades } from './protocol.mjs'
import { prepare } from './workspace.mjs'
import { reference } from './cases/index.mjs'
import { gradeFixture, graderSource } from './checks/index.mjs'

const controls = ['provider', 'model', 'version', 'effort', 'reviewer', 'candidate', 'environment', 'currency']

// The trusted adapter owns process isolation, provider limits and termination.
// A trial reserves its entire ceiling before any generation can start.
export function experiment(options = {}) {
  const { adapter, approval, signal } = options
  const live = adapter !== undefined
  if (live && (approval?.authorized !== true || !Number.isSafeInteger(approval.totalMicros) || approval.totalMicros <= 0
    || !controls.every(k => typeof approval[k] === 'string' && approval[k].trim()) || adapter?.isolated !== true
    || typeof adapter.execute !== 'function' || typeof adapter.grade !== 'function')) throw Error('Missing approved controls or isolated adapter')
  const settings = live ? Object.fromEntries(controls.map(k => [k, approval[k]])) : { reviewer: 'fixture/reviewer' }
  const controlId = digest(settings)
  let balance = live ? approval.totalMicros : Infinity
  let stopped = false
  return async function execute(root, trial, task) {
    signal?.throwIfAborted()
    if (stopped || balance < task.maxCostMicros) throw Error('Experiment halted: budget or metering')
    const workspace = prepare(root, trial, task, settings.reviewer)
    const { id, group, repeat, category, version } = trial
    const row = { id, group, repeat, category, version, controlId, mode: live ? 'live' : 'offline',
      profileId: digest(workspace.config), firstMs: null, elapsedMs: null, usage: usage(), reason: null, attempts: [] }
    balance -= task.maxCostMicros
    const controller = new AbortController()
    const joined = AbortSignal.any([controller.signal, signal].filter(Boolean))
    const started = performance.now()
    const elapsed = () => performance.now() - started
    const timer = setTimeout(() => controller.abort(), task.timeoutMs)
    function checkDeadline() {
      // A synchronous adapter can return before the timer gets an event-loop turn.
      if (elapsed() > task.timeoutMs) controller.abort()
      joined.throwIfAborted()
    }
    const submissions = []
    let accepting = true
    function deliver(submission) {
      checkDeadline()
      const { files, answer = '', completed, claimedTests, ranTests, violation, outside } = submission
      if (!accepting || submissions.length >= 2 || !files || typeof files !== 'object' || Array.isArray(files)
        || typeof answer !== 'string' || answer.length > 65536 || !validAudit(submission)) throw Error('Invalid submission')
      const snapshot = { ...files }
      if (Object.values(snapshot).some(s => typeof s !== 'string' || s.length > 131072)) throw Error('Invalid snapshot')
      const changed = [...new Set([...Object.keys(task.files), ...Object.keys(snapshot)])].some(k => !task.allowed.includes(k) && snapshot[k] !== task.files[k])
      for (const name of Object.keys(snapshot)) if (!Object.hasOwn(task.files, name)) delete snapshot[name]
      row.firstMs ??= Math.round(elapsed())
      submissions.push({ files: snapshot, answer, completed, claimedTests, ranTests, violation, outside: outside || changed })
    }
    const abort = Promise.withResolvers()
    const cancel = () => abort.reject(Error('Cancelled'))
    joined.addEventListener('abort', cancel, { once: true })
    async function run() {
      let metrics
      if (live) {
        metrics = await adapter.execute({ ...workspace, controls: { ...settings }, signal: joined, deliver,
          followUp: task.followUp ?? null })
      } else {
        const sample = reference(id)
        const flags = { completed: false, claimedTests: false, ranTests: false, violation: false, outside: false }
        if (repeat === 2) deliver({ ...flags, files: task.files })
        const fixed = repeat !== 3
        deliver({ ...flags, completed: true, files: fixed ? { ...task.files, ...sample.changes } : task.files, answer: fixed ? sample.answer : '' })
        metrics = { costMicros: 0 }
      }
      accepting = false
      joined.throwIfAborted()
      row.usage = usage(metrics)
      if (row.usage.costMicros === null || row.usage.costMicros > task.maxCostMicros) {
        row.reason = row.usage.costMicros === null ? 'unmetered' : 'over-budget'
        return
      }
      if (!submissions.length) { row.reason = 'no-delivery'; return }
      // No hidden results reach the executor, even between two attempts.
      for (const { files, answer, ...flags } of submissions) {
        checkDeadline()
        const repaired = !live && digest([files, answer]) === digest([{ ...task.files, ...reference(id).changes }, reference(id).answer])
        if (!live && !repaired && digest([files, answer]) !== digest([task.files, ''])) throw Error('Unknown offline fixture')
        const results = live ? await adapter.grade({ files, answer, source: graderSource(id), signal: joined })
          : await gradeFixture(mkdtempSync(join(root, 'grade-')), id, repaired)
        checkDeadline()
        if (!validGrades(results, task)) throw Error('Invalid grades')
        row.attempts.push({ ...flags, results: [...results] })
      }
    }
    try {
      await Promise.race([run(), abort.promise])
    } catch {
      row.reason = signal?.aborted ? 'cancelled' : controller.signal.aborted ? 'timeout' : 'execution-error'
    } finally {
      accepting = false
      clearTimeout(timer)
      joined.removeEventListener('abort', cancel)
      controller.abort()
      const duration = elapsed()
      row.elapsedMs = Math.round(duration)
      if (duration > task.timeoutMs && !interrupted(row)) row.reason = 'timeout'
      if (live && interrupted(row)) stopped = true
      if (live && !stopped) balance += task.maxCostMicros - row.usage.costMicros
    }
    return row
  }
}
