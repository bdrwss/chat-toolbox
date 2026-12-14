import React, { useId, useState } from 'react'
import { Modal } from '../../../shared/dialog.js'
import { createEnhancedSnapshot } from '../../workflow.js'
import { mergePromptDiff } from './diff.js'
import { TooltipButton } from './tooltip.js'
import { CheckIcon, CloseIcon } from '../icons.js'

const h = React.createElement

/** Highlight the changed middle of each paragraph without splitting surrogate pairs. */
function paragraph(line, other, tag, t) {
  if (!line) return h('span', { className: 'dsh-pe-diff-absent', 'aria-label': t('diffAbsent') }, '—')
  if (!line.text) return h('span', { className: 'dsh-pe-diff-absent' }, t('diffBlank'))
  if (line.text === other?.text) return line.text
  const own = Array.from(line.text)
  const peer = Array.from(other?.text ?? '')
  let start = 0, end = 0
  while (start < own.length && own[start] === peer[start]) start++
  while (end < Math.min(own.length, peer.length) - start && own.at(-end - 1) === peer.at(-end - 1)) end++
  return h(React.Fragment, null, own.slice(0, start).join(''),
    h(tag, null, own.slice(start, own.length - end).join('')), own.slice(own.length - end).join(''))
}

/** Local choices never mutate the composer. Only an explicit apply invokes the caller. */
export function ChangeReviewPanel({ diff, onApply, onCancel, t }) {
  const titleId = useId()
  const [choices, setChoices] = useState(() => new Map())
  const selected = [...choices.values()].filter(Boolean).length
  const invalid = selected > 0 && !createEnhancedSnapshot(diff.run, mergePromptDiff(diff, choices))
  const choose = (index, value) => setChoices(previous => new Map(previous).set(index, value))
  const onKeyDown = event => {
    if (event.isComposing) return
    if (event.key === 'Enter' || event.key === ' ') event.stopPropagation()
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return
    const side = event.target.dataset?.choice
    if (!side) return
    event.preventDefault()
    event.stopPropagation()
    const buttons = [...event.currentTarget.querySelectorAll('[data-choice]')]
    const index = buttons.indexOf(event.target)
    const step = { ArrowUp: -2, ArrowDown: 2, ArrowLeft: -1, ArrowRight: 1 }[event.key]
    const next = index + step
    if (next >= 0 && next < buttons.length) buttons[next].focus()
  }
  let number = 0
  return h(Modal, {
    title: t('diffTitle'), titleId, closeLabel: t('diffCancel') + ' (Esc)', onClose: onCancel,
    footer: h('div', { className: 'dsh-pe-diff-actions', onKeyDown },
      h('button', { type: 'button', className: 'dsh-pe-btn', onClick: onCancel }, t('diffCancel')),
      h('button', {
        type: 'button', className: 'dsh-pe-btn', disabled: !selected || invalid,
        'data-review': 'selected', onClick: () => onApply(choices),
      }, t('diffApply', { n: selected })),
      h('button', {
        type: 'button', className: 'dsh-pe-btn dsh-pe-btn-primary', 'data-review': 'all', onClick: () => onApply(),
      }, h(CheckIcon), t('diffAll'))),
  },
  h('div', { className: 'dsh-pe-diff', onKeyDown },
    h('p', { className: 'dsh-pe-diff-hint' }, t('diffHint')),
    h('div', { className: 'dsh-pe-diff-head' }, h('strong', null, t('diffOriginal')), h('strong', null, t('diffEnhanced'))),
    diff.rows.map((row, index) => {
      if (row.changed) number++
      const cell = enhanced => {
        const line = enhanced ? row.enhanced : row.original
        const other = enhanced ? row.original : row.enhanced
        const chosen = choices.get(index) === enhanced
        return h('div', { className: 'dsh-pe-diff-cell' + (chosen ? ' is-chosen' : '') },
          h('span', { className: 'dsh-pe-diff-text' }, row.fixed !== undefined
            ? h('code', null, row.fixed)
            : paragraph(line, other, enhanced ? 'ins' : 'del', t)),
          row.changed ? h(TooltipButton, { buttonProps: {
            className: 'dsh-pe-icon-btn', 'aria-pressed': chosen,
            'aria-label': t(enhanced ? 'diffAccept' : 'diffReject', { n: number }),
            'data-choice': enhanced ? 'accept' : 'reject', onClick: () => choose(index, enhanced),
          } }, h(enhanced ? CheckIcon : CloseIcon)) : null)
      }
      return h('div', {
        key: index, className: 'dsh-pe-diff-row' + (row.changed ? ' is-changed' : ''),
      }, cell(false), cell(true))
    })),
  invalid ? h('p', { className: 'dsh-pe-rule-error', role: 'alert' }, t('diffInvalid')) : null)
}
