import { randomUUID } from 'node:crypto'
import { lookup } from 'node:dns/promises'
import { lstat, mkdir, open, realpath, unlink } from 'node:fs/promises'
import { get } from 'node:https'
import { BlockList, isIP } from 'node:net'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { RemoteError } from '@deepseek-ai/dsh-typert-protocol'
import { mediaParameterSpec, mediaRequestOptions } from '../media-models.js'
import { failure } from '../shared/remote-error.js'
import { evidenceWorkspace } from './change-evidence.js'
import { checkMediaAccess, resolveMediaModel } from './media-models.js'

const MiB = 1024 * 1024
const invalid = () => failure('media-invalid', 'The provider did not return a complete media file')

async function readBytes(stream, limit) {
  const chunks = []
  let size = 0
  for await (const chunk of stream) {
    size += chunk.length
    if (size > limit) throw invalid()
    chunks.push(chunk)
  }
  return Buffer.concat(chunks, size)
}

function checkResponse(response) {
  if (response.ok) return
  void response.body?.cancel().catch(() => {})
  if (response.status === 402) throw failure('media-payment', 'The provider requires additional credit')
  if ([401, 403].includes(response.status)) throw failure('media-auth', 'The provider rejected authorization')
  if ([400, 422].includes(response.status)) throw failure('media-rejected', 'The provider rejected the request')
  throw failure('media-failed', 'The provider could not complete generation')
}

// Signed downloads have a separate trust boundary. Pin the resolved public
// address and never forward provider credentials or follow another redirect.
const privateAddresses = new BlockList()
for (const [address, prefix] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8],
  ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.168.0.0', 16], ['224.0.0.0', 3],
]) privateAddresses.addSubnet(address, prefix)

async function download(location, baseURL, signal, limit) {
  const url = new URL(location, baseURL + '/')
  if (url.username || url.password) throw invalid()
  if (url.origin === new URL(baseURL).origin) {
    const response = await fetch(url, { redirect: 'error', signal })
    checkResponse(response)
    return readBytes(response.body, limit)
  }
  if (url.protocol !== 'https:' || url.port || isIP(url.hostname) || url.hostname.startsWith('[')) throw invalid()
  const { address, family } = await lookup(url.hostname)
  if (family === 4 ? privateAddresses.check(address) : !/^[23][0-9a-f]{3}:/i.test(address)) throw invalid()
  signal.throwIfAborted()
  const response = await new Promise((resolve, reject) => {
    get(url, { signal, agent: false, family, lookup: (_, __, done) => done(null, address, family) }, resolve).on('error', reject)
  })
  if (response.statusCode !== 200) { response.destroy(); throw invalid() }
  return readBytes(response, limit)
}

async function requestMedia({ baseURL, apiKey, model }, kind, prompt, options, signal, check) {
  const headers = apiKey ? { Authorization: `Bearer ${apiKey}` } : {}
  const send = (path, body) => {
    check()
    return fetch(baseURL + path, {
      signal, redirect: 'manual', headers: body ? { ...headers, 'Content-Type': 'application/json' } : headers,
      ...(body && { method: 'POST', body: JSON.stringify(body) }),
    })
  }
  const json = async (path, body) => {
    const response = await send(path, body)
    checkResponse(response)
    return JSON.parse((await readBytes(response.body, kind === 'image' ? 48 * MiB : MiB)).toString())
  }
  const body = { ...options, model: model.id, prompt }
  if (kind === 'image') {
    const image = (await json('/images/generations', body))?.data?.[0]
    if (typeof image?.b64_json === 'string') return Buffer.from(image.b64_json, 'base64')
    if (typeof image?.url === 'string') return download(image.url, baseURL, signal, 36 * MiB)
    throw invalid()
  }
  let job = await json('/videos', body)
  const id = job?.id
  if (typeof id !== 'string' || !id || id.length > 512 || /^\.{1,2}$/.test(id)) throw invalid()
  const path = `/videos/${encodeURIComponent(id)}`
  while (job.status !== 'completed') {
    if (!['queued', 'pending', 'in_progress', 'processing', 'running'].includes(job.status)) {
      throw failure('media-failed', 'Video generation did not complete')
    }
    await wait(3000, undefined, { signal })
    job = await json(path)
    if (job?.id !== id) throw invalid()
  }
  const response = await send(path + '/content')
  const location = response.headers.get('location')
  if (location && response.status >= 300 && response.status < 400) {
    await response.body?.cancel()
    return download(location, baseURL, signal, 256 * MiB)
  }
  checkResponse(response)
  return readBytes(response.body, 256 * MiB)
}

function extension(kind, data) {
  if (kind === 'video') {
    if (data.toString('ascii', 4, 8) === 'ftyp' && data.includes('moov') && data.includes('mdat')) return 'mp4'
  } else {
    if (data.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' && data.includes('IEND')) return 'png'
    if (data[0] === 255 && data[1] === 216 && data.subarray(-2).toString('hex') === 'ffd9') return 'jpg'
    if (data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP'
      && data.readUInt32LE(4) + 8 === data.length) return 'webp'
  }
  throw invalid()
}

async function outputDirectory(cwd) {
  const directory = join(await realpath(cwd), 'generated-media')
  try { await mkdir(directory, { mode: 0o700 }) } catch (error) {
    if (error.code !== 'EEXIST') throw error
  }
  if (!(await lstat(directory)).isDirectory() || await realpath(directory) !== directory) {
    throw failure('media-output', 'The output directory is not a workspace directory')
  }
  return directory
}

export async function generateMedia(service, request, callerSignal) {
  checkMediaAccess(service, request)
  const { kind, sessionId, prompt } = request
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 32000) throw failure('media-prompt', 'Enter a valid prompt')
  const { cwd, agent } = evidenceWorkspace(service, sessionId)
  const signal = AbortSignal.any([callerSignal, service.mediaLifetime.signal, AbortSignal.timeout(900000)].filter(Boolean))
  const check = () => {
    signal.throwIfAborted()
    checkMediaAccess(service, request)
    const current = evidenceWorkspace(service, sessionId)
    if (current.cwd !== cwd || current.agent !== agent) throw failure('stale', 'The session changed')
  }
  if (service.mediaRequests.has(sessionId)) throw failure('media-busy', 'A generation is already running')
  service.mediaRequests.add(sessionId)
  try {
    const route = await resolveMediaModel(service, request, signal)
    const options = mediaRequestOptions(mediaParameterSpec(kind, route.model).fields, request.options)
    if (!options) throw failure('media-options', 'Invalid or out-of-date generation options')
    check()
    const directory = await outputDirectory(cwd)
    const data = await requestMedia(route, kind, prompt, options, signal, check)
    const name = `${kind}-${randomUUID()}.${extension(kind, data)}`
    check()
    if (await outputDirectory(cwd) !== directory) throw failure('media-output', 'The output directory changed')
    const file = join(directory, name)
    const handle = await open(file, 'wx', 0o600)
    try {
      try { await handle.writeFile(data, { signal }) } finally { await handle.close() }
    } catch (error) {
      await unlink(file).catch(() => {})
      throw error
    }
    return { path: `generated-media/${name}` }
  } catch (error) {
    if (callerSignal?.aborted) throw callerSignal.reason
    if (error instanceof RemoteError && error.code.startsWith('chatToolbox/')) throw error
    throw failure('media-failed', 'Could not generate or save the media file')
  } finally {
    service.mediaRequests.delete(sessionId)
  }
}
