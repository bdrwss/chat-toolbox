import React, { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { DshMediaModelPicker, mediaConfigForSelection } from './multimodal-media-picker.js'
import { updateDshMediaConfig } from './anything/lib/client.js'
import { wanVideoOptionSpec } from './shared/video-request.js'

const h = React.createElement

const EMPTY = Object.freeze({ groups: [], active: {}, loading: false, error: false })
const KINDS = ['image', 'video', 'audio']
const OPTION_ORDER = {
  image: ['aspect', 'size', 'quality', 'ratio'],
  video: ['ratio', 'resolution', 'duration'],
  audio: ['voice', 'speed', 'format'],
}

function emptySubscribe() { return () => {} }
function useCatalog(catalog) {
  return useSyncExternalStore(catalog?.subscribe || emptySubscribe, catalog?.getSnapshot || (() => EMPTY), catalog?.getSnapshot || (() => EMPTY))
}

function createModeStore() {
  const values = new Map()
  const listeners = new Set()
  return {
    get(sessionId) { return values.get(sessionId) || null },
    set(sessionId, value) {
      if (!sessionId || values.get(sessionId) === value) return
      if (value) values.set(sessionId, value)
      else values.delete(sessionId)
      for (const listener of listeners) listener()
    },
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener) },
    clear() { values.clear(); listeners.clear() },
  }
}

export const composerMediaModeStore = createModeStore()

function modelRows(snapshot) {
  return snapshot.groups.flatMap(group => group.models.map(model => ({ providerId: group.id, model })))
}

function activeRow(snapshot) {
  return modelRows(snapshot).find(row => row.providerId === snapshot.active?.providerId && row.model.id === snapshot.active?.model)
}

function optionKeys(kind, spec) {
  const known = OPTION_ORDER[kind] || []
  const keys = Object.keys(spec).filter(key => spec[key] && spec[key].picker !== false)
  return [...known.filter(key => keys.includes(key)), ...keys.filter(key => !known.includes(key))].slice(0, 8)
}

function categoryLabel(t, kind) {
  return t('composerMediaMode.category.' + kind)
}

function setCardMode(node, mode) {
  const card = node?.closest?.('[data-composer-card]')
  if (!card) return undefined
  if (mode) card.setAttribute('data-dsh-composer-media-mode', mode)
  else card.removeAttribute('data-dsh-composer-media-mode')
  return card
}

export function isMediaModelAllowed(snapshot, providerId, modelId) {
  return snapshot?.groups?.some(group => group.id === providerId
    && group.models.some(model => model.id === modelId)) === true
}

const STYLES = `
.dsh-composer-media-mode{position:relative;display:inline-flex;align-items:center;gap:4px;min-width:0}
.dsh-composer-media-more,.dsh-composer-media-close{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;border:0;border-radius:999px;background:transparent;color:var(--dsw-alias-label-secondary,GrayText);font:inherit;font-size:16px;line-height:20px;cursor:pointer}
.dsh-composer-media-more{min-height:28px;padding:3px 8px;letter-spacing:1px}
.dsh-composer-media-close{flex:none;width:24px;height:24px;padding:0}
.dsh-composer-media-more:hover:not(:disabled),.dsh-composer-media-close:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,#8882);color:var(--dsw-alias-label-primary,CanvasText)}
.dsh-composer-media-more:active:not(:disabled),.dsh-composer-media-close:active:not(:disabled){background:var(--dsw-alias-interactive-bg-hover-solid,#8883)}
.dsh-composer-media-more:disabled,.dsh-composer-media-close:disabled{opacity:.5;cursor:default}
.dsh-composer-media-mode button:focus-visible{outline:2px solid var(--dsw-focus-ring-color,Highlight);outline-offset:-2px}
.dsh-composer-media-category-group{display:inline-flex;align-items:center;gap:2px;min-width:0;padding:2px;border-radius:999px;background:var(--dsw-alias-interactive-bg-hover,#8882)}
.dsh-composer-media-category{padding-inline-start:8px;color:var(--dsw-alias-label-primary,CanvasText);font-size:13px;line-height:24px;white-space:nowrap}
.dsh-composer-media-options{position:relative;display:inline-flex;align-items:center}
.dsh-composer-media-options-trigger{min-height:28px;padding:3px 6px;border:0;border-radius:999px;background:transparent;color:var(--dsw-alias-label-secondary,GrayText);font:inherit;font-size:12px;cursor:pointer;white-space:nowrap}
.dsh-composer-media-options-trigger:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,#8882);color:var(--dsw-alias-label-primary,CanvasText)}
.dsh-composer-media-options-panel{position:absolute;z-index:1001;inset-inline-start:0;inset-block-end:calc(100% + 8px);min-width:230px;max-width:min(320px,80vw);padding:10px;border:1px solid var(--dsw-alias-border-l2,#8885);border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-bg-layer-2,Canvas);box-shadow:0 8px 26px color-mix(in srgb,CanvasText 18%,transparent);color:var(--dsw-alias-label-primary,CanvasText)}
.dsh-composer-media-sizing{margin:2px 0 10px}
.dsh-composer-media-sizing-header{display:flex;align-items:center;gap:4px;font-size:12px}
.dsh-composer-media-sizing-toggle{padding:2px 5px;border:0;border-bottom:1px solid transparent;background:transparent;color:var(--dsw-alias-label-secondary,GrayText);font:inherit;cursor:pointer}
.dsh-composer-media-sizing-toggle[aria-pressed=true]{border-bottom-color:var(--dsw-alias-label-primary,CanvasText);color:var(--dsw-alias-label-primary,CanvasText);font-weight:600}
.dsh-composer-media-sizing-toggle:hover:not(:disabled){color:var(--dsw-alias-label-primary,CanvasText)}
.dsh-composer-media-ratio-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin-top:8px}
.dsh-composer-media-ratio-button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:54px;padding:6px 3px;border:1px solid transparent;border-radius:8px;background:var(--dsw-alias-interactive-bg-hover,#8881);color:inherit;font:inherit;font-size:11px;cursor:pointer}
.dsh-composer-media-ratio-button:hover:not(:disabled){border-color:var(--dsw-alias-border-l2,#8888)}
.dsh-composer-media-ratio-button[aria-pressed=true]{border-color:var(--dsw-alias-brand-primary,#1677ff);background:color-mix(in srgb,var(--dsw-alias-brand-primary,#1677ff) 10%,transparent);color:var(--dsw-alias-brand-primary,#1677ff)}
.dsh-composer-media-ratio-button:disabled{opacity:.5;cursor:default}
.dsh-composer-media-ratio-icon{display:block;box-sizing:border-box;max-width:20px;max-height:16px;border:1.5px solid currentColor;border-radius:2px}
.dsh-composer-media-options-panel label{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:7px 0;font-size:12px}
.dsh-composer-media-options-panel label>span{flex:1;min-width:0}
.dsh-composer-media-options-panel select,.dsh-composer-media-options-panel input[type=text],.dsh-composer-media-options-panel input[type=number]{min-width:0;padding:5px 7px;border:1px solid var(--dsw-alias-border-l2,#8885);border-radius:6px;background:transparent;color:inherit;font:inherit}
.dsh-composer-media-options-panel select,.dsh-composer-media-options-panel input[type=text],.dsh-composer-media-options-panel input[type=number],.dsh-composer-media-options-panel input[type=range]{flex:0 1 150px;width:150px}
.dsh-composer-media-options-panel input[type=range]{width:220px;min-width:180px;height:24px;padding:0;cursor:pointer;touch-action:pan-x}
button[data-dsh-media-model-control]>span:not([data-dsh-media-model-name]){display:none}
button[data-dsh-media-model-control]>[data-dsh-media-model-name]{order:-1}
button[data-dsh-media-model-control][aria-expanded=true]>svg[data-icon*="chevron-down"]{transform:rotate(180deg)}
.dsh-composer-media-model-picker{position:absolute;z-index:1000;inset-inline-end:0;inset-block-end:calc(100% + 8px);min-width:280px;max-width:min(380px,80vw);padding:6px;border:1px solid var(--dsw-alias-border-l2,#8885);border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-bg-layer-2,Canvas);box-shadow:0 8px 26px color-mix(in srgb,CanvasText 18%,transparent);color:var(--dsw-alias-label-primary,CanvasText)}
.dsh-composer-media-menu{position:absolute;z-index:1000;inset-inline-start:0;inset-block-end:calc(100% + 8px);min-width:220px;max-width:min(420px,80vw);padding:6px;border:1px solid var(--dsw-alias-border-l2,#8885);border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-bg-layer-2,Canvas);box-shadow:0 8px 26px color-mix(in srgb,CanvasText 18%,transparent);color:var(--dsw-alias-label-primary,CanvasText)}
.dsh-composer-media-menu button{display:flex;align-items:center;justify-content:space-between;width:100%;min-height:34px;padding:6px 10px;border:0;border-radius:var(--dsw-radius-md,8px);background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
.dsh-composer-media-menu button:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,#8882)}
.dsh-composer-media-menu button:disabled{opacity:.5;cursor:default}
.dsh-composer-media-menu [role=status]{padding:8px 10px;color:var(--dsw-alias-label-secondary,GrayText);font-size:12px}
@media(pointer:coarse){.dsh-composer-media-more,.dsh-composer-media-category-group{min-height:40px;box-sizing:border-box}.dsh-composer-media-close{width:32px;height:32px}}
`

export function ComposerMediaMode({ sessionId, t, tMedia, sections, catalogs, locked, reportFailure }) {
  const root = useRef(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const mode = useSyncExternalStore(composerMediaModeStore.subscribe,
    () => composerMediaModeStore.get(sessionId), () => composerMediaModeStore.get(sessionId))
  const image = useCatalog(catalogs?.image)
  const video = useCatalog(catalogs?.video)
  const audio = useCatalog(catalogs?.audio)
  const snapshots = { image, video, audio }
  const saving = useRef('')

  useEffect(() => {
    const card = setCardMode(root.current, mode)
    return () => { if (card && card.getAttribute('data-dsh-composer-media-mode') === mode) card.removeAttribute('data-dsh-composer-media-mode') }
  }, [mode])

  useEffect(() => {
    if (!mode || !catalogs?.[mode]) return
    const snapshot = snapshots[mode]
    const rows = modelRows(snapshot)
    if (!rows.length || snapshot.loading || snapshot.error) return
    const current = activeRow(snapshot)
    const next = current || rows[0]
    if (!next) return
    const key = `${mode}:${next.providerId}:${next.model.id}`
    if (current || saving.current === key) return
    saving.current = key
    const source = snapshot.groups.find(group => group.id === next.providerId)
    void updateDshMediaConfig(mode, config => mediaConfigForSelection(mode, config, source, next.model), tMedia)
      .catch(() => reportFailure?.(t('saveFailed')))
      .finally(() => { if (saving.current === key) saving.current = '' })
  }, [mode, image, video, audio, catalogs, tMedia, t, reportFailure])

  useEffect(() => {
    if (mode && sections.every(section => section !== mode)) composerMediaModeStore.set(sessionId, null)
  }, [mode, sections, sessionId])

  const chooseKind = kind => {
    if (locked || !sections.includes(kind) || !modelRows(snapshots[kind]).length) return
    composerMediaModeStore.set(sessionId, kind)
    setMenuOpen(false)
  }
  return h('span', { ref: root, className: 'dsh-composer-media-mode', 'data-dsh-composer-media-mode': mode || undefined },
    h('style', null, STYLES),
    !mode ? h('button', {
      type: 'button', className: 'dsh-composer-media-more', disabled: locked,
      'aria-label': t('composerMediaMode.more'), 'aria-haspopup': 'menu', 'aria-expanded': menuOpen,
      title: t('composerMediaMode.moreHint'), onClick: () => setMenuOpen(value => !value),
    }, '···') : h('span', { className: 'dsh-composer-media-category-group', role: 'group', 'aria-label': categoryLabel(t, mode) },
      h('span', { className: 'dsh-composer-media-category' }, categoryLabel(t, mode)),
      h(ComposerMediaClose, { sessionId, t, locked })),
    menuOpen && h('div', { className: 'dsh-composer-media-menu', role: 'menu', 'aria-label': t('composerMediaMode.menu') },
      KINDS.map(kind => {
        const available = sections.includes(kind) && modelRows(snapshots[kind]).length > 0
        return h('button', { key: kind, type: 'button', role: 'menuitem', disabled: locked || !available,
          'aria-disabled': !available, onClick: () => chooseKind(kind) },
          h('span', null, categoryLabel(t, kind)), mode === kind && h('span', { 'aria-hidden': true }, '✓'))
      }),
      sections.length === 0 && h('div', { role: 'status' }, t('composerMediaMode.unavailable'))),
    mode && h(ComposerMediaOptions, { kind: mode, t, tMedia, catalogs, locked, reportFailure }),
    h(ComposerMediaModelControl, { key: mode, sessionId, t, tMedia, catalogs, locked, reportFailure }),
  )
}

function optionLabel(spec, key, tMedia) {
  return spec?.labelZh || spec?.label || tMedia('media.' + key)
}

function optionValue(spec, value) {
  if (value !== undefined && value !== null && value !== '') return value
  return spec?.default ?? (spec?.choices?.[0] ?? '')
}

function optionText(spec, value, tMedia) {
  const current = optionValue(spec, value)
  if (current === 'adaptive') return tMedia('seat.auto')
  const label = spec?.labels?.[current] || current
  return label === '' ? tMedia('seat.auto') : String(label)
}

function sizeForAspect(value, defaults) {
  const match = /^(\d+):(\d+)$/.exec(String(value || ''))
  if (!match) return null
  const aspectWidth = Number(match[1]), aspectHeight = Number(match[2])
  const area = (Number(defaults?.width) || 1024) * (Number(defaults?.height) || 1024)
  const align = number => Math.max(64, Math.round(number / 16) * 16)
  const width = align(Math.sqrt(area * aspectWidth / aspectHeight))
  const height = align(Math.sqrt(area * aspectHeight / aspectWidth))
  return { width, height, preset: `${width}x${height}` }
}

function ratioIcon(value) {
  if (value === 'auto') return { width: 18, height: 16 }
  const match = /^(\d+):(\d+)$/.exec(String(value || ''))
  if (!match) return { width: 16, height: 16 }
  const ratio = Number(match[1]) / Number(match[2])
  return ratio >= 1
    ? { width: Math.round(Math.min(20, 16 * ratio)), height: 14 }
    : { width: 14, height: Math.round(Math.min(16, 14 / ratio)) }
}

export function ComposerMediaOptions({ kind, t, tMedia, catalogs, locked, reportFailure }) {
  const snapshot = useCatalog(catalogs?.[kind])
  const row = activeRow(snapshot)
  const declared = row?.model?.optionSpec
  const spec = declared && typeof declared === 'object' && Object.keys(declared).length
    ? declared : kind === 'video' ? wanVideoOptionSpec(row?.model) : undefined
  const keys = spec ? optionKeys(kind, spec) : []
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [draftValues, setDraftValues] = useState({})
  const [sizeMode, setSizeMode] = useState('aspect')
  const panel = useRef(null)
  useEffect(() => { setOpen(false); setDraftValues({}); setSizeMode('aspect') }, [kind, row?.model?.id])
  useEffect(() => {
    if (!open) return
    const close = event => { if (!panel.current?.contains(event.target)) setOpen(false) }
    const owner = panel.current?.ownerDocument || globalThis.document
    if (!owner) return undefined
    owner.addEventListener('pointerdown', close, true)
    return () => owner.removeEventListener('pointerdown', close, true)
  }, [open])
  if (!row) return null
  if (!keys.length) return h('span', { className: 'dsh-composer-media-options dsh-composer-media-options-unavailable' },
    h('button', { type: 'button', className: 'dsh-composer-media-options-trigger', disabled: true,
      'aria-disabled': true, 'aria-label': t('composerMediaMode.capabilitiesUnavailable'),
      title: t('composerMediaMode.capabilitiesUnavailable') }, t('composerMediaMode.capabilitiesUnavailable')))
  const provider = snapshot.config?.providers?.find(item => item.dshProvider === row.providerId && item.models?.includes(row.model.id))
  const defaults = snapshot.config?.defaults || {}
  const saved = kind === 'image'
    ? { ...defaults,
      size: defaults.preset || (defaults.width && defaults.height ? `${defaults.width}x${defaults.height}` : undefined),
      aspect: defaults.auto === true ? 'auto' : defaults.aspect,
    }
    : provider?.modelOptions?.[row.model.id]?.options || {}
  const imageSizing = kind === 'image' && spec.aspect && spec.size
  const videoSizing = kind === 'video'
    && Array.isArray(spec.ratio?.choices) && spec.ratio.choices.length
    && Array.isArray(spec.resolution?.choices) && spec.resolution.choices.length
  const visibleKeys = imageSizing || videoSizing
    ? ['mediaSizing', ...keys.filter(key => key !== 'aspect' && key !== 'size' && key !== 'ratio' && key !== 'resolution')]
    : keys
  const imageSizingValue = sizeMode === 'aspect'
    ? optionText(spec.aspect, saved.aspect, tMedia)
    : optionText(spec.size, saved.size, tMedia)
  const summary = visibleKeys.map(key => key === 'mediaSizing'
    ? imageSizing ? imageSizingValue : optionText(sizeMode === 'aspect' ? spec.ratio : spec.resolution,
      saved[sizeMode === 'aspect' ? 'ratio' : 'resolution'], tMedia)
      : optionText(spec[key], saved[key], tMedia)).join(' · ')
  const save = async (key, value) => {
    if (!provider || saving) return
    setSaving(true)
    try {
      if (kind === 'image') {
        const size = key === 'size' && /^\d+x\d+$/i.test(String(value))
          ? (() => { const [width, height] = String(value).split('x').map(Number); return { auto: false, width, height, preset: value } })() : null
        await updateDshMediaConfig(kind, config => {
          const aspect = key === 'aspect' && value === 'auto'
            ? { auto: true, aspect: '' }
            : key === 'aspect' ? { auto: false, aspect: value, ...sizeForAspect(value, config.defaults) } : null
          return { ...config, defaults: { ...config.defaults, ...(size || aspect || { [key]: value }) } }
        }, tMedia)
        return
      }
      await updateDshMediaConfig(kind, config => ({
        ...config,
        providers: config.providers.map(item => {
          if (item.id !== provider.id) return item
          const entry = item.modelOptions?.[row.model.id] || {}
          return { ...item, modelOptions: { ...item.modelOptions, [row.model.id]: {
             ...entry, optionSpec: spec, options: { ...entry.options, [key]: value }
          } } }
        })
      }), tMedia)
    } catch (error) { reportFailure?.(error?.message || t('saveFailed')) }
    finally { setSaving(false) }
  }
  const renderSizing = () => {
    const aspectLabel = optionLabel(spec.aspect, 'aspect', tMedia)
    const sizeLabel = optionLabel(spec.size, 'size', tMedia)
    const choices = Array.isArray(spec.aspect.choices) ? spec.aspect.choices : []
    const currentAspect = optionValue(spec.aspect, saved.aspect)
    const currentSize = String(optionValue(spec.size, saved.size))
    return h('div', { className: 'dsh-composer-media-sizing', key: 'mediaSizing' },
      h('div', { className: 'dsh-composer-media-sizing-header', role: 'group', 'aria-label': aspectLabel + '/' + sizeLabel },
        h('button', { type: 'button', className: 'dsh-composer-media-sizing-toggle', 'data-dsh-media-size-mode': 'aspect', 'aria-pressed': sizeMode === 'aspect', disabled: locked || saving,
          onClick: () => setSizeMode('aspect') }, aspectLabel),
        h('span', { 'aria-hidden': true }, '/'),
        h('button', { type: 'button', className: 'dsh-composer-media-sizing-toggle', 'data-dsh-media-size-mode': 'size', 'aria-pressed': sizeMode === 'size', disabled: locked || saving,
          onClick: () => setSizeMode('size') }, sizeLabel)),
      sizeMode === 'aspect'
        ? h('div', { className: 'dsh-composer-media-ratio-grid', role: 'radiogroup', 'aria-label': aspectLabel },
          choices.map(choice => h('button', { key: String(choice), type: 'button', className: 'dsh-composer-media-ratio-button', role: 'radio', 'aria-checked': String(choice) === String(currentAspect), 'aria-pressed': String(choice) === String(currentAspect), disabled: locked || saving,
            onClick: () => void save('aspect', choice) },
            h('span', { className: 'dsh-composer-media-ratio-icon', style: ratioIcon(choice), 'aria-hidden': true }),
            spec.aspect.labels?.[choice] || String(choice))))
        : h('label', null, h('span', null, sizeLabel), h('input', { type: 'text', value: currentSize, disabled: locked || saving, 'aria-label': sizeLabel,
          onChange: event => void save('size', event.target.value) })))
  }
  const renderVideoSizing = () => {
    const ratio = spec.ratio
    const resolution = spec.resolution
    const ratioLabel = '比例'
    const sizeLabel = optionLabel(resolution, 'resolution', tMedia)
    const currentRatio = optionValue(ratio, saved.ratio)
    const currentResolution = optionValue(resolution, saved.resolution)
    const choices = sizeMode === 'aspect' ? ratio.choices : resolution.choices
    const field = sizeMode === 'aspect' ? ratio : resolution
    const buttons = choices.map(choice => h('button', {
      key: String(choice), type: 'button', className: 'dsh-composer-media-ratio-button', role: 'radio',
      'aria-checked': String(choice) === String(sizeMode === 'aspect' ? currentRatio : currentResolution),
      'aria-pressed': String(choice) === String(sizeMode === 'aspect' ? currentRatio : currentResolution), disabled: locked || saving,
      onClick: () => void save(sizeMode === 'aspect' ? 'ratio' : 'resolution', choice),
    },
    sizeMode === 'aspect' && h('span', { className: 'dsh-composer-media-ratio-icon', style: ratioIcon(choice), 'aria-hidden': true }),
    field.labels?.[choice] || (choice === 'adaptive' ? tMedia('seat.auto') : String(choice))))
    return h('div', { className: 'dsh-composer-media-sizing', key: 'mediaSizing' },
      h('div', { className: 'dsh-composer-media-sizing-header', role: 'group', 'aria-label': ratioLabel + '/' + sizeLabel },
        h('button', { type: 'button', className: 'dsh-composer-media-sizing-toggle', 'data-dsh-media-size-mode': 'aspect', 'aria-pressed': sizeMode === 'aspect', disabled: locked || saving,
          onClick: () => setSizeMode('aspect') }, ratioLabel),
        h('span', { 'aria-hidden': true }, '/'),
        h('button', { type: 'button', className: 'dsh-composer-media-sizing-toggle', 'data-dsh-media-size-mode': 'size', 'aria-pressed': sizeMode === 'size', disabled: locked || saving,
          onClick: () => setSizeMode('size') }, sizeLabel)),
      h('div', { className: 'dsh-composer-media-ratio-grid', role: 'radiogroup', 'aria-label': sizeMode === 'aspect' ? ratioLabel : sizeLabel }, buttons))
  }
  const commitRange = (key, event) => {
    const value = Number(event.currentTarget.value)
    setDraftValues(previous => {
      const next = { ...previous }
      delete next[key]
      return next
    })
    void save(key, value)
  }
  const fields = visibleKeys.map(key => {
    if (key === 'mediaSizing') return imageSizing ? renderSizing() : renderVideoSizing()
    const field = spec[key]
    const value = draftValues[key] ?? optionValue(field, saved[key])
    const label = optionLabel(field, key, tMedia)
    let input
    if (field.type === 'boolean') input = h('input', { type: 'checkbox', checked: Boolean(value), disabled: locked || saving,
      onChange: event => void save(key, event.target.checked) })
    else if (Array.isArray(field.choices) && field.choices.length) input = h('select', { value: String(value), disabled: locked || saving,
      onChange: event => void save(key, field.type === 'number' ? Number(event.target.value) : event.target.value) },
      field.choices.map(choice => h('option', { key: String(choice), value: String(choice) }, field.labels?.[choice] || String(choice))))
    else if (field.type === 'number' && Number.isFinite(field.min) && Number.isFinite(field.max)) input = h('input', {
      type: 'range', min: field.min, max: field.max, step: field.integer === false ? 0.1 : 1, value: Number(value), disabled: locked || saving,
      'aria-label': label,
      onChange: event => {
        const next = Number(event.currentTarget.value)
        setDraftValues(previous => ({ ...previous, [key]: next }))
      },
      onPointerUp: event => commitRange(key, event), onKeyUp: event => commitRange(key, event),
    })
    else input = h('input', { type: field.type === 'number' ? 'number' : 'text', value: String(value), disabled: locked || saving,
      min: field.min, max: field.max, step: field.integer === false ? 0.1 : 1, 'aria-label': label,
      onChange: event => void save(key, field.type === 'number' ? Number(event.target.value) : event.target.value) })
    return h('label', { key }, h('span', null, label), input)
  })
  const stopInteraction = event => event.stopPropagation()
  return h('span', { className: 'dsh-composer-media-options', ref: panel,
    onPointerDown: stopInteraction, onClick: stopInteraction },
    h('button', { type: 'button', className: 'dsh-composer-media-options-trigger', disabled: locked,
      'aria-label': t('composerMediaMode.options'), 'aria-haspopup': 'dialog', 'aria-expanded': open,
      title: t('composerMediaMode.optionsHint'), onClick: () => setOpen(value => !value) }, summary),
    open && h('div', { className: 'dsh-composer-media-options-panel', role: 'dialog', 'aria-label': t('composerMediaMode.options') }, fields))
}

export function ComposerMediaModelControl({ sessionId, t, tMedia, catalogs, locked, reportFailure }) {
  const root = useRef(null)
  const picker = useRef(null)
  const pickerId = React.useId()
  const [trigger, setTrigger] = useState(null)
  const [open, setOpen] = useState(false)
  const mode = useSyncExternalStore(composerMediaModeStore.subscribe,
    () => composerMediaModeStore.get(sessionId), () => composerMediaModeStore.get(sessionId))
  const snapshot = useCatalog(mode ? catalogs?.[mode] : null)
  const name = activeRow(snapshot)?.model.name || tMedia('media.loading')

  useLayoutEffect(() => {
    const card = root.current?.closest('[data-composer-card]')
    if (!mode || !card) return
    const find = () => {
      setTrigger(card.querySelector('button[style*="--dsh-model-anchor"],button[data-dsh-media-model-control],button[aria-label^="选择模型"]'))
    }
    const observer = typeof MutationObserver === 'undefined' ? null : new MutationObserver(find)
    observer?.observe(card, { childList: true, subtree: true })
    find()
    return () => observer?.disconnect()
  }, [mode, sessionId])

  useLayoutEffect(() => {
    if (!mode || !trigger) return
    const attrs = {
      'data-dsh-media-model-control': mode, title: name, 'aria-label': name,
      'aria-haspopup': 'dialog', 'aria-expanded': String(open), ...(open && { 'aria-controls': pickerId }),
    }
    // Harness can update the underlying chat model while a media mode is active.
    const previous = new Map()
    const sync = () => {
      for (const [key, value] of Object.entries(attrs)) {
        const current = trigger.getAttribute(key)
        if (current === value) continue
        previous.set(key, current)
        trigger.setAttribute(key, value)
      }
    }
    const toggle = event => {
      event.stopPropagation()
      if (!locked && !trigger.disabled) setOpen(value => !value)
    }
    sync()
    const observer = typeof MutationObserver === 'undefined' ? null : new MutationObserver(sync)
    observer?.observe(trigger, { attributes: true, attributeFilter: ['title', 'aria-label'] })
    trigger.addEventListener('click', toggle, true)
    return () => {
      observer?.disconnect()
      trigger.removeEventListener('click', toggle, true)
      for (const [key, value] of previous) {
        if (trigger.getAttribute(key) !== attrs[key]) continue
        if (value === null) trigger.removeAttribute(key)
        else trigger.setAttribute(key, value)
      }
    }
  }, [trigger, mode, name, open, pickerId, locked])

  useEffect(() => {
    if (!open || !trigger) return
    const close = event => {
      if (!trigger.contains(event.target) && !picker.current?.contains(event.target)) setOpen(false)
    }
    trigger.ownerDocument.addEventListener('pointerdown', close, true)
    return () => trigger.ownerDocument.removeEventListener('pointerdown', close, true)
  }, [open, trigger])

  const marker = h('span', { ref: root, className: 'dsh-composer-media-control-anchor', hidden: true })
  if (!mode || !trigger?.parentElement) return marker
  const caption = trigger.querySelector(':scope > span:not([data-dsh-media-model-name])')
  const dismiss = () => {
    setOpen(false)
    trigger.focus({ preventScroll: true })
  }
  return h(React.Fragment, null, marker,
    createPortal(h('span', { className: caption?.className, 'data-dsh-media-model-name': '' }, name), trigger),
    open && createPortal(h('div', {
      ref: picker, id: pickerId, className: 'dsh-composer-media-model-picker', role: 'dialog', 'aria-label': categoryLabel(t, mode),
    }, h(DshMediaModelPicker, { kind: mode, catalogs, t, tMedia, locked, dismiss, reportFailure })), trigger.parentElement))
}

export function ComposerMediaClose({ sessionId, t, locked }) {
  const mode = useSyncExternalStore(composerMediaModeStore.subscribe,
    () => composerMediaModeStore.get(sessionId), () => composerMediaModeStore.get(sessionId))
  if (!mode) return null
  return h('button', {
    type: 'button', className: 'dsh-composer-media-close', disabled: locked,
    'aria-label': t('composerMediaMode.clear'), title: t('composerMediaMode.clear'),
    onClick: () => { if (!locked) composerMediaModeStore.set(sessionId, null) },
  }, '×')
}

export function mountComposerMediaMode(ctx, { sections = [], catalogs, form }) {
  if (!sections.length || !catalogs) return
  const t = ctx.locale.bind('chat-toolbox')
  const tMedia = ctx.locale.bind('chat-toolbox-anything')
  const left = 'conversation.input.left'
  ctx.slots.inject(left, () => ctx.slots.register({
    name: left, id: 'chat-toolbox-composer-media-mode', order: 0, locale: 'chat-toolbox',
    inject: sessionId => ({ sessionId, t, tMedia, sections, catalogs, form }),
  }, ComposerMediaMode))
}
