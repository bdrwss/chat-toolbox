/**
 * Validation of the language tag handed to the translator (`chatZhTarget`).
 *
 * The tag travels from a free-text settings field to the Host and then to the
 * translation service, so it is validated wherever it is read rather than only
 * in the form: a hand-edited config file must not turn every translation into
 * a failed request. The rule accepts BCP-47 shaped tags such as `zh-CN`,
 * `zh-TW`, `ja` or `en-US`; anything else falls back to the default.
 */

const LANGUAGE_TAG = /^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/
const LANGUAGE_TAG_MAX = 35

/**
 * Normalize a language tag.
 * @param {unknown} value
 * @returns {string | null} the trimmed tag, or null when it is not a valid tag
 */
export function normalizeChatZhTarget(value) {
  if (typeof value !== 'string') return null
  const tag = value.trim()
  if (tag === '' || tag.length > LANGUAGE_TAG_MAX) return null
  return LANGUAGE_TAG.test(tag) ? tag : null
}
