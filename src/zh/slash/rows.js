/**
 * Slash-menu row layout classification: map a row's eligible spans to the lookup
 * name and the description span index. Pure — no DOM, no state.
 */

/** A row name is a single identifier token; a localized label carries spaces or CJK. */
function looksLikeLabel(text) {
  return /[\s\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]/.test(text)
}

/** Command/skill names are bare identifier tokens; prose descriptions usually are not. */
const NAME_TOKEN = /^[A-Za-z0-9][A-Za-z0-9_-]*$/

/**
 * Classify the eligible (non-icon, non-drill) spans of one menu row.
 * Takes `{ text, hasSvg, hasKbd }` descriptors, returns the lookup name and the
 * index (into the eligible array) of the description span, or -1 when absent.
 *
 * Layouts handled:
 *  - skill row: `[name, description]` (skills never set a label).
 *  - built-in / labeled command: `[label, alias, description]` — the alias is the
 *    real command name used for lookup.
 *  - unlabeled command: `[name, description]`.
 *  - contribution with a label but no description: `[label, alias]` — protected so
 *    the alias is never mistaken for a description.
 *
 * `dict` (optional) disambiguates a two-span command row whose description is a
 * single identifier-like token: if the FIRST span is a known dictionary name the
 * row is `[name, description]` even when the description looks like a token.
 * @param {Array<{text:string,hasSvg:boolean,hasKbd:boolean}>} spans
 * @param {string} source trigger source name ('skill' | 'command')
 * @param {Record<string,string>} [dict] merged dictionary for name disambiguation
 * @returns {{name:string, descriptionIndex:number}|null}
 */
export function classifySpans(spans, source, dict) {
  const eligible = []
  for (const span of spans) {
    if (span.hasSvg || span.hasKbd) continue
    eligible.push(String(span.text ?? '').trim())
  }
  if (eligible.length === 0) return null
  if (eligible.length === 1) return { name: eligible[0], descriptionIndex: -1 }

  if (eligible.length >= 3) {
    // [label, alias, description]: the alias (second span) is the real name.
    const name = eligible[1]
    const desc = eligible[eligible.length - 1]
    if (desc.toLowerCase() === name.toLowerCase()) return { name, descriptionIndex: -1 }
    return { name, descriptionIndex: eligible.length - 1 }
  }

  // Two eligible spans.
  const first = eligible[0]
  const second = eligible[1]
  if (second.toLowerCase() === first.toLowerCase()) return { name: first, descriptionIndex: -1 }
  const firstIsKnownName = dict != null
    && (dict[`${source}:${first}`] !== undefined || dict[first] !== undefined)
  if (source === 'command' && (looksLikeLabel(first) || (NAME_TOKEN.test(second) && !firstIsKnownName))) {
    // [label, alias] with no description: the second span is the name, nothing to swap.
    return { name: second, descriptionIndex: -1 }
  }
  return { name: first, descriptionIndex: 1 }
}