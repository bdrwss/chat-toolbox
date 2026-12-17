import React, { useEffect, useSyncExternalStore } from 'react'

const h = React.createElement
const EMPTY = Object.freeze([])
const styles = `
.dct-advice{min-width:0;max-width:100%;display:grid;gap:6px;margin:6px 0;font-size:13px;line-height:1.5;color:var(--dsw-alias-label-primary,CanvasText);--advice-muted:var(--dsw-alias-label-secondary,GrayText);--advice-hover:var(--dsw-alias-interactive-bg-hover,color-mix(in srgb,currentColor 5%,transparent));--advice-active:var(--dsw-alias-interactive-bg-hover-solid,color-mix(in srgb,currentColor 10%,transparent))}
.dct-advice[data-placement=dock]{max-height:min(36vh,340px);overflow:auto;overscroll-behavior:contain}
.dct-advice-row{display:flex;align-items:flex-start;min-width:0;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,currentColor 14%,transparent));border-radius:var(--dsw-radius-md,8px)}
.dct-advice-row details{min-width:0;flex:1}
.dct-advice-row summary,.dct-advice-row button{box-sizing:border-box;display:flex;align-items:center;gap:7px;min-height:34px;cursor:pointer;border-radius:var(--dsw-radius-md,8px);background:transparent;color:inherit;font:inherit}
.dct-advice-row summary{list-style:none;flex-wrap:wrap;padding:6px 10px;line-height:20px}
.dct-advice-row summary::-webkit-details-marker{display:none}
.dct-advice-row summary::before{content:'';width:6px;height:6px;flex:none;border:solid currentColor;border-width:0 1.5px 1.5px 0;transform:rotate(-45deg);margin-inline-end:2px;color:var(--advice-muted)}
.dct-advice-row details[open]>summary::before{transform:rotate(45deg) translate(-1px,-1px)}
.dct-advice-row button{margin:1px 2px;padding:0 9px;border:0;min-height:32px;flex:none;color:var(--advice-muted)}
@media(hover:hover){.dct-advice-row :is(summary,button):hover{background:var(--advice-hover)}}
.dct-advice-row :is(summary,button):active{background:var(--advice-active)}
.dct-advice-row :is(summary,button):focus-visible{outline:2px solid var(--dsw-focus-ring-color,Highlight);outline-offset:-2px}
.dct-advice-kind{font-weight:500;overflow-wrap:anywhere}
.dct-advice-model{flex:1 1 80px;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--advice-muted)}
.dct-advice-state,.dct-advice-time{font-size:12px;color:var(--advice-muted);font-variant-numeric:tabular-nums}
.dct-advice-state[data-state=accepted],.dct-advice-state[data-state=partial]{color:var(--dsw-alias-state-business-primary,var(--dsw-alias-link,LinkText))}
.dct-advice-state[data-state=failed],.dct-advice-state[data-state=timeout]{color:var(--dsw-alias-state-error-primary,var(--advice-muted))}
.dct-advice-content{margin:0 12px 12px;display:grid;gap:4px;overflow-wrap:anywhere;min-width:0}
.dct-advice-content dt{font-size:12px;color:var(--advice-muted);margin-top:6px}
.dct-advice-content dd{white-space:pre-wrap;user-select:text;margin:0;line-height:1.6;unicode-bidi:plaintext}
`

export function decisionState(row) {
  if (row.status !== 'pending') return row.status
  return row.decision ?? (row.live ? 'pending' : 'unassessed')
}

function closeWithEscape(event) {
  if (event.key !== 'Escape' || !event.currentTarget.open) return
  event.preventDefault()
  event.stopPropagation()
  event.currentTarget.open = false
  event.currentTarget.querySelector('summary')?.focus()
}

export function AdvisorRecord({ row, t, dismiss }) {
  const state = decisionState(row)
  const route = [row.provider, row.model].filter(Boolean).join('/')
  const time = row.elapsedMs
  const duration = !Number.isFinite(time) ? '' : time < 1000
    ? t('advisor.ms', { n: time }) : t('advisor.seconds', { n: (time / 1000).toFixed(1) })
  const trigger = t(`advisor.trigger.${row.trigger}`)
  const description = t(`advisor.reason.${row.trigger}`)
  const reason = row.reason ? (row.trigger === 'manual' ? row.reason : `${description}\n${row.reason}`) : description
  const failed = state === 'failed' || state === 'timeout'
  const fields = [
    ['model', route], ['reason', reason],
    [failed ? 'error' : 'advice', failed ? t(row.errorKey ?? `advisor.${state}`) : row.text],
    ['assessment', row.assessment],
  ]
  const action = row.cancel ?? dismiss
  const label = t(row.cancel ? 'advisor.cancel' : 'advisor.dismiss')
  return h('div', { className: 'dct-advice-row', 'data-advisor-trigger': row.trigger },
    h('details', { onKeyDown: closeWithEscape },
      h('summary', null,
        h('span', { className: 'dct-advice-kind' }, t('advisor.title'), ' · ', trigger),
        h('span', { className: 'dct-advice-model', title: route }, row.model),
        h('span', { className: 'dct-advice-state', 'data-state': state, role: row.turn && !row.live ? undefined : 'status' }, t(`advisor.state.${state}`)),
        duration && h('span', { className: 'dct-advice-time' }, duration)),
      h('dl', { className: 'dct-advice-content' }, fields.filter(([, text]) => text).map(([name, text]) =>
        h(React.Fragment, { key: name }, h('dt', null, t(`advisor.field.${name}`)), h('dd', null, text))))),
    action && h('button', { type: 'button', onClick: action, title: label, 'aria-label': label }, label))
}

function group(rows, t, placement, dismiss) {
  if (!rows.length) return null
  return h('section', { className: 'dct-advice', 'data-placement': placement, 'aria-label': t('advisor.records') },
    rows.map(row => h(AdvisorRecord, { key: row.id, row, t,
      dismiss: !row.turn && dismiss ? () => dismiss(row.id) : undefined })))
}

/** Completed opinions follow their own answer, including after a session reload. */
export function AdvisorTurnTail({ turn, useProjection, t }) {
  const rows = useProjection('toolboxAdvisor') ?? EMPTY
  return group(rows.filter(row => !row.live && row.turn === turn?.turn), t, 'turn')
}

/** Show running requests and private opinions above this session's composer. */
export function AdvisorDock({ sessionId, journal, useProjection, t }) {
  const rows = useProjection('toolboxAdvisor') ?? EMPTY
  const local = useSyncExternalStore(journal.subscribe, () => journal.read(sessionId))
  // A delivery acknowledgement can reach the browser before its session event.
  // Hand ownership to that event exactly once, regardless of arrival order.
  const projected = id => rows.some(row => row.id === id)
  useEffect(() => {
    for (const item of local) if (rows.some(row => row.id === item.id)) journal.remove(sessionId, item.id)
  }, [local, rows, sessionId, journal])
  return group([...rows.filter(row => row.live), ...local.filter(row => !projected(row.id))],
    t, 'dock', id => journal.remove(sessionId, id))
}

export function mountAdvisorRecords(ctx, journal) {
  ctx.effect(() => {
    if (typeof document === 'undefined' || !document.head) return
    const style = document.createElement('style')
    style.setAttribute('data-dct-advisor-records', '')
    style.textContent = styles
    document.head.appendChild(style)
    return () => style.remove()
  }, 'chat-toolbox: advisor record styles')
  for (const [name, id, Component] of [
    ['conversation.input.dock', 'chat-toolbox-advisor-dock', AdvisorDock],
    ['conversation.chat.turnTail', 'chat-toolbox-advisor-turn', AdvisorTurnTail],
  ]) {
    ctx.slots.inject(name, () => ctx.slots.register({
      name, id, order: 17, locale: 'chat-toolbox', inject: () => ({ journal }),
    }, Component))
  }
}
