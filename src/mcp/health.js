/** Only an explicit invocation counter is a usage metric. A tool inventory is unrelated. */
export function toolCallCount(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : undefined
}

// Diagnostics can include an entire request, URL, command or config fragment.
// Keep the useful prefix and discard the whole sensitive tail, including multiline values.
const sensitive = /(?:[a-z][a-z\d+.-]*:\/\/|\$\{credential:|\b(?:bearer|basic)\s+|\b(?:authorization|cookie|headers?|env|credentials?|password|passwd|secret|token|api[-_ ]?key|private[-_ ]?key|access[-_ ]?key|auth)\b["']?\s*[:=\s]|[\w.-]*(?:key|token|secret|password|auth|cookie)["']?\s*[:=]|\b[A-Z_][A-Z_0-9]*=|\b(?:sk-|gh[pousr]_|eyJ)[\w.-]{6,}|-----BEGIN |[?&][^\s=]+=)/i

export function safeDiagnostic(value, draft) {
  if (typeof value !== 'string') return undefined
  let text = value.trim().slice(0, 4096)
  if (!text) return undefined
  // Match known values even when a server echoed them without a field name.
  for (const secret of [...Object.values(draft?.env ?? {}), ...Object.values(draft?.headers ?? {})]) {
    if (typeof secret !== 'string' || !secret) continue
    text = text.replaceAll(secret, '•••')
    const token = /^(?:bearer|basic)\s+(.+)$/i.exec(secret)?.[1]
    if (token) text = text.replaceAll(token, '•••')
  }
  const at = text.search(sensitive)
  return (at < 0 ? text : text.slice(0, at) + '•••').replace(/\s+/g, ' ').slice(0, 240)
}
