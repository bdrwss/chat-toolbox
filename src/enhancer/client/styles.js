/**
 * The single stylesheet for every plugin surface. Interactive chrome follows
 * the host theme tokens; only artwork (the sparkle gradient) uses fixed colors.
 * Accent/feedback colors use `--dsw-alias-link` / `--dsw-alias-state-business-primary`
 * — the host's `--dsw-alias-brand-primary` resolves to ink, not business blue.
 * Guards (`var(--token, fallback)`) keep the UI readable if a token is renamed.
 */
export const STYLES = `
  /* ---------- Composer button ---------- */
  .dsh-pe-button{position:relative;display:inline-flex;align-items:center;justify-content:center;flex:none;width:30px;height:30px;padding:0;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;outline-offset:2px;transition:background-color .18s ease,color .18s ease,box-shadow .18s ease,transform .12s ease}
  .dsh-pe-button::before{content:'';position:absolute;inset:-6px}
  .dsh-pe-button:hover:not([aria-disabled='true']){background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-link,#2563eb);box-shadow:0 0 0 1px color-mix(in srgb,var(--dsw-alias-link,#2563eb) 22%,transparent),0 2px 10px -2px color-mix(in srgb,var(--dsw-alias-link,#2563eb) 45%,transparent)}
  .dsh-pe-button:hover:not([aria-disabled='true']) .dsh-pe-icon-sparkle{transform:scale(1.14) rotate(8deg)}
  .dsh-pe-icon-sparkle{display:block;transition:transform .22s ease}
  .dsh-pe-button[aria-disabled='true']{opacity:.45;cursor:default}
  .dsh-pe-button:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:2px}
  .dsh-pe-button:active:not([aria-disabled='true']){transform:scale(.92)}
  .dsh-pe-button--busy{color:var(--dsw-alias-link,#2563eb)}
  .dsh-pe-button--busy:hover{color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,transparent);box-shadow:0 0 0 1px color-mix(in srgb,var(--dsw-alias-state-error-primary) 25%,transparent)}
  .dsh-pe-button--undo{color:var(--dsw-alias-state-success-primary)}
  .dsh-pe-button--undo:hover{color:var(--dsw-alias-state-success-primary);background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 12%,transparent);box-shadow:0 0 0 1px color-mix(in srgb,var(--dsw-alias-state-success-primary) 30%,transparent),0 2px 10px -2px color-mix(in srgb,var(--dsw-alias-state-success-primary) 45%,transparent)}
  .dsh-pe-spinner{animation:dsh-pe-spin .8s linear infinite;transform-origin:center}
  @keyframes dsh-pe-spin{to{transform:rotate(360deg)}}
  @media (prefers-reduced-motion:reduce){.dsh-pe-spinner{animation-duration:2.4s}.dsh-pe-icon-sparkle{transition:none}.dsh-pe-button{transition:none}}

  /* ---------- Rule badge and picker ---------- */
  .dsh-pe-owner-anchor{position:absolute;width:1px;height:1px;overflow:hidden;pointer-events:none}
  .dsh-pe-control{position:relative;display:inline-flex;align-items:center;flex:none}
  .dsh-pe-rule-trigger{position:absolute;right:-3px;bottom:-3px;display:inline-flex;align-items:center;justify-content:center;min-width:15px;height:15px;padding:0 3px;border:1px solid var(--dsw-alias-bg-base,#fff);border-radius:6px;background:var(--dsw-alias-bg-layer-2,#f3f4f6);color:var(--dsw-alias-label-secondary);font:600 9px/13px var(--dsw-font-family,system-ui,sans-serif);letter-spacing:-.02em;cursor:pointer;transition:background-color .16s ease,color .16s ease,border-color .16s ease}
  .dsh-pe-rule-trigger:hover:not(:disabled),.dsh-pe-rule-trigger.is-open{background:var(--dsw-alias-link,#2563eb);border-color:var(--dsw-alias-link,#2563eb);color:#fff}
  .dsh-pe-rule-trigger:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:1px}
  .dsh-pe-rule-trigger:disabled{opacity:.55;cursor:default}
  .dsh-pe-rule-picker{box-sizing:border-box;display:flex;flex-direction:column;gap:6px;max-height:min(440px,calc(100vh - 96px));padding:10px;border:1px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-1,#fff);box-shadow:0 12px 36px rgba(15,23,42,.2);color:var(--dsw-alias-label-primary);font-size:13px}
  .dsh-pe-rule-picker-title{padding:2px 6px 4px;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px;font-weight:600}
  .dsh-pe-rule-list{display:flex;flex-direction:column;gap:2px;min-height:0;overflow-y:auto;overscroll-behavior:contain}
  .dsh-pe-rule-option{display:flex;align-items:center;gap:9px;width:100%;min-height:34px;padding:5px 8px;border:0;border-radius:8px;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
  .dsh-pe-rule-option.is-highlighted,.dsh-pe-rule-option:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(37,99,235,.08))}
  .dsh-pe-rule-option.is-active{color:var(--dsw-alias-link,#2563eb);font-weight:600}
  .dsh-pe-rule-badge{display:inline-flex;align-items:center;justify-content:center;flex:none;min-width:24px;height:20px;padding:0 5px;border:1px solid var(--dsw-alias-border-l2);border-radius:6px;color:var(--dsw-alias-label-secondary);font-size:10px;line-height:1}
  .dsh-pe-rule-option.is-active .dsh-pe-rule-badge{border-color:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 40%,transparent);color:var(--dsw-alias-link,#2563eb)}
  .dsh-pe-rule-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .dsh-pe-rule-check{flex:none;color:var(--dsw-alias-link,#2563eb)}
  .dsh-pe-rule-hint{padding:5px 6px 1px;border-top:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary));font-size:11px;line-height:16px}
  .dsh-pe-rule-error{margin:0;padding:4px 6px;color:var(--dsw-alias-state-error-primary);font-size:12px;line-height:18px}
  .dsh-pe-sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
  @media(max-width:480px){.dsh-pe-rule-picker{max-height:min(400px,calc(100vh - 72px))}}
  @media (prefers-reduced-motion:reduce){.dsh-pe-rule-trigger{transition:none}}

  /* ---------- Tooltip ---------- */
  .dsh-pe-tooltip{position:fixed;z-index:10001;max-width:min(280px,calc(100vw - 16px));padding:6px 10px;border-radius:8px;background:var(--dsw-alias-tooltip-bg,#1f2937);box-shadow:0 4px 16px rgba(0,0,0,.25);color:var(--dsw-alias-tooltip-label,#fff);font-size:12px;line-height:18px;pointer-events:none;animation:dsh-pe-tooltip-in .16s ease}
  .dsh-pe-tooltip::after{content:'';position:absolute;left:50%;margin-left:-4px;width:8px;height:8px;transform:rotate(45deg);background:inherit}
  .dsh-pe-tooltip--above::after{bottom:-4px}
  .dsh-pe-tooltip--below::after{top:-4px}
  @keyframes dsh-pe-tooltip-in{from{opacity:0}to{opacity:1}}
  @media (prefers-reduced-motion:reduce){.dsh-pe-tooltip{animation:none}}

  /* ---------- Toast ---------- */
  .dsh-pe-toast{position:fixed;z-index:10000;left:50%;bottom:28px;transform:translateX(-50%);display:flex;align-items:center;gap:10px;max-width:calc(100vw - 32px);padding:10px 10px 10px 14px;border:1px solid var(--dsw-alias-toast-border,#374151);border-radius:12px;background:var(--dsw-alias-toast-bg,#1f2937);box-shadow:0 4px 16px rgba(0,0,0,.25);color:var(--dsw-alias-toast-label,#fff);font-size:13px;line-height:20px;animation:dsh-pe-toast-in .22s cubic-bezier(.2,.9,.3,1.15)}
  @keyframes dsh-pe-toast-in{from{opacity:0;transform:translate(-50%,10px)}to{opacity:1;transform:translate(-50%,0)}}
  .dsh-pe-toast-icon{flex:none;display:inline-flex;align-items:center;justify-content:center}
  .dsh-pe-toast-error{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 45%,#374151)}
  .dsh-pe-toast-error .dsh-pe-toast-icon{color:var(--dsw-alias-state-error-primary)}
  .dsh-pe-toast-success{border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 45%,#374151)}
  .dsh-pe-toast-success .dsh-pe-toast-icon{color:var(--dsw-alias-state-success-primary)}
  .dsh-pe-toast-info{border-color:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 45%,#374151)}
  .dsh-pe-toast-info .dsh-pe-toast-icon{color:var(--dsw-alias-link,#2563eb)}
  .dsh-pe-toast-body{display:flex;flex-direction:column;gap:6px;min-width:0;flex:1}
  .dsh-pe-toast-text{min-width:0;overflow-wrap:anywhere}
  .dsh-pe-toast-toggle{padding:0;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;text-decoration:underline;text-decoration-style:dotted;text-underline-offset:3px}
  .dsh-pe-toast-toggle:focus-visible,.dsh-pe-toast-copy:focus-visible{outline:2px solid var(--dsw-focus-ring-color,#93c5fd);outline-offset:2px;border-radius:4px}
  .dsh-pe-toast-detail{display:flex;flex-direction:column;align-items:flex-start;gap:6px;padding:8px 10px;border:1px solid color-mix(in srgb,#fff 16%,transparent);border-radius:8px;background:color-mix(in srgb,#000 18%,transparent);font-size:12px;line-height:18px}
  .dsh-pe-toast-detail code{padding:1px 6px;border-radius:5px;background:color-mix(in srgb,#fff 12%,transparent);font-family:var(--dsw-font-mono,ui-monospace,SFMono-Regular,Consolas,monospace);font-size:11px;overflow-wrap:anywhere}
  .dsh-pe-toast-copy{padding:2px 8px;border:1px solid color-mix(in srgb,#fff 24%,transparent);border-radius:6px;background:transparent;color:inherit;font:inherit;font-size:11px;line-height:16px;cursor:pointer}
  .dsh-pe-toast-copy:hover{background:color-mix(in srgb,#fff 10%,transparent)}
  .dsh-pe-toast.is-expanded{align-items:flex-start;max-width:min(560px,calc(100vw - 32px))}
  .dsh-pe-toast.is-expanded>.dsh-pe-toast-icon{margin-top:2px}
  @media(max-width:480px){.dsh-pe-toast{bottom:16px;max-width:calc(100vw - 24px)}.dsh-pe-toast.is-expanded{max-width:calc(100vw - 24px)}}
  @media (prefers-reduced-motion:reduce){.dsh-pe-toast{animation:none}}

  /* ---------- General settings row ---------- */
  .dsh-pe-settings-row{display:flex;flex-direction:column;width:100%;border-bottom:.5px solid var(--dsw-alias-border-l2)}
  .dsh-pe-settings-link{display:flex;align-items:center;justify-content:space-between;gap:24px;width:100%;padding:16px 0;border:0;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;text-align:left;cursor:pointer;border-radius:8px;transition:background-color .16s ease}
  .dsh-pe-settings-link:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(38,49,72,.06))}
  .dsh-pe-settings-link:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:2px}
  .dsh-pe-settings-text{display:flex;flex-direction:column;gap:4px;min-width:0}
  .dsh-pe-settings-title{font-size:14px;line-height:22px}
  .dsh-pe-settings-desc{color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
  .dsh-pe-settings-value{display:inline-flex;align-items:center;gap:6px;flex:none;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;padding:4px 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:999px;background:var(--dsw-alias-bg-layer-1)}
  .dsh-pe-settings-value-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}

  /* ---------- Settings page ---------- */
  .dsh-pe-settings-page{display:flex;flex-direction:column;gap:14px;width:100%;max-width:760px;container-type:inline-size;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}
  .dsh-pe-header{display:flex;flex-direction:row;align-items:flex-start;gap:14px}
  .dsh-pe-header-icon{flex:none;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border:1px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-1)}
  .dsh-pe-head{display:flex;flex-direction:column;gap:6px;min-width:0}
  .dsh-pe-head h2{margin:0;font-size:20px;line-height:28px;font-weight:600}
  .dsh-pe-head p{margin:0;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px}

  .dsh-pe-panel{display:flex;flex-direction:column;gap:16px;padding:16px;border:1px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-1);box-shadow:none}
  .dsh-pe-panel-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
  .dsh-pe-panel-head .dsh-pe-head{flex:1 1 260px;min-width:0;gap:3px}
  .dsh-pe-panel-head .dsh-pe-head p{font-size:12px;line-height:18px}
  .dsh-pe-panel-head .dsh-pe-head strong{font-size:14px;line-height:20px;font-weight:600}
  .dsh-pe-panel-controls{display:flex;flex-wrap:wrap;align-items:center;gap:4px;max-width:100%}
  .dsh-pe-summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px 18px;padding:10px 12px;border-radius:9px;background:color-mix(in srgb,var(--dsw-alias-label-primary) 4%,transparent)}
  .dsh-pe-summary-row{display:grid;gap:2px;align-content:start;min-width:0}
  .dsh-pe-summary-label{font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
  .dsh-pe-summary-value{font-size:13px;line-height:20px;color:var(--dsw-alias-label-primary);word-break:break-word}
  .dsh-pe-summary-prompt{grid-column:1/-1;grid-template-columns:auto minmax(0,1fr);gap:12px;padding-top:8px;border-top:1px solid var(--dsw-alias-border-l2)}
  .dsh-pe-summary-prompt .dsh-pe-summary-value{white-space:pre-wrap;font-family:inherit}

  .dsh-pe-preferences{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
  .dsh-pe-context-card{display:flex;flex-direction:column;gap:12px;min-width:0;padding:16px;border:1px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-1)}
  .dsh-pe-preferences-title{color:var(--dsw-alias-label-primary);font-size:14px;line-height:20px;font-weight:600}
  .dsh-pe-context-toggle,.dsh-pe-document-limit{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 8px;align-items:start}
  .dsh-pe-context-toggle-text{display:contents}
  .dsh-pe-context-toggle-text .dsh-pe-hint{grid-area:2/1/3/-1}
  .dsh-pe-context-toggle-title{color:var(--dsw-alias-label-primary);font-size:13px;line-height:20px;font-weight:500;cursor:pointer}
  .dsh-pe-context-toggle .dsh-pe-switch{flex:none;margin-top:2px}
  .dsh-pe-document-limit{align-items:center;padding-top:10px;border-top:1px solid var(--dsw-alias-border-l2)}
  .dsh-pe-document-limit-select{flex:none;min-width:0;width:92px;max-width:100%;margin-inline-start:auto;height:32px;padding:0 8px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;cursor:pointer}
  .dsh-pe-document-limit-select:disabled{opacity:.5;cursor:default}
  .dsh-pe-document-limit-select:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:2px}
  .dsh-pe-shortcut-preference{display:flex;flex-direction:column;gap:8px;padding-top:12px;border-top:1px solid var(--dsw-alias-border-l2)}
  .dsh-pe-shortcut-binding{display:flex;align-items:center;gap:4px;flex-wrap:wrap}
  .dsh-pe-shortcut-keys{display:inline-flex;align-items:center;min-height:26px;max-width:100%;padding:2px 9px;margin-inline-end:6px;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2);border-bottom-width:2px;border-radius:6px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:500 12px/18px var(--dsw-font-mono,ui-monospace,Consolas,monospace)}
  .dsh-pe-shortcut-button{min-height:28px;max-width:100%;overflow-wrap:anywhere}
  .dsh-pe-shortcut-button[aria-pressed='true']{border-color:var(--dsw-alias-link,#2563eb);color:var(--dsw-alias-link,#2563eb);background:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 9%,transparent)}
  .dsh-pe-shortcut-message{margin:0;flex-basis:100%}
  .dsh-pe-changelog{display:flex;flex-direction:column;border:1px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-1);overflow:hidden}
  .dsh-pe-changelog-toggle{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;padding:13px 16px;border:0;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-weight:600;font-size:13px;line-height:20px;text-align:left;cursor:pointer}
  .dsh-pe-changelog-toggle:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(38,49,72,.06))}
  .dsh-pe-changelog-toggle:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:-2px}
  .dsh-pe-changelog-body{display:flex;flex-direction:column;gap:8px;padding:0 16px 14px;border-top:1px solid var(--dsw-alias-border-l2)}
  .dsh-pe-changelog-text{max-height:420px;overflow:auto;margin:12px 0 0;padding:12px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font:12px/19px var(--dsw-font-mono,ui-monospace,SFMono-Regular,Consolas,monospace);white-space:pre-wrap;overflow-wrap:anywhere;tab-size:2}
  .dsh-pe-changelog-empty{display:flex;align-items:center;flex-wrap:wrap;gap:10px;padding-top:12px}
  .dsh-pe-changelog-empty p{margin:0}

  .dsh-pe-switch{position:relative;display:inline-flex;flex:none;width:36px;height:20px;cursor:pointer}
  .dsh-pe-switch input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
  .dsh-pe-switch-track{position:absolute;inset:0;border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-label-primary) 18%,transparent);transition:background-color .16s ease}
  .dsh-pe-switch-track::after{content:'';position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.18);transition:transform .16s ease}
  .dsh-pe-switch input:checked+.dsh-pe-switch-track{background:var(--dsw-alias-link,#2563eb)}
  .dsh-pe-switch input:checked+.dsh-pe-switch-track::after{transform:translateX(16px)}
  .dsh-pe-switch input:focus-visible+.dsh-pe-switch-track{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:2px}
  .dsh-pe-switch input:disabled{cursor:default}
  .dsh-pe-switch input:disabled+.dsh-pe-switch-track{opacity:.5}

  .dsh-pe-select-wrap{position:relative;display:inline-flex;align-items:center;flex:none;max-width:100%}
  .dsh-pe-select-chevron{position:absolute;right:9px;top:50%;transform:translateY(-50%);pointer-events:none;color:var(--dsw-alias-label-secondary);display:inline-flex}
  .dsh-pe-profile-select{box-sizing:border-box;appearance:none;height:34px;width:178px;max-width:100%;padding:0 30px 0 12px;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;overflow:hidden;text-overflow:ellipsis;cursor:pointer;transition:border-color .16s ease,box-shadow .16s ease,background-color .16s ease}
  .dsh-pe-profile-select:hover:not(:disabled){border-color:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 45%,var(--dsw-alias-border-l2))}
  .dsh-pe-profile-select:disabled{opacity:.5;cursor:default}
  .dsh-pe-icon-btn{display:inline-flex;align-items:center;justify-content:center;flex:none;width:32px;height:32px;padding:0;border:1px solid transparent;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;cursor:pointer}
  .dsh-pe-icon-btn:where(:not(.dsh-pe-icon-btn-danger,.dsh-pe-icon-btn-primary)):hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-link,#2563eb)}
  .dsh-pe-icon-btn:active:not(:disabled){opacity:.7}
  .dsh-pe-icon-btn svg{width:16px;height:16px}
  #dsh-pe-add-profile:enabled,#dsh-pe-edit-profile[aria-expanded=true]{background:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 10%,transparent);color:var(--dsw-alias-link,#2563eb)}
  .dsh-pe-icon-btn:disabled{opacity:.5;cursor:default}
  .dsh-pe-model-status{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
  .dsh-pe-profile-select:focus-visible,.dsh-pe-icon-btn:focus-visible,.dsh-pe-btn:focus-visible,.dsh-pe-field input:focus-visible,.dsh-pe-field select:focus-visible,.dsh-pe-field textarea:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:2px}

  .dsh-pe-badge{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:32px;padding:5px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:999px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-link,#2563eb);font-size:13px;line-height:20px;font-weight:500;white-space:nowrap}
  .dsh-pe-badge-warn{border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 35%,var(--dsw-alias-border-l2));background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 10%,var(--dsw-alias-bg-layer-1));color:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 78%,var(--dsw-alias-label-primary,#111827))}

  .dsh-pe-editor{display:flex;flex-direction:column;gap:14px;padding-top:14px;border-top:1px solid var(--dsw-alias-border-l2)}
  .dsh-pe-prompt-box{display:flex;flex-direction:column;gap:10px;padding:12px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:color-mix(in srgb,var(--dsw-alias-label-primary) 3%,var(--dsw-alias-bg-layer-1))}
  .dsh-pe-prompt-box textarea{background:var(--dsw-alias-bg-layer-1)}
  .dsh-pe-fields{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}
  .dsh-pe-field{display:flex;flex-direction:column;gap:6px;min-width:0}
  .dsh-pe-field-wide{grid-column:1/-1}
  .dsh-pe-field label{color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
  .dsh-pe-field input,.dsh-pe-field select,.dsh-pe-field textarea{box-sizing:border-box;width:100%;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;padding:8px 10px;transition:border-color .16s ease,box-shadow .16s ease,background-color .16s ease}
  .dsh-pe-field input:hover:not(:disabled):not([readonly]),.dsh-pe-field select:hover:not(:disabled),.dsh-pe-field textarea:hover:not(:disabled):not([readonly]){border-color:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 45%,var(--dsw-alias-border-l2))}
  .dsh-pe-field input:focus,.dsh-pe-field select:focus,.dsh-pe-field textarea:focus{outline:none;border-color:var(--dsw-alias-link,#2563eb);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-link,#2563eb) 18%,transparent)}
  .dsh-pe-field textarea{min-height:220px;resize:vertical;white-space:pre-wrap}
  .dsh-pe-field input[readonly],.dsh-pe-field textarea[readonly]{color:var(--dsw-alias-label-secondary);cursor:default;background:var(--dsw-alias-bg-layer-1)}
  .dsh-pe-field input[aria-invalid='true'],.dsh-pe-field select[aria-invalid='true'],.dsh-pe-field textarea[aria-invalid='true']{border-color:var(--dsw-alias-state-error-primary);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-state-error-primary) 15%,transparent)}
  .dsh-pe-hint{margin:0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
  .dsh-pe-hint-warn{color:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 78%,var(--dsw-alias-label-primary,#111827))}
  .dsh-pe-char-count{margin:0;text-align:right;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;font-variant-numeric:tabular-nums}
  .dsh-pe-actions{display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:8px;position:sticky;bottom:0;z-index:2;padding:10px 0 2px;background:var(--dsw-alias-bg-layer-1);border-top:1px solid var(--dsw-alias-border-l2)}
  .dsh-pe-icon-btn-danger{color:var(--dsw-alias-state-error-primary,#dc2626);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 38%,var(--dsw-alias-border-l2))}
  .dsh-pe-icon-btn-danger:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 10%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 55%,var(--dsw-alias-border-l2));box-shadow:0 2px 10px -2px color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 35%,transparent)}
  .dsh-pe-icon-btn-danger-confirm{background:var(--dsw-alias-state-error-primary,#dc2626);border-color:transparent;color:#fff;box-shadow:0 0 0 2px color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 28%,transparent)}
  .dsh-pe-icon-btn-danger-confirm:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 84%,#000);border-color:transparent;color:#fff}
  .dsh-pe-icon-btn-primary{background:var(--dsw-alias-link,#2563eb);border-color:transparent;color:#fff}
  .dsh-pe-icon-btn-primary:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 86%,#000);border-color:transparent;color:#fff;box-shadow:0 4px 12px -2px color-mix(in srgb,var(--dsw-alias-link,#2563eb) 45%,transparent)}
  .dsh-pe-icon-btn-primary:disabled{background:color-mix(in srgb,var(--dsw-alias-link,#2563eb) 45%,transparent);color:#fff;opacity:.7}
  @media(pointer:coarse){.dsh-pe-icon-btn{width:40px;height:40px}}
  .dsh-pe-actions-status{margin:0 auto 0 0}
  .dsh-pe-actions .dsh-pe-badge{margin-right:auto}
  .dsh-pe-actions-note{text-align:right}

  .dsh-pe-btn{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:32px;padding:5px 12px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;cursor:pointer;transition:background-color .16s ease,border-color .16s ease,color .16s ease,box-shadow .16s ease,transform .1s ease}
  .dsh-pe-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,rgba(38,49,72,.06))}
  .dsh-pe-btn:active:not(:disabled){transform:translateY(.5px)}
  .dsh-pe-btn:disabled{opacity:.5;cursor:default;box-shadow:none}
  .dsh-pe-btn-secondary{border-color:color-mix(in srgb,var(--dsw-alias-label-primary,#111827) 18%,var(--dsw-alias-border-l2,#d1d5db));background:color-mix(in srgb,var(--dsw-alias-label-primary,#111827) 10%,var(--dsw-alias-bg-layer-1,#fff));color:var(--dsw-alias-label-primary);font-weight:500;box-shadow:0 1px 2px rgba(0,0,0,.05)}
  .dsh-pe-btn-secondary:hover:not(:disabled){border-color:color-mix(in srgb,var(--dsw-alias-label-primary,#111827) 26%,var(--dsw-alias-border-l2,#d1d5db));background:color-mix(in srgb,var(--dsw-alias-label-primary,#111827) 16%,var(--dsw-alias-bg-layer-1,#fff));box-shadow:0 3px 8px -2px rgba(0,0,0,.12);transform:translateY(-.5px)}
  .dsh-pe-btn-secondary:active:not(:disabled){border-color:color-mix(in srgb,var(--dsw-alias-label-primary,#111827) 32%,var(--dsw-alias-border-l2,#d1d5db));background:color-mix(in srgb,var(--dsw-alias-label-primary,#111827) 22%,var(--dsw-alias-bg-layer-1,#fff));box-shadow:inset 0 1px 3px rgba(0,0,0,.14);transform:translateY(1px) scale(.98)}
  .dsh-pe-btn-primary{border-color:transparent;background:linear-gradient(135deg,var(--dsw-alias-link,#2563eb),color-mix(in srgb,var(--dsw-alias-link,#2563eb) 55%,var(--dsw-alias-state-business-primary,#3964FE)));color:#fff;font-weight:500;box-shadow:0 1px 2px rgba(0,0,0,.08)}
  .dsh-pe-btn-primary:hover:not(:disabled){background:linear-gradient(135deg,color-mix(in srgb,var(--dsw-alias-link,#2563eb) 88%,var(--dsw-alias-label-primary,#000)),color-mix(in srgb,var(--dsw-alias-link,#2563eb) 50%,var(--dsw-alias-state-business-primary,#3964FE)));color:#fff;box-shadow:0 4px 12px -2px color-mix(in srgb,var(--dsw-alias-link,#2563eb) 45%,transparent);transform:translateY(-.5px)}
  .dsh-pe-btn-primary:active:not(:disabled){background:linear-gradient(135deg,color-mix(in srgb,var(--dsw-alias-link,#2563eb) 74%,var(--dsw-alias-label-primary,#000)),color-mix(in srgb,var(--dsw-alias-link,#2563eb) 42%,var(--dsw-alias-state-business-primary,#3964FE)));color:#fff;box-shadow:inset 0 1px 3px rgba(0,0,0,.28);transform:translateY(1px) scale(.98)}
  .dsh-pe-btn-primary:focus-visible{outline-color:var(--dsw-alias-link,#2563eb)}
  .dsh-pe-btn-danger{border-color:var(--dsw-alias-state-error-primary,#dc2626);background:var(--dsw-alias-state-error-primary,#dc2626);color:#fff;font-weight:500;box-shadow:0 1px 2px rgba(0,0,0,.08)}
  .dsh-pe-btn-danger:hover:not(:disabled){border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 85%,#000);background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 85%,#000);color:#fff;box-shadow:0 4px 12px -2px color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 45%,transparent);transform:translateY(-.5px)}
  .dsh-pe-btn-danger:active:not(:disabled){border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 70%,#000);background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 70%,#000);color:#fff;box-shadow:inset 0 1px 3px rgba(0,0,0,.28);transform:translateY(1px) scale(.98)}
  .dsh-pe-btn-danger:focus-visible{outline-color:var(--dsw-alias-state-error-primary,#dc2626)}
  .dsh-pe-btn-danger-confirm{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 82%,#000);background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 82%,#000);box-shadow:0 0 0 2px color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 28%,transparent)}
  .dsh-pe-btn-danger-confirm:hover:not(:disabled){border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 74%,#000);background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 74%,#000);box-shadow:0 4px 12px -2px color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 52%,transparent)}
  .dsh-pe-btn-danger-confirm:active:not(:disabled){border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 64%,#000);background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 64%,#000);box-shadow:inset 0 1px 3px rgba(0,0,0,.32);transform:translateY(1px) scale(.98)}
  .dsh-pe-btn-link{padding:0;border:0;min-height:auto;background:transparent;color:var(--dsw-alias-link,#2563eb);text-decoration:underline}
  .dsh-pe-btn-link:hover:not(:disabled){background:transparent}
  .dsh-pe-btn-link:active:not(:disabled){transform:none}

  .dsh-pe-notices{display:flex;flex-direction:column;gap:10px}
  .dsh-pe-notice{display:flex;align-items:flex-start;gap:8px;padding:9px 12px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;font-size:12px;line-height:18px;animation:dsh-pe-notice-in .18s ease}
  @keyframes dsh-pe-notice-in{from{opacity:0;transform:translateY(-3px)}to{opacity:1;transform:none}}
  @media (prefers-reduced-motion:reduce){.dsh-pe-notice{animation:none}}
  .dsh-pe-notice-icon{flex:none;margin-top:2px;display:inline-flex}
  .dsh-pe-notice-ok{color:color-mix(in srgb,var(--dsw-alias-state-success-primary,#16a34a) 78%,var(--dsw-alias-label-primary,#111827));border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 35%,var(--dsw-alias-border-l2));background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 8%,transparent)}
  .dsh-pe-notice-ok .dsh-pe-notice-icon{color:var(--dsw-alias-state-success-primary)}
  .dsh-pe-notice-error{color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#dc2626) 85%,var(--dsw-alias-label-primary,#111827));border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 35%,var(--dsw-alias-border-l2));background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 8%,transparent)}
  .dsh-pe-notice-error .dsh-pe-notice-icon{color:var(--dsw-alias-state-error-primary)}
  .dsh-pe-notice-warn{color:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 78%,var(--dsw-alias-label-primary,#111827));border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 35%,var(--dsw-alias-border-l2));background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 8%,transparent)}
  .dsh-pe-notice-warn .dsh-pe-notice-icon{color:var(--dsw-alias-state-warn-primary,#d97706)}

  .dsh-pe-readonly{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px}
  .dsh-pe-readonly-item{display:flex;flex-direction:column;gap:4px;padding:12px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-2)}
  .dsh-pe-readonly-item span:first-child{color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
  .dsh-pe-readonly-item span:last-child{font-size:13px;line-height:20px}
  .dsh-pe-prompt-head{display:flex;align-items:center;justify-content:space-between;gap:12px}
  .dsh-pe-prompt-head strong{font-size:13px;line-height:20px;font-weight:600}
  .dsh-pe-loading{display:flex;align-items:center;gap:8px;padding:12px 0;color:var(--dsw-alias-label-secondary);font-size:13px}
  .dsh-pe-loading::before{content:'';flex:none;width:14px;height:14px;border-radius:50%;border:2px solid var(--dsw-alias-border-l2);border-top-color:var(--dsw-alias-link,#2563eb);animation:dsh-pe-spin .8s linear infinite}
  @media (prefers-reduced-motion:reduce){
    .dsh-pe-btn,.dsh-pe-profile-select,.dsh-pe-switch-track,.dsh-pe-switch-track::after{transition:none}
    .dsh-pe-loading::before{animation:none}
  }
  @media (forced-colors:active){.dsh-pe-switch input{opacity:1}.dsh-pe-switch-track{display:none}}
  .dsh-pe-preview{display:flex;flex-direction:column;gap:8px;margin-top:14px;padding:14px;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-layer-1)}
.dsh-pe-preview-head{display:flex;flex-direction:column;gap:2px}
.dsh-pe-preview-head strong{font-size:13px;font-weight:600}
.dsh-pe-preview-label{color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
.dsh-pe-preview-input,.dsh-pe-preview-output{box-sizing:border-box;width:100%;padding:8px 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-2);color:inherit;font:inherit;font-size:13px;line-height:20px;resize:vertical}
.dsh-pe-preview-input:focus{outline:none;border-color:var(--dsw-alias-link,#2563eb);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-link,#2563eb) 18%,transparent)}
.dsh-pe-preview-output{min-height:120px;color:var(--dsw-alias-label-secondary);cursor:default;background:var(--dsw-alias-bg-layer-1)}
.dsh-pe-preview-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.dsh-pe-preview-result{display:flex;flex-direction:column;gap:6px}
@container (max-width:680px){
  .dsh-pe-panel,.dsh-pe-context-card{gap:10px;padding:14px}
  .dsh-pe-panel-head{gap:8px}
  .dsh-pe-panel-controls{width:100%}
  .dsh-pe-select-wrap{flex:1 1 140px;min-width:0}
  .dsh-pe-profile-select{width:100%;min-width:0}
}
@container (max-width:539px){
  .dsh-pe-preferences{grid-template-columns:minmax(0,1fr)}
}
@container (max-width:490px){
  .dsh-pe-fields,.dsh-pe-readonly,.dsh-pe-summary{grid-template-columns:minmax(0,1fr)}
  .dsh-pe-summary-row{grid-template-columns:minmax(0,38%) minmax(0,1fr);gap:12px}
  .dsh-pe-summary-prompt{grid-template-columns:1fr;gap:4px}
  .dsh-pe-select-wrap{flex-basis:100%}
  .dsh-pe-panel,.dsh-pe-context-card{padding:12px}
  .dsh-pe-prompt-head{flex-wrap:wrap}
}
@media(max-width:767px){.dsh-pe-settings-link{gap:12px}.dsh-pe-settings-value{max-width:46%;text-align:right}}
`
