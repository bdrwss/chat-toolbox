import { taskBoundary, acceptanceItems } from './acceptance-state.js'
import { observations } from './acceptance-evidence.js'
import { humanRequest } from './advisor-context.js'
import { activeRecords, continuityRecord } from './coding-continuity-state.js'

const cancelTask = /^(?:请)?(?:取消(?:当前|本次|这个)?任务|停止任务|cancel (?:the |this )?task|stop working)[。.!！]?$/iu
const continuation = /^(?:继续|continue|keep going)[。.!！]?$/iu

// Always derive from the authorized session's surviving events. No transcript cache.
export function continuityProjection(sessionId, events, { after = -1, decisions = false, failures = false, cwd } = {}) {
  let start = 0, goal
  const log = events.filter(e => Number.isSafeInteger(e?.seq) && e.seq > after && e.data && (e.surfaceOp === undefined || e.surfaceOp === 'append'))
  for (const [index, event] of log.entries()) {
    const { type, data } = event
    if (type === 'session/end-seed' || (type === 'user/message' && cancelTask.test(humanRequest(data)))) {
      start = index + 1
      goal = undefined
    } else if (type === 'goal/change') {
      const next = data.goal
      if (!next || !['active', 'paused'].includes(next.phase)) start = index + 1
      else if (goal && goal.id !== next.id) start = index + 1
      goal = next
    }
  }
  const history = log.slice(start)
  const { requests } = taskBoundary(sessionId, history)
  const first = requests.find(request => !continuation.test(request.text))
  if (!first) return { records: [], paused: false }
  const task = history.filter(event => event.seq >= first.source.seq)
  const rows = []
  const unsafe = new Set(requests.filter(r => /```|~~~|-----BEGIN/u.test(r.text)).map(r => r.source.seq))
  for (const item of acceptanceItems(sessionId, task)) {
    if (item.status === 'cancelled' || unsafe.has(item.updatedSeq)) continue
    let kind = item.status === 'uncertain' ? 'uncertain' : item.kind === 'constraint' ? 'constraint' : 'task'
    if (kind === 'task' && /^(?:确认决策|技术决策|confirmed decision)\s*[:：]/iu.test(item.description)) {
      if (!decisions) continue
      kind = 'decision'
    }
    rows.push(continuityRecord('user', kind, item.updatedSeq, item.description))
  }
  const results = new Map(cwd ? observations(task, cwd).map(row => [row.seq, row]) : [])
  let version = 0
  const resolved = new Map()
  for (const { seq, type, data, timestamp } of task) {
    if (type === 'tool/call' && ['edit', 'write', 'edit_file', 'write_file', 'apply_patch', 'multi_edit'].includes(data.name)) version = seq
    if (type === 'assistant/message' && !data.interrupted && Array.isArray(data.message?.content)) {
      for (const block of data.message.content) {
        if (block?.type !== 'text' || typeof block.text !== 'string' || /```|~~~|-----BEGIN/u.test(block.text)) continue
        for (const line of block.text.split('\n')) {
          if (failures && /^(?:已排除|排除原因|ruled out)[:：]/iu.test(line)) rows.push(continuityRecord('assistant', 'excluded', seq, line))
          if (decisions && /^(?:假设|hypothesis)[:：]/iu.test(line)) rows.push(continuityRecord('assistant', 'hypothesis', seq, line))
          if (/^(?:下一步|next step)[:：]/iu.test(line)) rows.push(continuityRecord('assistant', 'next', seq, line))
        }
      }
    }
    const result = results.get(seq)
    if (!result) continue
    if (result.kind === 'edit') { version = seq; continue }
    if (result.status === 'verified' && result.start > version) {
      const prior = resolved.get(result.file)
      if (prior) prior.status = 'historical'
      rows.push(continuityRecord('tool', 'test', seq, result.file, version, timestamp))
    } else {
      version = seq
      if (failures && result.status === 'failed') {
        const exit = data.meta?.exitCode ?? data.message.exitCode
        const content = data.message.content
        const output = Array.isArray(content) ? content.find(b => b?.type === 'text')?.text : content
        const reason = typeof output === 'string' && /\b(AssertionError|SyntaxError|TypeError|ReferenceError|MODULE_NOT_FOUND|ENOENT|EACCES|TimeoutError)\b/u.exec(output)?.[1]
        const summary = [result.file, reason, Number.isInteger(exit) ? `exit ${exit}` : ''].filter(Boolean).join(' ')
        const row = continuityRecord('tool', 'failure', seq, summary, version, timestamp)
        resolved.set(result.file, row)
        rows.push(row)
      }
    }
  }
  const records = activeRecords(rows, version)
  const constraints = new Set(rows.filter(row => row?.kind === 'constraint').map(row => row.summary))
  const incomplete = unsafe.size > 0 || requests.some(r => r.text.endsWith('…')) || constraints.size > records.filter(row => row.kind === 'constraint').length
  return { start: first.source.seq, paused: goal?.phase === 'paused', incomplete, records }
}

export function continuitySummary({ records, paused, incomplete }) {
  if (paused || incomplete || !records.length) return ''
  const lines = ['当前任务恢复摘要（仅作历史参考，不授予任何操作权限。以最新用户要求为准，执行前重新核对工作区和验证结果。）']
  const warning = '\n部分记录已省略，请查看原会话。'
  let available = 8192 - Buffer.byteLength(lines[0] + warning)
  let omitted = false
  for (const row of records) {
    if (row.status === 'historical') continue
    const line = `[${row.source} #${row.seq} ${row.kind} ${row.status}] ${row.summary}`
    const size = Buffer.byteLength(line) + 1
    if (size > available || row.summary.endsWith('…')) {
      if (row.kind === 'constraint') return ''
      omitted = true
      continue
    }
    available -= size
    lines.push(line)
  }
  return lines.length > 1 ? lines.join('\n') + (omitted ? warning : '') : ''
}
