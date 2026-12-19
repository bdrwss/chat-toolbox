import { advisorMaxCalls, enabled } from './domains.js'
import { parseModelRoute } from './model-route.js'
import { readLive } from './retention-settings.js'

/** The menu, settings and AgentLoop must agree on when a saved route is usable. */
export function advisorPolicy(config) {
  const master = enabled(config, 'advisorEnabled')
  const model = readLive(config?.advisorModel)
  const manual = master && enabled(config, 'advisorManualEnabled')
  const smart = master && enabled(config, 'advisorSmartEnabled')
  const required = master && enabled(config, 'advisorRequiredEnabled')
  const ready = enabled(config, 'advisorContextEnabled') && !!parseModelRoute(model)
  let hint
  if (!smart && !required) hint = manual ? 'advisorManualOnly' : 'advisorOff'
  else if (!ready) hint = 'advisorPaused'
  else if (smart && required) hint = 'advisorCombined'
  else hint = required ? 'advisorRequiredOn' : 'advisorSmartOn'
  const policy = readLive(config?.advisorTriggerPolicy)
  return { model, hint, smart: smart && ready, required: required && ready,
    policy: ['lean', 'deep'].includes(policy) ? policy : 'legacy',
    shareManual: manual && enabled(config, 'advisorManualFeedbackEnabled'), limit: advisorMaxCalls(config) }
}
