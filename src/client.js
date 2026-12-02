import TYPERT_REMOTE from '../remote.js'
import { createRecallController } from './client-workflow.js'
import { zh, en } from './client/strings.js'
import { registerRetentionSettings, settingsEn, settingsZh } from './settings-page.js'
import { MESSAGE_RECALL_STYLES } from './client/styles/message-recall.js'
import { SIDEBAR_ACTIVITY_BAR_STYLES } from './client/styles/activity-bar.js'
import { RecallableUserNodeView } from './client/components/message-node.js'
import { PendingSteeringDock } from './client/components/pending-dock.js'
import { HeaderQuickRecallButton } from './client/components/header-recall.js'
import { RecallToastOverlay, buildToastCopy } from './client/components/toast-overlay.js'
import {
  mountSidebarSnapGuard,
  mountPinnedNavWheelGuard,
  mountActivityBarTitles,
  mountFootActionTooltipPlacement,
} from './client/guards.js'
import { mountStylesheet } from './client/stylesheet.js'
import {
  SLASH_ZH_DEFAULTS,
  classifySpans,
  translateDescription,
  mergeSlashDict,
  mountSlashZhGuard,
  getSlashLive,
  setSlashLive,
  isBuiltinCommand,
} from './client/slash-zh.js'

const NS = 'chat-toolbox'
const UI_OPTIONS_POLL_MS = 15000
const UI_OPTIONS_RETRY_MS = 1000
const ACTIVITY_BAR_STYLE_ATTR = 'data-dsh-chat-toolbox-activity-bar'

export { zh, en }
export {
  RecallableUserNodeView,
  PendingSteeringDock,
  HeaderQuickRecallButton,
  RecallToastOverlay,
}
export { MESSAGE_RECALL_STYLES, SIDEBAR_ACTIVITY_BAR_STYLES, buildToastCopy }
export { mountStylesheet, mountSidebarSnapGuard, mountPinnedNavWheelGuard, mountActivityBarTitles, mountFootActionTooltipPlacement }
export { SLASH_ZH_DEFAULTS, classifySpans, translateDescription, mergeSlashDict, mountSlashZhGuard, getSlashLive, setSlashLive, isBuiltinCommand }

/**
 * Track the Host's live UI options by polling the `uiOptions` Remote endpoint.
 * The client has no config subscription, so a light poll keeps the optional
 * sidebar activity bar and slash-menu Chinese descriptions in sync with the
 * settings page within seconds. Both tools are ON until the Host says otherwise,
 * so there is no flash on startup. `applyOptions` runs whenever the serialized
 * options change (toggle flips or description-override edits).
 */
function createUiOptionsTracker(remote, applyOptions) {
  let disposed = false
  let currentKey = null
  let lastValue = null
  let settled = false
  let timer = null
  const poll = async () => {
    if (disposed) return
    // On a transient RPC failure keep the last known good state rather than
    // resetting to the on-by-default guess, which would flip a saved-off tool back on.
    let value = lastValue ?? { sidebarActivityBar: true, slashMenuZh: true, slashZhOverrides: {} }
    try {
      const response = await remote.uiOptions({}, undefined)
      if (response?.ok === true) {
        const overrides = response.value?.slashZhOverrides
        value = {
          sidebarActivityBar: response.value?.sidebarActivityBar !== false,
          slashMenuZh: response.value?.slashMenuZh !== false,
          slashZhOverrides: overrides && typeof overrides === 'object' ? overrides : {},
        }
        lastValue = value
        settled = true
      }
    } catch {
      // Keep the last known state on transient RPC failures.
    }
    const key = JSON.stringify(value)
    if (key !== currentKey) {
      currentKey = key
      applyOptions(value)
    }
    // Right after a restart the first poll can land in the reconnect / Host-ready
    // window and fail; retry quickly until the first success so saved overrides are
    // applied within ~1s instead of waiting a full 15s cycle.
    if (!disposed) timer = setTimeout(poll, settled ? UI_OPTIONS_POLL_MS : UI_OPTIONS_RETRY_MS)
  }
  void poll()
  return () => {
    disposed = true
    if (timer !== null) clearTimeout(timer)
  }
}

export const inject = ['remote', 'slots', 'locale', 'sessions', 'workspaces', 'uiWorkspace', 'conversation']

export async function apply(ctx) {
  const disposeRemote = await ctx.remote.$mount(TYPERT_REMOTE)
  const ui = ctx.inject(
    ['remote.chatToolbox', 'slots', 'locale', 'sessions', 'workspaces', 'uiWorkspace', 'conversation'],
    (child) => {
      child.effect(() => child.locale.register(NS, { zh: { ...zh, ...settingsZh }, en: { ...en, ...settingsEn } }), 'chat-toolbox: dictionaries')
      child.effect(() => mountStylesheet(), 'chat-toolbox: stylesheet')

      // Optional VS Code-style sidebar activity bar, driven by the Host's
      // `sidebarActivityBar` config through the uiOptions Remote endpoint.
      let barDisposers = []
      const applyActivityBar = (enabled) => {
        for (const dispose of barDisposers.splice(0)) {
          try { dispose() } catch { /* ignore dispose errors */ }
        }
        if (!enabled) return
        if (typeof document === 'undefined' || !document.head) return
        barDisposers = [
          mountSidebarSnapGuard(),
          mountPinnedNavWheelGuard(),
          mountActivityBarTitles(),
          mountFootActionTooltipPlacement(),
        ]
        const style = document.createElement('style')
        style.setAttribute(ACTIVITY_BAR_STYLE_ATTR, '')
        style.textContent = SIDEBAR_ACTIVITY_BAR_STYLES
        document.head.appendChild(style)
        barDisposers.push(() => { style.remove() })
      }

      // Slash-menu Chinese descriptions: one always-mounted guard reading the shared
      // live toggle. The Host poll reconciles the toggle; the settings page also sets
      // it on a successful save so flipping the switch reacts immediately. Disabling
      // restores the original descriptions at once.
      child.effect(() => mountSlashZhGuard(), 'chat-toolbox: slash-menu zh guard')

      // Restore the persisted dictionary over the scanSlash RPC (port-independent, and
      // the same call the Scan button uses) so a restart shows saved translations at
      // once. localStorage is NOT used: the DSH GUI origin/port changes every launch,
      // which would silently discard any origin-scoped cache.
      child.effect(() => {
        let cancelled = false
        void (async () => {
          try {
            const response = await child.remote.chatToolbox.scanSlash({}, undefined)
            if (!cancelled && response?.ok === true) {
              setSlashLive(getSlashLive().enabled, mergeSlashDict(response.value?.overrides ?? {}))
            }
          } catch { /* Host not ready yet; the options poll and Scan reconcile later */ }
        })()
        return () => { cancelled = true }
      }, 'chat-toolbox: slash dictionary restore')

      const applyOptions = (value) => {
        applyActivityBar(value.sidebarActivityBar !== false)
        // Toggle always follows the Host; an empty overrides read-back keeps the
        // dictionary already restored from scanSlash rather than erasing it.
        const overrides = Object.keys(value.slashZhOverrides).length > 0
          ? mergeSlashDict(value.slashZhOverrides)
          : getSlashLive().dict
        setSlashLive(value.slashMenuZh !== false, overrides)
      }
      child.effect(() => createUiOptionsTracker(
        {
          uiOptions: (request, signal) => child.remote.chatToolbox.uiOptions(request, signal),
        },
        applyOptions,
      ), 'chat-toolbox: ui options tracker')
      child.effect(() => () => {
        for (const dispose of barDisposers.splice(0)) {
          try { dispose() } catch { /* ignore dispose errors */ }
        }
      }, 'chat-toolbox: activity bar disposal')

      const controller = createRecallController({
        remote: {
          recall: (request, signal) => child.remote.chatToolbox.recall(request, signal),
          finalizeArchive: (request, signal) => child.remote.chatToolbox.finalizeArchive(request, signal),
          undoRecall: (request, signal) => child.remote.chatToolbox.undoRecall(request, signal),
          archiveChild: (request, signal) => child.remote.chatToolbox.archiveChild(request, signal),
        },
        sessions: child.sessions,
        workspaces: child.workspaces,
        uiWorkspace: child.uiWorkspace,
        conversation: child.conversation,
      })
      child.effect(() => () => { controller.dispose() }, 'chat-toolbox: controller lifecycle')

      // Retention settings page; optional so recall keeps working on DSH builds without config forms.
      child.inject(['configForms'], (settingsCtx) => {
        try {
          const form = settingsCtx.configForms.get('chat-toolbox')
          if (form) registerRetentionSettings(child, form)
        } catch (error) {
          console.warn(`chat-toolbox: settings page unavailable: ${error?.message ?? error}`)
        }
      })

      const baseInject = {
        recallStore: controller.store,
        onRecallMessage: controller.recallMessage,
        onRecallPending: controller.recallPending,
        onRecallLatest: controller.recallLatest,
        onUndo: controller.undoRecall,
        onReplaceDraft: controller.replaceDraftFromToast,
        onDismiss: controller.dismissToast,
      }

      // 1. User & admitted steering chat nodes (preserve conversation.chat.user.content & user.before).
      child.slots.inject('conversation.chat.node', () => {
        const disposers = []
        try {
          disposers.push(child.slots.register({
            name: 'conversation.chat.node',
            key: 'user',
            priority: -10,
            locale: NS,
            children: { 'conversation.chat.user.before': { kind: 'chain', scope: 'session' } },
            inject: () => ({ ...baseInject, ownsBeforeSlot: true }),
          }, RecallableUserNodeView))
        } catch {
          disposers.push(child.slots.register({
            name: 'conversation.chat.node',
            key: 'user',
            priority: -10,
            locale: NS,
            inject: () => ({ ...baseInject, ownsBeforeSlot: false, renderSlotChain: () => null }),
          }, RecallableUserNodeView))
        }
        disposers.push(child.slots.register({
          name: 'conversation.chat.node',
          key: 'steering',
          priority: -10,
          locale: NS,
          inject: () => ({ ...baseInject, ownsBeforeSlot: false, renderSlotChain: () => null }),
        }, RecallableUserNodeView))
        return () => {
          for (let i = disposers.length - 1; i >= 0; i -= 1) disposers[i]()
        }
      })

      // 2. Pending steering strip above composer (inbox['next-step'] human messages).
      child.slots.inject('conversation.input.dock', () => child.slots.register({
        name: 'conversation.input.dock',
        id: 'chat-toolbox-pending-steering',
        order: 15,
        locale: NS,
        inject: () => baseInject,
      }, PendingSteeringDock))

      // 3. Session header quick recall utility button.
      child.slots.inject('conversation.session.header.utilities', () => child.slots.register({
        name: 'conversation.session.header.utilities',
        id: 'chat-toolbox-latest',
        order: 40,
        locale: NS,
        inject: () => baseInject,
      }, HeaderQuickRecallButton))

      // 4. Cross-session Undo & status toast in shell.overlay.
      child.slots.inject('shell.overlay', () => child.slots.register({
        name: 'shell.overlay',
        id: 'chat-toolbox-toast',
        order: 20,
        locale: NS,
        inject: () => baseInject,
      }, RecallToastOverlay))
    },
  )

  try {
    await ui
  } catch (error) {
    await ui.dispose()
    await disposeRemote()
    throw error
  }

  return async () => {
    await ui.dispose()
    await disposeRemote()
  }
}
