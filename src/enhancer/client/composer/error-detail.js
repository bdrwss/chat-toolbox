/**
 * Safe, user-expandable diagnostics for a failed enhancement.
 *
 * Provider messages can contain request URLs, account identifiers or request
 * payloads, so the UI deliberately receives only the stable business code and
 * the same localized explanation shown in the collapsed toast.
 */

export function safeEnhancementCode(error) {
  const rawCode = typeof error?.code === 'string' ? error.code : ''
  return /^promptEnhancer\/[a-z-]+$/u.test(rawCode) ? rawCode : 'promptEnhancer/failed'
}

export function enhancementFailureDetail(error, message, t) {
  const code = safeEnhancementCode(error)
  return {
    code,
    message,
    detail: t('errorDetailHint'),
  }
}

/** Copy only the stable business code, never the raw provider error. */
export async function copyFailureCode(code, clipboard) {
  if (typeof clipboard?.writeText === 'function') {
    await clipboard.writeText(code)
    return true
  }
  return false
}
