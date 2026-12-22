// OpenAI Sora-compatible /videos adapter: create once, poll, download.

import { mkdir, readFile } from 'node:fs/promises'
import { basename, join, resolve } from 'node:path'
import { MEDIA_DEFAULTS } from '../contracts.js'
import {
  boundedError, deadlineSignal, detectImageMime, downloadToFile,
  normalizeOpenAIBaseUrl, normalizeReferences, normalizeSize,
  requestJson, sanitizePrefix, sleep, truncate,
} from './_shared.js'

function progressValue(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return 0
  return number > 1 ? Math.min(1, number / 100) : Math.max(0, number)
}

export const openaiVideosProvider = {
  id: 'openai-videos',
  label: 'OpenAI Videos (Sora)',
  supports: { image: false, video: true, references: true },

  async generate(request = {}) {
    if (!request.apiKey) {
      throw boundedError('OpenAI apiKey is required', 'OPENAI_KEY_REQUIRED')
    }
    const base = normalizeOpenAIBaseUrl(request.baseUrl || MEDIA_DEFAULTS.videoBaseUrl)
    const references = normalizeReferences(request.references)
    const headers = { Authorization: `Bearer ${request.apiKey}` }
    const fetchImpl = request.fetchImpl || globalThis.fetch

    const fields = {}
    const model = normalizeSize(request.model)
    if (model) fields.model = model
    fields.prompt = String(request.prompt ?? '')
    const size = normalizeSize(request.size)
    if (size) fields.size = size
    const resolution = normalizeSize(request.resolution)
    if (resolution) fields.resolution = resolution
    const ratio = normalizeSize(request.ratio)
    if (ratio) fields.ratio = ratio
    const seconds = request.seconds ?? request.duration
    if (seconds != null && seconds !== '') {
      if (!Number.isSafeInteger(Number(seconds)) || Number(seconds) <= 0) {
        throw boundedError('OpenAI Videos requires positive whole seconds', 'OPENAI_VIDEO_DURATION')
      }
      fields.seconds = String(Number(seconds))
    }

    let body
    if (references.length) {
      const form = new FormData()
      for (const [key, value] of Object.entries(fields)) form.append(key, String(value))
      const bytes = await readFile(references[0])
      const type = detectImageMime(bytes) || 'image/png'
      form.append('input_reference', new Blob([bytes], { type }), basename(references[0]))
      body = form
    } else {
      headers['Content-Type'] = 'application/json'
      body = JSON.stringify(fields)
    }

    const timeoutMs = Number(request.timeoutMs) || 600000
    const pollInterval = Number(request.pollInterval) || 5000
    const timing = deadlineSignal(request.signal, timeoutMs)
    try {
      // Exactly one creation POST; timeouts never resubmit.
      const created = await requestJson(`${base}/videos`, {
        method: 'POST', headers, body, fetchImpl,
        signal: timing.signal, timeout: timeoutMs,
        provider: 'OpenAI Videos',
      })
      const id = String(created.id || created.task_id || '').trim()
      if (!id) throw boundedError('OpenAI Videos create response has no id', 'OPENAI_VIDEO_NO_ID')
      request.onRemoteTask?.(id)

      for (;;) {
        if (timing.didTimeout()) throw boundedError('OpenAI Videos timed out', 'OPENAI_VIDEO_TIMEOUT')
        const statusJson = await requestJson(`${base}/videos/${encodeURIComponent(id)}`, {
          method: 'GET', headers, fetchImpl,
          signal: timing.signal, timeout: timeoutMs,
          provider: 'OpenAI Videos',
        })
        const state = String(statusJson.status || '').toLowerCase()
        request.onProgress?.({
          status: state,
          progress: progressValue(statusJson.progress),
          remoteTaskId: id,
        })
        if (state === 'completed' || state === 'succeeded') break
        if (state === 'failed' || state === 'cancelled' || state === 'canceled') {
          throw boundedError(
            `OpenAI Videos task ${id} ${state}: ${truncate(statusJson.error?.message || 'no detail', 240)}`,
            'OPENAI_VIDEO_FAILED',
          )
        }
        if (timing.didTimeout()) throw boundedError('OpenAI Videos timed out', 'OPENAI_VIDEO_TIMEOUT')
        await sleep(pollInterval, timing.signal)
      }

      const outputDir = resolve(request.outputDir || MEDIA_DEFAULTS.mediaOutputDir)
      await mkdir(outputDir, { recursive: true })
      const target = request.outputPath
        ? resolve(request.outputPath)
        : join(outputDir, `${sanitizePrefix(request.filePrefix, 'video')}-${id}.mp4`)
      const artifact = await downloadToFile(`${base}/videos/${encodeURIComponent(id)}/content`, target, {
        headers, fetchImpl, signal: timing.signal,
        timeout: timeoutMs, expectMime: 'video',
      })
      return { remoteTaskId: id, artifacts: [artifact] }
    } catch (error) {
      if (error?.code?.startsWith?.('MEDIA_') || error?.code?.startsWith?.('OPENAI_')) throw error
      if (timing.didTimeout()) throw boundedError('OpenAI Videos timed out', 'OPENAI_VIDEO_TIMEOUT')
      throw boundedError(`OpenAI Videos request failed: ${truncate(error?.message || 'unknown', 200)}`, 'OPENAI_VIDEO_FAILED')
    } finally {
      timing.cleanup()
    }
  },
}
