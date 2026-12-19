import React, { useEffect, useId, useState } from 'react'
import { Modal } from './shared/dialog.js'

const h = React.createElement
export function AcceptancePanel({ sessionId, report, t, onClose }) {
  const [request, setRequest] = useState(0)
  const [data, setData] = useState(null)
  const [remaining, setRemaining] = useState(false)
  const titleId = useId()
  const label = key => t('acceptance.' + key)
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    report({ sessionId }, signal).then(value => {
      if (!signal.aborted) setData(value?.items ? value : false)
    }, () => { if (!signal.aborted) setData(false) })
    return () => controller.abort()
  }, [request, report, sessionId])
  const refresh = () => { setData(null); setRequest(n => n + 1) }
  const button = (key, onClick, disabled = false) => h('button', { type: 'button', className: 'dct-accept', disabled, onClick }, label(key))
  const rows = data?.items ?? []
  const active = rows.filter(item => item.status !== 'cancelled')
  const pending = active.filter(item => item.status !== 'verified')
  const visible = remaining ? pending : rows
  const count = data ? ` · ${active.length - pending.length}/${active.length} ${label('verified')}` : ''
  return h(Modal, { titleId, title: label('title') + count, closeLabel: label('close'), onClose,
      footer: h(React.Fragment, null, button(remaining ? 'all' : 'remaining', () => setRemaining(!remaining), !data),
        button('refresh', refresh, data === null)) },
    h('section', { className: 'dct-checklist', 'aria-live': 'polite' },
      !data ? h('p', { role: data === false ? 'alert' : 'status' }, label(data === false ? 'error' : 'loading')) : !visible.length && label('empty'),
      data?.omitted > 0 && h('p', null, label('omitted'), ' ', data.omitted),
      visible.map(item => h('details', { key: rows.indexOf(item) },
        h('summary', null, h('strong', null, label(item.status)), ' · ', item.description),
        h('p', null, label(item.kind), ' · #', item.seq, ' → #', item.updatedSeq, ' · v', item.revision),
        h('p', null, item.evidence.map(ref => `${label(ref.kind)} #${ref.seq}`).join(' · ') || label('none'))))))
}
