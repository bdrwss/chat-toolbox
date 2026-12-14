/**
 * Built-in dictionary for the conversation-area Chinese display layer.
 *
 * Only fixed identifiers live here: context-injection ids, tool wire names that
 * ship no presentation of their own, recipe ids, and the handful of English words
 * that can stand alone in a row. Free text (model reasoning previews, command
 * descriptions, error sentences) is machine-translated by the Host half instead,
 * so an unknown identifier is never sent to the translator — it stays verbatim
 * rather than turning into a strange word. A single word is treated as an
 * identifier too (`classifyChatText`), so a word such as `Running` shows in
 * Chinese only when it is listed here or in the user file.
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
  // Single words a row can show on its own (a tool name in a generic row, a
  // status word). Matching is case-insensitive, so `read` resolves as well.
  Read: '读取',
  Write: '写入',
  Edit: '编辑',
  Search: '搜索',
  Run: '运行',
  Running: '运行中',
  Done: '完成',
  Failed: '失败',
  Stopped: '已停止',
  Error: '错误',
  Warning: '警告',
  Pending: '等待中',
  Cancelled: '已取消',
  Canceled: '已取消',
  Interrupted: '已中断',
  Timeout: '超时',
  Retry: '重试',
  Skipped: '已跳过',
  Question: '提问',
  Answer: '回答',
  Input: '输入',
  Output: '输出',
  Command: '命令',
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
  return createChatZhLookup(dict)(text)
}

/** Build the case-insensitive fallback at most once per render pass. */
export function createChatZhLookup(dict) {
  const entries = dict ?? CHAT_ZH_DEFAULTS
  let folded
  return text => {
    const key = typeof text === 'string' ? text.trim() : ''
    if (!key) return null
    const direct = entries[key]
    if (typeof direct === 'string' && direct) return direct
    const lower = key.toLowerCase()
    const exactLower = entries[lower]
    if (typeof exactLower === 'string' && exactLower) return exactLower
    if (!folded) {
      folded = new Map()
      for (const [candidate, value] of Object.entries(entries)) {
        const name = candidate.toLowerCase()
        if (typeof value === 'string' && value && !folded.has(name)) folded.set(name, value)
      }
    }
    return folded.get(lower) ?? null
  }
}