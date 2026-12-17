import React, { useCallback, useEffect, useState } from 'react'
import { DIALOG_STYLES } from '../shared/dialog.js'
import { SETTINGS_STYLES } from '../shared/settings-ui.js'
import { TOAST_STYLES, ToastViewport, useToasts } from '../shared/toast.js'
import { useRemoteKey } from '../shared/utils.js'
import { ExpertsTab } from './experts-tab.js'
import { SkillsTab } from './skills-tab.js'
import { callHubRemote } from './remote-call.js'
import { HUB_STYLES } from './styles.js'

const NS = 'chat-toolbox'
const h = React.createElement

const TABS = [
  { tab: 'experts', label: 'hubTabExperts', order: 1000 },
  { tab: 'skills', label: 'hubTabSkills', order: 1001 },
]

const noopSubscribe = () => () => {}
const undefinedSnapshot = () => undefined

// A tab refresh has newer counts than the initial status, even if that
// request finishes last.
function useHubStatus(remote) {
  const [base, setBase] = useState()
  const [experts, setExperts] = useState()
  const onOverview = useCallback(({ available, presetCount }) => {
    if (Number.isInteger(presetCount)) setExperts({ available, count: presetCount })
  }, [])
  useEffect(() => {
    let disposed = false
    void callHubRemote(remote, 'hubStatus')
      .then(value => { if (!disposed) setBase(value) })
      .catch(() => { /* Older Hosts keep the static subtitle. */ })
    return () => { disposed = true }
  }, [remote])
  return { onOverview, status: base && { skills: base.skills, experts: experts ?? base.experts } }
}

export function HubPage(props) {
  const key = useRemoteKey(props.remote)
  return h(HubContent, { ...props, key: `${key}:${props.tab}` })
}

function HubContent({ remote, t, startSession, sessionId: explicitSessionId, selection, tab = 'experts', search }) {
  const subscribe = useCallback(listener => selection.subscribe(listener), [selection])
  const hasSelection = tab === 'skills' && typeof selection?.subscribe === 'function' && typeof selection.getSnapshot === 'function'
  const storedSessionId = React.useSyncExternalStore(
    hasSelection ? subscribe : noopSubscribe,
    hasSelection ? () => selection.getSnapshot()?.sessionId : undefinedSnapshot,
    undefinedSnapshot,
  )
  const sessionId = explicitSessionId ?? storedSessionId
  const { onOverview, status } = useHubStatus(remote)
  const toasts = useToasts()

  const count = status?.experts?.count ?? 0
  const description = tab === 'experts'
    ? status?.experts?.available && t(count === 1 ? 'hubExpertsSummaryOne' : 'hubExpertsSummary', { count })
    : (status?.skills?.registry || status?.skills?.sessionCatalog) && t('hubSkillsSummary')

  return h('div', { className: 'dsh-ct-hub' },
    h('style', null, SETTINGS_STYLES, HUB_STYLES, DIALOG_STYLES, TOAST_STYLES),
    description && h('p', { className: 'dsh-ct-hub-summary' }, description),
    tab === 'experts'
      ? h(ExpertsTab, { remote, t, startSession, toasts, onOverview, search })
      : h(SkillsTab, { remote, t, sessionId, toasts, search }),
    h(ToastViewport, { toasts: toasts.toasts, onDismiss: toasts.dismiss, closeLabel: t('hubCloseToast') }))
}

export function registerHub(ctx, remote, tabs = {}) {
  const t = ctx.locale.bind(NS)
  // Starting a session with one preset is the Host workspace UI's own action;
  // a build without it leaves 「使用」 unavailable instead of failing the page.
  const startSession = typeof ctx.uiWorkspace?.startSession === 'function'
    ? presetId => ctx.uiWorkspace.startSession(undefined, { agentPreset: presetId })
    : undefined
  // The current Session selects the skill view (cwd + preset). Its observable
  // selection store is read by HubPage with useSyncExternalStore.
  const selection = ctx.uiWorkspace?.selection
  const disposers = []
  for (const { tab, label, order } of TABS) {
    // Each tab owns an independent switch so an overlapping official feature can
    // take over one tab without hiding the other.
    const enabled = tab === 'experts' ? (tabs.expertsEnabled ?? (() => true)) : (tabs.skillsEnabled ?? (() => true))
    if (!enabled()) continue
    // The host unmounts inactive tabs. Keep each filter local to its registration.
    const search = { query: '' }
    try {
      disposers.push(ctx.slots.inject('plugins.tab', () => ctx.slots.register({
        name: 'plugins.tab',
        id: `chat-toolbox-${tab}`,
        order,
        locale: NS,
        label: () => t(label),
        inject: () => ({ remote, startSession, selection, tab, search }),
      }, HubPage)))
    } catch {
      console.warn(`chat-toolbox: plugins.tab unavailable for ${tab}`)
    }
  }
  return () => {
    for (const dispose of [...disposers].reverse()) {
      try {
        if (typeof dispose === 'function') dispose()
      } catch { /* already withdrawn */ }
    }
  }
}
