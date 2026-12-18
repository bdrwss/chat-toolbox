// OpenAI Images adapter: /images/generations and multipart /images/edits.

import { mkdir, readFile } from 'node:fs/promises'
import { basename, join, resolve } from 'node:path'
import { MEDIA_DEFAULTS } from '../contracts.js'
import {
  assertImageBuffer, boundedError, detectImageMime, downloadToFile,
  extForMime, extForUrl, normalizeCount, normalizeOpenAIBaseUrl,
  normalizeReferences, normalizeSize, requestJson, sanitizePrefix,
  writeBufferToFile,
} from './_shared.js'

export { normalizeOpenAIBaseUrl } from './_shared.js'

export const openaiImagesProvider = {
  id: 'openai',
  label: 'OpenAI Images',
  supports: { image: true, video: false, references: true },

  async generate(request = {}) {
    if (!request.apiKey) {
      throw boundedError('OpenAI apiKey is required', 'OPENAI_KEY_REQUIRED')
    }
    const base = normalizeOpenAIBaseUrl(request.baseUrl || MEDIA_DEFAULTS.imageBaseUrl)
    const references = normalizeReferences(request.references)
    const editing = references.length > 0
    const endpoint = `${base}/${editing ? 'images/edits' : 'images/generations'}`
    const headers = { Authorization: `Bearer ${request.apiKey}` }
    const fetchImpl = request.fetchImpl || globalThis.fetch

    const fields = {}
    const model = normalizeSize(request.model)
    if (model) fields.model = model
    fields.prompt = String(request.prompt ?? '')
    const count = normalizeCount(request.n ?? request.count)
    if (count != null) fields.n = count
    const size = normalizeSize(request.size)
    if (size) fields.size = size
    // Modern models reject response_format; only forward an explicit request.
    if (request.responseFormat) fields.response_format = String(request.responseFormat)

    let body
    if (editing) {
      const form = new FormData()
      for (const [key, value] of Object.entries(fields)) form.append(key, String(value))
      for (const reference of references) {
        const bytes = await readFile(reference)
        const type = detectImageMime(bytes) || 'image/png'
        form.append('image[]', new Blob([bytes], { type }), basename(reference))
      }
      body = form
    } else {
      headers['Content-Type'] = 'application/json'
      body = JSON.stringify(fields)
    }

    const json = await requestJson(endpoint, {
      method: 'POST', headers, body, fetchImpl,
      signal: request.signal, timeout: Number(request.timeoutMs) || 120000,
      provider: 'OpenAI Images',
    })
    const items = Array.isArray(json.data) ? json.data : []
    if (!items.length) throw boundedError('OpenAI Images returned no data', 'OPENAI_IMAGES_NO_DATA')

    const outputDir = resolve(request.outputDir || MEDIA_DEFAULTS.mediaOutputDir)
    await mkdir(outputDir, { recursive: true })
    const prefix = sanitizePrefix(request.filePrefix, 'image')
    const artifacts = []
    for (let i = 0; i < items.length; i += 1) {
      const item = items[i]
      if (typeof item?.b64_json === 'string' && item.b64_json) {
        const buffer = Buffer.from(item.b64_json, 'base64')
        const mime = assertImageBuffer(buffer, 'generated image')
        const target = join(outputDir, `${prefix}-${i + 1}${extForMime(mime)}`)
        artifacts.push(await writeBufferToFile(buffer, target, mime))
      } else if (typeof item?.url === 'string' && /^https?:\/\//i.test(item.url)) {
        const target = join(outputDir, `${prefix}-${i + 1}${extForUrl(item.url)}`)
        artifacts.push(await downloadToFile(item.url, target, {
          signal: request.signal,
          expectMime: 'image',
          fetchImpl,
        }))
      } else {
        throw boundedError('OpenAI Images item has neither b64_json nor url', 'OPENAI_IMAGES_BAD_ITEM')
      }
    }
    return { remoteTaskId: '', artifacts }
  },
}
