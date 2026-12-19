/**
 * Styling for the appended Chinese line. Theme tokens only — no literal colours —
 * so the line follows light/dark themes and the host's typography scale.
 *
 * `flex-basis: 100%` makes the line wrap onto its own row when it is appended to a
 * flex header (context rows) and `display: block` handles block row roots
 * (reasoning, tool, command rows). The indent mirrors the row's leading icon.
 */
export const CHAT_ZH_STYLES = `
.dsh-chat-zh-line{display:block;flex-basis:100%;min-width:0;margin:2px 0 0 22px;color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px;white-space:normal;overflow-wrap:anywhere;unicode-bidi:plaintext}
`
