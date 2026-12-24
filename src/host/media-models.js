import { createHash } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import { enabled } from '../config/domains.js'
import { failure } from '../shared/remote-error.js'
import { isMediaGenerationModel, mediaOutputKind } from '../media-models.js'

function profileOf(sections, route) {
  let value = sections?.find(section => section.ns === route?.settingsNs)?.value
  for (const key of route?.settingsPath ?? []) {
    if (!value || !Object.hasOwn(value, key)) return undefined
    value = value[key]
  }
  return value && typeof value === 'object' ? value : undefined
}

function endpointOf(profile, route) {
  try {
    const url = new URL(profile?.baseURL || route?.defaultBaseURL)
    if (url.username || url.password || url.search || url.hash) return undefined
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && local)) return undefined
    return { url, local }
  } catch { return undefined }
}

function optionSpecOf(entry, kind) {
  const value = entry?.mediaOptions ?? entry?.optionSpec ?? entry?.capabilities?.[kind]
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined
  try {
    const json = JSON.stringify(value)
    return json.length <= 16384 ? JSON.parse(json) : undefined
  } catch { return undefined }
}

function add(target, entries, kind) {
  for (const entry of Array.isArray(entries) ? entries : []) {
    const id = typeof entry === 'string' ? entry : entry?.id
    if (typeof id !== 'string' || !id.trim() || id.trim() === 'auto' || id.trim().length > 256) continue
    const normalized = id.trim()
    const previous = target.get(normalized)
    const outputKind = mediaOutputKind(entry)
    const name = typeof entry === 'object' && typeof entry?.display_name === 'string' ? entry.display_name
      : typeof entry === 'object' && typeof entry?.name === 'string' ? entry.name : previous?.name || id
    // Catalog sources describe the same model in one refresh. A sparse row
    // cannot revoke fields from a richer row, and no state survives a refresh.
    const prior = outputKind && previous?.outputKind && outputKind !== previous.outputKind ? undefined : previous?.optionSpec
    const optionSpec = { ...prior, ...optionSpecOf(entry, kind) }
    target.set(normalized, { id: normalized, name,
      ...(outputKind ? { outputKind } : previous?.outputKind ? { outputKind: previous.outputKind } : {}),
      ...(Object.keys(optionSpec).length ? { optionSpec } : {}) })
  }
}

async function apiKeyOf(ctx, ref) {
  if (!ref) return undefined
  try { return (await ctx.get('credentials')?.resolve(ref))?.value } catch { return undefined }
}

function withSignal(promise, signal) {
  let onAbort
  const aborted = new Promise((_, reject) => {
    onAbort = () => reject(new Error('Model discovery aborted'))
    if (signal.aborted) onAbort()
    else signal.addEventListener('abort', onAbort, { once: true })
  })
  return Promise.race([promise, aborted]).finally(() => signal.removeEventListener('abort', onAbort))
}

async function gatewayModels(endpoint, profile, provider, apiKey, signal) {
  if (!endpoint?.local) return []
  const label = `${provider.id} ${provider.name} ${profile?.displayName || ''}`
  if (endpoint.url.port !== '3425' && !/magpie/i.test(label)) return []
  if (!/^\/(?:v1\/?)?$/.test(endpoint.url.pathname)) return []
  const response = await fetch(`${endpoint.url.origin}/v1/models?kind=image,video`, {
    headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {}, redirect: 'error', signal,
  })
  if (!response.ok) throw new Error('Model discovery failed')
  const payload = await response.json()
  if (!Array.isArray(payload?.data)) throw new Error('Model discovery failed')
  return payload.data
}

async function collectProvider(ctx, provider, route, profile, kind, signal) {
  const providerId = provider.id
  const providerSignal = AbortSignal.any([signal, AbortSignal.timeout(2500)])
  const apiKey = await withSignal(apiKeyOf(ctx, profile?.apiKeyEnv), providerSignal)
  const endpoint = endpointOf(profile, route)
  const entries = new Map()
  let failed = false
  try { add(entries, await withSignal(ctx.llm.listModels(providerId), providerSignal), kind) } catch { failed = true }
  if (route && endpoint) {
    try {
      const found = await withSignal(ctx.llm.discoverModels(route.settingsNs, {
        ...(route.declared ? { provider: providerId } : {}),
        baseURL: endpoint.url.href.replace(/\/+$/, ''), api: profile?.api, apiKey,
      }, providerSignal), providerSignal)
      add(entries, found, kind)
    } catch { failed = true }
    try { add(entries, await withSignal(gatewayModels(endpoint, profile, provider, apiKey, providerSignal), providerSignal), kind) } catch { failed = true }
  }
  const models = [...entries.values()].filter(model => isMediaGenerationModel(model, kind))
    .map(model => ({ ...model, providerId }))
  const identity = endpoint && typeof apiKey === 'string' && apiKey
    ? `${endpoint.url.href.replace(/\/+$/, '')}\0${createHash('sha256').update(apiKey).digest('hex')}` : undefined
  return { provider: { id: providerId, name: provider.name || providerId }, models, failed, identity, endpoint, apiKey }
}

function dedupeMediaGroups(results) {
  const groups = [], byIdentity = new Map()
  for (const result of results) {
    const group = { provider: result.provider, models: result.models }
    const canonical = result.identity ? byIdentity.get(result.identity) : undefined
    if (!canonical) {
      groups.push(group)
      if (result.identity) byIdentity.set(result.identity, group)
      continue
    }
    const conflicts = group.models.some(model => canonical.models.some(existing =>
      existing.id === model.id && !isDeepStrictEqual(existing.optionSpec, model.optionSpec)))
    if (conflicts) { groups.push(group); continue }
    const seen = new Set(canonical.models.map(model => model.id))
    for (const model of group.models) {
      if (seen.has(model.id)) continue
      canonical.models.push(model)
      seen.add(model.id)
    }
  }
  return groups
}

export function checkMediaAccess(service, { kind, sessionId }) {
  service.assertSessionAccess(sessionId)
  if (kind !== 'image' && kind !== 'video') throw failure('invalid-kind', 'A media model kind is required')
  if (!enabled(service.config, `${kind}GenerationEnabled`)) throw failure('disabled', 'This generation mode is turned off')
}

async function providerDirectory(ctx, signal) {
  signal.throwIfAborted()
  const available = await withSignal(ctx.llm.listProviders(), signal)
  const providers = available.filter(provider => typeof provider?.id === 'string' && provider.id)
  const routes = new Map((ctx.llm.listConfigurableProviders?.() ?? [])
    .filter(route => !route.error).map(route => [route.provider, route]))
  let sections
  try { sections = ctx.get('settings')?.describe({ redactSecrets: true }) } catch { /* catalog fallback remains */ }
  return { providers, routes, sections }
}

function routeForProvider(provider, routes, sections) {
  const exact = routes.get(provider?.id)
  if (exact && endpointOf(profileOf(sections, exact), exact)) return exact
  if (!/magpie/i.test(`${provider?.id || ''} ${provider?.name || ''}`)) return exact
  for (const route of routes.values()) {
    const endpoint = endpointOf(profileOf(sections, route), route)
    if (endpoint?.local && endpoint.url.port === '3425') return route
  }
  if (exact) return exact
}

/** A send is authorized by the selected provider's current catalog, never by the client or a model name. */
export async function resolveMediaModel(service, { providerId, modelId, kind }, signal) {
  const { providers, routes, sections } = await providerDirectory(service.ctx, signal)
  const provider = providers.find(item => item.id === providerId)
  const route = routeForProvider(provider, routes, sections)
  const profile = profileOf(sections, route)
  if (!provider || !route) throw failure('media-model', 'This provider is unavailable')
  const { endpoint, apiKey, models } = await collectProvider(service.ctx, provider, route, profile, kind, signal)
  signal.throwIfAborted()
  const model = models.find(item => item.id === modelId && item.outputKind === kind)
  if (!endpoint || !model) throw failure('media-model', 'The provider did not declare this generation model')
  if (profile?.apiKeyEnv && !apiKey) throw failure('media-auth', 'The provider credential is unavailable')
  const baseURL = endpoint.local && endpoint.url.pathname === '/' && endpoint.url.port === '3425'
    ? `${endpoint.url.origin}/v1` : endpoint.url.href.replace(/\/+$/, '')
  return { baseURL, apiKey, model }
}

/** Return model metadata only: endpoint profiles and credentials never leave the Host. */
export async function discoverMediaModels(service, request, callerSignal) {
  checkMediaAccess(service, request)
  const { kind } = request
  const signal = AbortSignal.any([callerSignal, AbortSignal.timeout(9000)].filter(Boolean))
  const ctx = service.ctx
  const { providers, routes, sections } = await providerDirectory(ctx, signal)
  const results = await Promise.all(providers.map(provider => {
    const route = routeForProvider(provider, routes, sections)
    return collectProvider(ctx, provider, route, profileOf(sections, route), kind, signal)
  }))
  signal.throwIfAborted()
  const groups = dedupeMediaGroups(results)
    .filter(group => group.models.length)
  const models = groups.flatMap(group => group.models)
  if (results.some(result => result.failed) && !models.length) {
    throw failure('unavailable', 'Could not load generation models for the current provider')
  }
  return { scope: 'all', groups, models }
}
