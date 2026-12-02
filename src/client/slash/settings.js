/**
 * Settings-page section for the slash dictionary: the Scan / Translate controls,
 * their copy, and the Host RPC face they drive. Extracted from settings-page.js so
 * that page stays a shell for retention settings while the slash feature owns its
 * own settings surface.
 */
import React, { useState } from 'react'
import { isBuiltinCommand, mergeSlashDict } from './dict.js'
import { getSlashLive, setSlashLive } from './live.js'

const h = React.createElement

/** Chinese copy for the dictionary section. */
export const slashSettingsZh = {
  slashDictTools: '斜杠词典',
  slashScan: '扫描',
  slashScanHint: '扫描当前会话斜杠菜单的全部行（命令 + 技能），统计尚未翻译的条目。',
  slashTranslate: '翻译',
  slashTranslateHint: '把扫描出的未翻译行机器翻译为中文并写入词典；需要已启用翻译插件。',
  slashScanned: '扫描到 {total} 行，其中 {pending} 行未翻译',
  slashNothingPending: '没有待翻译的行',
  slashTranslated: '已翻译并入库 {count} 条',
  slashTranslatedMore: '已翻译并入库 {count} 条，另有 {skipped} 条超出单次上限未译',
  slashScanFailed: '扫描失败',
  slashTranslateFailed: '翻译失败',
}

/** English copy for the dictionary section. */
export const slashSettingsEn = {
  slashDictTools: 'Slash dictionary',
  slashScan: 'Scan',
  slashScanHint: 'Scan every slash-menu row (commands + skills) of the current session and count untranslated entries.',
  slashTranslate: 'Translate',
  slashTranslateHint: 'Machine-translate the scanned untranslated rows into Chinese and add them to the dictionary; requires the translation plugin.',
  slashScanned: 'Scanned {total} rows, {pending} untranslated',
  slashNothingPending: 'No rows left to translate',
  slashTranslated: 'Translated and saved {count} entries',
  slashTranslatedMore: 'Translated and saved {count} entries; {skipped} more exceeded the per-run cap',
  slashScanFailed: 'Scan failed',
  slashTranslateFailed: 'Translation failed',
}

function format(text, values) {
  return String(text).replace(/\{(\w+)\}/g, (_, key) => (values[key] === undefined ? `{${key}}` : String(values[key])))
}

/**
 * Pick the session to scan: a running one first, else the most recently updated
 * non-blank top-level session, else the first listed id. The slash catalogs are
 * largely session-independent, so this is a stable default rather than a focus guess.
 */
export function pickScanSessionId(sessions) {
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
    sessionId: () => pickScanSessionId(ctx.sessions),
    scan: sessionId => remote.scanSlash({ sessionId }, undefined),
    translate: items => remote.translateSlash({ items }, undefined),
    save: entries => remote.saveSlashOverrides({ entries }, undefined),
  }
}

/** One status/error line, matching the page's notice styling. */
function SectionNotice({ kind, children }) {
  if (!children) return null
  return h('div', { className: `dsh-mr-notice dsh-mr-notice-${kind}`, role: kind === 'error' ? 'alert' : 'status' }, children)
}

/**
 * The dictionary sub-block rendered under the slashMenuZh toggle.
 * @param props - `slashTools` RPC face and the page translator `t`.
 */
export function SlashDictionarySection({ slashTools, t }) {
  const [pendingRows, setPendingRows] = useState([])
  const [busyScan, setBusyScan] = useState(false)
  const [busyTranslate, setBusyTranslate] = useState(false)
  const [notice, setNotice] = useState(undefined)
  if (!slashTools) return null

  const onScan = async () => {
    if (busyScan || busyTranslate) return
    setBusyScan(true)
    setNotice(undefined)
    try {
      const sessionId = slashTools.sessionId()
      let response = await slashTools.scan(sessionId).catch(() => null)
      if (!response?.ok) {
        // One quick retry for the post-restart reconnect window.
        await new Promise(resolve => setTimeout(resolve, 800))
        response = await slashTools.scan(sessionId).catch(() => null)
      }
      if (!response?.ok) throw new Error('scan rejected')
      // scanSlash carries the persisted dictionary; reconcile over the same proven RPC
      // so the scan judges against saved translations, not a stale in-memory default.
      setSlashLive(getSlashLive().enabled, mergeSlashDict(response.value?.overrides ?? {}))
      const rows = response.value?.rows ?? []
      const dict = getSlashLive().dict
      const pending = rows.filter(row =>
        !(row.source === 'command' && isBuiltinCommand(row.name))
        && !dict[`${row.source}:${row.name}`] && !dict[row.name])
      setPendingRows(pending)
      setNotice({ kind: 'status', text: format(t('slashScanned'), { total: rows.length, pending: pending.length }) })
    } catch {
      setNotice({ kind: 'error', text: t('slashScanFailed') })
    } finally {
      setBusyScan(false)
    }
  }

  const onTranslate = async () => {
    if (busyTranslate || busyScan || pendingRows.length === 0) return
    setBusyTranslate(true)
    setNotice(undefined)
    try {
      const response = await slashTools.translate(pendingRows)
      if (!response?.ok) throw new Error('translate rejected')
      const entries = {}
      for (const tr of response.value?.translations ?? []) {
        if (typeof tr?.zh === 'string' && tr.zh !== '') entries[`${tr.source}:${tr.name}`] = tr.zh
      }
      const saved = await slashTools.save(entries)
      if (!saved?.ok) throw new Error('save rejected')
      setSlashLive(getSlashLive().enabled, mergeSlashDict(saved.value?.overrides ?? {}))
      setPendingRows([])
      const count = Object.keys(entries).length
      const skipped = response.value?.skipped ?? 0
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

  return h('div', { className: 'dsh-mr-subgroup' },
    h('p', { className: 'dsh-mr-subgroup-title' }, t('slashDictTools')),
    h('p', { className: 'dsh-mr-hint' }, t('slashScanHint')),
    h('div', { className: 'dsh-mr-actions' },
      h('button', { type: 'button', className: 'dsh-mr-btn', disabled: busyScan || busyTranslate, onClick: onScan }, t('slashScan')),
      h('button', { type: 'button', className: 'dsh-mr-btn', disabled: busyScan || busyTranslate || pendingRows.length === 0, onClick: onTranslate }, t('slashTranslate'))),
    h('p', { className: 'dsh-mr-hint' }, t('slashTranslateHint')),
    notice ? h(SectionNotice, { kind: notice.kind }, notice.text) : null)
}