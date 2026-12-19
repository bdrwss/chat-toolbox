import React, { useEffect, useId, useRef, useState } from 'react'
import { Modal } from './shared/dialog.js'

const h = React.createElement
export function ContinuityPanel({ sessionId, report, t, onClose }) {
  const [mode, setMode] = useState('')
  const [data, setData] = useState(null)
  const current = useRef(null)
  const titleId = useId()
  const label = key => t('continuity.' + key)
  useEffect(() => {
    void run('view')
    return () => current.current?.abort()
  }, [sessionId, report])
  async function run(action) {
    current.current?.abort()
    const controller = current.current = new AbortController()
    setMode('loading')
    setData(null)
    try {
      const request = { sessionId, action }
      if (action !== 'view') request.token = data.token
      const result = await report(request, controller.signal)
      if (controller.signal.aborted) return
      if (!Array.isArray(result?.records)) throw Error('unavailable')
      setData(result)
      setMode(result.damaged ? 'damaged' : action === 'view' ? 'list' : action === 'clear' ? 'cleared' : 'queued')
    } catch { if (!controller.signal.aborted) setMode('error') }
  }
  const button = (key, onClick, disabled = false) => h('button', { type: 'button', className: 'dct-accept',
    'data-danger': key === 'clear' || (mode === 'clear' && key === 'confirm') ? '' : undefined, disabled, onClick },
  key === 'refresh' ? t('acceptance.refresh') : label(key))
  const view = () => run('view')
  const confirm = mode === 'resume' || mode === 'clear'
  const rows = data?.records ?? []
  return h(Modal, { titleId, title: label('title'), closeLabel: t('acceptance.close'), onClose,
      footer: confirm ? h(React.Fragment, null, button('back', view), button('confirm', () => run(mode)))
        : h(React.Fragment, null, button('refresh', view, mode === 'loading'),
          data?.summary && mode !== 'queued' ? button('resume', () => setMode('resume')) : null,
          (rows.length || data?.damaged) ? button('clear', () => setMode('clear')) : null) },
    h('section', { className: 'dct-checklist', 'aria-live': 'polite' },
      mode !== 'list' && h('p', { role: mode === 'error' ? 'alert' : 'status' }, ['loading', 'error'].includes(mode) ? t('acceptance.' + mode) : label(confirm ? mode + 'Hint' : mode)),
      mode === 'resume' && h('p', { style: { whiteSpace: 'pre-wrap' } }, data.summary),
      mode === 'list' && (!rows.length ? label('empty') : rows.map((row, index) => h('details', { key: index },
        h('summary', null, h('strong', null, label(row.kind)), ' · ', label(row.status), ' · ', row.summary),
        h('p', null, label(row.source), ' #', row.seq, row.version === undefined ? '' : ` · v${row.version}`))))))
}
