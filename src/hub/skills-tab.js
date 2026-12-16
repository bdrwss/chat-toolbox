/** Skills include loaded projects and the current preset. Only plugin-managed entries offer deletion. */
import React from 'react'
import { Notice } from '../shared/settings-ui.js'
import { SkillIcon } from './icons.js'
import { action, card, CatalogTab, section } from './catalog.js'
import { SKILL_LIMITS as SKILL_FIELD_LIMITS } from './fields.js'

const h = React.createElement
export { SKILL_FIELD_LIMITS }

function badges(skill, t) {
  return h('div', { className: 'dsh-ct-hub-badges' },
    skill.managed ? h('span', { className: 'dsh-ct-hub-badge' }, t('hubSkillManaged')) : null,
    skill.pendingDiscovery === true ? h('span', { className: 'dsh-ct-hub-badge dsh-ct-hub-badge-warn' }, t('hubSkillPendingDiscovery')) : null,
    skill.modelInvocable === false ? h('span', { className: 'dsh-ct-hub-badge' }, t('hubSkillUserOnly')) : null)
}

const manifestBlocked = overview => overview?.manifestWarning !== undefined || undefined

function notice(overview, t) {
  return h(React.Fragment, null,
    h('p', { className: 'dsh-ct-hub-status' }, t(overview?.sessionScoped === true ? 'hubSkillsScopeSession' : 'hubSkillsScopeRegistry')),
    overview?.warning === 'session-catalog-failed' ? h(Notice, { kind: 'warn' }, t('hubSkillsSessionFallback')) : null,
    overview?.projectsIncomplete ? h(Notice, { kind: 'warn' }, t('hubSkillProjectsIncomplete')) : null,
    manifestBlocked(overview) ? h(Notice, { kind: 'warn' }, t('hubSkillManifestWarning')) : null)
}

function SkillList({ overview, t, matches, open, add }) {
  const [filter, setFilter] = React.useState('All')
  const controls = h('div', { className: 'dsh-ct-hub-transfer', role: 'group', 'aria-label': t('hubSkillScope'),
    onKeyDown: event => { if (event.key === 'Escape') setFilter('All') },
  }, ['All', 'Global', 'Project'].map(value => h('button', {
    type: 'button', key: value, 'aria-pressed': filter === value,
    className: `dsh-mr-btn${filter === value ? ' dsh-mr-btn-primary' : ''}`,
    onClick: () => setFilter(value),
  }, t(`hubSkillScope${value}`))))
  const cards = []
  const rows = overview.skills.filter(row => filter === 'All' || (filter === 'Project') === !!row.project)
  for (const skill of rows) {
    if (!matches(skill.name, skill.description, skill.whenToUse)) continue
    cards.push(card({
      key: JSON.stringify([skill.name, skill.project]), Icon: SkillIcon, kind: 'skill', name: skill.name,
      subtitle: skill.path, badges: badges(skill, t), description: skill.description,
    }, action('info', t('hubSkillDetail'), () => open('detail', skill.name, undefined, skill.project)),
    skill.managed ? action('remove', t('hubSkillRemove'), () => open('remove', skill.name), manifestBlocked(overview)) : null))
  }
  const empty = rows.length ? 'hubSkillNoMatch' : filter === 'All' ? 'hubSkillsEmpty' : `hubSkill${filter}Empty`
  return section(t('hubSkillsCatalog'), cards, t(empty), empty === 'hubSkillsEmpty' ? add : null, controls)
}

function detail(value, name, overview, t) {
  const description = text => h('p', { className: 'dsh-ct-hub-item-desc dsh-ct-hub-detail-desc' }, text)
  const body = h(React.Fragment, null,
    value.path === undefined ? null : h('p', { className: 'dsh-ct-hub-item-id' }, value.path),
    value.managed === true || value.pendingDiscovery === true || value.modelInvocable === false ? badges(value, t) : null,
    value.description === undefined || value.description === '' ? null : description(value.description),
    value.whenToUse === undefined || value.whenToUse === '' ? null : h('div', { className: 'dsh-ct-hub-detail-note' },
      h('span', { className: 'dsh-ct-hub-detail-label' }, t('hubSkillWhenToUseLabel')), description(value.whenToUse)),
    value.truncated ? h(Notice, { kind: 'warn' }, t('hubSkillTruncated')) : null,
    value.content === undefined ? h('p', { className: 'dsh-ct-hub-status' }, t('hubSkillNoFile'))
      : h('pre', { className: 'dsh-ct-hub-code' }, value.content))
  return { title: value.name ?? name, content: value.content, body }
}

function form({ t, field, fields, update, busy }) {
  const check = (key, label) => h('label', null, h('input', {
    type: 'checkbox', checked: fields[key], disabled: busy || undefined, onChange: event => update(key, event.target.checked),
  }), t(label))
  return h(React.Fragment, null,
    field('name', t('hubSkillFieldName'), { hint: t('hubSkillFieldNameHint') }),
    field('description', t('hubSkillFieldDescription'), { hint: t('hubSkillFieldDescriptionHint') }),
    field('whenToUse', t('hubSkillFieldWhenToUse'), { suffix: 'when-to-use' }),
    field('body', t('hubSkillFieldBody'), { tag: 'textarea', hint: t('hubSkillFieldBodyHint') }),
    h('div', { className: 'dsh-ct-hub-checks' },
      check('userInvocable', 'hubSkillUserInvocable'), check('modelInvocable', 'hubSkillModelInvocable')))
}

const skill = {
  kind: 'skill', key: 'name', prefix: 'hubSkill', readError: 'hubSkillReadFailed',
  list: props => h(SkillList, props), notice, detail, form, limits: SKILL_FIELD_LIMITS, collections: ['skills'],
  request: sessionId => sessionId ? { sessionId } : {},
  disableCreate: manifestBlocked,
  create: () => ({ name: '', description: '', whenToUse: '', body: '', userInvocable: true, modelInvocable: true }),
  errors: {
    'name.required': 'hubSkillErrorNameRequired', 'name.pattern': 'hubSkillErrorNamePattern',
    'description.required': 'hubSkillErrorDescriptionRequired', 'description.too-long': 'hubSkillErrorDescriptionTooLong',
    'whenToUse.too-long': 'hubSkillErrorWhenToUseTooLong',
    'body.required': 'hubSkillErrorBodyRequired', 'body.too-long': 'hubSkillErrorBodyTooLong',
  },
}

export function SkillsTab({ remote, t, sessionId, toasts, search }) {
  return h(CatalogTab, { spec: skill, remote, t, sessionId: typeof sessionId === 'string' ? sessionId : undefined, toasts, search })
}
