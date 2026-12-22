/**
 * Presentational primitives shared by the plugin's settings pages.
 *
 * The pages own their state and persistence; this module only supplies the
 * visual language: one quiet card surface, single-line setting rows, a pill
 * switch, segmented radios, and native <details> disclosures. Keeping the
 * markup here is what makes the toolbox and PromptCraft pages feel like one
 * product instead of two plugins.
 */
import React from 'react'
import { ActionTooltip } from './tooltip.js'
import { modelGroups } from '../config/model-route.js'

const h = React.createElement

export function format(text, values) {
  return String(text).replace(/\{(\w+)\}/g, (_, key) => (values[key] === undefined ? `{${key}}` : String(values[key])))
}

/** Small right-pointing chevron used by disclosure summaries and links. */
export function ChevronIcon({ className }) {
  return h('svg', {
    viewBox: '0 0 16 16',
    width: 14,
    height: 14,
    fill: 'none',
    'aria-hidden': true,
    className,
  },
  h('path', {
    d: 'm6 3 5 5-5 5',
    stroke: 'currentColor',
    strokeWidth: 1.6,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  }))
}

/**
 * A checkbox styled as a pill switch. The native input stays in the tree (and
 * keeps its id/name/checked/onChange contract); only its appearance changes.
 */
export function Switch({ inputId, checked, disabled, pending, onChange, labelledBy, describedById }) {
  return h('label', { className: 'dsh-mr-switch' },
    h('input', {
      id: inputId,
      type: 'checkbox',
      'aria-disabled': pending || undefined,
      checked,
      disabled,
      'aria-labelledby': labelledBy,
      'aria-describedby': describedById,
      onChange: event => { if (!pending && !disabled) return onChange(event.target.checked) },
    }),
    h('span', { className: 'dsh-mr-switch-track', 'aria-hidden': true }))
}

/**
 * One rounded card. The header doubles as the setting row when a control is
 * supplied (the toolbox feature toggles), and as a quiet section label
 * otherwise (the retention cards).
 */
export function SettingsCard({ title, hint, hintTooltip = false, titleId, hintId, control, controlId, children, className }) {
  const showHintIcon = hintTooltip && hint !== undefined
  return h('section', {
    className: `dsh-mr-card${className === undefined ? '' : ` ${className}`}`,
    'aria-labelledby': titleId,
  },
  h('div', { className: 'dsh-mr-card-head' },
    h('div', { className: 'dsh-mr-card-text' },
      h('h3', { id: titleId, className: `dsh-mr-card-title${showHintIcon ? ' dsh-mr-title-with-hint' : ''}` },
        controlId === undefined ? title : h('label', { htmlFor: controlId, className: 'dsh-mr-card-title-label' }, title),
        showHintIcon ? h(SettingHint, { text: hint }) : null),
      hint === undefined ? null : h('p', { id: hintId, className: `dsh-mr-card-hint${hintTooltip ? ' dsh-mr-sr-only' : ''}` }, hint)),
    control === undefined ? null : h('div', { className: 'dsh-mr-card-control' }, control)),
  children === undefined ? null : h('div', { className: 'dsh-mr-card-body' }, React.Children.toArray(children)))
}

/**
 * Title + hint on the left, one control on the right. The title is a label by
 * default, so clicking it focuses/toggles the control; radio groups pass
 * `titleIsLabel: false` and own their labels.
 */
export function SettingsRow({
  title, hint, hintTooltip = true, titleId, hintId, controlId, control, error, errorId, warning, warningId,
  titleIsLabel = true, className,
}) {
  const TitleTag = titleIsLabel ? 'label' : 'span'
  const titleNode = h(TitleTag, {
    id: titleId,
    className: 'dsh-mr-row-title',
    htmlFor: titleIsLabel ? controlId : undefined,
  }, title)
  const showHintIcon = hintTooltip && hint !== undefined
  return h('div', { className: `dsh-mr-row${className === undefined ? '' : ` ${className}`}` },
    h('div', { className: 'dsh-mr-row-text' },
      showHintIcon ? h('div', { className: 'dsh-mr-title-with-hint' }, titleNode, h(SettingHint, { text: hint })) : titleNode,
      hint === undefined ? null : h('p', { id: hintId, className: `dsh-mr-row-hint${hintTooltip ? ' dsh-mr-sr-only' : ''}` }, hint),
      error === undefined ? null : h('p', { id: errorId, className: 'dsh-mr-row-error', role: 'alert' }, error),
      warning === undefined ? null : h('p', { id: warningId, className: 'dsh-mr-row-warning' }, warning)),
    h('div', { className: 'dsh-mr-row-control' }, control))
}

export { parseModelRoute } from '../config/model-route.js'

/**
 * Model choices seen by the composer: every group's models in the active
 * session's directory, as provider/model routes, deduplicated.
 */
export function collectModelRoutes(directory) {
  const groups = directory?.store?.getSnapshot?.()?.groups
  return modelGroups(groups).flatMap(({ id, models }) => models.map(model => ({
    value: `${id}/${model.id}`, label: model.name, provider: id,
  })))
}

/**
 * A single model picker fed by the composer's model directory. The empty
 * route keeps "follow the session model" selectable. Unknown saved routes
 * stay visible as a disabled option instead of being silently dropped.
 */
export function ModelRouteSelect({ inputId, value, routes, followLabel, disabled, describedById, onChange }) {
  const current = typeof value === 'string' ? value.trim() : ''
  const listed = routes.some(route => route.value === current)
  const unknown = current !== '' && !listed
  const providers = [...new Set(routes.map(route => route.provider))]
  return h('select', {
    id: inputId,
    className: 'dsh-mr-input dsh-mr-route-select',
    value: current,
    disabled,
    'aria-describedby': describedById,
    onChange: event => onChange(event.target.value),
  },
  h('option', { value: '' }, followLabel),
  providers.map(provider => h('optgroup', { key: provider, label: provider },
    routes.filter(item => item.provider === provider).map(item =>
      h('option', { key: item.value, value: item.value }, item.label)))),
  unknown ? h('option', { key: current, value: current, disabled: true }, current) : null)
}
/** One compact switch cell used in a two-column grid. */
export function ToggleCell({
  title, hint, titleId, hintId, controlId, checked, disabled, onChange,
}) {
  return h('div', { className: 'dsh-mr-toggle-cell' },
    h('div', { className: 'dsh-mr-row-text' },
      h('div', { className: 'dsh-mr-title-with-hint' },
        h('label', { id: titleId, className: 'dsh-mr-row-title', htmlFor: controlId }, title),
        h(SettingHint, { text: hint })),
      h('p', { id: hintId, className: 'dsh-mr-row-hint dsh-mr-sr-only' }, hint)),
    h(Switch, {
      inputId: controlId,
      checked,
      disabled,
      onChange,
      labelledBy: titleId,
      describedById: hintId,
    }))
}

/** A segmented radio group; ids/names stay on the native radio inputs. */
export function Segmented({ name, value, options, disabled, onChange, labelledBy }) {
  return h('div', { className: 'dsh-mr-segment', role: 'radiogroup', 'aria-labelledby': labelledBy },
    options.map(option => h('label', { key: option.value, className: 'dsh-mr-segment-option' },
      h('input', {
        id: option.id,
        type: 'radio',
        name,
        value: option.value,
        checked: value === option.value,
        disabled,
        onChange: () => onChange(option.value),
      }),
      h('span', null, option.label))))
}

/** Native disclosure so long explanations stay available without taking height. */
export function Details({ summary, hint, children, className }) {
  return h('details', { className: `dsh-mr-details${className === undefined ? '' : ` ${className}`}` },
    h('summary', { className: 'dsh-mr-details-summary' },
      h(ChevronIcon, { className: 'dsh-mr-details-chevron' }),
      h('span', null, summary), hint && h(SettingHint, { text: hint })),
    h('div', { className: 'dsh-mr-details-body' }, React.Children.toArray(children)))
}

/** Inline status/error strip. Children stay a direct text node for easy reading. */
export function Notice({ kind = 'status', children }) {
  if (!children) return null
  return h('div', {
    className: `dsh-mr-notice dsh-mr-notice-${kind}`,
    role: kind === 'error' ? 'alert' : 'status',
  }, children)
}

/** Three placeholder lines for one card whose content has not loaded yet. */
export function SkeletonLines() {
  return h(React.Fragment, null,
    h('span', { className: 'dsh-ct-skeleton-line dsh-ct-skeleton-title' }),
    h('span', { className: 'dsh-ct-skeleton-line' }),
    h('span', { className: 'dsh-ct-skeleton-line dsh-ct-skeleton-short' }))
}

/** The text is also the fallback when masks are unavailable or colors are forced. */
const paths = {
  add: 'M8 3v10M3 8h10', clear: 'M4 4l8 8m0-8-8 8',
  use: 'M5 2.8 13 8l-8 5.2Z', info: 'M14 8A6 6 0 1 1 2 8a6 6 0 0 1 12 0ZM8 7.5V11m0-6v.2',
  hint: 'M14 8A6 6 0 1 1 2 8a6 6 0 0 1 12 0ZM8 4.5V9m0 2.5v.2',
  edit: 'M10.8 2.6a1.8 1.8 0 0 1 2.6 2.6l-7.5 7.5-3.5.9.9-3.5ZM9.7 3.7l2.6 2.6',
  remove: 'M2.5 4.5h11M6 4V2h4v2M4 5l.7 8.5h6.6L12 5M7 7v4m2-4v4',
  refresh: 'M2.5 7a5.6 5.6 0 0 1 10-2l1 1M13.5 3v3h-3m3 3a5.6 5.6 0 0 1-10 2l-1-1m0 3v-3h3',
  busy: 'M13.5 8A5.5 5.5 0 1 1 8 2.5', probe: 'M1 8h3l2-5 3.5 10L12 8h3',
  restart: 'M8 2v6M4.3 4a5.5 5.5 0 1 0 7.4 0', reset: 'M2 3v4h4M2.3 6.8A5.7 5.7 0 1 1 3 11',
  copy: 'M6 6h7.5v7.5H6zM3.5 10h-1V2.5H10v1', done: 'M2.7 8.4l3.5 3.4 7-7.5',
  save: 'M2.5 2.5h8.3l2.7 2.7v8.3h-11ZM5 13V9h6v4M5 3v3h5V3',
  unlink: 'm6 8-1 1a2 2 0 0 0 3 3l1-1m1-3 1-1a2 2 0 0 0-3-3L7 5M2 2l12 12',
  scan: 'M2 6V2h4m4 0h4v4m0 4v4h-4m-4 0H2v-4m2-2h8',
  translate: 'M2 4h7M5.5 2v2m2 0c-.5 4-3 6-6 7m2-5q1 2.5 4 4m.5 4 3.2-8 3.2 8M9 11.5h4.5',
}

export function HintTitle({ children, hint }) {
  return h('span', { className: 'dsh-mr-title-with-hint' }, children, hint && h(SettingHint, { text: hint }))
}

export function SettingHint({ text }) {
  return h(ActionTooltip, { label: text, openOnClick: true, describe: false },
    h('button', { type: 'button', className: 'dsh-mr-setting-hint', 'aria-label': text },
      h('svg', { viewBox: '0 0 16 16', width: 14, height: 14, fill: 'none', 'aria-hidden': true },
        h('path', { d: paths.hint, stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round', strokeLinejoin: 'round' }))))
}

export function iconButton(name, label, props) {
  const button = h('button', {
    type: 'button', className: 'dsh-mr-btn', 'aria-label': label,
    'data-ct-icon': name, ...props,
  }, label)
  // Keep the same button node when a record action switches from icon to text.
  return h(ActionTooltip, { label }, button)
}

// DSH model detail slots expose dismiss (close all) but no parent navigation
// callback. Route the visible Back button through the host's own Escape handler.
export function ModelMenuBack({ label, title }) {
  return h('button', { type: 'button', role: 'menuitem', autoFocus: true, className: 'dct-menu-row dct-menu-back', 'aria-label': label, title: label,
    onClick: event => event.currentTarget.dispatchEvent(new KeyboardEvent('keydown', {
      key: 'Escape', bubbles: true, cancelable: true,
    })) }, h(ChevronIcon), title)
}

export const ACTION_STYLES = `
.dct-coding-tools,.dct-accept,.dct-review-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;box-sizing:border-box;min-height:30px;padding:4px 10px;background:transparent;border:1px solid var(--dsw-alias-border-l2,#8885);border-radius:var(--dsw-radius-md,8px);color:var(--dsw-alias-label-primary,CanvasText);font:inherit;font-size:13px;line-height:20px;cursor:pointer;overflow-wrap:anywhere}
.dct-coding-tools,.dct-review-btn[aria-haspopup],.dct-review-btn[data-cancel]{min-height:28px;padding:3px 8px;border-color:transparent;border-radius:999px;color:var(--dsw-alias-label-secondary,GrayText);white-space:nowrap}
.dct-coding-tools .dct-chevron{transform:rotate(90deg);width:12px;height:12px}
.dct-coding-tools[aria-expanded=true] .dct-chevron{transform:rotate(-90deg)}
.dct-compact{display:none}
@container (max-width:390px){
  button.dct-coding-tools,.dct-review-btn:is([aria-haspopup],[data-cancel]){padding-inline:6px;min-width:32px;min-height:32px}
  .dct-coding-tools .dct-wide,.dct-review-btn .dct-wide{display:none}
  .dct-compact{display:inline-flex;align-items:center;gap:3px;font-variant-numeric:tabular-nums}
}
.dct-coding-tools[aria-expanded=true]{background:var(--dsw-alias-interactive-bg-hover,#8882);color:var(--dsw-alias-label-primary,CanvasText)}
:is(.dct-coding-tools,.dct-accept,.dct-review-btn):disabled{opacity:.5;cursor:default}
:is(.dct-coding-tools,.dct-accept,.dct-review-btn):enabled:active{background:var(--dsw-alias-interactive-bg-hover-solid,#8883)}
:is(.dct-coding-tools,.dct-accept,.dct-review-btn,.dct-review :is(summary,input),.dct-checklist summary):focus-visible{outline:2px solid var(--dsw-focus-ring-color,Highlight);outline-offset:-2px}
.dct-review,.dct-checklist{min-width:0;overflow-wrap:anywhere;line-height:1.55;font-size:13px}
.dct-review article,.dct-checklist details{padding:8px 0;border-bottom:1px solid var(--dsw-alias-border-l2,#8884)}
.dct-review summary,.dct-checklist summary{cursor:pointer;padding:5px 6px;border-radius:var(--dsw-radius-sm,6px)}
.dct-review p,.dct-checklist p{white-space:pre-wrap;margin:6px;user-select:text}
.dct-review label{display:flex;gap:8px;align-items:baseline}
.dct-review-btn+.dct-review-btn{margin-inline-start:4px}
.dct-review-btn[data-cancel],.dct-accept[data-danger]{color:var(--dsw-alias-state-error-primary,Firebrick)}
@media(hover:hover) and (pointer:fine){
  :is(.dct-coding-tools,.dct-accept,.dct-review-btn):enabled:hover,.dct-review summary:hover,.dct-checklist summary:hover{background:var(--dsw-alias-interactive-bg-hover,#8882)}
}
@media(pointer:coarse){.dct-coding-tools,.dct-accept,.dct-review-btn{min-height:40px}}
.dsh-mr-switch{position:relative;display:inline-flex;flex:none;width:36px;height:20px;cursor:pointer}
.dsh-mr-switch input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
.dsh-mr-switch-track{position:absolute;inset:0;pointer-events:none}
.dsh-mr-switch input:focus-visible+.dsh-mr-switch-track{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:2px}
.dsh-mr-switch input:disabled{cursor:default}
.dsh-mr-switch input:disabled+.dsh-mr-switch-track{opacity:.5}
@media(pointer:coarse){.dsh-mr-switch input{inset:-10px -3px;width:42px;height:40px}}
.dsh-mr-switch-track,.dct-menu-track{display:block;box-sizing:border-box;flex:none;width:36px;height:20px;padding:2px;border-radius:999px;corner-shape:round;background:var(--dsw-alias-border-l3,GrayText)}
.dsh-mr-switch-track::after,.dct-menu-track::after{content:'';display:block;width:16px;height:16px;border-radius:50%;background:var(--dsw-alias-switch-thumb,Canvas);transition:transform 120ms ease}
.dsh-mr-switch input:checked+.dsh-mr-switch-track,[aria-checked=true]>.dct-menu-track{background:var(--dsw-alias-brand-primary,Highlight)}
.dsh-mr-switch input:checked+.dsh-mr-switch-track::after,[aria-checked=true]>.dct-menu-track::after{background:var(--dsw-alias-label-primary-foreground,HighlightText);transform:translateX(16px)}
@media (prefers-reduced-motion:reduce){.dsh-mr-switch-track::after,.dct-menu-track::after{transition:none}}
@media (forced-colors:active){
  .dsh-mr-switch input{opacity:1}
  .dsh-mr-switch-track{display:none}
  .dct-menu-track{forced-color-adjust:none;background:GrayText}
  .dct-menu-track::after{background:Canvas}
  [aria-checked=true]>.dct-menu-track{background:Highlight}
  [aria-checked=true]>.dct-menu-track::after{background:HighlightText}
}
.dct-menu-row{display:flex;align-items:center;justify-content:space-between;gap:8px;box-sizing:border-box;width:100%;min-height:34px;padding:6px 12px;border:0;border-radius:var(--dsw-radius-md,8px);background:transparent;color:var(--dsw-alias-label-primary,CanvasText);font:inherit;font-size:13px;line-height:20px;text-align:left;overflow-wrap:anywhere;cursor:pointer}
.dct-menu-row[aria-disabled=true],.dct-menu-row:disabled{cursor:default;opacity:.55}
@media (hover:hover) and (pointer:fine){.dct-menu-row:enabled:not([aria-disabled=true]):hover{background:var(--dsw-alias-interactive-bg-hover,#8882)}}
.dct-menu-row:enabled:not([aria-disabled=true]):active{background:var(--dsw-alias-interactive-bg-hover-solid,#8883)}
.dct-menu-row:focus-visible{outline:2px solid var(--dsw-focus-ring-color,Highlight);outline-offset:-2px}
.dct-menu-value{min-width:0;flex:1;white-space:nowrap;text-align:right;overflow:hidden;text-overflow:ellipsis;color:var(--dsw-alias-label-secondary,GrayText)}
.dct-menu-row svg{flex:none;color:var(--dsw-alias-label-tertiary,GrayText)}
.dsh-mr-entry{display:flex;align-items:center;position:relative;gap:4px}
.dsh-mr-entry>button:first-child{width:auto;padding-right:0}
.dsh-mr-entry>button:first-child::after{content:'';position:absolute;inset:0}
.dsh-mr-entry>.dsh-mr-setting-hint{position:relative}
.dsh-mr-entry>span:last-child{margin-left:auto;min-width:0}
.dsh-mr-title-with-hint{display:flex;align-items:center;gap:4px}
.dsh-mr-setting-hint{display:inline-flex;align-items:center;justify-content:center;flex:none;width:20px;height:20px;padding:0;border:0;border-radius:50%;background:transparent;color:var(--dsw-alias-label-tertiary,GrayText);font:inherit;cursor:help}
.dsh-mr-setting-hint:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:2px}
.dsh-mr-setting-hint:active{opacity:.7}
@media(pointer:coarse){.dsh-mr-setting-hint{min-width:24px;min-height:24px}}
@media(hover:hover) and (pointer:fine){.dsh-mr-setting-hint:hover{background:var(--dsw-alias-interactive-bg-hover,#8882);color:var(--dsw-alias-label-primary,CanvasText)}}

.dct-menu-back{justify-content:flex-start;font-weight:500}
.dct-menu-heading .dct-menu-back{width:auto;padding-right:0}
.dct-menu-heading[role=group]{padding:6px 12px;font-size:13px;min-height:34px;box-sizing:border-box}
.dct-menu-heading label{cursor:pointer}
.dct-menu-heading [role=switch]{width:auto;min-height:20px;padding:0;margin-left:auto}
.dct-menu-back svg{transform:rotate(180deg)}
.dct-menu-hint{margin:4px 12px 8px;color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px;overflow-wrap:anywhere}
.dct-menu-hint[role=alert]{color:var(--dsw-alias-state-error-primary,CanvasText)}
@media (pointer:coarse){.dct-menu-row{min-height:44px}}
.dsh-ct-disabled-action{display:inline-flex;border-radius:var(--dsw-radius-sm,8px);cursor:not-allowed}
.dsh-ct-disabled-action>button{pointer-events:none}
.dsh-ct-disabled-action:focus-visible{outline:2px solid var(--dsw-focus-ring-color,Highlight);outline-offset:2px}
@keyframes dsh-ct-spin{to{transform:rotate(360deg)}}
@supports (mask-image:linear-gradient(black,black)) {
  @media (forced-colors:none) {
    ${Object.entries(paths).map(([name, d]) => `[data-ct-icon=${name}]{--ct-symbol:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='black' stroke-width='1.45' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='${d}'/%3E%3C/svg%3E")}`).join('\n')}
    button[data-ct-icon]:is(.dsh-mr-btn,.dsh-pe-btn){position:relative;flex:none;inline-size:32px;block-size:32px;padding:0;gap:0;font-size:0;line-height:0;border-radius:8px}
    button[data-ct-icon]::before{content:'';flex:none;width:16px;height:16px;background:currentColor;mask:var(--ct-symbol) center/contain no-repeat}
    button[data-ct-icon]:not(.dsh-mr-btn-primary,.dsh-ct-hub-btn-use){background:transparent;border-color:transparent;color:var(--dsw-alias-label-secondary,GrayText);box-shadow:none}
    button[data-ct-icon=done]:not(.dsh-mr-btn-primary){color:var(--dsw-alias-state-success-primary,#168447)}
    button[data-ct-icon]:not(:disabled):active{opacity:.7}
    @media (hover:hover) and (pointer:fine) {
      button[data-ct-icon]:not(.dsh-mr-btn-primary):hover:enabled{background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas)));color:var(--dsw-alias-link,#2563eb)}
      button[data-ct-icon=remove]:not(.dsh-mr-btn-primary):hover:enabled{color:var(--dsw-alias-state-error-primary,#dc2626)}
    }
    @media (prefers-reduced-motion:no-preference){button[data-ct-icon=busy]::before{animation:dsh-ct-spin .8s linear infinite}}
    @media (pointer:coarse){button[data-ct-icon]:is(.dsh-mr-btn,.dsh-pe-btn){inline-size:40px;block-size:40px}}
  }
}`

export const SETTINGS_STYLES = `
.dsh-ct-hub-search{flex:1 1 auto;min-width:0;box-sizing:border-box;height:34px;padding:0 12px;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:9px;background:var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas));color:var(--dsw-alias-label-primary,CanvasText);font:inherit;font-size:13px;line-height:20px}
.dsh-ct-hub-search:focus{outline:none;border-color:var(--dsw-alias-link,#2563eb);box-shadow:0 0 0 2px color-mix(in srgb,var(--dsw-alias-link,#2563eb) 15%,transparent)}
/* Switch settings keep search and feedback above the scrolling categories. */
.dct-switch-search,.dct-switch-meta{display:flex;align-items:center;gap:6px;flex:none;min-width:0}
.dct-switch-search input::-webkit-search-cancel-button{display:none}
.dct-switch-meta{flex-wrap:wrap;justify-content:space-between;font-size:12px;line-height:18px;overflow-wrap:anywhere}
.dct-switch-meta .dsh-mr-page-sub{font-size:12px;line-height:18px}
#dct-switch-retry{margin-inline-start:6px}
.dct-switch-list{height:min(580px,65dvh);min-height:72px;overflow:auto;overscroll-behavior:contain;overflow-wrap:anywhere;scrollbar-gutter:stable}
.dct-switch-list>section+section{border-top:1px solid var(--dsw-alias-border-l2,#8883)}
.dct-switch-list>section>div{padding:0 10px 4px}
.dct-switch-group{display:flex;align-items:center;gap:8px;width:100%;box-sizing:border-box;text-align:left;font:inherit;font-size:13px;line-height:20px;font-weight:600;padding:10px 8px;color:var(--dsw-alias-label-primary,CanvasText);border:0;border-radius:8px;background:transparent;cursor:pointer}
.dct-switch-group span{margin-inline-start:auto;font-weight:400;font-variant-numeric:tabular-nums}
.dct-switch-group[aria-expanded=true] svg{transform:rotate(90deg)}
.dct-switch-group:focus-visible{outline:2px solid var(--dsw-focus-ring-color,Highlight);outline-offset:-2px}
@media(hover:hover) and (pointer:fine){
  .dct-switch-group:hover{background:var(--dsw-alias-interactive-bg-hover,#8882)}
  .dsh-mr-switch input:enabled:hover+.dsh-mr-switch-track{box-shadow:0 0 0 4px var(--dsw-alias-interactive-bg-hover,#8882)}
}
.dct-switch-group:active{background:var(--dsw-alias-interactive-bg-hover-solid,#8883)}
.dsh-mr-switch input[aria-disabled=true]{cursor:progress}
.dsh-mr-switch input:enabled:active+.dsh-mr-switch-track{box-shadow:0 0 0 4px var(--dsw-alias-interactive-bg-hover-solid,#8883)}
@media(pointer:coarse){
  .dct-switch-group,.dct-switch-search input{min-height:44px}
}
@media(max-height:400px){.dct-switch-meta{max-height:20dvh;overflow:auto}}
.dsh-mr-sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
/* ---------- General settings row (unchanged behavior) ---------- */
.dsh-mr-settings-row{display:flex;flex-direction:column;width:100%;border-bottom:.5px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent))}
.dsh-mr-settings-link{display:flex;align-items:center;justify-content:space-between;gap:24px;width:100%;padding:16px 0;border:0;background:transparent;color:var(--dsw-alias-label-primary,CanvasText);font:inherit;text-align:left;cursor:pointer;border-radius:8px;transition:background-color .16s ease}
.dsh-mr-settings-link:hover{background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas)))}
.dsh-mr-settings-link:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:2px}
.dsh-mr-settings-text{display:flex;flex-direction:column;gap:4px;min-width:0}
.dsh-mr-settings-title{font-size:14px;line-height:22px}
.dsh-mr-settings-desc{color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px}
.dsh-mr-settings-value{display:inline-flex;align-items:center;gap:6px;flex:none;color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px}

/* ---------- Page frame ---------- */
.dsh-mr-settings-page{overflow-wrap:anywhere;display:flex;flex-direction:column;gap:12px;width:100%;max-width:760px;height:100%;min-height:0;box-sizing:border-box;color:var(--dsw-alias-label-primary,CanvasText);container-type:inline-size}
.dsh-mr-page-head{display:flex;align-items:flex-start;gap:14px;min-width:0;flex:none}
.dsh-mr-page-icon{color:var(--dsw-alias-link,#2563eb);flex:none;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:11px;background:var(--dsw-alias-bg-layer-1,Canvas)}
.dsh-mr-page-head-text{display:flex;flex-direction:column;gap:3px;min-width:0;padding-top:1px}
.dsh-mr-page-head h2{margin:0;font-size:20px;line-height:28px;font-weight:600}
.dsh-mr-page-sub{margin:0;color:var(--dsw-alias-label-secondary,GrayText);font-size:13px;line-height:20px}
.dsh-mr-about{margin-top:-4px;flex:none}
.dsh-mr-about summary{display:inline-flex;align-items:center;gap:5px;padding:2px 0;border-radius:6px;color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px;cursor:pointer;list-style:none;user-select:none}
.dsh-mr-about summary::-webkit-details-marker{display:none}
.dsh-mr-about summary:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:2px}
.dsh-mr-about-chevron{flex:none;color:var(--dsw-alias-label-tertiary,GrayText);transition:transform .16s ease}
.dsh-mr-about[open] .dsh-mr-about-chevron{transform:rotate(90deg)}
.dsh-mr-about p{margin:6px 0 0;color:var(--dsw-alias-label-tertiary,GrayText);font-size:12px;line-height:18px}

/* ---------- Tabs ---------- */
.dsh-mr-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px;padding:2px;border-radius:10px;background:var(--dsw-alias-interactive-bg-hover,color-mix(in srgb,var(--dsw-alias-label-primary,CanvasText) 6%,transparent));flex:none}
.dsh-mr-panels{display:flex;flex-direction:column;flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain}
.dsh-mr-tab{min-height:32px;padding:4px 6px;overflow-wrap:anywhere;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary,GrayText);font:inherit;font-size:13px;line-height:20px;font-weight:500;cursor:pointer;transition:background-color .16s ease,color .16s ease,box-shadow .16s ease}
.dsh-mr-tab:hover:not([aria-selected=true]){color:var(--dsw-alias-label-primary,CanvasText)}
.dsh-mr-tab[aria-selected=true]{background:var(--dsw-alias-bg-layer-1,Canvas);color:var(--dsw-alias-label-primary,CanvasText);box-shadow:0 0 0 .5px var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent))}
.dsh-mr-tab:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:1px}
.dsh-mr-panel{display:flex;flex-direction:column;gap:12px}
.dsh-mr-panel[hidden]{display:none}

/* ---------- Cards ---------- */
.dsh-mr-card{border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:12px;background:var(--dsw-alias-bg-layer-1,Canvas);padding:0 16px}
.dsh-mr-card-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;min-height:44px;padding:12px 0;box-sizing:border-box}
.dsh-mr-card-text{display:flex;flex-direction:column;gap:3px;min-width:0}
.dsh-mr-card-title{margin:0;font-size:14px;line-height:20px;font-weight:600;color:var(--dsw-alias-label-primary,CanvasText)}
.dsh-mr-card-title-label{cursor:pointer}
.dsh-mr-card-hint{margin:0;color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px}
.dsh-mr-card-control{flex:none;display:flex;align-items:center;min-height:20px}
.dsh-mr-card-body{display:flex;flex-direction:column;gap:0;padding-bottom:12px}
.dsh-mr-card-body>.dsh-mr-notice{margin-top:8px}

/* ---------- Setting rows ---------- */
.dsh-mr-row{display:flex;align-items:flex-start;justify-content:space-between;gap:18px;padding:8px 0;border-top:.5px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent))}
.dsh-mr-row:first-child{border-top:0;padding-top:2px}
.dsh-mr-row-text{display:flex;flex-direction:column;gap:2px;min-width:0;padding-top:5px}
.dsh-mr-row-title{color:var(--dsw-alias-label-primary,CanvasText);font-size:13px;line-height:20px;font-weight:500}
.dsh-mr-row-hint{margin:0;color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px}
.dsh-mr-row-error{margin:2px 0 0;color:var(--dsw-alias-state-error-primary,#dc2626);font-size:12px;line-height:18px}
.dsh-mr-row-control{flex:none;display:flex;align-items:center;min-height:32px}
.dsh-mr-input{box-sizing:border-box;width:92px;height:32px;padding:0 9px;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:8px;background:var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas));color:var(--dsw-alias-label-primary,CanvasText);font:inherit;font-size:13px;line-height:20px;text-align:right;font-variant-numeric:tabular-nums;transition:border-color .16s ease,box-shadow .16s ease}
.dsh-mr-input:focus{outline:none;border-color:var(--dsw-alias-link,#2563eb);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-link,#2563eb) 18%,transparent)}
.dsh-mr-input:disabled{opacity:.5;cursor:default}
.dsh-mr-input-route{width:200px;max-width:100%;text-align:left;font-variant-numeric:normal}
.dsh-mr-input[aria-invalid=true]{border-color:var(--dsw-alias-state-error-primary,#dc2626);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 15%,transparent)}
.dsh-mr-input-text{width:168px;text-align:left;font-variant-numeric:normal}

/* ---------- Switch ---------- */

/* ---------- Two-column switch grid ---------- */
.dsh-mr-toggle-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 18px}
.dsh-mr-toggle-cell{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:8px 0}
.dsh-mr-toggle-cell .dsh-mr-row-text{padding-top:2px}

/* ---------- Segmented radios ---------- */
.dsh-mr-segment{display:inline-grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px;padding:2px;border-radius:9px;background:var(--dsw-alias-interactive-bg-hover,color-mix(in srgb,var(--dsw-alias-label-primary,CanvasText) 6%,transparent))}
.dsh-mr-segment-option{position:relative;display:grid;cursor:pointer}
.dsh-mr-segment-option input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
.dsh-mr-segment-option span{display:grid;place-items:center;padding:5px 10px;border-radius:7px;color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px;white-space:nowrap;transition:background-color .16s ease,color .16s ease}
.dsh-mr-segment-option input:checked+span{background:var(--dsw-alias-bg-layer-1,Canvas);color:var(--dsw-alias-label-primary,CanvasText);box-shadow:0 0 0 .5px var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent))}
.dsh-mr-segment-option input:focus-visible+span{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:1px}
.dsh-mr-segment-option input:disabled+span{opacity:.5;cursor:default}

/* ---------- Details ---------- */
.dsh-mr-details{margin-top:2px}
.dsh-mr-details-summary{display:inline-flex;align-items:center;gap:5px;padding:2px 0;border-radius:6px;color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px;cursor:pointer;list-style:none;user-select:none}
.dsh-mr-details-summary::-webkit-details-marker{display:none}
.dsh-mr-details-summary:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:2px}
.dsh-mr-details-chevron{flex:none;color:var(--dsw-alias-label-tertiary,GrayText);transition:transform .16s ease}
.dsh-mr-details[open] .dsh-mr-details-chevron{transform:rotate(90deg)}
.dsh-mr-details-body{display:flex;flex-direction:column;gap:8px;padding:8px 0 2px 19px}
.dsh-mr-details-text{margin:0;color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px;overflow-wrap:anywhere}

/* ---------- Actions, notices and footer outside the scrolling panels ---------- */
/* Settings-page action rows wrap; message action rows use the fixed-height
   .dsh-mr-actions from the recall stylesheet. Distinct classes avoid the two
   stylesheets overwriting each other's height/wrap when both are mounted. */
.dsh-mr-settings-actions{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
.dsh-mr-card-actions{display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:8px;margin-top:8px;border-top:.5px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent))}
.dsh-mr-card-actions button[data-ct-icon=save]:enabled{color:var(--dsw-alias-link,#2563eb);background:color-mix(in srgb,currentColor 9%,transparent)}
.dsh-mr-card-buttons{display:inline-flex;align-items:center;gap:6px;flex:none}
.dsh-mr-dirty{color:var(--dsw-alias-state-warn-primary,#b45309)}
.dsh-mr-notice-row{display:flex;align-items:center;gap:8px;margin-top:8px}
.dsh-mr-notice-row>.dsh-mr-notice{flex:1 1 auto;min-width:0}
.dsh-mr-row-warning{margin:2px 0 0;color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px}
.dsh-mr-dialog-actions{display:flex;justify-content:flex-end;flex-wrap:wrap;gap:8px}
.dsh-mr-btn{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:32px;padding:0 14px;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary,CanvasText);font:inherit;font-size:13px;line-height:20px;cursor:pointer;transition:background-color .16s ease,border-color .16s ease,opacity .16s ease}
.dsh-mr-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas)))}
.dsh-mr-btn:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:2px}
.dsh-mr-btn:disabled{opacity:.5;cursor:default}
.dsh-mr-btn:active:enabled,.dsh-mr-settings-link:active,.dsh-mr-tab:active{opacity:.78}
@media (forced-colors:active){
  :is(.dsh-mr-input,.dsh-ct-hub-search):focus-visible{outline:2px solid Highlight;outline-offset:-2px}
}
@container (max-width:300px){
  .dsh-mr-card-tools .dsh-mr-card-head{flex-wrap:wrap;gap:8px}
  .dsh-mr-tab{padding-inline:3px;white-space:normal;height:auto;min-height:32px}
}
.dsh-mr-btn-primary{background:var(--dsw-alias-state-business-primary,var(--dsw-alias-link,#2563eb));border-color:transparent;color:#fff;font-weight:500}
.dsh-mr-btn-primary:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 86%,#000);border-color:transparent}
.dsh-mr-notice{display:flex;align-items:flex-start;gap:8px;padding:8px 10px;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:8px;background:var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas));color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px}
.dsh-mr-notice-error{color:var(--dsw-alias-state-error-primary,#dc2626);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 35%,var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent)));background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 8%,transparent)}
.dsh-mr-notice-status{color:var(--dsw-alias-label-secondary,GrayText)}
.dsh-mr-notice-warn{color:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 78%,var(--dsw-alias-label-primary,#111827));border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 35%,var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent)));background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 8%,transparent)}
.dsh-mr-footer{position:relative;z-index:3;display:flex;align-items:center;justify-content:space-between;gap:8px;flex:none;padding-top:12px;border-top:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));background:var(--dsw-alias-bg-layer-1,Canvas)}
.dsh-mr-settings-page>.dsh-mr-notice{flex:none}
.dsh-mr-footer-status{min-width:0;color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px}
.dsh-mr-footer-status-error{color:var(--dsw-alias-state-error-primary,#dc2626)}
.dsh-mr-footer-status-ok{color:color-mix(in srgb,var(--dsw-alias-state-success-primary,#16a34a) 78%,var(--dsw-alias-label-primary,#111827))}
.dsh-mr-footer-actions{display:flex;flex:none;gap:6px;max-width:100%;flex-wrap:wrap}
@media (forced-colors:active){
  .dsh-mr-footer,.dsh-mr-card-actions{flex-wrap:wrap}
  .dsh-mr-btn{height:auto;min-height:32px;max-width:100%}
  .dsh-mr-tab[aria-selected=true],.dsh-mr-segment-option input:checked+span{outline:1px solid Highlight}
}

/* ---------- Loading placeholders ---------- */
.dsh-ct-skeleton{pointer-events:none}
.dsh-ct-skeleton-line{display:block;height:10px;border-radius:6px;background:color-mix(in srgb,var(--dsw-alias-label-primary,CanvasText) 8%,transparent);animation:dsh-ct-shimmer 1.2s ease-in-out infinite}
.dsh-ct-skeleton-line+.dsh-ct-skeleton-line{margin-top:8px}
.dsh-ct-skeleton-title{width:45%;height:12px}
.dsh-ct-skeleton-short{width:60%}
@keyframes dsh-ct-shimmer{0%,100%{opacity:.55}50%{opacity:1}}

/* Keep the click target still while pointing or tabbing through results. */
.dsh-ct-card:focus-within{border-color:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 48%,var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent)))}
@media (hover:hover) and (pointer:fine){.dsh-ct-card:hover{border-color:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 34%,var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent)))}}
/* The controls must adapt to the card, not the width of both columns. */
#dsh-mr-panel-tools .dsh-mr-card{min-width:0;container-type:inline-size}
/* The diagnostics disclosure spans the full width below both columns. */
#dsh-mr-panel-tools>.dsh-mr-details{grid-column:1/-1}
@container (max-width:480px){
  .dsh-mr-card-head:has(.dsh-mr-segment){flex-direction:column;gap:8px;align-items:stretch}
  .dsh-mr-card-control .dsh-mr-segment{width:100%;box-sizing:border-box}
  .dsh-mr-card-control .dsh-mr-segment-option span{white-space:normal;text-align:center}
}
/* Tools tab: two independent columns. Each column stacks its own cards with
   height driven by content alone; align-items:flex-start prevents a short card
   from being stretched to match a taller card in the other column. */
.dsh-mr-columns{display:flex;flex-direction:column;gap:12px;min-width:0}
.dsh-mr-column{display:flex;flex-direction:column;gap:12px;min-width:0;align-items:stretch}
/* The tools card keeps its title on the left and the More-switches button on
   the right, vertically centered within the header row. */
.dsh-mr-card-tools .dsh-mr-card-head{align-items:center}
@container (min-width:540px){
  #dsh-mr-panel-tools:not([hidden]){display:flex;flex-direction:column}
  #dsh-mr-panel-tools:not([hidden]) .dsh-mr-columns{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:start}
}
@container (max-width:520px){
  .dsh-mr-toggle-grid{grid-template-columns:1fr}
  .dsh-mr-input-text{width:140px}
}
@container (max-width:539px){
  .dsh-mr-row-segment{flex-direction:column;align-items:stretch;gap:6px}
  .dsh-mr-row-segment .dsh-mr-segment{width:100%;box-sizing:border-box}
  .dsh-mr-row-segment .dsh-mr-segment-option span{text-align:center;white-space:normal}
}
@container (max-width:420px){
  .dsh-mr-row-input{flex-direction:column;align-items:stretch;gap:6px}
  .dsh-mr-row-input .dsh-mr-row-text{padding-top:0}
  .dsh-mr-row-input .dsh-mr-row-control{width:100%}
  .dsh-mr-row-input .dsh-mr-input-text{width:100%}
}
/* Model route rows: keep the label/hint flexible and the picker compact. */
.dsh-mr-row-input .dsh-mr-row-text{flex:1 1 auto;min-width:0;max-width:230px}
.dsh-mr-row-input .dsh-mr-row-hint{overflow-wrap:anywhere}
.dsh-mr-row-input .dsh-mr-row-control{flex:0 1 210px;min-width:0}
.dsh-mr-route-select{box-sizing:border-box;width:100%;max-width:210px;min-width:0;text-align:left;font-variant-numeric:normal;padding-right:26px;cursor:pointer}
.dsh-mr-route-select:disabled{cursor:default}
@container (max-width:420px){
  .dsh-mr-row-input .dsh-mr-row-control{flex:1 1 100%;width:100%}
  .dsh-mr-row-input .dsh-mr-route-select{max-width:100%}
}
@media(prefers-reduced-motion:reduce){
  .dsh-mr-input,.dsh-mr-settings-link,.dsh-mr-btn,.dsh-mr-tab,.dsh-mr-switch-track,.dsh-mr-switch-track::after,.dsh-mr-details-chevron,.dsh-mr-about-chevron,.dsh-mr-segment-option span{transition:none}
  .dsh-ct-skeleton-line{animation:none}
}
`
