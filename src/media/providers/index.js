// Provider registry. Only the host may choose a provider via config; fake is opt-in.

import { MEDIA_DEFAULTS } from '../contracts.js'
import { boundedError } from './_shared.js'
import { bailianProvider } from './bailian.js'
import { fakeProvider } from './fake.js'
import { openaiImagesProvider } from './openai-images.js'
import { openaiVideosProvider } from './openai-videos.js'

const registry = {
  bailian: bailianProvider,
  openai: openaiImagesProvider,
  'openai-videos': openaiVideosProvider,
  fake: fakeProvider,
}

const publicProviders = [bailianProvider, openaiImagesProvider, openaiVideosProvider]

export const PROVIDER_IDS = Object.freeze(publicProviders.map(provider => provider.id))
export const TEST_PROVIDER_IDS = Object.freeze(['fake'])

function configDefaults(kind, config) {
  const defaults = {}
  const put = (key, value) => {
    if (value !== undefined && value !== null && value !== '') defaults[key] = value
  }
  put('outputDir', config.mediaOutputDir || MEDIA_DEFAULTS.mediaOutputDir)
  put('cliPath', config.cliPath)
  put('timeoutMs', config.mediaTimeoutMs)
  put('pollInterval', config.mediaPollInterval)
  if (kind === 'video') {
    put('model', config.videoModel || MEDIA_DEFAULTS.videoModel)
    put('baseUrl', config.videoBaseUrl || MEDIA_DEFAULTS.videoBaseUrl)
    put('resolution', config.videoResolution || MEDIA_DEFAULTS.videoResolution)
    put('ratio', config.videoRatio || MEDIA_DEFAULTS.videoRatio)
    put('duration', config.videoDuration ?? MEDIA_DEFAULTS.videoDuration)
  } else {
    put('model', config.imageModel || MEDIA_DEFAULTS.imageModel)
    put('baseUrl', config.imageBaseUrl || MEDIA_DEFAULTS.imageBaseUrl)
    put('size', config.imageSize || MEDIA_DEFAULTS.imageSize)
    put('count', config.imageCount ?? MEDIA_DEFAULTS.imageCount)
  }
  return defaults
}

function bindProvider(provider, defaults, kind) {
  return {
    id: provider.id,
    label: provider.label,
    supports: { ...provider.supports },
    generate(request = {}) {
      return provider.generate({
        ...defaults,
        ...request,
        kind: request.kind || kind,
      })
    },
    ...(provider.queryRemoteTask
      ? {
        queryRemoteTask(remoteTaskId, request = {}) {
          return provider.queryRemoteTask(remoteTaskId, { ...defaults, ...request })
        },
      }
      : {}),
  }
}

export function getProvider(kind = 'image', config = {}) {
  const normalizedKind = kind === 'video' ? 'video' : 'image'
  const configured = normalizedKind === 'video' ? config.videoProvider : config.imageProvider
  const fallback = normalizedKind === 'video'
    ? MEDIA_DEFAULTS.videoProvider
    : MEDIA_DEFAULTS.imageProvider
  const id = String(configured ?? fallback)
  const provider = registry[id]
  if (!provider) {
    throw boundedError(
      `Unknown ${normalizedKind} provider: ${id}`,
      'MEDIA_PROVIDER_UNKNOWN',
      `Choose one of: ${Object.keys(registry).join(', ')}.`,
    )
  }
  return bindProvider(provider, configDefaults(normalizedKind, config), normalizedKind)
}

export function listProviderOptions(kind) {
  return publicProviders
    .filter(provider => !kind || provider.supports[kind] === true)
    .map(provider => ({
      id: provider.id,
      label: provider.label,
      supports: { ...provider.supports },
    }))
}
