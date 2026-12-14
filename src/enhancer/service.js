import { RemoteError, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'
// Keep the Typert base on the Context.root-compatible release used by the running DSH.
import { buildUserInstruction, resolveEnhancementProfile, SYSTEM_PROMPT } from './profiles.js'
import { readProfileConfig } from './compat.js'
import { ENHANCEMENT_LIMITS, validateEnhancedStructure } from './workflow.js'
import { assembleContext, contextEnabled, emptyContextNotes, isEmptyNotes } from './host/context.js'
import { failure, UNAVAILABLE_CODES } from './host/errors.js'
import { ConfigSchema } from './host/schema.js'
import { collectEnhancedText, normalizeEnhancedText } from './host/stream.js'
import { buildRepairPayload } from './host/repair.js'
import { draftOnlyPayload, enhancementPayload, markRemote } from './host/payload.js'
import { createHostManifest, PACKAGE } from '../host/manifest.js'
import { enabled } from '../config/domains.js'

/** Synthetic Session identity for settings-page previews (never persisted). */
const PREVIEW_SESSION_ID = 'settings-preview'

/** Automatic output-cap expansion after a `max-tokens` terminal state. */
const MAX_TRUNCATION_RETRIES = 2
const MAX_OUTPUT_TOKENS_CEILING = 16000
const OUTPUT_TOKEN_GROWTH = 1.5

// Compatibility surface used by the Host test-suite and external consumers.
export { collectEnhancedText, normalizeEnhancedText }
export { markRemote, enhancementPayload }
export { createHostManifest, PACKAGE }
export { SYSTEM_PROMPT }

/**
 * Prompt enhancement Host service.
 *
 * The merged `dsh-chat-toolbox` plugin owns the Loader row, so this service is
 * constructed by the toolbox plugin with the same Context and the same resolved
 * configuration object. It registers the `promptEnhancer` Cordis service in that
 * fiber, which keeps it resolvable by the Typert Gateway exactly like a plugin
 * default export would be. `init()` is called by the owner once the fiber starts.
 */
export class PromptEnhancerService extends TypertRemoteService {
  /** Retained for tests and consumers that need a complete enhancer-only config. */
  static Config = ConfigSchema

  constructor(ctx, config) {
    super(ctx, 'promptEnhancer')
    // The owner resolves the merged Config once; this is the same live object, so
    // volatile fields stay live for both halves.
    this.config = config ?? {}
    this.lifetime = new AbortController()
    this.pending = new Set()
    markRemote(this, 'enhance')
    markRemote(this, 'listModels')
    markRemote(this, 'preview')
  }

  /** Register lifecycle effects. The owning plugin calls this from its own init. */
  init() {
    this.ctx.effect(() => async () => {
      this.lifetime.abort(new Error('Prompt enhancer is being unloaded'))
      await Promise.allSettled([...this.pending])
    }, 'prompt-enhancer: cancel and drain requests')
  }

  enhance(request, signal) {
    return this.track(this.runEnhancement(request, signal))
  }

  preview(request, signal) {
    return this.track(this.runPreview(request, signal))
  }

  /** Keep an in-flight request reachable so unloading can abort and drain it. */
  track(work) {
    this.pending.add(work)
    const remove = () => { this.pending.delete(work) }
    void work.then(remove, remove)
    return work
  }

  assertEnabled() {
    if (!enabled(this.config, 'enhancerEnabled')) throw failure('unavailable', 'PromptCraft is disabled')
  }

  async listModels(_request, signal) {
    this.assertEnabled()
    const providers = await this.ctx.llm.listProviders()
    const groups = await Promise.all(providers.map(async provider => {
      try {
        const models = await this.ctx.llm.listModels(provider.id)
        return await Promise.all(models.map(async info => {
          signal?.throwIfAborted()
          let resolved
          try {
            resolved = await this.ctx.llm.resolveModelInfo(provider.id, info.id, signal)
          } catch { /* Keep a selectable route even when optional reasoning metadata is unavailable. */ }
          return {
            provider: provider.id,
            providerName: provider.name,
            model: info.id,
            name: info.name,
            reasoningEfforts: resolved?.reasoning?.efforts?.map(effort => ({ id: effort.id, name: effort.name })) ?? [],
          }
        }))
      } catch (error) {
        if (signal?.aborted) throw error
        return []
      }
    }))
    signal?.throwIfAborted()
    return { routes: groups.flat() }
  }

  routeFor(sessionId) {
    const agent = this.ctx.agents.get(sessionId)
    if (agent === undefined) throw failure('unavailable', 'The Session model is unavailable')
    const selection = agent.model.current() ?? this.ctx.agentDefaultModel.currentSelection()
    if (selection?.provider && selection?.model) return selection
    throw failure('unavailable', 'No model is selected for this Session')
  }

  async runEnhancement(request, callerSignal) {
    this.assertEnabled()
    if (typeof request.prompt !== 'string' || request.prompt.trim() === '') {
      throw failure('empty-input', 'Enter a prompt before enhancing it')
    }
    const payload = enhancementPayload(request)
    if (Buffer.byteLength(JSON.stringify(payload), 'utf8') > this.config.maxInputBytes) {
      throw failure('input-too-large', 'The draft exceeds the enhancement input limit')
    }
    const profile = this.resolveProfile(request.sessionId, id => this.routeFor(id))
    return await this.rewrite(payload, profile, request.sessionId, callerSignal, {
      references: request.references,
      images: request.attachments,
      documents: request.documents,
      documentSkipped: request.documentSkipped,
    })
  }

  /**
   * Preview the saved active profile against a sample prompt.
   *
   * The settings page has no Session, so the default profile cannot follow a
   * Session route; it previews through the Agent's configured default route
   * instead. Custom profiles always use their own persisted route.
   */
  async runPreview(request, callerSignal) {
    this.assertEnabled()
    if (typeof request.prompt !== 'string' || request.prompt.trim() === '') {
      throw failure('empty-input', 'Enter a sample prompt before previewing it')
    }
    const payload = { prompt: request.prompt.trim() }
    if (Buffer.byteLength(JSON.stringify(payload), 'utf8') > this.config.maxInputBytes) {
      throw failure('input-too-large', 'The sample exceeds the enhancement input limit')
    }
    const profile = this.resolveProfile(PREVIEW_SESSION_ID, () => this.defaultRoute())
    return await this.rewrite(payload, profile, PREVIEW_SESSION_ID, callerSignal)
  }

  resolveProfile(sessionId, routeForSession) {
    // One immutable profile snapshot owns every control and prompt in this call.
    const selection = readProfileConfig(this.config)
    if (selection.issues.length > 0) this.ctx.logger?.warn?.('prompt-enhancer: %s', selection.issues.join('; '))
    const profile = resolveEnhancementProfile(selection, sessionId, routeForSession)
    if (profile.kind === 'invalid') throw failure('unavailable', 'The selected enhancement profile no longer exists')
    return profile
  }

  /** Route used when no Session is available (default-profile preview). */
  defaultRoute() {
    const selection = this.ctx.agentDefaultModel.currentSelection()
    if (selection?.provider && selection?.model) return selection
    throw failure('unavailable', 'No model is selected for this Session')
  }

  /**
   * Assemble the material one rewrite may carry besides the draft.
   *
   * The switch is decided here, not on the client: the Host always holds the
   * resolved configuration, while a browser may still be loading it. A failure
   * to read the context never fails the rewrite — the draft is what the user
   * asked to improve, and a note reports the degraded run.
   */
  async readContext(material, profile, sessionId, signal) {
    if (!contextEnabled(this.config) || material === undefined) {
      return { context: undefined, images: [], notes: undefined }
    }
    try {
      const assembled = await assembleContext(this.ctx, {
        sessionId,
        references: material.references,
        images: material.images,
        documents: material.documents,
        documentSkipped: material.documentSkipped,
        config: this.config,
        route: profile.route,
        signal,
      })
      // An enabled but empty assembly reports nothing: the toast stays as quiet
      // as it was before context existed.
      return isEmptyNotes(assembled.notes) ? { ...assembled, notes: undefined } : assembled
    } catch (error) {
      if (signal?.aborted) throw error
      this.ctx.logger?.warn?.('prompt-enhancer: context assembly failed: %s', error?.message ?? error)
      return {
        context: undefined,
        images: [],
        notes: { ...emptyContextNotes(), failed: true },
      }
    }
  }

  async rewrite(payload, profile, sessionId, callerSignal = this.lifetime.signal, material) {
    const route = profile.route
    let timedOut = false
    const timeout = new AbortController()
    // The timer starts before context assembly: reading a large file is part of
    // the wait the user experiences, so it has to be inside the deadline.
    const expire = () => {
      timedOut = true
      timeout.abort(new Error('Prompt enhancement timed out'))
    }
    const timer = setTimeout(expire, this.config.timeoutMs ?? ENHANCEMENT_LIMITS.total)
    timer.unref?.()
    let stageTimer
    const limitStage = ms => {
      clearTimeout(stageTimer)
      stageTimer = setTimeout(expire, ms)
      stageTimer.unref?.()
    }
    const signal = AbortSignal.any([callerSignal, this.lifetime.signal, timeout.signal])
    // Some subscription channels (measured: our-free-model's zcode lane) rewrite
    // system-role messages into user turns, so a system-only instruction arrives
    // below the channel's own identity and the model may execute the draft
    // instead of rewriting it. Sending the instruction inside the user turn
    // keeps it adjacent to the payload on every wire.
    const invoke = async (options, maxTokens = this.config.maxOutputTokens) => {
      signal.throwIfAborted()
      limitStage(ENHANCEMENT_LIMITS.prepare)
      const call = await this.ctx.llm.prepareCall({
        provider: route.provider,
        model: route.model,
        maxTokens,
        ...(profile.temperature === undefined ? {} : { temperature: profile.temperature }),
      }, signal, (controls, model) => {
        // `defaultMaxTokens` is the adapter's advertised output ceiling for this
        // exact route. Absent means unknown, not unlimited.
        if (Number.isSafeInteger(model?.defaultMaxTokens) && model.defaultMaxTokens > 0) {
          advertisedOutputCap = model.defaultMaxTokens
        }
        if (!profile.useLeastReasoning) {
          return profile.reasoningEffort === undefined ? controls : { ...controls, reasoningEffort: profile.reasoningEffort }
        }
        // Preserve the legacy default: the adapter lists efforts from least to greatest.
        const reasoningEffort = model.reasoning?.efforts?.[0]?.id
        return reasoningEffort === undefined ? controls : { ...controls, reasoningEffort }
      })
      signal.throwIfAborted()
      const onChunk = () => limitStage(ENHANCEMENT_LIMITS.streamIdle)
      onChunk()
      return await collectEnhancedText(call.stream({
        ...call.config,
        messages: [{
          role: 'user',
          content: [
            { type: 'text', text: `${options.instruction}\n\n${options.userText}` },
            ...options.images,
          ],
        }],
        sessionId,
        purpose: 'prompt-enhancer',
        signal,
      }), { maxOutputBytes: this.config.maxOutputBytes, signal, originalPrompt: payload.prompt, onChunk })
    }
    /**
     * Retry only a real token-limit stop. A new prepared call is mandatory:
     * DSH one-shot handles cannot be dispatched twice or have controls changed
     * after preparation. The model's advertised default cap is a ceiling, not
     * a target, so a route whose adapter advertises 8192 is not pushed past it.
     */
    let outputTokens = this.config.maxOutputTokens
    let advertisedOutputCap
    let expansions = 0
    const invokeWithExpansion = async (options) => {
      for (;;) {
        try {
          return await invoke(options, outputTokens)
        } catch (error) {
          if (!(error instanceof RemoteError) || error.code !== 'promptEnhancer/truncated') throw error
          const modelCap = advertisedOutputCap
          const ceiling = Math.min(MAX_OUTPUT_TOKENS_CEILING, modelCap ?? MAX_OUTPUT_TOKENS_CEILING)
          const next = Math.min(ceiling, Math.max(outputTokens + 1, Math.floor(outputTokens * OUTPUT_TOKEN_GROWTH)))
          if (expansions >= MAX_TRUNCATION_RETRIES || next <= outputTokens) throw error
          outputTokens = next
          expansions += 1
          this.ctx.logger?.warn?.('prompt-enhancer: output truncated; retrying with maxTokens=%s', next)
        }
      }
    }
    const run = async () => {
      limitStage(ENHANCEMENT_LIMITS.material)
      const assembled = await this.readContext(material, profile, sessionId, signal)
      signal.throwIfAborted()
      const modelPayload = assembled.context === undefined ? payload : { ...payload, context: assembled.context }
      const instruction = buildUserInstruction(profile, modelPayload, {
        hasImages: assembled.images.length > 0,
      })
      // Both attempts can return the intent-first sentinel. It carries no markers
      // and always means the composer should keep the original draft.
      const validate = text => text.trim() === 'UNCHANGED' ? { ok: true } : validateEnhancedStructure(payload, text)
      let text = await invokeWithExpansion({ instruction, userText: JSON.stringify(modelPayload), images: assembled.images })
      const validation = validate(text)
      if (!validation.ok) {
        this.ctx.logger?.warn?.('prompt-enhancer: output failed structure check (%s); attempting one repair pass', validation.reason)
        // A repair fixes the marker protocol, which only the draft describes.
        const repairPayload = draftOnlyPayload(modelPayload)
        text = await invokeWithExpansion({
          instruction: buildUserInstruction(profile, repairPayload),
          userText: buildRepairPayload(repairPayload, text, validation),
          images: [],
        })
        const retryValidation = validate(text)
        if (!retryValidation.ok) {
          this.ctx.logger?.warn?.('prompt-enhancer: output failed structure check after retry (%s)', retryValidation.reason)
          throw failure('structure-mismatch', 'The model did not preserve every command or reference')
        }
      }
      signal.throwIfAborted()
      const notes = expansions === 0 ? assembled.notes : {
        ...(assembled.notes ?? emptyContextNotes()),
        expanded: { retries: expansions, maxTokens: outputTokens },
      }
      return {
        text: text.trim() === 'UNCHANGED' ? payload.prompt : text,
        ...(notes === undefined ? {} : { notes }),
      }
    }
    // A provider can stop yielding without observing its signal. Let the Host
    // settle the request even while that provider is still waiting on I/O.
    let onAbort
    try {
      signal.throwIfAborted()
      const aborted = new Promise((_, reject) => {
        onAbort = () => reject(signal.reason)
        signal.addEventListener('abort', onAbort, { once: true })
      })
      return await Promise.race([aborted, run()])
    } catch (error) {
      if (callerSignal.aborted || this.lifetime.signal.aborted) throw error
      if (timedOut) throw failure('timeout', 'Prompt enhancement timed out')
      if (error instanceof RemoteError) {
        if (error.code === 'promptEnhancer/truncated' || error.code === 'promptEnhancer/invalid-output') {
          this.ctx.logger?.warn?.('prompt-enhancer: %s (%s)', error.message, error.code)
        }
        throw error
      }
      const code = typeof error?.code === 'string' ? error.code : ''
      if (UNAVAILABLE_CODES.has(code)) throw failure('unavailable', 'The Session model is unavailable')
      this.ctx.logger.warn(`prompt-enhancer: model request failed${code ? ` (${code})` : ''}`)
      throw failure('failed', 'The model request failed')
    } finally {
      if (onAbort) signal.removeEventListener('abort', onAbort)
      clearTimeout(timer)
      clearTimeout(stageTimer)
    }
  }
}
