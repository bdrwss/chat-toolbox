import { enabled } from '../../config/domains.js'
import { PROVIDER_PRESETS, isLikelyImageModel } from './adapters.js'
import { MEDIA_PRESETS, mediaOptionSpec } from './media-providers.js'
import { videoOptionSpec } from './media-model-contract.js'
import { detectQualityRule, detectSizeRule } from './model-rules.js'

const IMAGE_ASPECT_CHOICES = ['1:1', '2:3', '3:2', '3:4', '4:3', '4:5', '5:4', '9:16', '16:9', '21:9']

const native = [
  'google-speech', 'google-video', 'zhipu-speech', 'zhipu-video', 'seedance-ark',
  'minimax-speech', 'minimax-music', 'dashscope-video', 'bailian-tts', 'siliconflow-speech',
].map(protocol => ({ ...MEDIA_PRESETS[protocol], protocol }))
native.push({ ...MEDIA_PRESETS['dashscope-wan3'], protocol: 'dashscope-wan3', baseUrl: MEDIA_PRESETS['dashscope-video'].baseUrl })
for (const preset of Object.values(PROVIDER_PRESETS)) {
  if (['google-gemini', 'dashscope-qwen-image', 'dashscope-wanx'].includes(preset.adapter)) {
    native.push({ ...preset, kind: 'image', protocol: preset.adapter })
  }
}

// DSH inputModalities describes chat input. It says nothing about generated media.
function connection(kind, model, url, api, outputKind) {
  const baseUrl = url.href.replace(/\/+$/, '')
  const presets = native.filter(item => new URL(item.baseUrl).origin === url.origin)
  const preset = presets.find(item => item.kind === kind && item.models.includes(model))
  if (preset) {
    const paths = [new URL(preset.baseUrl).pathname, '/', '/v1', '/v1beta', '/compatible-mode/v1', '/v1beta/openai']
    if (paths.includes(url.pathname.replace(/\/+$/, '') || '/')) return { protocol: preset.protocol, baseUrl: preset.baseUrl }
  }
  if (kind === 'image' && url.origin === 'https://ark.cn-beijing.volces.com' && /^doubao-seedream-/.test(model) && baseUrl.endsWith('/api/v3')) {
    return { protocol: 'openai-images', baseUrl }
  }
  if (presets.length) return
  if (api && !['openai-completions', 'openai-responses'].includes(api)) return
  if (kind === 'image' && isLikelyImageModel(model)) return { protocol: 'openai-images', baseUrl }
  if (kind === 'audio' && /(?:^|\/)(?:tts-1(?:-hd)?|gpt-4o-mini-tts|kokoro|[^/]+-tts)(?:-|$)/i.test(model)) {
    return { protocol: 'openai-compatible-speech', baseUrl }
  }
  if (kind === 'video' && (outputKind === 'video' || /(?:^|\/)(?:sora-2(?:-pro)?|wan[\d.]+-t2v|ltx-video)(?:-|$)/i.test(model))) {
    return { protocol: 'vllm-omni-video', baseUrl }
  }
}

function profileOf(sections, route) {
  let value = sections.find(section => section.ns === route.settingsNs)?.value
  for (const key of route.settingsPath) {
    if (!value || !Object.hasOwn(value, key)) return
    value = value[key]
  }
  return value
}

function outputKindOf(entry) {
  const list = value => Array.isArray(value) ? value : typeof value === 'string' ? [value] : []
  const values = [
    entry?.kind, entry?.outputKind, entry?.output_kind,
    ...list(entry?.outputModalities), ...list(entry?.output_modalities),
    ...list(entry?.supported_endpoint_types), ...list(entry?.supportedEndpointTypes),
    ...list(entry?.modalities?.output), ...list(entry?.architecture?.output_modalities),
  ].filter(value => typeof value === 'string').map(value => value.toLowerCase().replaceAll('_', '-'))
  if (values.some(value => /^(?:video|video-generation|openai-video)$/.test(value))) return 'video'
  if (values.some(value => /^(?:image|image-generation)$/.test(value))) return 'image'
  if (values.some(value => /^(?:speech|audio|audio-generation|text-to-speech)$/.test(value))) return 'audio'
}

function imageOptionSpec(model, baseUrl) {
  const size = detectSizeRule(model, baseUrl, 'openai-images')
  const quality = detectQualityRule(model, baseUrl, 'openai-images')
  const result = {}
  const allowed = size?.domain?.allowed
  const defaultSize = size?.domain?.default || (Array.isArray(allowed) && allowed[0])
  if (size?.size?.mode !== 'none' && defaultSize) result.size = {
    type: 'string', ...(Array.isArray(allowed) && allowed.length ? { choices: allowed } : {}),
    default: defaultSize, labelZh: '尺寸'
  }
  const declaredAspects = Array.isArray(size?.domain?.aspects) ? size.domain.aspects.filter(value => value !== 'auto') : []
  const aspects = declaredAspects.length
    ? declaredAspects
    : /gpt[-_. ]?image/iu.test(String(model)) ? IMAGE_ASPECT_CHOICES : []
  if (size?.size?.mode !== 'none' && aspects.length) result.aspect = {
    type: 'string', choices: ['auto', ...aspects], default: 'auto',
    labels: { auto: '自动' }, labelZh: '比例'
  }
  if (Array.isArray(quality?.quality?.options) && quality.quality.options.length) result.quality = {
    type: 'string', choices: quality.quality.options, default: quality.quality.default || quality.quality.options[0], labelZh: '质量'
  }
  return result
}

export function createDshProviders(ctx, config) {
  // Magpie's ordinary /models response is not the media directory.
  const pending = new Map()
  async function gatewayModels(baseUrl, ref) {
    const key = JSON.stringify([baseUrl, ref])
    if (!pending.has(key)) {
      const load = async () => {
        const token = ref && (await ctx.get('credentials')?.resolve(ref))?.value
        if (ref && !token) return []
        const response = await fetch(`${baseUrl}/models?kind=image,video,speech`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          redirect: 'error', signal: AbortSignal.timeout(2500),
        })
        if (!response.ok) return null
        const { data } = await response.json()
        return Array.isArray(data) ? data : null
      }
      pending.set(key, load().catch(() => null).finally(() => pending.delete(key)))
    }
    return pending.get(key)
  }
  async function catalog(kind, selected, requested) {
    if (!enabled(config, 'anythingDshProviders')) return []
    const llm = ctx.get('llm')
    const sections = ctx.get('settings')?.describe({ redactSecrets: true })
    if (!sections || !llm?.listConfigurableProviders) return []
    const directory = llm.listConfigurableProviders()
    const live = llm.listProviders().filter(p => selected === undefined || selected === p.id)
    const groups = await Promise.all(live.map(async ({ id, name }) => {
      try {
        const route = directory.find(entry => entry.provider === id)
        if (!route || route.error) return
        const profile = profileOf(sections, route)
        if (!profile || typeof profile !== 'object') return
        const ref = profile.apiKeyEnv
        if (!ref && (route.nativeAuth?.oauth || route.nativeAuth?.env?.length)) return
        if (!profile.baseURL && route.baseURLEnv?.length) return
        const url = new URL(profile.baseURL || route.defaultBaseURL)
        if (url.username || url.password || url.search || url.hash) return
        const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
        if (!local && !ref) return
        if (url.protocol !== 'https:' && !(url.protocol === 'http:' && local)) return
        const models = new Map()
        const magpie = local && (url.port === '3425' || /magpie/i.test(`${id} ${name} ${profile.displayName}`)) && /^\/(?:v1\/?)?$/.test(url.pathname)
        const baseURL = magpie ? `${url.origin}/v1` : url.href.replace(/\/+$/, '')
        function add(entry, typed = false, discovered = false) {
          const model = typeof entry === 'string' ? entry : entry?.id
          if (typeof model !== 'string' || !model.trim() || model === 'auto' || model.length > 256) return
          const outputKind = outputKindOf(typeof entry === 'string' ? {} : entry)
          if (outputKind && outputKind !== kind) return
          if (typed && outputKind !== kind) return
          const protocol = { image: 'openai-images', video: 'vllm-omni-video', audio: 'openai-compatible-speech' }[kind]
          const target = typed ? { protocol, baseUrl: baseURL }
            : connection(kind, model, new URL(baseURL), profile.api, outputKind)
              || (kind === 'video' && discovered && selected && model === requested ? { protocol, baseUrl: baseURL } : undefined)
          const previous = models.get(model)
          const label = entry?.display_name || entry?.name || previous?.name
          const capabilities = entry?.capabilities
          const rawOptions = entry?.mediaOptions ?? entry?.optionSpec
            ?? capabilities?.[kind] ?? capabilities?.[kind === 'audio' ? 'speech' : kind]
            ?? capabilities ?? previous?.optionSpec
          const declared = target?.protocol === 'vllm-omni-video'
            ? videoOptionSpec(rawOptions, MEDIA_PRESETS[protocol].options)
            : target?.protocol === 'openai-images' ? imageOptionSpec(model, baseURL)
              : target && MEDIA_PRESETS[target.protocol]?.kind === kind
                ? mediaOptionSpec(MEDIA_PRESETS[target.protocol], model)
                : {}
          if (target) models.set(model, {
            ...previous,
            id: model,
            name: typeof label === 'string' && label.trim() ? label : model,
            ...target,
            ...(Object.keys(declared).length && { optionSpec: { ...previous?.optionSpec, ...declared } }),
          })
        }
        try { for (const entry of await llm.listModels(id)) add(entry) } catch { /* Discovery can still work. */ }
        let failed = false
        if (selected && (!models.has(requested) || (kind === 'video' && !models.get(requested)?.optionSpec))) {
          // Request the endpoint explicitly. A known provider id alone can return the bundled chat catalog.
          try {
            const apiKey = ref ? (await ctx.get('credentials')?.resolve(ref))?.value : undefined
            if (ref && !apiKey) return
            const found = await llm.discoverModels(route.settingsNs, {
              ...(route.declared ? { provider: id } : {}), baseURL, api: profile.api, apiKey,
            }, AbortSignal.timeout(9000))
            for (const entry of found) add(entry, false, true)
          } catch { failed = true }
          if (magpie) {
            const entries = await gatewayModels(baseURL, ref)
            if (entries) {
              failed = false
              for (const entry of entries) add(entry, true)
            } else failed = true
          }
        }
        return { id, name: profile.displayName || name || id, models: [...models.values()], ref, failed }
      } catch { /* An unavailable provider must not block other settings. */ }
    }))
    return groups.filter(Boolean)
  }
  return {
    async list(kind, selected, strict = false) {
      try {
        const groups = await catalog(kind, selected)
        if (strict && (!groups.length || groups[0].failed)) throw new Error('Discovery failed')
        return groups.map(({ id, name, models }) => ({ id, name,
          models: models.map(({ id, name, protocol, optionSpec }) => ({ id, name, protocol, ...(optionSpec ? { optionSpec } : {}) })),
        }))
      } catch {
        if (strict) throw new Error('Model discovery failed')
        return []
      }
    },
    async resolve(kind, id, model) {
      if (!enabled(config, 'anythingDshProviders')) throw new Error('DSH 供应商复用已关闭。')
      const group = id && (await catalog(kind, id, model).catch(() => []))[0]
      const target = group?.models?.find(entry => entry.id === model)
      if (!target) throw new Error('DSH 供应商或模型不可用，请在模型设置中重新选择。')
      let apiKey = ''
      if (group.ref) {
        try { apiKey = (await ctx.get('credentials')?.resolve(group.ref))?.value } catch { apiKey = '' }
        if (!apiKey) throw new Error('无法读取所选 DSH 供应商的凭据，请检查模型设置。')
      }
      return { name: group.name, protocol: target.protocol, baseUrl: target.baseUrl, apiKey,
        ...(target.upstreamMaximum && { upstreamMaximum: true }),
        ...(target.optionSpec && { optionSpec: target.optionSpec }) }
    },
  }
}
