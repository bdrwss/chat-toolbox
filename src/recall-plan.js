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

  let openTurn = null
  let openStep = null
  let lastClosedTurnEndSeq = null
  let lastClosedStepEndSeq = null
  let prevUserMsgInCurrentStepSeq = null
  let assistantSeenInCurrentStep = false

  for (let i = 0; i < targetSeq; i += 1) {
    const event = events[i]
    if (!event) continue
    switch (event.type) {
      case 'turn/start':
        openTurn = { turn: event.data?.turn ?? 0, startSeq: event.seq }
        openStep = null
        lastClosedStepEndSeq = null
        prevUserMsgInCurrentStepSeq = null
        assistantSeenInCurrentStep = false
        break
      case 'turn/end':
        lastClosedTurnEndSeq = event.seq
        openTurn = null
        openStep = null
        lastClosedStepEndSeq = null
        prevUserMsgInCurrentStepSeq = null
        assistantSeenInCurrentStep = false
        break
      case 'step/start':
        openStep = { step: event.data?.step ?? 1, startSeq: event.seq }
        prevUserMsgInCurrentStepSeq = null
        assistantSeenInCurrentStep = false
        break
      case 'step/end':
        lastClosedStepEndSeq = event.seq
        openStep = null
        prevUserMsgInCurrentStepSeq = null
        assistantSeenInCurrentStep = false
        break
      case 'assistant/message':
        if (openStep !== null) assistantSeenInCurrentStep = true
        break
      case 'user/message':
        if (openStep !== null && isRecallableUserMessage(event)) {
          prevUserMsgInCurrentStepSeq = event.seq
        }
        break
      default:
        break
    }
  }

  // Analyze everything at and after targetSeq for user-facing toast context.
  const { text, attachmentCount } = extractMessageContentSummary(targetEvent.data?.content)
  let hadToolCalls = false
  let hadAssistantOutput = false
  let removedMessageCount = 0
  for (let i = targetSeq; i < events.length; i += 1) {
    const event = events[i]
    if (!event) continue
    if (isRecallableUserMessage(event)) removedMessageCount += 1
    if (event.type === 'tool/call' || event.type === 'tool/result') hadToolCalls = true
    if (event.type === 'assistant/message') hadAssistantOutput = true
  }

  let strategy
  let boundarySeq = null

  if (prevUserMsgInCurrentStepSeq !== null && !assistantSeenInCurrentStep) {
    // Multiple human messages were claimed in the same step; cut directly after the earlier one.
    strategy = 'fork'
    boundarySeq = prevUserMsgInCurrentStepSeq
  } else if (openTurn !== null && openStep !== null && openStep.step >= 2 && lastClosedStepEndSeq !== null) {
    // Admitted steering message in Step >= 2: cut at the previous step's end; buildForkSeed closes the open turn cleanly.
    strategy = 'fork'
    boundarySeq = advancePastSafeMetadata(events, lastClosedStepEndSeq, targetSeq)
  } else if (lastClosedTurnEndSeq !== null) {
    // Ordinary turn-opening message after at least one completed turn: cut at the previous turn's end.
    strategy = 'fork'
    boundarySeq = advancePastSafeMetadata(events, lastClosedTurnEndSeq, openTurn ? openTurn.startSeq : targetSeq)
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
    removedMessageCount: Math.max(1, removedMessageCount),
  }
}
