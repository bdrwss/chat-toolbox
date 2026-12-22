import React, { useLayoutEffect, useRef, useState } from 'react'
import { SWITCHES, evidenceSwitches } from './config/domains.js'
import { Modal } from './shared/dialog.js'
import { ChevronIcon, format, SettingHint, SettingsRow, Switch } from './shared/settings-ui.js'

const h = React.createElement
const groups = {
  groupConversation: ['recallEnabled', 'versionTimelineEnabled', 'sidebarActivityBar', 'workspaceSwitcherEnabled', 'panelPinsEnabled', 'zhEnabled', 'persistentStatusEnabled'],
  groupExtensions: ['enhancerEnabled', 'rewriteEnabled', 'hubEnabled', 'expertsEnabled', 'skillsEnabled', 'connectorImportEnabled'],
  groupModels: ['modelMenuEnabled', 'effortSliderEnabled', 'modelLabelEnabled', 'agentTeamEnabled',
    'multimodalMenuEnabled', 'multimodalMenuInlineEnabled', 'composerMediaModeEnabled', 'astraEffortsEnabled', 'astraPersistentEnabled'],
  groupMedia: ['anythingDshProviders', 'anythingImage', 'anythingAudio', 'anythingVideo', 'anythingAudioRead', 'anythingVideoRead',
    'mediaToolScopeEnabled', 'mediaPromptScopeEnabled', 'imageEnabled', 'videoEnabled'],
  groupAdvisor: ['advisorEnabled', 'advisorModelMenuEnabled', 'advisorManualEnabled', 'advisorManualFeedbackEnabled', 'advisorContextEnabled', ...evidenceSwitches,
    'advisorSmartEnabled', 'advisorRequiredEnabled', 'advisorDedupEnabled', 'advisorCompactContextEnabled', 'advisorRecordsEnabled', 'advisorPinnedHeadersEnabled'],
  groupReview: ['reviewEnabled', 'reviewFindingsEnabled', 'reviewFeedbackEnabled', 'reviewRepairEnabled', 'reviewVerificationEnabled', 'reviewRecheckEnabled', 'reviewDiagnosticsEnabled'],
  groupAcceptance: ['acceptanceEnabled', 'acceptanceEvidenceEnabled', 'acceptancePreflightEnabled', 'acceptancePanelEnabled'],
  groupRecords: ['codingDiagnosticsEnabled', 'codingDecisionEnabled', 'codingFailuresEnabled', 'codingResumeEnabled', 'codingContinuityPanelEnabled'],
}

const dependencies = {
  versionTimelineEnabled: 'recallEnabled',
  workspaceSwitcherEnabled: 'sidebarActivityBar',
  panelPinsEnabled: 'sidebarActivityBar',
  expertsEnabled: 'hubEnabled',
  skillsEnabled: 'hubEnabled',
  rewriteEnabled: 'enhancerEnabled',
  reviewDiagnosticsEnabled: 'zhEnabled',
  effortSliderEnabled: 'modelMenuEnabled',
  modelLabelEnabled: 'modelMenuEnabled',
  agentTeamEnabled: 'modelMenuEnabled',
  multimodalMenuEnabled: 'modelMenuEnabled',
  multimodalMenuInlineEnabled: 'modelMenuEnabled',
  composerMediaModeEnabled: 'multimodalMenuEnabled',
  advisorModelMenuEnabled: 'modelMenuEnabled',
  advisorManualFeedbackEnabled: 'advisorManualEnabled',
  advisorPinnedHeadersEnabled: 'advisorRecordsEnabled',
  reviewFindingsEnabled: 'reviewEnabled',
  reviewFeedbackEnabled: 'reviewFindingsEnabled',
  reviewRepairEnabled: 'reviewFeedbackEnabled',
  reviewVerificationEnabled: 'reviewFeedbackEnabled',
  reviewRecheckEnabled: 'reviewVerificationEnabled',
}

function prerequisite(key, tools) {
  if (key.startsWith('advisor') && key !== 'advisorEnabled' && !tools.advisorEnabled) return 'advisorEnabled'
  if (key.startsWith('acceptance') && key !== 'acceptanceEnabled' && !tools.acceptanceEnabled) return 'acceptanceEnabled'
  // An existing permission can still be revoked when context sharing is paused.
  if (evidenceSwitches.includes(key) && !tools[key] && !tools.advisorContextEnabled) return 'advisorContextEnabled'
  const parent = dependencies[key]
  if (parent) return prerequisite(parent, tools) || (!tools[parent] && parent)
}

export function SwitchSettings({ t, tools, advisorModel, dsBot, writable, busy, notice, error, saveTool, onClose }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState({ groupConversation: true })
  const [folded, setFolded] = useState({})
  const [last, setLast] = useState(null)
  const list = useRef(null)
  const search = useRef(null)
  const scroll = useRef(0)
  const term = query.trim().toLowerCase()
  const matches = Object.entries(groups).map(([group, keys]) => [
    group, !term || t(group).toLowerCase().includes(term) ? keys
      : keys.filter(key => [t(key), t(key + 'Hint')].some(text => text.toLowerCase().includes(term))),
  ]).filter(([, keys]) => keys.length)
  const count = matches.reduce((sum, [, keys]) => sum + keys.length, 0)
  const filter = value => {
    if (!term && list.current) scroll.current = list.current.scrollTop
    setQuery(value)
    setFolded({})
  }
  useLayoutEffect(() => {
    if (list.current) list.current.scrollTop = term ? 0 : scroll.current
  }, [term])

  const reason = key => {
    if (dsBot && ['sidebarActivityBar', 'workspaceSwitcherEnabled', 'panelPinsEnabled'].includes(key)) return t('sidebar.dsBotDisabled')
    const missing = prerequisite(key, tools)
    return missing ? format(t('switchRequires'), { name: t(missing) }) : ''
  }
  const save = (key, value) => {
    if (!writable || busy || reason(key) || tools[key] === value) return
    setLast({ key, value })
    return saveTool(key, value)
  }
  const failed = last && error && tools[last.key] !== last.value
  const result = last && (busy ? t('saving') : failed ? error : tools[last.key] === last.value && notice)
  const row = key => {
    const id = 'dsh-mr-all-' + key
    const blocked = reason(key)
    return h(SettingsRow, {
      key, title: t(key), hint: [blocked, t(key + 'Hint')].filter(Boolean).join(' '),
      titleId: id + '-title', hintId: id + '-hint', controlId: id,
      control: h(Switch, {
        inputId: id, checked: tools[key], disabled: !writable || !!blocked, pending: busy,
        onChange: value => save(key, value), labelledBy: id + '-title', describedById: id + '-hint',
      }),
      warning: key === 'advisorContextEnabled' ? h('span', { role: 'status' },
        format(t('advisorEvidenceScope'), {
          model: advisorModel || t('advisorEvidenceDefault'),
          scope: evidenceSwitches.filter(field => tools.advisorEnabled && tools.advisorContextEnabled && tools[field])
            .map(field => t(field)).join(' / ') || t('advisorEvidenceNone'),
        })) : undefined,
    })
  }

  return h(Modal, { title: h('span', { className: 'dsh-mr-title-with-hint' },
    t('allSwitches'), h(SettingHint, { text: format(t('allSwitchesHint'), { count: SWITCHES.length }) })), titleId: 'dsh-mr-all-switches-title', closeLabel: t('close'), onClose },
    h('div', { className: 'dct-switch-search' },
      h('input', {
        type: 'search', className: 'dsh-ct-hub-search', placeholder: t('switchSearch'), 'aria-label': t('switchSearch'),
        'data-ct-initial-focus': '', autoComplete: 'off', value: query, ref: search,
        onChange: event => filter(event.target.value),
      }),
      query && h('button', { type: 'button', className: 'dsh-ct-dialog-close', title: t('switchClear'),
        'aria-label': t('switchClear'), onClick: () => { filter(''); search.current?.focus() } }, '×')),
    h('div', { className: 'dct-switch-meta' },
      term && h('span', { className: 'dsh-mr-page-sub', role: 'status' }, format(t('switchMatches'), { count })),
      !writable ? h('span', { role: 'status' }, t('readOnly')) : result && h('span', {
        className: failed ? 'dsh-mr-footer-status-error' : 'dsh-mr-footer-status', role: failed ? 'alert' : 'status',
      }, t(last.key), ' · ', result,
      failed && !reason(last.key) && h('button', {
        type: 'button', id: 'dct-switch-retry', className: 'dsh-mr-btn',
        onClick: () => { search.current?.focus(); return save(last.key, last.value) },
      }, t('switchRetry')))),
    h('div', { className: 'dct-switch-list', ref: list, 'aria-busy': busy },
      !count && h('p', { className: 'dsh-mr-page-sub' }, t('switchEmpty')),
      matches.map(([group, keys]) => {
        const id = 'dct-' + group
        const expanded = term ? !folded[group] : !!open[group]
        return h('section', { key: group },
          h('button', {
            type: 'button', className: 'dct-switch-group', 'aria-expanded': expanded, 'aria-controls': id, 'data-count': keys.length,
            onClick: () => term ? setFolded({ ...folded, [group]: expanded }) : setOpen({ ...open, [group]: !expanded }),
          }, h(ChevronIcon, { className: 'dsh-mr-about-chevron' }), t(group),
          h('span', { className: 'dsh-mr-page-sub' }, keys.length)),
          h('div', { id, hidden: !expanded }, keys.map(row)))
      })))
}
