import { Service } from '@deepseek-ai/cordis'
import { Remote, RemoteError, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'
import { normalizeChatZhTarget } from './src/client/zh/target.js'
import TYPERT_REMOTE from './remote.js'
import { readJson, writeJson } from './src/host/json-store.js'
import { createHostManifest } from './src/host/manifest.js'
import { PromptEnhancerService } from './src/enhancer/service.js'
import { configFields as ENHANCER_CONFIG_FIELDS } from './src/enhancer/host/schema.js'
import {
  computeRecallPlan,
  extractMessageContentSummary,
  findLatestAgentPreset,
  findLatestModelSelection,
  findLatestRecallTarget,
  findLatestTitleEvent,
  findUserMessageById,
} from './src/recall-plan.js'
import { FileSnapshotStore } from './src/file-snapshots.js'
import { isStrictlyInside } from './src/workspace-baseline.js'
import { captureBaseline, restoreWorkspace } from './src/host/workspace-restore.js'
import { WorkspaceBaselineStore } from './src/workspace-baseline-store.js'
import { createMcpConsole } from './src/mcp/console.js'
import { readHubStatus } from './src/hub/status.js'
import { createExpertStore } from './src/hub/experts.js'
import { createSkillStore } from './src/hub/skills.js'
import { readLive as readConfigValue, normalizeRetention, RETENTION_DEFAULTS as D, RETENTION_LIMITS as L } from './src/retention-settings.js'
import z from '@deepseek-ai/schemastery'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { mkdirSync, readFileSync, appendFileSync } from 'node:fs'
import { lstat, realpath, unlink } from 'node:fs/promises'

/**
 * Retention settings edited on the plugin's settings page, plus the optional
 * sidebar activity bar and slash-menu Chinese-description toggles. Fields are
 * volatile so the page can change them without reloading the plugin; the host
 * refreshes retention on snapshots, restores and cleanup. UI queries only read display options.
 *
 * The prompt-enhancement half (`maxInputBytes` to `profiles`) is spread in from
 * `src/enhancer/host/schema.js`: the merged plugin owns one Loader row, so one
 * Config schema must validate every field both settings sections edit. Both
 * services receive this same resolved object, which keeps volatile fields live
 * for both halves.
 */
export const ConfigSchema = z.object({
  sidebarActivityBar: z.boolean().default(true).volatile(),
  slashMenuZh: z.boolean().default(true).volatile(),
  // Conversation-area Chinese layer: master toggle, display mode, and the language
  // tag handed to the translator. Volatile for the same reason as the other tools:
  // the settings page changes them without reloading the plugin.
  chatZh: z.boolean().default(true).volatile(),
  chatZhMode: z.union(['bilingual', 'zh']).default('bilingual').volatile(),
  chatZhTarget: z.string().default('zh-CN').volatile(),
  // Launchers the user unpinned. The host keeps that pin list in memory only, so
  // a restart re-pins everything; the client replays this list on the next start.
  panelPins: z.array(z.string()).default([]).volatile(),
  maxMessages: z.number().step(1).min(L.maxMessages.min).max(L.maxMessages.max).default(D.maxMessages).volatile(),
  maxRedo: z.number().step(1).min(L.maxRedo.min).max(L.maxRedo.max).default(D.maxRedo).volatile(),
  maxAgeDays: z.number().step(1).min(L.maxAgeDays.min).max(L.maxAgeDays.max).default(D.maxAgeDays).volatile(),
  pruneOnLimit: z.boolean().default(D.pruneOnLimit).volatile(),
  pruneOnStartup: z.boolean().default(D.pruneOnStartup).volatile(),
  pruneIntervalMinutes: z.number().step(1).min(L.pruneIntervalMinutes.min).max(L.pruneIntervalMinutes.max).default(D.pruneIntervalMinutes).volatile(),
  persist: z.boolean().default(D.persist).volatile(),
  ...ENHANCER_CONFIG_FIELDS,
})

/** Persisted snapshot state so recall/undo survive plugin reloads and DSH restarts. */
const SNAPSHOT_STATE_DIR = join(homedir(), '.dsh', 'chat-toolbox')
const SNAPSHOT_STATE_PATH = join(SNAPSHOT_STATE_DIR, 'file-snapshots.json')
/** Optional user-supplied slash-menu description overrides (name -> Chinese text). */
const SLASH_ZH_OVERRIDES_PATH = join(SNAPSHOT_STATE_DIR, 'slash-zh.json')
/**
 * Optional user-supplied conversation dictionary (identifier -> Chinese text). The
 * built-in entries live in `src/client/zh/dict.js`; this file only adds/overrides,
 * so deleting it restores the shipped defaults.
 */
const CHAT_ZH_DICT_PATH = join(SNAPSHOT_STATE_DIR, 'chat-zh.json')
/** One translation batch stays small so a burst never becomes a long request. */
const CHAT_ZH_MAX_BATCH = 20
/** Per-fragment cap; longer values are reported as skipped instead of truncated mid-word. */
const CHAT_ZH_MAX_CHARS = 1200
/**
 * A fragment that starts with this marker is a client diagnostics frame, not text to
 * translate: it is dropped from the batch and never reaches the translator.
 */
const CHAT_ZH_PROBE_PREFIX = '\u0001probe:'
/**
 * Optional `translateChat` diagnostics log. Nothing is written unless
 * `DSH_CHAT_TOOLBOX_TRANSLATE_LOG=1` is set when the call arrives, and even then the
 * file holds metadata only (timestamps, event names, counts, target language), never
 * a fragment's text. The path is an instance field so tests can point it elsewhere.
 */
const CHAT_ZH_LOG_PATH = join(SNAPSHOT_STATE_DIR, 'translate-chat.log')
/** State written before the plugin was renamed, read once so existing restore data survives. */
const LEGACY_SNAPSHOT_STATE_PATH = join(homedir(), '.dsh', 'message-recall-pro', 'file-snapshots.json')
/** Persisted workspace baselines so created-file cleanup survives a DSH restart. */
const BASELINES_STATE_PATH = join(SNAPSHOT_STATE_DIR, 'workspace-baselines.json')
/** Changelog shown inside PromptCraft; the package ships this exact file. */
const CHANGELOG_PATH = fileURLToPath(new URL('./CHANGELOG.md', import.meta.url))
const CHANGELOG_MAX_CHARS = 20000
/** Cap the number of persisted baselines independently of `maxMessages` to bound the file. */
const BASELINE_MAX_MESSAGES = 40
/** How many of the newest baselines keep their memory-only content pre-images. */
const BASELINE_CONTENT_MAX_MESSAGES = 6
function failure(code, message, details = {}) {
  return new RemoteError(`chatToolbox/${code}`, message, details)
}

/** Translate store errors at one RPC boundary. Keep cancellation and coded errors intact. */
async function callStore(scope, signal, run) {
  signal?.throwIfAborted()
  try {
    return await run()
  } catch (error) {
    if (signal?.aborted || error instanceof RemoteError) throw error
    const code = typeof error?.code === 'string' && error.code.startsWith(`${scope}-`) ? error.code : `${scope}-failed`
    const name = scope === 'mcp' ? 'MCP' : scope
    throw failure(code, error instanceof Error ? error.message : `The ${name} operation failed`,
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

/** Map one translator failure onto the per-item codes the client can act on. */
export function translationFailureCode(error) {
  const code = typeof error?.code === 'string' ? error.code : ''
  const message = typeof error?.message === 'string' ? error.message : ''
  if (/TIMEOUT/i.test(code) || /timeout|timed out/i.test(message)) return 'timeout'
  if (/UNAVAILABLE|INACTIVE/i.test(code)
    || /unavailable|not configured|not available|fetch failed|ENOTFOUND|ECONN/i.test(message)) return 'unavailable'
  return 'failed'
}

function readToggle(raw) {
  return readConfigValue(raw) !== false
}

function dictionaryEntries(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  return Object.fromEntries(Object.entries(raw).filter(([key, value]) => key && typeof value === 'string' && value))
}

/** A missing, replaced or malformed dictionary must not keep the old cache alive. */
function readDictionary(path, cache) {
  return readJson(path, cache, raw => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Expected a dictionary')
    return dictionaryEntries(raw)
  }, {})
}

/** The configured conversation translation target when it is a valid tag, else `zh-CN`. */
function configuredChatZhTarget(config) {
  return normalizeChatZhTarget(readConfigValue(config?.chatZhTarget)) ?? 'zh-CN'
}

/** True when the optional translator service is mounted with the two calls the Chinese layers need. */
function hasTranslator(translator) {
  return Boolean(translator && typeof translator.resolve === 'function' && typeof translator.translate === 'function')
}

/**
 * Append-only diagnostics writer for `translateChat`. Without a path it is a no-op, so
 * the default (logging off) never touches the filesystem.
 * @param {string | undefined} path
 */
function createChatZhLogger(path) {
  if (path === undefined) return () => { /* logging is opt-in */ }
  return (payload) => {
    try {
      mkdirSync(dirname(path), { recursive: true })
      appendFileSync(path, `${JSON.stringify(payload)}\n`, 'utf8')
    } catch { /* diagnostics only */ }
  }
}

export default class ChatToolboxService extends TypertRemoteService {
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
    this.config = config ?? {}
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
    this.snapshots = new FileSnapshotStore(undefined, {
      onError,
      statePath: SNAPSHOT_STATE_PATH,
      legacyStatePath: LEGACY_SNAPSHOT_STATE_PATH,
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
    // MCP settings console: reads and writes only the `servers` map of the
    // profile's `@deepseek-ai/dsh-mcp-manager` row. Both services it needs are
    // optional, so the plugin still loads on a build or profile without them.
    this.mcp = createMcpConsole(ctx)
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

    // The enhancement half owns its own abort/drain effect; it runs in this fiber.
    this.enhancer?.init()

    // Register the stored experts as presets. Mounting a preset tree is slow, so
    // this starts in the background and withdraws every registration on unload.
    this.ctx.effect(() => this.experts.start(), 'chat-toolbox: expert presets')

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
      if (message?.source?.kind !== 'user') return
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
      await this.captureBeforeChange(target, actor)
      return next()
    }
    this.ctx.on('fs/write-intent', guard)
    this.ctx.on('fs/edit-intent', guard)
    this.ctx.on('fs/delete-intent', guard)
  }

  /** Re-read the live settings and apply them to the store when they changed. */
  refreshSettings() {
    const { settings, issues } = normalizeRetention(this.config)
    const serialized = JSON.stringify(settings)
    if (serialized === this.appliedSettings) return settings
    for (const issue of issues) this.ctx.logger?.warn?.('chat-toolbox: setting %s', issue)
    this.appliedSettings = serialized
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
    signal?.throwIfAborted()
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
    signal?.throwIfAborted()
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
    signal?.throwIfAborted()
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
    signal?.throwIfAborted()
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
    signal?.throwIfAborted()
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

  readSlashZhOverrides() {
    this.slashZhCache = readDictionary(this.slashZhOverridesPath, this.slashZhCache)
    return this.slashZhCache.value
  }

  readChatZhDict() {
    this.chatZhCache = readDictionary(this.chatZhDictPath, this.chatZhCache)
    return this.chatZhCache.value
  }

  /** Read one string config field, tolerating schemastery refs and plain values. */
  readConfigString(raw, fallback, allowed) {
    const value = readConfigValue(raw)
    if (typeof value !== 'string' || value.trim() === '') return fallback
    const trimmed = value.trim()
    return allowed === undefined || allowed.includes(trimmed) ? trimmed : fallback
  }

  /**
   * Live UI toggles for the client; re-read on every query so settings changes apply at once.
   * `chatZhTranslator` tells the client whether the translator service is mounted, and
   * `chatZhTarget` is always a validated language tag (`zh-CN` when the setting is not).
   */
  async uiOptions(signal) {
    signal?.throwIfAborted()
    return {
      sidebarActivityBar: readToggle(this.config?.sidebarActivityBar),
      slashMenuZh: readToggle(this.config?.slashMenuZh),
      slashZhOverrides: this.readSlashZhOverrides(),
      chatZh: readToggle(this.config?.chatZh),
      chatZhMode: this.readConfigString(this.config?.chatZhMode, 'bilingual', ['bilingual', 'zh']),
      chatZhTarget: configuredChatZhTarget(this.config),
      chatZhTranslator: hasTranslator(this.ctx.get('translator')),
      chatZhDict: this.readChatZhDict(),
    }
  }

  /** Read the shipped release notes for the in-settings changelog panel. */
  async changelog(signal) {
    signal?.throwIfAborted()
    try {
      const source = readFileSync(this.changelogPath ?? CHANGELOG_PATH, 'utf8')
      signal?.throwIfAborted()
      return {
        text: source.slice(0, CHANGELOG_MAX_CHARS),
        truncated: source.length > CHANGELOG_MAX_CHARS,
      }
    } catch (error) {
      if (error?.name === 'AbortError') throw error
      // A missing/unreadable package asset leaves the panel with a retryable
      // empty state instead of turning a settings visit into an RPC failure.
      return { text: '', truncated: false }
    }
  }

  /**
   * Enumerate every slash-menu row for a session: host/plugin commands plus the
   * skill catalog, each with its source description. This is the data behind the
   * menu, so a scan covers rows even while the menu is closed.
   *
   * Skills come from the same Session-addressed catalog the menu reads
   * (`skills/list` → `sessionSkillCatalog`): it resolves the session's cwd and
   * preset scope and keeps only user-invocable skills. The root `skills`
   * registry is the wrong view — the Web composition disables the host
   * `skill-filesystem` row and each preset owns local discovery — so reading it
   * reported only the host-plane runtime skills and missed every preset skill
   * the menu shows.
   */
  async scanSlash(request, signal) {
    signal?.throwIfAborted()
    const sessionId = typeof request?.sessionId === 'string' ? request.sessionId : undefined
    const rows = []
    try {
      const agent = sessionId === undefined ? undefined : this.ctx.agents?.get?.(sessionId)
      const commands = this.ctx.get('commands')
      if (agent !== undefined && typeof commands?.list === 'function') {
        for (const descriptor of commands.list(agent)) {
          rows.push({ source: 'command', name: descriptor.name, description: descriptor.description ?? '' })
        }
      }
      for (const summary of await this.scanSkills(sessionId, signal)) {
        rows.push({ source: 'skill', name: summary.name, description: summary.description ?? '' })
      }
      // Carry the persisted dictionary so the client can reconcile translations over
      // the same proven RPC, independent of the uiOptions poll and of the GUI origin.
      return { rows, overrides: this.readSlashZhOverrides() }
    } catch (error) {
      if (error instanceof RemoteError) throw error
      throw failure('scan-failed', error instanceof Error ? error.message : 'Failed to scan the slash catalog')
    }
  }

  /**
   * Skill rows visible to one session, preferring the Session-addressed catalog
   * that serves the slash menu so the scan and the menu agree. Falls back to the
   * host registry when that service is absent (non-Web compositions) or when the
   * session cannot be inspected; an aborted request is never swallowed.
   * @param {string|undefined} sessionId session whose cwd and preset select the view
   * @param {AbortSignal|undefined} signal caller lifetime
   * @returns {Promise<Array<{name:string, description?:string}>>}
   */
  async scanSkills(sessionId, signal) {
    const catalog = this.ctx.get('sessionSkillCatalog')
    if (sessionId !== undefined && typeof catalog?.list === 'function') {
      try {
        const value = await catalog.list({ sessionId }, signal)
        return Array.isArray(value?.skills) ? value.skills : []
      } catch (error) {
        if (signal?.aborted) throw error
        // An unknown session or a cold catalog degrades to the host registry below.
      }
    }
    const skills = this.ctx.get('skills')
    if (typeof skills?.list !== 'function') return []
    const summaries = await skills.list({ sessionId, signal })
    return Array.isArray(summaries) ? summaries : []
  }

  /**
   * Machine-translate untranslated descriptions to Simplified Chinese through the
   * optional translator service (anonymous Bing by default; no API key or tokens).
   * Rejects with translator-unavailable when the service is not mounted.
   */
  async translateSlash(request, signal) {
    signal?.throwIfAborted()
    const translator = this.ctx.get('translator')
    if (!translator || typeof translator.resolve !== 'function' || typeof translator.translate !== 'function') {
      throw failure('translator-unavailable', 'The translator service is not available; enable the translation plugin to use Translate.')
    }
    const all = Array.isArray(request?.items) ? request.items : []
    const items = all.slice(0, 60)
    // Count every item that will not be translated: those beyond the batch cap
    // plus empty-description / nameless rows dropped below. This matches
    // translateChat's "skipped = everything not sent" convention.
    let skipped = Math.max(0, all.length - items.length)
    const translations = []
    for (const item of items) {
      signal?.throwIfAborted()
      const text = typeof item?.description === 'string' ? item.description : ''
      if (text === '' || typeof item?.name !== 'string') { skipped += 1; continue }
      const spec = translator.resolve({ text, targetLanguage: 'zh-CN' })
      const zh = await translator.translate(spec, signal)
      translations.push({ source: item.source === 'skill' ? 'skill' : 'command', name: item.name, zh: String(zh ?? '') })
    }
    // Explicit truncation count so the client can tell the user rather than silently drop.
    return { translations, skipped }
  }

  /**
   * Machine-translate conversation row fragments through the optional translator
   * service (anonymous Bing by default: no API key, no Session writes).
   *
   * Each fragment is resolved and translated on its own with its own try/catch, so a
   * timeout on one row cannot drop the rest of the batch; the result reports a
   * `zh: null` plus an error code per failure. The batch is capped at
   * `CHAT_ZH_MAX_BATCH` fragments of at most `CHAT_ZH_MAX_CHARS` characters each;
   * anything beyond that is counted in `skipped` rather than sent.
   *
   * While `chatZh` is off the call answers with an empty result and touches neither
   * the translator nor the log. `\u0001probe:` frames are a client diagnostics channel:
   * they are dropped from the batch and never translated, while the real fragments in
   * the same request still go through; a request carrying only probes answers
   * `{ translations: [], skipped: 0 }` without contacting the translator. The target
   * language is `request.target` when it is a valid tag (see `normalizeChatZhTarget`),
   * else the configured one, else `zh-CN`.
   *
   * Diagnostics are opt-in: nothing is written unless `DSH_CHAT_TOOLBOX_TRANSLATE_LOG`
   * is exactly `1` when the call arrives. Even then `this.chatZhLogPath` receives
   * metadata only (timestamps, event names, counts, target language), never a
   * fragment's text or a probe's payload.
   */
  async translateChat(request, signal) {
    signal?.throwIfAborted()
    const entries = Array.isArray(request?.texts) ? request.texts : []
    if (!readToggle(this.config?.chatZh)) {
      return { translations: [], skipped: entries.filter(value => typeof value === 'string').length }
    }
    const debug = createChatZhLogger(
      process.env.DSH_CHAT_TOOLBOX_TRANSLATE_LOG === '1' ? this.chatZhLogPath : undefined,
    )
    debug({ at: Date.now(), event: 'enter', raw: Array.isArray(request?.texts) ? request.texts.length : -1 })
    const isProbe = value => typeof value === 'string' && value.startsWith(CHAT_ZH_PROBE_PREFIX)
    const probes = entries.filter(isProbe)
    const raw = entries.filter(value => !isProbe(value))
    // A probe's payload stays out of the log; only its size is recorded.
    for (const probe of probes) {
      debug({ at: Date.now(), event: 'probe', bytes: Buffer.byteLength(probe.slice(CHAT_ZH_PROBE_PREFIX.length), 'utf8') })
    }
    if (probes.length > 0 && raw.length === 0) return { translations: [], skipped: 0 }
    const translator = this.ctx.get('translator')
    if (!hasTranslator(translator)) {
      debug({ at: Date.now(), event: 'unavailable' })
      throw failure('translator-unavailable', 'The translator service is not available; enable the translation plugin to use conversation Chinese.')
    }
    const target = normalizeChatZhTarget(request?.target) ?? configuredChatZhTarget(this.config)
    const texts = []
    for (const value of raw) {
      if (typeof value !== 'string') continue
      const text = value.trim()
      if (text === '' || text.length > CHAT_ZH_MAX_CHARS) continue
      if (texts.length >= CHAT_ZH_MAX_BATCH) break
      if (!texts.includes(text)) texts.push(text)
    }
    const skipped = Math.max(0, raw.length - texts.length)
    debug({ at: Date.now(), event: 'call', count: texts.length, target })
    const translations = []
    for (const text of texts) {
      signal?.throwIfAborted()
      try {
        const spec = translator.resolve({ text, targetLanguage: target })
        const translated = await translator.translate(spec, signal)
        const zh = typeof translated === 'string' ? translated.trim() : ''
        if (zh === '') translations.push({ text, zh: null, error: 'failed' })
        else translations.push({ text, zh })
      } catch (error) {
        if (signal?.aborted) throw error
        translations.push({ text, zh: null, error: translationFailureCode(error) })
      }
    }
    debug({ at: Date.now(), event: 'done', ok: translations.filter(item => item.zh !== null).length, failed: translations.filter(item => item.zh === null).length })
    return { translations, skipped }
  }

  /** Merge overrides into the user slash-zh.json dictionary, persist, and return the merged map. */
  async saveSlashOverrides(request, signal) {
    signal?.throwIfAborted()
    try {
      const current = readDictionary(this.slashZhOverridesPath)
      if (current.error) throw current.error
      const merged = { ...current.value, ...dictionaryEntries(request?.entries) }
      writeJson(this.slashZhOverridesPath, merged)
      this.slashZhCache = null
      return { overrides: merged }
    } catch (error) {
      throw failure('save-failed', error instanceof Error ? error.message : 'Failed to write the slash dictionary')
    }
  }

  // Keep concrete methods for Typert introspection. The wire signatures and
  // descriptions are owned by the merged protocol and Host manifest.
  mcpOverview(signal) {
    return callStore('mcp', signal, () => this.mcp.overview())
  }

  mcpStatuses(signal) {
    return callStore('mcp', signal, () => this.mcp.statuses())
  }

  mcpSaveServer(request, signal) {
    return callStore('mcp', signal, () => this.mcp.save(request))
  }

  mcpRemoveServer(request, signal) {
    return callStore('mcp', signal, () => this.mcp.remove(request))
  }

  mcpProbeServer(request, signal) {
    return callStore('mcp', signal, () => this.mcp.probe(request, signal))
  }

  mcpRestartServer(request, signal) {
    return callStore('mcp', signal, () => this.mcp.restart(request))
  }

  /**
   * Report which expert, skill, and connector sources the running DSH exposes.
   * Read-only: every source is optional, and one that cannot be read is
   * reported as unavailable instead of failing the answer.
   * @param {AbortSignal} [signal] Caller lifetime.
   * @returns {Promise<object>} Availability and counts per source.
   */
  async hubStatus(signal) {
    signal?.throwIfAborted()
    return readHubStatus({
      presets: this.ctx.get('agentPresets'),
      skills: this.ctx.get('skills'),
      sessionCatalog: this.ctx.get('sessionSkillCatalog'),
      mcp: this.mcp,
    }, signal)
  }

  expertsOverview(signal) {
    return callStore('expert', signal, () => this.experts.overview())
  }

  expertsRead(request, signal) {
    return callStore('expert', signal, () => this.experts.read(request?.id, request?.kind))
  }

  expertsSave(request, signal) {
    return callStore('expert', signal, () => this.experts.save(request))
  }

  expertsRemove(request, signal) {
    return callStore('expert', signal, () => this.experts.remove(request?.id))
  }

  skillsOverview(request, signal) {
    return callStore('skill', signal, () => this.skillHub.overview(skillScope(request), signal))
  }

  skillsRead(request, signal) {
    return callStore('skill', signal, () => this.skillHub.read({ name: request?.name, ...skillScope(request) }, signal))
  }

  skillsSave(request, signal) {
    return callStore('skill', signal, () => this.skillHub.save(request?.skill))
  }

  skillsRemove(request, signal) {
    return callStore('skill', signal, () => this.skillHub.remove(request))
  }
}
