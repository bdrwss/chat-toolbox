/** The Host's read-only presets and the plugin's editable expert presets. */
import React from 'react'
import { Notice, iconButton } from '../shared/settings-ui.js'
import { ExpertTransfer } from './expert-transfer.js'
import { ExpertIcon, PresetIcon } from './icons.js'
import { action, card, CatalogTab, section } from './catalog.js'
import { EXPERT_LIMITS as EXPERT_FIELD_LIMITS } from './fields.js'

const h = React.createElement
export { EXPERT_FIELD_LIMITS }

const STATUS_KEYS = {
  registered: 'hubExpertsStatusRegistered', broken: 'hubExpertsStatusBroken',
  unregistered: 'hubExpertsStatusUnregistered', pending: 'hubExpertsStatusPending',
}

// Translate only unnamed built-ins. Preserve metadata supplied by a preset author.
const BUILTINS = { standard: 'Standard', ptc: 'Ptc', minimal: 'Minimal', cordis: 'Cordis' }
function presetDisplay(item, t) {
  const key = item.name === undefined && Object.hasOwn(BUILTINS, item.id) && BUILTINS[item.id]
  return key ? { name: t(`hubPreset${key}Name`), description: t(`hubPreset${key}Description`) }
    : { name: item.name ?? item.id ?? '', description: item.description }
}

function statusBadge(status, t) {
  const suffix = status === 'registered' ? '' : status === 'pending' ? ' dsh-ct-hub-badge-warn' : ' dsh-ct-hub-badge-error'
  return h('span', { className: `dsh-ct-hub-badge${suffix}` }, t(STATUS_KEYS[status] ?? 'hubExpertsStatusPending'))
}

function list({ host, overview, t, matches, open, add, startSession, push }) {
  async function use(presetId) {
    if (typeof startSession !== 'function') return push('error', t('hubExpertsStartFailed'))
    try { await startSession(presetId) } catch (failure) {
      push('error', `${t('hubExpertsStartFailed')}: ${String(failure?.message ?? failure)}`)
    }
  }
  const useButton = (id, disabled) => iconButton('use', t('hubExpertsUse'), {
    onClick: () => use(id), disabled,
    className: 'dsh-mr-btn dsh-ct-hub-btn-use dsh-ct-hub-btn-sm',
  })
  const detailButton = (id, kind) => action('info', t('hubExpertsDetail'), () => open('detail', id, kind))
  const experts = [], presets = []
  for (const item of overview.experts) {
    if (!matches(item.id, item.name, item.description)) continue
    const badges = h('div', { className: 'dsh-ct-hub-badges' },
      h('span', { className: 'dsh-ct-hub-badge' }, `${t('hubExpertsBase')}: ${item.base}`), statusBadge(item.status, t))
    experts.push(card({
      key: item.id, Icon: ExpertIcon, kind: 'expert', name: item.name, subtitle: item.presetId,
      badges, description: item.description, detail: item.detail,
    }, useButton(item.presetId, item.status !== 'registered'), detailButton(item.id, 'expert'),
    action('edit', t('hubExpertsEdit'), () => open('edit', item.id, 'expert')),
    action('remove', t('hubExpertsRemove'), () => open('remove', item.id))))
  }
  for (const item of overview.presets) {
    const { name, description } = presetDisplay(item, t)
    if (!matches(item.id, name, description)) continue
    const badges = h('div', { className: 'dsh-ct-hub-badges' },
      item.isDefault ? h('span', { className: 'dsh-ct-hub-badge' }, t('hubExpertsDefault')) : null,
      item.broken === undefined ? null : h('span', { className: 'dsh-ct-hub-badge dsh-ct-hub-badge-error' }, t('hubExpertsBroken')))
    presets.push(card({
      key: item.id, Icon: PresetIcon, name, subtitle: item.id, badges, description, detail: item.broken,
    }, useButton(item.id, item.broken !== undefined), detailButton(item.id, 'preset')))
  }
  return h(React.Fragment, null,
    overview.available ? null : h(Notice, { kind: 'warn' }, t('hubExpertsUnavailable')),
    section(t('hubExpertsMine'), experts, t(overview.experts.length ? 'hubExpertsNoMatch' : 'hubExpertsEmptyMine'), overview.experts.length ? null : add,
      h(ExpertTransfer, { host, overview, t, push })),
    section(t('hubExpertsHost'), presets, t(overview.presets.length ? 'hubExpertsNoMatch' : 'hubExpertsEmptyHost')))
}

function detail(value, id, overview, t) {
  const preset = value.kind === 'preset'
  const display = preset ? presetDisplay(value, t) : value
  const content = preset ? value.content : value.prompt
  const base = preset ? undefined : overview?.presets?.find(item => item.id === value.base)
  const count = typeof value.prompt === 'string' ? value.prompt.length : value.promptLength ?? 0
  const body = h(React.Fragment, null,
    h('p', { className: 'dsh-ct-hub-item-id' }, preset ? value.id : value.presetId),
    value.kind === 'expert' ? h('div', { className: 'dsh-ct-hub-badges' },
      h('span', { className: 'dsh-ct-hub-badge' }, `${t('hubExpertsBase')}: ${base ? presetDisplay(base, t).name : value.base}`),
      statusBadge(value.status, t),
      h('span', { className: 'dsh-ct-hub-badge' }, t(count === 1 ? 'hubExpertsPromptLengthOne' : 'hubExpertsPromptLength', { count }))) : null,
    display.description === undefined ? null : h('p', { className: 'dsh-ct-hub-item-desc dsh-ct-hub-detail-desc' }, display.description),
    value.broken === undefined ? null : h(Notice, { kind: 'error' }, value.broken),
    h('pre', { className: 'dsh-ct-hub-code' }, content || t('hubExpertsNoContent')))
  return { title: display.name ?? id, content, body }
}

function form({ t, field, mode, overview }) {
  const options = [h('option', { key: '', value: '' }, ''), ...(overview?.presets ?? []).map(preset =>
    h('option', { key: preset.id, value: preset.id }, `${presetDisplay(preset, t).name}（${preset.id}）`))]
  return h(React.Fragment, null,
    field('id', t('hubExpertsFieldId'), { disabled: mode === 'edit', hint: t('hubExpertsFieldIdHint') }),
    field('name', t('hubExpertsFieldName')),
    field('description', t('hubExpertsFieldDescription')),
    field('base', t('hubExpertsFieldBase'), { tag: 'select', options }),
    field('prompt', t('hubExpertsPrompt'), { tag: 'textarea', hint: t('hubExpertsPromptHint') }))
}

const expert = {
  kind: 'expert', key: 'id', prefix: 'hubExperts', readError: 'hubExpertsLoadFailed',
  list, detail, form, limits: EXPERT_FIELD_LIMITS, collections: ['experts', 'presets'],
  disableCreate: overview => overview?.available !== true,
  readRequest(overview, id, kind) {
    // Keep id-only requests compatible with older Hosts whenever unambiguous.
    const other = kind === 'expert' ? overview.presets : overview.experts
    return other.some(row => row.id === id) ? { id, kind } : { id }
  },
  create({ presets, defaultId }) {
    const base = presets.find(row => row.id === defaultId) ?? presets[0]
    return { id: '', name: '', description: '', base: base?.id ?? '', prompt: '' }
  },
  saved(result, t, push) {
    const status = result?.expert?.status
    if (status === 'registered') return push('ok', t('hubExpertsSaved'))
    const failed = status === 'unregistered' || status === 'broken'
    push(failed ? 'error' : 'ok', t('hubExpertsSavedStatus', { status: t(STATUS_KEYS[status] ?? 'hubExpertsStatusPending') }))
  },
  edit: value => ({ id: value.id, name: value.name ?? '', description: value.description ?? '', base: value.base ?? '', prompt: value.prompt ?? '' }),
  removeName: (overview, id) => overview?.experts.find(item => item.id === id)?.name,
  failure: (failure, t) => String(failure?.code ?? '').endsWith('expert-base-unknown') ? t('hubExpertErrorBaseUnknown') : undefined,
  errors: {
    'id.required': 'hubExpertErrorIdRequired', 'id.pattern': 'hubExpertErrorIdPattern',
    'name.required': 'hubExpertErrorNameRequired', 'name.too-long': 'hubExpertErrorNameTooLong',
    'description.too-long': 'hubExpertErrorDescriptionTooLong', 'base.required': 'hubExpertErrorBaseRequired',
    'prompt.required': 'hubExpertErrorPromptRequired', 'prompt.too-long': 'hubExpertErrorPromptTooLong',
  },
}

export function ExpertsTab({ remote, t, startSession, toasts, onOverview, search }) {
  return h(CatalogTab, { spec: expert, remote, t, startSession, toasts, onOverview, search })
}
