/**
 * Pure session-log analysis for computing safe, deterministic message-recall plans.
 *
 * DeepSeek Harness session logs are strictly append-only. Recalling a committed
 * user or steering message therefore computes an exact inclusive prefix cut
 * (`boundarySeq`) before the target message, or selects `fresh-blank` when the
 * target is the very first user message of the session.
 */

const BOUNDARY_STOP_TYPES = new Set([
  'turn/start',
  'step/start',
  'agent/inbox/spliced',
  'assistant/message',
  'tool/call',
  'tool/result',
])

// Session logs are append-only. A suffix index is extended only toward older
// events that a caller actually asks about, so planning never replays turns
// before the requested target. Appending changes the length and starts fresh.
const suffixIndexes = new WeakMap()

function suffixCounts(events, targetSeq) {
  let index = suffixIndexes.get(events)
  if (!index || index.length !== events.length) {
    const base = events.length
    index = {
      length: base,
      scannedTo: base,
      users: [],
      tools: [],
      assistants: [],
    }
    index.users[base] = 0
    index.tools[base] = 0
    index.assistants[base] = 0
    suffixIndexes.set(events, index)
  }
  while (index.scannedTo > targetSeq) {
    const i = --index.scannedTo
    const event = events[i]
    index.users[i] = index.users[i + 1] + (isRecallableUserMessage(event) ? 1 : 0)
    index.tools[i] = index.tools[i + 1]
      + (event?.type === 'tool/call' || event?.type === 'tool/result' ? 1 : 0)
    index.assistants[i] = index.assistants[i + 1] + (event?.type === 'assistant/message' ? 1 : 0)
  }
  return {
    users: index.users[targetSeq],
    tools: index.tools[targetSeq],
    assistants: index.assistants[targetSeq],
  }
}

/**
 * Whether an event represents an append-surface human user or steering message.
 * Compaction checkpoints (`surfaceOp: 'replace'`) and non-user injections are excluded.
 */
export function isRecallableUserMessage(event) {
  if (!event || typeof event !== 'object') return false
  if (event.type !== 'user/message') return false
  if (event.surfaceOp === 'replace') return false
  return event.data?.source?.kind === 'user'
}

/**
 * Extract plain display/editor text and attachment count from a message's content blocks.
 */
export function extractMessageContentSummary(content) {
  const blocks = Array.isArray(content) ? content : []
  const texts = []
  let attachmentCount = 0
  for (const block of blocks) {
    if (!block || typeof block !== 'object') continue
    if (block.type === 'text' && typeof block.text === 'string') {
      texts.push(block.text)
    } else if (block.type === 'image' || block.type === 'file') {
      attachmentCount += 1
    }
  }
  return {
    text: texts.join(''),
    attachmentCount,
  }
}

/**
 * Find the latest recallable durable user/steering message event in the log.
 */
export function findLatestRecallTarget(events) {
  if (!Array.isArray(events)) return null
  for (let i = events.length - 1; i >= 0; i -= 1) {
    const event = events[i]
    if (isRecallableUserMessage(event)) {
      return {
        seq: event.seq,
        messageId: event.data?.id,
      }
    }
  }
  return null
}

/**
 * Locate a recallable durable user/steering message by its message id.
 * Used as a race fallback when a pending inbox item is claimed right before removal.
 */
export function findUserMessageById(events, messageId) {
  if (!Array.isArray(events) || typeof messageId !== 'string' || messageId === '') return null
  for (let i = events.length - 1; i >= 0; i -= 1) {
    const event = events[i]
    if (isRecallableUserMessage(event) && String(event.data?.id ?? '') === messageId) {
      return event
    }
  }
  return null
}

/**
 * Advance a cut boundary past trailing standalone metadata events (such as
 * `session/title`, `model/selection`, `working-directory/changed`, or
 * `worktree/created`), stopping before any turn/step/inbox/message activity
 * and strictly before `stopBeforeSeq`.
 */
function advancePastSafeMetadata(events, startSeq, stopBeforeSeq) {
  let boundary = startSeq
  for (let i = startSeq + 1; i < stopBeforeSeq; i += 1) {
    const next = events[i]
    if (!next) break
    if (BOUNDARY_STOP_TYPES.has(next.type)) break
    if (next.type === 'user/message' && next.surfaceOp !== 'replace') break
    boundary = next.seq
  }
  return boundary
}

/**
 * Extract the latest durable session title event recorded in the log, if any.
 */
export function findLatestTitleEvent(events) {
  if (!Array.isArray(events)) return null
  for (let i = events.length - 1; i >= 0; i -= 1) {
    const event = events[i]
    if (event?.type === 'session/title' && typeof event.data?.title === 'string' && event.data.title.trim() !== '') {
      return {
        seq: event.seq,
        title: event.data.title,
        source: event.data.source ?? null,
      }
    }
  }
  return null
}

/**
 * Extract the latest durable model/selection event recorded in the log, if any.
 */
export function findLatestModelSelection(events) {
  if (!Array.isArray(events)) return null
  for (let i = events.length - 1; i >= 0; i -= 1) {
    const event = events[i]
    if (event?.type === 'model/selection' && event.data?.provider && event.data?.model) {
      return {
        provider: event.data.provider,
        model: event.data.model,
        ...(event.data.reasoningEffort === undefined ? {} : { reasoningEffort: event.data.reasoningEffort }),
      }
    }
  }
  return null
}

/**
 * Extract the latest agent-preset/selected event recorded in the log, if any.
 */
export function findLatestAgentPreset(events) {
  if (!Array.isArray(events)) return null
  for (let i = events.length - 1; i >= 0; i -= 1) {
    const event = events[i]
    if (event?.type === 'agent-preset/selected' && typeof event.data?.agentPreset === 'string' && event.data.agentPreset !== '') {
      return event.data.agentPreset
    }
  }
  return null
}

/**
 * Compute the exact truncation plan for recalling the user/steering message at `targetSeq`.
 *
 * Returns `{ ok: false, reason }` when `targetSeq` does not name a recallable user message,
 * or `{ ok: true, strategy, boundarySeq, targetSeq, text, attachmentCount, hadToolCalls, hadAssistantOutput, removedMessageCount }`.
 */
export function computeRecallPlan(events, targetSeq) {
  if (!Array.isArray(events) || events.length === 0) {
    return { ok: false, reason: 'Session has no events to recall' }
  }
  if (!Number.isSafeInteger(targetSeq) || targetSeq < 0 || targetSeq >= events.length) {
    return { ok: false, reason: `Target sequence ${String(targetSeq)} is out of range` }
  }
  const targetEvent = events[targetSeq]
  if (!targetEvent || targetEvent.seq !== targetSeq) {
    return { ok: false, reason: `Event at sequence ${String(targetSeq)} is not contiguous` }
  }
  if (!isRecallableUserMessage(targetEvent)) {
    return { ok: false, reason: `Event at sequence ${String(targetSeq)} is not a recallable user message` }
  }

  // A turn/end resets every piece of the boundary state. Only replay the
  // unfinished turn, including any metadata between it and the previous one.
  let end = targetSeq - 1
  while (end >= 0 && events[end]?.type !== 'turn/end') end--
  const lastClosedTurnEndSeq = end < 0 ? null : events[end].seq
  let turnStart = null
  let step = null
  let lastClosedStepEndSeq = null
  let prevUserMsgInCurrentStepSeq = null
  let assistantSeenInCurrentStep = false
  for (let i = end + 1; i < targetSeq; i++) {
    const event = events[i]
    if (!event) continue
    if (event.type === 'turn/start') {
      turnStart = event.seq
      lastClosedStepEndSeq = null
      step = null
    } else if (event.type === 'step/start') {
      step = event.data?.step ?? 1
    } else if (event.type === 'step/end') {
      lastClosedStepEndSeq = event.seq
      step = null
    } else {
      if (step !== null && event.type === 'assistant/message') assistantSeenInCurrentStep = true
      if (step !== null && isRecallableUserMessage(event)) prevUserMsgInCurrentStepSeq = event.seq
      continue
    }
    prevUserMsgInCurrentStepSeq = null
    assistantSeenInCurrentStep = false
  }

  // Analyze everything at and after targetSeq for user-facing toast context.
  const { text, attachmentCount } = extractMessageContentSummary(targetEvent.data?.content)
  const suffix = suffixCounts(events, targetSeq)
  const hadToolCalls = suffix.tools > 0
  const hadAssistantOutput = suffix.assistants > 0

  let strategy
  let boundarySeq = null

  if (prevUserMsgInCurrentStepSeq !== null && !assistantSeenInCurrentStep) {
    // Multiple human messages were claimed in the same step; cut directly after the earlier one.
    strategy = 'fork'
    boundarySeq = prevUserMsgInCurrentStepSeq
  } else if (turnStart !== null && step >= 2 && lastClosedStepEndSeq !== null) {
    // Admitted steering message in Step >= 2: cut at the previous step's end; buildForkSeed closes the open turn cleanly.
    strategy = 'fork'
    boundarySeq = advancePastSafeMetadata(events, lastClosedStepEndSeq, targetSeq)
  } else if (lastClosedTurnEndSeq !== null) {
    // Ordinary turn-opening message after at least one completed turn: cut at the previous turn's end.
    strategy = 'fork'
    boundarySeq = advancePastSafeMetadata(events, lastClosedTurnEndSeq, turnStart ?? targetSeq)
  } else {
    // Very first user message of the session (no prior completed turns or earlier user messages in step).
    strategy = 'fresh-blank'
    boundarySeq = null
  }

  return {
    ok: true,
    strategy,
    boundarySeq,
    targetSeq,
    messageId: targetEvent.data?.id,
    text,
    attachmentCount,
    content: Array.isArray(targetEvent.data?.content) ? targetEvent.data.content : [],
    hadToolCalls,
    hadAssistantOutput,
    removedMessageCount: Math.max(1, suffix.users),
  }
}
