export const HUB_STYLES = `
.dsh-ct-hub{min-width:0;color:var(--dsw-alias-label-primary,CanvasText)}
.dsh-ct-hub-summary{margin:0 0 12px;color:var(--dsw-alias-label-secondary,GrayText);font-size:13px;line-height:20px}
.dsh-ct-hub-tab{display:flex;flex-direction:column;gap:16px;container-type:inline-size;overflow-wrap:anywhere}
.dsh-ct-hub-status{margin:0;color:var(--dsw-alias-label-secondary,GrayText);font-size:13px;line-height:20px}

/* ---------- Toolbar ---------- */
.dsh-ct-hub-toolbar{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:6px;flex:none;margin:0 0 -6px;padding:6px 2px 8px;background:var(--dsw-alias-bg-layer-1,Canvas)}
.dsh-ct-hub-toolbar{flex-wrap:wrap;justify-content:flex-end}
.dsh-ct-hub-toolbar .dsh-ct-hub-search{flex:1 1 142px}
.dsh-ct-hub-toolbar input::-webkit-search-cancel-button{display:none}
.dsh-ct-hub-item-actions [data-ct-icon=info]:first-child{margin-inline-end:auto}
@container (max-width:272px){
  .dsh-ct-hub-toolbar .dsh-ct-hub-search{flex-basis:100%}
  .dsh-ct-hub-toolbar .dsh-ct-hub-btn-sm{margin-inline-end:auto}
}

/* ---------- Sections and cards ---------- */
.dsh-ct-hub-section{display:flex;flex-direction:column;gap:8px}
.dsh-ct-hub-section-head{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}
.dsh-ct-hub-transfer{margin-inline-start:auto;display:flex;gap:6px;flex-wrap:wrap}
.dsh-ct-hub-transfer .dsh-mr-btn{font-size:12px;padding:4px 9px}
.dsh-ct-hub-preview{overflow-wrap:anywhere;max-height:35vh;overflow:auto;padding-inline-start:22px}
.dsh-ct-hub-preview summary{cursor:pointer}
.dsh-ct-hub-section-title{margin:0;font-size:14px;line-height:20px;font-weight:600}
.dsh-ct-hub-section-count{color:var(--dsw-alias-label-tertiary,GrayText);font:500 12px/18px var(--dsw-font-mono,monospace)}
.dsh-ct-hub-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr));gap:12px}
.dsh-ct-hub-item{display:flex;flex-direction:column;gap:9px;min-width:0;padding:16px 16px 10px;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:12px;background:var(--dsw-alias-bg-layer-1,Canvas)}
.dsh-ct-hub-item-head{display:flex;align-items:flex-start;gap:10px;min-width:0}
.dsh-ct-hub-avatar{flex:none;display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:10px;background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas)));color:var(--dsw-alias-label-secondary,GrayText)}
.dsh-ct-hub-avatar svg{width:20px;height:20px}
.dsh-ct-hub-avatar-expert{background:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 12%,transparent);color:var(--dsw-alias-link,#2563eb)}
.dsh-ct-hub-avatar-skill{background:color-mix(in srgb,var(--dsw-alias-state-success-primary,#16a34a) 14%,transparent);color:color-mix(in srgb,var(--dsw-alias-state-success-primary,#16a34a) 80%,var(--dsw-alias-label-primary,CanvasText))}
.dsh-ct-hub-item-text{display:flex;flex-direction:column;gap:2px;min-width:0}
.dsh-ct-hub-item-name{margin:0;font-size:14px;line-height:20px;font-weight:600;overflow-wrap:anywhere}
.dsh-ct-hub-item-id{color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px;overflow-wrap:anywhere}
.dsh-ct-hub-avatar-skill+.dsh-ct-hub-item-text .dsh-ct-hub-item-id{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dsh-ct-hub-badges{display:flex;flex-wrap:wrap;gap:6px;overflow-wrap:anywhere}
.dsh-ct-hub-badges:empty{display:none}
.dsh-ct-hub-badge{padding:1px 7px;border-radius:5px;background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas)));color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px}
.dsh-ct-hub-badge-warn{color:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 78%,var(--dsw-alias-label-primary,#111827))}
.dsh-ct-hub-badge-error{color:var(--dsw-alias-state-error-primary,#dc2626)}
.dsh-ct-hub-item-desc{margin:0;color:var(--dsw-alias-label-secondary,GrayText);font-size:13px;line-height:20px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
.dsh-ct-hub-item-actions{display:flex;align-items:center;gap:4px;flex-wrap:wrap;margin-top:auto;padding-top:6px;border-top:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent))}
.dsh-ct-hub-btn-use{margin-inline-end:auto;color:var(--dsw-alias-link,#2563eb);border-color:transparent;background:color-mix(in srgb,currentColor 9%,transparent)}
.dsh-ct-hub-empty{display:flex;flex-wrap:wrap;overflow-wrap:anywhere;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px;border:1px dashed var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:12px}

/* ---------- Dialog content and form fields ---------- */
/* The dialog body scrolls, so a document shown in it is never cut off. */
.dsh-ct-hub-code{margin:0;padding:10px;border-radius:8px;background:var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas));color:var(--dsw-alias-label-secondary,GrayText);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;line-height:18px;white-space:pre-wrap;overflow-wrap:anywhere}
.dsh-ct-hub-detail-desc{display:block;-webkit-line-clamp:unset;overflow:visible}
.dsh-ct-hub-detail-note{display:flex;flex-direction:column;gap:2px}
.dsh-ct-hub-detail-label{color:var(--dsw-alias-label-tertiary,GrayText);font-size:11px;line-height:16px}
.dsh-ct-hub-field{display:flex;flex-direction:column;gap:4px;overflow-wrap:anywhere}
.dsh-ct-hub-field label{color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px}
.dsh-ct-hub-field-head{display:flex;align-items:baseline;justify-content:space-between;flex-wrap:wrap;gap:8px}
.dsh-ct-hub-count{color:var(--dsw-alias-label-tertiary,GrayText);font-size:11px;line-height:16px;font-variant-numeric:tabular-nums}
.dsh-ct-hub-count-over{color:var(--dsw-alias-state-error-primary,#dc2626)}
.dsh-ct-hub-field input,.dsh-ct-hub-field select,.dsh-ct-hub-field textarea{box-sizing:border-box;width:100%;padding:6px 9px;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:8px;background:var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas));color:var(--dsw-alias-label-primary,CanvasText);font:inherit;font-size:13px;line-height:20px}
.dsh-ct-hub-field textarea{min-height:120px;resize:vertical}
.dsh-ct-hub-field input:focus,.dsh-ct-hub-field select:focus,.dsh-ct-hub-field textarea:focus{outline:none;border-color:var(--dsw-alias-link,#2563eb);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-link,#2563eb) 18%,transparent)}
.dsh-ct-hub-field :is(input,select,textarea):disabled{opacity:.6;cursor:default}
.dsh-ct-hub-field :is(input,select,textarea)[aria-invalid=true]{border-color:var(--dsw-alias-state-error-primary,Firebrick)}
@media (forced-colors:active){.dsh-ct-hub-field :focus-visible{outline:2px solid Highlight;outline-offset:-2px}}
@media (pointer:coarse){.dsh-ct-hub-field :is(input,select),.dsh-ct-hub-checks label{min-height:40px}}
.dsh-ct-hub-field-hint{margin:0;color:var(--dsw-alias-label-tertiary,GrayText);font-size:12px;line-height:18px}
.dsh-ct-hub-field-error{margin:0;color:var(--dsw-alias-state-error-primary,#dc2626);font-size:12px;line-height:18px}
.dsh-ct-hub-checks{display:flex;flex-wrap:wrap;gap:16px;color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:20px}
.dsh-ct-hub-checks label{display:inline-flex;align-items:center;gap:6px;cursor:pointer}
`
