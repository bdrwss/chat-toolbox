import React, { useLayoutEffect, useRef, useState } from 'react'
import { IconButtonWithTooltip } from '../shared/tooltip.js'
import { CopyButton } from '../shared/copy-button.js'

const h = React.createElement

// The symbol is inherited from the settings action stylesheet. Keep the text
// fallback for forced colors and browsers without mask support.
export function action(icon, label, { disabled = false, busy = false, onClick, primary = false } = {}) {
  return h('span', { className: 'dsh-mcp-action', 'data-ct-icon': busy ? 'busy' : icon },
    h(IconButtonWithTooltip, {
      className: primary ? 'dsh-mr-btn dsh-mr-btn-primary' : 'dsh-mr-btn',
      label, disabled: disabled || busy, busy, onClick,
    }, label))
}

const mask = value => value.replace(/[^\n]/g, '•')

// Textarea has no password type. Keep real values out of the masked DOM and
// splice only the typed/pasted range into the original multiline draft.
function applyMaskedEdit(before, after, end) {
  const previous = mask(before)
  const tail = Math.min(before.length, after.length - end)
  let start = 0
  const limit = Math.min(end, before.length - tail)
  while (start < limit && previous[start] === after[start]) start++
  return before.slice(0, start) + after.slice(start, end) + before.slice(before.length - tail)
}

export function SecretField({ t, label, multiline, input }) {
  const [visible, setVisible] = useState(false)
  const caret = useRef(null)
  useLayoutEffect(() => {
    if (caret.current === null) return
    const { field, end } = caret.current
    field.setSelectionRange?.(end, end)
    caret.current = null
  })
  const masked = multiline && !visible
  const field = h(multiline ? 'textarea' : 'input', {
    ...input,
    type: multiline ? undefined : visible ? 'text' : 'password',
    value: masked ? mask(input.value) : input.value,
    autoComplete: 'off', spellCheck: false, autoCorrect: 'off', autoCapitalize: 'off',
    onChange: event => {
      const field = event.target
      if (!masked || !Number.isInteger(field.selectionStart)) return input.onChange(event)
      const end = field.selectionStart
      caret.current = { field, end }
      input.onChange({ target: { value: applyMaskedEdit(input.value, field.value, end) } })
    },
  })
  return h('div', { className: 'dsh-mcp-secret' }, field,
    action(visible ? 'hide' : 'show', t(visible ? 'mcpHideField' : 'mcpShowField', { field: label }), {
      disabled: input.disabled, onClick: () => setVisible(value => !value),
    }))
}

/** One disclosure for less frequent profile operations. Tab follows native button order. */
export function ProfileActions({ t, writable, servers, busy, exported, onError, onImport, onRestore }) {
  const [open, setOpen] = useState(false)
  const trigger = useRef(null)
  if (!writable && exported === undefined) return null
  function choose(run) {
    setOpen(false)
    trigger.current?.focus()
    run()
  }
  return h('div', {
    className: 'dsh-mcp-more',
    onBlur: event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false) },
    onKeyDown: event => {
      if (event.key !== 'Escape' || !open) return
      event.preventDefault()
      event.stopPropagation()
      setOpen(false)
      trigger.current?.focus()
    },
  }, h('button', {
    type: 'button', className: 'dsh-mr-btn', ref: trigger, 'aria-expanded': open,
    onClick: () => setOpen(value => !value),
  }, t('mcpMore')),
  open ? h('div', { className: 'dsh-mcp-popover', role: 'group', 'aria-label': t('mcpMore') },
    writable ? h('button', { type: 'button', onClick: () => choose(onImport) }, t('mcpImportJson')) : null,
    exported === undefined ? null : h(CopyButton, {
      text: exported, label: t('mcpExportJson'), copiedLabel: t('mcpCopied'), onError,
    }),
    writable ? servers.filter(view => view.source === 'configured' && view.origin === 'inherited').map(view =>
      h('button', {
        key: view.name, type: 'button', disabled: busy.has(view.name),
        onClick: () => choose(() => onRestore(view.name)),
      }, t('mcpRestore') + ' · ' + view.name)) : null) : null)
}
