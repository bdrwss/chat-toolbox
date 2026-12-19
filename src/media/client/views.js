/**
 * Client-side tool views for image/video generation. Rendered with React 18
 * createElement (no JSX build step) and only React as an external dependency.
 */
import React, {
  memo, useCallback, useEffect, useMemo, useReducer, useRef, useState,
} from 'react'
import {
  MEDIA_TOOL_IMAGE, MEDIA_TOOL_TASK, MEDIA_TOOL_VIDEO,
} from '../contracts.js'
import {
  MEDIA_TOOL_SLOT,
  defaultFetchTask,
  defaultMediaUrl,
  firstSafeUrl,
  isActiveStatus,
  isSafeMediaUrl,
  mediaCardModel,
  mediaUrl,
  normalizeFetchedTask,
  pollReducer,
  initialPollState,
  shouldPoll,
} from './model.js'
import { resolveMediaT } from './locale.js'

const h = React.createElement

function statusLabel(status, t) {
  const key = `media.${status}`
  const value = t(key)
  return value === key ? status : value
}

/**
 * One artifact image. The host's native `loadImage(attachment)` is preferred;
 * a safe playUrl is the fallback when there is no attachment, then the media endpoint.
 * The wrapper is a plain link to the original so it works even when the host has
 * no `tool.call.images` child slot to render into.
 */
const ImageArtifact = memo(function ImageArtifact({
  artifact, index, taskId, urlFor, t, loadImage, openFile, renderSlotChain,
}) {
  const attachment = artifact.attachment
  const attachmentId = attachment?.attachmentId
  const [src, setSrc] = useState(() => firstSafeUrl(artifact.playUrl, artifact.url, attachment?.playUrl, attachment?.url))

  useEffect(() => {
    let alive = true
    const direct = firstSafeUrl(artifact.playUrl, artifact.url, attachment?.playUrl, attachment?.url)
    const fallback = () => {
      if (!alive) return
      if (taskId) setSrc(urlFor(index))
      else if (direct) setSrc(direct)
    }
    if (attachment && typeof loadImage === 'function') {
      Promise.resolve()
        .then(() => loadImage(attachment))
        .then(result => {
          if (!alive) return
          const loaded = typeof result === 'string' ? result
            : result && typeof result === 'object' ? (result.url ?? result.blobUrl ?? result.src) : undefined
          if (isSafeMediaUrl(loaded, 'image')) setSrc(loaded)
          else fallback()
        })
        .catch(fallback)
      return () => { alive = false }
    }
    fallback()
    return () => { alive = false }
    // Only durable identity changes reload an image; polling creates new
    // artifact objects but must not revoke/recreate the Host Blob URL.
  }, [attachmentId, index, taskId])

  const image = h('img', {
    className: 'dsh-media-thumb',
    src,
    alt: artifact.name || t('media.image'),
    loading: 'lazy',
  })
  const link = src
    ? h('a', {
      className: 'dsh-media-thumb-link',
      href: src,
      target: '_blank',
      rel: 'noreferrer',
      'aria-label': t('media.openOriginal'),
    }, image)
    : image

  let clickable = link
  if (typeof renderSlotChain === 'function') {
    try {
      clickable = renderSlotChain('tool.call.images', { attachment, artifact, src }, { fallback: link }) ?? link
    } catch { clickable = link }
  }

  const canOpen = typeof openFile === 'function' && typeof artifact.path === 'string' && artifact.path !== ''
  return h('figure', { className: 'dsh-media-figure' },
    clickable,
    canOpen
      ? h('button', {
        type: 'button',
        className: 'dsh-media-btn',
        onClick: () => openFile(artifact.path),
      }, t('media.openFile'))
      : null)
})

/** Native video element: keyboard controls come from the browser itself. */
const VideoArtifact = memo(function VideoArtifact({ artifact, index, urlFor, t, openFile }) {
  // The host resolver owns the src; it may rewrite a provider playUrl. Paths are
  // never treated as URLs, and urlFor() scheme-checks whatever it returns.
  const src = urlFor(index)
  const canOpen = typeof openFile === 'function' && typeof artifact.path === 'string' && artifact.path !== ''
  return h('div', { className: 'dsh-media-figure' },
    h('video', {
      className: 'dsh-media-video',
      controls: true,
      preload: 'metadata',
      playsInline: true,
      src,
      style: { maxWidth: 520, backgroundColor: '#000' },
      'aria-label': artifact.name || t('media.video'),
    }),
    canOpen
      ? h('button', {
        type: 'button',
        className: 'dsh-media-btn',
        onClick: () => openFile(artifact.path),
      }, t('media.openFile'))
      : null)
})

/**
 * Tool-call view for `media_generate_image`, `media_generate_video` and
 * `media_task`. All host-provided callbacks arrive as props, so the component
 * works both as a slot renderer and in unit tests without a fiber.
 */
export const MediaGenerationRow = memo(function MediaGenerationRow(props) {
  const {
    block,
    loadImage,
    openFile,
    renderSlotChain,
    fetchTask,
    mediaUrl: mediaUrlOption,
    options,
    ctx,
  } = props
  const opts = options && typeof options === 'object' ? options : {}
  const fetchFn = typeof fetchTask === 'function' ? fetchTask
    : typeof opts.fetchTask === 'function' ? opts.fetchTask : defaultFetchTask
  const urlResolver = typeof mediaUrlOption === 'function' ? mediaUrlOption
    : typeof opts.mediaUrl === 'function' ? opts.mediaUrl : defaultMediaUrl
  const t = resolveMediaT({
    t: props.t ?? opts.t,
    locale: props.locale ?? opts.locale,
  }, ctx)

  const facts = useMemo(() => mediaCardModel(block), [block])
  const [poll, dispatch] = useReducer(pollReducer, facts.taskId, initialPollState)

  // A different task in the same message must restart the poller from scratch.
  useEffect(() => {
    dispatch({ type: 'start', taskId: facts.taskId })
  }, [facts.taskId])

  const rootRef = useRef(null)
  const [inView, setInView] = useState(true)
  const [docVisible, setDocVisible] = useState(true)
  const visible = inView && docVisible
  const IO = props.IntersectionObserver
    ?? (typeof globalThis !== 'undefined' ? globalThis.IntersectionObserver : undefined)

  useEffect(() => {
    if (typeof IO !== 'function' || !rootRef.current) return undefined
    let observer
    try {
      observer = new IO(entries => {
        const entry = Array.isArray(entries) ? entries[0] : null
        setInView(entry ? entry.isIntersecting !== false : true)
      })
      observer.observe(rootRef.current)
    } catch { return undefined }
    return () => { try { observer.disconnect() } catch { /* ignore */ } }
  }, [IO])

  useEffect(() => {
    if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return undefined
    const sync = () => setDocVisible(document.visibilityState !== 'hidden')
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => document.removeEventListener('visibilitychange', sync)
  }, [])

  const urlFor = useCallback(index => mediaUrl(facts.taskId, index, { mediaUrl: urlResolver }),
    [facts.taskId, urlResolver])

  const doFetch = useCallback(async () => {
    if (!facts.taskId && !facts.callId) return
    try {
      const raw = await fetchFn(facts.taskId || { callId: facts.callId })
      dispatch({ type: 'success', task: normalizeFetchedTask(raw) })
    } catch (error) {
      dispatch({ type: 'failure', error: error instanceof Error ? error.message : String(error) })
    }
  }, [facts.taskId, facts.callId, fetchFn])

  // One timer at a time. A terminal result clears it; failures reschedule with
  // an increasing delay instead of spinning.
  useEffect(() => {
    if (!shouldPoll(poll, visible)) return undefined
    const timer = setTimeout(() => { void doFetch() }, poll.delayMs)
    return () => clearTimeout(timer)
  }, [poll.taskId, poll.active, poll.terminal, poll.delayMs, poll.attempts, poll.revision, visible, doFetch])

  const onQuery = useCallback(() => {
    if (!facts.taskId && !facts.callId) return
    dispatch({ type: 'manual' })
    void doFetch()
  }, [facts.taskId, doFetch])

  // A live tool result in `block` wins over an older polled snapshot.
  const displayTask = poll.task ?? facts.task
  const status = String(displayTask?.status ?? facts.status)
  const error = displayTask?.error ?? facts.error
  const artifacts = displayTask?.artifacts?.length ? displayTask.artifacts : facts.artifacts
  const kind = String(displayTask?.kind ?? facts.kind)
  const active = isActiveStatus(status)
  const warning = status === 'unconfirmed' || status === 'failed' || Boolean(error)

  const meta = [facts.provider, facts.model]
    .filter(value => typeof value === 'string' && value !== '')
    .join(' / ')

  const gallery = status === 'succeeded' && artifacts.length
    ? h('div', { className: 'dsh-media-gallery' },
      artifacts.map((artifact, index) => String(artifact?.mime ?? artifact?.type ?? '').startsWith('video/')
        || kind === 'video'
        ? h(VideoArtifact, { key: index, artifact, index, urlFor, t, openFile })
        : h(ImageArtifact, {
          key: index, artifact, index, taskId: facts.taskId, urlFor, t, loadImage, openFile, renderSlotChain,
        })))
    : status === 'succeeded' ? h('p', { className: 'dsh-media-placeholder' }, t('media.noPreview')) : null

  return h('div', {
    ref: rootRef,
    className: 'dsh-media-row',
    'data-media-kind': kind,
    'data-media-status': status,
  },
  h('div', { className: 'dsh-media-head' },
    h('p', { className: 'dsh-media-prompt' }, facts.prompt || t('media.title')),
    meta ? h('span', { className: 'dsh-media-meta' }, meta) : null),
  h('div', { className: 'dsh-media-status' },
    h('span', { role: 'status' }, statusLabel(status, t)),
    active
      ? h(React.Fragment, null,
        h('span', {
          className: 'dsh-media-progress',
          role: 'progressbar',
          'aria-label': t('media.progressUnknown'),
        }),
        h('span', null, t('media.progressUnknown')))
      : null),
  error ? h('p', { className: 'dsh-media-error', role: 'alert' }, String(error)) : null,
  warning
    ? h('div', { className: 'dsh-media-warning', role: 'status' },
      t('media.doNotResubmit'),
      facts.taskId
        ? h('div', { className: 'dsh-media-actions' },
          h('button', {
            type: 'button', className: 'dsh-media-btn', onClick: onQuery,
          }, t('media.queryTask')))
        : null,
      poll.error ? h('span', null, `${t('media.queryFailed')}: ${poll.error}`) : null)
    : null,
  gallery)
})

/**
 * Register the three media tool-view keys. The returned function is the cleanup
 * that the caller should hand to `ctx.effect(...)`; this function deliberately
 * does not call ctx.effect itself, matching the other register* helpers here.
 */
export function mountMediaToolViews(ctx, options = {}) {
  const keys = [MEDIA_TOOL_IMAGE, MEDIA_TOOL_VIDEO, MEDIA_TOOL_TASK]
  const disposers = []
  for (const key of keys) {
    try {
      const dispose = ctx.slots.inject(MEDIA_TOOL_SLOT, () => ctx.slots.register({
        name: MEDIA_TOOL_SLOT,
        key,
        locale: 'chat-toolbox',
        inject: () => ({ ...options, mediaKind: key }),
      }, MediaGenerationRow))
      if (typeof dispose === 'function') disposers.push(dispose)
    } catch { /* the slot service may be unavailable in a minimal host */ }
  }
  return () => {
    for (let i = disposers.length - 1; i >= 0; i -= 1) {
      try { disposers[i]() } catch { /* keep disposing the rest */ }
    }
  }
}
