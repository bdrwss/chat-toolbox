import React, { useLayoutEffect, useRef, useSyncExternalStore } from 'react'

const h = React.createElement

// Mirror ModelSelect's effortChoices, including its implicit provider default.
export function effortScale({ current, groups }, t) {
  if (!current) return null
  const { provider, model } = current
  const reasoning = groups.find(group => group.id === provider)?.models.find(item => item.id === model)?.reasoning
  if (!reasoning) return null
  const hideOff = provider === 'deepseek-account' || provider === 'deepseek-official'
  const levels = reasoning.efforts.filter(({ id }) => !hideOff || id !== 'off' || id === reasoning.defaultEffort)
  if (reasoning.defaultEffort === undefined) levels.unshift({ id: undefined, name: t('effort.providerDefault') })
  const index = levels.findIndex(level => level.id === (current.reasoningEffort ?? reasoning.defaultEffort))
  return index < 0 ? null : { provider, model, levels, index }
}

const thumb = `
  appearance:none; box-sizing:border-box; width:16px; height:24px; border:1px solid var(--dsw-alias-border-l3,GrayText);
  border-radius:6px; box-shadow:0 1px 4px color-mix(in srgb,CanvasText 18%,transparent);
  background:linear-gradient(GrayText,GrayText) 5px center/1px 8px no-repeat,
             linear-gradient(GrayText,GrayText) 9px center/1px 8px no-repeat,var(--dsw-alias-switch-thumb,Canvas);`
const styles = `
[data-toolbox-effort-row] { display:none!important; }
.dct-effort { margin:2px 8px 3px; min-width:0; font-size:13px; line-height:20px; }
.dct-effort-caption { display:flex; align-items:center; justify-content:space-between; gap:8px; }
.dct-effort-caption span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.dct-effort-caption span:last-child { color:var(--dsw-alias-label-secondary,GrayText); font-weight:500; }
.dct-effort-track { display:grid; align-items:center; position:relative; height:34px; direction:ltr; }
.dct-effort-track > div { position:absolute; inset-inline:0; height:20px; border-radius:6px;
  background:var(--dsw-alias-brand-primary,Highlight);
  display:flex; justify-content:space-between; align-items:center; padding:0 7px; pointer-events:none; }
.dct-effort-track i { background:var(--dsw-alias-label-primary-foreground,HighlightText); width:2px; height:8px; border-radius:1px; }
.dct-effort-track input[type=range] { appearance:none; position:relative; width:100%; height:100%;
  padding:0; margin:0; background:transparent; border:0; border-radius:6px; cursor:grab; touch-action:pan-y; }
.dct-effort-track input::-webkit-slider-thumb { ${thumb} }
.dct-effort-track input::-moz-range-thumb { ${thumb} }
.dct-effort-track input:focus-visible { outline:2px solid var(--dsw-focus-ring-color,Highlight); outline-offset:1px; }
@media (hover:hover) and (pointer:fine) { .dct-effort-track:has(input:enabled):hover > div { filter:brightness(1.08); } }
@media (forced-colors:active) { .dct-effort-track input[type=range]{appearance:auto} .dct-effort-track > div{display:none} }
.dct-effort-track input[type=range]:active { cursor:grabbing; filter:drop-shadow(0 1px 2px color-mix(in srgb,CanvasText 22%,transparent)); }
.dct-effort-track:has(input:disabled) { opacity:.62; }
.dct-effort-track input[type=range]:disabled { cursor:default; }
[data-model-menu]:has(.dct-effort input[aria-busy=true]) .dct-team:disabled { opacity:1; }
@media (pointer:coarse) { .dct-effort-track { height:44px; } }
`

export function EffortSlider({ directory, locked, reportFailure, t }) {
  const state = useSyncExternalStore(fn => directory.store.subscribe(fn), () => directory.store.getSnapshot())
  const scale = effortScale(state, t)
  const root = useRef(null)
  const input = useRef(null)
  const caption = useRef(null)
  const saving = useRef(null)
  const pending = saving.current != null && state.pending != null && saving.current.provider === scale?.provider
    && saving.current.model === scale?.model && saving.current.reasoningEffort === state.pending.reasoningEffort
  const disabled = locked || state.pending != null || scale?.levels.length === 1

  // Keep the same focused thumb across saves. Only sync committed changes.
  useLayoutEffect(() => {
    if (input.current && scale) input.current.value = String(scale.index)
  }, [scale?.index])

  useLayoutEffect(() => {
    if (!scale) return
    const { provider, model, levels, index } = scale
    const slider = input.current
    const menu = root.current.closest('[data-model-menu]')
    // Only replace the known effort row. Leave other menu layouts untouched.
    const row = menu?.querySelector('button[role="menuitem"]:has([data-model-id]) + button[role="menuitem"]:not([data-model-menu-pane])')
    if (!row || row.firstElementChild?.textContent !== t('menu.effort')) {
      root.current.hidden = true
      return
    }
    root.current.hidden = false
    row.setAttribute('data-toolbox-effort-row', '')
    const wasDisabled = row.disabled
    row.disabled = true
    // DSH's roving focus only recognizes buttons. Include the range in its place.
    const navigate = event => {
      if (event.isComposing || disabled || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return
      const items = [...menu.querySelectorAll('button[role=menuitem]:not(:disabled),button[role=menuitemradio]:not(:disabled),button[role=switch]:not(:disabled),.dct-effort input')]
      const at = items.indexOf(event.target)
      if (at < 0) return
      event.preventDefault()
      event.stopPropagation()
      const next = at + (event.key === 'ArrowUp' ? -1 : 1)
      items[(next + items.length) % items.length]?.focus()
    }
    const preview = () => {
      const name = levels[slider.valueAsNumber].name
      caption.current.textContent = name
      slider.setAttribute('aria-valuetext', name)
      slider.title = name
    }
    const reset = () => { slider.value = String(index); preview() }
    // Native change fires on release. React's range onChange also fires during drag.
    const commit = async () => {
      const next = slider.valueAsNumber
      if (disabled || next === index || directory.store.getSnapshot() !== state) return reset()
      const { id } = levels[next]
      const selection = id === undefined ? { provider, model } : { provider, model, reasoningEffort: id }
      saving.current = selection
      let result
      try { result = await directory.select(selection) } catch { /* use the menu's localized failure surface */ }
      saving.current = null
      if (!root.current) return
      if (!result?.ok && input.current === slider) {
        reset()
        reportFailure(result?.error?.code === 'session/writer-held' ? t('error.sessionInUse')
          : t('error.action', { message: result?.error?.message ?? t('menu.effort') }))
      }
    }
    menu.addEventListener('keydown', navigate)
    slider.addEventListener('input', preview)
    slider.addEventListener('change', commit)
    slider.addEventListener('pointercancel', reset)
    return () => {
      row.removeAttribute('data-toolbox-effort-row')
      row.disabled = wasDisabled
      menu.removeEventListener('keydown', navigate)
      slider.removeEventListener('input', preview)
      slider.removeEventListener('change', commit)
      slider.removeEventListener('pointercancel', reset)
    }
  })

  if (!scale) return null
  const { levels, index, provider, model } = scale
  const name = levels[index].name
  return h('div', { className: 'dct-effort', ref: root, hidden: true },
    h('style', null, styles),
    h('div', { className: 'dct-effort-caption' }, h('span', null, t('menu.effort')), h('span', { ref: caption }, name)),
    h('div', { className: 'dct-effort-track' },
      h('div', { 'aria-hidden': true }, levels.map((level, i) => h('i', { key: i }))),
      h('input', { type: 'range', ref: input, disabled: disabled && !pending, min: 0, max: levels.length - 1, step: 1,
        'aria-disabled': disabled, 'aria-busy': pending,
        onPointerDown: event => { if (pending) event.preventDefault() },
        onKeyDown: event => { if (pending && /^(Arrow|Home|End|Page)/.test(event.key)) event.preventDefault() },
        key: JSON.stringify([provider, model, levels]), defaultValue: index,
        'aria-label': t('menu.effort'), 'aria-valuetext': name, title: name })))
}

export function mountEffortSlider(ctx) {
  const name = 'conversation.input.model.options'
  ctx.slots.inject(name, () => ctx.slots.register({
    name, id: 'chat-toolbox-effort', priority: -1, order: -100, locale: 'model',
    inject: sessionId => ({ directory: ctx.modelDirectories.directoryFor(sessionId) }),
  }, EffortSlider))
}
