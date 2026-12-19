import React, { useEffect, useId, useRef, useState } from 'react'
import { Modal } from '../shared/dialog.js'
import { IconButtonWithTooltip } from '../shared/tooltip.js'
import { formatMessageClock } from '../shared/utils.js'

const h = React.createElement

function HistoryIcon() {
  return h('svg', {
    viewBox: '0 0 16 16', width: 15, height: 15, fill: 'none', stroke: 'currentColor',
    strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
  }, h('path', { d: 'M2 2.8v3.3h3.3M2.2 6a6 6 0 1 1 .6 5M8 4.7V8l2.3 1.5' }))
}

// Numbers are local to this view. Explicit parent references also identify
// sibling branches when several recalls share the same title or timestamp.
function historyOf({ versions, currentId }) {
  if (!Array.isArray(versions)) throw new Error('Missing versions')
  if (!versions.length) return null
  // The original session and its first replacement share a recall timestamp.
  const rows = [...versions].sort((a, b) => a.at - b.at || Number(Boolean(a.parentId)) - Number(Boolean(b.parentId)))
    .map((v, index) => ({ ...v, number: index + 1 }))
  const byId = new Map(rows.map(row => [row.id, row]))
  const current = byId.get(currentId)
  if (!current || byId.size !== rows.length || rows.some(v => !v.id)) throw new Error('Invalid version list')
  if (rows.length === 1) return null
  return { rows: rows.reverse(), byId, current }
}

function VersionList({ history, selected, onSelect, disabled, t }) {
  const { rows, byId, current } = history
  const id = useId()
  const list = useRef(null)
  const index = rows.indexOf(selected)
  useEffect(() => {
    list.current?.children[index]?.scrollIntoView?.({ block: 'nearest' })
  }, [index])
  const move = event => {
    if (disabled || event.isComposing || event.nativeEvent?.isComposing) return
    const target = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: rows.length - 1 }[event.key]
    if (typeof target !== 'number') return
    event.preventDefault()
    event.stopPropagation()
    if (rows[target]) onSelect(rows[target])
  }
  return h('ol', {
    ref: list, className: 'dsh-mr-versions-list', role: 'listbox', tabIndex: 0,
    'aria-label': t('versions.list'), 'aria-activedescendant': id + index,
    'aria-disabled': disabled || undefined, onKeyDown: move,
  }, rows.map((row, i) => {
    const parent = byId.get(row.parentId)
    const stamp = formatMessageClock(row.at, t)
    return h('li', {
      key: row.id, id: id + i, role: 'option', 'aria-selected': row === selected,
      'aria-current': row === current || undefined, 'data-version-id': row.id,
      onClick: disabled ? undefined : () => {
        list.current?.focus({ preventScroll: true })
        onSelect(row)
      },
    },
    h('span', { className: 'dsh-mr-versions-name' }, 'V' + row.number + '  ', row.title || t('versions.untitled')),
    h('span', { className: 'dsh-mr-versions-meta' },
      stamp && h('span', null, stamp),
      row === current ? h('strong', null, t('versions.current')) : row.archived && h('span', null, t('versions.archived'))),
    parent && h('span', null, t('versions.parent', { n: parent.number })))
  }))
}

function Comparison({ current, selected, t }) {
  const summary = (version, key) => h('section', null,
    h('h4', null, t(key), ' V' + version.number),
    h('div', null, version.title || t('versions.untitled')),
    h('span', null, t('versions.count', { n: version.messageCount })),
    h('p', null, version.preview || t('versions.noPreview')))
  const delta = selected.messageCount - current.messageCount
  return h('div', { className: 'dsh-mr-versions-compare', 'aria-live': 'polite' },
    summary(current, 'versions.current'),
    selected !== current && summary(selected, 'versions.selected'),
    selected !== current && h('strong', null, delta === 0
      ? t('versions.sameCount')
      : t('versions.delta', { n: (delta > 0 ? '+' : '') + delta })))
}

function VersionPanel({ sessionId, versions, restoreVersion, openSession, blocked, onClose, t }) {
  const titleId = useId()
  const [attempt, setAttempt] = useState(0)
  const [history, setHistory] = useState(null)
  const [selected, setSelected] = useState(null)
  const [status, setStatus] = useState('loading')
  const request = useRef(null)
  const restored = useRef(null)
  const restoring = status === 'restoring'

  useEffect(() => {
    const controller = new AbortController()
    request.current = controller
    const { signal } = controller
    async function load() {
      setStatus('loading')
      try {
        const data = await versions({ sessionId }, signal)
        if (signal.aborted) return
        const result = historyOf(data)
        if (!result) return setStatus('empty')
        setHistory(result)
        const parent = result.byId.get(result.current.parentId)
        setSelected(parent ?? result.rows.find(row => row !== result.current))
        setStatus('ready')
      } catch {
        if (!signal.aborted) setStatus('loadError')
      }
    }
    void load()
    return () => { controller.abort() }
  }, [sessionId, versions, attempt])

  const close = () => {
    request.current?.abort()
    onClose()
  }
  const restore = async () => {
    const { signal } = request.current
    if (signal.aborted || blocked || restoring || selected === history.current) return
    setStatus('restoring')
    try {
      // After a successful restore retry only navigation, never the mutation.
      if (restored.current?.versionId !== selected.id) {
        const result = await restoreVersion({ sessionId, versionId: selected.id }, signal)
        if (signal.aborted) return
        if (!result?.sessionId) throw new Error('Missing restored session')
        restored.current = { versionId: selected.id, sessionId: result.sessionId }
      }
      if (await openSession(restored.current.sessionId, signal) === false) throw new Error('Session unavailable')
      if (!signal.aborted) close()
    } catch {
      if (!signal.aborted) setStatus(restored.current?.versionId === selected.id ? 'openError' : 'restoreError')
    }
  }
  const select = row => {
    setSelected(row)
    setStatus(restored.current?.versionId === row.id ? 'openError' : 'ready')
  }
  const loadFailed = status === 'loadError'
  const showing = history && selected && status !== 'loading' && !loadFailed && status !== 'empty'
  return h(Modal, {
    title: t('versions.title'), titleId, closeLabel: t('versions.close'), onClose: close,
    footer: h(React.Fragment, null,
      h('button', { type: 'button', className: 'dsh-mr-toast-btn', onClick: close }, t('versions.cancel')),
      loadFailed && h('button', { type: 'button', className: 'dsh-mr-toast-btn', onClick: () => setAttempt(attempt + 1) }, t('versions.retry')),
      showing && selected !== history.current && h('button', {
        type: 'button', className: 'dsh-mr-toast-btn', 'data-primary': 'true',
        disabled: restoring || Boolean(blocked), onClick: restore,
      }, t(restoring ? 'versions.restoring' : status === 'openError' ? 'versions.open' : 'versions.restore'))),
  },
  !showing ? h('div', { role: loadFailed ? 'alert' : 'status', className: 'dsh-ct-dialog-message' }, t('versions.' + status))
    : h(React.Fragment, null,
      h('div', { className: 'dsh-mr-versions' },
        h(VersionList, { history, selected, onSelect: select, disabled: restoring, t }),
        h(Comparison, { current: history.current, selected, t })),
      h('p', { className: 'dsh-ct-dialog-message' }, t('versions.scope')),
      blocked && h('span', { role: 'status' }, blocked),
      (status === 'restoreError' || status === 'openError') && h('span', { role: 'alert' }, t('versions.' + status))))
}

export function VersionTimeline(props) {
  const [open, setOpen] = useState(false)
  return h(React.Fragment, null,
    h(IconButtonWithTooltip, {
      className: 'dsh-mr-header-btn', label: props.unavailable || props.t('versions.title'), 'data-recall-trigger': 'versions',
      disabled: Boolean(props.unavailable), onClick: () => setOpen(true),
    }, h(HistoryIcon)),
    open && !props.unavailable && h(VersionPanel, { ...props, onClose: () => setOpen(false) }))
}
