import React, { useSyncExternalStore, useId } from 'react'
import { Modal } from '../shared/dialog.js'

const h = React.createElement

export function ReviewCards({ sessionId, controller, t }) {
  const state = useSyncExternalStore(controller.subscribe, () => controller.getSnapshot(sessionId))
  const titleId = useId()
  if (!state) return null
  const button = (key, onClick) => h('button', { type: 'button', className: 'dct-review-btn', onClick }, t('review.' + key))
  if (state.run) return h('button', { type: 'button', className: 'dct-review-btn', 'data-cancel': '',
    'aria-label': t('review.cancel'), title: t('review.cancel'), onClick: () => controller.cancel(sessionId) },
  h('span', { className: 'dct-wide' }, t('review.cancel')), h('span', { className: 'dct-compact', 'aria-hidden': true }, '■'))
  const { rows } = state
  const title = `${t('review.findings')} · ${rows.length}`
  return h(React.Fragment, null,
    h('button', { type: 'button', className: 'dct-review-btn', 'aria-haspopup': 'dialog', 'aria-expanded': state.open,
      title, 'aria-label': title, onClick: () => controller.show(sessionId, true) },
    h('span', { className: 'dct-wide' }, title),
    h('span', { className: 'dct-compact', 'aria-hidden': true },
      h('svg', { width: 15, height: 15, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' },
      h('path', { d: 'M2 2.5h12v9H8l-4.5 3v-3H2zM8 5v2.5M8 9h.01' })), rows.length)),
    state.open && h(Modal, { titleId, title, closeLabel: t('review.close'), onClose: () => controller.show(sessionId, false),
      footer: h(React.Fragment, null,
        state.error && h('span', { role: 'alert' }, t('review.actionFailed')),
        controller.canCheck && h('button', { type: 'button', className: 'dct-review-btn',
          disabled: !!state.pending || !rows.some(row => row.selected), onClick: () => controller.check(sessionId) },
        t(state.pending ? 'review.checking' : 'review.check')),
        !state.pending && controller.canRecheck && rows.some(row => row.status === 'verified') && button('recheck', () => controller.check(sessionId, 'recheck')),
        button('clear', () => controller.cancel(sessionId))) },
    h('section', { className: 'dct-review' }, rows.map((row, index) =>
      h('article', { key: row.id ?? index },
        h('label', null, h('input', { type: 'checkbox', checked: !!row.selected,
          disabled: !!state.pending || !row.id || row.ignored || row.status !== 'pending', onChange: () => controller.toggle(sessionId, index, 'selected') }),
        h('strong', null, t('review.' + row.severity), ' · ', row.title)),
        h('details', null, h('summary', null, row.file, row.line ? ':' + row.line : '', ' · ', t('review.' + (row.status ?? 'stale'))),
          ...['evidence', 'impact', 'verification'].map(key => h('p', { key }, h('strong', null, t('review.' + key)), ' · ', row[key]))),
        row.verdict && h('strong', null, t('review.' + row.verdict)),
        row.reason && h('p', null, row.reason),
        !state.pending && controller.canRepair && row.status === 'confirmed' && button('repair', () => controller.check(sessionId, 'repair', row.id)),
        !state.pending && controller.canVerify && ['requested', 'modified', 'verified', 'failed'].includes(row.status) && button('verify', () => controller.check(sessionId, 'verify', row.id)),
        row.status === 'modified' && h('p', null, t('review.retest')),
        !state.pending && row.id && row.status === 'pending' && button(row.ignored ? 'restore' : 'ignore', () => controller.toggle(sessionId, index, 'ignored')))))))
}
