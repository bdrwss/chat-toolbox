import { MESSAGE_RECALL_STYLES } from './message-recall.js'
import { CHAT_ZH_STYLES } from './chat-zh.js'
import { STYLES as PROMPT_STYLES } from '../enhancer/client/styles.js'
import { ACTION_STYLES } from '../shared/settings-ui.js'

const STYLE_ELEMENT_ATTR = 'data-dsh-message-recall-styles'

// Keep the two official heading actions equal; the JSON entry lives inside the
// server form's transport segmented control instead of the heading row.
const CONNECTOR_ACTIONS = `
[data-connectors] > div > h3 + div:has(button):not(:has(input, fieldset, [role="tablist"])) {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: 1fr;
  max-inline-size: 100%;
}
[data-connectors] [role="tablist"]:has(> #connectors-server-transport-stdio + #connectors-server-transport-streamable-http + button[data-ct-json-import]) {
  --dsh-segment-count: 3 !important;
}
`

// PresetPicker renders a name/description pair in each row. Keep the host
// surface and its positioning intact; only its inner viewport should scroll.
const PRESET_PICKER = `
[role="menu"] > [role="presentation"][class$="_viewport"]:has(button[role="menuitem"] span[class$="_itemName"] + span[class$="_itemDesc"]) {
  max-height: min(480px, 60dvh);
  overflow-y: auto;
  overscroll-behavior-y: contain;
  scrollbar-width: auto;
  scrollbar-color: var(--dsh-scrollbar-thumb) transparent;
}
`

// The native dock is a single flex row shared with activity and context usage.
const PERSISTENT_STATUS = `
.dsh-pt-status {
  min-inline-size:0; max-inline-size:100%; font-size:12px; line-height:1.5;
  color:var(--dsw-alias-label-secondary, GrayText); font-variant-numeric:tabular-nums;
  overflow-wrap:anywhere;
}
.dsh-pt-status summary {
  cursor:pointer; padding:2px 5px; border-radius:5px; user-select:none;
}
.dsh-pt-status summary span { display:inline-block; max-inline-size:100% }
.dsh-pt-status summary span + span { margin-inline-start:10px; max-inline-size:calc(100% - 10px) }
.dsh-pt-status summary .dsh-pt-elapsed { white-space:normal; font-variant-numeric:tabular-nums }
@media (forced-colors:active) { .dsh-pt-status summary:focus-visible { outline-color:Highlight } }
.dsh-pt-status summary:hover { background:var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.10)) }
.dsh-pt-status summary:active { background:var(--dsw-alias-interactive-bg-hover-solid, rgba(127,127,127,.16)) }
.dsh-pt-status summary:focus-visible { outline:2px solid var(--dsw-alias-brand-primary, Highlight); outline-offset:1px }
.dsh-pt-status dl { display:flex; flex-wrap:wrap; gap:2px 14px; margin:4px 5px 0 }
.dsh-pt-status dl div { display:flex; flex-wrap:wrap; gap:4px }
.dsh-pt-status dd { margin:0; color:var(--dsw-alias-label-primary, CanvasText) }
.dsh-pt-status .dsh-pt-note { margin:2px 5px 4px }
.dsh-pt-status[open] { max-inline-size:min(100%, 540px) }
.dsh-pt-status[open] summary span + span { display:none }
@media (max-width: 760px) {
  .dsh-pt-status summary .dsh-pt-elapsed { display:none }
}
`

/** Mount once for all composers and settings pages. The activity bar has
 *  its own lifetime so switching it off restores the host sidebar. */
// Base styles are always mounted. Feature-specific overrides are injected only
// while their switch is on, so disabling a feature restores the native layout.
export const BASE_STYLES = `${MESSAGE_RECALL_STYLES}${CHAT_ZH_STYLES}${PROMPT_STYLES}${ACTION_STYLES}`
export const CONNECTOR_STYLES = CONNECTOR_ACTIONS
export const PRESET_PICKER_STYLES = PRESET_PICKER
export const PERSISTENT_STATUS_STYLES = PERSISTENT_STATUS
/** Backward-compatible aggregate used by older hosts and the artifact assertion. */
export const COMBINED_STYLES = `${BASE_STYLES}${CONNECTOR_STYLES}${PRESET_PICKER_STYLES}${PERSISTENT_STATUS_STYLES}`

/** Inject the combined stylesheet into document.head; returns its disposer. */
export function mountStylesheet({ connectorImport = true, experts = true, persistentStatus = true } = {}) {
  if (typeof document === 'undefined' || !document.head) return () => {}
  const style = document.createElement('style')
  style.setAttribute(STYLE_ELEMENT_ATTR, '')
  style.textContent = `${BASE_STYLES}${connectorImport ? CONNECTOR_STYLES : ''}${experts ? PRESET_PICKER_STYLES : ''}${persistentStatus ? PERSISTENT_STATUS_STYLES : ''}`
  document.head.appendChild(style)
  return () => { style.remove() }
}
