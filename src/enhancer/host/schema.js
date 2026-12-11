import z from '@deepseek-ai/schemastery'
import { DEFAULT_PROFILE_ID } from '../profiles.js'
import { CONTEXT_LIMITS } from './context.js'

/** Keys that identify a JSON payload envelope coming back from the model. */
export const PAYLOAD_ENVELOPE_KEYS = new Set(['prompt', 'command', 'references', 'context'])

const CustomProfileSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  provider: z.string().min(1),
  model: z.string().min(1),
  temperature: z.number().min(0).max(2),
  reasoningEffort: z.string(),
  prompt: z.string().min(1).max(65536),
})

/**
 * The enhancement half of the merged plugin configuration.
 *
 * Exported as a field map so the merged `ConfigSchema` in `index.js` can spread it
 * beside the toolbox fields without duplicating a single declaration. `ConfigSchema`
 * below stays a complete enhancer-only schema: the Host tests build fixture configs
 * with it, and a future split back into a standalone plugin needs no edits.
 *
 * `contextEnabled` is the one switch the user sees. The five numeric fields below
 * it are operational bounds that keep a large file or a long conversation from
 * turning one rewrite into an unbounded request; they are deliberately absent
 * from the settings page and only configurable in the profile file.
 */
export const configFields = {
  maxInputBytes: z.number().step(1).min(1).default(32768),
  maxOutputTokens: z.number().step(1).min(1).default(8192),
  maxOutputBytes: z.number().step(1).min(1).default(65536),
  timeoutMs: z.number().step(1).min(1).max(2147483647).default(180000),
  activeProfile: z.string().min(1).default(DEFAULT_PROFILE_ID).volatile(),
  profiles: z.array(CustomProfileSchema).default([]).volatile(),
  contextEnabled: z.boolean().default(true).volatile(),
  historyMaxMessages: z.number().step(1).min(1).default(CONTEXT_LIMITS.maxMessages),
  historyMaxBytes: z.number().step(1).min(1).default(CONTEXT_LIMITS.maxHistoryBytes),
  contextMaxBytes: z.number().step(1).min(1).default(CONTEXT_LIMITS.maxContextBytes),
  fileMaxBytes: z.number().step(1).min(1).default(CONTEXT_LIMITS.maxFileBytes),
  fileMaxCount: z.number().step(1).min(1).default(CONTEXT_LIMITS.maxFileCount),
}

export const ConfigSchema = z.object(configFields)
