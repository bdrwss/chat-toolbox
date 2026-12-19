/**
 * Message recall UI styles. Every colour resolves from host theme tokens so the
 * UI tracks light and dark themes without hardcoded values.
 */

import { DIALOG_STYLES } from '../shared/dialog.js'

const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)'

export const MESSAGE_RECALL_STYLES = `
.dsh-mr-user-row {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
}

.dsh-mr-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  height: calc(28px + var(--dsh-content-font-delta, 0px));
}

.dsh-mr-time {
  padding-inline-end: 12px;
  font-size: var(--dsh-content-font-size-secondary, 13px);
  line-height: calc(24px + var(--dsh-content-font-delta, 0px));
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary,GrayText));
  white-space: nowrap;
}

.dsh-mr-source {
  max-width: 100%;
  overflow-wrap: anywhere;
  color: var(--dsw-alias-label-secondary, GrayText);
  font-size: var(--dsh-content-font-size-secondary, 13px);
}

.dsh-mr-actions {
  opacity: 0.55;
  transition: opacity 80ms ease;
}

.dsh-mr-user-row:is(:hover, :focus-within) .dsh-mr-actions,
.dsh-mr-actions[data-busy='true'] {
  opacity: 1;
}

.dsh-mr-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: calc(28px + var(--dsh-content-font-delta, 0px));
  height: calc(28px + var(--dsh-content-font-delta, 0px));
  padding: 6px;
  border: none;
  border-radius: var(--dsw-radius-sm, 8px);
  background: transparent;
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary,GrayText));
  cursor: pointer;
  transition: background-color 100ms ease, color 100ms ease, opacity 100ms ease;
}

.dsh-mr-action:active:not([aria-disabled='true']) {
  background: var(--dsw-alias-interactive-bg-hover-solid, color-mix(in srgb, CanvasText 12%, transparent));
}

.dsh-mr-action svg {
  width: calc(15px + var(--dsh-content-font-delta, 0px));
  height: calc(15px + var(--dsh-content-font-delta, 0px));
}

@media (hover: hover) and (pointer: fine) {
  .dsh-mr-action:hover:not([aria-disabled='true']) {
    background: var(--dsw-alias-interactive-bg-hover, color-mix(in srgb, var(--dsw-alias-label-primary,CanvasText) 7%, transparent));
    color: var(--dsw-alias-label-secondary,GrayText);
  }
}

.dsh-mr-action:focus-visible {
  outline: var(--dsw-focus-ring-width, 1.5px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary,Highlight)));
  outline-offset: 2px;
}

.dsh-mr-action[aria-disabled='true'] {
  opacity: 0.45;
  cursor: default;
}

.dsh-mr-header-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 28px;
  height: 28px;
  padding: 0;
  border: none;
  border-radius: var(--dsw-radius-sm, 8px);
  background: transparent;
  color: var(--dsw-alias-label-secondary,GrayText);
  cursor: pointer;
  transition: background-color 100ms ease, color 100ms ease, opacity 100ms ease;
}

.dsh-mr-header-btn:active:not([aria-disabled='true']) {
  background: var(--dsw-alias-interactive-bg-hover-solid, color-mix(in srgb, CanvasText 12%, transparent));
}

.dsh-mr-header-btn svg {
  width: 15px;
  height: 15px;
}

@media (hover: hover) and (pointer: fine) {
  .dsh-mr-header-btn:hover:not([aria-disabled='true']) {
    background: var(--dsw-alias-interactive-bg-hover, color-mix(in srgb, var(--dsw-alias-label-primary,CanvasText) 7%, transparent));
    color: var(--dsw-alias-label-primary,CanvasText);
  }
}

.dsh-mr-header-btn:focus-visible {
  outline: var(--dsw-focus-ring-width, 1.5px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary,Highlight)));
  outline-offset: 2px;
}

.dsh-mr-header-btn[aria-disabled='true'] {
  opacity: 0.45;
  cursor: default;
}

${DIALOG_STYLES}

.dsh-mr-versions {
  --mr-accent: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, Highlight));
  --mr-line: var(--dsw-alias-border-l2, color-mix(in srgb, currentColor 14%, transparent));
  --mr-muted: var(--dsw-alias-label-secondary, GrayText);
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
  gap: 16px;
  color: var(--dsw-alias-label-primary, CanvasText);
  font-size: var(--dsh-content-font-size-secondary, 13px);
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.dsh-mr-versions-list {
  margin: 0;
  padding: 2px;
  max-height: min(46vh, 420px);
  overflow: auto;
  overscroll-behavior: contain;
  list-style: none;
  border-radius: var(--dsw-radius-sm, 8px);
}

.dsh-mr-versions-list:focus-visible {
  outline: 2px solid var(--dsw-focus-ring-color, var(--mr-accent));
  outline-offset: -2px;
}

.dsh-mr-versions-list li {
  position: relative;
  padding: 8px 8px 8px 24px;
  border-radius: var(--dsw-radius-sm, 8px);
  color: var(--mr-muted);
  font-size: 12px;
  cursor: pointer;
}

.dsh-mr-versions-list li::before,
.dsh-mr-versions-list li::after {
  content: '';
  position: absolute;
  left: 11px;
  top: 0;
  bottom: 0;
  width: 1px;
  background: var(--mr-line);
}

.dsh-mr-versions-list li:first-child::before { top: 17px; }
.dsh-mr-versions-list li:last-child::before { bottom: calc(100% - 17px); }
.dsh-mr-versions-list li::after {
  top: 13px;
  left: 7px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  border: 1px solid currentColor;
  background: var(--dsw-alias-bg-layer-1, Canvas);
}
.dsh-mr-versions-list li[aria-current='true']::after { background: var(--mr-accent); }
.dsh-mr-versions-list li[aria-selected='true']::after { border-color: var(--mr-accent); }
.dsh-mr-versions-list[aria-disabled='true'] li { cursor: default; }
.dsh-mr-versions-list:not([aria-disabled='true']) li:hover {
  background: var(--dsw-alias-interactive-bg-hover, color-mix(in srgb, currentColor 7%, transparent));
}
.dsh-mr-versions-list li[aria-selected='true'] {
  background: color-mix(in srgb, var(--mr-accent) 12%, transparent);
}
.dsh-mr-versions-name {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--dsh-content-font-size-secondary, 13px);
  color: var(--dsw-alias-label-primary, CanvasText);
  font-weight: 500;
}
.dsh-mr-versions-meta { display: flex; flex-wrap: wrap; gap: 0 8px; }
.dsh-mr-versions strong { color: var(--mr-accent); font-weight: 500; }
.dsh-mr-versions-compare { padding: 6px 0; }
.dsh-mr-versions-compare h4 { font-size: inherit; margin: 0 0 4px; }
.dsh-mr-versions-compare section + section { border-top: 1px solid var(--mr-line); padding-top: 10px; }
.dsh-mr-versions-compare span { color: var(--mr-muted); font-size: 12px; }
.dsh-mr-versions-compare p { white-space: pre-wrap; margin: 6px 0 10px; }
@media (max-width: 560px) {
  .dsh-mr-versions { grid-template-columns: minmax(0, 1fr); gap: 8px; }
  .dsh-mr-versions-list { max-height: 25vh; }
}

.dsh-mr-spinner {
  display: inline-flex;
  animation: dsh-mr-spin 0.8s linear infinite;
  transform-origin: center;
}

@keyframes dsh-mr-spin {
  to { transform: rotate(360deg); }
}

.dsh-mr-dock {
  box-sizing: border-box;
  flex: none;
  width: calc(
    100% -
    var(--dsh-composer-side-clearance, 0px) -
    var(--dsh-composer-side-clearance, 0px) -
    var(--dsh-composer-dock-inset, 0px) -
    var(--dsh-composer-dock-inset, 0px)
  );
  max-width: calc(
    var(--dsh-composer-card-max-width, 764px) -
    var(--dsh-composer-dock-inset, 0px) -
    var(--dsh-composer-dock-inset, 0px)
  );
  margin: 0 auto;
  padding: 0 var(--dsh-composer-dock-inset, 0px);
}

.dsh-mr-dock-panel {
  box-sizing: border-box;
  position: relative;
  isolation: isolate;
  overflow: hidden;
  width: 100%;
  padding: 2px 0;
  border: 0.5px solid var(--dsw-alias-border-l1,color-mix(in srgb,CanvasText 8%,transparent));
  border-radius: var(--dsw-radius-md, 12px);
  background: var(--dsw-specific-menu, var(--dsw-alias-bg-layer-1,Canvas));
  backdrop-filter: var(--dsw-menu-backdrop-filter, none);
  box-shadow: var(--dsw-elevation-soft, 0 2px 10px color-mix(in srgb, var(--dsw-alias-label-primary,CanvasText) 8%, transparent));
  animation: dsh-mr-dock-in 140ms ${EASE};
}

@keyframes dsh-mr-dock-in {
  from {
    opacity: 0;
    transform: translateY(3px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.dsh-mr-dock-list {
  margin: 0;
  padding: 0;
  list-style: none;
  max-height: 120px;
  overflow-y: auto;
}

.dsh-mr-dock-row {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 36px;
  padding-block: 4px;
  padding-inline-start: 12px;
  padding-inline-end: 8px;
  transition: background-color 100ms ease;
}

.dsh-mr-dock-row:hover {
  background: var(--dsw-alias-bg-layer-2, color-mix(in srgb, var(--dsw-alias-label-primary,CanvasText) 4%, transparent));
}

.dsh-mr-dock-row + .dsh-mr-dock-row {
  border-top: 0.5px solid var(--dsw-alias-border-l1,color-mix(in srgb,CanvasText 8%,transparent));
}

.dsh-mr-dock-badge {
  flex: none;
  padding: 1px 6px;
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-state-business-tertiary, color-mix(in srgb, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary,Highlight)) 14%, transparent));
  color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary,Highlight));
  font-size: 11px;
  font-weight: 500;
  line-height: 18px;
  white-space: nowrap;
}

.dsh-mr-dock-preview {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--dsw-alias-label-primary,CanvasText);
  font-size: 13px;
  line-height: 20px;
}

.dsh-mr-dock-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex: none;
  height: 28px;
  padding: 0 9px;
  border: 0.5px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-specific-selector, var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas)));
  color: var(--dsw-alias-label-primary,CanvasText);
  font-size: 12px;
  font-weight: 500;
  line-height: 18px;
  cursor: pointer;
  transition: background-color 100ms ease, opacity 100ms ease;
}

.dsh-mr-dock-btn:active:not([aria-disabled='true']) {
  background: var(--dsw-alias-interactive-bg-hover-solid, color-mix(in srgb, CanvasText 12%, transparent));
}

.dsh-mr-dock-btn svg {
  width: 13px;
  height: 13px;
}

@media (hover: hover) and (pointer: fine) {
  .dsh-mr-dock-btn:hover:not([aria-disabled='true']) {
    background: var(--dsw-alias-interactive-bg-hover-solid, color-mix(in srgb, var(--dsw-alias-label-primary,CanvasText) 8%, var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas))));
  }
}

.dsh-mr-dock-btn:focus-visible {
  outline: var(--dsw-focus-ring-width, 1.5px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary,Highlight)));
  outline-offset: 2px;
}

.dsh-mr-dock-btn[aria-disabled='true'] {
  opacity: 0.45;
  cursor: default;
}

.dsh-mr-tooltip {
  position: fixed;
  z-index: 10002;
  max-width: min(280px, calc(100vw - 16px));
  padding: 5px 8px;
  border: 0.5px solid var(--dsw-alias-border-inverted, var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent)));
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-tooltip-bg, var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas)));
  color: var(--dsw-alias-tooltip-label, var(--dsw-alias-label-primary,CanvasText));
  font-size: 12px;
  line-height: 18px;
  pointer-events: none;
  box-shadow: var(--dsw-elevation-soft, 0 4px 14px color-mix(in srgb, var(--dsw-alias-label-primary,CanvasText) 12%, transparent));
}

.dsh-mr-overlay {
  position: fixed;
  inset: 0;
  z-index: 10000;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding: 16px 16px 24px;
  pointer-events: none;
}

.dsh-mr-toast {
  pointer-events: auto;
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  gap: 10px;
  max-width: min(580px, calc(100vw - 32px));
  padding-block: 10px;
  padding-inline-start: 14px;
  padding-inline-end: 10px;
  padding-block-end: 12px;
  border: 1px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));
  border-radius: var(--dsw-radius-md, 12px);
  background: var(--dsw-specific-input-major, var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas)));
  color: var(--dsw-alias-label-primary,CanvasText);
  font-size: 13px;
  line-height: 19px;
  box-shadow: var(--dsw-elevation-panel, 0 8px 24px color-mix(in srgb, var(--dsw-alias-label-primary,CanvasText) 14%, transparent));
  animation: dsh-mr-toast-in 160ms ${EASE};
  transition: opacity 150ms ease, transform 150ms ${EASE};
}

.dsh-mr-toast[data-leaving='true'] {
  opacity: 0;
  transform: translateY(4px);
}

@keyframes dsh-mr-toast-in {
  from {
    opacity: 0;
    transform: translateY(4px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* Auto-dismiss progress strip along the toast's bottom edge; pauses with hover/focus. */
.dsh-mr-toast-progress {
  position: absolute;
  inset-inline: 0;
  inset-block-end: 0;
  height: 2px;
  border-radius: 2px;
  background: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary,Highlight));
  transform-origin: left;
  animation: dsh-mr-toast-progress linear forwards;
}

.dsh-mr-toast[data-tone='warning'] .dsh-mr-toast-progress {
  background: var(--dsw-alias-state-warn-primary, var(--dsw-alias-state-business-primary,Highlight));
}

.dsh-mr-toast[data-tone='error'] .dsh-mr-toast-progress {
  background: var(--dsw-alias-state-error-primary, var(--dsw-alias-state-business-primary,Highlight));
}

.dsh-mr-toast[data-paused='true'] .dsh-mr-toast-progress {
  animation-play-state: paused;
}

@keyframes dsh-mr-toast-progress {
  from { transform: scaleX(1); }
  to { transform: scaleX(0); }
}

.dsh-mr-toast-icon {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
}

.dsh-mr-toast[data-tone='success'] .dsh-mr-toast-icon {
  color: var(--dsw-alias-state-success-primary,SeaGreen);
}

.dsh-mr-toast[data-tone='warning'] .dsh-mr-toast-icon {
  color: var(--dsw-alias-state-warn-primary,DarkOrange);
}

.dsh-mr-toast[data-tone='error'] .dsh-mr-toast-icon {
  color: var(--dsw-alias-state-error-primary,Firebrick);
}

.dsh-mr-toast-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1 1 auto;
}

.dsh-mr-toast-title {
  color: var(--dsw-alias-label-primary,CanvasText);
  font-weight: 500;
  overflow-wrap: anywhere;
}

.dsh-mr-toast[data-tone='error'] .dsh-mr-toast-title {
  color: var(--dsw-alias-state-error-primary,Firebrick);
}

.dsh-mr-toast-sub {
  color: var(--dsw-alias-label-secondary,GrayText);
  font-size: 12px;
  line-height: 17px;
  overflow-wrap: anywhere;
}

.dsh-mr-toast-warn {
  color: var(--dsw-alias-state-warn-label, var(--dsw-alias-state-warn-primary,DarkOrange));
  font-size: 12px;
  font-weight: 500;
  line-height: 17px;
  overflow-wrap: anywhere;
}

.dsh-mr-toast-actions {
  display: inline-flex;
  flex-wrap: wrap;
  max-width: 100%;
  align-items: center;
  gap: 6px;
  flex: none;
}

.dsh-mr-toast-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 28px;
  padding: 0 10px;
  border: 0.5px solid var(--dsw-alias-border-l2,color-mix(in srgb,CanvasText 14%,transparent));
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-specific-selector, var(--dsw-alias-bg-layer-2,color-mix(in srgb,CanvasText 4%,Canvas)));
  color: var(--dsw-alias-label-primary,CanvasText);
  font-size: 12px;
  font-weight: 500;
  line-height: 18px;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 100ms ease, opacity 100ms ease;
}

.dsh-mr-toast-btn:active:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover-solid, color-mix(in srgb, CanvasText 12%, transparent));
}

.dsh-mr-toast-btn[data-primary='true'] {
  border-color: transparent;
  background: var(--dsw-alias-button-primary-fill, var(--dsw-alias-brand-primary,Highlight));
  color: var(--dsw-alias-label-primary-inverted, var(--dsw-alias-bg-base,Canvas));
}

@media (hover: hover) and (pointer: fine) {
  .dsh-mr-toast-btn:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover-solid, var(--dsw-alias-bg-layer-1,Canvas));
  }
  .dsh-mr-toast-btn[data-primary='true']:hover:not(:disabled) {
    background: var(--dsw-alias-button-primary-hover, var(--dsw-alias-brand-primary,Highlight));
  }
}

.dsh-mr-toast-btn:focus-visible {
  outline: var(--dsw-focus-ring-width, 1.5px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary,Highlight)));
  outline-offset: 2px;
}

.dsh-mr-toast-btn:disabled {
  opacity: 0.55;
  cursor: default;
}

.dsh-mr-toast-close {
  display: inline-grid;
  place-items: center;
  flex: none;
  width: 26px;
  height: 26px;
  padding: 0;
  border: none;
  border-radius: var(--dsw-radius-sm, 8px);
  background: transparent;
  color: var(--dsw-alias-label-secondary,GrayText);
  cursor: pointer;
  transition: background-color 100ms ease, color 100ms ease;
}

@media (hover: hover) and (pointer: fine) {
  .dsh-mr-toast-close:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover, color-mix(in srgb, var(--dsw-alias-label-primary,CanvasText) 7%, transparent));
    color: var(--dsw-alias-label-primary,CanvasText);
  }
}

.dsh-mr-toast-close:focus-visible {
  outline: var(--dsw-focus-ring-width, 1.5px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary,Highlight)));
  outline-offset: 2px;
}

.dsh-mr-toast-close:disabled {
  opacity: 0.45;
  cursor: default;
}

@media (max-width: 560px) {
  .dsh-mr-overlay {
    padding: 12px 12px 16px;
  }
  .dsh-mr-toast {
    flex-wrap: wrap;
    max-width: calc(100vw - 24px);
    padding: 10px 12px;
  }
  .dsh-mr-toast-actions {
    margin-inline-start: auto;
  }
}

@media (pointer: coarse) {
  .dsh-mr-dock-btn, .dsh-mr-toast-btn, .dsh-mr-toast-close, .dsh-mr-versions-list li { min-height: 40px; }
  .dsh-mr-toast-close { min-width: 40px; }
}
@media (forced-colors: active) {
  .dsh-mr-versions-list li[aria-selected='true'] { outline: 2px solid Highlight; outline-offset: -2px; }
  .dsh-mr-action[aria-disabled='true'], .dsh-mr-header-btn[aria-disabled='true'] { color: GrayText; }
}
@media (prefers-reduced-motion: reduce) {
  .dsh-mr-dock-btn, .dsh-mr-toast-btn, .dsh-mr-toast-close,
  .dsh-mr-spinner, .dsh-mr-actions, .dsh-mr-action, .dsh-mr-header-btn,
  .dsh-mr-toast, .dsh-mr-toast-progress, .dsh-mr-dock-panel, .dsh-mr-dock-row {
    animation: none;
    transition: none;
  }
  .dsh-mr-toast-progress { display: none; }
  .dsh-mr-toast[data-leaving] { transform: none; }
}
`
