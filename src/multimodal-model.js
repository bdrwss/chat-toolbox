import React, { useSyncExternalStore, useState } from 'react'
import { scopedForm } from './config/domains.js'
import { useMediaModels, useImageModels, mediaModelValue, imageModelValue, OPEN_MEDIA_MODEL_EVENT } from './anything/lib/client.js'

const h = React.createElement
const NS = 'chat-toolbox'
const MEDIA_NS = 'chat-toolbox-anything'
const OPTION_ID = 'chat-toolbox-multimodal'

const STYLES = `
.dct-mm-switch{display:flex;align-items:center;justify-content:space-between;gap:8px;box-sizing:border-box;width:100%;min-height:34px;padding:0 12px;border:0;border-radius:var(--dsw-radius-md,8px);background:transparent;color:var(--dsw-alias-label-primary,CanvasText);font:inherit;font-size:13px;line-height:20px;text-align:left;cursor:pointer}
.dct-mm-switch:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,color-mix(in srgb,CanvasText 6%,transparent))}
.dct-mm-switch:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:-2px}
.dct-mm-switch:disabled{opacity:.5;cursor:default}
.dct-mm-switch>span{box-sizing:border-box;width:36px;height:20px;flex:none;padding:2px;border-radius:999px;corner-shape:round;background:#b8b8b8}
.dct-mm-switch>span::before{content:'';display:block;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:none;transition:transform 120ms ease}
.dct-mm-switch[aria-checked=true]>span{background:#000}
.dct-mm-switch[aria-checked=true]>span::before{transform:translateX(16px);background:#fff}
.dct-mm-row{display:flex;align-items:center;gap:8px;box-sizing:border-box;width:100%;min-height:34px;padding:0 12px;border:0;border-radius:var(--dsw-radius-md,8px);background:transparent;color:var(--dsw-alias-label-primary,CanvasText);font:inherit;font-size:13px;line-height:20px;text-align:left;cursor:pointer}
.dct-mm-row:hover:not(:disabled),.dct-mm-row:focus-visible{background:var(--dsw-alias-interactive-bg-hover,color-mix(in srgb,CanvasText 6%,transparent))}
.dct-mm-row:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:-2px}
.dct-mm-label{flex:none;color:var(--dsw-alias-label-secondary,GrayText)}
.dct-mm-value{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:right}
.dct-mm-chevron{flex:none;width:14px;height:14px;color:var(--dsw-alias-label-tertiary,GrayText)}
@media (prefers-reduced-motion:reduce){.dct-mm-switch>span::before{transition:none}}
`

function Chevron() {
  return h('svg', { viewBox: '0 0 16 16', width: 14, height: 14, fill: 'none', 'aria-hidden': true, className: 'dct-mm-chevron' },
    h('path', { d: 'm6 3 5 5-5 5', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' }))
}

export function setMultimodalEnabled(form, value) {
  return form.mutate([{ op: 'set', path: ['multimodalMenuEnabled'], value: !!value }])
}

export function MultimodalSwitch({ form, t, tMedia, sections }) {
  const state = useSyncExternalStore(form.subscribe, form.getSnapshot, form.getSnapshot)
  const [pending, setPending] = useState(false)
  const enabled = state.value?.multimodalMenuEnabled === true
  const writable = !!state.value && state.writable !== false && state.status !== 'loading'
  const media = useMediaModels(tMedia)
  const imageStore = useImageModels(tMedia)
  const valueFor = (kind) => kind === 'image'
    ? imageModelValue(imageStore.store, tMedia) : mediaModelValue(kind, media, tMedia)

  const toggle = async () => {
    if (!writable || pending) return
    setPending(true)
    try {
      await setMultimodalEnabled(form, !enabled)
    } finally {
      setPending(false)
    }
  }
  const open = (kind) => {
    if (typeof window === 'undefined' || typeof window.CustomEvent !== 'function') return
    window.dispatchEvent(new window.CustomEvent(OPEN_MEDIA_MODEL_EVENT, { detail: { kind } }))
  }

  return h(React.Fragment, null,
    h('style', null, STYLES),
    h('button', {
      type: 'button', role: 'switch', className: 'dct-mm-switch', 'aria-checked': enabled,
      'data-model-menu-multimodal': '', disabled: !writable || pending,
      'aria-label': t('multimodalMenuEnabled'), title: t('multimodalMenuEnabledHint'), onClick: toggle
    }, t('multimodalMenuEnabled'), h('span', { 'aria-hidden': true })),
    enabled ? sections.map((kind) => h('button', {
      key: kind, type: 'button', role: 'menuitem', className: 'dct-mm-row',
      'data-model-menu-media': kind, 'aria-label': tMedia(`media.category.${kind}`),
      onClick: () => open(kind)
    },
      h('span', { className: 'dct-mm-label' }, tMedia(`media.category.${kind}`)),
      h('span', { className: 'dct-mm-value' }, valueFor(kind)),
      h(Chevron))) : null)
}

export function mountMultimodalModelMenu(ctx, { sections = [] } = {}) {
  const form = scopedForm(ctx.configForms?.get?.(NS), 'tools')
  if (!form || !sections.length) return
  const options = 'conversation.input.model.options'
  ctx.slots.inject(options, () => ctx.slots.register({
    name: options, id: OPTION_ID, priority: -1, order: 10, locale: NS,
    inject: () => ({ form, t: ctx.locale.bind(NS), tMedia: ctx.locale.bind(MEDIA_NS), sections }),
  }, MultimodalSwitch))
}
