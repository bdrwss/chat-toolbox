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

const h = React.createElement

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
export function Switch({ inputId, checked, disabled, onChange, labelledBy, describedById }) {
  return h('label', { className: 'dsh-mr-switch' },
    h('input', {
      id: inputId,
      type: 'checkbox',
      checked,
      disabled,
      'aria-labelledby': labelledBy,
      'aria-describedby': describedById,
      onChange: event => onChange(event.target.checked),
    }),
    h('span', { className: 'dsh-mr-switch-track', 'aria-hidden': true }))
}

/**
 * One rounded card. The header doubles as the setting row when a control is
 * supplied (the toolbox feature toggles), and as a quiet section label
 * otherwise (the retention cards).
 */
export function SettingsCard({ title, hint, titleId, hintId, control, controlId, children, className }) {
  return h('section', {
    className: `dsh-mr-card${className === undefined ? '' : ` ${className}`}`,
    'aria-labelledby': titleId,
  },
  h('div', { className: 'dsh-mr-card-head' },
    h('div', { className: 'dsh-mr-card-text' },
      h('h3', { id: titleId, className: 'dsh-mr-card-title' },
        controlId === undefined ? title : h('label', { htmlFor: controlId, className: 'dsh-mr-card-title-label' }, title)),
      hint === undefined ? null : h('p', { id: hintId, className: 'dsh-mr-card-hint' }, hint)),
    control === undefined ? null : h('div', { className: 'dsh-mr-card-control' }, control)),
  children === undefined ? null : h('div', { className: 'dsh-mr-card-body' }, React.Children.toArray(children)))
}

/**
 * Title + hint on the left, one control on the right. The title is a label by
 * default, so clicking it focuses/toggles the control; radio groups pass
 * `titleIsLabel: false` and own their labels.
 */
export function SettingsRow({
  title, hint, titleId, hintId, controlId, control, error, errorId,
  titleIsLabel = true, className,
}) {
  const TitleTag = titleIsLabel ? 'label' : 'span'
  return h('div', { className: `dsh-mr-row${className === undefined ? '' : ` ${className}`}` },
    h('div', { className: 'dsh-mr-row-text' },
      h(TitleTag, {
        id: titleId,
        className: 'dsh-mr-row-title',
        htmlFor: titleIsLabel ? controlId : undefined,
      }, title),
      hint === undefined ? null : h('p', { id: hintId, className: 'dsh-mr-row-hint' }, hint),
      error === undefined ? null : h('p', { id: errorId, className: 'dsh-mr-row-error', role: 'alert' }, error)),
    h('div', { className: 'dsh-mr-row-control' }, control))
}

/** One compact switch cell used in a two-column grid. */
export function ToggleCell({
  title, hint, titleId, hintId, controlId, checked, disabled, onChange,
}) {
  return h('div', { className: 'dsh-mr-toggle-cell' },
    h('div', { className: 'dsh-mr-row-text' },
      h('label', { id: titleId, className: 'dsh-mr-row-title', htmlFor: controlId }, title),
      hint === undefined ? null : h('p', { id: hintId, className: 'dsh-mr-row-hint' }, hint)),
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
export function Details({ summary, children, className }) {
  return h('details', { className: `dsh-mr-details${className === undefined ? '' : ` ${className}`}` },
    h('summary', { className: 'dsh-mr-details-summary' },
      h(ChevronIcon, { className: 'dsh-mr-details-chevron' }),
      h('span', null, summary)),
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

/** A small rotating ring that marks a request in flight beside its label. */
export function Spinner() {
  return h('span', { className: 'dsh-ct-spinner', 'aria-hidden': true })
}

/** Three placeholder lines for one card whose content has not loaded yet. */
export function SkeletonLines() {
  return h(React.Fragment, null,
    h('span', { className: 'dsh-ct-skeleton-line dsh-ct-skeleton-title' }),
    h('span', { className: 'dsh-ct-skeleton-line' }),
    h('span', { className: 'dsh-ct-skeleton-line dsh-ct-skeleton-short' }))
}

export const SETTINGS_STYLES = `
/* ---------- General settings row (unchanged behavior) ---------- */
.dsh-mr-settings-row{display:flex;flex-direction:column;width:100%;border-bottom:.5px solid var(--dsw-alias-border-l2)}
.dsh-mr-settings-link{display:flex;align-items:center;justify-content:space-between;gap:24px;width:100%;padding:16px 0;border:0;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;text-align:left;cursor:pointer;border-radius:8px;transition:background-color .16s ease}
.dsh-mr-settings-link:hover{background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-2))}
.dsh-mr-settings-link:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:2px}
.dsh-mr-settings-text{display:flex;flex-direction:column;gap:4px;min-width:0}
.dsh-mr-settings-title{font-size:14px;line-height:22px}
.dsh-mr-settings-desc{color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
.dsh-mr-settings-value{display:inline-flex;align-items:center;gap:6px;flex:none;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}

/* ---------- Page frame ---------- */
.dsh-mr-settings-page{display:flex;flex-direction:column;gap:12px;width:100%;max-width:760px;height:100%;min-height:0;box-sizing:border-box;color:var(--dsw-alias-label-primary);container-type:inline-size}
.dsh-mr-page-head{display:flex;align-items:flex-start;gap:14px;min-width:0;flex:none}
.dsh-mr-page-icon{flex:none;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border:1px solid var(--dsw-alias-border-l2);border-radius:11px;background:var(--dsw-alias-bg-layer-1)}
.dsh-mr-page-head-text{display:flex;flex-direction:column;gap:3px;min-width:0;padding-top:1px}
.dsh-mr-page-head h2{margin:0;font-size:20px;line-height:28px;font-weight:600}
.dsh-mr-page-sub{margin:0;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px}
.dsh-mr-about{margin-top:-4px;flex:none}
.dsh-mr-about summary{display:inline-flex;align-items:center;gap:5px;padding:2px 0;border-radius:6px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;cursor:pointer;list-style:none;user-select:none}
.dsh-mr-about summary::-webkit-details-marker{display:none}
.dsh-mr-about summary:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:2px}
.dsh-mr-about-chevron{flex:none;color:var(--dsw-alias-label-tertiary);transition:transform .16s ease}
.dsh-mr-about[open] .dsh-mr-about-chevron{transform:rotate(90deg)}
.dsh-mr-about p{margin:6px 0 0;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px}

/* ---------- Tabs ---------- */
.dsh-mr-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px;padding:2px;border-radius:10px;background:var(--dsw-alias-interactive-bg-hover,color-mix(in srgb,var(--dsw-alias-label-primary) 6%,transparent));flex:none}
.dsh-mr-panels{display:flex;flex-direction:column;flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain}
.dsh-mr-tab{height:32px;padding:0 8px;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:13px;line-height:20px;font-weight:500;cursor:pointer;transition:background-color .16s ease,color .16s ease,box-shadow .16s ease}
.dsh-mr-tab:hover:not([aria-selected=true]){color:var(--dsw-alias-label-primary)}
.dsh-mr-tab[aria-selected=true]{background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);box-shadow:0 0 0 .5px var(--dsw-alias-border-l2)}
.dsh-mr-tab:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:1px}
.dsh-mr-panel{display:flex;flex-direction:column;gap:12px}
.dsh-mr-panel[hidden]{display:none}

/* ---------- Cards ---------- */
.dsh-mr-card{border:1px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-1);padding:0 16px}
.dsh-mr-card-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;min-height:44px;padding:12px 0;box-sizing:border-box}
.dsh-mr-card-text{display:flex;flex-direction:column;gap:3px;min-width:0}
.dsh-mr-card-title{margin:0;font-size:14px;line-height:20px;font-weight:600;color:var(--dsw-alias-label-primary)}
.dsh-mr-card-title-label{cursor:pointer}
.dsh-mr-card-hint{margin:0;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px}
.dsh-mr-card-control{flex:none;display:flex;align-items:center;min-height:20px}
.dsh-mr-card-body{display:flex;flex-direction:column;gap:0;padding-bottom:12px}
.dsh-mr-card-body>.dsh-mr-notice{margin-top:8px}

/* ---------- Setting rows ---------- */
.dsh-mr-row{display:flex;align-items:flex-start;justify-content:space-between;gap:18px;padding:8px 0;border-top:.5px solid var(--dsw-alias-border-l2)}
.dsh-mr-row:first-child{border-top:0;padding-top:2px}
.dsh-mr-row-text{display:flex;flex-direction:column;gap:2px;min-width:0;padding-top:5px}
.dsh-mr-row-title{color:var(--dsw-alias-label-primary);font-size:13px;line-height:20px;font-weight:500}
.dsh-mr-row-hint{margin:0;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px}
.dsh-mr-row-error{margin:2px 0 0;color:var(--dsw-alias-state-error-primary,#dc2626);font-size:12px;line-height:18px}
.dsh-mr-row-control{flex:none;display:flex;align-items:center;min-height:32px}
.dsh-mr-input{box-sizing:border-box;width:92px;height:32px;padding:0 9px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;text-align:right;font-variant-numeric:tabular-nums;transition:border-color .16s ease,box-shadow .16s ease}
.dsh-mr-input:focus{outline:none;border-color:var(--dsw-alias-link,#2563eb);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-link,#2563eb) 18%,transparent)}
.dsh-mr-input:disabled{opacity:.5;cursor:default}
.dsh-mr-input[aria-invalid=true]{border-color:var(--dsw-alias-state-error-primary,#dc2626);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 15%,transparent)}
.dsh-mr-input-text{width:168px;text-align:left;font-variant-numeric:normal}

/* ---------- Switch ---------- */
.dsh-mr-switch{position:relative;display:inline-flex;flex:none;width:36px;height:20px;cursor:pointer}
.dsh-mr-switch input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
.dsh-mr-switch-track{position:absolute;inset:0;border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-label-primary) 18%,transparent);transition:background-color .16s ease}
.dsh-mr-switch-track::after{content:'';position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.18);transition:transform .16s ease}
.dsh-mr-switch input:checked+.dsh-mr-switch-track{background:var(--dsw-alias-link,#2563eb)}
.dsh-mr-switch input:checked+.dsh-mr-switch-track::after{transform:translateX(16px)}
.dsh-mr-switch input:focus-visible+.dsh-mr-switch-track{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:2px}
.dsh-mr-switch input:disabled{cursor:default}
.dsh-mr-switch input:disabled+.dsh-mr-switch-track{opacity:.5}

/* ---------- Two-column switch grid ---------- */
.dsh-mr-toggle-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 18px}
.dsh-mr-toggle-cell{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:8px 0}
.dsh-mr-toggle-cell .dsh-mr-row-text{padding-top:2px}

/* ---------- Segmented radios ---------- */
.dsh-mr-segment{display:inline-grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px;padding:2px;border-radius:9px;background:var(--dsw-alias-interactive-bg-hover,color-mix(in srgb,var(--dsw-alias-label-primary) 6%,transparent))}
.dsh-mr-segment-option{position:relative;display:block;cursor:pointer}
.dsh-mr-segment-option input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
.dsh-mr-segment-option span{display:block;padding:5px 10px;border-radius:7px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;white-space:nowrap;transition:background-color .16s ease,color .16s ease}
.dsh-mr-segment-option input:checked+span{background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);box-shadow:0 0 0 .5px var(--dsw-alias-border-l2)}
.dsh-mr-segment-option input:focus-visible+span{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:1px}
.dsh-mr-segment-option input:disabled+span{opacity:.5;cursor:default}

/* ---------- Details ---------- */
.dsh-mr-details{margin-top:2px}
.dsh-mr-details-summary{display:inline-flex;align-items:center;gap:5px;padding:2px 0;border-radius:6px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;cursor:pointer;list-style:none;user-select:none}
.dsh-mr-details-summary::-webkit-details-marker{display:none}
.dsh-mr-details-summary:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:2px}
.dsh-mr-details-chevron{flex:none;color:var(--dsw-alias-label-tertiary);transition:transform .16s ease}
.dsh-mr-details[open] .dsh-mr-details-chevron{transform:rotate(90deg)}
.dsh-mr-details-body{display:flex;flex-direction:column;gap:8px;padding:8px 0 2px 19px}
.dsh-mr-details-text{margin:0;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px;overflow-wrap:anywhere}

/* ---------- Actions, notices, sticky footer ---------- */
/* Settings-page action rows wrap; message action rows use the fixed-height
   .dsh-mr-actions from the recall stylesheet. Distinct classes avoid the two
   stylesheets overwriting each other's height/wrap when both are mounted. */
.dsh-mr-settings-actions{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
.dsh-mr-card-actions{display:flex;align-items:center;justify-content:flex-end;gap:8px;padding-top:10px;margin-top:10px;border-top:.5px solid var(--dsw-alias-border-l2)}
.dsh-mr-btn{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:32px;padding:0 14px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;cursor:pointer;transition:background-color .16s ease,border-color .16s ease,opacity .16s ease}
.dsh-mr-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-2))}
.dsh-mr-btn:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:2px}
.dsh-mr-btn:disabled{opacity:.5;cursor:default}
.dsh-mr-btn-primary{background:var(--dsw-alias-link,#2563eb);border-color:transparent;color:#fff;font-weight:500}
.dsh-mr-btn-primary:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 86%,#000);border-color:transparent}
.dsh-mr-notice{display:flex;align-items:flex-start;gap:8px;padding:8px 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
.dsh-mr-notice-error{color:var(--dsw-alias-state-error-primary,#dc2626);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 35%,var(--dsw-alias-border-l2));background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 8%,transparent)}
.dsh-mr-notice-status{color:var(--dsw-alias-label-secondary)}
.dsh-mr-notice-warn{color:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 78%,var(--dsw-alias-label-primary,#111827));border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 35%,var(--dsw-alias-border-l2));background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 8%,transparent)}
.dsh-mr-footer{position:relative;z-index:3;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;flex:none;margin:0 -24px -24px;padding:12px 24px;border-top:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2)}
.dsh-mr-settings-page>.dsh-mr-notice{flex:none}
.dsh-mr-footer-status{display:flex;align-items:center;gap:6px;min-height:18px;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px}
.dsh-mr-footer-status-error{color:var(--dsw-alias-state-error-primary,#dc2626)}
.dsh-mr-footer-status-ok{color:color-mix(in srgb,var(--dsw-alias-state-success-primary,#16a34a) 78%,var(--dsw-alias-label-primary,#111827))}
.dsh-mr-footer-actions{display:flex;align-items:center;gap:8px}

/* ---------- In-flight ring and loading placeholders ---------- */
.dsh-ct-spinner{flex:none;display:inline-block;width:12px;height:12px;border:1.5px solid color-mix(in srgb,currentColor 25%,transparent);border-top-color:currentColor;border-radius:50%;animation:dsh-ct-spin .7s linear infinite}
.dsh-ct-skeleton{pointer-events:none}
.dsh-ct-skeleton-line{display:block;height:10px;border-radius:6px;background:color-mix(in srgb,var(--dsw-alias-label-primary) 8%,transparent);animation:dsh-ct-shimmer 1.2s ease-in-out infinite}
.dsh-ct-skeleton-line+.dsh-ct-skeleton-line{margin-top:8px}
.dsh-ct-skeleton-title{width:45%;height:12px}
.dsh-ct-skeleton-short{width:60%}
@keyframes dsh-ct-spin{to{transform:rotate(360deg)}}
@keyframes dsh-ct-shimmer{0%,100%{opacity:.55}50%{opacity:1}}

/* ---------- Cards that respond to the pointer ---------- */
/* One behaviour for every card of the plugin: it rises in when it mounts and
   lifts slightly under the pointer. */
.dsh-ct-card{transition:border-color .16s ease,box-shadow .16s ease,transform .16s ease;animation:dsh-ct-card-in .2s ease-out backwards}
.dsh-ct-card:hover{border-color:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 35%,var(--dsw-alias-border-l2));box-shadow:0 2px 10px color-mix(in srgb,var(--dsw-alias-label-primary) 8%,transparent);transform:translateY(-1px)}
@keyframes dsh-ct-card-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}

/* ---------- Narrow settings panel ---------- */
/* The shell keeps its 24px options padding when a desktop titlebar keeps the
   navigation rail below 768px; mirror that exception instead of assuming the
   mobile 16px inset. Everything else follows the page's own inline size, so the
   rows stay usable when the rail leaves the content much narrower than the
   viewport. */
@media(max-width:767px){
  html:not([data-windows-titlebar]):not([data-platform='darwin']) .dsh-mr-footer{margin:0 -16px -16px;padding:12px 16px}
}
@container (max-width:520px){
  .dsh-mr-toggle-grid{grid-template-columns:1fr}
  .dsh-mr-footer{align-items:flex-start}
  .dsh-mr-footer-actions{width:100%;justify-content:flex-end}
  .dsh-mr-input-text{width:140px}
}
@container (max-width:420px){
  .dsh-mr-row-segment{flex-direction:column;align-items:stretch;gap:6px}
  .dsh-mr-row-segment .dsh-mr-row-control,.dsh-mr-row-segment .dsh-mr-segment{width:100%}
  .dsh-mr-row-segment .dsh-mr-segment-option span{text-align:center;white-space:normal}
  .dsh-mr-row-input{flex-direction:column;align-items:stretch;gap:6px}
  .dsh-mr-row-input .dsh-mr-row-text{padding-top:0}
  .dsh-mr-row-input .dsh-mr-row-control{width:100%}
  .dsh-mr-row-input .dsh-mr-input-text{width:100%}
}
@media(prefers-reduced-motion:reduce){
  .dsh-mr-tab,.dsh-mr-switch-track,.dsh-mr-switch-track::after,.dsh-mr-details-chevron,.dsh-mr-about-chevron,.dsh-mr-segment-option span{transition:none}
  .dsh-ct-spinner,.dsh-ct-skeleton-line,.dsh-ct-card{animation:none}
  .dsh-ct-card{transition:none}
  .dsh-ct-card:hover{transform:none}
}
`
