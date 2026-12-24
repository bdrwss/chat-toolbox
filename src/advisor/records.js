import { ADVISOR_NODE, advisorEvents, mountPrivateEvents } from './flow.js'
import React, { useEffect, useState, useSyncExternalStore } from 'react'

const h = React.createElement
const EMPTY = Object.freeze([])
export const ADVISOR_RECORD_STYLES = `
.dct-advice{min-width:0;max-width:100%;display:grid;gap:4px;font-size:var(--dsh-content-font-size-secondary,13px);line-height:1.5;color:var(--dsw-alias-label-tertiary,GrayText);--advice-muted:var(--dsw-alias-label-secondary,GrayText);--advice-hover:var(--dsw-alias-interactive-bg-hover,color-mix(in srgb,currentColor 5%,transparent));--advice-active:var(--dsw-alias-interactive-bg-hover-solid,color-mix(in srgb,currentColor 10%,transparent))}
/* The dock spans the pane. Turn rows already sit inside the transcript column. */
.dct-advice[data-placement=dock]{box-sizing:border-box;width:calc(100% - 2 * (var(--dsh-composer-side-clearance,16px) + 16px));max-width:var(--dsh-chat-content-width,748px);margin-inline:auto;max-height:min(36vh,340px);overflow:auto;overscroll-behavior:contain}
.dct-advice-row{display:flex;flex-direction:column;min-width:0;max-width:100%}
.dct-advice-summary{display:flex;align-items:center;min-width:0;overflow:hidden;white-space:nowrap;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px))}
.dct-advice-summary::before,.dct-advice-summary>span+span::before{content:'';flex:none;width:2px;height:2px;border-radius:1px;margin:0 8px;background:var(--dsw-alias-label-caption,currentColor)}
.dct-advice-kind{flex:none}
.dct-advice-model{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dct-advice-state,.dct-advice-time{flex:none;font-variant-numeric:tabular-nums}
.dct-advice-state[data-state=accepted],.dct-advice-state[data-state=partial]{color:var(--dsw-alias-state-business-primary,var(--dsw-alias-link,LinkText))}
.dct-advice-state[data-state=failed],.dct-advice-state[data-state=timeout]{color:var(--dsw-alias-state-error-primary,var(--advice-muted))}
.dct-advice-action{box-sizing:border-box;flex:none;min-height:24px;margin:0;padding:0 4px;border:0;background:transparent;color:inherit;font:inherit;cursor:pointer}
@media(hover:hover) and (pointer:fine){.dct-advice-action:hover{background:var(--advice-hover)}}
.dct-advice-action:active{background:var(--advice-active)}
.dct-advice-action:focus-visible{outline:2px solid var(--dsw-focus-ring-color,Highlight);outline-offset:-2px}
.dct-advice-content{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:4px 14px;margin:4px 0 4px 24px;overflow-wrap:anywhere;min-width:0}
.dct-advice-content dt{color:var(--advice-muted);margin:0}
.dct-advice-content dd{white-space:pre-wrap;user-select:text;margin:0;line-height:1.6;unicode-bidi:plaintext;color:var(--dsw-alias-label-primary,CanvasText)}
/* Each summary stays outside its own scrollport, even when several rows are open. */
.dct-advice-body{max-height:min(45vh,420px);overflow-y:auto;overscroll-behavior-y:contain}
.dct-advice-body .dct-advice-content{margin-top:0}
.dct-advice[data-placement=dock] .dct-advice-body{max-height:min(24vh,220px)}
.dct-advice[data-placement=dock] .dct-advice-row:not(:only-child) .dct-advice-body{max-height:max(72px,min(18vh - 42px,128px))}
.dct-advice-body:focus-visible{outline:2px solid var(--dsw-focus-ring-color,Highlight);outline-offset:-2px}
`

export function decisionState(row) {
  if (row.status !== 'pending') return row.status
  return row.decision ?? (row.live ? 'pending' : 'unassessed')
}

function SummaryContent({ row, t }) {
  const state = decisionState(row)
  const route = [row.provider, row.model].filter(Boolean).join('/')
  const time = row.elapsedMs
  const duration = !Number.isFinite(time) || time < 0 ? '' : time < 1000
    ? t('advisor.ms', { n: time }) : t('advisor.seconds', { n: (time / 1000).toFixed(1) })
  return h('span', { className: 'dct-advice-summary' },
    h('span', { className: 'dct-advice-kind' }, t(`advisor.trigger.${row.trigger}`)),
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
    [failed ? 'error' : 'advice', failed ? row.text || t(row.errorKey ?? `advisor.${state}`) : row.text],
    ['assessment', row.assessment],
  ]
  return h('dl', { className: 'dct-advice-content' }, fields.filter(([, text]) => text).map(([name, text]) =>
    h(React.Fragment, { key: name }, h('dt', null, t(`advisor.field.${name}`)), h('dd', null, text))))
}

function RecordAction({ row, t, dismiss }) {
  const action = row.cancel ?? dismiss
  if (!action) return null
  const label = t(row.cancel ? 'advisor.cancel' : 'advisor.dismiss')
  return h('button', { className: 'dct-advice-action', type: 'button', onClick: action, title: label, 'aria-label': label }, label)
}

function useLocalDisclosure() {
  const [expanded, setExpanded] = useState(false)
  return { expanded, toggle: () => setExpanded(open => !open) }
}

export function AdvisorRecord({ row, t, dismiss, pinned = false, useDisclosure = useLocalDisclosure,
  Disclosure, icon, expandable = true }) {
  const { expanded, toggle } = useDisclosure()
  const body = pinned ? h('div', { className: 'dct-advice-body', tabIndex: 0, role: 'group',
    'aria-label': t('advisor.title') }, h(AdviceFields, { row, t })) : h(AdviceFields, { row, t })
  return h('div', { className: 'dct-advice-row', 'data-advisor-trigger': row.trigger },
    h(Disclosure, {
      icon, title: t('advisor.title'), open: expanded && expandable, expandable,
      onToggle: toggle, running: row.status === 'running', expandOnRowClick: true, keepContentWhenOpen: true,
      collapsedContent: h(SummaryContent, { row, t }),
      headerAccessory: row.cancel || dismiss ? h(RecordAction, { row, t, dismiss }) : undefined,
    }, body))
}

function group(rows, t, placement, dismiss, pinned, shared) {
  if (!rows.length) return null
  return h('section', { className: 'dct-advice', 'data-placement': placement, 'aria-label': t('advisor.records') },
    rows.map(row => h(AdvisorRecord, { ...shared, key: row.id, row, t, pinned,
      dismiss: !row.turn && dismiss ? () => dismiss(row.id) : undefined })))
}

export function AdvisorFlowRecord({ node, sessionId, journal, useProjection, t, pinned, ...shared }) {
  const rows = useProjection('toolboxAdvisor') ?? EMPTY
  const local = useSyncExternalStore(journal.subscribe, () => journal.read(sessionId))
  const { anchor, id } = node.data
  const records = anchor ? local.filter(row => row.anchor === anchor && !rows.some(item => item.id === row.id))
    : rows.filter(row => row.id === id)
  return group(records, t, 'turn', key => journal.remove(sessionId, key), pinned, shared)
}

function toolOutput(block) {
  const text = block.content.filter(part => part.type === 'text').map(part => part.text).join('\n')
  return text || (block.error ? `${block.error.name}: ${block.error.code}` : '')
}

export function AdvisorToolView({ callId, phase, block, useProjection, ...shared }) {
  const rows = useProjection('toolboxAdvisor') ?? EMPTY
  const projected = rows.find(row => row.callId === callId)
  const advisor = phase === 'result' && typeof block.meta?.advisor?.id === 'string'
    && typeof block.meta.advisor.trigger === 'string' ? block.meta.advisor : undefined
  const row = projected ?? (advisor ? { ...advisor, callId, live: true } : {
    id: callId, callId, trigger: 'decision', reason: block.args.text('reason') ?? '',
    status: phase === 'result' ? (block.isError ? 'failed' : 'pending') : 'running',
    live: true, text: phase === 'result' ? toolOutput(block) : '',
  })
  return h(AdvisorRecord, { ...shared, row, expandable: phase !== 'preparing' })
}

const noopSubscribe = () => () => {}

// Only a blank conversation lacks a node to anchor a private question to.
export function AdvisorDock({ sessionId, journal, useProjection, t, pinned = false, source, ...shared }) {
  const rows = useProjection('toolboxAdvisor') ?? EMPTY
  const local = useSyncExternalStore(journal.subscribe, () => journal.read(sessionId))
  const opening = local.some(row => row.anchor === 'opening') ? source : undefined
  const started = useSyncExternalStore(opening?.subscribe ?? noopSubscribe,
    () => !!opening?.getSnapshot().entries.some(entry => entry.event.type === 'turn/start'))
  useEffect(() => {
    for (const item of local) if (rows.some(row => row.id === item.id)) journal.remove(sessionId, item.id)
  }, [local, rows, sessionId, journal])
  return group(local.filter(row => (!row.anchor || (row.anchor === 'opening' && !started))
    && !rows.some(item => item.id === row.id)), t, 'dock', id => journal.remove(sessionId, id), pinned, shared)
}

export function mountAdvisorRecords(ctx, journal, { pinned = false } = {}) {
  let primitives = {}
  try { primitives = require('@deepseek-ai/dsh-client-ui-primitives') } catch { /* Standalone tests inject the row. */ }
  const shared = { Disclosure: primitives.DisclosureRow,
    icon: primitives.IconAgentsOutlineRegular ? h(primitives.IconAgentsOutlineRegular, { size: 14 }) : null }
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
  ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
    name: 'tool.call.toolview', key: 'consult_advisor', locale: 'chat-toolbox', inject: () => ({ ...shared, pinned }),
  }, AdvisorToolView))
  ctx.slots.inject('conversation.chat.node', () => ctx.slots.register({
    name: 'conversation.chat.node', key: ADVISOR_NODE, locale: 'chat-toolbox',
    inject: () => ({ journal, pinned, ...shared }),
  }, AdvisorFlowRecord))
  ctx.slots.inject('conversation.input.dock', () => ctx.slots.register({
    name: 'conversation.input.dock', id: 'chat-toolbox-advisor-dock', order: 17, locale: 'chat-toolbox',
    inject: sessionId => ({ journal, pinned, ...shared, source: ctx.sessions.binding?.(sessionId)?.eventSource }),
  }, AdvisorDock))
}
