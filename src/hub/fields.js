/** Copied into the browser bundle for counters and used by the Host for validation. */
export const EXPERT_LIMITS = Object.freeze({ id: 48, name: 60, description: 200, prompt: 8000 })
export const SKILL_LIMITS = Object.freeze({ name: 64, description: 1024, whenToUse: 1024, body: 100_000 })
export const NAME_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
export const text = value => typeof value === 'string' ? value.trim() : ''
export const message = error => error instanceof Error ? error.message : String(error)
export const storeError = (code, reason, details = {}) => Object.assign(new Error(reason), { code, details })

/** Collect all errors in field order. A missing optional field stays absent. */
export function validateFields(input, fields, key, optional) {
  const errors = {}, values = {}
  for (const [name, limit] of fields) {
    const value = text(input?.[name])
    if (!value) {
      if (name !== optional) errors[name] = 'required'
    } else if (name === key && (value.length > limit || !NAME_PATTERN.test(value))) errors[name] = 'pattern'
    else if (value.length > limit) errors[name] = 'too-long'
    else values[name] = value
  }
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, values }
}

// Preserve the order of fields on disk. The base id comes from the Host.
const { id, name, description, prompt } = EXPERT_LIMITS
const FIELDS = Object.entries({ id, name, description, base: Infinity, prompt })

export function validateExpert(input) {
  const result = validateFields(input, FIELDS, 'id', 'description')
  return result.ok ? { ok: true, expert: result.values } : result
}
