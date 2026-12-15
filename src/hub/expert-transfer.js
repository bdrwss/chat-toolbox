import React, { useRef, useState } from 'react'
import { Modal } from '../shared/dialog.js'
import { Notice } from '../shared/settings-ui.js'
import { validateExpert } from './fields.js'
import { callHubRemote } from './remote-call.js'

const h = React.createElement
const fields = ['id', 'name', 'description', 'base', 'prompt']

export function parseBackup(text, presets, t) {
  const { experts } = JSON.parse(text.replace(/^\uFEFF/, '')) ?? {}
  if (!Array.isArray(experts) || !experts.length) throw new Error(t('hubTransferInvalid'))
  const seen = new Set()
  return experts.map((row, index) => {
    const { expert } = validateExpert(row)
    if (!expert || seen.has(expert.id) || Object.keys(row).some(key => !fields.includes(key)) ||
      (row.description !== undefined && typeof row.description !== 'string')) {
      throw new Error(`${t('hubTransferInvalid')} (#${index + 1})`)
    }
    if (!presets.some(p => p.id === expert.base && p.broken === undefined)) {
      throw new Error(`${t('hubExpertErrorBaseUnknown')} (${expert.id} → ${expert.base})`)
    }
    seen.add(expert.id)
    return expert
  })
}

export async function backupExperts(remote) {
  const { experts: list } = await callHubRemote(remote, 'expertsOverview')
  const experts = []
  for (const { id } of list) {
    const row = await callHubRemote(remote, 'expertsRead', { id, kind: 'expert' })
    const { expert } = validateExpert(row)
    if (row.kind !== 'expert' || expert?.id !== id) throw new Error('Invalid expert')
    experts.push(expert)
  }
  if (!experts.length) throw new Error('Empty backup')
  return JSON.stringify({ experts }, null, 2)
}

function download(text) {
  const link = document.createElement('a')
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  try {
    link.href = url
    link.download = 'experts.json'
    link.click()
  } finally { setTimeout(() => URL.revokeObjectURL(url), 1000) }
}

export function ExpertTransfer({ host, overview, t, push }) {
  const [dialog, setDialog] = useState(null)
  const [exporting, setExporting] = useState(false)
  const lock = useRef(false)
  const label = key => t(`hubTransfer${key}`)
  const existing = new Set(overview.experts.map(row => row.id))
  const entries = dialog?.entries ?? []
  const conflicts = entries.filter(row => existing.has(row.id))
  const busy = dialog?.busy
  const close = () => { if (!lock.current) setDialog(null) }

  async function runExport() {
    setExporting(true)
    try {
      const text = await backupExperts(host.remote)
      if (host.reload) download(text)
    } catch { push('error', label('ExportError')) } finally { setExporting(false) }
  }

  async function choose(event) {
    const file = event.target.files?.[0]
    if (!file || lock.current) return
    event.target.value = ''
    lock.current = true
    setDialog({ busy: true })
    try {
      setDialog({ entries: parseBackup(await file.text(), overview.presets, t) })
    } catch (error) {
      setDialog({ error: error instanceof SyntaxError ? label('Invalid') : error.message })
    } finally { lock.current = false }
  }

  async function save() {
    if (lock.current || !host.reload) return
    lock.current = true
    setDialog({ ...dialog, busy: true, error: undefined })
    const remaining = [...entries]
    const inactive = []
    let saved = 0, skipped = 0
    try {
      // Recheck IDs after preview. Never overwrite a conflict the user did not see.
      const latest = await callHubRemote(host.remote, 'expertsOverview')
      const ids = new Set(latest.experts.map(row => row.id))
      for (const expert of entries) {
        if (!host.reload) return
        if (ids.has(expert.id) && !(dialog.replace && existing.has(expert.id))) skipped++
        else {
          const result = await callHubRemote(host.remote, 'expertsSave', { expert })
          if (result.expert.status !== 'registered') inactive.push(expert.id)
          saved++
        }
        remaining.shift()
      }
      setDialog(null)
      push('ok', `${label('Done')} ${saved} · ${label('Skipped')} ${skipped}`)
    } catch {
      setDialog({ entries: remaining, error: `${label('Failed')} ${label('Done')} ${saved} · ${remaining[0]?.id}` })
    } finally {
      lock.current = false
      if (inactive.length) push('error', `${label('Inactive')} · ${inactive.join(', ')}`)
      void host.reload?.()
    }
  }

  return h('div', { className: 'dsh-ct-hub-transfer' },
    h('button', { type: 'button', className: 'dsh-mr-btn', 'data-expert-transfer': 'import', disabled: !overview.available,
      onClick: () => setDialog({}) }, label('Import')),
    h('button', { type: 'button', className: 'dsh-mr-btn', 'data-expert-transfer': 'export', disabled: exporting || !existing.size,
      onClick: runExport }, label('Export')),
    dialog && h(Modal, {
      title: label('Import'), titleId: 'dsh-ct-expert-import', closeLabel: t('hubCloseDialog'), onClose: close, busy,
      footer: h(React.Fragment, null,
        h('button', { type: 'button', className: 'dsh-mr-btn', disabled: busy, onClick: close }, t('hubExpertsCancel')),
        h('button', { type: 'button', className: 'dsh-mr-btn dsh-mr-btn-primary', onClick: save,
          disabled: busy || !entries.length || (!dialog.replace && conflicts.length === entries.length) }, busy ? t('hubExpertsSaving') : label('Confirm'))),
    }, h('label', { className: 'dsh-ct-hub-field' }, label('File'),
      h('input', { type: 'file', accept: '.json,application/json', disabled: busy, onChange: choose })),
    dialog.error && h(Notice, { kind: 'error' }, dialog.error),
    entries.length > 0 && h('ol', { className: 'dsh-ct-hub-preview' }, entries.map(row => h('li', { key: row.id },
      h('details', null, h('summary', null, `${row.name} (${row.id} · ${row.base})`,
        existing.has(row.id) && h('span', { className: 'dsh-ct-hub-badge dsh-ct-hub-badge-warn' }, label('Conflict'))),
      row.description && h('p', null, row.description), h('pre', { className: 'dsh-ct-hub-code' }, row.prompt))))),
    conflicts.length > 0 && h('label', null, h('input', { type: 'checkbox', checked: !!dialog.replace, disabled: busy,
      onChange: event => setDialog({ ...dialog, replace: event.target.checked }) }), `${label('Overwrite')} · ${conflicts.length}`)))
}
