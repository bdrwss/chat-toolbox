import React, { useRef, useState } from 'react'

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
  const caption = resolveText(text)
  const badge = h('span', { 'data-tone': tone, title: caption, style: { ...appearance, flex: 'none', borderRadius: 999,
    maxWidth: '45%', overflow: 'hidden', textOverflow: 'ellipsis', boxSizing: 'border-box',
    fontSize: 11, lineHeight: '17px', fontWeight: 500, padding: '1px 8px', whiteSpace: 'nowrap' } }, caption)
  const label = h('span', { title: model.name, style: { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' } }, name)
  return h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 4, maxWidth: '100%', whiteSpace: 'nowrap' } },
    placement === 'trigger' ? badge : label, placement === 'trigger' ? label : badge)
}

export function TeamSwitch(props) {
  const child = props.useSession(snapshot => snapshot.subagent !== null)
  const listed = props.useSessions(state => state.byId[props.sessionId]?.origin === 'subagent')
  return child || listed ? null : h(RootSwitch, props)
}

function RootSwitch({ useProjection, t, fallback, locked, dismiss, reportFailure, actions, openPane }) {
  const mode = useProjection('agentTeam')
  const selection = useProjection('modelSelection')
  const [pending, setPending] = useState(false)
  const saving = useRef(false)
  if (!mode) return null
  const title = t('command.title')
  if (!actions?.selectTeamMode || !actions.requestDisableConfirmation) {
    return h('button', { type: 'button', role: 'menuitem', className: 'dct-menu-row', 'data-model-menu-pane': 'agent-team', disabled: locked,
      onClick: () => openPane({ key: 'agent-team', title }) }, title, ' ', t(mode.enabled ? 'mode.on' : 'mode.off'))
  }
  const toggle = async () => {
    if (locked || saving.current || !selection) return
    if (mode.enabled && selection.lastUsed !== null) {
      dismiss()
      actions.requestDisableConfirmation()
      return
    }
    saving.current = true
    setPending(true)
    try {
      const message = await actions.selectTeamMode(!mode.enabled)
      if (message !== null) reportFailure(t('mode.failed', { message }))
    } catch {
      reportFailure(fallback ?? t('mode.failed', { message: title }))
    } finally { saving.current = false; setPending(false) }
  }
  return h('button', { className: 'dct-menu-row dct-team', type: 'button', role: 'switch', 'aria-checked': mode.enabled,
      'data-model-menu-pane': 'agent-team', disabled: locked || !selection, 'aria-disabled': pending || locked || !selection, 'aria-busy': pending,
      title: t('mode.description'), onClick: toggle }, title, h('span', { className: 'dct-menu-track', 'aria-hidden': true }))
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
        fallback: ctx.locale.bind('chat-toolbox')('saveFailed'),
        actions: ctx.slots.entriesOfSlot(teamPane)
          .find(entry => entry.options.key === 'agent-team')?.inject?.(sessionId),
      }),
    }, TeamSwitch))
  }
}
