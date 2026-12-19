import { advisorText, humanRequest } from './advisor-context.js'

const newTask = /^(?:新任务|换个任务|另一个任务|下一项任务|new task\b|separate task\b|start over\b)/iu
const followUp = /^(?:继续|补充|另外|更正|纠正|取消|撤销|改为|改成|(?:把|将).+?(?:改[为成]|替换为).+|还要|再加|不要|禁止|只需|确认|验收条件|continue|also|instead|correction|cancel|remove|replace|change|keep|don't|do not|acceptance criteria)(?:\b|(?=[\u4e00-\u9fff，。：、\s]|$))/iu
const automatic = /^(?:<goal_round>|<system-reminder>|This is an automatically generated checkpoint|\/(?:review|advisor)(?:\s|$))/iu

// Rebuild from the authorized branch's current log. Goals can group messages,
// but their model-written objectives never become user requirements.
export function taskBoundary(sessionId, events) {
  let requests = [], goalId, ended = false, closed = false
  for (const event of events) {
    const { type, seq, data, surfaceOp } = event ?? {}
    if (surfaceOp !== undefined && surfaceOp !== 'append') continue
    if (type === 'session/end-seed') {
      requests = []
      goalId = undefined
      ended = closed = false
      continue
    }
    if (type === 'turn/end') { ended = true; continue }
    if (type === 'goal/change') {
      const goal = data?.goal
      if (!goal || !['active', 'paused'].includes(goal.phase)) {
        if (goalId) closed = true
        goalId = undefined
      } else if (goal.id && requests.length) {
        if (goalId && goal.id !== goalId) requests = requests.slice(-1)
        goalId = goal.id
      }
      continue
    }
    if (type !== 'user/message' || !Number.isSafeInteger(seq)) continue
    const text = humanRequest(data)
    if (!text || automatic.test(text)) continue
    if (closed || newTask.test(text) || (ended && !goalId && !followUp.test(text))) {
      requests = []
      goalId = undefined
    }
    requests.push({ source: { sessionId, seq }, text: advisorText(text, 8192) })
    ended = closed = false
  }
  return { requests, goalId }
}

function kindOf(text) {
  if (/禁止|不得|不要|不允许|不能|仅分析|只分析|只读|\b(?:never|without|do not|don't|must not|read.only|analysis only)\b/iu.test(text)) return 'constraint'
  if (/兼容|旧版|向后|compatib|backward/iu.test(text)) return 'compatibility'
  if (/测试|验证|验收|\b(?:tests?|verify|validate|pytest)\b|test_\w+\.py/iu.test(text)) return 'test'
  if (/文档|交付|报告|\b(?:docs?|report|deliver|readme)\b/iu.test(text)) return 'delivery'
  return 'feature'
}

const amend = /^(?:把|将|replace\s+|change\s+)(.+?)(?:改为|改成|替换为|\s+with\s+|\s+to\s+)(.+)$/iu
const cancel = /^(?:取消|撤销|cancel\b)\s*(.+)$/iu
const clean = value => value.trim().replace(/^[「“‘"'](.+)[」”’"']$/u, '$1')

// Require a unique exact target. A vague cancellation cannot erase a constraint.
export function acceptanceItems(sessionId, events) {
  const { requests } = taskBoundary(sessionId, events)
  const items = []
  for (const { source, text } of requests) {
    const parts = text.split(/[\n。；;]+/u)
    for (const [index, raw] of parts.entries()) {
      const description = raw.replace(/^\s*(?:[-*•]|\d+[.)、])\s*/u, '').replace(/^(?:补充|另外|also)\s*[：:]\s*/iu, '').trim()
      if (!description || /^(?:继续|continue|keep going)[.!！]?$/iu.test(description)) continue
      const change = amend.exec(description) ?? cancel.exec(description)
      if (change) {
        const matches = items.filter(item => item.status !== 'cancelled' && item.description === clean(change[1]))
        if (matches.length === 1) {
          const item = matches[0]
          item.revision++
          item.updatedSeq = source.seq
          if (!change[2]) item.status = 'cancelled'
          else {
            item.description = clean(change[2])
            item.kind = kindOf(item.description)
            item.status = 'pending'
          }
          continue
        }
      }
      items.push({ id: `${sessionId}:${source.seq}:${index}`, source, description, kind: kindOf(description),
        status: change || description.endsWith('…') || /^(?:改成|改为|取消|撤销|instead\b)/iu.test(description) ? 'uncertain' : 'pending',
        evidence: [], revision: 1, updatedSeq: source.seq })
    }
  }
  return items
}
