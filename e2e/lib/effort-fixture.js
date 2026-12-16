import React from 'react'
import { createRoot } from 'react-dom/client'
import { createPortal } from 'react-dom'
import { EffortSlider } from '../../src/effort-slider.js'

const h = React.createElement
const efforts = ['Low', 'Medium', 'High'].map(name => ({ name, id: name.toLowerCase() }))
let state = { current: { provider: 'test', model: 'm' }, pending: null,
  groups: [{ id: 'test', models: [{ id: 'm', reasoning: { defaultEffort: 'low', efforts } }] }] }
export const calls = []
export const pending = []
export const dismissals = []
export const failures = []
const listeners = new Set()
const directory = {
  store: {
    getSnapshot: () => state,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
  },
  select(value) {
    calls.push(value)
    state = { ...state, pending: value }
    for (const fn of listeners) fn()
    return new Promise(resolve => pending.push({ value, resolve }))
  },
}

export function finishSelection(result) {
  const request = pending.shift()
  if (!request) throw new Error('No selection is pending')
  state = {
    ...state,
    pending: null,
    ...(result.ok ? { current: request.value } : {}),
  }
  for (const fn of listeners) fn()
  request.resolve(result)
}

function MenuFixture() {
  const [open, setOpen] = React.useState(true)
  const root = React.useRef(null)
  const menu = React.useRef(null)
  const trigger = React.useRef(null)
  const close = () => {
    dismissals.push('dismiss')
    setOpen(false)
    queueMicrotask(() => trigger.current?.focus())
  }
  React.useEffect(() => {
    if (!open) return
    const outside = event => {
      if (root.current?.contains(event.target) || menu.current?.contains(event.target)) return
      dismissals.push('outside')
      setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('mousedown', outside)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('mousedown', outside)
    }
  }, [open])
  const menuOrRootContains = target => root.current?.contains(target) || menu.current?.contains(target)
  return h('div', {
    ref: root,
    onBlur: event => { if (!menuOrRootContains(event.relatedTarget)) setOpen(false) },
    onKeyDown: event => { if (event.key === 'Escape' && open) close() },
  },
  h('button', { id: 'trigger', ref: trigger, onClick: () => setOpen(true) }, 'Model'),
  open && createPortal(h('div', {
    ref: menu, 'data-model-menu': '', role: 'menu', style: { width: 232 },
  },
  h('button', { role: 'menuitem' }, h('span', { 'data-model-id': 'm' }, 'Model')),
  h('button', { role: 'menuitem' }, h('span', null, 'menu.effort')),
  h(EffortSlider, { directory, t: key => key, reportFailure: message => failures.push(message), dismiss: close }),
  h('button', { role: 'menuitem' }, 'Team')), document.body))
}

const root = createRoot(document.body.appendChild(document.createElement('div')))
root.render(h(MenuFixture))
