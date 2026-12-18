export const ADVISOR_NODE = 'chat-toolbox-advisor'

function view(context, data, offset) {
  const start = context.start ?? context.matches[0]
  if (!start || !data) return null
  const askedAt = data.id && start.event.data.source?.askedAt
  const known = start.event.type === 'user/message' && Number.isSafeInteger(askedAt)
    && askedAt >= 0 && askedAt <= start.event.seq
  return {
    key: context.key, kind: ADVISOR_NODE, id: context.id, target: 'chat',
    // Follow the turn's process toggle without joining a nested tool summary.
    location: start.location, visibility: 'visible', groupTree: 'process',
    anchorSeq: known ? askedAt - 0.8 : start.event.seq + offset, data,
  }
}

// Tool results can arrive out of order. The call owns the position, the result
// supplies only the id used to read the validated record and its assessment.
export const advisorEvents = {
  kind: ADVISOR_NODE, target: 'chat',
  match(event) {
    const { type, data, surfaceOp } = event
    if (surfaceOp !== undefined && surfaceOp !== 'append') return null
    if (type === 'user/message' && data.source?.kind === 'chat-toolbox/advisor' && data.source.advisor?.id) {
      return { id: `message:${data.id}`, role: 'start' }
    }
    if (type === 'tool/call' && data.name === 'consult_advisor') return { id: `call:${data.callId}`, role: 'start' }
    if (type === 'tool/result' && data.meta?.advisor?.id && !data.message?.isError) {
      return { id: `call:${data.message.toolCallId ?? data.message.source?.callId}`, role: 'update' }
    }
    return null
  },
  start: (_, { event }) => event.data.source?.advisor?.id ?? null,
  update: (_, { event }) => event.data.meta?.advisor?.id,
  buildViewNode: context => {
    const id = context.state ?? context.matches[0]?.event.data.meta?.advisor?.id
    const callId = context.start?.event.data.callId
    return id || callId ? view(context, { id, callId }, 0.02) : null
  },
}

// Private reviews have no session message. Capture only the durable cursor,
// never a transcript or a transient token that settlement will replace.
export function manualAnchor(source) {
  const entries = source?.getSnapshot()?.entries ?? []
  const event = entries.findLast(entry => entry.type === 'event')?.event
  return event ? `${event.seq}:${event.time}` : 'opening'
}

export function mountPrivateEvents(registry, journal) {
  let dispose, previous = ''
  const refresh = () => {
    const anchors = new Set(journal.anchors())
    const signature = [...anchors].sort().join('|')
    if (signature === previous) return
    previous = signature
    dispose?.()
    dispose = undefined
    if (!anchors.size) return
    dispose = registry.register({
      kind: `${ADVISOR_NODE}-private`, target: 'chat',
      match(event) {
        if (event.type === 'assistant/live-chunk') return null
        const key = `${event.seq}:${event.time}`
        if (anchors.has(key)) return { id: key, role: 'start' }
        if (anchors.has('opening') && event.type === 'turn/start' && event.data.turn === 1) {
          return { id: 'opening', role: 'start' }
        }
        return null
      },
      start: () => true,
      buildViewNode: context => view(context, { anchor: context.id }, context.id === 'opening' ? -0.01 : 0.2),
    })
  }
  refresh()
  const unsubscribe = journal.subscribe(refresh)
  return () => { unsubscribe(); dispose?.() }
}
