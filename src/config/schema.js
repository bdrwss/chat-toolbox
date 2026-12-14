import z from '@deepseek-ai/schemastery'
import { configFields } from '../enhancer/host/schema.js'
import { toolFields } from './tools.js'
import { zhFields } from './zh.js'
import { retentionFields } from './retention.js'

export const fields = { tools: toolFields, zh: zhFields, retention: retentionFields, enhancer: configFields }
// Optional nested fields fall back to the original volatile values until edited.
const sections = Object.fromEntries(Object.entries(fields).map(([domain, group]) => {
  const optional = Object.fromEntries(Object.entries(group).map(([key, field]) => [key, field.default(undefined)]))
  return [domain, z.object(optional).default({})]
}))
export const ConfigSchema = z.object({ ...Object.assign({}, ...Object.values(fields)), ...sections })
