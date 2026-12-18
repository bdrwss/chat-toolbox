// Shared host/client vocabulary. This file must stay free of Node-only imports.

export const MEDIA_TOOL_IMAGE = 'media_generate_image'
export const MEDIA_TOOL_VIDEO = 'media_generate_video'
export const MEDIA_TOOL_TASK = 'media_task'
export const MEDIA_ROUTE = '/api/chat-toolbox/media'

export const MEDIA_STATUSES = Object.freeze([
  'submitting', 'running', 'succeeded', 'failed', 'cancelled', 'unconfirmed',
])

export const MEDIA_DEFAULTS = Object.freeze({
  imageProvider: 'bailian',
  imageModel: '',
  imageBaseUrl: '',
  imageSize: '1:1',
  imageCount: 1,
  videoProvider: 'bailian',
  videoModel: '',
  videoBaseUrl: '',
  videoResolution: '720P',
  videoRatio: '16:9',
  videoDuration: 5,
  mediaOutputDir: 'generated-media',
})

export function isTerminalMediaStatus(status) {
  return status === 'succeeded' || status === 'failed'
    || status === 'cancelled' || status === 'unconfirmed'
}

/** Bounded, JSON-safe projection persisted in tool result metadata. */
export function publicArtifact(artifact) {
  if (!artifact || typeof artifact !== 'object') return null
  return {
    path: typeof artifact.path === 'string' ? artifact.path : '',
    name: typeof artifact.name === 'string' ? artifact.name : '',
    mime: typeof artifact.mime === 'string' ? artifact.mime : 'application/octet-stream',
    bytes: Number.isSafeInteger(artifact.bytes) ? artifact.bytes : 0,
    width: Number.isSafeInteger(artifact.width) ? artifact.width : undefined,
    height: Number.isSafeInteger(artifact.height) ? artifact.height : undefined,
    playUrl: typeof artifact.playUrl === 'string' ? artifact.playUrl : undefined,
    attachment: artifact.attachment && typeof artifact.attachment === 'object'
      ? artifact.attachment
      : undefined,
  }
}

export function publicTask(task) {
  const value = {
    taskId: task.id,
    kind: task.kind,
    sessionId: task.sessionId,
    callId: task.callId,
    status: task.status,
    provider: task.provider,
    model: task.model,
    prompt: task.prompt,
    remoteTaskId: task.remoteTaskId,
    error: task.error,
    artifacts: (task.artifacts ?? []).map(publicArtifact).filter(Boolean),
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
  }
  return JSON.parse(JSON.stringify(value))
}

export function mediaResultMessage(task) {
  const count = task.artifacts?.length ?? 0
  if (task.status === 'succeeded') {
    return task.kind === 'image'
      ? `Generated ${count} image${count === 1 ? '' : 's'}.`
      : 'Video generated and saved.'
  }
  if (task.status === 'unconfirmed') {
    return 'The generation request may have reached the provider, but its result was lost. Do not submit the same prompt again; query this task first.'
  }
  if (task.status === 'cancelled') return 'Media generation was cancelled. The provider task, if any, can still be queried by task id.'
  if (task.status === 'failed') return `Media generation failed: ${task.error ?? 'unknown error'}`
  return `Media task ${task.id} is ${task.status}.`
}
