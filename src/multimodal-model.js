import React, { useSyncExternalStore, useRef, useState } from 'react'
import { ChevronIcon, ModelMenuBack, SettingHint } from './shared/settings-ui.js'
import { scopedForm } from './config/domains.js'
import { useMediaModels, useImageModels, mediaModelValue, imageModelValue, observeMediaSaves } from './anything/lib/client.js'
import { createDshMediaCatalog, DshMediaModelPicker } from './multimodal-media-picker.js'
import { mountComposerMediaMode } from './composer-media-mode.js'

const h = React.createElement
const NS = 'chat-toolbox'
const MEDIA_NS = 'chat-toolbox-anything'
const OPTION_ID = 'chat-toolbox-multimodal'
const paneKey = kind => kind ? OPTION_ID + '-' + kind : OPTION_ID
const canEdit = state => !!state.value && state.writable !== false && state.status !== 'loading' && state.status !== 'error'

export function setMultimodalEnabled(form, value) {
  return form.mutate([{ op: 'set', path: ['multimodalMenuEnabled'], value: !!value }])
}

export function MultimodalSummary({ form, t, tMedia, sections, locked, openPane }) {
  const state = useSyncExternalStore(form.subscribe, form.getSnapshot, form.getSnapshot)
  const enabled = state.value?.multimodalMenuEnabled === true
  if (state.value?.composerMediaModeEnabled === true) return null
  if (enabled && state.value.multimodalMenuInlineEnabled !== false && state.status !== 'error') {
    return state.value.anythingDshProviders === false ? mediaDisabled(t)
      : h(MediaRows, { t, tMedia, sections, openPane, locked: locked || !canEdit(state) })
  }
  const value = state.status === 'error' ? t('unavailable') : !state.value ? t('loading') : enabled
    ? sections.map(kind => tMedia('media.category.' + kind)).join(' / ') : t('menu.hidden')
  const title = t('menu.multimodal')
  return h('button', {
    type: 'button', role: 'menuitem', className: 'dct-menu-row', disabled: locked,
    'data-model-menu-pane': OPTION_ID, title: value,
    onClick: () => openPane({ key: OPTION_ID, title }),
  }, h('span', null, title), h('span', { className: 'dct-menu-value' }, value), h(ChevronIcon))
}

function mediaDisabled(t) {
  return h('p', { className: 'dct-menu-hint', role: 'status' }, t('menu.mediaDisabled'))
}

function MediaRows({ tMedia, sections, open, openPane, locked, t }) {
  const media = useMediaModels(tMedia)
  const image = useImageModels(tMedia)
  return sections.map(kind => {
    const title = tMedia('media.category.' + kind)
    const source = kind === 'image' ? image : media
    const value = source.error ? t('unavailable') : !source.loaded ? t('loading')
      : kind === 'image' ? imageModelValue(image.store, tMedia) : mediaModelValue(kind, media, tMedia)
    return h('button', {
      key: kind, type: 'button', role: 'menuitem', className: 'dct-menu-row', disabled: locked,
      'data-model-menu-media': kind, 'data-model-menu-pane': openPane && paneKey(kind), title: value,
      onClick: () => openPane ? openPane({ key: paneKey(kind), title }) : open(kind),
    }, h('span', null, title), h('span', { className: 'dct-menu-value' }, value), h(ChevronIcon))
  })
}

export function MultimodalSwitch({ form, t, locked, initialKind = null, ...props }) {
  const state = useSyncExternalStore(form.subscribe, form.getSnapshot, form.getSnapshot)
  const [save, setSave] = useState(null)
  const [kind, setKind] = useState(initialKind)
  const control = useRef(null)
  const switchId = React.useId()
  const saving = useRef(false)
  const enabled = state.value?.multimodalMenuEnabled === true
  const reuse = state.value?.anythingDshProviders !== false
  const writable = canEdit(state)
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
  if (enabled && reuse && kind && props.sections.includes(kind)) {
    return h(DshMediaModelPicker, { ...props, key: kind, kind, t, locked: disabled || pending })
  }
  return h(React.Fragment, null,
    h(ModelMenuBack, { label: t('menu.back'), title: t('menu.multimodal') }),
    h('div', { className: 'dct-menu-heading dsh-mr-title-with-hint', role: 'group' },
      h('label', { htmlFor: switchId }, t('multimodalMenuEnabled')),
      h(SettingHint, { text: t('menu.mediaHint') }),
      h('button', { id: switchId, ref: control, type: 'button', role: 'switch', 'aria-checked': enabled,
        'aria-disabled': disabled || pending, 'aria-busy': pending, className: 'dct-menu-row',
        'data-model-menu-multimodal': '', disabled, title: t('multimodalMenuEnabledHint'), onClick: toggle,
      }, h('span', { className: 'dct-menu-track', 'aria-hidden': true }))),
    !writable && h('p', { className: 'dct-menu-hint', role: 'status' },
      t(state.status === 'loading' ? 'loading' : state.status === 'error' ? 'unavailable' : 'readOnly')),
    writable && status && h('p', { className: 'dct-menu-hint', role: status === 'saveFailed' ? 'alert' : 'status' }, t(status)),
    writable && status === 'saveFailed' && h('button', { type: 'button', role: 'menuitem', disabled,
      className: 'dct-menu-row', onClick: () => { control.current?.focus(); return toggle() } }, t('switchRetry')),
    enabled && (reuse ? h(MediaRows, { t, tMedia: props.tMedia, sections: props.sections, open: setKind, locked: disabled || pending })
      : mediaDisabled(t)))
}

export function mountMultimodalModelMenu(ctx, { sections = [] } = {}) {
  const form = scopedForm(ctx.configForms?.get?.(NS), 'tools')
  if (!form || !sections.length) return
  const catalogs = Object.fromEntries(sections.map(kind => [kind, createDshMediaCatalog(kind)]))
  const reset = () => { for (const catalog of Object.values(catalogs)) catalog.reset() }
  ctx.effect(() => {
    const remote = ctx.get('remote')
    const cleanup = [
      observeMediaSaves((kind, config, capabilities) => catalogs[kind]?.saved(config, capabilities)),
      ctx.on('connection/reset', reset),
      ...['llm/adapters-updated', 'llm/models-updated', 'credentials/record-updated', 'credentials/reference-updated']
        .map(name => remote?.$on?.(name, reset)),
      remote?.$on?.('settings/document-updated', ns => { if (ns !== NS) reset() }),
    ]
    return () => {
      for (const off of cleanup) off?.()
      for (const catalog of Object.values(catalogs)) catalog.dispose()
    }
  }, 'chat-toolbox: media catalog lifecycle')
  const inject = () => ({ form, t: ctx.locale.bind(NS), tMedia: ctx.locale.bind(MEDIA_NS), sections, catalogs })
  const options = 'conversation.input.model.options'
  ctx.slots.inject(options, () => ctx.slots.register({
    name: options, id: OPTION_ID, priority: -1, order: 10, locale: NS, inject,
  }, MultimodalSummary))
  const pane = 'conversation.input.model.pane'
  for (const initialKind of [null, ...sections]) {
    ctx.slots.inject(pane, () => ctx.slots.register({
      name: pane, key: paneKey(initialKind), locale: NS, inject: () => ({ ...inject(), initialKind }),
    }, MultimodalSwitch))
  }
  if (form.getSnapshot?.().value?.composerMediaModeEnabled === true) {
    mountComposerMediaMode(ctx, { sections, catalogs, form })
  }
}
