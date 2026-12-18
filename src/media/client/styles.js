/**
 * Media-card styles. Everything except the video surface uses DSH CSS tokens;
 * the video element itself gets a black letterbox background so dark/light
 * themes do not change how the frames are presented.
 */
export const MEDIA_CLIENT_STYLES = `
.dsh-media-row{display:flex;flex-direction:column;gap:8px;box-sizing:border-box;width:100%;max-width:560px;padding:10px 12px;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:12px;background:var(--dsw-alias-bg-layer-1,Canvas);color:var(--dsw-alias-label-primary,CanvasText);font:inherit;font-size:13px;line-height:20px;container-type:inline-size}
.dsh-media-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 12px;min-width:0}
.dsh-media-prompt{flex:1 1 220px;min-width:0;margin:0;font-weight:600;overflow-wrap:anywhere;white-space:pre-wrap}
.dsh-media-meta{flex:none;color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:20px}
.dsh-media-status{display:flex;align-items:center;gap:8px;min-width:0;color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px}
.dsh-media-error{color:var(--dsw-alias-state-error-primary,#dc2626);font-size:12px;line-height:18px;overflow-wrap:anywhere}
.dsh-media-warning{padding:8px 10px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 35%,var(--dsw-alias-border-l2,transparent));border-radius:8px;background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 8%,transparent);color:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 78%,var(--dsw-alias-label-primary,CanvasText));font-size:12px;line-height:18px;overflow-wrap:anywhere}
.dsh-media-actions{display:flex;flex-wrap:wrap;gap:6px}
.dsh-media-btn{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;min-height:28px;padding:0 10px;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary,CanvasText);font:inherit;font-size:12px;line-height:18px;cursor:pointer}
.dsh-media-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas)))}
.dsh-media-btn:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:2px}
.dsh-media-btn:disabled{opacity:.5;cursor:default}
.dsh-media-progress{position:relative;flex:1 1 80px;height:4px;min-width:48px;overflow:hidden;border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-label-primary,CanvasText) 12%,transparent)}
.dsh-media-progress::after{content:'';position:absolute;inset:0;width:40%;border-radius:inherit;background:var(--dsw-alias-link,#2563eb);animation:dsh-media-indeterminate 1.4s ease-in-out infinite}
@keyframes dsh-media-indeterminate{0%{transform:translateX(-100%)}100%{transform:translateX(350%)}}
.dsh-media-gallery{display:flex;flex-wrap:wrap;gap:10px;min-width:0}
.dsh-media-figure{display:flex;flex-direction:column;gap:6px;min-width:0;max-width:100%;margin:0}
.dsh-media-thumb-link{display:inline-flex;max-width:100%;border-radius:8px}
.dsh-media-thumb-link:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:2px}
.dsh-media-thumb{display:block;width:auto;height:auto;max-width:min(100%,260px);max-height:260px;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:8px;background:var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas));object-fit:contain}
.dsh-media-video{display:block;width:100%;max-width:520px;max-height:520px;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));border-radius:8px}
.dsh-media-placeholder{color:var(--dsw-alias-label-tertiary,GrayText);font-size:12px;line-height:18px}
.dsh-media-settings-card{min-width:0}
.dsh-media-secret{font-variant-numeric:normal}
@media (pointer:coarse){.dsh-media-btn{min-height:36px}}
@media (prefers-reduced-motion:reduce){.dsh-media-progress::after{animation:none;width:100%;opacity:.5}}
`
