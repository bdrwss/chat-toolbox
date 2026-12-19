import { Service } from '@deepseek-ai/cordis'
import { Remote, RemoteError, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'
import { normalizeChatZhTarget } from './src/zh/chat/target.js'
import TYPERT_REMOTE from './remote.js'
import { createHostManifest } from './src/host/manifest.js'
import { PromptEnhancerService } from './src/enhancer/service.js'
import { FileSnapshotStore } from './src/recall/file-snapshots.js'
import { WorkspaceBaselineStore } from './src/recall/workspace-baseline-store.js'
import { readHubStatus } from './src/hub/status.js'
import { createExpertStore } from './src/hub/experts.js'
import { createSkillStore } from './src/hub/skills.js'
import { normalizeRetention } from './src/config/retention-settings.js'
import { ConfigSchema } from './src/config/schema.js'
import { liveConfig, enabled } from './src/config/domains.js'
import { failure } from './src/shared/remote-error.js'
import { withRecall } from './src/host/recall.js'
import { VersionHistory } from './src/host/versions.js'
import { withTranslation } from './src/zh/host.js'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { readReviewTools } from './src/host/review-tools.js'
import { mountAstraEfforts } from './src/host/astra-efforts.js'
import { mountAstraPersistent } from './src/host/astra-persistent.js'
import { mountAnything } from './src/anything/lib/index.js'
import { acceptanceReport, mountAcceptance } from './src/host/acceptance.js'
import { createAdvisorRuntime } from './src/host/advisor-loop.js'
import { runCodeReview, reviewFeedback } from './src/host/code-review.js'
import { collectEnhancedText } from './src/enhancer/host/stream.js'
import { createMediaHost } from './src/media/host.js'
export { ConfigSchema }
export { loadRecalledAttachments } from './src/host/recall.js'
export { translationFailureCode } from './src/zh/host.js'

/** Persisted snapshot state so recall/undo survive plugin reloads and DSH restarts. */
const SNAPSHOT_STATE_DIR = join(process.env.DSH_HOME || join(homedir(), '.dsh'), 'chat-toolbox')
const SNAPSHOT_STATE_PATH = join(SNAPSHOT_STATE_DIR, 'file-snapshots.json')
/** Optional user-supplied slash-menu description overrides (name -> Chinese text). */
const SLASH_ZH_OVERRIDES_PATH = join(SNAPSHOT_STATE_DIR, 'slash-zh.json')
/**
 * Optional user-supplied conversation dictionary (identifier -> Chinese text). The
 * built-in entries live in `src/zh/chat/dict.js`; this file only adds/overrides,
 * so deleting it restores the shipped defaults.
 */
const CHAT_ZH_DICT_PATH = join(SNAPSHOT_STATE_DIR, 'chat-zh.json')
const CHAT_ZH_LOG_PATH = join(SNAPSHOT_STATE_DIR, 'translate-chat.log')
/** Persisted workspace baselines so created-file cleanup survives a DSH restart. */
const BASELINES_STATE_PATH = join(SNAPSHOT_STATE_DIR, 'workspace-baselines.json')
/** Cap the number of persisted baselines independently of `maxMessages` to bound the file. */
const BASELINE_MAX_MESSAGES = 40
/** How many of the newest baselines keep their memory-only content pre-images. */
const BASELINE_CONTENT_MAX_MESSAGES = 6
/** Translate store errors at one RPC boundary. Keep cancellation and coded errors intact. */
async function callStore(host, scope, signal, run, domain) {
  signal?.throwIfAborted()
  if (!enabled(host.config, 'hubEnabled')) throw failure('disabled', 'This feature is turned off')
  if (domain && !enabled(host.config, domain)) throw failure('disabled', 'This feature is turned off')
  try {
    return await run()
  } catch (error) {
    if (signal?.aborted || error instanceof RemoteError) throw error
    const code = typeof error?.code === 'string' && error.code.startsWith(`${scope}-`) ? error.code : `${scope}-failed`
    throw failure(code, error instanceof Error ? error.message : `The ${scope} operation failed`,
      error?.details && typeof error.details === 'object' ? error.details : {})
  }
}

function skillScope(request) {
  return {
    sessionId: typeof request?.sessionId === 'string' ? request.sessionId : undefined,
    cwd: typeof request?.cwd === 'string' ? request.cwd : undefined,
  }
}

/** Apply the standard @Remote decorator from plain JavaScript at service construction. */
export function markRemote(instance, name) {
  Remote(name)(instance[name], {
    private: false,
    static: false,
    name,
    addInitializer(initializer) { initializer.call(instance) },
  })
}

export { createHostManifest, normalizeChatZhTarget }

export default class ChatToolboxService extends withRecall(withTranslation(TypertRemoteService)) {
  static inject = [
    'typert',
    'sessions',
    'sessionController',
    'sessionQuery',
    'agents',
    'agentDefaultModel',
    'workspaceRegistry',
    'remoteAccess',
    // Required by the prompt-enhancement half: model catalog and one-shot rewrite calls.
    'llm',
  ]

  static Config = ConfigSchema

  constructor(ctx, config) {
    super(ctx, 'chatToolbox')
    this.inFlight = new Set()
    this.workspaceChanges = new Set()
    /**
     * newSessionId -> [{ id, record }] of the workspace baselines removed by a
     * recall. Undo restores them so recalling the same message a second time can
     * still detect files created outside the file tools. Kept in memory only:
     * the matching file redo is persisted, but a baseline is a lightweight
     * manifest and a restart before undo simply degrades like any other missing
     * baseline (created-file cleanup is skipped, never guessed).
     */
    this.baselineRedoBySession = new Map()
    // Raw or Loader-resolved config; invalid fields fall back to defaults field by field.
    this.config = liveConfig(config ?? {})
    this.advisor = createAdvisorRuntime(this, collectEnhancedText)
    // The enhancement half registers `promptEnhancer` in this same fiber, so the
    // Typert Gateway resolves it exactly like this service and one unload disposes
    // both. It reads the same live config object, keeping volatile fields live.
    // A leftover install of the standalone `@local/prompt-enhancer` already owns
    // that service key; degrade to the toolbox half instead of refusing to load.
    let enhancer = null
    try {
      enhancer = new PromptEnhancerService(ctx, this.config)
    } catch (error) {
      ctx.logger?.warn?.(
        'chat-toolbox: prompt enhancement unavailable, another plugin already provides the promptEnhancer service: %s',
        error?.message ?? error,
      )
    }
    this.enhancer = enhancer
    const { settings, issues } = normalizeRetention(this.config)
    for (const issue of issues) ctx.logger?.warn?.('chat-toolbox: setting %s', issue)
    this.appliedSettings = JSON.stringify(settings)
    const onError = error => ctx.logger?.warn?.('chat-toolbox: state persistence failed: %s', error?.message ?? error)
    this.history = new VersionHistory(join(SNAPSHOT_STATE_DIR, 'session-versions.json'), settings.persist, onError)
    this.snapshots = new FileSnapshotStore(undefined, {
      onError,
      statePath: SNAPSHOT_STATE_PATH,
      ...settings,
    })
    this.cleanupTimer = undefined
    this.cleanupInterval = 0
    /**
     * messageId -> { root, startedAt, entries: Map<rel,{mtimeMs,size}>, dirs: Set<rel>, content: Map<rel,Buffer> }.
     * Captured from the workspace at turn start so recall can detect files created
     * outside the file tools (shell commands, design workbench, scripts) and — while
     * the turn is still in this process — restore in-place edits/deletes from the
     * memory-only `content` pre-images. The manifest persists across restarts.
     */
    this.baselines = new WorkspaceBaselineStore(undefined, {
      onError,
      statePath: BASELINES_STATE_PATH,
      persist: settings.persist,
      now: () => this.snapshots.now(),
      maxMessages: Math.min(settings.maxMessages, BASELINE_MAX_MESSAGES),
      maxContentMessages: BASELINE_CONTENT_MAX_MESSAGES,
    })
    // Slash-menu description overrides: a user-editable JSON file, cached by mtime.
    // The path is an instance field so tests can point it at a temporary file.
    this.slashZhOverridesPath = SLASH_ZH_OVERRIDES_PATH
    this.slashZhCache = null
    // Conversation dictionary: same mtime-cached user file pattern, separate file.
    this.chatZhDictPath = CHAT_ZH_DICT_PATH
    this.chatZhCache = null
    // Conversation translator diagnostics: off unless the environment opts in. An
    // instance field so tests can redirect it away from the real state directory.
    this.chatZhLogPath = CHAT_ZH_LOG_PATH
    const dshHome = process.env.DSH_HOME || join(homedir(), '.dsh')
    // The experts file is an instance field so tests can point it at a
    // temporary directory, exactly like the other runtime state paths.
    this.expertsPath = join(dshHome, 'chat-toolbox', 'experts.json')
    // Expert tab: the Host's presets stay read-only, while the plugin's own
    // experts are stored beside the other runtime files and registered as real
    // presets. Both services are resolved lazily, so a profile that mounts them
    // later starts working without reloading the plugin.
    this.experts = createExpertStore({
      file: () => this.expertsPath,
      presets: () => this.ctx.get('agentPresets'),
      editor: () => this.ctx.get('configEditor'),
      logger: ctx.logger,
    })
    // Skills are written under the user DSH root, which the filesystem skill
    // provider already watches. The ownership manifest lives with plugin state
    // and is an instance field so tests can redirect it.
    this.skillsRoot = join(dshHome, 'skills')
    this.skillsManifestPath = join(dshHome, 'chat-toolbox', 'created-skills.json')
    this.skillHub = createSkillStore({
      root: () => this.skillsRoot,
      stateFile: () => this.skillsManifestPath,
      sessionCatalog: () => this.ctx.get('sessionSkillCatalog'),
      registry: () => this.ctx.get('skills'),
      workspaces: () => this.ctx.workspaceRegistry.list(),
    })
    for (const { namespace, method } of TYPERT_REMOTE.descriptors) {
      if (namespace === 'chatToolbox') markRemote(this, method)
    }
  }

  [Service.init]() {
    // One contribution per package + face: the manifest declares both services.
    this.ctx.effect(
      () => this.ctx.typert.register(createHostManifest()),
      'chat-toolbox: strict Remote metadata',
    )
    this.ctx.inject(['agents'], ctx => { mountAcceptance(this, ctx); this.continuity.mount(ctx) })
    this.enhancer?.init()
    this.ctx.effect(() => this.advisor.dispose, 'chat-toolbox: advisor lifetime')
    this.ctx.inject(['agents', 'sessionProjections', 'systemPrompt', 'tools'], ctx => this.advisor.mount(ctx))
    this.ctx.inject(['webServer', 'tools'], ctx => mountAnything(ctx, this.config))
    this.ctx.inject(['agents', 'systemPrompt', 'tools'], ctx => {
      try {
        const media = createMediaHost(ctx, this.config)
        this.media = media
        void media.ready.catch(error => ctx.logger?.warn?.('chat-toolbox: media task recovery failed: %s', error?.message ?? error))
        ctx.systemPrompt.section({
          name: 'chat-toolbox:media', order: 10130, interpolate: false,
          text: ({ toolStep }) => {
            const names = new Set(toolStep?.declarations?.map(tool => tool.name) ?? [])
            if (!names.has('media_generate_image') && !names.has('media_generate_video')) return ''
            return 'When the user asks to generate/edit images or video, call the media tool directly instead of printing prompts or shell commands. Current uploaded images are used automatically. Do not reuse an earlier generated image for an unrelated new scene; set use_previous=true only for an explicit follow-up edit. After a timeout or restart, call media_task with the existing task id before generating again. Do not embed local video paths as Markdown video tags; the media tool card provides playback.'
          },
        })
        ctx.effect(() => () => media.dispose(), 'chat-toolbox: media runtime')
      } catch (error) {
        ctx.logger?.warn?.('chat-toolbox: media generation unavailable: %s', error?.message ?? error)
      }
    })
    // Astra features stay mounted in stable child fibers. Their switches are
    // consulted on every relevant call so a toggle takes effect without a plugin
    // reload (volatile config references update in place).
    const astraEffortsOn = () => enabled(this.config, 'astraEffortsEnabled')
    const astraPersistentOn = () => enabled(this.config, 'astraPersistentEnabled')
    mountAstraEfforts(this.ctx, astraEffortsOn)
    this.ctx.inject(['agents', 'sessionProjections', 'systemPrompt', 'tools'], ctx =>
      mountAstraPersistent(ctx, { isEnabled: astraPersistentOn }))

    // Register the stored experts as presets. Mounting a preset tree is slow, so
    // this starts in the background and withdraws every registration on unload.
    this.ctx.effect(() => {
      this.expertLifecycle = true
      this.syncExpertPresets()
      return () => {
        this.expertLifecycle = false
        this.syncExpertPresets()
      }
    }, 'chat-toolbox: expert presets')

    this.scheduleCleanup()
    this.ctx.effect(() => async () => {
      this.stopCleanupTimer()
      // A restore can be between its workspace write and the corresponding undo save.
      const changes = this.workspaceChanges
      this.workspaceChanges = null
      if (changes?.size) await Promise.allSettled(changes)
      await Promise.all([this.snapshots.close(), this.baselines.close()])
    }, 'chat-toolbox: stop cleanup and drain state writes')

    // Attribute file changes to the user message whose turn is running, and record
    // the workspace baseline used to detect files created outside the file tools.
    this.ctx.on('agent/inbox/claimed', (payload) => {
      const message = payload?.message
      if (!enabled(this.config, 'recallEnabled') || message?.source?.kind !== 'user') return
      this.refreshSettings()
      const sessionId = String(payload.agent?.id ?? '')
      const messageId = String(message.id ?? '')
      this.snapshots.setActiveMessage(sessionId, messageId)
      void this.recordBaseline(sessionId, messageId)
    })

    this.ctx.on('session/event', (session, event) => {
      if (event.type === 'turn/end') this.snapshots.finishTurn(session.id)
    })

    // Snapshot a file's original content right before a tool writes, edits, or deletes it.
    const guard = async (target, actor, next) => {
      if (enabled(this.config, 'recallEnabled')) await this.captureBeforeChange(target, actor)
      return next()
    }
    this.ctx.on('fs/write-intent', guard)
    this.ctx.on('fs/edit-intent', guard)
    this.ctx.on('fs/delete-intent', guard)
  }

  syncExpertPresets() {
    if (this.expertLifecycle && enabled(this.config, 'hubEnabled') && enabled(this.config, 'expertsEnabled')) {
      this.stopExperts ??= this.experts.start()
    } else {
      this.stopExperts?.()
      this.stopExperts = undefined
    }
  }

  /** Re-read the live settings and apply them to the store when they changed. */
  refreshSettings() {
    const { settings, issues } = normalizeRetention(this.config)
    const serialized = JSON.stringify(settings)
    if (serialized === this.appliedSettings) return settings
    for (const issue of issues) this.ctx.logger?.warn?.('chat-toolbox: setting %s', issue)
    this.appliedSettings = serialized
    this.history.configure(settings.persist)
    this.snapshots.configure(settings)
    this.baselines.configure({ persist: settings.persist, maxMessages: Math.min(settings.maxMessages, BASELINE_MAX_MESSAGES) })
    this.trimBaselineUndo()
    this.scheduleCleanup()
    return settings
  }

  trimBaselineUndo() {
    const limit = this.snapshots.maxRedo
    while (this.baselineRedoBySession.size > limit) {
      this.baselineRedoBySession.delete(this.baselineRedoBySession.keys().next().value)
    }
  }

  stopCleanupTimer() {
    if (this.cleanupTimer !== undefined) clearInterval(this.cleanupTimer)
    this.cleanupTimer = undefined
    this.cleanupInterval = 0
  }

  /** (Re)start the periodic cleanup timer to match `pruneIntervalMinutes` (0 = off). */
  scheduleCleanup() {
    const minutes = this.snapshots.settings.pruneIntervalMinutes
    if (minutes === this.cleanupInterval && (minutes === 0) === (this.cleanupTimer === undefined)) return
    this.stopCleanupTimer()
    if (minutes <= 0 || !this.workspaceChanges || this.snapshots.closed) return
    this.cleanupInterval = minutes
    this.cleanupTimer = setInterval(() => {
      this.refreshSettings()
      this.snapshots.cleanup().catch(error => {
        this.ctx.logger?.warn?.('chat-toolbox: periodic cleanup failed: %s', error?.message ?? error)
      })
    }, minutes * 60000)
    this.cleanupTimer.unref?.()
  }

  // Keep concrete methods for Typert introspection. The wire signatures and
  // descriptions are owned by the merged protocol and Host manifest.
  /**
   * Report which expert and skill sources the running DSH exposes.
   * Read-only: every source is optional, and one that cannot be read is
   * reported as unavailable instead of failing the answer.
   * @param {AbortSignal} [signal] Caller lifetime.
   * @returns {Promise<object>} Availability and counts per source.
   */
  async hubStatus(signal) {
    signal?.throwIfAborted()
    this.syncExpertPresets()
    const hub = enabled(this.config, 'hubEnabled')
    const experts = hub && enabled(this.config, 'expertsEnabled')
    const skills = hub && enabled(this.config, 'skillsEnabled')
    return readHubStatus({
      presets: experts ? this.ctx.get('agentPresets') : undefined,
      skills: skills ? this.ctx.get('skills') : undefined,
      sessionCatalog: skills ? this.ctx.get('sessionSkillCatalog') : undefined,
    }, signal)
  }

  expertsOverview(signal) {
    return callStore(this, 'expert', signal, () => this.experts.overview(), 'expertsEnabled')
  }

  expertsRead(request, signal) {
    return callStore(this, 'expert', signal, () => this.experts.read(request?.id, request?.kind), 'expertsEnabled')
  }

  expertsSave(request, signal) {
    return callStore(this, 'expert', signal, () => this.experts.save(request), 'expertsEnabled')
  }

  expertsRemove(request, signal) {
    return callStore(this, 'expert', signal, () => this.experts.remove(request?.id), 'expertsEnabled')
  }

  skillsOverview(request, signal) {
    return callStore(this, 'skill', signal, () => this.skillHub.overview(skillScope(request), signal), 'skillsEnabled')
  }

  skillsRead(request, signal) {
    return callStore(this, 'skill', signal, () => this.skillHub.read({ name: request?.name, project: request?.project, ...skillScope(request) }, signal), 'skillsEnabled')
  }

  skillsSave(request, signal) {
    return callStore(this, 'skill', signal, () => this.skillHub.save(request?.skill), 'skillsEnabled')
  }

  skillsRemove(request, signal) {
    return callStore(this, 'skill', signal, () => this.skillHub.remove(request), 'skillsEnabled')
  }

  async reviewTools(signal) {
    signal?.throwIfAborted()
    if (!enabled(this.config, 'reviewDiagnosticsEnabled')) throw failure('disabled', 'This feature is turned off')
    return readReviewTools(signal)
  }

  /** A manual review shares the same session guard and lifetime as automatic calls. */
  advisorReview(request, signal) {
    return this.advisor.manual(request, signal)
  }

  /** Read-only local git-diff review through the same one-shot model pipeline. */
  codeReview(request, signal) {
    const work = runCodeReview(this, request, signal, chunks => collectEnhancedText(chunks, {
      maxOutputBytes: 49152,
      signal,
      originalPrompt: '',
    }))
    this.enhancer?.pending?.add(work)
    const remove = () => this.enhancer?.pending?.delete(work)
    void work.then(remove, remove)
    return work
  }

  reviewFeedback(request, signal) {
    return reviewFeedback(this, request, signal, collectEnhancedText)
  }

  acceptanceReport(request, signal) {
    return acceptanceReport(this, request, signal)
  }

  codingReport(request, signal) {
    return codingReport(this, request, signal)
  }

  continuity = continuityRuntime(this, SNAPSHOT_STATE_DIR)

  continuityReport(request, signal) {
    return this.continuity.report(request, signal)
  }

  syncCodingDiagnostics() {
    diagnosticsEnabled(this)
  }
}

import { continuityRuntime } from './src/host/continuity-runtime.js'
import { codingReport, diagnosticsEnabled } from './src/host/coding-diagnostics.js'
