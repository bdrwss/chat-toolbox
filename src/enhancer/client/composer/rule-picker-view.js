import React, { useEffect, useMemo, useRef, useState } from 'react'
import { currentRuleSelection, pickerPosition, useRulePicker } from './rule-picker.js'

const h = React.createElement

/**
 * Keyboard-navigable rule menu. It is rendered by the composer surface even
 * when the draft is empty, so Ctrl+J keeps working independently of the ✦ button.
 */
export function RulePicker({ controller, form, sessionId, t }) {
  const state = useRulePicker(controller)
  const value = form.getSnapshot?.().value
  const { active, options } = useMemo(() => currentRuleSelection(value, t), [value, t])
  const [highlight, setHighlight] = useState(0)
  const listRef = useRef(null)
  const rootRef = useRef(null)
  const open = state.open && state.owner === sessionId
  const position = pickerPosition(state.anchor, globalThis.innerWidth ?? 1024)

  useEffect(() => {
    if (!open) return
    const index = Math.max(0, options.findIndex(option => option.id === active))
    setHighlight(index)
  }, [open, active]) // options is derived from the live snapshot; reset only on open/selection.

  useEffect(() => {
    if (!open) return undefined
    const onKeyDown = event => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        controller.close()
        return
      }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        event.stopPropagation()
        setHighlight(current => {
          const delta = event.key === 'ArrowDown' ? 1 : -1
          return options.length === 0 ? 0 : (current + delta + options.length) % options.length
        })
        return
      }
      if (event.key === 'Enter') {
        event.preventDefault()
        event.stopPropagation()
        const option = options[highlight]
        if (option !== undefined && !state.busy) void controller.select(form, option.id)
      }
    }
    const onPointerDown = event => {
      if (rootRef.current?.contains?.(event.target)) return
      // The badge has its own click toggle; letting that click run avoids a
      // close/open flicker. Any other outside click dismisses immediately.
      if (event.target?.closest?.('[data-dsh-pe-rule-trigger="true"]')) return
      controller.close()
    }
    const onScroll = event => {
      if (rootRef.current?.contains?.(event.target)) return
      controller.close()
    }
    document.addEventListener('keydown', onKeyDown, true)
    document.addEventListener('pointerdown', onPointerDown, true)
    window.addEventListener('resize', controller.close)
    window.addEventListener('scroll', onScroll, true)
    return () => {
      document.removeEventListener('keydown', onKeyDown, true)
      document.removeEventListener('pointerdown', onPointerDown, true)
      window.removeEventListener('resize', controller.close)
      window.removeEventListener('scroll', onScroll, true)
    }
  }, [open, options, highlight, state.busy, form, controller])

  useEffect(() => {
    if (!open) return
    const node = listRef.current?.querySelectorAll?.('[role="option"]')?.[highlight]
    node?.scrollIntoView?.({ block: 'nearest' })
  }, [highlight, open])

  if (!open) return null
  const style = {
    position: 'fixed',
    zIndex: 10002,
    width: `${position.width}px`,
    left: `${position.left}px`,
    ...(position.top === undefined ? { bottom: `${position.bottom}px` } : { top: `${position.top}px` }),
  }
  return h('div', {
    ref: rootRef,
    className: 'dsh-pe-rule-picker',
    style,
    role: 'dialog',
    'aria-label': t('rulePickerTitle'),
    'data-placement': position.placement,
  },
  h('div', { className: 'dsh-pe-rule-picker-title' }, t('rulePickerTitle')),
  h('div', {
    ref: listRef,
    className: 'dsh-pe-rule-list',
    role: 'listbox',
    'aria-label': t('rulePickerTitle'),
  }, options.map((option, index) => h('button', {
    key: option.id,
    type: 'button',
    role: 'option',
    'aria-selected': option.id === active,
    className: 'dsh-pe-rule-option'
      + (option.id === active ? ' is-active' : '')
      + (index === highlight ? ' is-highlighted' : ''),
    onMouseEnter: () => setHighlight(index),
    onClick: () => { void controller.select(form, option.id) },
  },
  h('span', { className: 'dsh-pe-rule-badge', 'aria-hidden': true }, option.badge),
  h('span', { className: 'dsh-pe-rule-name' }, option.name),
  option.id === active ? h('span', { className: 'dsh-pe-rule-check', 'aria-hidden': true }, '✓') : null))),
  state.error === 'activateFailed'
    ? h('p', { className: 'dsh-pe-rule-error', role: 'alert' }, t('activateFailed'))
    : null,
  state.shortcutConflict
    ? h('p', { className: 'dsh-pe-rule-error' }, t('shortcutConflict'))
    : null,
  h('div', { className: 'dsh-pe-rule-hint' }, t('rulePickerHint')))
}
