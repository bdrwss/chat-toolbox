import React, { useRef, useState } from 'react'
import { AcceptancePanel } from './acceptance-panel.js'
import { ContinuityPanel } from './continuity-panel.js'
import { ChevronIcon } from './shared/settings-ui.js'

const h = React.createElement
let Menu
try { Menu = require('@deepseek-ai/dsh-client-ui-primitives').Menu } catch { /* standalone renderers */ }

export function CodingTools(props) {
  return h(Tools, { ...props, key: props.sessionId })
}

function Tools({ sessionId, acceptance, records, t }) {
  const [open, setOpen] = useState(false)
  const [panel, setPanel] = useState('')
  const anchor = useRef(null)
  const label = t('codingTools')
  const items = []
  if (acceptance) items.push({ id: 'acceptance', label: t('acceptance.title') })
  if (records) items.push({ id: 'records', label: t('continuity.title') })
  if (!items.length) return null
  const select = id => {
    setOpen(false)
    anchor.current?.focus({ preventScroll: true })
    setPanel(id)
  }
  const dialog = { sessionId, t, onClose: () => setPanel('') }
  return h(React.Fragment, null,
    Menu ? h(Menu, {
      open, portal: true, side: 'top', align: 'end', autoFocus: true, items,
      onClose: () => setOpen(false), onSelect: select, listClassName: 'dct-coding-menu',
      anchor: h('button', {
        type: 'button', ref: anchor, disabled: !sessionId, 'aria-haspopup': 'menu', 'aria-expanded': open,
        className: 'dct-coding-tools', title: label, 'aria-label': label, onClick: () => setOpen(!open),
        onKeyDown: event => {
          if (!open && !event.nativeEvent.isComposing && ['ArrowDown', 'ArrowUp'].includes(event.key)) {
            event.preventDefault()
            event.stopPropagation()
            setOpen(true)
          }
        },
      }, h('svg', { className: 'dct-compact', width: 16, height: 16, viewBox: '0 0 16 16', 'aria-hidden': true,
        fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' },
      h('path', { d: 'm4 5-3 3 3 3m8-6 3 3-3 3M9.5 3l-3 10' })),
      h('span', { className: 'dct-wide' }, label), h(ChevronIcon, { className: 'dct-chevron' })),
    }) : h('select', {
      'aria-label': label, className: 'dct-coding-tools', value: '', disabled: !sessionId, ref: anchor,
      onChange: event => select(event.target.value),
    }, h('option', { value: '', disabled: true }, label),
    items.map(item => h('option', { value: item.id, key: item.id }, item.label))),
    panel === 'acceptance' && acceptance && h(AcceptancePanel, { ...dialog, report: acceptance }),
    panel === 'records' && records && h(ContinuityPanel, { ...dialog, report: records }))
}
