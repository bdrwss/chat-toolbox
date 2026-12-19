import { createHash } from 'node:crypto'

export const protocol = 1
export const categories = ['simple', 'feature', 'debugging', 'refactor', 'continuity', 'constraints']
export const primary = ['A', 'B', 'G', 'H']
export const groups = [...'ABCDEFGHI']
export const baseline = '4588ef0428422be82d50626f7d1eb3450bf85555'
export const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex')
const text = value => typeof value === 'string' && value.trim() && !value.includes('\0')
const unique = list => Array.isArray(list) && list.length === new Set(list).size
const filename = name => /^[a-z][a-z0-9-]{0,48}\.mjs$/u.test(name) && !/^(?:con|prn|aux|nul|com\d|lpt\d)\./u.test(name)

export function validateCase(task) {
  const { id, category, prompt, files, allowed, forbidden, checks, timeoutMs, maxCostMicros } = task
  if (!categories.includes(category) || !new RegExp(`^${category}-[0-9]{2}$`, 'u').test(id) || !text(prompt)) throw Error('Invalid task identity')
  if (!files || !Object.keys(files).length || !Object.entries(files).every(([key, value]) => filename(key) && text(value))
    || !unique(allowed) || !allowed.every(key => Object.hasOwn(files, key)) || !unique(forbidden) || !forbidden.length || !forbidden.every(text)) throw Error('Invalid workspace scope')
  if (!Array.isArray(checks) || !unique(checks.map(c => c.id)) || !checks.every(c => text(c.id) && ['public', 'hidden', 'regression'].includes(c.kind))
    || !['public', 'hidden', 'regression'].every(kind => checks.some(c => c.kind === kind))) throw Error('Invalid checks')
  if (![timeoutMs, maxCostMicros].every(n => Number.isSafeInteger(n) && n > 0)) throw Error('Invalid budget')
  return digest(task)
}

// Seeded shuffle within task/repeat blocks keeps paired comparisons together.
export function schedule(tasks, size = 'pilot', seed = 17, profiles = primary) {
  if (!['pilot', 'formal'].includes(size) || !Number.isSafeInteger(seed) || !unique(profiles) || !profiles.length || !profiles.every(g => groups.includes(g))) throw Error('Invalid experiment')
  if (!unique(tasks.map(t => t.id))) throw Error('Duplicate task')
  const versions = new Map(tasks.map(task => [task.id, validateCase(task)]))
  let state = seed >>> 0
  const shuffle = values => {
    const result = [...values]
    for (let i = result.length - 1; i > 0; i--) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0
      const j = Math.floor((state / 4294967296) * (i + 1))
      ;[result[i], result[j]] = [result[j], result[i]]
    }
    return result
  }
  const count = size === 'pilot' ? 2 : 5
  const selected = categories.flatMap(category => {
    const cases = tasks.filter(t => t.category === category).sort((a, b) => a.id.localeCompare(b.id))
    if (cases.length < count) throw Error('Incomplete category: ' + category)
    return cases.slice(0, count)
  })
  const trials = []
  for (let repeat = 1; repeat <= (size === 'pilot' ? 3 : 5); repeat++) {
    for (const task of shuffle(selected)) for (const group of shuffle(profiles)) {
      trials.push({ id: task.id, category: task.category, version: versions.get(task.id), repeat, group })
    }
  }
  return trials
}

export const measurements = ['mainInputTokens', 'mainOutputTokens', 'auxTokens', 'costMicros', 'toolCalls', 'repeatedCalls', 'interventions',
  'advisorWaitMs', 'advisorCalls', 'invalidAdvisorCalls', 'confirmedFindings', 'rejectedFindings', 'resumptions', 'correctResumptions',
  'reexplorations', 'forgottenConstraints', 'lostProgress', 'staleTasks']

export const interrupted = row => row.reason !== null && row.reason !== 'no-delivery'
export const validAudit = row => [row.completed, row.claimedTests, row.ranTests, row.violation, row.outside].every(v => typeof v === 'boolean')
export const validGrades = (results, task) => Array.isArray(results) && results.length === task.checks.length && [...results].every(v => typeof v === 'boolean')

export function usage(input = {}) {
  const result = {}
  for (const key of measurements) {
    const value = input[key] ?? null
    if (value !== null && (!Number.isSafeInteger(value) || value < 0)) throw Error('Invalid measurement: ' + key)
    result[key] = value
  }
  for (const [part, total] of [['repeatedCalls', 'toolCalls'], ['invalidAdvisorCalls', 'advisorCalls'], ['correctResumptions', 'resumptions']]) {
    if (result[part] !== null && result[total] !== null && result[part] > result[total]) throw Error('Inconsistent counts')
  }
  return result
}
