import { mediaVisible } from '../config/media-scope.js'
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, stat } from 'node:fs/promises'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import { HarnessError } from '@deepseek-ai/dsh-error'
import { credentialRef } from '@deepseek-ai/dsh-credentials'
import { defineTool, ToolArgsError, ToolContextUnavailableError } from '@deepseek-ai/dsh-tools'
import { readMediaConfig } from './config.js'
import { mediaResultMessage, MEDIA_TOOL_IMAGE, MEDIA_TOOL_TASK, MEDIA_TOOL_VIDEO, publicTask } from './contracts.js'
import { latestHumanMessage, messageText, resolveReferenceSelection } from './session-context.js'
import { videoRequest } from '../shared/video-request.js'

export const MEDIA_CREDENTIAL_SCOPE = 'chat-toolbox-media'

export class MediaError extends HarnessError {
  constructor(message, code = 'MEDIA_GENERATION_FAILED') {
    super(message, code)
    this.name = 'MediaError'
  }
}

export class MediaRuntime {
  constructor(ctx, service, providers = {}, store = undefined, credentialKeys = undefined) {
    this.ctx = ctx
    this.service = service
    this.providers = providers ?? {}
    this.store = store
    this.credentialKeys = credentialKeys ?? {
      image: credentialRef('CHAT_TOOLBOX_IMAGE_API_KEY'),
      video: credentialRef('CHAT_TOOLBOX_VIDEO_API_KEY'),
    }
    this.abort = new AbortController()
    this.running = new Map()
    this.recovered = false
  }

  async init() {
    await this.store.load()
    if (!this.recovered) {
      this.recovered = true
      for (const task of this.store.tasks.values()) {
        if (task.status === 'running' || task.status === 'submitting') {
          // A remote id may allow reconciliation. Without one, resubmission would
          // risk a duplicate charge, so preserve the task for explicit querying.
          await this.store.update(task.id, {
            status: 'unconfirmed',
            error: task.remoteTaskId
              ? 'DSH restarted while this task was running. Query it to reconcile the remote task.'
              : 'The request may have been submitted before DSH restarted. Do not resubmit; inspect the provider task before retrying.',
          })
        }
      }
    }
  }

  config() {
    return readMediaConfig(this.service.config)
  }

  enabled(kind) {
    return mediaVisible(this.service.config) && this.config()[kind === 'image' ? 'imageEnabled' : 'videoEnabled']
  }

  async apiKey(kind) {
    const key = this.credentialKeys[kind]
    const credentials = this.ctx.get('credentials')
    if (!credentials) return undefined
    try {
      const hit = await credentials.resolve(key)
      return hit?.value
    } catch {
      return undefined
    }
  }

  publicSettings() {
    const config = this.config()
    return {
      ...config,
      imageApiKeyConfigured: Boolean(this.credentialKeys.image),
      videoApiKeyConfigured: Boolean(this.credentialKeys.video),
    }
  }

  async saveApiKey(kind, secret) {
    const credentials = this.ctx.get('credentials')
    if (!credentials) throw new MediaError('Credential storage is unavailable.', 'MEDIA_CREDENTIALS_UNAVAILABLE')
    await credentials.set(this.credentialKeys[kind], secret)
  }

  async saveSettings(values) {
    const editor = this.ctx.get('configEditor')
    const entry = this.ctx.fiber?.entry
    if (!editor || !entry) throw new MediaError('Configuration editing is unavailable in this profile.', 'MEDIA_CONFIG_READONLY')
    const allowed = new Set([
      'imageEnabled', 'videoEnabled', 'imageProvider', 'imageModel', 'imageBaseUrl', 'imageSize', 'imageCount',
      'videoProvider', 'videoModel', 'videoBaseUrl', 'videoResolution', 'videoRatio', 'videoDuration', 'mediaOutputDir',
    ])
    const patch = {}
    for (const [key, value] of Object.entries(values ?? {})) {
      if (!allowed.has(key)) continue
      if (/(?:apiKey|secret|token|password)/iu.test(key)) throw new MediaError('Secrets must use the credential endpoint.', 'MEDIA_SECRET_REJECTED')
      patch[key] = value
    }
    const current = this.service.config
    await editor.edit(entry, raw => ({ ...raw, tools: { ...(raw.tools ?? {}), ...patch } }))
    return { ...readMediaConfig(current), ...patch }
  }

  async clearApiKey(kind) {
    const credentials = this.ctx.get('credentials')
    if (!credentials) return
    await credentials.unset(this.credentialKeys[kind])
  }

  outputRoot(session) {
    const configured = this.config().mediaOutputDir || 'generated-media'
    const cwd = session?.header?.cwd
    if (isAbsolute(configured)) return configured
    if (!cwd) throw new MediaError('A workspace is required for generated media.', 'MEDIA_WORKSPACE_REQUIRED')
    return resolve(cwd, configured)
  }

  async generate(kind, args, exec) {
    if (!this.enabled(kind)) throw new MediaError(`${kind} generation is disabled in Chat Toolbox media settings.`, 'MEDIA_DISABLED')
    const prompt = typeof args?.prompt === 'string' ? args.prompt.trim() : ''
    if (!prompt) throw new ToolArgsError(['prompt is required'])
    const agent = exec.agent
    const session = agent?.session
    if (!session) throw new ToolContextUnavailableError('Media generation requires an agent Session.')
    if (kind === 'video' && args.video_action === 'edit' && !args.video_reference && !args.reference_task_id) {
      throw new ToolArgsError(['video editing requires a previous video or an explicit video_reference'])
    }

    const config = this.config()
    const providerId = kind === 'image' ? config.imageProvider : config.videoProvider
    const provider = this.providers[providerId]
    if (!provider || !(kind === 'image' ? provider.supports.image : provider.supports.video)) {
      throw new MediaError(`Provider "${providerId}" does not support ${kind} generation.`, 'MEDIA_PROVIDER_UNAVAILABLE')
    }
    const message = latestHumanMessage(session)
    if (kind === 'video') {
      const requested = videoRequest(messageText(message))
      const inferred = videoRequest(prompt)
      const duration = requested.duration ?? args.duration ?? inferred.duration ?? config.videoDuration
      const resolution = requested.resolution ?? args.resolution ?? inferred.resolution ?? config.videoResolution
      if (duration === 'max' || resolution === 'max') {
        throw new ToolArgsError(['旧版自定义连接没有提供模型上限，请明确指定时长和分辨率。'])
      }
      args = { ...args, duration, resolution }
    }
    const explicitTask = args.reference_task_id ? this.store.get(String(args.reference_task_id)) : undefined
    if (args.reference_task_id && explicitTask?.sessionId !== session.id) {
      throw new MediaError('Reference task not found in this conversation.', 'MEDIA_REFERENCE_NOT_FOUND')
    }
    const latest = explicitTask?.artifacts?.length ? explicitTask
      : kind === 'video' && args.video_action !== 'edit'
        ? this.store.latestForSession(session.id, 'image') ?? this.store.latestForSession(session.id, 'video')
        : this.store.latestForSession(session.id, kind)
    const selection = resolveReferenceSelection({
      message,
      requestedReferences: Array.isArray(args.reference_paths) ? args.reference_paths : [],
      latestTask: latest,
      usePrevious: args.use_previous === true
        || (kind === 'video' && args.video_action === 'edit')
        || (kind === 'image' && /(上一?张|刚才|继续改|基于这张|这张图|上一版|previous (?:image|one)|last image|revise (?:it|this))/iu.test(prompt)),
    })
    let referencePaths = []
    let generatedReferenceTask
    if (selection.attachmentRefs.length) {
      referencePaths = await this.materializeAttachments(selection.attachmentRefs, session, exec.signal)
    } else if (selection.generatedTaskId) {
      generatedReferenceTask = this.store.get(selection.generatedTaskId)
      referencePaths = (generatedReferenceTask?.artifacts ?? [])
        .filter((_, index) => selection.artifactIndexes.includes(index))
        .map(artifact => artifact.path)
    } else if (selection.requestedReferences.length) {
      referencePaths = selection.requestedReferences.map(path => this.resolveInputPath(path, session))
    }
    if (kind === 'video' && args.video_action === 'edit' && !args.video_reference && generatedReferenceTask?.kind !== 'video') {
      throw new MediaError('No previous video is available to edit. Attach a video path or generate one first.', 'MEDIA_REFERENCE_REQUIRED')
    }

    const root = this.outputRoot(session)
    await mkdir(root, { recursive: true })
    const prefix = `${kind}-${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}-${exec.callId.slice(-6)}`
    const outputPath = kind === 'video' ? join(root, `${prefix}.mp4`) : undefined
    const task = await this.store.create({
      kind,
      sessionId: session.id,
      callId: exec.callId,
      turn: args.turn,
      provider: providerId,
      model: args.model || (kind === 'image' ? config.imageModel : config.videoModel) || provider.defaultModel?.[kind] || '',
      prompt,
      outputRoot: root,
      request: { ...args, referencePaths, outputDir: root },
    })
    const controller = new AbortController()
    const signal = AbortSignal.any([exec.signal, this.abort.signal, controller.signal])
    const request = {
      kind,
      prompt,
      model: args.model || (kind === 'image' ? config.imageModel : config.videoModel) || undefined,
      baseUrl: (kind === 'image' ? config.imageBaseUrl : config.videoBaseUrl) || undefined,
      apiKey: await this.apiKey(kind),
      size: kind === 'image' ? args.size || config.imageSize : args.size,
      count: args.count ?? config.imageCount,
      resolution: args.resolution,
      ratio: args.ratio || config.videoRatio,
      duration: args.duration,
      negativePrompt: args.negative_prompt,
      usePrevious: args.use_previous === true
        || (kind === 'video' && args.video_action === 'edit')
        || (kind === 'image' && /(上一?张|刚才|继续改|基于这张|这张图|上一版|previous (?:image|one)|last image|revise (?:it|this))/iu.test(prompt)),
      seed: args.seed,
      references: referencePaths,
      referencePaths,
      videoReference: args.video_reference ? this.resolveInputPath(args.video_reference, session) : undefined,
      outputDir: root,
      outputPath,
      filePrefix: prefix,
      timeoutMs: Math.max(30_000, Number(args.timeout_ms) || 900_000),
      signal,
      onRemoteTask: async remoteTaskId => {
        await this.store.update(task.id, { remoteTaskId, status: 'running' })
      },
      onProgress: line => {
        this.running.get(task.id)?.progress?.(String(line).slice(0, 300))
      },
    }

    const run = async () => {
      try {
        await this.store.update(task.id, { status: 'running' })
        const result = await provider.generate(request)
        const artifacts = await this.withImageAttachments(result.artifacts ?? [], exec)
        const updated = await this.store.update(task.id, {
          status: 'succeeded',
          remoteTaskId: result.remoteTaskId,
          artifacts: artifacts.map(artifact => ({ ...artifact, playUrl: mediaPlayUrl(task.id, artifacts.indexOf(artifact)) })),
          error: undefined,
        })
        return updated
      } catch (error) {
        const aborted = signal.aborted || error?.name === 'AbortError'
        const unconfirmed = error?.code === 'MEDIA_SUBMISSION_UNKNOWN'
        const status = unconfirmed ? 'unconfirmed' : aborted ? 'cancelled' : 'failed'
        const updated = await this.store.update(task.id, {
          status,
          error: safeErrorMessage(error),
          ...(error?.remoteTaskId ? { remoteTaskId: error.remoteTaskId } : {}),
        })
        if (!aborted && !unconfirmed) this.ctx.logger?.warn?.('chat-toolbox: media task %s failed: %s', task.id, updated.error)
        return updated
      } finally {
        this.running.delete(task.id)
      }
    }

    // Register cancellation before starting so a fast provider cannot race teardown.
    let promise
    this.running.set(task.id, { controller, promise: undefined, progress: undefined })
    promise = run()
    this.running.get(task.id).promise = promise
    if (kind === 'video' && args.wait !== true && this.ctx.get('jobs') && exec.agent) {
      this.startJob(task, promise, controller, exec)
      return publicTask(await this.store.get(task.id))
    }
    const finished = await promise
    return publicTask(finished)
  }

  startJob(task, promise, controller, exec) {
    try {
      const jobs = this.ctx.get('jobs')
      jobs.start({
        kind: `media-${task.kind}`,
        label: `${task.kind === 'image' ? 'Generate image' : 'Generate video'}: ${task.prompt.slice(0, 100)}`,
        owner: exec.agent.session.id,
        toolCall: { callId: exec.callId, rootCallId: exec.rootCallId ?? exec.callId },
        outputLimitBytes: 4096,
        run: job => {
          const entry = this.running.get(task.id)
          if (entry) entry.progress = line => job.updateProgress(line)
          void promise.then(row => {
            job.append(mediaResultMessage(row))
          })
          const done = promise.then(row => ({
            status: row.status === 'succeeded' ? 'completed' : row.status === 'cancelled' ? 'killed' : 'failed',
            detail: row.error,
            result: mediaResultMessage(row),
          }))
          return {
            cancel: reason => {
              controller.abort(new Error(reason || 'cancelled'))
            },
            done,
          }
        },
      })
    } catch (error) {
      this.ctx.logger?.debug?.('chat-toolbox: media job unavailable: %s', error?.message ?? error)
    }
  }

  async materializeAttachments(refs, session, signal) {
    const attachments = this.ctx.get('attachments')
    if (!attachments) throw new MediaError('Attachment storage is unavailable.', 'MEDIA_ATTACHMENT_UNAVAILABLE')
    const dir = join(this.ctx.storageDir ?? session.header?.cwd ?? process.cwd(), '.media-refs')
    // Prefer a plugin-private cache under DSH_HOME when available.
    const cacheDir = process.env.DSH_HOME ? join(process.env.DSH_HOME, 'chat-toolbox', 'media-refs') : dir
    await mkdir(cacheDir, { recursive: true })
    const paths = []
    for (const ref of refs.slice(0, 8)) {
      signal?.throwIfAborted()
      const stored = await attachments.readImage(ref, signal)
      const hash = createHash('sha256').update(stored.data).digest('hex').slice(0, 16)
      const ext = ref.mediaType === 'image/jpeg' ? '.jpg' : ref.mediaType === 'image/webp' ? '.webp' : '.png'
      const path = join(cacheDir, `${hash}${ext}`)
      const { writeFile } = await import('node:fs/promises')
      await writeFile(path, stored.data, { mode: 0o600 })
      paths.push(path)
    }
    return paths
  }

  resolveInputPath(path, session) {
    if (typeof path !== 'string' || !path.trim()) throw new ToolArgsError(['reference paths must be non-empty strings'])
    const root = session?.header?.cwd
    const absolute = isAbsolute(path) ? resolve(path) : root ? resolve(root, path) : resolve(path)
    const allowed = [root, process.env.DSH_HOME ? join(process.env.DSH_HOME, 'chat-toolbox') : undefined]
      .filter(Boolean).map(candidate => resolve(candidate))
    const contained = allowed.some(base => {
      const rel = relative(base, absolute)
      return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel))
    })
    if (!contained) {
      throw new MediaError('Reference files must be inside the session workspace or this plugin\'s generated media directory.', 'MEDIA_REFERENCE_PATH_DENIED')
    }
    return absolute
  }

  async withImageAttachments(artifacts, exec) {
    if (exec.name === MEDIA_TOOL_VIDEO) return artifacts
    const attachments = this.ctx.get('attachments')
    const { readFile } = await import('node:fs/promises')
    const output = []
    for (const artifact of artifacts) {
      let attachment
      if (attachments && artifact.mime?.startsWith('image/') && artifact.bytes <= 50 * 1024 * 1024) {
        try {
          const data = await readFile(artifact.path)
          attachment = await attachments.saveImage({ data, mediaType: artifact.mime, name: artifact.name })
        } catch (error) {
          this.ctx.logger?.warn?.('chat-toolbox: could not persist generated image attachment: %s', error?.message ?? error)
        }
      }
      output.push({ ...artifact, ...(attachment ? { attachment } : {}) })
    }
    return output
  }

  async task(taskId, sessionId) {
    const task = this.store.get(taskId)
    if (!task || (sessionId && task.sessionId !== sessionId)) return undefined
    return publicTask(task)
  }

  async cancel(taskId, sessionId) {
    const task = this.store.get(taskId)
    if (!task || task.sessionId !== sessionId) return false
    this.running.get(taskId)?.controller.abort(new Error('cancelled by user'))
    return true
  }

  toolEntries() {
    const all = this._toolDefinitions ??= this.tools()
    return all.filter(tool => {
      if (tool.name === MEDIA_TOOL_IMAGE) return this.enabled('image')
      if (tool.name === MEDIA_TOOL_VIDEO) return this.enabled('video')
      return this.config().imageEnabled || this.config().videoEnabled
    })
  }

  tools() {
    const runtime = this
    const imageParameters = {
      prompt: { type: 'string', required: true, description: 'Natural-language image generation or editing instruction. Use the conversation attachments automatically.' },
      reference_paths: { type: 'array', items: { type: 'string' }, description: 'Optional explicit local reference image paths. Current uploads are used automatically. For a follow-up based on the previous generated image, also set use_previous=true.' },
      use_previous: { type: 'boolean', description: 'Use the latest generated image in this conversation as the reference. Set true only for an explicit continuation/edit request, not for a new independent generation.' },
      model: { type: 'string', description: 'Override the configured image model for this call.' },
      size: { type: 'string', description: 'Provider size or aspect ratio, for example 1:1, 16:9, 1024x1024 or 2048*2048.' },
      count: { type: 'number', description: 'Number of images, 1-6.' },
      negative_prompt: { type: 'string' },
      seed: { type: 'number' },
      wait: { type: 'boolean', description: 'Wait for completion before returning. Defaults to background execution when jobs are available.' },
      timeout_ms: { type: 'number' },
    }
    const output = {
      schema: {
        type: 'object', additionalProperties: true,
        properties: { taskId: { type: 'string' }, status: { type: 'string' }, artifacts: { type: 'array' } },
      },
      render: (_args, value) => {
        const blocks = [{ type: 'text', text: mediaResultMessage(value) }]
        for (const artifact of value.artifacts ?? []) {
          if (artifact.attachment) blocks.push({ type: 'image', attachment: artifact.attachment })
        }
        return blocks
      },
      presentationMeta: (_args, value) => ({ mediaTask: value }),
    }
    return [
      defineTool({
        name: MEDIA_TOOL_IMAGE,
        description: 'Generate or edit images from a natural-language request. Use for 生图/画图/改图/海报/头像/插画 and follow-up revisions. Uses current uploaded reference images or the previous generated image. Returns images directly in the conversation.',
        parameters: imageParameters,
        output,
        isConcurrencySafe: () => false,
        async execute(args, exec) { return runtime.generate('image', args, exec) },
      }),
      defineTool({
        name: MEDIA_TOOL_VIDEO,
        description: 'Generate or edit video from natural language, an uploaded start frame/reference image, or the previous video. Use for 生视频/文生视频/图生视频/让画面动起来/视频修改. Returns a task immediately by default and shows a playable video card when finished.',
        parameters: {
          prompt: { type: 'string', required: true, description: 'Motion, scene, camera and editing instruction.' },
          video_action: { type: 'string', enum: ['generate', 'edit'], description: 'edit modifies an existing video; generate creates from text or reference images.' },
          reference_paths: { type: 'array', items: { type: 'string' }, description: 'Optional explicit local reference image paths. Current uploads or the previous result are used automatically.' },
          video_reference: { type: 'string', description: 'Existing local video path for video_action=edit. Omit to use the latest generated video.' },
          reference_task_id: { type: 'string', description: 'Optional previous media task id to continue.' },
          use_previous: { type: 'boolean', description: 'Use the latest generated image as start/reference imagery. Video edit always uses the latest video unless video_reference is supplied.' },
          model: { type: 'string' },
          resolution: { type: 'string', description: 'For example 720P or 1080P.' },
          ratio: { type: 'string', description: 'For example 16:9, 9:16 or 1:1.' },
          duration: { type: 'number', description: 'Duration in seconds when supported.' },
          negative_prompt: { type: 'string' },
          seed: { type: 'number' },
          wait: { type: 'boolean' },
          timeout_ms: { type: 'number' },
        },
        output,
        isConcurrencySafe: () => false,
        async execute(args, exec) { return runtime.generate('video', args, exec) },
      }),
      defineTool({
        name: MEDIA_TOOL_TASK,
        description: 'Query, list or recover media generation tasks without resubmitting a paid request. Use after a timeout, restart, or when the user asks about progress. Optionally cancel a task.',
        parameters: {
          task_id: { type: 'string' },
          cancel: { type: 'boolean' },
          limit: { type: 'number' },
        },
        output: {
          schema: { type: 'object', additionalProperties: true },
          render: (_args, value) => [{ type: 'text', text: value.message ?? JSON.stringify(value) }],
          presentationMeta: (_args, value) => ({ mediaTask: value.task, mediaTasks: value.tasks }),
        },
        async execute(args, exec) {
          const sessionId = exec.agent?.session?.id
          if (args?.task_id) {
            if (args.cancel) {
              const ok = await runtime.cancel(args.task_id, sessionId)
              return { task: await runtime.task(args.task_id, sessionId), message: ok ? 'Cancellation requested.' : 'Task not found in this conversation.' }
            }
            const task = await runtime.task(args.task_id, sessionId)
            if (!task) throw new MediaError('Media task not found in this conversation.', 'MEDIA_TASK_NOT_FOUND')
            return { task, message: mediaResultMessage(task) }
          }
          const tasks = runtime.store.listForSession(sessionId, Math.min(20, Number(args?.limit) || 10)).map(publicTask)
          return { tasks, message: tasks.length ? tasks.map(task => `${task.taskId}: ${task.status}`).join('\n') : 'No media tasks in this conversation.' }
        },
      }),
    ]
  }

  dispose() {
    this.abort.abort()
    for (const entry of this.running.values()) entry.controller.abort()
  }
}

export function safeErrorMessage(error) {
  const raw = error instanceof Error ? error.message : String(error)
  return raw
    .replace(/\b(?:Bearer|Basic)\s+[\w.+~\-/=]+/giu, '[redacted]')
    .replace(/\b(?:sk-[\w-]{8,}|gh[pousr]_[\w-]{8,}|AKIA[\dA-Z]{16})\b/gu, '[redacted]')
    .replace(/([?&](?:api[_-]?key|key|token|secret)=)[^&\s]+/giu, '$1[redacted]')
    .slice(0, 1600)
}

export function mediaPlayUrl(taskId, index = 0) {
  return `api/chat-toolbox/media?task=${encodeURIComponent(taskId)}&index=${index}`
}

export function fileInfo(path, bytes, mime) {
  return { path, name: path.split(/[\\/]/).at(-1), bytes, mime }
}

export async function assertRegularMedia(path, expectedMime, maxBytes = 256 * 1024 * 1024) {
  const info = await stat(path)
  if (!info.isFile()) throw new MediaError(`Generated artifact is not a regular file: ${path}`, 'MEDIA_INVALID_ARTIFACT')
  if (info.size <= 0 || info.size > maxBytes) throw new MediaError(`Generated artifact has an invalid size: ${info.size}`, 'MEDIA_INVALID_ARTIFACT')
  if (expectedMime === 'video/mp4' && info.size < 1024) throw new MediaError('Downloaded MP4 is unexpectedly small.', 'MEDIA_INVALID_ARTIFACT')
  return info
}

export function spawnMediaCli(cliPath, args, { cwd, signal, timeoutMs = 900000, env = process.env } = {}) {
  return new Promise((resolvePromise, rejectPromise) => {
    const child = spawn(process.execPath, [cliPath, ...args], {
      cwd,
      env: { ...env, NO_COLOR: '1', BAILIAN_CALLER_TYPE: 'script', BAILIAN_CALLER_NAME: 'dsh-chat-toolbox' },
      shell: false,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    let stdout = ''
    let stderr = ''
    let settled = false
    const timer = setTimeout(() => {
      child.kill()
      finish(new MediaError('Bailian CLI timed out. Query the remote task before retrying.', 'MEDIA_SUBMISSION_UNKNOWN'))
    }, timeoutMs)
    const onAbort = () => child.kill()
    signal?.addEventListener('abort', onAbort, { once: true })
    function finish(error, value) {
      if (settled) return
      settled = true
      clearTimeout(timer)
      signal?.removeEventListener('abort', onAbort)
      if (error) rejectPromise(error)
      else resolvePromise(value)
    }
    child.stdout.on('data', chunk => { stdout = (stdout + chunk.toString()).slice(-4 * 1024 * 1024) })
    child.stderr.on('data', chunk => { stderr = (stderr + chunk.toString()).slice(-16000) })
    child.on('error', error => finish(error))
    child.on('close', code => {
      if (signal?.aborted) return finish(new DOMException('aborted', 'AbortError'))
      if (code === 0) return finish(null, { stdout, stderr, code })
      let parsed
      try { parsed = JSON.parse(stdout) } catch { /* text error */ }
      const message = parsed?.error?.message || parsed?.message || stderr.trim() || `Bailian CLI exited with code ${code}`
      const error = new MediaError(message, code === 3 ? 'MEDIA_AUTH' : code === 4 ? 'MEDIA_QUOTA' : code === 10 ? 'MEDIA_CONTENT_FILTER' : 'MEDIA_PROVIDER_ERROR')
      error.exitCode = code
      finish(error)
    })
  })
}
