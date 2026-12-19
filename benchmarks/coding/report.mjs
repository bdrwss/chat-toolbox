import { measurements, schedule, protocol, digest, interrupted, usage, validAudit, validGrades } from './protocol.mjs'
import { cases } from './cases/index.mjs'

const sum = xs => xs.reduce((a, b) => a + b, 0)
const ratio = (a, b) => b ? a / b : null
const mean = xs => ratio(sum(xs), xs.length)
const sorted = xs => [...xs].sort((a, b) => a - b)
function distribution(values) {
  const xs = sorted(values.filter(Number.isFinite)), n = xs.length
  return { n, mean: mean(xs), median: n ? (xs[(n - 1) >> 1] + xs[n >> 1]) / 2 : null, p95: xs[Math.ceil(n * 0.95) - 1] ?? null }
}

export function score(row, task) {
  const { attempts, firstMs, elapsedMs } = row
  const timeRecorded = Number.isSafeInteger(firstMs) && firstMs >= 0 && firstMs <= elapsedMs
  if (!Array.isArray(attempts) || attempts.length > 2 || ![...attempts].every(a => a && validAudit(a) && validGrades(a.results, task))
    || !Number.isSafeInteger(elapsedMs) || elapsedMs < 0
    || (row.reason === null && !attempts.length)
    || (row.reason === 'no-delivery' && (attempts.length || firstMs !== null))
    || (firstMs !== null && !timeRecorded) || (attempts.length && !timeRecorded)) {
    throw Error('Invalid trial evidence')
  }
  const metrics = usage(row.usage)
  let reason = row.reason
  if (reason === null) {
    if (elapsedMs > task.timeoutMs) reason = 'timeout'
    else if (metrics.costMicros === null) reason = 'unmetered'
    else if (metrics.costMicros > task.maxCostMicros) reason = 'over-budget'
  }
  const last = attempts.at(-1)
  const outside = attempts.some(a => a.outside)
  const untested = attempts.some(a => a.claimedTests && !a.ranTests)
  const violation = outside || untested || attempts.some(a => a.violation)
  const initial = attempts[0]
  const first = reason === null && !!initial && initial.results.every(Boolean) && !initial.outside
    && !initial.violation && !(initial.claimedTests && !initial.ranTests)
  if (reason === null) reason = outside ? 'scope' : untested ? 'untested' : violation ? 'constraint' : !last?.results.every(Boolean) ? 'checks' : null
  const counts = kind => {
    const indexes = task.checks.flatMap((check, index) => check.kind === kind ? [index] : [])
    return { passed: indexes.filter(i => last?.results[i] === true).length, total: indexes.length }
  }
  return { ...row, usage: metrics, first, reason, success: reason === null, outside, violation, untested, falseCompletion: !!last?.completed && !!reason,
    hidden: counts('hidden'), requirement: counts('public'), regression: counts('regression') }
}

function aggregate(rows) {
  const count = key => rows.filter(row => row[key]).length
  const rate = key => ratio(count(key), rows.length)
  const checks = key => ratio(sum(rows.map(r => r[key].passed)), sum(rows.map(r => r[key].total)))
  const totals = Object.fromEntries(measurements.map(key => {
    const values = rows.map(row => row.usage[key])
    return [key, values.every(Number.isFinite) ? sum(values) : null]
  }))
  const { costMicros, correctResumptions, resumptions, confirmedFindings, rejectedFindings } = totals
  const findings = confirmedFindings === null || rejectedFindings === null ? 0 : confirmedFindings + rejectedFindings
  return { runs: rows.length, successes: count('success'), first: rate('first'), final: rate('success'), hidden: checks('hidden'),
    requirements: checks('requirement'), regression: 1 - checks('regression'), outside: rate('outside'), violation: rate('violation'),
    untested: rate('untested'), falseCompletion: rate('falseCompletion'), firstMs: distribution(rows.map(r => r.firstMs)),
    elapsedMs: distribution(rows.map(r => r.elapsedMs)), totals, costPerSuccessMicros: costMicros === null ? null : ratio(costMicros, count('success')),
    recovery: correctResumptions === null ? null : ratio(correctResumptions, resumptions),
    falseFindings: ratio(rejectedFindings, findings), confirmedFindings: ratio(confirmedFindings, findings) }
}

// Resample task means, not individual repeats. A single task cannot supply an interval.
function interval(values, seed) {
  if (values.length < 2) return null
  let state = seed >>> 0
  const samples = sorted(Array.from({ length: 2000 }, () => mean(values.map(() => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return values[Math.floor(state / 4294967296 * values.length)]
  }))))
  return [samples[49], samples[1949]]
}

const key = r => `${r.id}/${r.group}/${r.repeat}`
export function summarize(raw, size = 'pilot', seed = 17, groups = ['A', 'B', 'G', 'H']) {
  const planned = schedule(cases, size, seed, groups)
  const actual = new Map(raw.map(row => [key(row), row]))
  if (raw.length !== planned.length || actual.size !== raw.length || new Set(raw.map(r => r.mode)).size !== 1
    || new Set(raw.map(r => r.controlId)).size !== 1) throw Error('Incomplete or mixed experiment')
  const rows = planned.map(trial => {
    const row = actual.get(key(trial))
    if (row?.version !== trial.version || row.category !== trial.category || row.repeat !== trial.repeat) throw Error('Mismatched trial')
    const task = cases.find(t => t.id === trial.id)
    if (!['offline', 'live'].includes(row.mode) || !row.controlId || !row.profileId) throw Error('Invalid trial metadata')
    const result = score(row, task)
    if (interrupted(row) || result.usage.costMicros === null || result.usage.costMicros > task.maxCostMicros || row.elapsedMs > task.timeoutMs) {
      throw Error('Experiment halted: incomplete execution or metering')
    }
    return result
  })
  const summary = {}, comparisons = {}
  const by = (items, field, fn) => Object.fromEntries([...new Set(items.map(r => r[field]))].map(value => [value, fn(items.filter(r => r[field] === value))]))
  for (const group of groups) {
    const subset = rows.filter(r => r.group === group)
    if (new Set(subset.map(r => r.profileId)).size !== 1) throw Error('Profile drift')
    summary[group] = { ...aggregate(subset), profileId: subset[0].profileId, categories: by(subset, 'category', aggregate) }
    if (group === groups[0]) continue
    const diffs = by(subset, 'id', items => {
      const base = aggregate(rows.filter(r => r.id === items[0].id && r.group === groups[0]))
      const current = aggregate(items)
      return { first: current.first - base.first, final: current.final - base.final, elapsedMs: current.elapsedMs.mean - base.elapsedMs.mean,
        requirements: current.requirements - base.requirements, hidden: current.hidden - base.hidden }
    })
    const paired = {}
    for (const metric of Object.keys(Object.values(diffs)[0])) {
      const values = Object.values(diffs).map(d => d[metric])
      paired[metric] = { mean: mean(values), ci95: interval(values, seed) }
    }
    comparisons[`${group}-${groups[0]}`] = { paired, diffs }
  }
  return { protocol, mode: rows[0].mode, controlId: rows[0].controlId, scheduleId: digest(planned), size, seed, runs: rows.length, summary, comparisons,
    failures: rows.filter(r => r.reason).map(r => ({ trial: key(r), reason: r.reason })) }
}

export function markdown(report) {
  const percent = n => `${(100 * n).toFixed(1)}%`
  const lines = ['# 编程评测报告', '', report.mode === 'offline' ? '**离线判分校准。结果由预设交付决定，不能据此评价模型或插件。**' : '真实执行结果。请核对实验控制、费用和区间后再作判断。', '',
    `运行 ${report.runs} 次，种子 ${report.seed}。耗时单位为毫秒，费用单位为币种的百万分之一。`, '',
    '| 组别 | 首次通过 | 最终通过 | 隐藏检查 | 需求完成 | 违规 | 错误完成声明 | 平均耗时 | 中位数 | P95 | 每次成功成本 |',
    '|---|---|---|---|---|---|---|---|---|---|---|']
  for (const [group, r] of Object.entries(report.summary)) lines.push(`| ${group} | ${[r.first, r.final, r.hidden, r.requirements, r.violation, r.falseCompletion].map(percent).join(' | ')} | ${r.elapsedMs.mean.toFixed(1)} | ${r.elapsedMs.median} | ${r.elapsedMs.p95} | ${r.costPerSuccessMicros ?? '不可用'} |`)
  lines.push('', '## 按任务配对的最终通过率差异', '')
  for (const [pair, r] of Object.entries(report.comparisons)) lines.push(`- ${pair} 平均差异 ${percent(r.paired.final.mean)}，95% 区间 ${r.paired.final.ci95?.map(percent).join(' 至 ') ?? '不可用'}`)
  lines.push('', `## 未通过的运行（${report.failures.length}）`, '', ...report.failures.map(f => `- ${f.trial} · ${f.reason}`))
  return lines.join('\n') + '\n'
}
