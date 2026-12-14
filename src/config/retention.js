import z from '@deepseek-ai/schemastery'
import { RETENTION_DEFAULTS, RETENTION_LIMITS } from './retention-settings.js'
export const retentionFields = Object.fromEntries(Object.entries(RETENTION_DEFAULTS).map(([key, value]) => {
  const limits = RETENTION_LIMITS[key]
  const field = limits ? z.number().step(1).min(limits.min).max(limits.max) : z.boolean()
  return [key, field.default(value).volatile()]
}))
