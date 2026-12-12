import { Service } from '@deepseek-ai/cordis'
import { Remote, RemoteError, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'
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
  isRecallableUserMessage,
} from './src/recall-plan.js'
import { FileSnapshotStore } from './src/file-snapshots.js'
import { scanManifest, diffManifest, existingDirs, pruneEmptyDirsUpTo } from './src/workspace-baseline.js'
import { WorkspaceBaselineStore } from './src/workspace-baseline-store.js'
import { createMcpConsole } from './src/mcp/console.js'
import { readHubStatus } from './src/hub/status.js'
import { createExpertStore } from './src/hub/experts.js'
import { createSkillStore } from './src/hub/skills.js'
import { normalizeRetention, RETENTION_DEFAULTS as D, RETENTION_LIMITS as L } from './src/retention-settings.js'
import z from '@deepseek-ai/schemastery'
import { homedir } from 'node:os'
import { dirname, join, relative, resolve, isAbsolute, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { mkdirSync, readFileSync, statSync, writeFileSync, appendFileSync, existsSync } from 'node:fs'
import { stat as statAsync, unlink as unlinkAsync, readFile as readFileAsync } from 'node:fs/promises'

/**
 * Retention settings edited on the plugin's settings page, plus the optional
 * sidebar activity bar and slash-menu Chinese-description toggles. Fields are
 * volatile so the page can change them without reloading the plugin; the host
 * re-reads them before every snapshot, recall, cleanup pass, and `uiOptions` query.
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
/** Longest target language tag handed to the translator; see `normalizeChatZhTarget`. */
const CHAT_ZH_TARGET_MAX_LENGTH = 35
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
/**
 * Directory names the workspace baseline never walks. They are large, generated, or
 * version-control internals, and none of them is a place a recalled message should
 * clean up. Matching is by basename or relative-path prefix (see workspace-baseline.js).
 *
 * `__pycache__` is deliberately NOT ignored: Python writes it as a side effect of the
 * turn (e.g. a `pip --target .pdflibs` + import), so ignoring it would leave the
 * bytecode behind and keep the created directory non-empty (and therefore unpruned).
 */
const WORKSPACE_SCAN_IGNORES = Object.freeze([
  'node_modules', '.git', '.hg', '.svn', 'dist', 'build', 'out', '.next', '.turbo',
  '.cache', '.tmp', '.venv', 'venv', '.dsh',
])
/**
 * Upper bound on files per baseline scan. A workspace that exceeds it is skipped
 * for that turn (the baseline is treated as unavailable) rather than risking a slow
 * scan; recall then falls back to file-tool snapshots only, exactly like today.
 */
const WORKSPACE_SCAN_MAX_FILES = 20000
/** Persisted workspace baselines so created-file cleanup survives a DSH restart. */
const BASELINES_STATE_PATH = join(SNAPSHOT_STATE_DIR, 'workspace-baselines.json')
/** Changelog shown inside PromptCraft; the package ships this exact file. */
const CHANGELOG_PATH = fileURLToPath(new URL('./CHANGELOG.md', import.meta.url))
const CHANGELOG_MAX_CHARS = 20000
/** Cap the number of persisted baselines independently of `maxMessages` to bound the file. */
const BASELINE_MAX_MESSAGES = 40
/** How many of the newest baselines keep their memory-only content pre-images. */
const BASELINE_CONTENT_MAX_MESSAGES = 6
/** Largest single file whose original bytes are kept for content-level restore. */
const BASELINE_CONTENT_MAX_FILE_BYTES = 128 * 1024
/** Per-message ceiling on the bytes kept for content-level restore. */
const BASELINE_CONTENT_MAX_MESSAGE_BYTES = 4 * 1024 * 1024
/** Binary/media extensions whose bytes are never kept for content-level restore. */
const BASELINE_CONTENT_SKIP_EXT = new Set([
  '.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp', '.ico', '.pdf', '.zip', '.gz', '.tgz',
  '.tar', '.7z', '.rar', '.mp3', '.mp4', '.mov', '.wav', '.woff', '.woff2', '.ttf', '.otf',
  '.eot', '.wasm', '.exe', '.dll', '.so', '.dylib', '.node', '.bin', '.class', '.jar',
  '.pyc', '.pyo',
])

function failure(code, message, details = {}) {
  return new RemoteError(`chatToolbox/${code}`, message, details)
}

/**
 * Turn one MCP console failure into the wire error. The console throws coded
 * plain errors so it stays testable without the Remote protocol; a failure
 * from ConfigEditor or the manager that carries no `mcp-*` code is reported as
 * `mcp-failed` with its own message rather than guessed into a narrower code.
 * @param {unknown} error Failure thrown by the MCP console.
 * @returns {RemoteError}
 */
function mcpFailure(error) {
  if (error instanceof RemoteError) return error
  const code = typeof error?.code === 'string' && error.code.startsWith('mcp-') ? error.code : 'mcp-failed'
  return failure(
    code,
    error instanceof Error ? error.message : 'The MCP operation failed',
    error && typeof error.details === 'object' && error.details !== null ? error.details : {},
  )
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

export { createHostManifest }

/**
 * Turn one expert-store failure into the wire error. The store throws coded
 * plain errors so it stays testable without the Remote protocol; a failure from
 * the preset registry that carries no `expert-` code is reported as
 * `expert-failed` with its own message rather than guessed into a narrower code.
 * @param {unknown} error Failure thrown by the expert store.
 * @returns {RemoteError}
 */
function expertFailure(error) {
  if (error instanceof RemoteError) return error
  const code = typeof error?.code === 'string' && error.code.startsWith('expert-') ? error.code : 'expert-failed'
  return failure(
    code,
    error instanceof Error ? error.message : 'The expert operation failed',
    error && typeof error.details === 'object' && error.details !== null ? error.details : {},
  )
}

/**
 * Turn a skill-store failure into the wire error. Validation details and the
 * stable `skill-*` code reach the form; unrelated I/O errors get the generic
 * `skill-failed` code.
 * @param {unknown} error Failure thrown by the skill store.
 * @returns {RemoteError}
 */
function skillFailure(error) {
  if (error instanceof RemoteError) return error
  const code = typeof error?.code === 'string' && error.code.startsWith('skill-') ? error.code : 'skill-failed'
  return failure(
    code,
    error instanceof Error ? error.message : 'The skill operation failed',
    error && typeof error.details === 'object' && error.details !== null ? error.details : {},
  )
}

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
          const buf = Buffer.from(chunk)
          bytes += buf.byteLength
          if (bytes > RECALL_ATTACHMENT_MAX_BYTES) { tooLarge = true; break }
          chunks.push(buf)
        }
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

/**
 * Validate a target language tag before it reaches the translator or the client.
 * Only a plain tag of ASCII letters and digits (`zh-CN`, `ja`) of at most
 * `CHAT_ZH_TARGET_MAX_LENGTH` characters is accepted; anything else, including a
 * non-string, yields `null` so callers fall back to their default instead of
 * forwarding an arbitrary string.
 * @param {unknown} value
 * @returns {string | null} The trimmed tag, or `null` when the value is not a valid tag.
 */
export function normalizeChatZhTarget(value) {
  if (typeof value !== 'string') return null
  const tag = value.trim()
  if (tag === '' || tag.length > CHAT_ZH_TARGET_MAX_LENGTH) return null
  return /^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(tag) ? tag : null
}

/** Unwrap a schemastery ref (`.get()`) to its plain value; anything else passes through. */
function readConfigValue(raw) {
  let value = raw
  if (value !== null && typeof value === 'object' && typeof value.get === 'function') {
    try { value = value.get() } catch { return undefined }
  }
  return value
}

/** Read one boolean config field as on/off, tolerating schemastery refs and plain values. */
function readToggle(raw) {
  return typeof raw === 'object' && raw !== null && typeof raw.get === 'function'
    ? raw.get() !== false
    : raw !== false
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
    this.snapshots = new FileSnapshotStore(undefined, {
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
    markRemote(this, 'recall')
    markRemote(this, 'finalizeArchive')
    markRemote(this, 'undoRecall')
    markRemote(this, 'purgeResidues')
    markRemote(this, 'archiveChild')
    markRemote(this, 'uiOptions')
    markRemote(this, 'changelog')
    markRemote(this, 'scanSlash')
    markRemote(this, 'translateSlash')
    markRemote(this, 'translateChat')
    markRemote(this, 'saveSlashOverrides')
    markRemote(this, 'mcpOverview')
    markRemote(this, 'mcpStatuses')
    markRemote(this, 'mcpSaveServer')
    markRemote(this, 'mcpRemoveServer')
    markRemote(this, 'mcpProbeServer')
    markRemote(this, 'mcpRestartServer')
    markRemote(this, 'hubStatus')
    markRemote(this, 'expertsOverview')
    markRemote(this, 'expertsRead')
    markRemote(this, 'expertsSave')
    markRemote(this, 'expertsRemove')
    markRemote(this, 'skillsOverview')
    markRemote(this, 'skillsRead')
    markRemote(this, 'skillsSave')
    markRemote(this, 'skillsRemove')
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
    this.ctx.effect(() => () => { this.stopCleanupTimer() }, 'chat-toolbox: periodic cleanup timer')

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
    this.baselines.persistEnabled = settings.persist
    this.baselines.maxMessages = Math.min(settings.maxMessages, BASELINE_MAX_MESSAGES)
    if (this.baselines.persisting) void this.baselines.save()
    this.scheduleCleanup()
    return settings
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
    if (minutes <= 0) return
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

  /**
   * Snapshot the workspace tree at turn start. Best-effort: a missing workspace,
   * an oversized tree, or a scan error leaves no baseline, and recall degrades to
   * the file-tool snapshots alone (today's behavior) for that message.
   */
  async recordBaseline(sessionId, messageId) {
    try {
      const root = this.workspaceRootFor(sessionId)
      if (root === undefined) return
      const baseline = await scanManifest(root, { ignore: WORKSPACE_SCAN_IGNORES, maxFiles: WORKSPACE_SCAN_MAX_FILES })
      if (baseline.truncated) {
        this.ctx.logger?.warn?.('chat-toolbox: workspace baseline skipped for %s (more than %d files)', root, WORKSPACE_SCAN_MAX_FILES)
        return
      }
      const content = await this.captureBaselineContent(root, baseline.entries)
      this.baselines.set(messageId, {
        root,
        startedAt: this.snapshots.now(),
        entries: baseline.entries,
        dirs: baseline.dirs,
        content,
      })
    } catch (error) {
      this.ctx.logger?.warn?.('chat-toolbox: workspace baseline failed for %s: %s', sessionId, error?.message ?? error)
    }
  }

  /**
   * Read the original bytes of small text-like files so an in-place edit or delete
   * made outside the file tools can be restored. Bounded per file and per message;
   * binary/media files are skipped. Kept in memory only (never persisted).
   */
  async captureBaselineContent(root, entries) {
    const content = new Map()
    let total = 0
    for (const [rel, meta] of entries) {
      if (meta.size > BASELINE_CONTENT_MAX_FILE_BYTES) continue
      const dot = rel.lastIndexOf('.')
      const ext = dot >= 0 ? rel.slice(dot).toLowerCase() : ''
      if (BASELINE_CONTENT_SKIP_EXT.has(ext)) continue
      if (total + meta.size > BASELINE_CONTENT_MAX_MESSAGE_BYTES) break
      try {
        const bytes = await readFileAsync(join(root, rel))
        content.set(rel, bytes)
        total += bytes.length
      } catch { /* file vanished or is unreadable: skip its pre-image */ }
    }
    return content
  }

  /**
   * Diff each recalled message's baseline against the current workspace, register
   * files it created as "absent" in the snapshot store, and collect the in-place
   * edits/deletes made outside the file tools (which cannot be content-restored).
   * Returns the created files (for directory pruning) plus the absolute paths of the
   * un-restorable modified/deleted files so the recall toast can report them.
   */
  async collectCreatedFiles(ids) {
    const createdInfo = []
    const untrackedModified = []
    const untrackedDeleted = []
    const byRoot = new Map()
    for (const id of ids) {
      const baseline = this.baselines.get(id)
      if (!baseline) continue
      if (!byRoot.has(baseline.root)) byRoot.set(baseline.root, [])
      byRoot.get(baseline.root).push({ id, baseline })
    }
    for (const [root, group] of byRoot) {
      let after
      try {
        after = await scanManifest(root, { ignore: WORKSPACE_SCAN_IGNORES, maxFiles: WORKSPACE_SCAN_MAX_FILES })
      } catch (error) {
        this.ctx.logger?.warn?.('chat-toolbox: workspace rescan failed for %s: %s', root, error?.message ?? error)
        continue
      }
      if (after.truncated) continue
      for (const { id, baseline } of group) {
        const { created, modified, deleted } = diffManifest(baseline.entries, after.entries)
        const record = this.snapshots.byMessage.get(id)
        const tracked = new Set(record ? [...record.files.keys()].map(abs => relative(root, abs)) : [])
        // Treat a path as "created" only when it is both absent from the baseline and
        // freshly written after the turn started. The mtime guard prevents an old file
        // that the baseline happened to miss (e.g. an unreadable directory) from being
        // deleted: a genuinely created file always carries an mtime at/after turn start.
        const freshAfter = baseline.startedAt - 2000 // 2s clock-skew tolerance
        const createdNew = created.filter(rel => {
          if (tracked.has(rel)) return false
          const entry = after.entries.get(rel)
          return entry !== undefined && entry.mtimeMs >= freshAfter
        })
        let untrackedModifiedRel = modified.filter(rel => !tracked.has(rel))
        let untrackedDeletedRel = deleted.filter(rel => !tracked.has(rel))

        // Content-level restore: if the turn start kept the file's original bytes, seed
        // them into the snapshot store so an in-place edit or deletion outside the file
        // tools is restored too, not merely reported.
        const contentPreImages = baseline.content instanceof Map ? baseline.content : null
        if (contentPreImages && contentPreImages.size > 0) {
          const restoredSet = new Set()
          for (const rel of [...untrackedModifiedRel, ...untrackedDeletedRel]) {
            const preImage = contentPreImages.get(rel)
            if (preImage === undefined) continue
            if (this.snapshots.addOriginal(id, join(root, rel), preImage)) restoredSet.add(rel)
          }
          if (restoredSet.size > 0) {
            untrackedModifiedRel = untrackedModifiedRel.filter(rel => !restoredSet.has(rel))
            untrackedDeletedRel = untrackedDeletedRel.filter(rel => !restoredSet.has(rel))
          }
        }

        if (untrackedModifiedRel.length > 0 || untrackedDeletedRel.length > 0) {
          this.ctx.logger?.warn?.(
            'chat-toolbox: %d file(s) changed by shell/design tools in %s cannot be content-restored: %s',
            untrackedModifiedRel.length + untrackedDeletedRel.length, root,
            [...untrackedModifiedRel, ...untrackedDeletedRel].join(', '),
          )
        }
        for (const rel of untrackedModifiedRel) untrackedModified.push(join(root, rel))
        for (const rel of untrackedDeletedRel) untrackedDeleted.push(join(root, rel))
        if (createdNew.length === 0) continue
        const absList = createdNew.map(rel => join(root, rel))
        if (this.snapshots.addCreated(id, absList) > 0) {
          const existed = existingDirs(root, baseline)
          for (const abs of absList) createdInfo.push({ abs, root, existed })
        }
      }
    }
    return { createdInfo, untrackedModified, untrackedDeleted }
  }

  /** Remove empty directories a recalled message created, after its files are gone. */
  async pruneCreatedDirs(createdInfo) {
    for (const { abs, root, existed } of createdInfo) {
      if (existsSync(abs)) continue // restore failed to delete it: leave the tree alone
      try {
        await pruneEmptyDirsUpTo(dirname(abs), root, existed)
      } catch (error) {
        this.ctx.logger?.warn?.('chat-toolbox: pruning empty directories under %s failed: %s', root, error?.message ?? error)
      }
    }
  }

  /** Restore files changed by the recalled message and every later recalled message. */
  async restoreFilesForRecall(events, targetSeq) {
    this.refreshSettings()
    const ids = []
    for (let i = targetSeq; i < events.length; i += 1) {
      const event = events[i]
      if (isRecallableUserMessage(event) && event.data?.id !== undefined) ids.push(String(event.data.id))
    }
    // Register files created outside the file tools as "absent before" so restore unlinks them.
    const { createdInfo, untrackedModified, untrackedDeleted } = await this.collectCreatedFiles(ids)
    const result = await this.snapshots.restore(ids)
    await this.pruneCreatedDirs(createdInfo)
    const removedBaselines = []
    for (const id of ids) {
      const record = this.baselines.get(id)
      if (record !== undefined) removedBaselines.push({ id, record })
      this.baselines.delete(id)
    }
    for (const failed of result.failed) {
      this.ctx.logger?.warn?.('chat-toolbox: restoring %s failed: %s', failed.path, failed.message)
    }
    // Created files that restore could not remove stay on disk; report them (plus the
    // modified/deleted files that had no pre-image) so the toast can list and clean up.
    const remainingCreated = createdInfo.filter(info => existsSync(info.abs)).map(info => info.abs)
    return {
      ...result,
      cleanedCount: createdInfo.length - remainingCreated.length,
      untracked: { created: remainingCreated, modified: untrackedModified, deleted: untrackedDeleted },
      baselines: removedBaselines,
    }
  }

  /**
   * Delete files the recall toast lists as untracked residues (created files the
   * automatic rollback could not remove). Every path is confined to the session's
   * workspace root; an empty directory left behind is pruned. Returns the removed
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
    for (const raw of paths) {
      if (typeof raw !== 'string' || raw === '') continue
      const abs = resolve(raw)
      const rel = relative(root, abs)
      // Only a leading parent segment (`..` or `../…`) leaves the workspace.
      // A first segment that merely starts with two dots (`..cache/x`) is a
      // perfectly valid in-workspace path, so the bare startsWith check was
      // both too strict and a false "outside" report to the user.
      if (rel === '' || rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)) {
        failed.push({ path: raw, message: 'path is outside the workspace' })
        continue
      }
      try {
        let info = null
        try { info = await statAsync(abs) } catch { info = null }
        if (info === null) { removed.push(abs); continue } // already gone
        if (!info.isFile()) { failed.push({ path: raw, message: 'not a regular file' }); continue }
        await unlinkAsync(abs)
        removed.push(abs)
      } catch (error) {
        failed.push({ path: raw, message: error?.message ?? String(error) })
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

      // Path 1: Pending inbox recall (in-place removal without leaving the session).
      const wantsPending = itemId !== undefined || (latest === true && targetSeq === undefined)
      if (wantsPending) {
        const liveAgent = this.ctx.agents.get(sessionId)
        const pending = findPendingUserMessage(liveAgent, itemId)
        if (pending !== null) {
          const summary = extractMessageContentSummary(pending.message.content)
          try {
            await this.ctx.sessionController.updateQueue({
              sessionId,
              itemId: pending.message.id,
              action: { kind: 'remove' },
            })
            return {
              mode: 'pending',
              originalSessionId: sessionId,
              strategy: 'pending',
              recalledText: summary.text,
              attachmentCount: summary.attachmentCount,
              recalledAttachments: await loadRecalledAttachments(this.attachmentStore(), pending.message.content, signal),
              hadToolCalls: false,
              removedMessageCount: 1,
            }
          } catch (error) {
            if (!isQueueItemNotFoundError(error)) throw error
            // Item was claimed between click and RPC; fall through to durable recall below.
          }
        } else if (itemId !== undefined) {
          // Live agent absent or item already claimed: check durable log for the claimed message id.
          const claimed = findUserMessageById(observation.events, itemId)
          if (claimed === null) {
            throw failure('target-not-found', 'The pending message is no longer available to recall', { sessionId, itemId })
          }
          return await this.runDurableRecall(sessionId, observation, claimed.seq, signal)
        }
      }

      // Path 2: Durable committed user/steering message recall.
      let resolvedTargetSeq = targetSeq
      if (resolvedTargetSeq === undefined && itemId !== undefined) {
        // Re-observe fresh events in case the pending item was just claimed.
        const fresh = await this.ctx.sessionQuery.observeSession(sessionId)
        try {
          const claimed = findUserMessageById(fresh.events, itemId)
          if (claimed === null) {
            throw failure('target-not-found', 'The pending message is no longer available to recall', { sessionId, itemId })
          }
          return await this.runDurableRecall(sessionId, fresh, claimed.seq, signal)
        } finally {
          fresh[Symbol.dispose]?.()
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
    const eventTitle = findLatestTitleEvent(observation.events)
    const originalTitle = liveTitle
      ? { title: liveTitle.title, source: liveTitle.source ?? null }
      : eventTitle
        ? { title: eventTitle.title, source: eventTitle.source ?? null }
        : null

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

    // Roll back file changes made by the recalled message and every later recalled message.
    const fileRestore = await this.restoreFilesForRecall(observation.events, targetSeq)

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

    await this.snapshots.setRedo(newSessionId, fileRestore.redo)
    if (Array.isArray(fileRestore.baselines) && fileRestore.baselines.length > 0) {
      this.baselineRedoBySession.set(newSessionId, fileRestore.baselines)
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
      recalledAttachments: await loadRecalledAttachments(this.attachmentStore(), plan.content, signal),
      hadToolCalls: plan.hadToolCalls,
      removedMessageCount: plan.removedMessageCount,
      untracked: fileRestore.untracked,
      cleanedCount: fileRestore.cleanedCount,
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
    try {
      await this.ctx.workspaceRegistry.unarchiveSession(request.originalSessionId)
      const redo = this.snapshots.peekRedo(request.newSessionId)
      const baselines = this.baselineRedoBySession.get(request.newSessionId)
      if (redo) {
        const failed = await this.snapshots.reapply(redo)
        if (failed.length === 0) {
          // Only drop the redo once every file was restored; a partial failure
          // keeps the entry so a later undo can retry the remaining paths.
          await this.snapshots.clearRedo(request.newSessionId)
          if (baselines) {
            for (const { id, record } of baselines) this.baselines.set(id, record)
            this.baselineRedoBySession.delete(request.newSessionId)
          }
        } else {
          for (const item of failed) {
            this.ctx.logger?.warn?.('chat-toolbox: re-applying %s on undo failed: %s', item.path, item.message)
          }
        }
      } else if (baselines) {
        for (const { id, record } of baselines) this.baselines.set(id, record)
        this.baselineRedoBySession.delete(request.newSessionId)
      }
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

  /**
   * Read the user's slash-menu description overrides, cached by file mtime. A
   * missing, unreadable, or malformed file yields `{}` so the client falls back to
   * the built-in dictionary; this never throws into the `uiOptions` query.
   * @returns {Record<string, string>}
   */
  readSlashZhOverrides() {
    try {
      const stat = statSync(this.slashZhOverridesPath)
      if (!stat.isFile()) return {}
      if (this.slashZhCache && this.slashZhCache.mtimeMs === stat.mtimeMs) return this.slashZhCache.value
      const parsed = JSON.parse(readFileSync(this.slashZhOverridesPath, 'utf8'))
      const value = {}
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        for (const [key, val] of Object.entries(parsed)) {
          if (typeof key === 'string' && key !== '' && typeof val === 'string' && val !== '') value[key] = val
        }
      }
      this.slashZhCache = { mtimeMs: stat.mtimeMs, value }
      return value
    } catch {
      return {}
    }
  }

  /**
   * Read the user's conversation dictionary, cached by file mtime and size. The size
   * is part of the key so a rewrite that keeps the timestamp still refreshes the cache.
   * Same contract as `readSlashZhOverrides`: a missing, unreadable, or malformed file
   * yields `{}` so the client falls back to its built-in entries, and nothing throws
   * into `uiOptions`.
   * @returns {Record<string, string>}
   */
  readChatZhDict() {
    try {
      const stat = statSync(this.chatZhDictPath)
      if (!stat.isFile()) return {}
      if (this.chatZhCache
        && this.chatZhCache.mtimeMs === stat.mtimeMs
        && this.chatZhCache.size === stat.size) return this.chatZhCache.value
      const parsed = JSON.parse(readFileSync(this.chatZhDictPath, 'utf8'))
      const value = {}
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        for (const [key, val] of Object.entries(parsed)) {
          if (typeof key === 'string' && key !== '' && typeof val === 'string' && val !== '') value[key] = val
        }
      }
      this.chatZhCache = { mtimeMs: stat.mtimeMs, size: stat.size, value }
      return value
    } catch {
      return {}
    }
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
    const merged = { ...this.readSlashZhOverrides() }
    const entries = request?.entries
    if (entries && typeof entries === 'object' && !Array.isArray(entries)) {
      for (const [key, value] of Object.entries(entries)) {
        if (typeof key === 'string' && key !== '' && typeof value === 'string' && value !== '') merged[key] = value
      }
    }
    try {
      mkdirSync(dirname(this.slashZhOverridesPath), { recursive: true })
      writeFileSync(this.slashZhOverridesPath, `${JSON.stringify(merged, null, 2)}\n`, 'utf8')
      this.slashZhCache = null
      return { overrides: merged }
    } catch (error) {
      throw failure('save-failed', error instanceof Error ? error.message : 'Failed to write the slash dictionary')
    }
  }

  /**
   * Read the managed MCP servers: configured entries with their drafts and
   * origins, plus plugin-registered and retained servers the manager reports.
   * @param {AbortSignal} [signal] Caller lifetime.
   * @returns {Promise<object>} The settings page overview payload.
   */
  async mcpOverview(signal) {
    signal?.throwIfAborted()
    try {
      return this.mcp.overview()
    } catch (error) {
      throw mcpFailure(error)
    }
  }

  /**
   * Read runtime statuses only, so the page can poll without re-reading the
   * profile document on every tick.
   * @param {AbortSignal} [signal] Caller lifetime.
   * @returns {Promise<{ servers: Array<{ name: string, configured: boolean, status: object }> }>}
   */
  async mcpStatuses(signal) {
    signal?.throwIfAborted()
    try {
      return this.mcp.statuses()
    } catch (error) {
      throw mcpFailure(error)
    }
  }

  /**
   * Add, edit, rename, enable, or disable one configured MCP server. Only the
   * manager row's `servers` map is rewritten.
   * @param {{ name: string, originalName?: string, draft: object }} request Entry to write.
   * @param {AbortSignal} [signal] Caller lifetime.
   * @returns {Promise<{ name: string, entryId: string }>} The stored name and owning row id.
   */
  async mcpSaveServer(request, signal) {
    signal?.throwIfAborted()
    try {
      return await this.mcp.save(request)
    } catch (error) {
      throw mcpFailure(error)
    }
  }

  /**
   * Delete a user-added MCP server, or restore an inherited one to its base
   * entry when `restore` is true.
   * @param {{ name: string, restore?: boolean }} request Removal intent.
   * @param {AbortSignal} [signal] Caller lifetime.
   * @returns {Promise<{ removed: true }>}
   */
  async mcpRemoveServer(request, signal) {
    signal?.throwIfAborted()
    try {
      return await this.mcp.remove(request)
    } catch (error) {
      throw mcpFailure(error)
    }
  }

  /**
   * Probe one saved MCP server without touching its live instance.
   * @param {{ name: string }} request Server to probe.
   * @param {AbortSignal} [signal] Caller lifetime.
   * @returns {Promise<object>} Normalized probe result.
   */
  async mcpProbeServer(request, signal) {
    signal?.throwIfAborted()
    try {
      return await this.mcp.probe(request, signal)
    } catch (error) {
      throw mcpFailure(error)
    }
  }

  /**
   * Rebuild one MCP server with a fresh reconnect budget.
   * @param {{ name: string }} request Server to restart.
   * @param {AbortSignal} [signal] Caller lifetime.
   * @returns {Promise<{ restarted: true }>}
   */
  async mcpRestartServer(request, signal) {
    signal?.throwIfAborted()
    try {
      return await this.mcp.restart(request)
    } catch (error) {
      throw mcpFailure(error)
    }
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

  /**
   * Read the expert tab's two lists: the Host's presets and the plugin's own
   * experts, each with its current registration state.
   * @param {AbortSignal} [signal] Caller lifetime.
   * @returns {Promise<object>} The overview payload.
   */
  async expertsOverview(signal) {
    signal?.throwIfAborted()
    try {
      return await this.experts.overview()
    } catch (error) {
      throw expertFailure(error)
    }
  }

  /**
   * Read one preset's YAML composition, or one stored expert with its prompt.
   * @param {{ id: string }} request Preset id or expert id.
   * @param {AbortSignal} [signal] Caller lifetime.
   * @returns {Promise<object>} The detail payload.
   */
  async expertsRead(request, signal) {
    signal?.throwIfAborted()
    try {
      return await this.experts.read(request?.id)
    } catch (error) {
      throw expertFailure(error)
    }
  }

  /**
   * Create or replace one expert, persist it, and register it as a preset.
   * @param {{ expert: object }} request The expert to store.
   * @param {AbortSignal} [signal] Caller lifetime.
   * @returns {Promise<{ expert: object }>} The stored expert with its state.
   */
  async expertsSave(request, signal) {
    signal?.throwIfAborted()
    try {
      return await this.experts.save(request)
    } catch (error) {
      throw expertFailure(error)
    }
  }

  /**
   * Delete one expert and withdraw its preset registration.
   * @param {{ id: string }} request Expert id.
   * @param {AbortSignal} [signal] Caller lifetime.
   * @returns {Promise<{ removed: true }>}
   */
  async expertsRemove(request, signal) {
    signal?.throwIfAborted()
    try {
      return await this.experts.remove(request?.id)
    } catch (error) {
      throw expertFailure(error)
    }
  }

  /**
   * List the skills visible to one Session (or the Host registry without one),
   * with a `managed` flag for skills this plugin created.
   * @param {{ sessionId?: string, cwd?: string }} [request] Optional scope.
   * @param {AbortSignal} [signal] Caller lifetime.
   * @returns {Promise<object>} The catalog payload.
   */
  async skillsOverview(request, signal) {
    signal?.throwIfAborted()
    try {
      return await this.skillHub.overview({
        sessionId: typeof request?.sessionId === 'string' ? request.sessionId : undefined,
        cwd: typeof request?.cwd === 'string' ? request.cwd : undefined,
      }, signal)
    } catch (error) {
      throw skillFailure(error)
    }
  }

  /**
   * Read one visible skill's instruction file, capped for preview.
   * @param {{ name: string, sessionId?: string, cwd?: string }} request Skill and scope.
   * @param {AbortSignal} [signal] Caller lifetime.
   * @returns {Promise<object>} Skill metadata plus optional content.
   */
  async skillsRead(request, signal) {
    signal?.throwIfAborted()
    try {
      return await this.skillHub.read({
        name: request?.name,
        sessionId: typeof request?.sessionId === 'string' ? request.sessionId : undefined,
        cwd: typeof request?.cwd === 'string' ? request.cwd : undefined,
      }, signal)
    } catch (error) {
      throw skillFailure(error)
    }
  }

  /**
   * Add a skill under the user DSH skill root and record ownership.
   * @param {{ skill: object }} request Validated fields.
   * @param {AbortSignal} [signal] Caller lifetime.
   * @returns {Promise<{ name: string, path: string, managed: true }>}
   */
  async skillsSave(request, signal) {
    signal?.throwIfAborted()
    try {
      return await this.skillHub.save(request?.skill)
    } catch (error) {
      throw skillFailure(error)
    }
  }

  /**
   * Delete one skill created by this plugin. Unmanaged skills are refused.
   * @param {{ name: string }} request Skill name.
   * @param {AbortSignal} [signal] Caller lifetime.
   * @returns {Promise<{ removed: true, directoryRemoved: boolean }>}
   */
  async skillsRemove(request, signal) {
    signal?.throwIfAborted()
    try {
      return await this.skillHub.remove(request)
    } catch (error) {
      throw skillFailure(error)
    }
  }
}
