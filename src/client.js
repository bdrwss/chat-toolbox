import TYPERT_REMOTE from '../remote.js'
import { createRecallController } from './client-workflow.js'
import { mountEnhancerSurfaces } from './enhancer/client/index.js'
import { zh, en } from './client/strings.js'
import { registerRetentionSettings, settingsEn, settingsZh } from './settings-page.js'
import { mcpSettingsEn, mcpSettingsZh } from './mcp/page.js'
import { registerHub } from './hub/page.js'
import { hubEn, hubZh } from './hub/locale.js'
import { remoteValueOf } from './client/utils.js'
import { MESSAGE_RECALL_STYLES } from './client/styles/message-recall.js'
import { SIDEBAR_ACTIVITY_BAR_STYLES } from './client/styles/activity-bar.js'
import { RecallableUserNodeView } from './client/components/message-node.js'
import { PendingSteeringDock } from './client/components/pending-dock.js'
import { HeaderQuickRecallButton } from './client/components/header-recall.js'
import { ChatZhToggleButton } from './client/components/zh-toggle.js'
import { RecallToastOverlay, buildToastCopy } from './client/components/toast-overlay.js'
import {
  mountSidebarSnapGuard,
  mountPinnedNavWheelGuard,
  mountActivityBarTitles,
  mountFootActionTooltipPlacement,
} from './client/guards.js'
import { mountPanelContextMenu, registerPanelMenuIcons, PanelUnpinIcon, panelMenuTargetOf, panelRowOf, unpinControlOf, PANEL_MENU_KIND, PANEL_MENU_ATTR, PANEL_MENU_STYLES, PANEL_UNPIN_ICON_KEY } from './client/panel-menu.js'
import { mountPanelPins, panelPinList, readPanelPins, writePanelPins, PANEL_PINS_FIELD } from './client/panel-pins.js'
import {
  DOCK_COUNT_VAR,
  DOCK_MENU_KIND,
  DOCK_MENU_LABEL_CLASS,
  DOCK_MENU_PIN_ATTR,
  DOCK_MENU_ROW_ATTR,
  DOCK_MENU_STYLES,
  DOCK_STATE_ATTR,
  DOCKED_VALUE,
  DOCK_HOST_ATTR,
  FOOTER_SLOT,
  MENU_VALUE,
  STATUS_COUNT_VAR,
  STATUS_DOCK_ATTR,
  UPDATE_ACTIVE_ATTR,
  UPDATE_ICON_ATTR,
  desktopUpdateCopy,
  desktopUpdateFaceOf,
  dockButtonOf,
  dockLabelOf,
  dockRowAlignment,
  dockVisible,
  footerOccupantOf,
  mountSidebarEntryDock,
  setUpdatePresentationActive,
  settingsStatusButtons,
} from './client/sidebar-entry.js'
import {
  WORKSPACE_MENU_ICON_KEY,
  WORKSPACE_CURRENT_ICON_KEY,
  WorkspaceSwitcherIcon,
  createWorkspaceSwitcher,
  workspaceOrder,
  nextWorkspaceId,
  reconcileWorkspaceView,
  recentSessionForWorkspace,
  recentUngroupedSession,
  navigationTarget,
  rowVisibleForView,
  searchResultOwner,
  wheelDirection,
} from './client/workspace-switcher.js'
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
import { CHAT_ZH_DEFAULTS, mergeChatZhDict, lookupChatZh } from './client/zh/dict.js'
import { CHAT_ZH_MAX_TEXT, classifyChatText, skipReason, splitChatSegments, stripErrorPrefix } from './client/zh/classify.js'
import { CHAT_ZH_BREAKER_MS, CHAT_ZH_MAX_ATTEMPTS, CHAT_ZH_RETRY_DELAYS, createChatZhQueue, translationErrorCode } from './client/zh/queue.js'
import { mountChatZhGuard } from './client/zh/guard.js'
import { createChatZhRenderer, ZH_LINE_ATTR, ZH_LINE_CLASS } from './client/zh/render.js'
import {
  addChatZhRefreshHook,
  getChatZhLive,
  nextChatZhState,
  setChatZhConfigWriter,
  setChatZhLive,
  subscribeChatZh,
  writeChatZhConfig,
} from './client/zh/live.js'
import { CHAT_ZH_STYLES } from './client/styles/chat-zh.js'
import { normalizeChatZhTarget } from './client/zh/target.js'
import {
  CHAT_ZH_SETTINGS_KEYS,
  ChatZhSection,
  chatZhConfigOf,
  chatZhSettingsEn,
  chatZhSettingsZh,
} from './client/zh/settings.js'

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
export {
  WORKSPACE_MENU_KIND,
  WORKSPACE_MENU_ID,
  WORKSPACE_MENU_ICON_KEY,
  WORKSPACE_CURRENT_ICON_KEY,
  WorkspaceSwitcherIcon,
  createWorkspaceSwitcher,
  workspaceOrder,
  nextWorkspaceId,
  reconcileWorkspaceView,
  recentSessionForWorkspace,
  recentUngroupedSession,
  navigationTarget,
  rowVisibleForView,
  searchResultOwner,
  wheelDirection,
  UNGROUPED_VIEW,
} from './client/workspace-switcher.js'
export { mountPanelContextMenu, registerPanelMenuIcons, PanelUnpinIcon, panelMenuTargetOf, panelRowOf, unpinControlOf, PANEL_MENU_KIND, PANEL_MENU_ATTR, PANEL_MENU_STYLES, PANEL_UNPIN_ICON_KEY }
export { mountPanelPins, panelPinList, readPanelPins, writePanelPins, PANEL_PINS_FIELD }
export {
  DOCK_COUNT_VAR,
  DOCK_MENU_KIND,
  DOCK_MENU_LABEL_CLASS,
  DOCK_MENU_PIN_ATTR,
  DOCK_MENU_ROW_ATTR,
  DOCK_MENU_STYLES,
  DOCK_STATE_ATTR,
  DOCKED_VALUE,
  DOCK_HOST_ATTR,
  FOOTER_SLOT,
  MENU_VALUE,
  STATUS_COUNT_VAR,
  STATUS_DOCK_ATTR,
  UPDATE_ACTIVE_ATTR,
  UPDATE_ICON_ATTR,
  desktopUpdateCopy,
  desktopUpdateFaceOf,
  dockButtonOf,
  dockLabelOf,
  dockRowAlignment,
  dockVisible,
  footerOccupantOf,
  mountSidebarEntryDock,
  setUpdatePresentationActive,
  settingsStatusButtons,
}
export { SLASH_ZH_DEFAULTS, classifySpans, translateDescription, mergeSlashDict, mountSlashZhGuard, getSlashLive, setSlashLive, isBuiltinCommand }
export { CHAT_ZH_DEFAULTS, mergeChatZhDict, lookupChatZh }
export { CHAT_ZH_MAX_TEXT, classifyChatText, skipReason, splitChatSegments, stripErrorPrefix }
export { createChatZhQueue, translationErrorCode, CHAT_ZH_RETRY_DELAYS, CHAT_ZH_MAX_ATTEMPTS, CHAT_ZH_BREAKER_MS }
export { createChatZhRenderer, ZH_LINE_ATTR, ZH_LINE_CLASS }
export { CHAT_ZH_STYLES }
export { mountChatZhGuard }
export { getChatZhLive, setChatZhLive, subscribeChatZh, nextChatZhState, addChatZhRefreshHook, setChatZhConfigWriter, writeChatZhConfig }
export { ChatZhToggleButton }
export { CHAT_ZH_SETTINGS_KEYS, ChatZhSection, chatZhConfigOf, chatZhSettingsZh, chatZhSettingsEn }
export { remoteValueOf, uiOptionsAnswerOf, normalizeUiOptions }
export { normalizeChatZhTarget }

/** Options every tool starts from when the Host has not answered yet. */
const UI_OPTIONS_DEFAULTS = Object.freeze({
  sidebarActivityBar: true,
  slashMenuZh: true,
  slashZhOverrides: {},
  chatZh: true,
  chatZhMode: 'bilingual',
  chatZhTarget: 'zh-CN',
  chatZhDict: {},
  chatZhTranslator: undefined,
})

/**
 * Normalize one `uiOptions` answer.
 *
 * Reading only `response.ok` is how the conversation Chinese layer stayed on its
 * `bilingual` default while a saved `zh` mode sat in the config: the poll treated
 * every bare answer as a rejection and never applied the Host's mode.
 *
 * @param {unknown} response
 * @returns {{ value?: object, error?: string } | null}
 */
function uiOptionsAnswerOf(response) {
  if (response === null || typeof response !== 'object') return null
  if ('ok' in response && response.ok === false) {
    const error = response.error
    return { error: String(error?.code ?? error?.message ?? 'rejected') }
  }
  const value = remoteValueOf(response)
  if (value === null || typeof value !== 'object') return null
  const looksLikeOptions = Object.keys(UI_OPTIONS_DEFAULTS).some(key => key in value)
  return looksLikeOptions ? { value } : null
}

/** Shape one Host answer into the tracked options object. */
function normalizeUiOptions(value) {
  const overrides = value?.slashZhOverrides
  const chatDict = value?.chatZhDict
  const target = value?.chatZhTarget
  return {
    sidebarActivityBar: value?.sidebarActivityBar !== false,
    slashMenuZh: value?.slashMenuZh !== false,
    slashZhOverrides: overrides && typeof overrides === 'object' ? overrides : {},
    chatZh: value?.chatZh !== false,
    chatZhMode: value?.chatZhMode === 'zh' ? 'zh' : 'bilingual',
    chatZhTarget: typeof target === 'string' && target.trim() !== '' ? target.trim() : 'zh-CN',
    // undefined while an older Host does not report it; the guard then only has
    // the failure back-off to rely on.
    chatZhTranslator: typeof value?.chatZhTranslator === 'boolean' ? value.chatZhTranslator : undefined,
    chatZhDict: chatDict && typeof chatDict === 'object' ? chatDict : {},
  }
}

/**
 * Track the Host's live UI options by polling the `uiOptions` Remote endpoint.
 * The client has no config subscription, so a light poll keeps the optional
 * sidebar activity bar and slash-menu Chinese descriptions in sync with the
 * settings page within seconds. Both tools are ON until the Host says otherwise,
 * so there is no flash on startup. `applyOptions` runs whenever the serialized
 * options change (toggle flips or description-override edits).
 *
 * Two failure modes are contained here instead of taking the whole poll down:
 * an answer that is not shaped like an envelope (see `uiOptionsAnswerOf`), and an
 * `applyOptions` step that throws — the timer is rescheduled either way, so one
 * bad mount cannot freeze every toggle for the rest of the session.
 *
 * Before the first answer the on-by-default guess is applied as a *guess*: the
 * chat Chinese layer ignores it, because whether that feature is on is exactly
 * what the user may have switched off.
 *
 * @param {{ uiOptions: (signal: AbortSignal | undefined) => Promise<unknown> }} remote
 * @param {(value: object, authoritative: boolean) => void} applyOptions
 * @param {(payload: object) => void} [report] diagnostic sink
 */
export function createUiOptionsTracker(remote, applyOptions, report) {
  let disposed = false
  let currentKey = null
  let lastValue = null
  let settled = false
  /** Whether an answer that really came from the Host has been applied yet. */
  let authoritativeApplied = false
  let timer = null
  let reportedError = null
  const note = (payload) => {
    if (typeof report !== 'function') return
    try { report(payload) } catch { /* diagnostics only */ }
  }
  const apply = (value, authoritative) => {
    try {
      applyOptions(value, authoritative)
    } catch (error) {
      // Keep polling: the answer was fine, one apply step was not.
      note({ event: 'apply-failed', error: String(error?.message ?? error) })
      try { console.warn(`chat-toolbox: applying ui options failed: ${error?.message ?? error}`) } catch { /* no console */ }
    }
  }
  const poll = async () => {
    if (disposed) return
    // On a transient RPC failure keep the last known good state rather than
    // resetting to the on-by-default guess, which would flip a saved-off tool back on.
    let value = lastValue ?? { ...UI_OPTIONS_DEFAULTS }
    try {
      // `uiOptions` declares no business parameter: the Gateway accepts only an
      // optional AbortSignal, so pass the signal alone (a `{}` request would be
      // rejected as "expected 0 business argument(s) ... got 2").
      const answer = uiOptionsAnswerOf(await remote.uiOptions(undefined))
      // The RPC may settle after this fiber was disposed. Applying it now would
      // mount fresh DOM guards/styles whose cleanup effect has already run.
      if (disposed) return
      if (answer?.value !== undefined) {
        value = normalizeUiOptions(answer.value)
        lastValue = value
        settled = true
        if (reportedError !== null) {
          reportedError = null
          note({ event: 'ui-options', ok: true })
        }
      } else if (answer?.error !== undefined && reportedError !== answer.error) {
        reportedError = answer.error
        note({ event: 'ui-options', ok: false, error: answer.error })
      }
    } catch (error) {
      const code = String(error?.code ?? error?.message ?? error)
      if (reportedError !== code) {
        reportedError = code
        note({ event: 'ui-options', ok: false, error: code })
      }
    }
    const authoritative = value === lastValue
    const key = JSON.stringify(value)
    // A guess that happens to equal the Host's answer still has to be replaced by
    // it: only the real answer may mark the saved state known.
    if (key !== currentKey || (authoritative && !authoritativeApplied)) {
      currentKey = key
      // Size only: the key holds both user dictionaries and must not travel.
      note({ event: 'ui-options-apply', bytes: key.length })
      apply(value, authoritative)
      if (authoritative) authoritativeApplied = true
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
    ['remote.chatToolbox', 'remote.promptEnhancer', 'slots', 'locale', 'sessions', 'workspaces', 'uiWorkspace', 'conversation'],
    (child) => {
      child.effect(() => child.locale.register(NS, { zh: { ...zh, ...settingsZh, ...mcpSettingsZh, ...hubZh }, en: { ...en, ...settingsEn, ...mcpSettingsEn, ...hubEn } }), 'chat-toolbox: dictionaries')
      child.effect(() => mountStylesheet(), 'chat-toolbox: stylesheet')

      // Prompt enhancement: sparkle button, its settings section, and its own
      // locale namespace. It shares this bundle and this Loader row, so it reads
      // the same configuration form the toolbox settings page edits.
      mountEnhancerSurfaces(child, child.remote.promptEnhancer, {
        changelog: (signal) => child.remote.chatToolbox.changelog(signal),
      })

      // MCP server management lives in the hub's 连接器 tab. It deliberately
      // has no separate Settings navigation entry.

      // 专家 · 技能 · 连接器: a left-navigation launcher plus its full page.
      // Each surface is registered on its own inside `registerHub`, so a DSH
      // without the global-panel slots still loads the rest of the plugin.
      child.effect(() => registerHub(child, child.remote.chatToolbox), 'chat-toolbox: hub surfaces')

      // Optional VS Code-style sidebar activity bar, driven by the Host's
      // `sidebarActivityBar` config through the uiOptions Remote endpoint.
      let barDisposers = []
      let activityBarEnabled = true
      const applyActivityBar = (enabled) => {
        activityBarEnabled = enabled !== false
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

      // Right-click menu on the sidebar's global panel launchers (插件 / Bots / …).
      // The single item drives the host's own unpin control, so the panel pin
      // list, the focus handoff and the launcher's removal stay native. Optional:
      // DSH builds without the shared context-menu service keep the default menu.
      child.inject(['contextMenus'], (menuCtx) => {
        // Keyed icon occupant for the item's left edge: the same filled pushpin
        // glyph the launcher row's unpin control draws.
        menuCtx.effect(() => registerPanelMenuIcons(child.slots), 'chat-toolbox: panel menu icon')
        menuCtx.effect(() => child.slots.inject('contextMenu.icon', () => child.slots.register({
          name: 'contextMenu.icon', key: WORKSPACE_MENU_ICON_KEY,
        }, WorkspaceSwitcherIcon)), 'chat-toolbox: workspace switcher folder icon')
        menuCtx.effect(() => child.slots.inject('contextMenu.icon', () => child.slots.register({
          name: 'contextMenu.icon', key: WORKSPACE_CURRENT_ICON_KEY,
        }, WorkspaceSwitcherIcon)), 'chat-toolbox: workspace switcher current icon')
        menuCtx.effect(
          () => mountPanelContextMenu({ contextMenus: menuCtx.contextMenus, t: child.locale.bind(NS) }),
          'chat-toolbox: panel context menu',
        )
        // One current Workspace in the sidebar. The controller reads the same
        // public snapshots as the stock browser and only changes view/navigation.
        child.effect(() => createWorkspaceSwitcher({
          workspaces: child.workspaces,
          sessions: child.sessions,
          uiWorkspace: child.uiWorkspace,
          contextMenus: menuCtx.contextMenus,
          remoteAccess: child.get('remoteAccess'),
          slots: child.slots,
          t: child.locale.bind(NS),
        }), 'chat-toolbox: single workspace view')
      })

      // Slash-menu Chinese descriptions: one always-mounted guard reading the shared
      // live toggle. The Host poll reconciles the toggle; the settings page also sets
      // it on a successful save so flipping the switch reacts immediately. Disabling
      // restores the original descriptions at once.
      child.effect(() => mountSlashZhGuard(), 'chat-toolbox: slash-menu zh guard')

      // Conversation-area Chinese layer: same shape, anchored on the chat rows'
      // semantic data attributes instead of the slash menu. Fixed identifiers resolve
      // locally; prose goes through the Host's translator Remote.
      child.effect(() => mountChatZhGuard({
        translate: (texts, signal) => child.remote.chatToolbox.translateChat({ texts }, signal),
      }), 'chat-toolbox: chat zh guard')

      // Restore the persisted dictionary over the scanSlash RPC (port-independent, and
      // the same call the Scan button uses) so a restart shows saved translations at
      // once. localStorage is NOT used: the DSH GUI origin/port changes every launch,
      // which would silently discard any origin-scoped cache.
      child.effect(() => {
        let cancelled = false
        void (async () => {
          try {
            const restored = await child.remote.chatToolbox.scanSlash({}, undefined)
            const overrides = remoteValueOf(restored)?.overrides
            if (!cancelled && overrides && typeof overrides === 'object') {
              setSlashLive(getSlashLive().enabled, mergeSlashDict(overrides))
            }
          } catch { /* Host not ready yet; the options poll and Scan reconcile later */ }
        })()
        return () => { cancelled = true }
      }, 'chat-toolbox: slash dictionary restore')

      const applyOptions = (value, authoritative = true) => {
        // Chat Chinese first: it is the smallest step and must not be lost when a
        // sidebar mount throws on an unfamiliar DOM. Only what the Host really
        // answered may mark the state ready and switch the layer: the default
        // guess that covers a failed first poll must not start the translator for
        // a user who saved the feature off.
        if (authoritative) {
          try {
            setChatZhLive({
              ready: true,
              enabled: value.chatZh !== false,
              mode: value.chatZhMode,
              target: value.chatZhTarget,
              translator: value.chatZhTranslator,
              dict: mergeChatZhDict(value.chatZhDict ?? {}),
            })
          } catch (error) {
            console.warn(`chat-toolbox: chat zh state failed: ${error?.message ?? error}`)
          }
        }
        // Toggle always follows the Host; an empty overrides read-back keeps the
        // dictionary already restored from scanSlash rather than erasing it.
        try {
          const overrides = Object.keys(value.slashZhOverrides).length > 0
            ? mergeSlashDict(value.slashZhOverrides)
            : getSlashLive().dict
          setSlashLive(value.slashMenuZh !== false, overrides)
        } catch (error) {
          console.warn(`chat-toolbox: slash zh state failed: ${error?.message ?? error}`)
        }
        applyActivityBar(value.sidebarActivityBar !== false)
      }
      child.effect(() => createUiOptionsTracker(
        {
          uiOptions: signal => child.remote.chatToolbox.uiOptions(signal),
        },
        applyOptions,
        // Diagnostics ride the Host's translateChat probe channel, which already
        // writes %USERPROFILE%\.dsh\chat-toolbox\translate-chat.log.
        (payload) => {
          void child.remote.chatToolbox
            .translateChat({ texts: [`\u0001probe:${JSON.stringify(payload)}`] }, undefined)
            .catch?.(() => {})
        },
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
          purgeResidues: (request, signal) => child.remote.chatToolbox.purgeResidues(request, signal),
          archiveChild: (request, signal) => child.remote.chatToolbox.archiveChild(request, signal),
        },
        sessions: child.sessions,
        workspaces: child.workspaces,
        uiWorkspace: child.uiWorkspace,
        conversation: child.conversation,
      })
      child.effect(() => () => { controller.dispose() }, 'chat-toolbox: controller lifecycle')

      // Settings page and launcher pin persistence; both optional so recall keeps
      // working on DSH builds without configuration forms.
      child.inject(['configForms'], (settingsCtx) => {
        let form = null
        try {
          form = settingsCtx.configForms.get('chat-toolbox') ?? null
        } catch (error) {
          console.warn(`chat-toolbox: settings page unavailable: ${error?.message ?? error}`)
        }
        if (!form) return
        // The header toggle persists the same two fields the settings page edits.
        settingsCtx.effect(() => {
          setChatZhConfigWriter(patch => form.mutate([
            { op: 'set', path: ['chatZh'], value: patch?.chatZh !== false },
            { op: 'set', path: ['chatZhMode'], value: patch?.chatZhMode === 'zh' ? 'zh' : 'bilingual' },
          ]))
          return () => setChatZhConfigWriter(null)
        }, 'chat-toolbox: chat zh config writer')
        // Second authority for the Chinese-layer fields: the persisted config the
        // settings page edits. The poll is the first authority, but a saved mode must
        // also show up when the poll's answer does not arrive (or arrives without the
        // mode), which is precisely the "已存 仅中文、仍显示原文+中文" case.
        settingsCtx.effect(() => {
          let lastKey = ''
          const sync = () => {
            let stored
            try {
              const snapshot = form.getSnapshot()
              if (snapshot?.value === undefined || snapshot?.value === null || typeof snapshot.value !== 'object') return
              stored = chatZhConfigOf(snapshot.value)
            } catch { return }
            const key = `${stored.enabled}|${stored.mode}|${stored.target}`
            if (key === lastKey) return
            lastKey = key
            const live = getChatZhLive()
            // An equal value still counts as the answer that makes the state ready.
            if (live.ready !== false && stored.enabled === live.enabled && stored.mode === live.mode && stored.target === live.target) return
            setChatZhLive({
            ready: true,
            enabled: stored.enabled,
            mode: stored.mode,
            target: normalizeChatZhTarget(stored.target) ?? 'zh-CN',
          })
          }
          let unsubscribe = () => {}
          try {
            const dispose = form.subscribe(sync)
            if (typeof dispose === 'function') unsubscribe = dispose
          } catch { /* no subscription: the one shot below still applies the saved mode */ }
          sync()
          return () => {
            try { unsubscribe() } catch { /* ignore dispose errors */ }
          }
        }, 'chat-toolbox: chat zh config sync')
        // The host keeps its panel pin list in memory, so a restart re-pins every
        // launcher. The plugin's own `panelPins` field remembers the user's choice
        // and replays it through the host's own unpin controls on the next start.
        settingsCtx.effect(() => mountPanelPins(form), 'chat-toolbox: launcher pin persistence')
        // Sidebar footer dock: plugin buttons in the sidebar footer
        // (ds-harness-remote's Remote seat and any other plugin's) dock as icon
        // buttons in the activity-bar column above the account launcher, and can
        // be unpinned into the account (avatar) menu. Optional: without the
        // shared context-menu service, right-click unpins directly.
        settingsCtx.inject(['contextMenus'], (menuCtx) => {
          settingsCtx.effect(() => mountSidebarEntryDock({
            form,
            t: child.locale.bind(NS),
            settingsT: child.locale.bind('settings'),
            slots: child.slots,
            active: () => activityBarEnabled,
            contextMenus: menuCtx.contextMenus,
          }), 'chat-toolbox: sidebar entry dock')
        })
        try {
          registerRetentionSettings(child, form)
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
        onPurgeResidues: controller.purgeResidues,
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

      // 3b. Session header three-state toggle for the conversation Chinese layer
      // (双语 → 仅中文 → 关). Same slot, order 45, so the recall button stays first.
      child.slots.inject('conversation.session.header.utilities', () => child.slots.register({
        name: 'conversation.session.header.utilities',
        id: 'chat-toolbox-chat-zh',
        order: 45,
        locale: NS,
        inject: () => ({}),
      }, ChatZhToggleButton))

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
