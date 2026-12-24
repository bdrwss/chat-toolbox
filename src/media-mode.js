import React, { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { mediaModelKey, mediaModels, mediaParameterSpec, mediaParameterSummary, mediaParameterValue, mediaRequestOptions } from './media-models.js'
import { remoteValueOf } from './shared/utils.js'

export { mediaModels, mediaOutputKind, isMediaGenerationModel, mediaParameterSpec, mediaParameterValue, mediaParameterSummary } from './media-models.js'

const h = React.createElement
const NS = 'chat-toolbox'
const EMPTY = Object.freeze({ groups: [], current: null, status: 'idle' })
function emptySubscribe() { return () => {} }
const MEDIA_RANGE_THUMB = `
  appearance:none;box-sizing:border-box;width:16px;height:24px;border:1px solid var(--dsw-alias-border-l3,GrayText);
  border-radius:6px;box-shadow:0 1px 4px color-mix(in srgb,CanvasText 18%,transparent);
  background:linear-gradient(GrayText,GrayText) 5px center/1px 8px no-repeat,
             linear-gradient(GrayText,GrayText) 9px center/1px 8px no-repeat,var(--dsw-alias-switch-thumb,Canvas);`
export const MEDIA_MODE_STYLES = `
.dct-media{position:relative;display:inline-flex;align-items:center;gap:6px;min-width:0;color:var(--dsw-alias-label-primary,CanvasText);font-size:13px;line-height:20px}
.dct-media button{font:inherit;cursor:pointer}.dct-media button:disabled{opacity:.5;cursor:default}
.dct-media button:focus-visible,.dct-media input:focus-visible{outline:2px solid var(--dsw-focus-ring-color,Highlight);outline-offset:-2px}
.dct-media button:is(.dct-media-more,.dct-media-close,.dct-media-options-trigger):focus-visible{outline:none;box-shadow:0 0 0 2px var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,Highlight))}
.dct-media-more,.dct-media-close,.dct-media-options-trigger{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;border:0;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--dsw-alias-label-secondary,GrayText)}
.dct-media-more{width:32px;height:32px;padding:0;font-size:17px;letter-spacing:1px}.dct-media-close{width:22px;height:22px;padding:0;font-size:16px}
.dct-media-chip{display:inline-flex;align-items:center;gap:2px;padding:2px 3px 2px 9px;border-radius:var(--dsw-radius-sm,6px);background:var(--dsw-alias-interactive-bg-hover,#8881);white-space:nowrap}
.dct-media-options-trigger{gap:5px;max-width:180px;min-height:28px;padding:3px 7px;font-size:12px;white-space:nowrap}
.dct-media-options-trigger>span{overflow:hidden;text-overflow:ellipsis}.dct-media-options-trigger svg{flex:none}
.dct-media-popup{position:absolute;z-index:1100;inset-block-end:calc(100% + 8px);display:flex;flex-direction:column;box-sizing:border-box;max-height:min(360px,calc(100dvh - 96px));padding:4px;border:0;border-radius:var(--dsw-radius-lg,12px);outline:none;background:transparent;box-shadow:var(--dsw-elevation-prominent,0 8px 26px #0002);color:var(--dsw-alias-label-primary,CanvasText);isolation:isolate;overflow:hidden;--dsw-elevation-stroke-color:var(--dsw-alias-border-l1,#8884);--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2,#8885);--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2,#8887)}
.dct-media-popup::before{content:'';position:absolute;inset:0;z-index:-1;border-radius:inherit;background:var(--dsw-menu-surface-fill,var(--dsw-alias-bg-layer-2,Canvas));backdrop-filter:var(--dsw-menu-backdrop-filter,none);pointer-events:none}
.dct-media-menu{inset-inline-start:0;width:max-content;min-width:min(144px,calc(100vw - 24px));max-width:min(360px,calc(100vw - 24px))}
.dct-media-params{inset-inline-start:0;width:min(306px,calc(100vw - 24px));overflow-y:auto}
.dct-media-menu-item{display:flex;align-items:center;gap:6px;box-sizing:border-box;width:100%;min-height:34px;padding:6px 8px;border:0;border-radius:var(--dsw-radius-md,8px);outline:none;background:transparent;color:var(--dsw-alias-label-primary,CanvasText);font-size:13px;line-height:20px;text-align:left}
.dct-media-menu-item:focus-visible:not(:disabled){outline:none;background:var(--dsw-alias-interactive-bg-hover,#8882)}
.dct-media-menu-item:disabled{opacity:.4;cursor:not-allowed}
.dct-media-section{flex:none;padding:4px 7px 2px;color:var(--dsw-alias-label-tertiary,GrayText);font-size:11px;line-height:16px;font-weight:500}
.dct-media-ratio-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;padding:4px 2px 2px}
.dct-media-ratio{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:54px;padding:5px 2px;border:1px solid transparent;border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-bg-module-platform,#8881);color:inherit;font-size:11px;line-height:16px}
.dct-media-ratio[aria-pressed=true]{border-color:var(--dsw-alias-state-business-primary,#4074f0);color:var(--dsw-alias-state-business-primary,#4074f0);background:color-mix(in srgb,var(--dsw-alias-state-business-primary,#4074f0) 9%,transparent)}
.dct-media-ratio-icon{display:block;box-sizing:border-box;border:1.5px solid currentColor;border-radius:2px}
.dct-media-field{display:flex;align-items:center;justify-content:space-between;gap:12px;box-sizing:border-box;min-height:34px;margin:3px 0 0;padding:3px 7px;border-radius:var(--dsw-radius-md,8px);font-size:13px;line-height:20px}
.dct-media-field select{max-width:180px;height:28px;padding:0 20px 0 8px;border:0;border-radius:var(--dsw-radius-sm,6px);appearance:none;background-color:transparent;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12' fill='none'%3E%3Cpath d='M3 4.5L6 7.5L9 4.5' stroke='%2381858C' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 4px center;background-size:12px;color:var(--dsw-alias-label-secondary,GrayText);font:inherit;font-size:13px;line-height:20px}
.dct-media-field select:focus-visible{outline:2px solid var(--dsw-focus-ring-color,Highlight);outline-offset:-2px}
.dct-media-field input:not([type=range]){box-sizing:border-box;min-width:0;max-width:180px;height:28px;padding:3px 7px;border:0;border-radius:var(--dsw-radius-sm,6px);outline:none;background:var(--dsw-alias-interactive-bg-hover,#8881);color:var(--dsw-alias-label-primary,CanvasText);font:inherit;font-size:13px;line-height:20px}
.dct-media-field input:not([type=range]):focus-visible{outline:2px solid var(--dsw-focus-ring-color,Highlight);outline-offset:-2px}
.dct-media-segment{display:flex;flex:0 1 190px;gap:2px;padding:2px;border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-interactive-bg-hover,#8881)}
.dct-media-segment button{flex:1;min-height:26px;padding:3px 8px;border:0;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px;white-space:nowrap}
.dct-media-segment button[aria-checked=true]{background:var(--dsw-alias-bg-layer-2,Canvas);box-shadow:var(--dsw-elevation-soft,0 1px 3px #0002);color:var(--dsw-alias-label-primary,CanvasText)}
.dct-media-range{display:grid;grid-template-columns:1fr auto;align-items:center;gap:3px 10px;flex:1}.dct-media-range-control{position:relative;display:grid;grid-column:1/-1;align-items:center;height:34px;direction:ltr}
.dct-media-range-track{position:absolute;inset-inline:0;height:20px;border-radius:6px;background:var(--dsw-alias-brand-primary,Highlight);pointer-events:none}
.dct-media-range input[type=range]{appearance:none;position:relative;width:100%;height:100%;padding:0;margin:0;border:0;background:transparent;cursor:grab;touch-action:pan-y}
.dct-media-range input[type=range]::-webkit-slider-thumb{${MEDIA_RANGE_THUMB}}
.dct-media-range input[type=range]::-moz-range-thumb{${MEDIA_RANGE_THUMB}}
.dct-media-range input[type=range]:active{cursor:grabbing}.dct-media-range-control:has(input:disabled){opacity:.62}.dct-media-range input[type=range]:disabled{cursor:default}
.dct-media-range-labels{display:flex;justify-content:space-between;grid-column:1/-1;color:var(--dsw-alias-label-tertiary,GrayText);font-size:10px;line-height:16px}
button[data-dct-media-model]>span:not([data-dct-media-model-name]){display:none}
button[data-dct-media-model]>span[data-dct-media-model-name]{order:-1}
/* Media mode swallows the official open state, mirror its chevronOpen rotation via aria-expanded.
   last-of-type: the injected name span sits after the chevron, so last-child never matches. */
button[data-dct-media-model][aria-expanded="true"]>svg:last-of-type{transform:rotate(180deg)}
.dct-media-model-popup{inset-inline-end:0;width:fit-content;min-width:min(240px,calc(100vw - 24px));max-width:min(420px,calc(100vw - 24px))}
.dct-media-picker{display:flex;flex-direction:column;min-height:0}
.dct-media-search-row{position:relative;flex:none;margin:2px 0 3px}
.dct-media-search{box-sizing:border-box;width:100%;height:auto;padding:5px 7px;border:0;border-radius:var(--dsw-radius-md,8px);outline:none;background:transparent;color:inherit;font:inherit;font-size:12px;line-height:normal}
.dct-media-search.has-query{padding-right:34px}.dct-media-search::placeholder{color:var(--dsw-alias-label-caption,GrayText)}
.dct-media-search-clear{position:absolute;top:50%;right:4px;transform:translateY(-50%);display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border:0;border-radius:50%;background:transparent;color:var(--dsw-alias-label-secondary,GrayText)}
.dct-media button.dct-media-search-clear:focus-visible{outline:none;background:var(--dsw-alias-interactive-bg-hover,#8882)}
.dct-media-provider{position:sticky;top:0;z-index:1;padding:4px 7px 2px;border-radius:var(--dsw-radius-md,8px);background:transparent;color:var(--dsw-alias-label-tertiary,GrayText);font-size:11px;line-height:16px;font-weight:500}
.dct-media-provider[data-stuck]{background:var(--dsw-alias-menu-group-header-fill,var(--dsw-alias-bg-layer-2,Canvas))}
.dct-media-model-list{min-height:0;max-height:300px;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain}
.dct-media-model-row{display:flex;align-items:center;gap:6px;box-sizing:border-box;width:auto;min-width:100%;min-height:34px;padding:5px 7px;border:0;border-radius:var(--dsw-radius-md,8px);outline:none;background:transparent;color:inherit;font-size:13px;line-height:18px;font-weight:400;text-align:left}
.dct-media-model-row>span:first-child{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dct-media-model-row:focus-visible:not(:disabled){outline:none;background:var(--dsw-alias-interactive-bg-hover,#8882)}
.dct-media-model-row[aria-checked=true]{background:transparent;color:var(--dsw-alias-label-primary,CanvasText)}
.dct-media-model-check{display:grid;place-items:center;flex:0 0 14px;width:14px;height:14px;color:var(--dsw-alias-label-primary,CanvasText)}
.dct-media-status{padding:8px;color:var(--dsw-alias-label-tertiary,GrayText);font-size:12px;line-height:18px}
.dct-media-error{display:flex;align-items:flex-start;justify-content:space-between;gap:6px;flex:none;margin-bottom:3px;padding:6px 7px;border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-interactive-bg-hover-danger,#8881);color:var(--dsw-alias-state-error-primary,Firebrick);font-size:11px;line-height:16px}
.dct-media-retry{flex:none;padding:0;border:0;background:transparent;color:inherit;font:inherit;font-weight:600}
/* The model popup portals outside .dct-media, so the scoped button hover/active rules above never reach it. */
.dct-media-model-popup .dct-media-model-row{cursor:pointer}
.dct-media-model-popup .dct-media-model-row:disabled{opacity:.5;cursor:not-allowed}
@media(hover:hover) and (pointer:fine){.dct-media-model-popup .dct-media-model-row:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,#8882);color:var(--dsw-alias-label-primary,CanvasText)}}
.dct-media-model-popup .dct-media-model-row:active:not(:disabled){background:var(--dsw-alias-interactive-bg-hover-solid,#8883)}
@media(hover:hover) and (pointer:fine){.dct-media button:hover:not(:disabled):not([aria-checked=true]){background:var(--dsw-alias-interactive-bg-hover,#8882);color:var(--dsw-alias-label-primary,CanvasText)}.dct-media-ratio[aria-pressed=true]:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-state-business-primary,#4074f0) 14%,transparent)}}
.dct-media button:active:not(:disabled){background:var(--dsw-alias-interactive-bg-hover-solid,#8883)}
@media(pointer:coarse){.dct-media-more{width:40px;height:40px}.dct-media-close{width:32px;height:32px}.dct-media-options-trigger,.dct-media-menu-item,.dct-media-model-row{min-height:40px}.dct-media-search{font-size:16px}.dct-media-range-control{height:44px}}
@media(forced-colors:active){.dct-media-popup{border:1px solid CanvasText}.dct-media-popup::before{background:Canvas;backdrop-filter:none}.dct-media-ratio[aria-pressed=true],.dct-media-segment button[aria-checked=true]{border:1px solid Highlight}.dct-media-range-track{display:none}.dct-media-range input[type=range]{appearance:auto}}
`

function ratioIcon(value) {
  if (value === 'auto') return { width: 18, height: 16 }
  const match = /^(\d+):(\d+)$/.exec(value)
  if (!match) return { width: 16, height: 16 }
  const ratio = Number(match[1]) / Number(match[2])
  return ratio >= 1
    ? { width: Math.round(Math.min(22, 16 * ratio)), height: 14 }
    : { width: 14, height: Math.round(Math.min(20, 14 / ratio)) }
}

function OptionsIcon() {
  return h('svg', { viewBox: '0 0 16 16', width: 14, height: 14, fill: 'none', 'aria-hidden': true },
    h('path', { d: 'M3 2v12M8 2v12M13 2v12M1 5h4M6 10h4M11 6h4', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round' }))
}

function CheckIcon() {
  return h('svg', { viewBox: '0 0 16 16', width: 14, height: 14, fill: 'none', 'aria-hidden': true },
    h('path', { d: 'm3.5 8.5 3 3 6-7', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' }))
}

function MediaParameterField({ field, current, onChange, t, locked }) {
  const label = field.labelKey ? t(field.labelKey) : field.label
  const update = value => onChange(field.key, value)
  if (field.kind === 'ratio') {
    return h('div', null,
      h('div', { className: 'dct-media-section' }, label),
      h('div', { className: 'dct-media-ratio-grid', role: 'group', 'aria-label': label },
        field.choices.map(choice => h('button', { key: String(choice.value), type: 'button', className: 'dct-media-ratio',
          'aria-pressed': Object.is(current, choice.value), disabled: locked, onClick: () => update(choice.value) },
          h('span', { className: 'dct-media-ratio-icon', style: ratioIcon(String(choice.value)), 'aria-hidden': true }), choice.label))))
  }
  if (field.kind === 'segment') {
    return h('div', { className: 'dct-media-field' }, h('span', null, label),
      h('span', { className: 'dct-media-segment', role: 'radiogroup', 'aria-label': label },
        field.choices.map(choice => h('button', { key: String(choice.value), type: 'button', role: 'radio',
          'aria-checked': Object.is(current, choice.value), disabled: locked, onClick: () => update(choice.value) }, choice.label))))
  }
  if (field.kind === 'select') {
    const selected = field.choices.findIndex(choice => Object.is(choice.value, current))
    return h('label', { className: 'dct-media-field' }, h('span', null, label),
      h('select', { value: selected < 0 ? '' : String(selected), disabled: locked,
        onChange: event => update(event.target.value === '' ? undefined : field.choices[Number(event.target.value)]?.value) },
        h('option', { value: '', disabled: true }, t('media.unset')),
        field.choices.map((choice, index) => h('option', { key: String(choice.value), value: String(index) }, choice.label))))
  }
  if (field.kind === 'range' && mediaParameterValue(field, {}) !== undefined) {
    return h('label', { className: 'dct-media-field' }, h('span', null, label),
      h('span', { className: 'dct-media-range' },
        h('span', { role: 'status' }, `${current}${field.unit}`),
        h('span', { className: 'dct-media-range-control' },
          h('span', { className: 'dct-media-range-track', 'aria-hidden': true }),
          h('input', { type: 'range', min: field.min, max: field.max, step: field.step, value: current, disabled: locked,
            'aria-label': label, 'aria-valuetext': `${current}${field.unit}`,
            onChange: event => update(Number(event.target.value)) })),
        h('span', { className: 'dct-media-range-labels', 'aria-hidden': true },
          h('span', null, `${field.min}${field.unit}`), h('span', null, `${field.max}${field.unit}`))))
  }
  const numeric = field.kind === 'number' || field.kind === 'range'
  return h('label', { className: 'dct-media-field' }, h('span', null, label),
    h('input', { type: numeric ? 'number' : 'text', value: current ?? '', disabled: locked,
      min: field.min, max: field.max, step: numeric ? field.step : undefined,
      placeholder: field.placeholder || t('media.unset'),
      onChange: event => update(event.target.value === '' ? undefined : numeric ? Number(event.target.value) : event.target.value) }))
}

function MediaOptions({ fields, values, options, open, setOpen, onChange, t, locked }) {
  return h(React.Fragment, null,
    h('button', { ref: options, type: 'button', className: 'dct-media-options-trigger', disabled: locked,
      'aria-label': t('media.options'), title: t('media.optionsHint'), 'aria-haspopup': 'dialog', 'aria-expanded': open === 'params',
      onClick: () => setOpen(value => value === 'params' ? null : 'params') },
      h(OptionsIcon), h('span', null, mediaParameterSummary(fields, values, t('media.unset')))),
    open === 'params' && h('span', { className: 'dct-media-popup dct-media-params', role: 'dialog', 'aria-label': t('media.options') },
      fields.map(field => h(MediaParameterField, { key: field.key, field, current: mediaParameterValue(field, values), onChange, t, locked }))))
}

function useDirectory(directory) {
  const store = directory?.store
  return useSyncExternalStore(store?.subscribe || emptySubscribe, store?.getSnapshot || (() => EMPTY), store?.getSnapshot || (() => EMPTY))
}

const generationErrors = {
  'media-payment': 'credit', 'media-auth': 'auth', 'media-model': 'unavailable', 'media-options': 'invalidOptions',
  'media-rejected': 'rejected', 'media-output': 'output', 'no-workspace': 'output', 'media-busy': 'busy',
  'media-invalid': 'invalidFile', 'media-prompt': 'prompt', disabled: 'unavailable', forbidden: 'unavailable',
}

function sameMediaClaim(left, right) {
  return left === right || Boolean(left && right && left.name === right.name
    && left.token === right.token)
}

function releaseMode(input, scope, claim) {
  const state = input?.state.getSnapshot()
  if (!claim || state?.phase !== 'claimed' || (state.claim !== undefined && !sameMediaClaim(state.claim, claim))) return
  // The native editor counts the leading command chip as a single character.
  const end = claim.addedSpace === false ? 1 : state.draft.startsWith(claim.token) ? 2 : 1
  return scope.bail(scope, 'slash/input-consume-token', {
    guard: { kind: 'span', span: { start: 0, end, draftRev: state.draftRev } },
  })
}

export function ComposerMediaMode({ sessionId, directory, sections, t, locked, loadModels, input, scope, generate, preview }) {
  const root = useRef(null), more = useRef(null), options = useRef(null), menu = useRef(null)
  const recovering = useRef(false)
  const [claim, setClaim] = useState(null)
  const current = useRef(null)
  const state = useSyncExternalStore(input?.state.subscribe ?? emptySubscribe, input?.state.getSnapshot ?? (() => EMPTY))
  const mode = claim && sections.includes(claim.mediaKind) ? claim.mediaKind : null
  const generating = mode && state.phase === 'submitting'
  locked = locked || !input?.beginCommand || !scope?.bail || (mode ? generating : state.phase !== 'plain')
  const [open, setOpen] = useState(null)
  const [selections, setSelections] = useState({})
  const [parameterState, setParameterState] = useState({ key: null, values: {} })
  const snapshot = useDirectory(directory)
  const fallback = mediaModels(snapshot, mode || 'image')
  const [discovery, setDiscovery] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const providerKey = `${snapshot.status}:${(snapshot.groups ?? []).map(group => group.id).join('\0')}`
  useEffect(() => {
    setDiscovery(null)
    if (!mode || typeof loadModels !== 'function') return
    const controller = new AbortController()
    setDiscovery({ mode, loading: true })
    loadModels(mode, controller.signal).then(value => {
      if (!controller.signal.aborted) setDiscovery({ mode, value, loading: false })
    }).catch(() => {
      if (!controller.signal.aborted) setDiscovery({ mode, failed: true, loading: false })
    })
    return () => controller.abort()
  }, [mode, loadModels, attempt, providerKey])
  const discovered = discovery?.mode === mode && discovery.value?.scope === 'all'
  const catalog = discovered ? discovery.value : fallback
  const selected = mode && selections[mode] ? catalog.models.find(model => mediaModelKey(model) === selections[mode])
    : mode ? catalog.models[0] : undefined
  const spec = mediaParameterSpec(mode || 'image', selected)
  const selectionKey = selected ? mediaModelKey(selected) : null
  const parameterValues = parameterState.key === selectionKey ? parameterState.values : {}
  useLayoutEffect(() => { setParameterState({ key: selectionKey, values: {} }) }, [selectionKey])

  useLayoutEffect(() => {
    current.current = mode ? { phase: state.phase, claim, selected, spec, parameterValues, ready: !loadModels || discovered } : null
    return () => { current.current = null }
  })
  useLayoutEffect(() => () => { releaseMode(input, scope, claim) }, [input, scope, claim, mode])
  useEffect(() => {
    if (claim && state.phase === 'plain' && state.claim === undefined) setClaim(null)
  }, [claim, state.phase, state.claim])
  useEffect(() => { setOpen(null) }, [sessionId, mode])
  useEffect(() => {
    if (!open) return
    const owner = root.current?.ownerDocument || globalThis.document
    if (!owner) return
    const pointer = event => { if (!root.current?.contains(event.target)) setOpen(null) }
    const key = event => {
      if (event.key !== 'Escape') return
      event.preventDefault(); event.stopPropagation()
      const trigger = (open === 'more' ? more : options).current
      setOpen(null); trigger?.focus()
    }
    owner.addEventListener('pointerdown', pointer, true)
    owner.addEventListener('keydown', key, true)
    return () => { owner.removeEventListener('pointerdown', pointer, true); owner.removeEventListener('keydown', key, true) }
  }, [open])
  useEffect(() => {
    if (open === 'more') menu.current?.querySelector('button:not(:disabled)')?.focus()
  }, [open])

  const createCommand = (kind, before = input.state.getSnapshot()) => {
    const error = key => ({ kind: 'error', text: t('media.' + key) })
    const name = `dct-${kind}`
    const command = {
      name, token: `/${name} `, mediaKind: kind, addedSpace: !before.draft.startsWith(' '), hint: t('media.hint'),
      async submit(args) {
        const live = current.current
        const draft = input.state.getSnapshot()
        if (!['claimed', 'submitting'].includes(live?.phase)
          || live.claim !== command
          || (draft.claim !== undefined && !sameMediaClaim(draft.claim, command))
          || !live.ready || !live.selected?.providerId) {
          return error('unavailable')
        }
        if (!args.trim() || args.length > 32000) return error('prompt')
        if (draft.attachmentIds?.length || draft.occurrences?.length) return error('textOnly')
        const values = mediaRequestOptions(live.spec.fields, live.parameterValues)
        if (!values) return error('invalidOptions')
        let result
        try {
          const response = await generate({ sessionId, kind, providerId: live.selected.providerId,
            modelId: live.selected.id, prompt: args, options: values })
          result = remoteValueOf(response)
          if (!result?.path) throw response?.error
        } catch (cause) {
          const code = String(cause?.code ?? '').replace(/^chatToolbox\//, '')
          return error(generationErrors[code] ?? 'failed')
        }
        try { if (sameMediaClaim(current.current?.claim, command)) preview?.(result.path) } catch { /* The saved file remains available. */ }
        return { kind: 'success', text: t('media.saved', { path: result.path }) }
      },
    }
    return command
  }

  // A hot refresh can leave the native input claiming the old command while this
  // component has lost its local closure. Reclaim the same token and preserve its
  // prompt so the current model controls become usable again.
  useEffect(() => {
    const stale = state.claim
    const staleKind = sections.find(value => stale?.name === `dct-${value}` && stale?.token === `/dct-${value} `)
    if (recovering.current || state.phase !== 'claimed' || !staleKind
      || sameMediaClaim(stale, claim)) return
    const command = createCommand(staleKind)
    recovering.current = true
    if (!releaseMode(input, scope, stale)) {
      recovering.current = false
      return
    }
    setClaim(null)
    queueMicrotask(() => {
      const live = input.state.getSnapshot()
      if (live.phase !== 'plain' || !input.beginCommand(command, { start: 0, end: 0, draftRev: live.draftRev })) {
        recovering.current = false
        return
      }
      setClaim(command)
      recovering.current = false
      queueMicrotask(() => input.focus())
    })
  }, [state.phase, state.claim, sections, input, scope, claim])

  useEffect(() => {
    if (recovering.current || state.phase !== 'plain' || claim || typeof state.draft !== 'string') return
    const kind = sections.find(value => state.draft.startsWith(`/${`dct-${value}`} `) || state.draft === `/${`dct-${value}`}`)
    if (!kind) return
    const name = `dct-${kind}`
    const token = `/${name} `
    const hasSpace = state.draft.startsWith(token)
    const command = createCommand(kind, { ...state, draft: '' })
    command.addedSpace = hasSpace
    recovering.current = true
    if (!input.beginCommand(command, { start: 0, end: hasSpace ? token.length : name.length, draftRev: state.draftRev })) {
      recovering.current = false
      return
    }
    setClaim(command)
    recovering.current = false
  }, [state.phase, state.draft, state.draftRev, sections, input, claim])

  const chooseMode = kind => {
    if (locked || !sections.includes(kind)) return
    const before = input.state.getSnapshot()
    if (before.phase !== 'plain') return
    const command = createCommand(kind, before)
    if (!input.beginCommand(command, { start: 0, end: 0, draftRev: before.draftRev })) {
      input.notify('error', t('media.unavailable'))
      return
    }
    setClaim(command); setOpen(null)
    queueMicrotask(() => input.focus())
  }
  const clearMode = () => {
    if (locked) return
    if (!releaseMode(input, scope, claim)) return
    setClaim(null); setOpen(null)
    queueMicrotask(() => more.current?.focus())
  }
  const patchOptions = (key, value) => {
    if (!selectionKey || !spec.fields.some(field => field.key === key)) return
    setParameterState(current => {
      const values = { ...(current.key === selectionKey ? current.values : {}) }
      if (value === undefined) delete values[key]
      else values[key] = value
      return { key: selectionKey, values }
    })
  }
  const menuKey = event => {
    if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return
    event.preventDefault()
    const items = [...(menu.current?.querySelectorAll('button:not(:disabled)') || [])]
    const at = items.indexOf(event.target.ownerDocument?.activeElement || event.target)
    items[(at + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus()
  }

  return h('span', { className: 'dct-media', ref: root, 'data-dct-media-mode': mode || undefined },
    h('style', null, MEDIA_MODE_STYLES),
    !mode ? h('button', {
      ref: more, type: 'button', className: 'dct-media-more', disabled: locked,
      'aria-label': t('media.more'), title: t('media.moreHint'), 'aria-haspopup': 'menu', 'aria-expanded': open === 'more',
      onClick: () => setOpen(value => value === 'more' ? null : 'more'),
    }, '···') : h('span', { className: 'dct-media-chip', role: 'group', 'aria-label': t(`media.${mode}`) },
      h('span', { title: discovered && selected && !spec.fields.length ? t('media.noOptions') : undefined,
        role: generating ? 'status' : undefined }, t(generating ? 'media.generating' : `media.${mode}`)),
      h('button', { type: 'button', className: 'dct-media-close', disabled: locked,
        'aria-label': t(`media.clear${mode === 'image' ? 'Image' : 'Video'}`), title: t(`media.clear${mode === 'image' ? 'Image' : 'Video'}`),
        onClick: clearMode }, '×')),
    open === 'more' && h('span', { className: 'dct-media-popup dct-media-menu', role: 'menu', 'aria-label': t('media.menu'), ref: menu, onKeyDown: menuKey },
      sections.map(kind => h('button', { key: kind, type: 'button', role: 'menuitem', className: 'dct-media-menu-item', disabled: locked,
        onClick: () => chooseMode(kind) }, t(`media.${kind}`)))),
    mode && h(React.Fragment, null,
      spec.fields.length > 0 && h(MediaOptions, { fields: spec.fields, values: parameterValues,
        options, open, setOpen, onChange: patchOptions, t, locked }),
      h(MediaModelControl, { key: `${sessionId}:${mode}`, mode, directory, catalog, selected, t, locked,
        loading: discovery?.mode === mode && discovery.loading,
        failed: discovery?.mode === mode && discovery.failed,
        onRetry: () => setAttempt(value => value + 1),
        onSelect: id => {
          setSelections(current => ({ ...current, [mode]: id }))
          setParameterState({ key: id, values: {} })
        } })))
}

export function MediaModelPicker({ kind, catalog, selected, t, locked, onSelect, loading, failed, onRetry }) {
  const [query, setQuery] = useState('')
  const [stuck, setStuck] = useState(false)
  const search = useRef(null)
  useEffect(() => { search.current?.focus() }, [])
  const needle = query.trim().toLowerCase()
  const groups = (catalog.groups ?? [{ provider: catalog.provider, models: catalog.models }])
    .map(group => ({ ...group, provider: group.provider ?? { id: 'unknown', name: '' }, models: group.models.filter(model => !needle
      || `${group.provider?.name || ''} ${model.name || model.id} ${model.id}`.toLowerCase().includes(needle)) }))
    .filter(group => group.models.length)
  const models = groups.flatMap(group => group.models)
  return h('div', { className: 'dct-media-picker' },
    h('div', { className: 'dct-media-search-row' },
      h('input', { ref: search, className: `dct-media-search${query ? ' has-query' : ''}`, type: 'search', value: query, disabled: locked,
        'aria-label': t('media.search'), placeholder: t('media.search'), onChange: event => setQuery(event.target.value) }),
      query && h('button', { type: 'button', className: 'dct-media-search-clear', disabled: locked,
        'aria-label': t('media.clearSearch'), title: t('media.clearSearch'),
        onClick: () => { setQuery(''); search.current?.focus() } }, '×')),
    failed && h('div', { className: 'dct-media-error', role: 'alert' },
      h('span', null, t('media.loadFailed')),
      h('button', { type: 'button', className: 'dct-media-retry', disabled: locked || loading, onClick: onRetry }, t('media.retry'))),
    loading && h('div', { className: 'dct-media-status', role: 'status' }, t('media.loading')),
    h('div', { className: 'dct-media-model-list', role: 'menu', 'aria-label': t(`media.select${kind === 'image' ? 'Image' : 'Video'}Model`),
      onScroll: event => setStuck(event.currentTarget.scrollTop > 0) },
      groups.map(group => h(React.Fragment, { key: group.provider.id },
        group.provider.name && h('div', { className: 'dct-media-provider', 'data-stuck': stuck || undefined }, group.provider.name),
        group.models.map(model => h('button', { key: mediaModelKey({ ...model, providerId: model.providerId ?? group.provider.id }), type: 'button', role: 'menuitemradio', className: 'dct-media-model-row',
          'aria-checked': mediaModelKey(selected) === mediaModelKey(model), disabled: locked, title: model.name || model.id,
          onClick: () => onSelect(mediaModelKey({ ...model, providerId: model.providerId ?? group.provider.id })) },
          h('span', null, model.name || model.id), mediaModelKey(selected) === mediaModelKey(model) && h('span', { className: 'dct-media-model-check' }, h(CheckIcon)))))),
      !models.length && !failed && !loading && h('div', { className: 'dct-media-status', role: 'status' },
        t(needle ? 'media.noMatches' : `media.empty${kind === 'image' ? 'Image' : 'Video'}`))))
}

export function MediaModelControl({ mode, directory, catalog, selected, t, locked, onSelect, loading, failed, onRetry, standalone = false }) {
  const marker = useRef(null), picker = useRef(null)
  const [trigger, setTrigger] = useState(null)
  const [open, setOpen] = useState(false)
  const id = React.useId()
  const name = selected?.name || selected?.id || '???'

  useLayoutEffect(() => {
    if (!mode || !marker.current) return
    const card = marker.current.closest('[data-composer-card]')
    if (!card) return
    const find = () => setTrigger(card.querySelector('button[style*="--dsh-model-anchor"],button[data-dct-media-model],button[aria-label^="选择模型"],button[aria-label^="Select model"]'))
    const observer = typeof MutationObserver === 'undefined' ? null : new MutationObserver(find)
    observer?.observe(card, { childList: true, subtree: true })
    find()
    return () => { observer?.disconnect(); setTrigger(null) }
  }, [mode])
  useLayoutEffect(() => {
    if (!mode || !trigger) return
    const attrs = {
      'data-dct-media-model': mode, title: name,
      'aria-label': `${t(`media.select${mode === 'image' ? 'Image' : 'Video'}Model`)}: ${name}`,
      'aria-haspopup': 'menu', 'aria-expanded': String(open), ...(open ? { 'aria-controls': id } : {}),
    }
    const keys = ['data-dct-media-model', 'title', 'aria-label', 'aria-haspopup', 'aria-expanded', 'aria-controls']
    const previous = new Map(keys.map(key => [key, trigger.getAttribute(key)]))
    for (const [key, value] of Object.entries(attrs)) trigger.setAttribute(key, value)
    if (!open) trigger.removeAttribute('aria-controls')
    const click = event => {
      event.preventDefault(); event.stopImmediatePropagation()
      if (!locked && !trigger.disabled) setOpen(value => !value)
    }
    trigger.addEventListener('click', click, true)
    return () => {
      trigger.removeEventListener('click', click, true)
      for (const key of keys) {
        const value = previous.get(key)
        if (value === null) trigger.removeAttribute(key)
        else trigger.setAttribute(key, value)
      }
    }
  }, [mode, trigger, name, open, id, locked, t])
  useEffect(() => {
    if (!open) return
    void directory?.load?.().catch(() => {})
    const owner = trigger?.ownerDocument || globalThis.document
    if (!owner) return
    const pointer = event => {
      if (!trigger?.contains(event.target) && !picker.current?.contains(event.target)) setOpen(false)
    }
    const key = event => {
      if (event.key !== 'Escape') return
      event.preventDefault(); event.stopPropagation(); setOpen(false); trigger.focus()
    }
    owner.addEventListener('pointerdown', pointer, true)
    owner.addEventListener('keydown', key, true)
    return () => { owner.removeEventListener('pointerdown', pointer, true); owner.removeEventListener('keydown', key, true) }
  }, [open, trigger, directory])

  if (!mode) return h('span', { ref: marker, hidden: true })
  if ((standalone || !trigger) && typeof globalThis.document !== 'undefined') return h('span', { ref: marker, className: 'dct-media-model-fallback' },
    h('button', { type: 'button', className: 'dct-media-options-trigger', disabled: locked,
      'aria-label': t(`media.select${mode === 'image' ? 'Image' : 'Video'}Model`), 'aria-haspopup': 'menu',
      'aria-expanded': open, onClick: () => setOpen(value => !value) }, name),
    open && h('span', { ref: picker, className: 'dct-media-popup dct-media-model-popup', role: 'dialog',
      'aria-label': t(`media.select${mode === 'image' ? 'Image' : 'Video'}Model`) },
    h(MediaModelPicker, { kind: mode, catalog, selected, t, locked, loading, failed, onRetry,
      onSelect: id => { onSelect(id); setOpen(false) } })))
  if (!trigger) return h('span', { ref: marker, hidden: true })
  return h(React.Fragment, null,
    h('span', { ref: marker, hidden: true }),
    createPortal(h('span', { 'data-dct-media-model-name': '', title: name }, name), trigger),
    open && trigger.parentElement && createPortal(h('div', {
      ref: picker, id, className: 'dct-media-popup dct-media-model-popup', role: 'dialog',
      'aria-label': t(`media.select${mode === 'image' ? 'Image' : 'Video'}Model`),
    }, h(MediaModelPicker, { kind: mode, catalog, selected, t, locked, loading, failed, onRetry,
      onSelect: id => { onSelect(id); setOpen(false); trigger.focus() } })), trigger.parentElement))
}

export function mountMediaMode(ctx, { sections = [] } = {}) {
  if (!sections.length) return
  const t = ctx.locale.bind(NS)
  const controller = new AbortController()
  ctx.effect(() => () => controller.abort(), 'chat-toolbox: media requests')
  const left = 'conversation.input.left'
  ctx.slots.inject(left, () => ctx.slots.register({
    name: left, id: 'chat-toolbox-media-mode', order: 20, locale: NS,
    inject: sessionId => {
      const scope = ctx.sessions.scope?.(sessionId)
      return {
        sessionId, directory: ctx.modelDirectories.directoryFor(sessionId), sections, t, scope,
        input: scope && ctx.conversation.input.for(scope),
        async loadModels(kind, signal) {
          const value = remoteValueOf(await ctx.remote.chatToolbox.mediaModels({ sessionId, kind }, signal))
          if (!value) throw new Error('Media catalog unavailable')
          return value
        },
        generate: request => ctx.remote.chatToolbox.generateMedia(request, controller.signal),
        preview: path => ctx.get('sidebarRight')?.openResource(`dsh-resource://file/session/${encodeURIComponent(sessionId)}/${path.split('/').map(encodeURIComponent).join('/')}`),
      }
    },
  }, ComposerMediaMode))
}
