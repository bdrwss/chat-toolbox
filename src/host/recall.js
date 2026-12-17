import { RemoteError } from '@deepseek-ai/dsh-typert-protocol'
import { resolve } from 'node:path'
import { lstat, realpath, unlink } from 'node:fs/promises'
import { failure } from '../shared/remote-error.js'
import { enabled } from '../config/domains.js'
import { listVersions, openVersion } from './versions.js'
import {
  computeRecallPlan,
  extractMessageContentSummary,
  findLatestAgentPreset,
  findLatestModelSelection,
  findLatestRecallTarget,
  findLatestTitleEvent,
  findUserMessageById,
} from '../recall/recall-plan.js'
import { isStrictlyInside } from '../recall/workspace-baseline.js'
import { captureBaseline, restoreWorkspace } from '../recall/workspace-restore.js'

function modelSelectionsEqual(left, right) {
  if (!left && !right) return true
  if (!left || !right) return false
  return left.provider === right.provider
    && left.model === right.model
    && (left.reasoningEffort ?? undefined) === (right.reasoningEffort ?? undefined)
}

function findPendingUserMessage(agent, itemId) {
  if (!agent?.inbox) return null
  const nextStep = Array.isArray(agent.inbox.nextStep) ? agent.inbox.nextStep : []
  const nextTurn = Array.isArray(agent.inbox.nextTurn) ? agent.inbox.nextTurn : []
  if (itemId !== undefined) {
    const inStep = nextStep.find(msg => String(msg?.id ?? '') === itemId)
    if (inStep) return { target: 'next-step', message: inStep }
    const inTurn = nextTurn.find(msg => String(msg?.id ?? '') === itemId)
    if (inTurn) return { target: 'next-turn', message: inTurn }
    return null
  }
  for (let i = nextStep.length - 1; i >= 0; i -= 1) {
    if (nextStep[i]?.source?.kind === 'user') {
      return { target: 'next-step', message: nextStep[i] }
    }
  }
  for (let i = nextTurn.length - 1; i >= 0; i -= 1) {
    if (nextTurn[i]?.source?.kind === 'user') {
      return { target: 'next-turn', message: nextTurn[i] }
    }
  }
  return null
}

function bytesToBase64(bytes) {
  return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('base64')
}

/**
 * Per-attachment byte ceiling when restoring a recalled message's files into the
 * composer. Without it one large attachment is read fully into memory and base64-
 * expanded (~4/3) into a single RPC payload; an oversized attachment is instead
 * reported as `{ error: true }` so the count/order still reaches the client.
 */
const RECALL_ATTACHMENT_MAX_BYTES = 8 * 1024 * 1024

/**
 * Load every image/file attachment of a recalled message, in original content order, as
 * base64 payloads the client can turn back into composer draft attachments.
 * An attachment that cannot be read or exceeds {@link RECALL_ATTACHMENT_MAX_BYTES}
 * is reported as `{ type, name, error: true }` so the client keeps count/order
 * information and can warn instead of silently dropping it.
 */
export async function loadRecalledAttachments(store, content, signal) {
  const blocks = Array.isArray(content) ? content : []
  const out = []
  for (const block of blocks) {
    if (!block || typeof block !== 'object') continue
    if (block.type !== 'image' && block.type !== 'file') continue
    signal?.throwIfAborted()
    const ref = block.attachment
    const name = typeof ref?.name === 'string' && ref.name !== '' ? ref.name : undefined
    try {
      if (!store || !ref) throw new Error('attachment store unavailable')
      if (block.type === 'image') {
        const stored = await store.readImage(ref, signal)
        signal?.throwIfAborted()
        if (stored?.data && stored.data.byteLength > RECALL_ATTACHMENT_MAX_BYTES) {
          out.push({ type: 'image', ...(name === undefined ? {} : { name }), error: true })
          continue
        }
        out.push({
          type: 'image',
          mediaType: stored?.ref?.mediaType ?? ref.mediaType,
          data: bytesToBase64(stored.data),
          ...(name === undefined ? {} : { name }),
        })
      } else {
        const chunks = []
        let bytes = 0
        let tooLarge = false
        for await (const chunk of store.readFileStream(ref, signal)) {
          signal?.throwIfAborted()
          const buf = Buffer.from(chunk)
          bytes += buf.byteLength
          if (bytes > RECALL_ATTACHMENT_MAX_BYTES) { tooLarge = true; break }
          chunks.push(buf)
        }
        signal?.throwIfAborted()
        if (tooLarge) {
          out.push({ type: 'file', ...(name === undefined ? {} : { name }), error: true })
          continue
        }
        out.push({
          type: 'file',
          data: Buffer.concat(chunks).toString('base64'),
          name: name ?? 'file',
        })
      }
    } catch (error) {
      if (signal?.aborted) throw error
      out.push({ type: block.type, ...(name === undefined ? {} : { name }), error: true })
    }
  }
  return out
}

function isQueueItemNotFoundError(error) {
  return Boolean(error && typeof error === 'object' && error.code === 'session/queue-item-not-found')
}

export const withRecall = Base => class RecallHost extends Base {
  checkRecall(signal) {
    signal?.throwIfAborted()
    if (!enabled(this.config, 'recallEnabled')) throw failure('disabled', 'Message recall is turned off')
  }

  async versions(request, signal) {
    this.checkRecall(signal)
    if (!enabled(this.config, 'versionTimelineEnabled')) throw failure('disabled', 'The version timeline is turned off')
    return listVersions(this, request.sessionId, signal)
  }

  async restoreVersion(request, signal) {
    this.checkRecall(signal)
    if (!enabled(this.config, 'versionTimelineEnabled')) throw failure('disabled', 'The version timeline is turned off')
    return openVersion(this, request, signal)
  }

  sessionIdForActor(actor) {
    const initiator = this.ctx.agents?.currentInitiator?.()
    const id = initiator?.id ?? actor?.agent?.id ?? actor?.sessionId ?? actor?.session?.id
    return typeof id === 'string' ? id : undefined
  }

  async captureBeforeChange(target, actor) {
    try {
      const sessionId = this.sessionIdForActor(actor)
      const fs = this.ctx.get('fs')
      const path = fs?.processPath ? fs.processPath(target) : target?.displayPath
      if (sessionId === undefined) return
      this.refreshSettings()
      await this.snapshots.capture(sessionId, path)
    } catch (error) {
      this.ctx.logger?.warn?.('chat-toolbox: snapshot before change failed: %s', error?.message ?? error)
    }
  }

  /** Absolute workspace root for a session, or undefined when it has no workspace. */
  workspaceRootFor(sessionId) {
    const workspace = this.findWorkspaceForSession(sessionId)
    const root = workspace?.path ?? workspace?.root ?? workspace?.directory
    return typeof root === 'string' && root !== '' ? root : undefined
  }

  /** A resumed claim and an immediate recall share the original turn-start scan. */
  async recordBaseline(sessionId, messageId) {
    const record = this.snapshots.byMessage.get(messageId)
    if (!record || !this.workspaceChanges || this.baselines.closed || this.baselines.get(messageId)) return
    if (record.baselineScan) return record.baselineScan
    const scan = async () => {
      const root = this.workspaceRootFor(sessionId)
      if (!root) return
      const baseline = await captureBaseline(root, this.snapshots.now())
      if (this.baselines.closed || this.baselines.get(messageId)) return
      if (!baseline) this.ctx.logger?.warn?.('chat-toolbox: workspace scan incomplete for %s', root)
      else if (record === this.snapshots.byMessage.get(messageId)) this.baselines.set(messageId, baseline)
    }
    record.baselineScan = scan().catch(error => {
      this.ctx.logger?.warn?.('chat-toolbox: workspace baseline failed: %s', error?.message ?? error)
    })
    await record.baselineScan
    record.baselineScan = undefined
  }

  async changeWorkspace(run) {
    const changes = this.workspaceChanges
    if (!changes) throw failure('busy', 'Chat toolbox is unloading')
    // Register before calling into an external service that can trigger disposal.
    const task = Promise.resolve().then(run)
    changes.add(task)
    try { return await task } finally { changes.delete(task) }
  }

  restoreFilesForRecall(events, targetSeq, undoSessionId, signal) {
    return this.changeWorkspace(() => {
      this.refreshSettings()
      return restoreWorkspace(this, events, targetSeq, undoSessionId, (operation, error) => {
        this.ctx.logger?.warn?.('chat-toolbox: workspace %s failed: %s', operation, error?.message ?? error)
      }, signal)
    })
  }

  /**
   * Delete files the recall toast lists as untracked residues (created files the
   * automatic rollback could not remove). Every path is confined to the session's
   * workspace root. Returns the removed
   * and failed paths.
   */
  async purgeResidues(request, signal) {
    this.checkRecall(signal)
    const sessionId = request?.sessionId
    this.assertSessionAccess(sessionId)
    const root = this.workspaceRootFor(sessionId)
    if (root === undefined) throw failure('bad-request', 'No workspace is available for this session', { sessionId })
    const paths = Array.isArray(request?.paths) ? request.paths : []
    if (paths.length === 0) return { removed: [], failed: [] }
    const removed = []
    const failed = []
    let resolvedRoot
    for (const raw of paths) {
      if (typeof raw !== 'string' || raw === '') continue
      const abs = resolve(raw)
      if (!isStrictlyInside(root, abs)) {
        failed.push({ path: raw, message: 'path is outside the workspace' })
        continue
      }
      try {
        const info = await lstat(abs)
        if (!info.isFile()) { failed.push({ path: raw, message: 'not a regular file' }); continue }
        resolvedRoot ??= await realpath(root)
        if (!isStrictlyInside(resolvedRoot, await realpath(abs))) {
          failed.push({ path: raw, message: 'path is outside the workspace' })
          continue
        }
        await unlink(abs)
        removed.push(abs)
      } catch (error) {
        if (error?.code === 'ENOENT') removed.push(abs)
        else failed.push({ path: raw, message: error?.message ?? String(error) })
      }
    }
    return { removed, failed }
  }

  /** Host attachment store, resolved lazily so the plugin still loads without one. */
  attachmentStore() {
    try {
      // Read through the registry only: touching `ctx.attachments` without inject trips cordis' guard.
      return this.ctx.get('attachments')
    } catch {
      return undefined
    }
  }

  assertSessionAccess(sessionId) {
    if (typeof sessionId !== 'string' || sessionId.trim() === '') {
      throw failure('bad-request', 'A valid sessionId is required')
    }
    const access = this.ctx.remoteAccess
    if (access && typeof access.allows === 'function' && !access.allows({ kind: 'session', id: sessionId })) {
      throw failure('forbidden', 'You do not have permission to recall messages in this session', { sessionId })
    }
  }

  findWorkspaceForSession(sessionId) {
    const workspaces = this.ctx.workspaceRegistry.list()
    return workspaces.find(workspace => workspace.sessionIds.includes(sessionId))
  }

  async recall(request, signal) {
    this.checkRecall(signal)
    const { sessionId, targetSeq, itemId, latest } = request
    this.assertSessionAccess(sessionId)

    if (targetSeq === undefined && itemId === undefined && latest !== true) {
      throw failure('bad-request', 'Specify targetSeq, itemId, or latest: true')
    }
    if (this.inFlight.has(sessionId)) {
      throw failure('busy', 'A message recall is already in progress for this session', { sessionId })
    }

    this.inFlight.add(sessionId)
    try {
      return await this.runRecall(request, signal)
    } catch (error) {
      if (signal?.aborted) throw error
      if (error instanceof RemoteError) throw error
      this.ctx.logger?.warn?.('chat-toolbox: recall failed for %s: %s', sessionId, error?.message ?? error)
      throw failure('failed', error instanceof Error ? error.message : 'Failed to recall message', { sessionId })
    } finally {
      this.inFlight.delete(sessionId)
    }
  }

  async runRecall(request, signal) {
    const { sessionId, targetSeq, itemId, latest } = request
    let observation
    try {
      observation = await this.ctx.sessionQuery.observeSession(sessionId)
    } catch (error) {
      if (error?.code === 'SESSION_QUERY_SESSION_NOT_FOUND') {
        throw failure('not-found', `Session "${sessionId}" was not found`, { sessionId })
      }
      throw error
    }

    try {
      signal?.throwIfAborted()
      const liveSession = this.ctx.sessions.get(sessionId)
      if (observation.header?.origin === 'subagent' || liveSession?.header?.origin === 'subagent') {
        throw failure('subagent-unsupported', 'Subagent sessions do not support message recall', { sessionId })
      }

      // Load attachments before removing the queued item. If the agent claims
      // it during that read, follow its ID even when the user clicked “latest”.
      let resolvedTargetSeq = targetSeq
      if (itemId !== undefined || (latest === true && targetSeq === undefined)) {
        const pending = findPendingUserMessage(this.ctx.agents.get(sessionId), itemId)?.message
        if (pending) {
          const summary = extractMessageContentSummary(pending.content)
          const recalledAttachments = await loadRecalledAttachments(this.attachmentStore(), pending.content, signal)
          signal?.throwIfAborted()
          try {
            await this.ctx.sessionController.updateQueue({ sessionId, itemId: pending.id, action: { kind: 'remove' } })
            return {
              mode: 'pending', originalSessionId: sessionId, strategy: 'pending',
              recalledText: summary.text, attachmentCount: summary.attachmentCount,
              recalledAttachments, hadToolCalls: false, removedMessageCount: 1,
            }
          } catch (error) {
            if (!isQueueItemNotFoundError(error)) throw error
            signal?.throwIfAborted()
            const previous = observation
            observation = await this.ctx.sessionQuery.observeSession(sessionId)
            previous[Symbol.dispose]?.()
          }
        }
        const id = pending?.id ?? itemId
        if (id !== undefined) {
          const claimed = findUserMessageById(observation.events, id)
          if (!claimed) throw failure('target-not-found', 'The pending message is no longer available to recall', { sessionId, itemId: id })
          resolvedTargetSeq = claimed.seq
        }
      }
      if (resolvedTargetSeq === undefined && latest === true) {
        const latestTarget = findLatestRecallTarget(observation.events)
        if (latestTarget === null) {
          throw failure('target-not-found', 'There is no recallable user message in this session', { sessionId })
        }
        resolvedTargetSeq = latestTarget.seq
      }
      if (resolvedTargetSeq === undefined) {
        throw failure('bad-request', 'No target message was specified')
      }

      return await this.runDurableRecall(sessionId, observation, resolvedTargetSeq, signal)
    } finally {
      observation[Symbol.dispose]?.()
    }
  }

  async runDurableRecall(sessionId, observation, targetSeq, signal) {
    signal?.throwIfAborted()
    const plan = computeRecallPlan(observation.events, targetSeq)
    if (!plan.ok) {
      throw failure('invalid-target', plan.reason, { sessionId, targetSeq })
    }

    const liveSession = this.ctx.sessions.get(sessionId)
    const liveAgent = this.ctx.agents.get(sessionId)
    const workspace = this.findWorkspaceForSession(sessionId)
    const wasPinned = this.ctx.workspaceRegistry.pinnedSessionIds.includes(sessionId)
    const titleService = this.ctx.get('sessionTitle')
    const liveTitle = liveSession && titleService ? titleService.get(liveSession) : undefined
    const originalTitle = liveTitle ?? findLatestTitleEvent(observation.events)

    const presetService = this.ctx.get('agentPresets')
    const agentPreset = (liveSession && presetService?.presetForSession?.(liveSession))
      ?? findLatestAgentPreset(observation.events)
      ?? observation.header?.agentPreset
      ?? undefined

    const modelSelection = liveAgent?.model?.current?.()
      ?? findLatestModelSelection(observation.events)
      ?? this.ctx.agentDefaultModel?.currentSelection?.()
      ?? undefined

    // Immediately stop an in-flight turn on the original session so it stops streaming and invoking tools.
    if (liveAgent && liveAgent.status === 'running') {
      try {
        liveAgent.cancel({ kind: 'user' }, { keepInbox: false })
      } catch (error) {
        this.ctx.logger?.warn?.('chat-toolbox: cancel running turn on %s failed: %s', sessionId, error?.message ?? error)
      }
    }

    signal?.throwIfAborted()

    const recalledAttachments = await loadRecalledAttachments(this.attachmentStore(), plan.content, signal)
    signal?.throwIfAborted()

    let newSessionId
    if (plan.strategy === 'fresh-blank') {
      const createRequest = {
        ...(workspace !== undefined
          ? { workspaceId: workspace.id }
          : observation.header?.cwd !== undefined
            ? { cwd: observation.header.cwd }
            : {}),
        ...(agentPreset === undefined ? {} : { agentPreset }),
      }
      const created = await this.ctx.sessionController.create(createRequest)
      newSessionId = created.sessionId
    } else {
      const forked = await this.ctx.sessionController.fork({
        sessionId,
        atSeq: plan.boundarySeq,
      })
      newSessionId = forked.sessionId
    }

    // Sanitize and synchronize the replacement agent (clear inherited inbox, preserve model and title).
    const childAgent = this.ctx.agents.get(newSessionId)
    if (childAgent) {
      try {
        const hasPendingInbox = (childAgent.inbox?.nextStep?.length ?? 0) > 0
          || (childAgent.inbox?.nextTurn?.length ?? 0) > 0
        if (hasPendingInbox) childAgent.inbox.clear()
      } catch (error) {
        this.ctx.logger?.warn?.('chat-toolbox: clearing child inbox for %s failed: %s', newSessionId, error?.message ?? error)
      }

      if (modelSelection?.provider && modelSelection?.model) {
        try {
          const childCurrentModel = childAgent.model?.current?.()
          if (!modelSelectionsEqual(childCurrentModel, modelSelection)) {
            childAgent.model?.select?.(modelSelection)
          }
        } catch (error) {
          this.ctx.logger?.warn?.('chat-toolbox: preserving model selection on %s failed: %s', newSessionId, error?.message ?? error)
        }
      }

      if (titleService && originalTitle?.title) {
        try {
          const childTitle = titleService.get(childAgent.session)
          const isExplicitUserTitle = originalTitle.source?.kind === 'user'
          if (plan.strategy === 'fork') {
            // Inherit title when the forked prefix had no title yet, or when the user manually renamed the session later.
            if (!childTitle || (isExplicitUserTitle && childTitle.title !== originalTitle.title)) {
              titleService.rename(childAgent.session, originalTitle.title)
            }
          } else if (isExplicitUserTitle) {
            // For fresh-blank, only preserve an explicit user rename so auto-titling still works for the revised first prompt.
            titleService.rename(childAgent.session, originalTitle.title)
          }
        } catch (error) {
          this.ctx.logger?.warn?.('chat-toolbox: preserving title on %s failed: %s', newSessionId, error?.message ?? error)
        }
      }
    }

    // Preserve sidebar position right beside the original session and carry over pin status.
    if (workspace) {
      try {
        await workspace.insertSessionBefore(newSessionId, sessionId)
      } catch (error) {
        this.ctx.logger?.warn?.('chat-toolbox: preserving sidebar order for %s failed: %s', newSessionId, error?.message ?? error)
      }
    }

    if (wasPinned) {
      try {
        await this.ctx.workspaceRegistry.pinSession(newSessionId)
      } catch (error) {
        this.ctx.logger?.warn?.('chat-toolbox: preserving pin state on %s failed: %s', newSessionId, error?.message ?? error)
      }
    }

    // A failed fork or create must leave the user's files and snapshots intact.
    signal?.throwIfAborted()
    const fileRestore = await this.restoreFilesForRecall(observation.events, targetSeq, newSessionId, signal)
    if (fileRestore.baselines.length) {
      this.baselineRedoBySession.set(newSessionId, fileRestore.baselines)
      this.trimBaselineUndo()
    }

    this.history.record(sessionId, newSessionId)
    // Do NOT archive sessionId here: the client switches to newSessionId first and then calls finalizeArchive(),
    // preventing clearArchivedCurrent() from flashing an empty screen.
    return {
      mode: 'replaced',
      originalSessionId: sessionId,
      newSessionId,
      strategy: plan.strategy,
      boundarySeq: plan.boundarySeq,
      recalledText: plan.text,
      attachmentCount: plan.attachmentCount,
      recalledAttachments,
      hadToolCalls: plan.hadToolCalls,
      removedMessageCount: plan.removedMessageCount,
      untracked: fileRestore.untracked,
      cleanedCount: fileRestore.cleanedCount,
      ...(fileRestore.redo.size && { requiresFileUndo: true }),
      wasPinned,
      ...(workspace === undefined ? {} : { workspaceId: workspace.id }),
    }
  }

  async finalizeArchive(request, signal) {
    this.checkRecall(signal)
    this.assertSessionAccess(request.sessionId)
    try {
      await this.ctx.workspaceRegistry.archiveSession(request.sessionId, { stopActivity: true })
      return { archived: true }
    } catch (error) {
      if (error instanceof RemoteError) throw error
      this.ctx.logger?.warn?.('chat-toolbox: finalizeArchive failed for %s: %s', request.sessionId, error?.message ?? error)
      throw failure('archive-failed', error instanceof Error ? error.message : 'Failed to archive original session', {
        sessionId: request.sessionId,
      })
    }
  }

  async undoRecall(request, signal) {
    this.checkRecall(signal)
    this.assertSessionAccess(request.originalSessionId)
    this.assertSessionAccess(request.newSessionId)
    const ids = [request.originalSessionId, request.newSessionId]
    if (ids.some(id => this.inFlight.has(id))) throw failure('busy', 'Recall or undo is already in progress')
    for (const id of ids) this.inFlight.add(id)
    try {
      await this.changeWorkspace(async () => {
        const failed = await this.snapshots.restoreRedo(request.newSessionId, files => {
          if (request.requiresFileUndo && !files?.size) {
            throw failure('undo-failed', 'File undo data has expired', { sessionId: request.originalSessionId })
          }
          return this.ctx.workspaceRegistry.unarchiveSession(request.originalSessionId)
        })
        if (failed.length) {
          for (const item of failed) this.ctx.logger?.warn?.('chat-toolbox: re-applying %s on undo failed: %s', item.path, item.message)
          throw failure('undo-failed', 'Some files could not be restored', { sessionId: request.originalSessionId })
        }
        const baselines = this.baselineRedoBySession.get(request.newSessionId)
        if (baselines) {
          for (const { id, record } of baselines) this.baselines.set(id, record)
          this.baselineRedoBySession.delete(request.newSessionId)
        }
      })
      if (request.restorePinned === true) {
        try {
          await this.ctx.workspaceRegistry.pinSession(request.originalSessionId)
        } catch (error) {
          this.ctx.logger?.warn?.('chat-toolbox: restoring pin on %s failed: %s', request.originalSessionId, error?.message ?? error)
        }
      }
      return { restored: true }
    } catch (error) {
      if (error instanceof RemoteError) throw error
      this.ctx.logger?.warn?.('chat-toolbox: undoRecall failed for %s: %s', request.originalSessionId, error?.message ?? error)
      throw failure('undo-failed', error instanceof Error ? error.message : 'Failed to restore original session', {
        sessionId: request.originalSessionId,
      })
    } finally {
      for (const id of ids) this.inFlight.delete(id)
    }
  }

  async archiveChild(request, signal) {
    this.checkRecall(signal)
    this.assertSessionAccess(request.sessionId)
    try {
      await this.ctx.workspaceRegistry.archiveSession(request.sessionId, { stopActivity: true })
      return { archived: true }
    } catch (error) {
      if (error instanceof RemoteError) throw error
      this.ctx.logger?.warn?.('chat-toolbox: archiveChild failed for %s: %s', request.sessionId, error?.message ?? error)
      throw failure('archive-failed', error instanceof Error ? error.message : 'Failed to archive temporary session', {
        sessionId: request.sessionId,
      })
    }
  }

}
