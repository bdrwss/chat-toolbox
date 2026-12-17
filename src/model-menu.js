import React, { useState } from 'react'

const h = React.createElement
const teamPane = 'conversation.input.model.pane'

export function displayName(name, placement) {
  const dot = name.indexOf('·')
  return placement === 'trigger' && dot >= 0 ? name.slice(0, dot).trimEnd() : name
}

// Keep the catalog badge separate from the text being shortened.
export function ModelLabel({ model, placement, resolveText }) {
  const name = displayName(model.name, placement)
  if (!model.badge) return name
  const { tone, text } = model.badge
  const color = {
    info: 'var(--dsw-alias-state-business-primary,#4074f0)', warning: 'var(--dsw-alias-state-warn-primary,#b77800)',
    success: 'var(--dsw-alias-state-success-primary,#169968)', danger: 'var(--dsw-alias-state-error-primary,#e54848)',
  }[tone]
  const appearance = color ? { color, background: `color-mix(in srgb, ${color} ${tone === 'warning' ? 12 : 10}%, transparent)` } : {
    solid: { background: 'var(--dsw-alias-label-primary,CanvasText)', color: 'var(--dsw-alias-bg-layer-3,Canvas)' },
    neutral: { background: 'var(--dsw-alias-bg-module-platform,#8882)', color: 'var(--dsw-alias-label-secondary,inherit)' },
    outline: { border: '0.5px solid var(--dsw-alias-border-l4,#8886)', color: 'var(--dsw-alias-label-tertiary,inherit)' },
    quiet: { color: 'var(--dsw-alias-label-tertiary,inherit)' },
  }[tone]
  const badge = h('span', { 'data-tone': tone, style: { ...appearance, flex: 'none', borderRadius: 999,
    fontSize: 11, lineHeight: '17px', fontWeight: 500, padding: '1px 8px', whiteSpace: 'nowrap' } }, resolveText(text))
  const label = h('span', { style: { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' } }, name)
  return h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 4, maxWidth: '100%', whiteSpace: 'nowrap' } },
    placement === 'trigger' ? badge : label, placement === 'trigger' ? label : badge)
}

const css = `
.dct-team { display:flex; align-items:center; justify-content:space-between; gap:8px;
  min-height:34px; padding:0 8px; border:0; border-radius:var(--dsw-radius-md); background:transparent;
  color:var(--dsw-alias-label-primary,inherit); font-size:13px; line-height:20px; text-align:left; cursor:pointer; }
.dct-team:enabled:hover,.dct-team:focus-visible { background:var(--dsw-alias-interactive-bg-hover,#8882); }
.dct-team:focus-visible { outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary,#4074f0)); outline-offset:-2px; }
.dct-team:disabled,.dct-team[aria-disabled=true] { cursor:default; opacity:.5; }
.dct-team > span { box-sizing:border-box; width:36px; height:20px; flex:none; padding:2px;
  border-radius:999px; corner-shape:round; background:var(--dsw-alias-border-l3,#ddd); }
.dct-team > span::before { content:''; display:block; width:16px; height:16px; border-radius:50%;
  background:var(--dsw-alias-switch-thumb,white); transition:transform 120ms ease; }
.dct-team[aria-checked=true] > span { background:var(--dsw-alias-brand-primary,#4074f0); }
.dct-team[aria-checked=true] > span::before { transform:translateX(16px); background:var(--dsw-alias-label-primary-foreground,white); }
.dct-team:enabled:active > span { filter:brightness(.93); }
@media (prefers-reduced-motion:reduce) { .dct-team > span::before { transition:none; } }
`

export function TeamSwitch(props) {
  const child = props.useSession(snapshot => snapshot.subagent !== null)
  const listed = props.useSessions(state => state.byId[props.sessionId]?.origin === 'subagent')
  return child || listed ? null : h(RootSwitch, props)
}

function RootSwitch({ useProjection, t, locked, dismiss, reportFailure, actions, openPane }) {
  const mode = useProjection('agentTeam')
  const selection = useProjection('modelSelection')
  const [pending, setPending] = useState(false)
  if (!mode) return null
  const title = t('command.title')
  if (!actions?.selectTeamMode || !actions.requestDisableConfirmation) {
    return h('button', { type: 'button', role: 'menuitem', disabled: locked,
      onClick: () => openPane({ key: 'agent-team', title }) }, title, ' ', t(mode.enabled ? 'mode.on' : 'mode.off'))
  }
  const toggle = async () => {
    if (locked || pending || !selection) return
    if (mode.enabled && selection.lastUsed !== null) {
      dismiss()
      actions.requestDisableConfirmation()
      return
    }
    setPending(true)
    try {
      const message = await actions.selectTeamMode(!mode.enabled)
      if (message !== null) reportFailure(t('mode.failed', { message }))
    } catch (error) {
      reportFailure(t('mode.failed', { message: error instanceof Error ? error.message : String(error) }))
    } finally { setPending(false) }
  }
  return h(React.Fragment, null, h('style', null, css),
    h('button', { className: 'dct-team', type: 'button', role: 'switch', 'aria-checked': mode.enabled,
      'data-model-menu-pane': 'agent-team', disabled: locked || !selection, 'aria-disabled': pending || locked || !selection,
      title: t('mode.description'), onClick: toggle }, title, h('span', { 'aria-hidden': true })))
}

export function mountModelMenu(ctx, { labelEnabled = true, teamEnabled = true } = {}) {
  if (labelEnabled) {
    const label = 'conversation.input.model.label'
    ctx.slots.inject(label, () => ctx.slots.register({ name: label,
      inject: () => ({ resolveText: text => ctx.locale.resolveText(text) }),
    }, ModelLabel))
  }
  if (teamEnabled) {
    // Reuse the official pane's session-bound save and confirmation callbacks.
    // The agentTeams service is declared as a scope dependency, so it is already
    // available here; never call ctx.inject() from inside an effect callback.
    const name = 'conversation.input.model.options'
    ctx.slots.inject(name, () => ctx.slots.register({
      name, id: 'agent-team', priority: -1, locale: 'agent-team',
      inject: sessionId => ({
        actions: ctx.slots.entriesOfSlot(teamPane)
          .find(entry => entry.options.key === 'agent-team')?.inject?.(sessionId),
      }),
    }, TeamSwitch))
  }
}
