import { advisorContext, advisorText, humanRequest } from './advisor-context.js'
import { taskBoundary } from './acceptance-state.js'
import { acceptanceSnapshot } from './acceptance-evidence.js'

export function compactContext(events, incoming = [], plan, evidence = [], trigger, acceptance) {
  const planning = trigger === 'plan'
  const delivery = trigger === 'delivery'
  const failures = trigger === 'failures'
  const log = events.map((e, i) => ({ ...e, seq: e.seq ?? i + 1 }))
  const { requests } = taskBoundary('', log)
  const start = requests[0]?.source.seq ?? Infinity
  const current = log.filter(e => e.seq >= start && e.type !== 'user/message')
  const lines = []
  const requirements = requests.map(row => row.text).concat(incoming.map(humanRequest).filter(Boolean))
  const constraints = requirements.flatMap(text => text.split(/[。\n]+/u)).filter(line => /禁止|不得|不要|不能|不允许|只读|只分析|do not|without|must not|never|read.only/iu.test(line))
  if (constraints.length) lines.push('Constraints: ' + advisorText([...new Set(constraints)].join('\n'), 1800))
  if (requirements.length) lines.push('Original request: ' + advisorText(requirements[0], planning ? 4200 : 2200))
  if (requirements.length > 1) lines.push('Latest requirements: ' + advisorText(requirements.slice(1).reverse().join('\n'), 2400))
  if (delivery && acceptance) {
    const gaps = acceptanceSnapshot(acceptance.sessionId, log, acceptance).filter(row => !['cancelled', 'verified'].includes(row.status))
    if (gaps.length) lines.push('Unverified requirements: ' + advisorText(gaps.map(row => row.description).join('\n'), 1600))
  }
  if (plan?.text) lines.push('Current plan: ' + advisorText(plan.text, planning ? 3200 : 1000))
  const recent = advisorContext(current.filter(e => e.type === 'tool/call' || e.type === 'tool/result')).split('\n')
  const results = recent.filter(line => line.startsWith('Tool: ')).slice(-8)
  if (!planning && results.length) lines.push(results.join('\n'))
  const latest = current.findLast(e => e.type === 'assistant/message' && !e.data?.interrupted && (!e.surfaceOp || e.surfaceOp === 'append')
    && e.data?.message?.content?.some(block => block.type === 'text' && block.text?.trim()))
  if (latest) lines.push(advisorText(advisorContext([latest]), delivery ? 3600 : 1800))
  if (!planning) {
    const ordered = [...new Set(evidence)].sort((a, b) => Number(b.startsWith('Recent failed')) - Number(a.startsWith('Recent failed')))
    for (const section of ordered) lines.push(advisorText(section, failures ? 6000 : 4200))
  }
  return advisorText(lines.join('\n'), planning ? 12288 : 20480)
}
