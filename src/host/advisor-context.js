// The reviewer sees only human requests, visible replies, task snapshots and
// tool outcomes. Never serialize a session event, tool payload or stream.
const MAX_BYTES = 48 * 1024
const MAX_ROWS = 32
const bytes = text => Buffer.byteLength(text, 'utf8')

export function advisorText(input, limit = 6000) {
  if (typeof input !== 'string') return ''
  const clean = input.trim()
    .replace(/-----BEGIN [^-\n]*PRIVATE KEY-----[\s\S]*?(?:-----END [^-\n]*PRIVATE KEY-----|$)/giu, '[redacted]')
    .replace(/\b(?:Bearer|Basic)\s+[\w.+~\-/=]+/giu, '[redacted]')
    .replace(/\b(?:sk-[\w-]{8,}|gh[pousr]_[\w-]{8,}|github_pat_[\w-]{8,}|AKIA[\dA-Z]{16})\b/gu, '[redacted]')
    .replace(/(\b(?:set-cookie|cookie|authorization)\s*:\s*)[^\r\n]+/giu, '$1[redacted]')
    .replace(/(\b[\w-]{0,64}(?:api[_-]?key|passw(?:or)?d|token|secret|authorization|cookie)["']?\s*[:=]\s*)(?:"[^"\n]*"|'[^'\n]*'|[^\s&,;]+)/giu, '$1[redacted]')
    .replace(/(https?:\/\/)[^:\s/@]+:[^\s/@]+@/giu, '$1[redacted]@')
  if (bytes(clean) <= limit) return clean
  // Slice at a UTF-8 boundary even when the original block ends in emoji.
  const data = Buffer.from(clean)
  let end = limit - 3
  while (end > 0 && (data[end] & 0xc0) === 0x80) end--
  return data.toString('utf8', 0, end) + '…'
}

function visible(message) {
  if (!Array.isArray(message?.content)) return ''
  return message.content.filter(block => block?.type === 'text' && typeof block.text === 'string')
    .map(block => block.text).join('\n').trim()
}

export function humanRequest(message) {
  return message?.source?.kind === 'user' ? visible(message) : ''
}

export const isAdvisorTool = name => name === 'consult_advisor' || name === 'advisor_feedback'

// Timeline and the older Todo tool have separate lifecycles. Read only the
// selected tree's public task state, never reports, discussions or tool input.
export function currentPlan(ctx, session) {
  try {
    const snapshot = ctx.get?.('sessionProjections')?.getProjections(session, ['timeline'])
    const timeline = snapshot?.values?.timeline
    if (!timeline?.activeTreeId || snapshot.meta?.timeline?.error) return
    const tree = timeline.trees.find(item => item.id === timeline.activeTreeId)
    if (!tree) return
    const groups = ['active', 'blocked', 'paused', 'pending', 'done']
    const tasks = groups.flatMap(status => tree.tasks.filter(task => task.status === status))
    if (!tasks.length) return
    const lines = tasks.slice(0, 16).map(task => {
      const [done, total] = task.done ?? []
      const units = Number.isFinite(done) && Number.isFinite(total) ? ` ${done}/${total}` : ''
      return `${task.status}${units} ${advisorText(task.title, 320)}`
    })
    const title = advisorText(tree.title, 320)
    const completed = tasks.filter(task => task.status === 'done').length
    return { count: tasks.length, text: advisorText(`${title} (${completed}/${tasks.length} done)\n${lines.join('\n')}`, 4000) }
  } catch { /* Timeline is optional and may be reloading. */ }
}

// Old clients may still send a history field. Only the Host knows which log the
// caller may read and which messages came from a human, so it never trusts it.
export function advisorContext(events, incoming = [], plan, evidence = []) {
  const rows = []
  const calls = new Map()
  let first, latest, goal, todos, omitted = false
  function add(role, text) {
    if (!text) return
    const row = { role, text }
    if (role === 'User') { first ??= row; latest = row }
    rows.push(row)
    if (rows.length > MAX_ROWS) { rows.shift(); omitted = true }
  }
  for (const event of events) {
    const data = event?.data
    if (!data || (event.surfaceOp !== undefined && event.surfaceOp !== 'append')) continue
    switch (event.type) {
      case 'user/message': add('User', humanRequest(data)); break
      case 'assistant/message': if (!data.interrupted) add('Assistant', visible(data.message)); break
      case 'goal/change': goal = data.goal; break
      case 'todo/write': todos = data.todos; break
      case 'tool/call': calls.set(data.callId, data.name); break
      case 'tool/result': {
        const id = data.message?.toolCallId
        const name = calls.get(id)
        calls.delete(id)
        if (typeof name === 'string' && /^[\w./-]{1,96}$/u.test(name) && !isAdvisorTool(name)) {
          add('Tool', `${name} ${data.message?.isError ? 'failed' : 'succeeded'}`)
        }
        break
      }
    }
  }
  for (const message of incoming) add('User', humanRequest(message))
  const head = []
  if (first) head.push('Original request: ' + advisorText(first.text, 6000))
  if (latest && latest !== first) head.push('Latest request: ' + advisorText(latest.text, 6000))
  if (goal?.phase === 'active' && goal.objective) head.push('Active goal: ' + advisorText(goal.objective, 2400))
  if (plan?.text) head.push('Current plan:\n' + plan.text)
  if (Array.isArray(todos) && todos.length) {
    const tasks = todos.slice(0, 16).map(task => `${task.status} ${advisorText(task.content, 320)}`)
    head.push('Task progress:\n' + advisorText(tasks.join('\n'), 4000))
  }
  let available = MAX_BYTES - bytes(head.join('\n')) - 128
  for (const section of evidence) {
    if (available < 32) { omitted = true; break }
    const text = advisorText(section, available - 1)
    head.push(text)
    available -= bytes(text) + 1
    if (text !== section.trim()) omitted = true
  }
  const tail = []
  for (let i = rows.length - 1; i >= 0; i--) {
    const row = rows[i]
    if (row === first || row === latest) continue
    const text = row.role + ': ' + advisorText(row.text)
    available -= bytes(text) + 1
    if (available < 0) { omitted = true; break }
    tail.unshift(text)
  }
  if (omitted) head.push('[Some earlier context omitted]')
  return [...head, ...tail].join('\n')
}
