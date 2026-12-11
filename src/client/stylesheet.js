import { MESSAGE_RECALL_STYLES } from './styles/message-recall.js'
import { CHAT_ZH_STYLES } from './styles/chat-zh.js'

const STYLE_ELEMENT_ATTR = 'data-dsh-message-recall-styles'

/** Always-on styles: recall UI + chat Chinese line.
 *  The activity-bar stylesheet is NOT here: it is injected and removed by
 *  `applyActivityBar` so turning that setting off restores the host sidebar. */
export const COMBINED_STYLES = `${MESSAGE_RECALL_STYLES}${CHAT_ZH_STYLES}`

/** Inject the combined stylesheet into document.head; returns its disposer. */
export function mountStylesheet() {
  if (typeof document === 'undefined' || !document.head) return () => {}
  const style = document.createElement('style')
  style.setAttribute(STYLE_ELEMENT_ATTR, '')
  style.textContent = COMBINED_STYLES
  document.head.appendChild(style)
  return () => { style.remove() }
}
