import TYPERT_REMOTE from '../remote.js'
import { createRecallController } from './recall/client-workflow.js'
import { PersistentStatusDock, PERSISTENT_DOCK_ID, PERSISTENT_DOCK_ORDER } from './persistent-status.js'
import { mountEnhancerSurfaces } from './enhancer/client/index.js'
import { zh, en } from './shared/strings.js'
import { registerRetentionSettings, settingsEn, settingsZh } from './settings-page.js'
import { mountJsonImport } from './connectors/action.js'
import { mountEffortSlider } from './effort-slider.js'
import { mountModelMenu } from './model-menu.js'
import { registerHub } from './hub-surface.js'
import { recallEn, recallZh } from './recall/locale.js'
import { featureFlags, scopedForm } from './config/domains.js'
import { createFeatureScopes } from './shared/feature-scopes.js'
import { hubEn, hubZh } from './hub/locale.js'
import { remoteValueOf } from './shared/utils.js'
import { MESSAGE_RECALL_STYLES } from './styles/message-recall.js'
import { SIDEBAR_ACTIVITY_BAR_STYLES } from './styles/activity-bar.js'
import { RecallableUserNodeView } from './recall/message-node.js'
import { PendingSteeringDock } from './recall/pending-dock.js'
import { HeaderQuickRecallButton } from './recall/header-recall.js'
import { ChatZhToggleButton } from './zh/zh-toggle.js'
import { RecallToastOverlay, buildToastCopy } from './recall/toast-overlay.js'
import {
  mountSidebarSnapGuard,
  mountPanelNavigation,
  mountPinnedNavWheelGuard,
  mountActivityBarTitles,
  mountFootActionTooltipPlacement,
} from './sidebar/guards.js'
import { mountPanelContextMenu, registerPanelMenuIcons, PanelUnpinIcon, panelMenuTargetOf, panelRowOf, unpinControlOf, PANEL_MENU_KIND, PANEL_MENU_ATTR, PANEL_MENU_STYLES, PANEL_UNPIN_ICON_KEY } from './sidebar/panel-menu.js'
import { mountPanelPins, panelPinList, readPanelPins, writePanelPins, PANEL_PINS_FIELD } from './sidebar/panel-pins.js'
import { mountSidebarEntryDock } from './sidebar/sidebar-entry.js'
import {
  WORKSPACE_MENU_ICON_KEY, WORKSPACE_CURRENT_ICON_KEY, WorkspaceSwitcherIcon, createWorkspaceSwitcher,
} from './sidebar/workspace-switcher.js'
import { mountStylesheet } from './styles/stylesheet.js'
import {
  SLASH_ZH_DEFAULTS,
  classifySpans,
  translateDescription,
  mergeSlashDict,
  mountSlashZhGuard,
  getSlashLive,
  setSlashLive,
  isBuiltinCommand,
} from './zh/slash-zh.js'
import { CHAT_ZH_DEFAULTS, mergeChatZhDict, lookupChatZh } from './zh/chat/dict.js'
import { CHAT_ZH_MAX_TEXT, classifyChatText, skipReason, splitChatSegments, stripErrorPrefix } from './zh/chat/classify.js'
import { CHAT_ZH_BREAKER_MS, CHAT_ZH_MAX_ATTEMPTS, CHAT_ZH_RETRY_DELAYS, createChatZhQueue, translationErrorCode } from './zh/chat/queue.js'
import { mountChatZhGuard } from './zh/chat/guard.js'
import { mountReviewGuard } from './zh/review.js'
import { createChatZhRenderer, ZH_LINE_ATTR, ZH_LINE_CLASS } from './zh/chat/render.js'
import {
  addChatZhRefreshHook,
  getChatZhLive,
  nextChatZhState,
  setChatZhConfigWriter,
  setChatZhLive,
  subscribeChatZh,
  writeChatZhConfig,
} from './zh/chat/live.js'
import { CHAT_ZH_STYLES } from './styles/chat-zh.js'
import { normalizeChatZhTarget } from './zh/chat/target.js'
import {
  CHAT_ZH_SETTINGS_KEYS,
  ChatZhSection,
  chatZhConfigOf,
  chatZhSettingsEn,
  chatZhSettingsZh,
} from './zh/chat/settings.js'

const NS = 'chat-toolbox'
const UI_OPTIONS_POLL_MS = 15000
const UI_OPTIONS_RETRY_MS = 1000
const ACTIVITY_BAR_STYLE_ATTR = 'data-dsh-toolbox-activity-bar'

export { zh, en }
export {
  RecallableUserNodeView,
  PendingSteeringDock,
  HeaderQuickRecallButton,
  RecallToastOverlay,
}
export { MESSAGE_RECALL_STYLES, SIDEBAR_ACTIVITY_BAR_STYLES, buildToastCopy }
export { mountStylesheet, mountSidebarSnapGuard, mountPinnedNavWheelGuard, mountActivityBarTitles, mountFootActionTooltipPlacement }
export { PersistentStatusDock, PERSISTENT_DOCK_ID, PERSISTENT_DOCK_ORDER }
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
} from './sidebar/workspace-switcher.js'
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
} from './sidebar/sidebar-entry.js'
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
  ...featureFlags({}),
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
    ...featureFlags(value),
    slashMenuZh: value?.zhEnabled !== false && value?.slashMenuZh !== false,
    slashZhOverrides: overrides && typeof overrides === 'object' ? overrides : {},
    chatZh: value?.zhEnabled !== false && value?.chatZh !== false,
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
 * The form subscription applies saved settings immediately. Polling supplies
 * dictionary updates, translator availability and a fallback for shells that
 * do not expose configForms. The callback runs whenever the serialized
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
  const controller = new AbortController()
  const { signal } = controller
  let currentKey = null
  let lastValue = null
  /** Whether an answer that really came from the Host has been applied yet. */
  let authoritativeApplied = false
  let timer = null
  let reportedError = null
  const note = (payload) => {
    if (typeof report !== 'function') return
    try { report(payload) } catch { /* diagnostics only */ }
  }
  const poll = async () => {
    if (signal.aborted) return
    // On a transient RPC failure keep the last known good state rather than
    // resetting to the on-by-default guess, which would flip a saved-off tool back on.
    let value = lastValue ?? { ...UI_OPTIONS_DEFAULTS }
    try {
      // `uiOptions` declares no business parameter: the Gateway accepts only an
      // optional AbortSignal, so pass the signal alone (a `{}` request would be
      // rejected as "expected 0 business argument(s) ... got 2").
      const answer = uiOptionsAnswerOf(await remote.uiOptions(signal))
      if (signal.aborted) return
      if (answer?.value !== undefined) {
        value = normalizeUiOptions(answer.value)
        lastValue = value
        if (reportedError !== null) {
          reportedError = null
          note({ event: 'ui-options', ok: true })
        }
      } else if (answer?.error !== undefined && reportedError !== answer.error) {
        reportedError = answer.error
        note({ event: 'ui-options', ok: false, error: answer.error })
      }
    } catch (error) {
      if (signal.aborted) return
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
      // Size only. The key contains both user dictionaries.
      note({ event: 'ui-options-apply', bytes: key.length })
      try {
        applyOptions(value, authoritative)
        currentKey = key
        authoritativeApplied = authoritative
      } catch (error) {
        // A partial mount may also need to reapply the previous good value.
        currentKey = null
        note({ event: 'apply-failed', error: String(error?.message ?? error) })
        console.warn(`chat-toolbox: applying ui options failed: ${error?.message ?? error}`)
      }
    }
    const ready = authoritativeApplied && currentKey !== null
    if (!signal.aborted) timer = setTimeout(poll, ready ? UI_OPTIONS_POLL_MS : UI_OPTIONS_RETRY_MS)
  }
  void poll()
  return () => {
    controller.abort()
    clearTimeout(timer)
  }
}

export const inject = ['remote', 'slots', 'locale', 'sessions', 'workspaces', 'uiWorkspace', 'conversation']

function mountRecall(child) {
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

  const baseInject = {
    versions: async (request, signal) => remoteValueOf(await child.remote.chatToolbox.versions(request, signal)),
    restoreVersion: async (request, signal) => remoteValueOf(await child.remote.chatToolbox.restoreVersion(request, signal)),
    uiWorkspace: child.uiWorkspace,
    openSession: controller.openVersionSession,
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

  // 4. Cross-session Undo & status toast in shell.overlay.
  child.slots.inject('shell.overlay', () => child.slots.register({
    name: 'shell.overlay',
    id: 'chat-toolbox-toast',
    order: 20,
    locale: NS,
    inject: () => baseInject,
  }, RecallToastOverlay))
}

function mountChinese(child) {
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

  child.effect(() => mountReviewGuard(async signal => remoteValueOf(await child.remote.chatToolbox.reviewTools(signal))),
    'chat-toolbox: review diagnostics')

  // 3b. Session header three-state toggle for the conversation Chinese layer
  // (双语 → 仅中文 → 关). Same slot, order 45, so the recall button stays first.
  child.slots.inject('conversation.session.header.utilities', () => child.slots.register({
    name: 'conversation.session.header.utilities',
    id: 'chat-toolbox-chat-zh',
    order: 45,
    locale: NS,
    inject: () => ({}),
  }, ChatZhToggleButton))
}

function mountSidebar(child) {
  child.effect(() => mountPanelNavigation(child), 'chat-toolbox: panel navigation')
  child.effect(() => {
    if (!globalThis.document?.head) return () => {}
    const style = document.createElement('style')
    style.setAttribute(ACTIVITY_BAR_STYLE_ATTR, '')
    style.textContent = SIDEBAR_ACTIVITY_BAR_STYLES
    document.head.appendChild(style)
    return () => style.remove()
  }, 'chat-toolbox: activity bar style')
  for (const guard of [mountSidebarSnapGuard, mountPinnedNavWheelGuard, mountActivityBarTitles, mountFootActionTooltipPlacement]) {
    child.effect(() => guard(), 'chat-toolbox: sidebar guard')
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
    menuCtx.effect(() => createWorkspaceSwitcher({
      workspaces: child.workspaces,
      sessions: child.sessions,
      uiWorkspace: child.uiWorkspace,
      contextMenus: menuCtx.contextMenus,
      remoteAccess: child.get('remoteAccess'),
      slots: child.slots,
      t: child.locale.bind(NS),
    }), 'chat-toolbox: single workspace view')
  })
  child.inject(['configForms'], settingsCtx => {
    const form = scopedForm(settingsCtx.configForms.get(NS), 'tools')
    if (!form) return
    settingsCtx.effect(() => mountPanelPins(form), 'chat-toolbox: launcher pin persistence')
    settingsCtx.inject(['contextMenus'], menuCtx => {
      menuCtx.effect(() => mountSidebarEntryDock({
        form,
        t: child.locale.bind(NS),
        settingsT: child.locale.bind('settings'),
        slots: child.slots,
        active: () => true,
        contextMenus: menuCtx.contextMenus,
      }), 'chat-toolbox: sidebar entry dock')
    })
  })
}

function mountToolbox(child) {
  child.effect(() => child.locale.register(NS, {
    zh: { ...zh, ...recallZh, ...settingsZh, ...hubZh },
    en: { ...en, ...recallEn, ...settingsEn, ...hubEn },
  }), 'chat-toolbox: dictionaries')
  child.effect(() => mountStylesheet(), 'chat-toolbox: stylesheet')
  // Keep the built-in activity and usage cells. A null projection renders nothing.
  child.slots.inject('conversation.composer.dock', () => child.slots.register({
    name: 'conversation.composer.dock',
    id: PERSISTENT_DOCK_ID,
    order: PERSISTENT_DOCK_ORDER,
    locale: NS,
    inject: () => ({ locale: child.locale.getSnapshot().active }),
  }, PersistentStatusDock))
  child.inject(['modelDirectories'], mountEffortSlider)
  child.inject(['modelDirectories'], mountModelMenu)
  child.inject(['remote.connectors', 'remote.mcpManager'], ctx => {
    mountJsonImport(ctx, ctx.remote.connectors)
  })
  const scopes = createFeatureScopes(child)
  child.effect(() => scopes.dispose, 'chat-toolbox: feature scopes')
  let hostOptions, saved, lastKey
  const refresh = () => {
    // A disabled Host parent masks both child switches. A newer form may
    // re-enable it without writing either child, which then uses its default.
    const unmask = hostOptions?.zhEnabled === false && saved?.zhEnabled === true
    const value = normalizeUiOptions({ ...hostOptions,
      ...(unmask && { chatZh: true, slashMenuZh: true }), ...saved })
    // A default-valued form must still supersede an identical startup guess.
    const known = Boolean(hostOptions || saved)
    const key = JSON.stringify([value, saved?.translatorMode, known])
    if (key === lastKey) return
    lastKey = key
    setChatZhLive({
      ready: known, enabled: value.chatZh, mode: value.chatZhMode, target: value.chatZhTarget,
      translator: saved?.translatorMode === 'dictionary' ? false : value.chatZhTranslator,
      dict: mergeChatZhDict(value.chatZhDict),
    })
    setSlashLive(value.slashMenuZh, mergeSlashDict(value.slashZhOverrides))
    scopes.set('recall', value.recallEnabled, mountRecall)
    scopes.set('sidebar', value.sidebarActivityBar, mountSidebar)
    scopes.set('zh', value.zhEnabled, mountChinese)
    scopes.set('enhancer', value.enhancerEnabled, ctx => mountEnhancerSurfaces(ctx, ctx.remote.promptEnhancer))
    scopes.set('hub', value.hubEnabled, ctx => {
      ctx.effect(() => registerHub(ctx, ctx.remote.chatToolbox), 'chat-toolbox: hub surfaces')
    })
  }
  // Config form notifications apply saves immediately. The poll supplies the
  // dictionaries and translator availability, and covers hosts without forms.
  child.inject(['configForms'], settingsCtx => {
    let form
    try { form = scopedForm(settingsCtx.configForms.get(NS), 'tools', 'zh', 'retention') } catch { return }
    if (!form) return
    // The header toggle persists the same two fields the settings page edits.
    settingsCtx.effect(() => {
      setChatZhConfigWriter(patch => form.mutate([
        { op: 'set', path: ['chatZh'], value: patch?.chatZh !== false },
        { op: 'set', path: ['chatZhMode'], value: patch?.chatZhMode === 'zh' ? 'zh' : 'bilingual' },
      ]))
      return () => setChatZhConfigWriter(null)
    }, 'chat-toolbox: chat zh config writer')
    settingsCtx.effect(() => {
      const sync = () => {
        const raw = form.getSnapshot()?.value
        if (!raw || typeof raw !== 'object') return
        saved = raw
        refresh()
      }
      const unsubscribe = form.subscribe(sync)
      sync()
      return () => { unsubscribe?.(); saved = undefined; lastKey = undefined }
    }, 'chat-toolbox: live configuration')
    registerRetentionSettings(settingsCtx, form)
  })
  child.effect(() => createUiOptionsTracker(child.remote.chatToolbox, (options, authoritative) => {
    if (authoritative) hostOptions = options
    refresh()
  }), 'chat-toolbox: ui options tracker')
}

export async function apply(ctx) {
  const disposeRemote = await ctx.remote.$mount(TYPERT_REMOTE)
  const ui = ctx.inject(
    ['remote.chatToolbox', 'remote.promptEnhancer', 'slots', 'locale', 'sessions', 'workspaces', 'uiWorkspace', 'conversation'],
    mountToolbox,
  )

  const dispose = async () => {
    try { await ui.dispose() } finally { await disposeRemote() }
  }
  try {
    await ui
  } catch (error) {
    await dispose()
    throw error
  }
  return dispose
}
