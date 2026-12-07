import { MESSAGE_RECALL_STYLES } from './styles/message-recall.js'
import { SIDEBAR_ACTIVITY_BAR_STYLES } from './styles/activity-bar.js'
import { CHAT_ZH_STYLES } from './styles/chat-zh.js'

const STYLE_ELEMENT_ATTR = 'data-dsh-message-recall-styles'

/** Combined recall styles (recall UI + sidebar activity bar + chat Chinese line) in one stylesheet. */
export const COMBINED_STYLES = `${MESSAGE_RECALL_STYLES}${SIDEBAR_ACTIVITY_BAR_STYLES}${CHAT_ZH_STYLES}`

/** Inject the combined stylesheet into document.head; returns its disposer. */
export function mountStylesheet() {
  if (typeof document === 'undefined' || !document.head) return () => {}
  const style = document.createElement('style')
  style.setAttribute(STYLE_ELEMENT_ATTR, '')
  style.textContent = COMBINED_STYLES
  document.head.appendChild(style)
  return () => { style.remove() }
}
