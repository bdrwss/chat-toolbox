import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { discoverDshModels, dshMediaBinding, PickerModelList, readDshMediaConfig, updateDshMediaConfig } from './anything/lib/client.js'
import { wanVideoOptionSpec } from './shared/video-request.js'

const h = React.createElement
const text = value => typeof value === 'string' ? value.trim() : ''
function mergeModels(initial, discovered) {
  const models = new Map(initial.map(model => [model.id, model]))
  for (const model of discovered) {
    const id = text(model?.id)
    const protocol = text(model?.protocol)
    const previous = models.get(id)
    if (id && id !== 'auto' && protocol) models.set(id, {
      id, name: text(model.name) || id, protocol,
      ...(model.optionSpec && typeof model.optionSpec === 'object'
        ? { optionSpec: model.optionSpec }
        : previous?.optionSpec ? { optionSpec: previous.optionSpec } : {}),
    })
  }
  return [...models.values()]
}

function imageCapabilitySpec(config, capabilities, groupId, modelId) {
  const binding = config?.providers?.find(item => item.dshProvider === groupId && item.models?.includes(modelId))
  const entry = capabilities?.find(item => item.providerId === binding?.id)?.models?.find(item => item.model === modelId)
  const spec = {}
  const aspects = entry?.size?.aspects
  if (Array.isArray(aspects) && aspects.length) spec.aspect = {
    type: 'string', choices: ['auto', ...aspects.filter(value => value !== 'auto')], default: 'auto', labelZh: '比例'
  }
  const quality = entry?.quality?.options
  if (Array.isArray(quality) && quality.length) spec.quality = {
    type: 'string', choices: quality.map(item => item.value), default: entry.quality.default || quality[0].value,
    labels: Object.fromEntries(quality.map(item => [item.value, item.label || item.value])), labelZh: '质量'
  }
  return spec
}

function optionSpecForModel(kind, model, config, capabilities, groupId, presets) {
  const binding = config?.providers?.find(item => item.dshProvider === groupId && item.models?.includes(model.id))
  const saved = binding?.modelOptions?.[model.id]?.optionSpec
  const preset = kind === 'video' && (presets?.[model.protocol]
    || Object.values(presets || {}).find(item => Array.isArray(item?.models) && item.models.includes(model.id)))
  const declared = model.optionSpec && typeof model.optionSpec === 'object' && Object.keys(model.optionSpec).length ? model.optionSpec
    : kind === 'video' && preset?.options && typeof preset.options === 'object' && Object.keys(preset.options).length ? preset.options
      : kind === 'video' ? wanVideoOptionSpec(model, model.protocol) || {} : saved && typeof saved === 'object' ? saved : {}
  const image = kind === 'image' ? imageCapabilitySpec(config, capabilities, groupId, model.id) : {}
  if (kind === 'image' && !image.quality && /(?:gpt[- ]image|dall[- ]e)/iu.test(`${model.id} ${model.name || ''}`)) {
    image.quality = { type: 'string', choices: ['auto', 'low', 'medium', 'high'], default: 'auto', labelZh: '质量' }
  }
  const spec = kind === 'video' ? declared : { ...image, ...declared }
  return Object.keys(spec).length ? spec : undefined
}

// An empty chat catalog is normal for providers with a separate media directory.
export function dshCatalogGroups(providers) {
  const groups = new Map()
  for (const source of providers) {
    const id = text(source?.id)
    if (!id || groups.has(id)) continue
    const models = mergeModels([], Array.isArray(source.models) ? source.models : [])
    groups.set(id, { id, name: text(source.name) || id, models })
  }
  return [...groups.values()]
}

export function dshSelection({ providers, active }) {
  const provider = providers.find(item => item.id === active?.providerId)
  return { providerId: text(provider?.dshProvider), model: text(active?.model) }
}

export function mediaConfigForSelection(kind, config, source, model) {
  const { providers } = config
  // DSH bindings are immutable. Reuse a matching one without changing its label or options.
  const existing = providers.find(item => item.dshProvider === source.id
    && item.protocol === model.protocol && item.models.includes(model.id))
  let id = existing?.id
  if (!existing) {
    const base = ('dsh-' + kind + '-' + source.id).replace(/[^a-z\d_.-]+/gi, '-').slice(0, 56)
    const ids = new Set(providers.map(item => item.id))
    id = base
    for (let index = 2; ids.has(id); index++) id = base + '-' + index
  }
  return {
    ...config,
    providers: existing ? providers : [...providers, dshMediaBinding(kind, id, source, model)],
    active: { providerId: id, model: model.id },
  }
}

const LIST_TTL_MS = 5 * 60_000
const RETRY_DELAY_MS = 30_000
const denied = error => error?.status === 401 || error?.status === 403

// The menu owns these three directories. Closing its transient pane only detaches the view.
export function createDshMediaCatalog(kind) {
  const listeners = new Set()
  let snapshot = { groups: [], active: {}, loading: true }
  let capabilities = []
  let controller, expires = 0, retryAfter = 0
  let presets = {}
  const publish = patch => {
    snapshot = { ...snapshot, ...patch }
    for (const listener of listeners) listener()
  }
  const discover = async (group, signal) => {
    let patch
    try {
      const models = await discoverDshModels(kind, group.id, signal)
      patch = { models: mergeModels(group.base, models), status: 'ready' }
    } catch (error) {
      if (signal.aborted) return
      retryAfter = Date.now() + RETRY_DELAY_MS
      patch = { status: 'failed', ...(denied(error) && { models: [] }) }
    }
    if (signal.aborted) return
    const groups = snapshot.groups.map(item => item.id === group.id ? { ...item, ...patch } : item)
    publish({ groups, loading: groups.some(item => item.status === 'loading') })
  }
  const refresh = async () => {
    if (controller && snapshot.loading) return
    controller = new AbortController()
    const { signal } = controller
    const previous = snapshot
    retryAfter = 0
    publish({ loading: true, error: false, refreshing: previous.groups.some(group => group.models.length) })
    try {
      const { config, dshProviders, capabilities, presets: nextPresets } = await readDshMediaConfig(kind, signal)
      if (signal.aborted) return
      presets = nextPresets || {}
      const cached = new Map(previous.groups.map(group => [group.id, group.models]))
      const groups = dshCatalogGroups(dshProviders).map(group => ({
        ...group, base: group.models, status: 'loading',
        models: mergeModels(group.models, kind === 'video'
          ? (cached.get(group.id) || []).map(model => { const next = { ...model }; delete next.optionSpec; return next })
          : cached.get(group.id) || []),
      })).map(group => {
        const enrich = models => models.map(model => {
          const optionSpec = optionSpecForModel(kind, model, config, capabilities, group.id, presets)
          return { ...model, ...(optionSpec ? { optionSpec } : {}) }
        })
        return { ...group, base: enrich(group.base), models: enrich(group.models) }
      })
      expires = Date.now() + LIST_TTL_MS
      // A save can finish while the configuration read is still in flight.
      const active = snapshot.active === previous.active ? dshSelection(config) : snapshot.active
      publish({ groups, active, config, loading: groups.length > 0 })
      for (const group of groups) void discover(group, signal)
    } catch (error) {
      if (signal.aborted) return
      expires = Date.now() + RETRY_DELAY_MS
      publish({ error: true, loading: false, ...(denied(error) && { groups: [], active: {} }) })
    }
  }
  const retry = () => {
    const failed = snapshot.groups.filter(group => group.status === 'failed')
    if (snapshot.error || !failed.length) return refresh()
    retryAfter = 0
    publish({ loading: true, groups: snapshot.groups.map(group =>
      group.status === 'failed' ? { ...group, status: 'loading' } : group) })
    for (const group of failed) void discover(group, controller.signal)
  }
  return {
    getSnapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener)
      if (Date.now() >= expires) void refresh()
      else if (retryAfter && Date.now() >= retryAfter) retry()
      return () => listeners.delete(listener)
    },
    retry,
    saved(config, nextCapabilities) {
      if (!controller || !config) return
      if (kind === 'image' && Array.isArray(nextCapabilities)) {
        capabilities = nextCapabilities
        snapshot = { ...snapshot, groups: snapshot.groups.map(group => ({
          ...group, models: group.models.map(model => {
             const optionSpec = optionSpecForModel(kind, model, config, capabilities, group.id, presets)
            return { ...model, ...(optionSpec ? { optionSpec } : {}) }
          })
        })) }
      }
      const active = dshSelection(config)
      if (active.providerId && !snapshot.loading && !snapshot.groups.some(group =>
        group.id === active.providerId && group.models.some(model => model.id === active.model))) expires = 0
      publish({ active, config, groups: snapshot.groups })
    },
    reset() {
      controller?.abort()
      controller = undefined
      expires = retryAfter = 0
      publish({ groups: [], active: {}, loading: true, error: false })
      if (listeners.size) queueMicrotask(() => { if (listeners.size && !controller) void refresh() })
    },
    dispose() {
      listeners.clear()
      controller?.abort()
    },
  }
}

export function DshMediaModelPicker({ kind, catalogs, t, tMedia, dismiss, locked, reportFailure }) {
  const searchRef = useRef(null)
  const groupsRef = useRef(null)
  const retryRef = useRef(null)
  const mounted = useRef(false)
  const saving = useRef(false)
  const directory = catalogs[kind]
  const catalog = useSyncExternalStore(directory.subscribe, directory.getSnapshot)
  const { groups, active, loading } = catalog
  const [query, setQuery] = useState('')
  const [highlighted, setHighlighted] = useState(null)
  const [save, setSave] = useState('')
  const busy = locked || save === 'saving'
  useEffect(() => {
    mounted.current = true
    searchRef.current?.focus({ preventScroll: true })
    return () => { mounted.current = false }
  }, [kind])

  const failed = groups.filter(group => group.status === 'failed')
  const retry = () => {
    searchRef.current?.focus({ preventScroll: true })
    return directory.retry()
  }
  const needle = query.trim().toLowerCase()
  const visible = useMemo(() => groups.map(group => ({
    ...group,
    models: group.models.filter(model => !needle || group.name.toLowerCase().includes(needle)
      || model.name.toLowerCase().includes(needle) || model.id.toLowerCase().includes(needle)),
  })).filter(group => group.models.length), [groups, needle])
  const rows = visible.flatMap(group => group.models.map(model => ({ providerId: group.id, model })))
  const current = highlighted || active
  const activeIndex = rows.length ? Math.max(0, rows.findIndex(row =>
    row.providerId === current.providerId && row.model.id === current.model)) : -1
  const highlight = index => {
    const row = rows[index]
    if (row && index !== activeIndex) setHighlighted({ providerId: row.providerId, model: row.model.id })
  }
  useEffect(() => {
    groupsRef.current?.querySelector('[data-highlighted]')?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex, needle])

  const choose = async (providerId, model) => {
    if (busy || saving.current) return
    const source = groups.find(group => group.id === providerId)
    saving.current = true
    setSave('saving')
    try {
      await updateDshMediaConfig(kind, config => mediaConfigForSelection(kind, config, source, model), tMedia)
      if (mounted.current) dismiss()
    } catch {
      saving.current = false
      if (!mounted.current) reportFailure?.(t('saveFailed'))
      else setSave('failed')
    }
  }
  const onKeyDown = event => {
    if (event.nativeEvent?.isComposing || event.defaultPrevented) return
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      dismiss()
      return
    }
    if (event.target !== searchRef.current || activeIndex < 0 || busy) return
    const direction = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
    if (!direction && event.key !== 'Enter' && !(event.key === 'Tab' && !event.shiftKey)) return
    event.preventDefault()
    event.stopPropagation()
    const next = activeIndex + direction
    if (retryRef.current && !retryRef.current.disabled && (next < 0 || next === rows.length)) retryRef.current.focus()
    else if (direction) highlight((next + rows.length) % rows.length)
    else void choose(rows[activeIndex].providerId, rows[activeIndex].model)
  }

  const error = catalog.error || failed.length > 0
  const empty = !loading && !error && !rows.length
  const showRetry = error || (empty && !needle)
  return h('div', { 'data-dsh-media-picker': kind, onKeyDown },
    h(PickerModelList, {
      t: tMedia, query, setQuery: value => { setQuery(value); setHighlighted(null) }, searchRef, groupsRef,
      searchLabel: tMedia('seat.searchPlaceholder'), title: tMedia('media.category.' + kind),
      busy, visible, active, activeIndex, highlight, choose, modelName: (_, model) => model.name,
      refresh: !showRetry && { ref: retryRef, loading, onClick: retry },
      emptyHint: empty ? tMedia(needle ? 'picker.noMatches' : 'dsh.empty') : '',
    }),
    save === 'saving' ? h('div', { className: 'dct-menu-hint', role: 'status' }, t('saving'))
      : loading && (!catalog.refreshing || !rows.length) && h('div', { className: 'dct-menu-hint', role: 'status' }, tMedia('media.loading')),
    save === 'failed' && h('div', { className: 'dct-menu-hint', role: 'alert' }, t('saveFailed')),
    error && h('div', { className: 'dct-menu-hint', role: 'alert' },
      t('menu.mediaLoadFailed'), failed.length ? ' · ' + failed.map(group => group.name).join(', ') : ''),
    showRetry && h('button', {
      ref: retryRef, type: 'button', role: 'menuitem', className: 'dct-menu-row', disabled: busy, onClick: retry,
    }, tMedia(error ? 'media.retry' : 'dsh.refresh')))
}
