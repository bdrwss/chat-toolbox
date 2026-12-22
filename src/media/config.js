import { MEDIA_DEFAULTS } from './contracts.js'
import { readLive } from '../config/retention-settings.js'

function text(value, fallback = '') {
  const raw = readLive(value)
  return typeof raw === 'string' ? raw.trim() : fallback
}

function number(value, fallback, min, max) {
  const raw = readLive(value)
  const parsed = typeof raw === 'number' ? raw : Number(raw)
  return Number.isFinite(parsed) && parsed >= min && parsed <= max ? parsed : fallback
}

export function readMediaConfig(config) {
  return {
    imageEnabled: readLive(config?.imageEnabled) === true,
    videoEnabled: readLive(config?.videoEnabled) === true,
    imageProvider: text(config?.imageProvider, MEDIA_DEFAULTS.imageProvider),
    imageModel: text(config?.imageModel),
    imageBaseUrl: text(config?.imageBaseUrl),
    imageSize: text(config?.imageSize, MEDIA_DEFAULTS.imageSize),
    imageCount: number(config?.imageCount, MEDIA_DEFAULTS.imageCount, 1, 6),
    videoProvider: text(config?.videoProvider, MEDIA_DEFAULTS.videoProvider),
    videoModel: text(config?.videoModel),
    videoBaseUrl: text(config?.videoBaseUrl),
    videoResolution: text(config?.videoResolution, MEDIA_DEFAULTS.videoResolution),
    videoRatio: text(config?.videoRatio, MEDIA_DEFAULTS.videoRatio),
    // The legacy settings form stores a cleared numeric field as zero. Omit it on the wire.
    videoDuration: number(config?.videoDuration, MEDIA_DEFAULTS.videoDuration, 1, Number.MAX_SAFE_INTEGER),
    mediaOutputDir: text(config?.mediaOutputDir, MEDIA_DEFAULTS.mediaOutputDir),
  }
}

export function providerIdFor(config, kind) {
  return kind === 'image' ? config.imageProvider : config.videoProvider
}
