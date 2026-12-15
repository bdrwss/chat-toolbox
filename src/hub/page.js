/**
 * 专家 · 技能 hub with two tabs and one sidebar entry.
 *
 * The entry uses the Host's own global-panel mechanism: an icon registered in
 * `sidebar.panellist` and a page registered in the `main` keyed slot under the
 * same id, which is how the shipped Plugins and Automation panels are built.
 * Every tab stays mounted while inactive, so a search or a half-written form
 * survives a tab switch.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { DIALOG_STYLES } from '../shared/dialog.js'
import { SETTINGS_STYLES } from '../shared/settings-ui.js'
import { TOAST_STYLES, ToastViewport, useToasts } from '../shared/toast.js'
import { useRemoteKey } from '../shared/utils.js'
import { ExpertsTab } from './experts-tab.js'
import { SkillsTab } from './skills-tab.js'
import { ExpertIcon, HubPanelIcon, SkillIcon } from './icons.js'
import { callHubRemote } from './remote-call.js'
import { HUB_STYLES } from './styles.js'

const NS = 'chat-toolbox'
const h = React.createElement

/** Panel id shared by the sidebar launcher and the main-slot page. */
export const HUB_PANEL_ID = 'chat-toolbox-hub'
/** Launcher order among the sidebar's global panels (Plugins 0, automation 10). */
const HUB_PANEL_ORDER = 20
const TABS = Object.freeze([
  { id: 'experts', label: 'hubTabExperts', Icon: ExpertIcon },
  { id: 'skills', label: 'hubTabSkills', Icon: SkillIcon },
])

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
  const [tab, setTab] = useState('experts')
  const key = useRemoteKey(props.remote)
  return h(HubContent, { ...props, key, tab, setTab })
}

function HubContent({ remote, t, startSession, sessionId: explicitSessionId, selection, tab, setTab }) {
  const tabs = TABS
  const subscribe = useCallback(listener => selection.subscribe(listener), [selection])
  const hasSelection = typeof selection?.subscribe === 'function' && typeof selection.getSnapshot === 'function'
  const storedSessionId = React.useSyncExternalStore(
    hasSelection ? subscribe : noopSubscribe,
    hasSelection ? () => selection.getSnapshot()?.sessionId : undefinedSnapshot,
    undefinedSnapshot,
  )
  const sessionId = explicitSessionId ?? storedSessionId
  const { onOverview, status } = useHubStatus(remote)
  const tabIndex = tabs.findIndex(entry => entry.id === tab)
  const tabRefs = useRef([])
  // One toast list for the whole page: every tab reports into it, so toasts
  // from different tabs stack in one place instead of overlapping.
  const toasts = useToasts()

  const count = status?.experts?.count ?? 0
  const description = status ? [
    status.experts?.available === true && t(count === 1 ? 'hubExpertsSummaryOne' : 'hubExpertsSummary', { count }),
    (status.skills?.registry === true || status.skills?.sessionCatalog === true) && t('hubSkillsSummary'),
  ].filter(Boolean).join(' · ') : ''

  // The arrow keys, Home, and End move between the tabs and select the one
  // they land on, as a tab list is expected to behave.
  const moveTab = (event, index) => {
    const last = tabs.length - 1
    const next = event.key === 'ArrowRight' ? (index === last ? 0 : index + 1)
      : event.key === 'ArrowLeft' ? (index === 0 ? last : index - 1)
      : event.key === 'Home' ? 0
      : event.key === 'End' ? last
      : undefined
    if (next === undefined) return
    event.preventDefault()
    setTab(tabs[next].id)
    tabRefs.current[next]?.focus?.()
  }

  return h('div', { className: 'dsh-ct-hub' },
    h('style', null, SETTINGS_STYLES, HUB_STYLES, DIALOG_STYLES, TOAST_STYLES),
    h('header', { className: 'dsh-ct-hub-head' },
      h('h2', null, t('hubTitle')),
      description === '' ? h('p', { className: 'dsh-ct-hub-sub' }, t('hubSubtitle'))
        : h('p', { className: 'dsh-ct-hub-summary' }, description)),
    h('div', { className: 'dsh-mr-tabs dsh-ct-hub-tabs', role: 'tablist', 'aria-label': t('hubTabsLabel'),
      style: { gridTemplateColumns: `repeat(${tabs.length},minmax(0,1fr))`, maxWidth: `${tabs.length * 120}px` } },
      // One pill behind the buttons, moved by a whole column plus the grid gap.
      h('span', {
        className: 'dsh-ct-hub-tab-indicator',
        'aria-hidden': true,
        style: { width: `calc((100% - ${2 + 2 * tabs.length}px)/${tabs.length})`, transform: `translateX(calc(${tabIndex * 100}% + ${tabIndex * 2}px))` },
      }),
      tabs.map((entry, index) => h('button', {
        key: entry.id,
        ref: node => { tabRefs.current[index] = node },
        type: 'button',
        role: 'tab',
        id: `dsh-ct-hub-tab-${entry.id}`,
        className: 'dsh-mr-tab',
        'aria-selected': tab === entry.id,
        'aria-controls': `dsh-ct-hub-panel-${entry.id}`,
        tabIndex: tab === entry.id ? 0 : -1,
        onClick: () => { setTab(entry.id) },
        onKeyDown: event => moveTab(event, index),
      }, h(entry.Icon, { size: 15 }), t(entry.label)))),
    h('div', { className: 'dsh-ct-hub-body' },
      tabs.map(entry => h('div', {
        key: entry.id,
        role: 'tabpanel',
        id: `dsh-ct-hub-panel-${entry.id}`,
        'aria-labelledby': `dsh-ct-hub-tab-${entry.id}`,
        className: 'dsh-ct-hub-panel',
        hidden: tab !== entry.id,
      }, entry.id === 'experts'
        ? h(ExpertsTab, { remote, t, startSession, toasts, onOverview })
        : h(SkillsTab, { remote, t, sessionId, toasts })))),
    h(ToastViewport, { toasts: toasts.toasts, onDismiss: toasts.dismiss, closeLabel: t('hubCloseToast') }))
}

/**
 * Register the hub's two surfaces. Each is registered on its own so a renamed
 * slot in a future DSH disables only that surface, never the rest of the plugin.
 * @param {object} ctx Client context.
 * @param {object} remote The plugin's `chatToolbox` Remote namespace.
 * @returns {() => void} Disposer that withdraws both registrations.
 */
export function registerHub(ctx, remote) {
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
  const guarded = (label, register) => {
    try {
      disposers.push(register())
    } catch (error) {
      console.warn(`chat-toolbox: ${label} unavailable in this DSH version: ${error?.message ?? error}`)
    }
  }
  guarded('sidebar.panellist', () => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
    name: 'sidebar.panellist',
    id: HUB_PANEL_ID,
    order: HUB_PANEL_ORDER,
    locale: NS,
    label: () => t('hubNav'),
  }, HubPanelIcon)))
  guarded('main', () => ctx.slots.inject('main', () => ctx.slots.register({
    name: 'main',
    key: HUB_PANEL_ID,
    locale: NS,
    inject: () => ({ remote, startSession, selection }),
  }, HubPage)))
  return () => {
    for (const dispose of [...disposers].reverse()) {
      try {
        if (typeof dispose === 'function') dispose()
      } catch { /* already withdrawn */ }
    }
  }
}
