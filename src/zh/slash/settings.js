/**
 * Settings-page section for the slash dictionary: the Scan / Translate controls,
 * their copy, and the Host RPC face they drive. Extracted from settings-page.js so
 * that page stays a shell for retention settings while the slash feature owns its
 * own settings surface.
 */
import React, { useState } from 'react'
import { Details, iconButton, Notice, SettingsCard, Switch } from '../../shared/settings-ui.js'
import { isUntranslatedRow, mergeSlashDict } from './dict.js'
import { getSlashLive, setSlashLive } from './live.js'
import { remoteValueOf } from '../../shared/utils.js'

const h = React.createElement

export { slashSettingsZh, slashSettingsEn } from '../../locale/toolbox.js'

function format(text, values) {
  return String(text).replace(/\{(\w+)\}/g, (_, key) => (values[key] === undefined ? `{${key}}` : String(values[key])))
}

/**
 * Pick the session to scan. The slash menu belongs to the session the workspace
 * currently has open, so its selection wins; the fallback (a running session,
 * else the most recently updated non-blank top-level one) only applies when no
 * selection store is available. Scanning a different session is exactly how a
 * menu row can be missed.
 */
export function pickScanSessionId(sessions, selection) {
  const selected = typeof selection?.getSnapshot === 'function'
    ? selection.getSnapshot()?.sessionId
    : undefined
  if (typeof selected === 'string' && selected !== '') return selected
  const snapshot = sessions?.list?.getSnapshot?.()
  const ids = snapshot?.ids ?? []
  const byId = snapshot?.byId ?? {}
  const running = ids.find(id => byId[id]?.running === true)
  if (running !== undefined) return running
  let best
  let bestTime = -1
  for (const id of ids) {
    const row = byId[id]
    if (!row || row.blank === true || row.origin === 'subagent') continue
    const t = typeof row.updatedAt === 'number' ? row.updatedAt : 0
    if (t > bestTime) { bestTime = t; best = id }
  }
  return best ?? ids[0]
}

/** Build the RPC face the section drives, or undefined when the Host face is absent. */
export function makeSlashTools(ctx) {
  const remote = ctx.remote?.chatToolbox
  if (!remote) return undefined
  return {
    sessionId: () => pickScanSessionId(ctx.sessions, ctx.uiWorkspace?.selection),
    scan: sessionId => remote.scanSlash({ sessionId }, undefined),
    translate: items => remote.translateSlash({ items }, undefined),
    save: entries => remote.saveSlashOverrides({ entries }, undefined),
  }
}

/**
 * The slash-menu card: the page-owned toggle in the card header and the
 * dictionary Scan / Translate tools behind a collapsed disclosure.
 * @param props - `slashTools` RPC face, page translator `t`, and the toggle contract.
 */
export function SlashDictionarySection({
  slashTools, t, checked = true, disabled = false, dictionaryOnly = false, onChange = () => {},
}) {
  const [pendingRows, setPendingRows] = useState([])
  const [busyScan, setBusyScan] = useState(false)
  const [busyTranslate, setBusyTranslate] = useState(false)
  const [notice, setNotice] = useState(undefined)

  const onScan = async () => {
    if (busyScan || busyTranslate) return
    setBusyScan(true)
    setNotice(undefined)
    try {
      const sessionId = slashTools.sessionId()
      let scanned = remoteValueOf(await slashTools.scan(sessionId).catch(() => null))
      if (scanned === undefined) {
        // One quick retry for the post-restart reconnect window.
        await new Promise(resolve => setTimeout(resolve, 800))
        scanned = remoteValueOf(await slashTools.scan(sessionId).catch(() => null))
      }
      if (scanned === undefined) throw new Error('scan rejected')
      // scanSlash carries the persisted dictionary; reconcile over the same proven RPC
      // so the scan judges against saved translations, not a stale in-memory default.
      setSlashLive(getSlashLive().enabled, mergeSlashDict(scanned.overrides ?? {}))
      const rows = scanned.rows ?? []
      const dict = getSlashLive().dict
      const pending = rows.filter(row => isUntranslatedRow(row, dict))
      setPendingRows(pending)
      const summary = format(t('slashScanned'), { total: rows.length, pending: pending.length })
      // A catalog the Host could not fully read must never look like a clean scan.
      const text = scanned.incomplete ? summary + ' ' + t('slashScanIncomplete') : summary
      setNotice({ kind: scanned.incomplete ? 'error' : 'status', text })
    } catch {
      setNotice({ kind: 'error', text: t('slashScanFailed') })
    } finally {
      setBusyScan(false)
    }
  }

  const onTranslate = async () => {
    if (dictionaryOnly || busyTranslate || busyScan || pendingRows.length === 0) return
    setBusyTranslate(true)
    setNotice(undefined)
    try {
      const translated = remoteValueOf(await slashTools.translate(pendingRows))
      if (translated === undefined) throw new Error('translate rejected')
      const entries = {}
      for (const tr of translated.translations ?? []) {
        if (typeof tr?.zh === 'string' && tr.zh !== '') entries[`${tr.source}:${tr.name}`] = tr.zh
      }
      const saved = remoteValueOf(await slashTools.save(entries))
      if (saved === undefined) throw new Error('save rejected')
      setSlashLive(getSlashLive().enabled, mergeSlashDict(saved.overrides ?? {}))
      setPendingRows([])
      const count = Object.keys(entries).length
      const skipped = translated.skipped ?? 0
      setNotice({
        kind: 'status',
        text: skipped > 0
          ? format(t('slashTranslatedMore'), { count, skipped })
          : format(t('slashTranslated'), { count }),
      })
    } catch {
      setNotice({ kind: 'error', text: t('slashTranslateFailed') })
    } finally {
      setBusyTranslate(false)
    }
  }

  return h(SettingsCard, {
    title: t('slashMenuZh'),
    hint: t('slashMenuZhShort'),
    titleId: 'dsh-mr-slashMenuZh-card-title',
    hintId: 'dsh-mr-slashMenuZh-card-hint',
    controlId: 'dsh-mr-slashMenuZh',
    control: h(Switch, {
      inputId: 'dsh-mr-slashMenuZh',
      checked: checked !== false,
      disabled,
      onChange,
      labelledBy: 'dsh-mr-slashMenuZh-card-title',
      describedById: 'dsh-mr-slashMenuZh-card-hint',
    }),
  },
  slashTools === undefined ? undefined : h(Details, { summary: t('slashDictTools') },
    h('p', { className: 'dsh-mr-details-text' }, t('slashMenuZhHint')),
    h('p', { className: 'dsh-mr-details-text' }, t('slashScanHint')),
    h('div', { className: 'dsh-mr-settings-actions' },
      iconButton(busyScan ? 'busy' : 'scan', t('slashScan'), { disabled: busyScan || busyTranslate, onClick: onScan }),
      iconButton(busyTranslate ? 'busy' : 'translate', t('slashTranslate'), { disabled: dictionaryOnly || busyScan || busyTranslate || pendingRows.length === 0, onClick: onTranslate })),
    h('p', { className: 'dsh-mr-details-text' }, t(dictionaryOnly ? 'dictionaryOnly' : 'slashTranslateHint')),
    notice ? h(Notice, { kind: notice.kind }, notice.text) : null))
}
