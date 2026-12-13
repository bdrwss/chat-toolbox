/**
 * Layout for the hub page. It sits on the plugin's settings visual language
 * (`SETTINGS_STYLES` supplies the tabs, buttons, and notices) and only adds the
 * full-page frame, the cards, and the forms, so the hub reads as part of the
 * same plugin.
 */
export const HUB_STYLES = `
/* ---------- Page frame ---------- */
.dsh-ct-hub{display:flex;flex-direction:column;gap:12px;width:100%;max-width:1280px;height:100%;min-height:0;box-sizing:border-box;margin:0 auto;padding:20px 24px;color:var(--dsw-alias-label-primary)}
.dsh-ct-hub-head{display:flex;flex-direction:column;gap:3px;flex:none;min-width:0}
.dsh-ct-hub-head h2{margin:0;font-size:20px;line-height:28px;font-weight:600}
.dsh-ct-hub-sub{margin:0;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px}
.dsh-ct-hub-summary{margin:0;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px}
.dsh-ct-hub-body{display:flex;flex-direction:column;gap:12px;flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain}
.dsh-ct-hub-panel{display:flex;flex-direction:column;gap:12px;animation:dsh-ct-hub-fade .16s ease-out}
.dsh-ct-hub-panel[hidden]{display:none}
.dsh-ct-hub-tab{display:flex;flex-direction:column;gap:12px;container-type:inline-size;overflow-wrap:anywhere}
.dsh-ct-hub-status{margin:0;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px}
@keyframes dsh-ct-hub-fade{from{opacity:0}to{opacity:1}}

/* ---------- Tabs ---------- */
/* The selected tab is one pill that slides to the active tab, so switching
   reads as a single movement instead of two buttons trading a background. */
.dsh-ct-hub-tabs{position:relative;box-sizing:border-box;width:min(100%,364px)}
.dsh-ct-hub-tab-indicator{position:absolute;top:2px;bottom:2px;inset-inline-start:2px;width:calc((100% - 8px)/3);border-radius:8px;background:var(--dsw-alias-bg-layer-1);box-shadow:0 0 0 .5px var(--dsw-alias-border-l2);pointer-events:none;transition:transform .18s ease}
.dsh-ct-hub-tab-indicator:dir(rtl){scale:-1 1}
.dsh-ct-hub-tabs .dsh-mr-tab{position:relative;z-index:1;padding-inline:2px}
.dsh-ct-hub-tabs .dsh-mr-tab[aria-selected=true]{background:transparent;box-shadow:none}

/* ---------- Toolbar ---------- */
/* The toolbar stays in reach while the list scrolls under it. Its box is 8px
   taller on each side, so a focus ring is never clipped and the blurred
   surface covers what passes beneath; the bottom margin gives that padding
   back to the layout. A negative top margin would be undone by the sticky
   clamp at the top of the scroll area. */
.dsh-ct-hub-toolbar{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:8px;flex:none;margin:0 0 -8px;padding:8px 0;background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 88%,transparent);backdrop-filter:blur(10px)}
.dsh-ct-hub-search{flex:1 1 auto;min-width:0;box-sizing:border-box;height:32px;padding:0 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px}
.dsh-ct-hub-search:focus{outline:none;border-color:var(--dsw-alias-link,#2563eb);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-link,#2563eb) 18%,transparent)}

.dsh-ct-hub-toolbar button{flex:none;white-space:nowrap}
@container (max-width:420px){
  .dsh-ct-hub-toolbar{flex-wrap:wrap;justify-content:flex-end}
  .dsh-ct-hub-toolbar .dsh-ct-hub-search{flex-basis:100%}
  .dsh-ct-hub-toolbar button{padding-inline:10px}
  .dsh-ct-hub-toolbar .dsh-ct-hub-btn-sm{margin-inline-end:auto}
}

/* ---------- Sections and cards ---------- */
.dsh-ct-hub-section{display:flex;flex-direction:column;gap:8px}
.dsh-ct-hub-section-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.dsh-ct-hub-section-title{margin:0;font-size:14px;line-height:20px;font-weight:600}
.dsh-ct-hub-section-count{color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px}
.dsh-ct-hub-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr));gap:10px}
.dsh-ct-hub-item{display:flex;flex-direction:column;gap:8px;min-width:0;padding:12px;border:1px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-1)}
.dsh-ct-hub-item-head{display:flex;align-items:flex-start;gap:10px;min-width:0}
.dsh-ct-hub-avatar{flex:none;display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:9px;background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-label-secondary);font-size:14px;font-weight:600}
.dsh-ct-hub-avatar-expert{background:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 12%,transparent);color:var(--dsw-alias-link,#2563eb)}
.dsh-ct-hub-avatar-skill{background:color-mix(in srgb,var(--dsw-alias-state-success-primary,#16a34a) 14%,transparent);color:color-mix(in srgb,var(--dsw-alias-state-success-primary,#16a34a) 80%,var(--dsw-alias-label-primary))}
.dsh-ct-hub-item-text{display:flex;flex-direction:column;gap:2px;min-width:0}
.dsh-ct-hub-item-name{margin:0;font-size:14px;line-height:20px;font-weight:600;overflow-wrap:anywhere}
.dsh-ct-hub-item-id{color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px;overflow-wrap:anywhere}
.dsh-ct-hub-badges{display:flex;flex-wrap:wrap;gap:6px;overflow-wrap:anywhere}
.dsh-ct-hub-badge{padding:1px 8px;border:1px solid var(--dsw-alias-border-l2);border-radius:11px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
.dsh-ct-hub-badge-warn{color:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 78%,var(--dsw-alias-label-primary,#111827))}
.dsh-ct-hub-badge-error{color:var(--dsw-alias-state-error-primary,#dc2626)}
.dsh-ct-hub-item-desc{margin:0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
.dsh-ct-hub-item-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:auto}
.dsh-ct-hub-btn-sm{height:28px;padding:0 10px;font-size:12px}
/* 「使用」 leads a card without filling it: the one filled button of a tab is
   the toolbar's. */
.dsh-ct-hub-btn-use{color:var(--dsw-alias-link,#2563eb);border-color:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 40%,var(--dsw-alias-border-l2))}
.dsh-ct-hub-empty{display:flex;flex-direction:column;align-items:flex-start;gap:10px;padding:18px 16px;border:1px dashed var(--dsw-alias-border-l2);border-radius:12px}

/* ---------- Dialog content and form fields ---------- */
/* The dialog body scrolls, so a document shown in it is never cut off. */
.dsh-ct-hub-code{margin:0;padding:10px;border-radius:8px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;line-height:18px;white-space:pre-wrap;overflow-wrap:anywhere}
.dsh-ct-hub-detail-desc{display:block;-webkit-line-clamp:unset;overflow:visible}
.dsh-ct-hub-detail-note{display:flex;flex-direction:column;gap:2px}
.dsh-ct-hub-detail-label{color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:16px}
.dsh-ct-hub-field{display:flex;flex-direction:column;gap:4px;overflow-wrap:anywhere}
.dsh-ct-hub-field label{color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
.dsh-ct-hub-field-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.dsh-ct-hub-count{color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:16px;font-variant-numeric:tabular-nums}
.dsh-ct-hub-count-over{color:var(--dsw-alias-state-error-primary,#dc2626)}
.dsh-ct-hub-field input,.dsh-ct-hub-field select,.dsh-ct-hub-field textarea{box-sizing:border-box;width:100%;padding:6px 9px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px}
.dsh-ct-hub-field textarea{min-height:120px;resize:vertical}
.dsh-ct-hub-field input:focus,.dsh-ct-hub-field select:focus,.dsh-ct-hub-field textarea:focus{outline:none;border-color:var(--dsw-alias-link,#2563eb);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-link,#2563eb) 18%,transparent)}
.dsh-ct-hub-field input:disabled{opacity:.6;cursor:default}
.dsh-ct-hub-field-hint{margin:0;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px}
.dsh-ct-hub-field-error{margin:0;color:var(--dsw-alias-state-error-primary,#dc2626);font-size:12px;line-height:18px}
.dsh-ct-hub-checks{display:flex;flex-wrap:wrap;gap:16px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:20px}
.dsh-ct-hub-checks label{display:inline-flex;align-items:center;gap:6px;cursor:pointer}
@media(prefers-reduced-motion:reduce){
  .dsh-ct-hub-panel{animation:none}
  .dsh-ct-hub-tab-indicator{transition:none}
}
`
