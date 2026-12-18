// Local bailian-cli adapter. Invokes the CLI entry directly (no shell, no API keys).

import { spawn, spawnSync } from 'node:child_process'
import { mkdir, stat } from 'node:fs/promises'
import { homedir, platform } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { MEDIA_DEFAULTS } from '../contracts.js'
import {
  artifactFromPath, boundedError, deadlineSignal, downloadToFile,
  extForUrl, isRecord, normalizeCount, normalizeReferences, normalizeSize,
  sanitizePrefix, truncate,
} from './_shared.js'

const DEFAULT_TIMEOUT_MS = { image: 120000, video: 900000 }
const DEFAULT_POLL_SECONDS = { image: 3, video: 15 }

function toSeconds(ms, fallback) {
  const value = Number(ms)
  if (!Number.isFinite(value) || value <= 0) return fallback
  return Math.max(1, Math.round(value / 1000))
}

function toPathList(value) {
  if (value == null) return []
  const items = Array.isArray(value) ? value : [value]
  return items
    .map(item => (typeof item === 'string' ? item : isRecord(item) ? (item.path || item.file || item.saved || '') : ''))
    .filter(item => typeof item === 'string' && item.trim())
}

function toUrlList(value) {
  if (value == null) return []
  const items = Array.isArray(value) ? value : [value]
  return items
    .map(item => (typeof item === 'string' ? item : isRecord(item) ? (item.url || item.image_url || '') : ''))
    .filter(item => typeof item === 'string' && /^https?:\/\//i.test(item.trim()))
}

function toIdList(value) {
  if (value == null) return []
  const items = Array.isArray(value) ? value : [value]
  return items
    .map(item => (typeof item === 'string' ? item : isRecord(item) ? (item.task_id || item.id || '') : ''))
    .filter(item => typeof item === 'string' && item.trim())
}

/**
 * Build the argv after `node <bailian.mjs>`; each flag stays a separate argv item.
 * Timings are expressed in milliseconds by callers and converted to CLI seconds.
 */
export function buildBailianArgs(request = {}) {
  const kind = request.kind === 'video' ? 'video' : 'image'
  const references = normalizeReferences(request.references)
  const args = []

  if (kind === 'image') {
    const editing = references.length > 0
    args.push('image', editing ? 'edit' : 'generate')
    for (const reference of references) args.push('--image', reference)
    args.push('--prompt', String(request.prompt ?? ''))

    const model = normalizeSize(request.model)
    if (model) args.push('--model', model)
    const size = normalizeSize(request.size)
    if (size) args.push('--size', size)
    const count = normalizeCount(request.count ?? request.n)
    if (count != null) args.push('--n', String(count))
    if (request.negativePrompt) args.push('--negative-prompt', String(request.negativePrompt))
    if (Number.isFinite(Number(request.seed)) && request.seed !== '' && request.seed != null) {
      args.push('--seed', String(Math.trunc(Number(request.seed))))
    }
    // Only override the CLI/Profile default when explicitly asked to disable.
    if (request.watermark === false) args.push('--watermark', 'false')
    if (request.outputDir) args.push('--out-dir', resolve(request.outputDir))
    if (request.filePrefix) args.push('--out-prefix', String(request.filePrefix))
  } else {
    const videoReference = typeof request.videoReference === 'string' && request.videoReference.trim()
      ? resolve(request.videoReference.trim())
      : ''
    if (videoReference) {
      args.push('video', 'edit', '--video', videoReference)
    } else if (references.length > 1) {
      args.push('video', 'ref')
      for (const reference of references) args.push('--image', reference)
    } else if (references.length === 1) {
      args.push('video', 'generate', '--image', references[0])
    } else {
      args.push('video', 'generate')
    }
    args.push('--prompt', String(request.prompt ?? ''))

    const model = normalizeSize(request.model)
    if (model) args.push('--model', model)
    if (request.resolution) args.push('--resolution', String(request.resolution))
    if (request.ratio) args.push('--ratio', String(request.ratio))
    if (Number.isFinite(Number(request.duration)) && request.duration !== '' && request.duration != null) {
      args.push('--duration', String(Number(request.duration)))
    }
    if (request.negativePrompt) args.push('--negative-prompt', String(request.negativePrompt))
    if (Number.isFinite(Number(request.seed)) && request.seed !== '' && request.seed != null) {
      args.push('--seed', String(Math.trunc(Number(request.seed))))
    }
    if (request.watermark === false) args.push('--watermark', 'false')
    // The CLI waits/polls itself; --download targets the exact requested path.
    if (request.outputPath) args.push('--download', resolve(request.outputPath))
  }

  args.push('--output', 'json')
  args.push('--poll-interval', String(toSeconds(request.pollInterval, DEFAULT_POLL_SECONDS[kind])))
  args.push('--timeout', String(toSeconds(request.timeoutMs, DEFAULT_TIMEOUT_MS[kind] / 1000)))
  return args
}

/**
 * Strictly parse known Bailian JSON shapes. Unknown shapes are rejected, not guessed.
 */
export function parseBailianOutput(raw) {
  const text = typeof raw === 'string' ? raw.trim() : ''
  if (!text) throw boundedError('Bailian CLI returned empty output', 'BAILIAN_EMPTY_OUTPUT')
  let json
  try {
    json = JSON.parse(text)
  } catch {
    throw boundedError('Bailian CLI output is not JSON', 'BAILIAN_BAD_JSON')
  }
  if (!isRecord(json)) throw boundedError('Bailian CLI JSON must be an object', 'BAILIAN_UNKNOWN_OUTPUT')
  if (isRecord(json.error)) {
    const detail = json.error
    throw boundedError(
      `Bailian CLI error${detail.code ? ` [${detail.code}]` : ''}: ${detail.message || 'unknown'}`,
      'BAILIAN_CLI_ERROR',
      detail.hint,
    )
  }

  const urls = toUrlList(json.urls)
  const saved = toPathList(json.saved)
  const taskIds = toIdList(json.task_id ?? json.task_ids)
  const videoUrl = typeof json.video_url === 'string' && /^https?:\/\//i.test(json.video_url.trim())
    ? json.video_url.trim()
    : (typeof json.output_video_url === 'string' ? json.output_video_url.trim() : '')

  const known = urls.length || saved.length || taskIds.length || videoUrl
  if (!known) throw boundedError('Unrecognized Bailian CLI JSON output', 'BAILIAN_UNKNOWN_OUTPUT')
  return { urls, saved, taskIds, videoUrl }
}

/** Locate the local CLI without reading any API key or profile configuration. */
export async function findCliPath(request = {}) {
  if (typeof request.cliPath === 'string' && request.cliPath.trim()) {
    const explicit = resolve(request.cliPath.trim())
    const info = await stat(explicit).catch(() => null)
    if (!info?.isFile()) {
      throw boundedError(
        `bailian CLI not found at cliPath: ${basenameSafe(explicit)}`,
        'BAILIAN_CLI_NOT_FOUND',
        'Install `npm i -g bailian-cli`, or pass an absolute cliPath ending in bailian-cli/dist/bailian.mjs.',
      )
    }
    return explicit
  }

  const candidates = []
  const appData = process.env.APPDATA
    || (platform() === 'win32' ? join(homedir(), 'AppData', 'Roaming') : '')
  if (appData) {
    candidates.push(join(appData, 'npm', 'node_modules', 'bailian-cli', 'dist', 'bailian.mjs'))
  }
  if (platform() !== 'win32') {
    const which = spawnSync('which', ['bl'], { encoding: 'utf8', shell: false })
    if (which.status === 0 && which.stdout?.trim()) {
      const bin = which.stdout.trim().split(/\r?\n/)[0]
      candidates.push(join(dirname(bin), '..', 'lib', 'node_modules', 'bailian-cli', 'dist', 'bailian.mjs'))
      candidates.push(join(dirname(bin), '..', 'node_modules', 'bailian-cli', 'dist', 'bailian.mjs'))
    }
    const npmRoot = spawnSync('npm', ['root', '-g'], { encoding: 'utf8', shell: false })
    if (npmRoot.status === 0 && npmRoot.stdout?.trim()) {
      candidates.push(join(npmRoot.stdout.trim().split(/\r?\n/)[0], 'bailian-cli', 'dist', 'bailian.mjs'))
    }
  }
  candidates.push(resolve('node_modules', 'bailian-cli', 'dist', 'bailian.mjs'))

  for (const candidate of candidates) {
    const info = await stat(candidate).catch(() => null)
    if (info?.isFile()) return candidate
  }
  throw boundedError(
    'bailian CLI not found on this machine',
    'BAILIAN_CLI_NOT_FOUND',
    'Install `npm i -g bailian-cli`, or set request.cliPath to .../bailian-cli/dist/bailian.mjs.',
  )
}

function basenameSafe(path) {
  const parts = String(path).split(/[\\/]/)
  return parts.slice(-2).join('/')
}

function appendBounded(current, chunk, max = 1000000) {
  const text = current + chunk.toString('utf8')
  return text.length > max ? text.slice(0, max) : text
}

function cliError(text) {
  const trimmed = String(text ?? '').trim()
  if (!trimmed) return { message: 'no error output', hint: '' }
  try {
    const json = JSON.parse(trimmed)
    if (isRecord(json?.error)) {
      return {
        message: truncate(json.error.message || 'unknown CLI error', 300),
        hint: truncate(json.error.hint || '', 240),
      }
    }
  } catch {
    // fall through to raw tail
  }
  return { message: truncate(trimmed.split(/\r?\n/).slice(-3).join(' '), 300), hint: '' }
}

/** Spawn without a shell; stdout/stderr are bounded and time-limited. */
export function runBailian(cliPath, args, options = {}) {
  const { signal, timeoutMs = 120000 } = options
  const timing = deadlineSignal(signal, timeoutMs)
  return new Promise((resolveRun, reject) => {
    let stdout = ''
    let stderr = ''
    let settled = false
    let userAborted = false
    const child = spawn(process.execPath, [cliPath, ...args], {
      shell: false,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    const finish = (error, value) => {
      if (settled) return
      settled = true
      timing.cleanup()
      if (error) reject(error)
      else resolveRun(value)
    }
    child.stdout?.on('data', chunk => { stdout = appendBounded(stdout, chunk) })
    child.stderr?.on('data', chunk => { stderr = appendBounded(stderr, chunk) })
    child.on('error', error => finish(boundedError(
      `Failed to start bailian CLI: ${truncate(error?.message || 'unknown', 200)}`,
      'BAILIAN_SPAWN_FAILED',
    )))
    child.on('close', code => {
      if (timing.didTimeout()) return finish(boundedError('bailian CLI timed out', 'BAILIAN_TIMEOUT'))
      if (userAborted) return finish(boundedError('bailian CLI cancelled', 'BAILIAN_CANCELLED'))
      if (code !== 0) {
        const detail = cliError(stderr || stdout)
        return finish(boundedError(
          `bailian CLI exited with ${code}: ${detail.message}`,
          'BAILIAN_CLI_FAILED',
          detail.hint,
        ))
      }
      finish(null, stdout)
    })
    timing.signal.addEventListener('abort', () => {
      if (settled) return
      if (!timing.didTimeout()) userAborted = true
      child.kill('SIGTERM')
      const killer = setTimeout(() => { if (!settled) child.kill('SIGKILL') }, 1000)
      if (typeof killer.unref === 'function') killer.unref()
    }, { once: true })
  })
}

async function collectArtifacts(parsed, { kind, request, outputDir }) {
  const artifacts = []
  const prefix = sanitizePrefix(request.filePrefix, kind === 'image' ? 'image' : 'video')

  for (const saved of parsed.saved) {
    const candidate = /^(?:[A-Za-z]:[\\/]|\/)/.test(saved) ? saved : resolve(outputDir, saved)
    const info = await stat(candidate).catch(() => null)
    if (info?.isFile()) artifacts.push(await artifactFromPath(candidate))
  }

  if (kind === 'image') {
    for (let i = 0; i < parsed.urls.length; i += 1) {
      if (i < parsed.saved.length) continue
      const target = join(outputDir, `${prefix}-${artifacts.length + 1}${extForUrl(parsed.urls[i])}`)
      artifacts.push(await downloadToFile(parsed.urls[i], target, {
        signal: request.signal,
        expectMime: 'image',
      }))
    }
  } else if (!artifacts.length && parsed.videoUrl) {
    const target = request.outputPath
      ? resolve(request.outputPath)
      : join(outputDir, `${prefix}-${parsed.taskIds[0] || 'video'}.mp4`)
    artifacts.push(await downloadToFile(parsed.videoUrl, target, {
      signal: request.signal,
      expectMime: 'video',
    }))
  }

  if (!artifacts.length) {
    throw boundedError('No saved file or downloadable URL in Bailian CLI output', 'BAILIAN_NO_ARTIFACT')
  }
  return artifacts
}

export const bailianProvider = {
  id: 'bailian',
  label: 'Bailian CLI',
  supports: { image: true, video: true, references: true },

  async generate(request = {}) {
    const kind = request.kind === 'video' ? 'video' : 'image'
    const outputDir = resolve(request.outputDir || MEDIA_DEFAULTS.mediaOutputDir)
    await mkdir(outputDir, { recursive: true })
    const cliPath = await findCliPath(request)
    const stdout = await runBailian(cliPath, buildBailianArgs(request), {
      signal: request.signal,
      timeoutMs: Number(request.timeoutMs) || DEFAULT_TIMEOUT_MS[kind],
    })
    const parsed = parseBailianOutput(stdout)
    const remoteTaskId = parsed.taskIds[0] || ''
    if (remoteTaskId) request.onRemoteTask?.(remoteTaskId)
    const artifacts = await collectArtifacts(parsed, { kind, request, outputDir })
    return { remoteTaskId, artifacts }
  },

  /** Optional query only; never resubmits a generation. */
  async queryRemoteTask(remoteTaskId, request = {}) {
    const id = String(remoteTaskId ?? '').trim()
    if (!id) throw boundedError('remoteTaskId is required', 'BAILIAN_TASK_ID_REQUIRED')
    const cliPath = await findCliPath(request)
    const stdout = await runBailian(cliPath, [
      'video', 'task', 'get', '--task-id', id, '--output', 'json',
    ], { signal: request.signal, timeoutMs: Number(request.timeoutMs) || 60000 })
    let json
    try {
      json = JSON.parse(stdout.trim())
    } catch {
      throw boundedError('Unrecognized Bailian task JSON', 'BAILIAN_BAD_JSON')
    }
    if (!isRecord(json)) throw boundedError('Unrecognized Bailian task JSON', 'BAILIAN_UNKNOWN_OUTPUT')
    if (isRecord(json.error)) {
      throw boundedError(
        `Bailian CLI error: ${truncate(json.error.message || 'unknown', 300)}`,
        'BAILIAN_CLI_ERROR',
        json.error.hint,
      )
    }
    const status = typeof json.task_status === 'string' ? json.task_status : ''
    const videoUrl = [json.video_url, json.output_video_url, json.results?.[0]?.url]
      .find(value => typeof value === 'string' && /^https?:\/\//i.test(value.trim())) || ''
    return { status, videoUrl }
  },
}
