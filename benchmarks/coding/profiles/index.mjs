import { baseline, groups } from '../protocol.mjs'
import { SWITCHES } from '../../../src/config/domains.js'

export function profile(group, reviewer) {
  if (!groups.includes(group)) throw Error('Unknown group')
  if (group === 'A') return { plugin: null }
  if (group === 'B') return { plugin: baseline, tools: {} }
  const tools = { astraPersistentEnabled: false }
  if (group === 'C') {
    const ui = new Set(['recallEnabled', 'versionTimelineEnabled', 'sidebarActivityBar', 'panelPinsEnabled', 'modelLabelEnabled', 'workspaceSwitcherEnabled'])
    for (const key of SWITCHES) if (key !== 'zhEnabled') tools[key] = ui.has(key)
    return { plugin: 'candidate', tools, zh: { zhEnabled: false } }
  }
  if (!/^[\w.-]+\/[\w./-]+$/u.test(reviewer)) throw Error('Missing reviewer route')
  Object.assign(tools, { advisorModel: reviewer, advisorEnabled: true, advisorSmartEnabled: true, advisorContextEnabled: true,
    advisorErrorsEnabled: true, advisorDiffEnabled: true, advisorSourceEnabled: true, advisorMaxCalls: 2, reviewEnabled: false })
  if (group >= 'E') Object.assign(tools, { reviewModel: reviewer, reviewEnabled: true, reviewFindingsEnabled: true,
    reviewFeedbackEnabled: true, reviewRepairEnabled: true, reviewVerificationEnabled: true, reviewRecheckEnabled: true })
  if (group >= 'F') Object.assign(tools, { acceptanceEnabled: true, acceptanceEvidenceEnabled: true, acceptancePreflightEnabled: true, acceptancePanelEnabled: true })
  if (group >= 'G') Object.assign(tools, { advisorTriggerPolicy: 'lean', advisorDedupEnabled: true, advisorCompactContextEnabled: true,
    mediaToolScopeEnabled: true, mediaPromptScopeEnabled: true, mediaScopeMode: 'coding' })
  if (group >= 'H') Object.assign(tools, { codingDecisionEnabled: true, codingFailuresEnabled: true, codingResumeEnabled: true, codingContinuityPanelEnabled: true })
  if (group === 'I') Object.assign(tools, { advisorTriggerPolicy: 'deep', advisorRequiredEnabled: true, advisorMaxCalls: 4 })
  return { plugin: 'candidate', tools }
}
