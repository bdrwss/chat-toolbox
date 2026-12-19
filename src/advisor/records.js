import { ADVISOR_NODE, advisorEvents, mountPrivateEvents } from './flow.js'
import React, { useEffect, useSyncExternalStore } from 'react'

const h = React.createElement
const EMPTY = Object.freeze([])
export const ADVISOR_RECORD_STYLES = `
.dct-advice{min-width:0;max-width:100%;display:grid;gap:6px;margin:6px 0;font-size:13px;line-height:1.5;color:var(--dsw-alias-label-primary,CanvasText);--advice-muted:var(--dsw-alias-label-secondary,GrayText);--advice-hover:var(--dsw-alias-interactive-bg-hover,color-mix(in srgb,currentColor 5%,transparent));--advice-active:var(--dsw-alias-interactive-bg-hover-solid,color-mix(in srgb,currentColor 10%,transparent))}
/* The dock spans the pane. Turn tails already sit inside the transcript column. */
.dct-advice[data-placement=dock]{
  box-sizing:border-box;
  width:calc(100% - 2 * (var(--dsh-composer-side-clearance,16px) + 16px));
  max-width:var(--dsh-chat-content-width,748px);
  margin-inline:auto;
  max-height:min(36vh,340px);overflow:auto;overscroll-behavior:contain
}
.dct-advice-row{display:flex;align-items:flex-start;min-width:0;border:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,currentColor 14%,transparent));border-radius:var(--dsw-radius-md,8px)}
.dct-advice-row details{min-width:0;flex:1;container-type:inline-size}
.dct-advice-row summary,.dct-advice-row button{box-sizing:border-box;display:flex;align-items:center;gap:7px;min-height:34px;cursor:pointer;border-radius:var(--dsw-radius-md,8px);background:transparent;color:inherit;font:inherit}
.dct-advice-row summary{list-style:none;flex-wrap:wrap;padding:6px 10px;line-height:20px;row-gap:2px;overflow-wrap:anywhere}
.dct-advice-row summary::-webkit-details-marker{display:none}
.dct-advice-row summary::before{content:'';width:6px;height:6px;flex:none;border:solid currentColor;border-width:0 1.5px 1.5px 0;transform:rotate(-45deg);margin-inline-end:2px;color:var(--advice-muted)}
.dct-advice-row details[open]>summary::before{transform:rotate(45deg) translate(-1px,-1px)}
.dct-advice-row button{margin:1px 2px;padding:0 9px;border:0;min-height:32px;flex:none;color:var(--advice-muted);max-width:35%;overflow-wrap:anywhere}
@media(hover:hover) and (pointer:fine){.dct-advice-row :is(summary,button):hover{background:var(--advice-hover)}}
.dct-advice-row :is(summary,button):active{background:var(--advice-active)}
.dct-advice-row :is(summary,button):focus-visible{outline:2px solid var(--dsw-focus-ring-color,Highlight);outline-offset:-2px}
.dct-advice-kind{font-weight:500;overflow-wrap:anywhere}
.dct-advice-model{flex:1 1 140px;min-width:0;white-space:normal;overflow-wrap:anywhere;color:var(--advice-muted)}
.dct-advice-state,.dct-advice-time{font-size:12px;color:var(--advice-muted);font-variant-numeric:tabular-nums}
@container (max-width:520px){
  .dct-advice-model{order:1;flex:1 0 100%;box-sizing:border-box;padding-inline-start:17px}
  .dct-advice-kind{margin-inline-end:auto}
}
@media(pointer:coarse){.dct-advice-row :is(summary,button){min-height:42px}}
.dct-advice-state[data-state=accepted],.dct-advice-state[data-state=partial]{color:var(--dsw-alias-state-business-primary,var(--dsw-alias-link,LinkText))}
.dct-advice-state[data-state=failed],.dct-advice-state[data-state=timeout]{color:var(--dsw-alias-state-error-primary,var(--advice-muted))}
.dct-advice-content{margin:0 12px 12px;display:grid;gap:4px;overflow-wrap:anywhere;min-width:0}
.dct-advice-content dt{font-size:12px;color:var(--advice-muted);margin-top:6px}
.dct-advice-content dd{white-space:pre-wrap;user-select:text;margin:0;line-height:1.6;unicode-bidi:plaintext}
/* Each summary stays outside its own scrollport, even when several cards are open. */
.dct-advice-body{max-height:min(45vh,420px);overflow-y:auto;overscroll-behavior-y:contain;border-top:1px solid var(--dsw-alias-border-l2,color-mix(in srgb,currentColor 14%,transparent))}
.dct-advice[data-placement=dock] .dct-advice-body{max-height:min(24vh,220px)}
/* Opening a neighboring card must not resize an already open body. */
.dct-advice[data-placement=dock] .dct-advice-row:not(:only-child) .dct-advice-body{max-height:max(72px,min(18vh - 42px,128px))}
.dct-advice-body:focus-visible{outline:2px solid var(--dsw-focus-ring-color,Highlight);outline-offset:-2px}
`

export function decisionState(row) {
  if (row.status !== 'pending') return row.status
  return row.decision ?? (row.live ? 'pending' : 'unassessed')
}

function closeWithEscape(event) {
  if (event.key !== 'Escape' || event.nativeEvent?.isComposing || !event.currentTarget.open) return
  event.preventDefault()
  event.stopPropagation()
  event.currentTarget.open = false
  event.currentTarget.querySelector('summary')?.focus()
}

function SummaryContent({ row, t }) {
  const state = decisionState(row)
  const route = [row.provider, row.model].filter(Boolean).join('/')
  const time = row.elapsedMs
  const duration = !Number.isFinite(time) || time < 0 ? '' : time < 1000
    ? t('advisor.ms', { n: time }) : t('advisor.seconds', { n: (time / 1000).toFixed(1) })
  const trigger = t(`advisor.trigger.${row.trigger}`)
  return h(React.Fragment, null,
    h('span', { className: 'dct-advice-kind' }, t('advisor.title'), ' · ', trigger),
    row.model && h('span', { className: 'dct-advice-model', title: route }, row.model),
    h('span', { className: 'dct-advice-state', 'data-state': state, role: row.turn && !row.live ? undefined : 'status' }, t(`advisor.state.${state}`)),
    duration && h('span', { className: 'dct-advice-time' }, duration))
}

function AdviceFields({ row, t }) {
  const state = decisionState(row)
  const route = [row.provider, row.model].filter(Boolean).join('/')
  const description = t(`advisor.reason.${row.trigger}`)
  const reason = row.reason ? (row.trigger === 'manual' ? row.reason : `${description}\n${row.reason}`) : description
  const failed = state === 'failed' || state === 'timeout'
  const fields = [
    ['model', route], ['reason', reason],
    [failed ? 'error' : 'advice', failed ? t(row.errorKey ?? `advisor.${state}`) : row.text],
    ['assessment', row.assessment],
  ]
  return h('dl', { className: 'dct-advice-content' }, fields.filter(([, text]) => text).map(([name, text]) =>
    h(React.Fragment, { key: name }, h('dt', null, t(`advisor.field.${name}`)), h('dd', null, text))))
}

function RecordAction({ row, t, dismiss }) {
  const action = row.cancel ?? dismiss
  if (!action) return null
  const label = t(row.cancel ? 'advisor.cancel' : 'advisor.dismiss')
  return h('button', { type: 'button', onClick: action, title: label, 'aria-label': label }, label)
}

export function AdvisorRecord({ row, t, dismiss, pinned = false }) {
  const headingId = React.useId()
  return h('div', { className: 'dct-advice-row', 'data-advisor-trigger': row.trigger },
    h('details', { onKeyDown: closeWithEscape },
      h('summary', { id: headingId }, h(SummaryContent, { row, t })),
      pinned ? h('div', { className: 'dct-advice-body', tabIndex: 0, role: 'group',
        'aria-labelledby': headingId }, h(AdviceFields, { row, t })) : h(AdviceFields, { row, t })),
    h(RecordAction, { row, t, dismiss }))
}

function group(rows, t, placement, dismiss, pinned = false) {
  if (!rows.length) return null
  return h('section', { className: 'dct-advice', 'data-placement': placement, 'aria-label': t('advisor.records') },
    rows.map(row => h(AdvisorRecord, { key: row.id, row, t, pinned,
      dismiss: !row.turn && dismiss ? () => dismiss(row.id) : undefined })))
}

export function AdvisorFlowRecord({ node, sessionId, journal, useProjection, t, pinned }) {
  const rows = useProjection('toolboxAdvisor') ?? EMPTY
  const local = useSyncExternalStore(journal.subscribe, () => journal.read(sessionId))
  const { anchor, id, callId } = node.data
  const records = anchor ? local.filter(row => row.anchor === anchor && !rows.some(item => item.id === row.id))
    : rows.filter(row => id ? row.id === id : row.callId === callId && row.turn === node.location.turn?.turn)
  return group(records, t, 'turn', key => journal.remove(sessionId, key), pinned)
}

const noopSubscribe = () => () => {}

// Only a blank conversation lacks a node to anchor a private question to.
export function AdvisorDock({ sessionId, journal, useProjection, t, pinned = false, source }) {
  const rows = useProjection('toolboxAdvisor') ?? EMPTY
  const local = useSyncExternalStore(journal.subscribe, () => journal.read(sessionId))
  const opening = local.some(row => row.anchor === 'opening') ? source : undefined
  const started = useSyncExternalStore(opening?.subscribe ?? noopSubscribe,
    () => !!opening?.getSnapshot().entries.some(entry => entry.event.type === 'turn/start'))
  useEffect(() => {
    for (const item of local) if (rows.some(row => row.id === item.id)) journal.remove(sessionId, item.id)
  }, [local, rows, sessionId, journal])
  return group(local.filter(row => (!row.anchor || (row.anchor === 'opening' && !started))
    && !rows.some(item => item.id === row.id)), t, 'dock', id => journal.remove(sessionId, id), pinned)
}

export function mountAdvisorRecords(ctx, journal, { pinned = false } = {}) {
  ctx.effect(() => {
    if (typeof document === 'undefined' || !document.head) return
    const style = document.createElement('style')
    style.setAttribute('data-dct-advisor-records', '')
    style.textContent = ADVISOR_RECORD_STYLES
    document.head.appendChild(style)
    return () => style.remove()
  }, 'chat-toolbox: advisor record styles')
  ctx.uiConversation.events.register(advisorEvents)
  ctx.effect(() => mountPrivateEvents(ctx.uiConversation.events, journal), 'chat-toolbox: private advisor anchors')
  ctx.slots.inject('conversation.chat.node', () => ctx.slots.register({
    name: 'conversation.chat.node', key: ADVISOR_NODE, locale: 'chat-toolbox',
    inject: () => ({ journal, pinned }),
  }, AdvisorFlowRecord))
  ctx.slots.inject('conversation.input.dock', () => ctx.slots.register({
    name: 'conversation.input.dock', id: 'chat-toolbox-advisor-dock', order: 17, locale: 'chat-toolbox',
    inject: sessionId => ({ journal, pinned, source: ctx.sessions.binding?.(sessionId)?.eventSource }),
  }, AdvisorDock))
}
