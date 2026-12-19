import React, { useSyncExternalStore, useRef, useState } from 'react'
import { ChevronIcon, ModelMenuBack } from './shared/settings-ui.js'
import { scopedForm } from './config/domains.js'
import { useMediaModels, useImageModels, mediaModelValue, imageModelValue, OPEN_MEDIA_MODEL_EVENT } from './anything/lib/client.js'

const h = React.createElement
const NS = 'chat-toolbox'
const MEDIA_NS = 'chat-toolbox-anything'
const OPTION_ID = 'chat-toolbox-multimodal'

export function setMultimodalEnabled(form, value) {
  return form.mutate([{ op: 'set', path: ['multimodalMenuEnabled'], value: !!value }])
}

export function MultimodalSummary({ form, t, tMedia, sections, locked, openPane }) {
  const state = useSyncExternalStore(form.subscribe, form.getSnapshot, form.getSnapshot)
  const value = state.status === 'error' ? t('unavailable') : !state.value ? t('loading') : state.value.multimodalMenuEnabled === true
    ? sections.map(kind => tMedia('media.category.' + kind)).join(' / ') : t('menu.hidden')
  const title = t('multimodalMenuEnabled')
  return h('button', {
    type: 'button', role: 'menuitem', className: 'dct-menu-row', disabled: locked,
    'data-model-menu-pane': OPTION_ID, title: value,
    onClick: () => openPane({ key: OPTION_ID, title }),
  }, h('span', null, title), h('span', { className: 'dct-menu-value' }, value), h(ChevronIcon))
}

function MediaRows({ tMedia, sections, dismiss, locked, reportFailure, t }) {
  const media = useMediaModels(tMedia)
  const image = useImageModels(tMedia)
  const open = kind => {
    // Close the host menu first so the modal returns focus to a live trigger.
    dismiss()
    const event = new CustomEvent(OPEN_MEDIA_MODEL_EVENT, { detail: { kind }, cancelable: true })
    if (window.dispatchEvent(event)) reportFailure?.(t('unavailable'))
  }
  return sections.map(kind => {
    const source = kind === 'image' ? image : media
    const value = source.error ? t('unavailable') : !source.loaded ? t('loading')
      : kind === 'image' ? imageModelValue(image.store, tMedia) : mediaModelValue(kind, media, tMedia)
    return h('button', {
      key: kind, type: 'button', role: 'menuitem', className: 'dct-menu-row', disabled: locked,
      'data-model-menu-media': kind, title: value, onClick: () => open(kind),
    }, h('span', null, tMedia('media.category.' + kind)), h('span', { className: 'dct-menu-value' }, value), h(ChevronIcon))
  })
}

export function MultimodalSwitch({ form, t, locked, ...props }) {
  const state = useSyncExternalStore(form.subscribe, form.getSnapshot, form.getSnapshot)
  const [save, setSave] = useState(null)
  const control = useRef(null)
  const saving = useRef(false)
  const enabled = state.value?.multimodalMenuEnabled === true
  const writable = !!state.value && state.writable !== false && state.status !== 'loading' && state.status !== 'error'
  const pending = save?.status === 'saving'
  const status = pending || save?.checked === enabled ? save.status : ''
  const disabled = locked || !writable
  const toggle = async () => {
    if (disabled || saving.current) return
    saving.current = true
    const button = control.current
    setSave({ status: 'saving' })
    let ok = false
    try { ok = await setMultimodalEnabled(form, !enabled) === true } catch { /* show a localized error */ }
    saving.current = false
    setSave({ status: ok ? 'updated' : 'saveFailed', checked: ok ? !enabled : enabled })
    if (!ok && button && !button.isConnected) props.reportFailure?.(t('saveFailed'))
  }
  return h(React.Fragment, null,
    h(ModelMenuBack, { label: t('menu.back'), title: t('multimodalMenuEnabled') }),
    h('button', { ref: control, type: 'button', role: 'switch', 'aria-checked': enabled,
      'aria-disabled': disabled || pending, 'aria-busy': pending, className: 'dct-menu-row',
      'data-model-menu-multimodal': '', disabled, title: t('multimodalMenuEnabledHint'), onClick: toggle,
    }, t('menu.showMedia'), h('span', { className: 'dct-menu-track', 'aria-hidden': true })),
    h('p', { className: 'dct-menu-hint' }, t('menu.mediaHint')),
    !writable && h('p', { className: 'dct-menu-hint', role: 'status' },
      t(state.status === 'loading' ? 'loading' : state.status === 'error' ? 'unavailable' : 'readOnly')),
    writable && status && h('p', { className: 'dct-menu-hint', role: status === 'saveFailed' ? 'alert' : 'status' }, t(status)),
    writable && status === 'saveFailed' && h('button', { type: 'button', role: 'menuitem', disabled,
      className: 'dct-menu-row', onClick: () => { control.current?.focus(); return toggle() } }, t('switchRetry')),
    enabled && h(MediaRows, { ...props, t, locked: disabled || pending }))
}

export function mountMultimodalModelMenu(ctx, { sections = [] } = {}) {
  const form = scopedForm(ctx.configForms?.get?.(NS), 'tools')
  if (!form || !sections.length) return
  const inject = () => ({ form, t: ctx.locale.bind(NS), tMedia: ctx.locale.bind(MEDIA_NS), sections })
  const options = 'conversation.input.model.options'
  ctx.slots.inject(options, () => ctx.slots.register({
    name: options, id: OPTION_ID, priority: -1, order: 10, locale: NS, inject,
  }, MultimodalSummary))
  const pane = 'conversation.input.model.pane'
  ctx.slots.inject(pane, () => ctx.slots.register({
    name: pane, key: OPTION_ID, locale: NS, inject,
  }, MultimodalSwitch))
}
