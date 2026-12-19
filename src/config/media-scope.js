import { enabled } from './domains.js'
import { readLive } from './retention-settings.js'

// Explicit profile-wide selection avoids inferring intent from programming prompts.
export function mediaVisible(config, key = 'mediaToolScopeEnabled') {
  if (!enabled(config, key)) return true
  return readLive(config?.mediaScopeMode) === 'media'
}
