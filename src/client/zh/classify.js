/**
 * Pure text classification for the conversation-area Chinese display layer.
 *
 * The guard works on text nodes, so this module decides what one node is:
 * something to leave alone (a path, a URL, a bare number, a command, a code-ish
 * token), something the dictionary already knows, or English prose worth sending
 * to the translator. Keeping the rules pure makes them cheap to unit-test without
 * a DOM.
 */
import { lookupChatZh } from './dict.js'

/** Any CJK ideograph: a node that already reads as Chinese needs no help. */
const CJK = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/
const LATIN_LETTER = /[A-Za-z]/
const URL_LIKE = /^(?:[a-z][a-z0-9+.-]*:\/\/|www\.)/i
const PATH_LIKE = /^(?:[A-Za-z]:[\\/]|\\\\|\/|~[\\/]|\.{1,2}[\\/])/
const FLAG_LIKE = /^(?:--?[A-Za-z]|-[A-Za-z]\b)/
const FILE_LIKE = /^[A-Za-z0-9_./\\-]+\.[A-Za-z0-9]+$/
const BARE_TOKEN = /^[A-Za-z0-9_$@#.:\\/-]+$/
/**
 * Characters that mark a value as data rather than prose: quoted arguments,
 * shell pipes and redirects, braces and brackets of code, variables. English
 * sentences and error messages (which quote with a single apostrophe) keep none.
 */
const CODE_LIKE = /[`"{}[\]<>|$=]/
/** A glob or a wildcard path segment. */
const GLOB_LIKE = /\*/
/** An option flag anywhere in the value (`pytest -q`, `--verbose`). */
const FLAG_TOKEN = /(?:^|\s)--?[A-Za-z][\w-]*/
/** An UPPER_SNAKE identifier such as an error code. */
const UPPER_IDENTIFIER = /\b[A-Z][A-Z0-9]+_[A-Z0-9_]+\b/
/** `SomethingHappenedError: SOME_CODE`: a code reference, not a sentence. */
const CODE_REFERENCE = /^[\w.$-]+:\s*[A-Z][A-Z0-9_]*$/
/**
 * A shell invocation: an executable followed by an argument. Only names that do
 * not also start an English sentence are listed, so prose is never mistaken for
 * a command.
 */
const COMMAND_LIKE = /^(?:npm|npx|pnpm|yarn|bun|node|deno|python[23]?|pip[23]?|uv|git|gh|ls|ll|cd|cat|grep|rg|rm|rmdir|mv|cp|mkdir|touch|echo|export|curl|wget|tar|docker|sudo|chmod|chown|cmake|cargo|rustc|tsc|pytest|jest|vitest|esbuild|vite|pwsh|powershell|bash|sh|zsh|brew|apt|apt-get|choco|winget|scoop|sed|awk|xargs)\s/
/** `a · b · c` rows (tool summaries) are resolved segment by segment. */
const SEGMENT_SEPARATOR = /\s+·\s+/

/** Longest single fragment sent to the translator (the Host enforces the same cap). */
export const CHAT_ZH_MAX_TEXT = 1200

/**
 * Why a fragment must not be translated, or null when it may be.
 * @param {string} text
 * @returns {string | null}
 */
export function skipReason(text) {
  const value = typeof text === 'string' ? text.trim() : ''
  if (value === '') return 'empty'
  if (value.length < 4) return 'short'
  if (value.length > CHAT_ZH_MAX_TEXT) return 'long'
  if (URL_LIKE.test(value)) return 'url'
  if (PATH_LIKE.test(value)) return 'path'
  if (FLAG_LIKE.test(value)) return 'flag'
  if (!LATIN_LETTER.test(value)) return 'no-latin'
  // Mixed Chinese/English rows already read as Chinese for their Chinese part;
  // translating the whole node would send perfectly good Chinese to the
  // translator. The dictionary still resolves their `·`-separated identifiers.
  if (CJK.test(value)) return 'cjk'
  // A dot-joined token (`app.js`, `src/client.js`) reads as a file reference.
  if (FILE_LIKE.test(value)) return 'file'
  // Data, not prose: a command with quoted arguments, a JSON body, a glob, an
  // error code. Machine translation would only corrupt these.
  if (CODE_LIKE.test(value)) return 'code'
  if (GLOB_LIKE.test(value)) return 'glob'
  if (UPPER_IDENTIFIER.test(value) || CODE_REFERENCE.test(value)) return 'identifier'
  if (FLAG_TOKEN.test(value)) return 'flag'
  if (COMMAND_LIKE.test(value)) return 'command'
  return null
}

/**
 * Classify one fragment.
 * - `skip`: leave the text exactly as rendered.
 * - `dict`: the dictionary resolves it, so no request is needed.
 * - `translate`: English prose; ask the Host translator (and cache the result).
 * @param {string} text
 * @param {Record<string, string>} [dict]
 * @returns {'skip' | 'dict' | 'translate'}
 */
export function classifyChatText(text, dict) {
  if (lookupChatZh(text, dict) !== null) return 'dict'
  if (skipReason(text) !== null) return 'skip'
  const value = text.trim()
  // Bare identifiers are never machine-translated: an unknown tool or context id
  // stays verbatim instead of becoming a guessed Chinese phrase.
  if (BARE_TOKEN.test(value)) return 'skip'
  return 'translate'
}

/**
 * Split a row summary into its `·`-separated segments. A single segment returns
 * a one-item array, so callers can treat both shapes uniformly.
 * @param {string} text
 * @returns {string[]}
 */
export function splitChatSegments(text) {
  if (typeof text !== 'string' || text === '') return []
  return text.split(SEGMENT_SEPARATOR).map(segment => segment.trim()).filter(segment => segment !== '')
}

/**
 * Recognize the `Error: …` prefix tool rows use. Returning the prefix apart from
 * the sentence lets the guard render `错误：` at once and machine-translate only
 * the sentence, without inventing a dictionary entry for every error message.
 * @param {string} text
 * @returns {{ prefix: string, prefixZh: string, rest: string } | null}
 */
export function stripErrorPrefix(text) {
  if (typeof text !== 'string') return null
  const match = /^(error|错误)\s*[:：]\s*([\s\S]+)$/i.exec(text.trim())
  if (!match) return null
  const rest = match[2].trim()
  if (rest === '') return null
  return { prefix: match[1], prefixZh: '错误：', rest }
}
