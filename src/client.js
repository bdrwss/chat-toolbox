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

const NS = 'chat-toolbox'
const UI_OPTIONS_POLL_MS = 15000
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

/**
 * Track the Host's live UI toggles by polling the `uiOptions` Remote endpoint.
 * The client has no config subscription, so a light poll keeps the optional
 * sidebar activity bar in sync with the settings page within seconds. The bar
 * is ON until the Host says otherwise, so there is no flash on startup.
 */
function createUiOptionsTracker(remote, applyBar) {
  let disposed = false
  let current = null
  let timer = null
  const poll = async () => {
    if (disposed) return
    let enabled = current ?? true
    try {
      const response = await remote.uiOptions({}, undefined)
      if (response?.ok === true) enabled = response.value?.sidebarActivityBar !== false
    } catch {
      // Keep the last known state on transient RPC failures.
    }
    if (enabled !== current) {
      current = enabled
      applyBar(enabled)
    }
    if (!disposed) timer = setTimeout(poll, UI_OPTIONS_POLL_MS)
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
      child.effect(() => createUiOptionsTracker(
        {
          uiOptions: (request, signal) => child.remote.chatToolbox.uiOptions(request, signal),
        },
        applyActivityBar,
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
