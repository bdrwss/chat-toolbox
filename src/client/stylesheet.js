import { MESSAGE_RECALL_STYLES } from './styles/message-recall.js'
import { CHAT_ZH_STYLES } from './styles/chat-zh.js'
import { STYLES as PROMPT_STYLES } from '../enhancer/client/styles.js'
import { ACTION_STYLES } from './settings-ui.js'

const STYLE_ELEMENT_ATTR = 'data-dsh-message-recall-styles'

/** Mount once for all composers and settings pages. The activity bar has
 *  its own lifetime so switching it off restores the host sidebar. */
export const COMBINED_STYLES = `${MESSAGE_RECALL_STYLES}${CHAT_ZH_STYLES}${PROMPT_STYLES}${ACTION_STYLES}`

/** Inject the combined stylesheet into document.head; returns its disposer. */
export function mountStylesheet() {
  if (typeof document === 'undefined' || !document.head) return () => {}
  const style = document.createElement('style')
  style.setAttribute(STYLE_ELEMENT_ATTR, '')
  style.textContent = COMBINED_STYLES
  document.head.appendChild(style)
  return () => { style.remove() }
}
