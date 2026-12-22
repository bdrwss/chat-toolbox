import { readLive, RETENTION_DEFAULTS } from './retention-settings.js'

export const evidenceSwitches = Object.freeze(['advisorDiffEnabled', 'advisorErrorsEnabled', 'advisorSourceEnabled', 'advisorUntrackedEnabled'])

// This map is also the complete import allowlist for 4.x profiles.
export const DOMAIN_KEYS = Object.freeze({
  tools: Object.freeze(['recallEnabled', 'versionTimelineEnabled', 'sidebarActivityBar', 'panelPins',
    'enhancerEnabled', 'hubEnabled', 'expertsEnabled', 'skillsEnabled', 'reviewDiagnosticsEnabled',
    'astraEffortsEnabled', 'astraPersistentEnabled', 'modelMenuEnabled', 'effortSliderEnabled',
    'modelLabelEnabled', 'agentTeamEnabled', 'multimodalMenuEnabled', 'multimodalMenuInlineEnabled', 'composerMediaModeEnabled',
    'persistentStatusEnabled', 'workspaceSwitcherEnabled',
    'panelPinsEnabled', 'rewriteEnabled', 'connectorImportEnabled',
    'anythingDshProviders', 'anythingImage', 'anythingAudio', 'anythingVideo', 'anythingAudioRead', 'anythingVideoRead',
    'advisorEnabled', 'advisorModelMenuEnabled', 'advisorManualEnabled', 'advisorContextEnabled', ...evidenceSwitches,
    'advisorSmartEnabled', 'advisorRequiredEnabled', 'advisorRecordsEnabled', 'advisorPinnedHeadersEnabled',
    'advisorManualFeedbackEnabled',
    'mediaScopeMode', 'advisorTriggerPolicy', 'advisorMaxCalls', 'advisorModel', 'reviewEnabled', 'reviewFindingsEnabled', 'reviewFeedbackEnabled', 'reviewRepairEnabled', 'reviewVerificationEnabled', 'reviewRecheckEnabled', 'acceptanceEnabled', 'acceptanceEvidenceEnabled', 'acceptancePreflightEnabled', 'acceptancePanelEnabled', 'advisorDedupEnabled', 'advisorCompactContextEnabled', 'mediaToolScopeEnabled', 'mediaPromptScopeEnabled', 'codingDiagnosticsEnabled', 'codingDecisionEnabled', 'codingFailuresEnabled', 'codingResumeEnabled', 'codingContinuityPanelEnabled', 'reviewModel',
    'imageEnabled', 'videoEnabled', 'imageProvider', 'imageModel', 'imageBaseUrl',
    'imageSize', 'imageCount', 'videoProvider', 'videoModel', 'videoBaseUrl',
    'videoResolution', 'videoRatio', 'videoDuration', 'mediaOutputDir']),
  zh: Object.freeze(['zhEnabled', 'slashMenuZh', 'chatZh', 'chatZhMode', 'chatZhTarget', 'translatorMode']),
  retention: Object.freeze(Object.keys(RETENTION_DEFAULTS)),
  enhancer: Object.freeze(['activeProfile', 'profiles', 'referenceContext', 'referenceImages', 'referenceFiles',
    'documentMaxChars', 'enhanceShortcutEnabled', 'ruleBadgeVisible', 'rulePickerShortcutEnabled',
    'maxInputBytes', 'maxOutputTokens', 'maxOutputBytes', 'timeoutMs', 'historyMaxMessages', 'historyMaxBytes',
    'contextMaxBytes', 'fileMaxBytes', 'fileMaxCount']),
})
const owners = new Map(Object.entries(DOMAIN_KEYS).flatMap(([domain, keys]) => keys.map(key => [key, domain])))
export const SWITCHES = Object.freeze(['recallEnabled', 'versionTimelineEnabled', 'sidebarActivityBar',
  'zhEnabled', 'enhancerEnabled', 'hubEnabled', 'expertsEnabled', 'skillsEnabled', 'reviewDiagnosticsEnabled',
  'astraEffortsEnabled', 'astraPersistentEnabled', 'modelMenuEnabled', 'effortSliderEnabled',
  'modelLabelEnabled', 'agentTeamEnabled', 'multimodalMenuEnabled', 'multimodalMenuInlineEnabled', 'composerMediaModeEnabled',
  'persistentStatusEnabled', 'workspaceSwitcherEnabled',
  'panelPinsEnabled', 'rewriteEnabled', 'connectorImportEnabled',
  'anythingDshProviders', 'anythingImage', 'anythingAudio', 'anythingVideo', 'anythingAudioRead', 'anythingVideoRead',
  'advisorEnabled', 'advisorModelMenuEnabled',
  'advisorManualEnabled', 'advisorContextEnabled', ...evidenceSwitches, 'advisorSmartEnabled', 'advisorRequiredEnabled',
  'advisorRecordsEnabled', 'advisorPinnedHeadersEnabled', 'advisorManualFeedbackEnabled', 'reviewEnabled', 'reviewFindingsEnabled', 'reviewFeedbackEnabled', 'reviewRepairEnabled', 'reviewVerificationEnabled', 'reviewRecheckEnabled', 'acceptanceEnabled', 'acceptanceEvidenceEnabled', 'acceptancePreflightEnabled', 'acceptancePanelEnabled', 'advisorDedupEnabled', 'advisorCompactContextEnabled', 'mediaToolScopeEnabled', 'mediaPromptScopeEnabled', 'codingDiagnosticsEnabled', 'codingDecisionEnabled', 'codingFailuresEnabled', 'codingResumeEnabled', 'codingContinuityPanelEnabled',
  'imageEnabled', 'videoEnabled'])
const optIn = new Set(['reviewFindingsEnabled', 'reviewFeedbackEnabled', 'reviewRepairEnabled', 'reviewVerificationEnabled', 'reviewRecheckEnabled', 'acceptanceEnabled', 'acceptanceEvidenceEnabled', 'acceptancePreflightEnabled', 'acceptancePanelEnabled', 'advisorDedupEnabled', 'advisorCompactContextEnabled', 'mediaToolScopeEnabled', 'mediaPromptScopeEnabled', 'codingDiagnosticsEnabled', 'codingDecisionEnabled', 'codingFailuresEnabled', 'codingResumeEnabled', 'codingContinuityPanelEnabled', ...evidenceSwitches, 'advisorSmartEnabled', 'advisorRequiredEnabled', 'advisorManualFeedbackEnabled',
  'imageEnabled', 'videoEnabled', 'multimodalMenuEnabled', 'multimodalMenuInlineEnabled', 'composerMediaModeEnabled'])
export function enabled(config, key) {
  const value = readLive(config?.[key], key.startsWith('advisor') ? false : undefined)
  return optIn.has(key) ? value === true : value !== false
}
export function advisorMaxCalls(config) {
  const value = readLive(config?.advisorMaxCalls)
  return Number.isSafeInteger(value) && value >= 1 && value <= 5 ? value : 2
}
export const featureFlags = config => Object.fromEntries(SWITCHES.map(key => [key, enabled(config, key)]))

function readField(config, domain, key) {
  const value = config?.[domain]?.[key]
  // A broken advisor handle is not an absent field. Preserve it so a stale
  // legacy opt-in or an empty fallback route cannot authorize another call.
  return readLive(value, key.startsWith('advisor') ? value : undefined) === undefined ? config?.[key] : value
}

// Preserve volatile handles. The two services share this view for the entire fiber.
export function liveConfig(raw) {
  const view = {}
  for (const [key, domain] of owners) {
    Object.defineProperty(view, key, { enumerable: true, get: () => readField(raw, domain, key) })
  }
  return view
}

export function readDomain(raw, domain) {
  if (!Object.hasOwn(DOMAIN_KEYS, domain)) throw new RangeError('Unknown settings domain')
  const value = {}
  for (const key of DOMAIN_KEYS[domain]) {
    const item = readLive(readField(raw, domain, key))
    if (item !== undefined) value[key] = item
  }
  return value
}

// Migrate on the first explicit edit of a section, never as a side effect of opening it.
// The old keys remain available to a downgraded client. A nested value always wins.
export function mutateDomain(form, domain, ops) {
  const allowed = DOMAIN_KEYS[domain]
  if (!Object.hasOwn(DOMAIN_KEYS, domain) || !Array.isArray(ops) || !ops.length) throw new RangeError('Invalid settings operation')
  const raw = form.getSnapshot()?.value ?? {}
  const updates = new Map()
  for (const op of ops) {
    if (op?.op !== 'set' || !Array.isArray(op.path) || op.path.length !== 1 || !allowed.includes(op.path[0])) {
      throw new RangeError('Setting outside the selected section')
    }
    updates.set(op.path[0], op.value)
  }
  if (!raw[domain]) {
    const value = { ...readDomain(raw, domain), ...Object.fromEntries(updates) }
    return form.mutate([{ op: 'set', path: [domain], value }])
  }
  return form.mutate([...updates].map(([key, value]) => ({ op: 'set', path: [domain, key], value })))
}

export function scopedForm(form, ...domains) {
  if (!form) return null
  for (const domain of domains) if (!Object.hasOwn(DOMAIN_KEYS, domain)) throw new RangeError('Unknown settings domain')
  let last, cached
  return {
    subscribe: listener => form.subscribe(listener),
    getSnapshot() {
      const snap = form.getSnapshot()
      if (!snap?.value) return snap
      if (snap !== last) {
        last = snap
        cached = { ...snap, value: Object.assign({}, ...domains.map(domain => readDomain(snap.value, domain))) }
      }
      return cached
    },
    mutate(ops) {
      const domain = owners.get(ops?.[0]?.path?.[0])
      if (!domains.includes(domain)) throw new RangeError('Setting outside the selected section')
      return mutateDomain(form, domain, ops)
    },
  }
}
