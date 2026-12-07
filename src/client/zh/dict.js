/**
 * Built-in dictionary for the conversation-area Chinese display layer.
 *
 * Only fixed identifiers live here: context-injection ids, tool wire names that
 * ship no presentation of their own, and recipe ids. Free text (model reasoning
 * previews, command descriptions, error sentences) is machine-translated by the
 * Host half instead, so an unknown identifier is never sent to the translator —
 * it stays verbatim rather than turning into a strange word.
 *
 * A user file at `%USERPROFILE%\.dsh\chat-toolbox\chat-zh.json` layers extra
 * entries over these defaults; the Host reads it and `uiOptions` carries the
 * overrides to the client, exactly like the slash-menu dictionary.
 */

/** Identifier → Chinese display text. Keys are matched whole, then by segment. */
export const CHAT_ZH_DEFAULTS = Object.freeze({
  'runtime-context': '运行时上下文',
  'skill-catalog': '技能目录',
  'time-context': '时间上下文',
  'image_recipes': '图片配方',
  'builtin:desk-figurine': '内置·桌面手办',
  'desk-figurine': '桌面手办',
  'Error:': '错误：',
})

/**
 * Merge user overrides over the built-in entries. Only non-empty string values
 * survive, and the defaults are never mutated.
 * @param {Record<string, unknown> | null | undefined} overrides
 * @returns {Record<string, string>}
 */
export function mergeChatZhDict(overrides) {
  const merged = { ...CHAT_ZH_DEFAULTS }
  if (overrides && typeof overrides === 'object' && !Array.isArray(overrides)) {
    for (const [key, value] of Object.entries(overrides)) {
      if (typeof key !== 'string' || key === '') continue
      if (typeof value !== 'string' || value === '') continue
      merged[key] = value
    }
  }
  return merged
}

/**
 * Resolve one whole text (or one `a · b` segment) through the dictionary.
 * Matching is case-insensitive on the second pass so `Error:` and `error:`
 * both resolve without duplicating entries.
 * @param {string} text
 * @param {Record<string, string>} [dict]
 * @returns {string | null}
 */
export function lookupChatZh(text, dict) {
  if (typeof text !== 'string') return null
  const key = text.trim()
  if (key === '') return null
  const entries = dict ?? CHAT_ZH_DEFAULTS
  const direct = entries[key]
  if (typeof direct === 'string' && direct !== '') return direct
  const lower = key.toLowerCase()
  if (lower !== key) {
    const folded = entries[lower]
    if (typeof folded === 'string' && folded !== '') return folded
  }
  for (const [candidate, value] of Object.entries(entries)) {
    if (typeof value !== 'string' || value === '') continue
    if (candidate.toLowerCase() === lower) return value
  }
  return null
}