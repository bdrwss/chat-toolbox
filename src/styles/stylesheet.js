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

/** Mount once for all composers and settings pages. The activity bar has
 *  its own lifetime so switching it off restores the host sidebar. */
export const COMBINED_STYLES = `${MESSAGE_RECALL_STYLES}${CHAT_ZH_STYLES}${PROMPT_STYLES}${ACTION_STYLES}${CONNECTOR_ACTIONS}`

/** Inject the combined stylesheet into document.head; returns its disposer. */
export function mountStylesheet() {
  if (typeof document === 'undefined' || !document.head) return () => {}
  const style = document.createElement('style')
  style.setAttribute(STYLE_ELEMENT_ATTR, '')
  style.textContent = COMBINED_STYLES
  document.head.appendChild(style)
  return () => { style.remove() }
}
