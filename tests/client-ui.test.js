import test from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import renderer from 'react-test-renderer'
import {
  HeaderQuickRecallButton,
  MESSAGE_RECALL_STYLES,
  PANEL_MENU_KIND,
  PANEL_MENU_ATTR,
  PANEL_MENU_STYLES,
  PANEL_PINS_FIELD,
  PANEL_UNPIN_ICON_KEY,
  PanelUnpinIcon,
  PendingSteeringDock,
  RecallableUserNodeView,
  RecallToastOverlay,
  SIDEBAR_ACTIVITY_BAR_STYLES,
  MARKS,
  en,
  mountActivityBarTitles,
  mountFootActionTooltipPlacement,
  mountPanelContextMenu,
  mountPanelPins,
  mountPinnedNavWheelGuard,
  mountSidebarSnapGuard,
  mountStylesheet,
  panelMenuTargetOf,
  panelPinList,
  panelRowOf,
  readPanelPins,
  registerPanelMenuIcons,
  unpinControlOf,
  writePanelPins,
  zh,
} from '../src/client.js'
import { RetentionSettingsPage, settingsZh } from '../src/settings-page.js'
import { SETTINGS_STYLES } from '../src/client/settings-ui.js'
import { RETENTION_DEFAULTS } from '../src/retention-settings.js'

const { act } = renderer

/**
 * Poll until `predicate` holds, so a test that waits on a real timer cannot fail
 * just because the machine was busy for longer than its fixed sleep.
 */
async function waitFor(predicate, timeoutMs = 4000) {
  const started = Date.now()
  while (!predicate()) {
    if (Date.now() - started > timeoutMs) return
    await new Promise(resolve => setTimeout(resolve, 10))
  }
}

function createTranslator(dict) {
  return (key, params = {}) => {
    let text = dict[key] ?? key
    for (const [k, v] of Object.entries(params)) {
      text = text.replaceAll(`{${k}}`, String(v))
    }
    return text
  }
}

function createStore(initial) {
  let state = initial
  const listeners = new Set()
  return {
    getSnapshot: () => state,
    subscribe(fn) {
      listeners.add(fn)
      return () => { listeners.delete(fn) }
    },
    set(next) {
      state = next
      for (const fn of [...listeners]) fn()
    },
  }
}

/** Capture globals a test replaces, then restore them in the same order. */
function captureGlobals(...keys) {
  const previous = new Map(keys.map(key => [key, globalThis[key]]))
  return () => {
    for (const [key, value] of previous) {
      if (value === undefined) delete globalThis[key]
      else globalThis[key] = value
    }
  }
}

test('RecallableUserNodeView renders user content factory, user.before chain, copy and recall actions', () => {
  const t = createTranslator(zh)
  const recalled = []
  const store = createStore({ busySessionId: null, busyTargetKey: null, undoing: false, toast: null, pendingUndo: null })
  let factoryCall = null
  let beforeCall = null

  let tree
  act(() => {
    tree = renderer.create(React.createElement(RecallableUserNodeView, {
      sessionId: 's-1',
      node: {
        kind: 'user',
        data: {
          seq: 4,
          time: Date.now(),
          source: { kind: 'user' },
          content: [{ type: 'text', text: 'Please inspect logs' }],
          referenceLabels: ['app.log'],
        },
      },
      ownsBeforeSlot: true,
      renderSlotChain: (slot, owner) => {
        beforeCall = { slot, owner }
        return React.createElement('div', { 'data-before': 'ok' })
      },
      renderFactorySlot: (name, props) => {
        factoryCall = { name, props }
        return React.createElement('div', { 'data-user-bubble': props.content.text })
      },
      loadImage: async () => '',
      useSession: selector => selector({ subagent: null, removed: false, blank: false }),
      useAccess: () => true,
      recallStore: store,
      onRecallMessage: (sid, seq) => { recalled.push({ sid, seq }) },
      t,
    }))
  })

  assert.equal(beforeCall.slot, 'conversation.chat.user.before')
  assert.equal(factoryCall.name, 'conversation.chat.user.content')
  assert.equal(factoryCall.props.content.text, 'Please inspect logs')
  assert.deepEqual(factoryCall.props.content.referenceLabels, ['app.log'])

  const recallButton = tree.root.find(el => el.type === 'button' && el.props['data-recall-trigger'] === 'message')
  assert.equal(recallButton.props['aria-label'], '撤回此消息')

  act(() => { recallButton.props.onClick() })
  assert.deepEqual(recalled, [{ sid: 's-1', seq: 4 }])

  act(() => { tree.unmount() })
})

test('RecallableUserNodeView hides recall action for subagent or read-only sessions', () => {
  const t = createTranslator(en)
  const store = createStore({ busySessionId: null, busyTargetKey: null, undoing: false, toast: null, pendingUndo: null })

  let tree
  act(() => {
    tree = renderer.create(React.createElement(RecallableUserNodeView, {
      sessionId: 'sub-1',
      node: {
        kind: 'steering',
        data: {
          seq: 9,
          time: Date.now(),
          batchStart: true,
          source: { kind: 'user' },
          content: [{ type: 'text', text: 'Steer' }],
        },
      },
      ownsBeforeSlot: false,
      renderSlotChain: () => null,
      renderFactorySlot: () => React.createElement('div'),
      loadImage: async () => '',
      useSession: selector => selector({ subagent: { address: { mode: 'continuable' } }, removed: false }),
      useAccess: () => true,
      recallStore: store,
      onRecallMessage: () => {},
      t,
    }))
  })

  const recallButtons = tree.root.findAll(el => el.type === 'button' && el.props['data-recall-trigger'] === 'message')
  assert.equal(recallButtons.length, 0)
  const wrapper = tree.root.find(el => el.type === 'div' && el.props.className === 'dsh-mr-user-row')
  assert.equal(wrapper.props['data-chat-steering-batch'], 'start')

  act(() => { tree.unmount() })
})

test('PendingSteeringDock renders nothing when empty and recalls human next-step items', () => {
  const t = createTranslator(zh)
  const store = createStore({ busySessionId: null, busyTargetKey: null, undoing: false, toast: null, pendingUndo: null })
  const calls = []

  let emptyTree
  act(() => {
    emptyTree = renderer.create(React.createElement(PendingSteeringDock, {
      sessionId: 's-1',
      useSession: selector => selector({ subagent: null, removed: false }),
      useProjection: () => ({ 'next-step': [{ id: 'sys-1', source: { kind: 'system' }, content: [{ type: 'text', text: 'hidden' }] }] }),
      useAccess: () => true,
      recallStore: store,
      onRecallPending: () => {},
      t,
    }))
  })
  assert.equal(emptyTree.toJSON(), null)
  act(() => { emptyTree.unmount() })

  let tree
  act(() => {
    tree = renderer.create(React.createElement(PendingSteeringDock, {
      sessionId: 's-1',
      useSession: selector => selector({ subagent: null, removed: false }),
      useProjection: () => ({
        'next-step': [
          { id: 'steer-1', source: { kind: 'user' }, content: [{ type: 'text', text: 'Stop and check package.json' }] },
        ],
      }),
      useAccess: () => true,
      recallStore: store,
      onRecallPending: (sid, itemId) => { calls.push({ sid, itemId }) },
      t,
    }))
  })

  const btn = tree.root.find(el => el.type === 'button' && el.props['data-recall-trigger'] === 'pending-steering')
  act(() => { btn.props.onClick() })
  assert.deepEqual(calls, [{ sid: 's-1', itemId: 'steer-1' }])
  act(() => { tree.unmount() })
})

test('HeaderQuickRecallButton hides on blank session and triggers recallLatest when messages exist', () => {
  const t = createTranslator(en)
  const store = createStore({ busySessionId: null, busyTargetKey: null, undoing: false, toast: null, pendingUndo: null })
  const called = []

  let blankTree
  act(() => {
    blankTree = renderer.create(React.createElement(HeaderQuickRecallButton, {
      sessionId: 's-blank',
      useSession: selector => selector({ subagent: null, removed: false, blank: true }),
      useProjection: () => ({ 'next-step': [], 'next-turn': [] }),
      useChat: selector => selector({ order: [], nodes: new Map() }),
      useAccess: () => true,
      recallStore: store,
      onRecallLatest: () => {},
      t,
    }))
  })
  assert.equal(blankTree.toJSON(), null)
  act(() => { blankTree.unmount() })

  let activeTree
  act(() => {
    activeTree = renderer.create(React.createElement(HeaderQuickRecallButton, {
      sessionId: 's-active',
      useSession: selector => selector({ subagent: null, removed: false, blank: false }),
      useProjection: () => ({ 'next-step': [], 'next-turn': [] }),
      useChat: selector => selector({
        order: ['k1'],
        nodes: new Map([['k1', { kind: 'user', data: { seq: 2, source: { kind: 'user' } } }]]),
      }),
      useAccess: () => true,
      recallStore: store,
      onRecallLatest: sid => { called.push(sid) },
      t,
    }))
  })

  const btn = activeTree.root.find(el => el.type === 'button' && el.props['data-recall-trigger'] === 'header-latest')
  assert.equal(btn.props['aria-label'], 'Recall last message')
  act(() => { btn.props.onClick() })
  assert.deepEqual(called, ['s-active'])
  act(() => { activeTree.unmount() })

  // Non-blank session with only non-human trigger nodes hides the header recall button.
  let nonHumanTree
  act(() => {
    nonHumanTree = renderer.create(React.createElement(HeaderQuickRecallButton, {
      sessionId: 's-schedule',
      useSession: selector => selector({ subagent: null, removed: false, blank: false }),
      useProjection: () => ({ 'next-step': [], 'next-turn': [] }),
      useChat: selector => selector({
        order: ['k1'],
        nodes: new Map([['k1', { kind: 'user', data: { seq: 1, source: { kind: 'schedule' } } }]]),
      }),
      useAccess: () => true,
      recallStore: store,
      onRecallLatest: () => {},
      t,
    }))
  })
  assert.equal(nonHumanTree.toJSON(), null)
  act(() => { nonHumanTree.unmount() })
})

test('RecallableUserNodeView shows multi-turn feedforward on historical messages and hides recall on non-user sources', () => {
  const t = createTranslator(en)
  const store = createStore({ busySessionId: null, busyTargetKey: null, undoing: false, toast: null, pendingUndo: null })

  let histTree
  act(() => {
    histTree = renderer.create(React.createElement(RecallableUserNodeView, {
      sessionId: 's-1',
      node: {
        kind: 'user',
        data: {
          seq: 2,
          time: Date.now(),
          source: { kind: 'user' },
          content: [{ type: 'text', text: 'First turn' }],
        },
      },
      ownsBeforeSlot: false,
      renderSlotChain: () => null,
      renderFactorySlot: () => React.createElement('div'),
      loadImage: async () => '',
      useSession: selector => selector({ subagent: null, removed: false }),
      useChat: selector => selector({
        order: ['u1', 'u2'],
        nodes: new Map([
          ['u1', { kind: 'user', data: { seq: 2, source: { kind: 'user' } } }],
          ['u2', { kind: 'user', data: { seq: 7, source: { kind: 'user' } } }],
        ]),
      }),
      useAccess: () => true,
      recallStore: store,
      onRecallMessage: () => {},
      t,
    }))
  })
  const histBtn = histTree.root.find(el => el.type === 'button' && el.props['data-recall-trigger'] === 'message')
  assert.equal(histBtn.props['aria-label'], 'Recall this message and later turns')
  act(() => { histTree.unmount() })

  let schedTree
  act(() => {
    schedTree = renderer.create(React.createElement(RecallableUserNodeView, {
      sessionId: 's-1',
      node: {
        kind: 'user',
        data: {
          seq: 3,
          time: Date.now(),
          source: { kind: 'schedule' },
          content: [{ type: 'text', text: 'Scheduled prompt' }],
        },
      },
      ownsBeforeSlot: false,
      renderSlotChain: () => null,
      renderFactorySlot: () => React.createElement('div'),
      loadImage: async () => '',
      useSession: selector => selector({ subagent: null, removed: false }),
      useAccess: () => true,
      recallStore: store,
      onRecallMessage: () => {},
      t,
    }))
  })
  assert.equal(schedTree.root.findAll(el => el.type === 'button' && el.props['data-recall-trigger'] === 'message').length, 0)
  act(() => { schedTree.unmount() })
})

test('RecallToastOverlay displays side-effect note, draft replace button, undo button, and progress strip', () => {
  const t = createTranslator(zh)
  const actions = []
  const store = createStore({
    busySessionId: null,
    busyTargetKey: null,
    undoing: false,
    pendingUndo: { originalSessionId: 's-1', newSessionId: 's-2', restorePinned: false },
    toast: {
      id: 1,
      tone: 'success',
      kind: 'replaced-recalled',
      draftStatus: 'preserved',
      pendingDraftText: 'Original message',
      attachmentCount: 2,
      hadToolCalls: true,
      removedMessageCount: 3,
      archiveWarning: false,
      canUndo: true,
      durationMs: 12000,
    },
  })

  let tree
  act(() => {
    tree = renderer.create(React.createElement(RecallToastOverlay, {
      recallStore: store,
      onUndo: () => { actions.push('undo') },
      onReplaceDraft: () => { actions.push('replace') },
      onDismiss: () => { actions.push('dismiss') },
      t,
    }))
  })

  const text = JSON.stringify(tree.toJSON())
  assert.match(text, /已撤回该消息及后续 2 条消息/)
  assert.match(text, /工具已执行的就地修改不会自动还原/)
  assert.match(text, /原消息含 2 个附件/)

  const buttons = tree.root.findAllByType('button')
  assert.equal(buttons.length, 3) // replace draft, undo, close
  act(() => { buttons[0].props.onClick() })
  act(() => { buttons[1].props.onClick() })
  act(() => { buttons[2].props.onClick() })
  assert.deepEqual(actions, ['replace', 'undo', 'dismiss'])

  // Beautified toast: progress strip with tone classes present in the tree.
  const progress = tree.root.findAll(el => el.props.className === 'dsh-mr-toast-progress')
  assert.equal(progress.length, 1)
  assert.equal(progress[0].props.style.animationDuration, '12000ms')

  act(() => { tree.unmount() })
})

test('RecallToastOverlay lists untracked changes and offers a cleanup action', () => {
  const t = createTranslator(zh)
  const actions = []
  const store = createStore({
    busySessionId: null,
    busyTargetKey: null,
    undoing: false,
    purging: false,
    pendingUndo: { originalSessionId: 's-1', newSessionId: 's-2', restorePinned: false },
    toast: {
      id: 2,
      tone: 'warning',
      kind: 'replaced-recalled',
      draftStatus: 'filled',
      attachmentCount: 0,
      hadToolCalls: true,
      removedMessageCount: 1,
      archiveWarning: false,
      canUndo: true,
      durationMs: 8000,
      cleanedCount: 2,
      untracked: { created: ['C:\\ws\\left.png'], modified: ['C:\\ws\\edited.txt'], deleted: [] },
    },
  })

  let tree
  act(() => {
    tree = renderer.create(React.createElement(RecallToastOverlay, {
      recallStore: store,
      onUndo: () => { actions.push('undo') },
      onReplaceDraft: () => { actions.push('replace') },
      onPurgeResidues: () => { actions.push('purge') },
      onDismiss: () => { actions.push('dismiss') },
      t,
    }))
  })

  const text = JSON.stringify(tree.toJSON())
  assert.match(text, /已自动清理 2 个新建文件/)
  assert.match(text, /还有 1 个新建文件未清理/)
  assert.match(text, /left\.png/)
  assert.match(text, /另有 1 个文件被非文件工具改动/)
  assert.match(text, /edited\.txt/)

  const buttons = tree.root.findAllByType('button')
  assert.equal(buttons.length, 3, 'cleanup + undo + close (no replace for a filled draft)')
  act(() => { buttons[0].props.onClick() })
  act(() => { buttons[1].props.onClick() })
  act(() => { buttons[2].props.onClick() })
  assert.deepEqual(actions, ['purge', 'undo', 'dismiss'])

  act(() => { tree.unmount() })
})

test('MESSAGE_RECALL_STYLES uses only theme tokens with no hardcoded hex/rgb colors', () => {
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(MESSAGE_RECALL_STYLES), false)
  assert.equal(/\brgba?\s*\(/.test(MESSAGE_RECALL_STYLES), false)
  assert.equal(/--dsw-alias-bg-overlay/.test(MESSAGE_RECALL_STYLES), false)
  assert.match(MESSAGE_RECALL_STYLES, /--dsw-specific-input-major/)
  assert.match(MESSAGE_RECALL_STYLES, /--dsw-alias-tooltip-bg/)
  assert.match(MESSAGE_RECALL_STYLES, /--dsw-alias-state-business-primary/)
  assert.match(MESSAGE_RECALL_STYLES, /--dsw-alias-label-primary/)
  assert.match(MESSAGE_RECALL_STYLES, /\.dsh-mr-overlay\s*\{[^}]*align-items:\s*flex-end/)
  // Beautified toast: enter animation + progress strip styles exist.
  assert.match(MESSAGE_RECALL_STYLES, /\.dsh-mr-toast-progress\s*\{/)
  assert.match(MESSAGE_RECALL_STYLES, /@keyframes dsh-mr-toast-in/)
  // No hardcoded cubic-bezier ids left in the literal (the EASE constant is interpolated).
  assert.equal(MESSAGE_RECALL_STYLES.includes('${EASE}'), false)
})

test('SIDEBAR_ACTIVITY_BAR_STYLES paints the 46px icon column over the sidebar root', () => {
  const css = SIDEBAR_ACTIVITY_BAR_STYLES
  // The shell root becomes the positioning context for the column.
  assert.match(css, /\[data-ctb-sb-wide\]\s*\{[^}]*position:\s*relative;/s)
  // The icon column spans the whole sidebar, so the scroll region must stop
  // being the navigation's containing block: both the host's position and the
  // container-type that independently qualifies it have to go.
  assert.match(
    css,
    /\[data-ctb-sb-region\]\s*\{[^}]*position:\s*static;[^}]*container-type:\s*normal;[^}]*padding-inline-start:\s*46px;/s,
  )
  // The region's bottom fade goes with the released containing block.
  assert.match(css, /\[data-ctb-sb-region\] > span\[aria-hidden='true'\]\s*\{[^}]*display:\s*none;/s)
  // Navigation is lifted into the column, flush with the toggle and the account
  // button, and keeps its own scrolling.
  assert.match(
    css,
    /\[data-sidebar-scrollport\] > nav\s*\{[^}]*position:\s*absolute;[^}]*inset-block:\s*0;[^}]*inset-inline-start:\s*3px;[^}]*width:\s*40px;[^}]*flex-direction:\s*column;[^}]*overflow-y:\s*auto;[^}]*overscroll-behavior:\s*contain;[^}]*scrollbar-width:\s*none;/s,
  )
  // The head clears the toggle (8 + 36) and the New Session row so the panel
  // navigation starts at y=128 in both sidebar states.
  assert.match(css, /\[data-sidebar-scrollport\] > nav\s*\{[^}]*padding:\s*88px 0 48px;/s)
  // Both the strip and the nav paint the sidebar fill, so the two columns read
  // as one surface separated by a single opaque 1px rule.
  assert.match(css, /--dsh-mr-activity-bar-fill:\s*var\(--dsw-specific-sidebar-fill\)/s)
  assert.match(css, /\[data-sidebar-scrollport\] > nav\s*\{[^}]*background:\s*var\(--dsh-mr-activity-bar-fill\);/s)
  assert.match(
    css,
    /\[data-ctb-sb-wide\]\s*::before\s*\{[^}]*box-sizing:\s*border-box;[^}]*width:\s*46px;[^}]*background:\s*var\(--dsh-mr-activity-bar-fill\);/s,
  )
  // The divider sits at 45px, the last pixel INSIDE the band, so the centre
  // column's surfaces cannot paint over its lower half.
  assert.match(
    css,
    /\[data-ctb-sb-wide\]\s*::after\s*\{[^}]*inset-inline-start:\s*45px;[^}]*width:\s*1px;[^}]*background:\s*var\(--dsw-alias-border-l3\);/s,
  )
  assert.match(css, /\[data-ctb-sb-rail\]::after\s*\{[^}]*inset-inline-start:\s*45px;[^}]*width:\s*1px;/s)
  // Every icon is centred inside the band: 3px for the 40px boxes, 5px for the
  // 36px toggle, so toggling cannot shift the column.
  assert.match(css, /\[data-ctb-sb-foot\]\s*\{[^}]*inset-inline-start:\s*3px;/s)
  assert.match(css, /\[data-ctb-sb-logo\][^{]* > button\[data-sidebar-toggle\]\s*\{[^}]*inset-inline-start:\s*5px;/s)
  assert.match(css, /\[data-ctb-sb-new\]\s*\{[^}]*inset-inline-start:\s*3px;/s)
  assert.match(css, /\[data-ctb-sb-return\]\[data-ctb-sb\]\s*\{[^}]*inset-inline-start:\s*3px;/s)
})

test('SIDEBAR_ACTIVITY_BAR_STYLES pins one button, icon and paint contract in every state', () => {
  const css = SIDEBAR_ACTIVITY_BAR_STYLES
  const contract = /\{[^}]*box-sizing:\s*border-box\s*!important;[^}]*width:\s*36px\s*!important;[^}]*height:\s*36px\s*!important;[^}]*padding:\s*0\s*!important;[^}]*color:\s*var\(--dsw-alias-label-primary\)\s*!important;[^}]*transform:\s*none\s*!important;/s
  assert.match(css, contract, 'one rule fixes geometry and ink for every activity-bar button')
  // One optical glyph size in both states: the host changes 16px to 18px.
  assert.match(css, /\{[^}]*width:\s*18px !important;[^}]*height:\s*18px !important;/s)
  assert.match(css, /-webkit-mask-size:\s*18px 18px !important;[^}]*mask-size:\s*18px 18px !important;/s)
  // Hover, focus, disabled and expanded states come from one :is() list per
  // state instead of one long selector per button.
  assert.match(css, /:is\(:hover, :active\):not\(:disabled\):not\(\[aria-disabled="true"\]\)[^{]*\{[^}]*background-color:\s*var\(--dsw-alias-interactive-bg-hover\)\s*!important;/s)
  assert.match(css, /:is\(:disabled, \[aria-disabled='true'\]\)\s*\{[^}]*opacity:\s*0\.48/s)
  // Account labels are hidden and the launcher is centred at a fixed 36px.
  assert.match(css, /:is\(button\[aria-haspopup='menu'\], button\[aria-haspopup='dialog'\], button\.bt-settings-trigger\) > :not\(:first-child\)\s*\{[^}]*display:\s*none\s*!important;/s)
  assert.match(css, /div:has\(button\[aria-haspopup\]\)\s*\{[^}]*flex:\s*0 0 36px\s*!important;[^}]*width:\s*36px\s*!important;[^}]*margin-inline:\s*auto\s*!important;/s,
    'the launcher wrapper is centred at a fixed 36px in both states')
  // Workspace list keeps its own scrolling next to the column.
  assert.match(
    css,
    /\[data-ctb-sb-scrollport\]\s*\{[^}]*grid-template-rows:\s*8px 0 2px minmax\(0,\s*1fr\);[^}]*container-type:\s*normal;[^}]*overflow-y:\s*clip;/s,
  )
  assert.match(css, /\[data-slot='sidebar\.workspaces'\] \[data-sidebar-list-area\]\s*\{[^}]*overflow-y:\s*auto;/s)
  // A sidebar toggle suppresses only the frame/root width transition.
  assert.match(
    css,
    /html\[data-windows-titlebar\]\[data-mr-sidebar-snap\] \[data-animating\]:not\(\[data-sidebar-drawer\]\)\s*\{[^}]*transition:\s*none\s*!important;/s,
  )
})

test('SIDEBAR_ACTIVITY_BAR_STYLES keeps a real 46px Windows rail after the collapse', () => {
  const css = SIDEBAR_ACTIVITY_BAR_STYLES
  assert.match(
    css,
    /html\[data-windows-titlebar\]\[data-ctb-agent\] \[data-sidebar-collapsed='true'\]:not\(\[data-sidebar-drawer\]\) > div\[data-ctb-sb-railcol\]\s*\{[^}]*width:\s*46px;[^}]*overflow:\s*visible;[^}]*var\(--dsw-specific-sidebar-fill\)/s,
  )
  // The centre clears the rail through the MainPanel wrapper, not a direct child.
  assert.match(css, /\[data-ctb-sb-railcenter\]\s*\{[^}]*margin-inline-start:\s*46px;/s)
  // The chat toggle and the real New Session button take the first two slots.
  assert.match(css, /\[data-ctb-sb-raillogo\]\s*\{[^}]*height:\s*44px;[^}]*padding:\s*8px 0 0;/s)
  assert.match(
    css,
    /\[data-ctb-sb-railnew\] > \[data-slot='sidebar\.session\.action'\] > button:first-child\s*\{[^}]*position:\s*absolute;[^}]*inset-block-start:\s*48px;[^}]*inset-inline-start:\s*5px;/s,
  )
  // The navigation keeps the remaining flow space and the foot is restored.
  assert.match(css, /\[data-ctb-sb-railregion\]\s*\{[^}]*order:\s*1;[^}]*flex:\s*1 1 auto;[^}]*margin-top:\s*44px;/s)
  assert.match(
    css,
    /\[data-ctb-sb-railregion\] > div > nav\s*\{[^}]*position:\s*static;[^}]*display:\s*flex;[^}]*flex:\s*1 1 auto;[^}]*gap:\s*4px;[^}]*width:\s*46px;[^}]*overflow-y:\s*auto;/s,
  )
  assert.match(
    css,
    /\[data-ctb-sb-railfoot\]\s*\{[^}]*position:\s*absolute;[^}]*bottom:\s*8px;[^}]*display:\s*flex;[^}]*width:\s*46px;/s,
  )
})

test('the activity bar matches on markers instead of structural :has()', () => {
  const css = SIDEBAR_ACTIVITY_BAR_STYLES
  // Every anchor the marker module maintains must be referenced by the sheet...
  for (const mark of Object.values(MARKS)) {
    assert.ok(css.includes('[' + mark + ']'), 'stylesheet never uses ' + mark)
  }
  // ...and the document-wide guard plus the structural chains are gone. One
  // :has() survives on purpose: the account launcher wrapper, a single selector
  // that is not an ancestor of every rule.
  assert.equal(css.includes('.bt-title-toggle, .bt-leftcol'), false, 'the DS Bot :has() guard must not return')
  // Count code only: the rationale comments above are allowed to name it. Every
  // surviving occurrence must be the account launcher's own wrapper.
  const code = css.replace(/\/\*[\s\S]*?\*\//g, '')
  const remaining = [...code.matchAll(/:has\([^()]*\)/g)].map(match => match[0])
  assert.ok(remaining.length > 0)
  for (const selector of remaining) {
    assert.equal(selector, ':has(button[aria-haspopup])', 'only the account launcher may use :has()')
  }
  // No rule may be left unscoped: a global selector here would be re-matched on
  // every mutation in the conversation.
  const guards = [
    'data-ctb-', '[data-sidebar-toggle]', "[data-sidebar-collapsed='true']", '[data-mr-sidebar-snap]',
    '[data-chat-toolbox-dock-host]', '[data-sidebar-scrollport]', "[data-slot='sidebar", '[data-windows-titlebar]',
    '[data-chat-toolbox-status-dock]', '[data-chat-toolbox-update-active]', '[data-side][data-mr-session-tip]',
    '@media', '@keyframes',
  ]
  const blockRules = css
    .split('\n')
    .filter(line => /^\S/.test(line) && line.trim().endsWith('{') && !line.startsWith('/*') && !line.startsWith('@') && !/^(from|to|\d+%)\b/.test(line.trim()))
  assert.ok(blockRules.length >= 12)
  for (const line of blockRules) {
    assert.ok(guards.some(guard => line.includes(guard)), `unscoped activity-bar rule: ${line}`)
    assert.equal(/\.(scrollRegion|scrollFade|scrollArea|root|panelList|registry)\b/.test(line), false,
      `host CSS-module class selector cannot match: ${line}`)
    assert.equal(/\.dsw-/.test(line), false, `host primitive class selector is not a supported contract: ${line}`)
  }
})

test('the activity bar stays inert in DS Bot mode and styles the Classic Agent return action', () => {
  const css = SIDEBAR_ACTIVITY_BAR_STYLES
  // The marker module keeps html[data-ctb-agent] off while a DS Bot shell is
  // mounted, which is what makes every activity-bar rule inert there.
  assert.match(css, /html\[data-ctb-agent\] \[data-slot='sidebar'\] > div\[data-ctb-sb-wide\]/)
  assert.match(css, /\[data-ctb-sb-hasreturn\] > div\[data-ctb-sb-new\]/)
  assert.match(css, /\[data-ctb-sb-rail\]\[data-ctb-sb-hasreturn\] > div\[data-ctb-sb-railnew\]/)
  assert.match(css, /button\.bt-return/)
  assert.match(css, /> \.bt-return-name,[\s\S]*?> \.bt-return-swap\s*\{\s*display:\s*none;/s)
  assert.match(css, /> \.bt-mark\s*\{[^}]*width:\s*18px !important;[^}]*height:\s*18px !important;/s)
})



function guardDocument(t) {
  const handlers = new Map()
  for (const key of ['document', 'window', 'MutationObserver']) {
    const previous = globalThis[key]
    t.after(() => {
      if (previous === undefined) delete globalThis[key]
      else globalThis[key] = previous
    })
  }
  globalThis.document = {
    addEventListener(type, fn, capture) {
      assert.equal(capture, true)
      handlers.set(type, fn)
    },
    removeEventListener(type, fn, capture) {
      assert.equal(capture, true)
      assert.equal(handlers.get(type), fn)
      handlers.delete(type)
    },
  }
  return { handlers, fire: (type, target, relatedTarget) => handlers.get(type)({ type, target, relatedTarget }) }
}

function makeButton(label, inBar = true) {
  const attrs = new Map([['aria-label', label]])
  return {
    nodeType: 1, isConnected: true, closest() { return this }, matches: () => inBar,
    contains(node) { return node === this || node.parentElement === this },
    hasAttribute: name => attrs.has(name), getAttribute: name => attrs.get(name) ?? null,
    setAttribute: (name, value) => attrs.set(name, value), removeAttribute: name => attrs.delete(name),
  }
}

test('mountActivityBarTitles mirrors aria-label to native title on hover and cleans up', t => {
  const { handlers, fire } = guardDocument(t)
  const button = makeButton('插件')
  const other = makeButton('Tasks')
  const outside = makeButton('Chat', false)
  const dispose = mountActivityBarTitles()
  fire('pointerover', { parentElement: button })
  assert.equal(button.getAttribute('title'), '插件')
  fire('pointerout', button, { nodeType: 1, parentElement: button })
  assert.equal(button.getAttribute('title'), '插件', 'moving between child nodes keeps the hint')
  fire('focusin', button)
  fire('pointerout', button, outside)
  fire('pointerover', outside)
  assert.equal(outside.hasAttribute('title'), false)
  assert.equal(button.getAttribute('title'), '插件', 'keyboard focus still owns the hint')
  other.setAttribute('title', 'Host title')
  fire('pointerover', other)
  assert.equal(other.getAttribute('title'), 'Host title')
  fire('pointerout', other)
  button.setAttribute('title', 'Updated by Host')
  fire('focusout', button)
  assert.equal(button.getAttribute('title'), 'Updated by Host')
  other.removeAttribute('title')
  button.removeAttribute('title')
  fire('pointerover', button)
  fire('focusin', other)
  fire('pointerover', { parentElement: button })
  assert.equal(other.getAttribute('title'), 'Tasks', 'moving within the previous button keeps the new focus')
  button.isConnected = false
  fire('focusout', other)
  assert.equal(button.hasAttribute('title'), false, 'a detached button cannot take back the title')
  fire('focusin', other)
  assert.equal(other.getAttribute('title'), 'Tasks')
  dispose()
  assert.equal(other.hasAttribute('title'), false)
  assert.equal(handlers.size, 0)
})

test('mountPinnedNavWheelGuard stops propagation only while overflowing nav has scroll room', () => {
  const restore = captureGlobals('window')
  let registered = null
  let removed = false
  globalThis.window = {
    addEventListener(type, fn, opts) {
      assert.equal(type, 'wheel')
      assert.deepEqual(opts, { capture: true, passive: true })
      registered = fn
    },
    removeEventListener(type, fn, opts) {
      assert.equal(type, 'wheel')
      assert.equal(fn, registered)
      assert.deepEqual(opts, { capture: true })
      removed = true
    },
  }
  try {
    const dispose = mountPinnedNavWheelGuard()
    assert.equal(typeof registered, 'function')

    const dispatch = (nav, deltaY, extra = {}) => {
      let stopped = false
      const target = {
        closest(selector) {
          assert.ok(selector.includes('[data-sidebar-scrollport] > nav'))
          assert.ok(selector.includes("[data-sidebar-collapsed='true']"))
          return nav
        },
      }
      registered({
        deltaX: 0,
        deltaY,
        ctrlKey: false,
        defaultPrevented: false,
        target,
        stopPropagation() { stopped = true },
        ...extra,
      })
      return stopped
    }

    // Normal non-overflowing nav: passes through to scroll-handoff so workspace list scrolls.
    assert.equal(dispatch({ scrollHeight: 176, clientHeight: 176, scrollTop: 0 }, 40), false)
    // Overflowing nav with room downward: stops propagation so nav scrolls natively.
    assert.equal(dispatch({ scrollHeight: 300, clientHeight: 140, scrollTop: 0 }, 40), true)
    // Overflowing nav at bottom scrolling further down: yields to workspace list.
    assert.equal(dispatch({ scrollHeight: 300, clientHeight: 140, scrollTop: 160 }, 40), false)
    // Overflowing nav scrolled down, now scrolling up: scrolls nav back up.
    assert.equal(dispatch({ scrollHeight: 300, clientHeight: 140, scrollTop: 50 }, -40), true)
    // Text node target falls back to parentElement.
    let textStopped = false
    registered({
      deltaX: 0,
      deltaY: 40,
      ctrlKey: false,
      defaultPrevented: false,
      target: {
        parentElement: { closest: () => ({ scrollHeight: 300, clientHeight: 140, scrollTop: 10 }) },
      },
      stopPropagation() { textStopped = true },
    })
    assert.equal(textStopped, true)

    dispose()
    assert.equal(removed, true)
  } finally { restore() }
})

test('mountSidebarSnapGuard marks sidebar-collapse commits only and cleans up', () => {
  const restore = captureGlobals('document', 'MutationObserver')
  const attributes = new Map()
  let callback = null
  let options = null
  let disconnected = false
  globalThis.document = {
    body: {},
    documentElement: {
      setAttribute(name, value) { attributes.set(name, value) },
      removeAttribute(name) { attributes.delete(name) },
    },
  }
  globalThis.MutationObserver = class {
    constructor(handler) { callback = handler }
    observe(target, config) { options = config }
    disconnect() { disconnected = true }
  }
  try {
    const dispose = mountSidebarSnapGuard()
    assert.equal(typeof callback, 'function')
    assert.deepEqual(options, {
      attributes: true,
      subtree: true,
      attributeFilter: ['data-sidebar-collapsed'],
    })
    callback([{ type: 'attributes', attributeName: 'data-theme' }])
    assert.equal(attributes.has('data-mr-sidebar-snap'), false)
    callback([{ type: 'attributes', attributeName: 'data-sidebar-collapsed' }])
    assert.equal(attributes.get('data-mr-sidebar-snap'), '')
    dispose()
    assert.equal(attributes.has('data-mr-sidebar-snap'), false)
    assert.equal(disconnected, true)
  } finally { restore() }
})

test('settings action rows use a distinct class from message action rows', () => {
  // Both stylesheets are injected into the same document; sharing .dsh-mr-actions
  // made the settings row inherit a fixed height and the message row inherit wrap.
  assert.match(SETTINGS_STYLES, /\.dsh-mr-settings-actions\{[^}]*flex-wrap:wrap/)
  assert.equal(SETTINGS_STYLES.includes('.dsh-mr-actions{'), false)
  assert.match(MESSAGE_RECALL_STYLES, /\.dsh-mr-actions\s*\{[^}]*height:/)
})

test('mountStylesheet injects combined styles into document.head and cleans up on dispose', () => {
  const restore = captureGlobals('document')
  const appended = []
  let removed = false
  globalThis.document = {
    head: {
      appendChild(node) { appended.push(node) },
    },
    createElement(tag) {
      assert.equal(tag, 'style')
      const attrs = new Map()
      return {
        textContent: '',
        setAttribute(k, v) { attrs.set(k, v) },
        getAttribute(k) { return attrs.get(k) },
        remove() { removed = true },
      }
    },
  }
  try {
    const dispose = mountStylesheet()
    assert.equal(appended.length, 1)
    assert.equal(appended[0].getAttribute('data-dsh-message-recall-styles'), '')
    assert.equal(
      appended[0].textContent.includes(SIDEBAR_ACTIVITY_BAR_STYLES),
      false,
      'the activity-bar CSS is toggled separately so turning the setting off restores the host sidebar',
    )
    assert.ok(appended[0].textContent.includes(MESSAGE_RECALL_STYLES))
    assert.ok(appended[0].textContent.includes('.dsh-pe-button{'))
    assert.equal(appended[0].textContent.split('.dsh-pe-settings-page{').length, 2)
    assert.equal(removed, false)
    dispose()
    assert.equal(removed, true)
  } finally { restore() }
})

test('session tips ignore chat output, clamp to the right edge and release all listeners', t => {
  const { handlers, fire } = guardDocument(t)
  let notify, resize, scans = 0
  const button = makeButton('Import')
  button.getBoundingClientRect = () => ({ left: 260, top: 100, bottom: 136 })
  const tip = {
    ...makeButton(''), textContent: ' Import ', offsetWidth: 100, offsetHeight: 32,
    style: { setProperty(key, value) { this[key] = value }, removeProperty(key) { delete this[key] } },
  }
  document.body = { querySelectorAll() { scans++; return [tip] } }
  document.documentElement = {}
  globalThis.window = {
    innerWidth: 300, innerHeight: 200,
    addEventListener(type, fn) { assert.equal(type, 'resize'); resize = fn },
    removeEventListener(type, fn) { assert.equal(fn, resize); resize = null },
  }
  globalThis.MutationObserver = class {
    constructor(fn) { notify = fn }
    observe(target) { assert.ok(target === document.body || target === document.documentElement) }
    disconnect() { notify = null }
  }
  const dispose = mountFootActionTooltipPlacement()
  for (const type of ['pointerover', 'focusin', 'pointerout', 'focusout']) assert.ok(handlers.has(type))
  fire('focusin', button)
  assert.equal(tip.style['--dsh-mr-tip-inset'], 'auto auto 106px 188px')
  notify([{ target: {}, addedNodes: [{}], removedNodes: [] }])
  assert.equal(scans, 1, 'the initial text fallback is the only full scan')
  window.innerWidth = 400
  resize()
  assert.equal(tip.style['--dsh-mr-tip-inset'], 'auto auto 106px 260px')
  button.isConnected = false
  notify([])
  assert.equal(tip.hasAttribute('data-mr-session-tip'), false)
  assert.equal(tip.style['--dsh-mr-tip-inset'], undefined)
  assert.equal(notify, null)
  assert.equal(resize, null)
  dispose()
  assert.equal(handlers.size, 0)
})

test('settings page exposes the tool toggles and saves them in one pass', async () => {
  const calls = []
  const store = createStore({ value: {}, status: 'ready', writable: true })
  const form = {
    getSnapshot: store.getSnapshot,
    subscribe: store.subscribe,
    async mutate(ops) {
      calls.push(ops)
      return true
    },
  }

  let tree
  await act(async () => {
    tree = renderer.create(React.createElement(RetentionSettingsPage, {
      form,
      t: createTranslator(settingsZh),
    }))
  })

  const bar = tree.root.find(el => el.props.id === 'dsh-mr-sidebarActivityBar')
  assert.equal(bar.props.type, 'checkbox')
  assert.equal(bar.props.checked, true, 'the activity bar is on by default')

  const slash = tree.root.find(el => el.props.id === 'dsh-mr-slashMenuZh')
  assert.equal(slash.props.type, 'checkbox')
  assert.equal(slash.props.checked, true, 'the slash-menu tool is on by default')

  await act(async () => { bar.props.onChange({ target: { checked: false } }) })
  const save = tree.root.findAllByType('button').find(b => b.props.children === settingsZh.save)
  assert.equal(save.props.disabled, false)
  await act(async () => { save.props.onClick() })

  assert.equal(calls.length, 1, 'one save should write every tool setting')
  assert.deepEqual(
    calls[0].find(op => op.path[0] === 'sidebarActivityBar'),
    { op: 'set', path: ['sidebarActivityBar'], value: false },
  )
  assert.deepEqual(
    calls[0].find(op => op.path[0] === 'slashMenuZh'),
    { op: 'set', path: ['slashMenuZh'], value: true },
  )
  assert.ok(calls[0].some(op => op.path[0] === 'maxMessages'), 'retention fields save in the same pass')

  tree.unmount()
})

test('settings scan counts untranslated rows and translate saves them to the dictionary', async () => {
  const store = createStore({ value: {}, status: 'ready', writable: true })
  const form = { getSnapshot: store.getSnapshot, subscribe: store.subscribe, async mutate() { return true } }
  const savedEntries = []
  const slashTools = {
    sessionId: () => 's-1',
    scan: async () => ({ ok: true, value: { rows: [
      { source: 'command', name: 'bots', description: 'Open the Bots panel' },
      { source: 'skill', name: 'office', description: 'Create or edit Office files' },
    ] } }),
    translate: async items => ({ ok: true, value: { translations: items.map(i => ({ source: i.source, name: i.name, zh: `译:${i.name}` })) } }),
    save: async entries => { savedEntries.push(entries); return { ok: true, value: { overrides: entries } } },
  }

  let tree
  await act(async () => {
    tree = renderer.create(React.createElement(RetentionSettingsPage, { form, t: createTranslator(settingsZh), slashTools }))
  })
  const buttonByLabel = label => tree.root.findAllByType('button').find(b => b.props.children === label)

  const scan = buttonByLabel(settingsZh.slashScan)
  assert.ok(scan, 'scan button present')
  assert.equal(buttonByLabel(settingsZh.slashTranslate).props.disabled, true, 'translate disabled before scan')
  await act(async () => { scan.props.onClick() })
  assert.ok(tree.root.findAllByType('div').some(d => String(d.props.children).includes('扫描到 2 行，其中 1 行未翻译')))

  const translate = buttonByLabel(settingsZh.slashTranslate)
  assert.equal(translate.props.disabled, false, 'translate enabled after scan finds pending rows')
  await act(async () => { translate.props.onClick() })
  assert.deepEqual(savedEntries, [{ 'command:bots': '译:bots' }])

  tree.unmount()
})

test('settings page splits the controls into three tabs without unmounting any of them', async () => {
  const store = createStore({ value: {}, status: 'ready', writable: true })
  const form = { getSnapshot: store.getSnapshot, subscribe: store.subscribe, async mutate() { return true } }
  let tree
  await act(async () => {
    tree = renderer.create(React.createElement(RetentionSettingsPage, { form, t: createTranslator(settingsZh) }))
  })
  try {
    const tabs = () => tree.root.findAll(node => node.props.role === 'tab')
    const panels = () => tree.root.findAll(node => node.props.role === 'tabpanel')
    const control = id => tree.root.find(node => node.props.id === id)

    assert.equal(tabs().length, 3)
    assert.equal(panels().length, 3)
    assert.deepEqual(tabs().map(tab => tab.props.id), ['dsh-mr-tab-tools', 'dsh-mr-tab-data', 'dsh-mr-tab-cleanup'])
    assert.deepEqual(panels().map(panel => panel.props.id), ['dsh-mr-panel-tools', 'dsh-mr-panel-data', 'dsh-mr-panel-cleanup'])
    assert.equal(tabs()[0].props['aria-selected'], true)
    assert.equal(tabs()[0].props.tabIndex, 0)
    assert.equal(tabs()[1].props.tabIndex, -1)
    assert.equal(panels()[0].props.hidden, false)
    assert.equal(panels()[1].props.hidden, true)

    // Every persisted control stays mounted in every tab; only the panel is hidden.
    const ids = [
      'dsh-mr-sidebarActivityBar', 'dsh-mr-slashMenuZh', 'dsh-mr-chatZh',
      'dsh-mr-chatZhMode-bilingual', 'dsh-mr-chatZhMode-zh', 'dsh-mr-chatZhTarget',
      'dsh-mr-maxMessages', 'dsh-mr-maxRedo', 'dsh-mr-maxAgeDays',
      'dsh-mr-pruneOnLimit', 'dsh-mr-pruneOnStartup', 'dsh-mr-pruneIntervalMinutes',
      'dsh-mr-persist',
    ]
    const assertMounted = () => {
      for (const id of ids) assert.equal(tree.root.findAll(node => node.props.id === id).length, 1, `${id} is mounted once`)
    }
    assertMounted()
    assert.equal(control('dsh-mr-sidebarActivityBar').props.type, 'checkbox')
    assert.equal(control('dsh-mr-slashMenuZh').props.type, 'checkbox')
    assert.equal(control('dsh-mr-chatZh').props.type, 'checkbox')
    assert.equal(control('dsh-mr-pruneOnLimit').props.type, 'checkbox')
    assert.equal(control('dsh-mr-pruneOnStartup').props.type, 'checkbox')
    assert.equal(control('dsh-mr-persist').props.type, 'checkbox')
    assert.equal(control('dsh-mr-chatZhMode-bilingual').props.type, 'radio')
    assert.equal(control('dsh-mr-chatZhMode-zh').props.name, 'dsh-mr-chatZhMode')
    assert.equal(control('dsh-mr-maxMessages').props.type, 'number')
    assert.equal(control('dsh-mr-maxRedo').props.type, 'number')
    assert.equal(control('dsh-mr-maxAgeDays').props.type, 'number')
    assert.equal(control('dsh-mr-pruneIntervalMinutes').props.type, 'number')
    assert.equal(control('dsh-mr-chatZhTarget').props.type, 'text')

    await act(async () => { tabs()[1].props.onClick() })
    assert.equal(tabs()[1].props['aria-selected'], true)
    assert.equal(panels()[1].props.hidden, false)
    assert.equal(panels()[0].props.hidden, true)
    assertMounted()

    await act(async () => { tabs()[1].props.onKeyDown({ key: 'End', preventDefault() {} }) })
    assert.equal(tabs()[2].props['aria-selected'], true)
    assert.equal(panels()[2].props.hidden, false)
    assertMounted()

    await act(async () => { tabs()[2].props.onKeyDown({ key: 'ArrowRight', preventDefault() {} }) })
    assert.equal(tabs()[0].props['aria-selected'], true, 'arrow navigation wraps')
    await act(async () => { tabs()[0].props.onKeyDown({ key: 'ArrowLeft', preventDefault() {} }) })
    assert.equal(tabs()[2].props['aria-selected'], true, 'arrow navigation wraps backwards')
    await act(async () => { tabs()[2].props.onKeyDown({ key: 'Home', preventDefault() {} }) })
    assert.equal(tabs()[0].props['aria-selected'], true)
    assertMounted()
  } finally {
    tree.unmount()
  }
})

test('settings page saves the nine page keys and restores their defaults without touching chat Chinese', async () => {
  const calls = []
  const store = createStore({ value: {}, status: 'ready', writable: true })
  const form = {
    getSnapshot: store.getSnapshot,
    subscribe: store.subscribe,
    async mutate(ops) { calls.push(ops); return true },
  }
  let tree
  await act(async () => {
    tree = renderer.create(React.createElement(RetentionSettingsPage, { form, t: createTranslator(settingsZh) }))
  })
  try {
    const control = id => tree.root.find(node => node.props.id === id)
    const change = async (id, event) => { await act(async () => { control(id).props.onChange(event) }) }

    await change('dsh-mr-maxMessages', { target: { value: '250' } })
    await change('dsh-mr-maxRedo', { target: { value: '30' } })
    await change('dsh-mr-maxAgeDays', { target: { value: '7' } })
    await change('dsh-mr-pruneIntervalMinutes', { target: { value: '60' } })
    await change('dsh-mr-pruneOnLimit', { target: { checked: false } })
    await change('dsh-mr-pruneOnStartup', { target: { checked: false } })
    await change('dsh-mr-persist', { target: { checked: false } })
    await change('dsh-mr-sidebarActivityBar', { target: { checked: false } })
    await change('dsh-mr-slashMenuZh', { target: { checked: false } })

    const save = tree.root.findAllByType('button').find(button => button.props.children === settingsZh.save)
    assert.equal(save.props.disabled, false)
    await act(async () => { await save.props.onClick() })

    assert.equal(calls.length, 1)
    assert.deepEqual(calls[0], [
      { op: 'set', path: ['maxMessages'], value: 250 },
      { op: 'set', path: ['maxRedo'], value: 30 },
      { op: 'set', path: ['maxAgeDays'], value: 7 },
      { op: 'set', path: ['pruneIntervalMinutes'], value: 60 },
      { op: 'set', path: ['pruneOnLimit'], value: false },
      { op: 'set', path: ['pruneOnStartup'], value: false },
      { op: 'set', path: ['persist'], value: false },
      { op: 'set', path: ['sidebarActivityBar'], value: false },
      { op: 'set', path: ['slashMenuZh'], value: false },
    ])
    assert.equal(calls[0].some(op => String(op.path[0]).startsWith('chatZh')), false, 'the card keeps its own save scope')

    const reset = tree.root.findAllByType('button').find(button => button.props.children === settingsZh.reset)
    await act(async () => { await reset.props.onClick() })
    assert.equal(calls.length, 2)
    assert.deepEqual(calls[1], [
      { op: 'set', path: ['maxMessages'], value: RETENTION_DEFAULTS.maxMessages },
      { op: 'set', path: ['maxRedo'], value: RETENTION_DEFAULTS.maxRedo },
      { op: 'set', path: ['maxAgeDays'], value: RETENTION_DEFAULTS.maxAgeDays },
      { op: 'set', path: ['pruneIntervalMinutes'], value: RETENTION_DEFAULTS.pruneIntervalMinutes },
      { op: 'set', path: ['pruneOnLimit'], value: RETENTION_DEFAULTS.pruneOnLimit },
      { op: 'set', path: ['pruneOnStartup'], value: RETENTION_DEFAULTS.pruneOnStartup },
      { op: 'set', path: ['persist'], value: RETENTION_DEFAULTS.persist },
      { op: 'set', path: ['sidebarActivityBar'], value: true },
      { op: 'set', path: ['slashMenuZh'], value: true },
    ])
  } finally {
    tree.unmount()
  }
})

// --- sidebar launcher context menu ---------------------------------------------

/** Minimal element double: just enough tree walking for the launcher lookup. */
class FakeElement {
  constructor(tag, attrs = {}) {
    this.tag = tag
    this.attrs = attrs
    this.children = []
    this.parentElement = null
    this.isConnected = true
    this.clicks = 0
  }

  append(child) {
    child.parentElement = this
    this.children.push(child)
    return child
  }

  getAttribute(name) {
    return this.attrs[name] ?? null
  }

  hasAttribute(name) {
    return name in this.attrs
  }

  matches(selector) {
    if (selector === 'button[aria-label]') return this.tag === 'button' && this.getAttribute('aria-label') !== null
    if (selector === 'button') return this.tag === 'button'
    if (selector === 'nav') return this.tag === 'nav'
    if (selector === "[data-slot='sidebar']") return this.attrs['data-slot'] === 'sidebar'
    return false
  }

  closest(selector) {
    let node = this
    while (node) {
      if (node.matches(selector)) return node
      node = node.parentElement
    }
    return null
  }

  descendants(tag) {
    const found = []
    for (const child of this.children) {
      if (child.tag === tag) found.push(child)
      found.push(...child.descendants(tag))
    }
    return found
  }

  querySelectorAll(selector) {
    if (selector === 'button') return this.descendants('button')
    if (selector === 'button[aria-label]') {
      return this.descendants('button').filter(button => button.getAttribute('aria-label') !== null)
    }
    return []
  }

  querySelector(selector) {
    return this.querySelectorAll(selector)[0] ?? null
  }

  getBoundingClientRect() {
    return { left: 12, bottom: 60 }
  }

  click() {
    this.clicks += 1
  }
}

/** One sidebar with a Bots launcher (row + pin control) and the "更多" anchor. */
function createSidebarFixture({ inSidebar = true } = {}) {
  const outer = inSidebar ? new FakeElement('div', { 'data-slot': 'sidebar' }) : new FakeElement('div')
  // The host mounts the panel nav directly inside the expanded scroll region.
  const scrollport = outer.append(new FakeElement('div', inSidebar ? { 'data-sidebar-scrollport': '' } : {}))
  const nav = scrollport.append(new FakeElement('nav'))
  const row = nav.append(new FakeElement('div'))
  const rowButton = row.append(new FakeElement('span')).append(new FakeElement('button', { 'aria-label': 'Bots' }))
  const pinButton = row.append(new FakeElement('span'))
    .append(new FakeElement('button', { 'aria-label': '从侧边栏取消固定Bots' }))
  const moreRow = nav.append(new FakeElement('div'))
  const moreButton = moreRow.append(new FakeElement('button', { 'aria-label': '更多', 'aria-haspopup': 'menu' }))
  // A session tree further down the same sidebar: its own nav, rows with actions.
  const region = outer.append(new FakeElement('div'))
  const sessionNav = region.append(new FakeElement('nav'))
  const sessionRow = sessionNav.append(new FakeElement('div'))
  const sessionButton = sessionRow.append(new FakeElement('button', { 'aria-label': '修复登录重试' }))
  const sessionAction = sessionRow.append(new FakeElement('button', { 'aria-label': '会话操作' }))
  return { outer, scrollport, nav, row, rowButton, pinButton, moreRow, moreButton, sessionNav, sessionRow, sessionButton, sessionAction }
}

test('panelMenuTargetOf recognises only unpinnable launcher rows inside the sidebar', () => {
  const { row, rowButton, pinButton, moreButton, sessionButton } = createSidebarFixture()
  assert.equal(panelRowOf(rowButton), row)
  assert.equal(unpinControlOf(row), pinButton)
  const target = panelMenuTargetOf(rowButton)
  assert.equal(target.label, 'Bots')
  assert.equal(target.row, row)
  assert.equal(target.nav, row.parentElement)
  // The "更多" anchor renders one menu button and offers nothing to unpin.
  assert.equal(panelRowOf(moreButton), moreButton.parentElement)
  assert.equal(unpinControlOf(moreButton.parentElement), null)
  assert.equal(panelMenuTargetOf(moreButton), null)
  // The session tree lives in the same sidebar but outside the panel nav.
  assert.equal(panelRowOf(sessionButton), null)
  assert.equal(panelMenuTargetOf(sessionButton), null)
  // A nav outside the sidebar (session list) is not a launcher list.
  const outside = createSidebarFixture({ inSidebar: false })
  assert.equal(panelRowOf(outside.rowButton), null)
  assert.equal(panelMenuTargetOf(outside.rowButton), null)
})

test('mountPanelContextMenu opens the shared menu on right click and unpins through the host control', () => {
  const restore = captureGlobals('document')
  const handlers = new Map()
  globalThis.document = {
    addEventListener(type, fn, capture) {
      assert.equal(capture, true)
      handlers.set(type, fn)
    },
    removeEventListener(type, fn, capture) {
      assert.equal(capture, true)
      assert.equal(handlers.get(type), fn)
      handlers.delete(type)
    },
  }
  try {
    const opened = []
    let contribution = null
    let unregistered = false
    const contextMenus = {
      register(input) {
        contribution = input
        return () => { unregistered = true }
      },
      open(target, point) { opened.push({ target, point }) },
    }
    const { rowButton, pinButton, moreButton } = createSidebarFixture()
    const dispose = mountPanelContextMenu({ contextMenus, t: createTranslator(zh) })
    assert.ok(handlers.has('contextmenu') && handlers.has('keydown'))
    assert.equal(contribution.target, PANEL_MENU_KIND)

    const event = () => {
      const state = { prevented: false, stopped: false }
      return {
        state,
        target: rowButton,
        button: 2,
        clientX: 120,
        clientY: 240,
        defaultPrevented: false,
        preventDefault() { state.prevented = true },
        stopPropagation() { state.stopped = true },
      }
    }
    const right = event()
    handlers.get('contextmenu')(right)
    assert.deepEqual(right.state, { prevented: true, stopped: true })
    assert.equal(opened.length, 1)
    assert.equal(opened[0].target.kind, PANEL_MENU_KIND)
    assert.deepEqual(opened[0].point, { x: 120, y: 240 })
    assert.equal(opened[0].target.value.label, 'Bots')
    assert.equal(opened[0].target.value.row, rowButton.parentElement.parentElement)

    // The single item is the host's own unpin: it clicks that control.
    const actions = contribution.resolve(opened[0].target.value)
    assert.equal(actions.length, 1)
    assert.equal(actions[0].label, '取消固定')
    assert.deepEqual(actions[0].icon, { key: PANEL_UNPIN_ICON_KEY })
    actions[0].run()
    assert.equal(pinButton.clicks, 1)
    assert.equal(rowButton.clicks, 0, 'the launcher itself is never activated')

    // The "更多" anchor and unrelated targets keep the platform's own menu.
    const more = event()
    more.target = moreButton
    handlers.get('contextmenu')(more)
    assert.deepEqual(more.state, { prevented: false, stopped: false })
    assert.equal(opened.length, 1)

    dispose()
    assert.equal(handlers.size, 0)
    assert.equal(unregistered, true)
  } finally { restore() }
})

test('mountPanelContextMenu opens from the keyboard on a focused launcher', () => {
  const restore = captureGlobals('document')
  const handlers = new Map()
  globalThis.document = {
    addEventListener(type, fn) { handlers.set(type, fn) },
    removeEventListener(type) { handlers.delete(type) },
  }
  try {
    const opened = []
    const contextMenus = { register: () => () => {}, open(target, point) { opened.push({ target, point }) } }
    const { rowButton } = createSidebarFixture()
    const dispose = mountPanelContextMenu({ contextMenus, t: createTranslator(zh) })
    const key = { target: rowButton, key: 'ContextMenu', defaultPrevented: false, preventDefault() {}, stopPropagation() {} }
    handlers.get('keydown')(key)
    assert.equal(opened.length, 1)
    assert.deepEqual(opened[0].point, { x: 12, y: 60 }, 'keyboard menus anchor to the row, not a pointer')
    // Shift+F10 is the other platform gesture; plain keys are ignored.
    handlers.get('keydown')({ target: rowButton, key: 'F10', shiftKey: true, defaultPrevented: false, preventDefault() {}, stopPropagation() {} })
    assert.equal(opened.length, 2)
    handlers.get('keydown')({ target: rowButton, key: 'Enter', defaultPrevented: false, preventDefault() {}, stopPropagation() {} })
    assert.equal(opened.length, 2)
    dispose()
  } finally { restore() }
})

test('PanelUnpinIcon draws the filled pushpin the launcher row uses', () => {
  let tree
  act(() => { tree = renderer.create(React.createElement(PanelUnpinIcon, {})) })
  const svg = tree.root.findByType('svg')
  assert.equal(svg.props.viewBox, '0 0 16 16')
  assert.equal(svg.props.width, 16)
  assert.equal(svg.props.height, 16)
  assert.equal(svg.props.strokeWidth, 1, 'matches the host icon set regular weight')
  assert.equal(svg.props['aria-hidden'], 'true')
  const paths = tree.root.findAllByType('path')
  assert.equal(paths.length, 2)
  assert.equal(paths[0].props.fill, 'currentColor')
  assert.equal(paths[0].props.stroke, 'currentColor')
  assert.equal(paths[1].props.stroke, undefined, 'the needle is a plain fill')
  // Size stays caller-controlled, like the host's own icon components.
  act(() => { tree.update(React.createElement(PanelUnpinIcon, { size: 14 })) })
  assert.equal(tree.root.findByType('svg').props.width, 14)
  tree.unmount()
})

test('registerPanelMenuIcons occupies the keyed contextMenu.icon slot and withdraws', () => {
  const calls = []
  const slots = {
    inject(key, callback) {
      assert.equal(key, 'contextMenu.icon')
      const disposeIcon = callback()
      return () => { disposeIcon(); calls.push('inject-disposed') }
    },
    register(input, component) {
      calls.push({ input, component })
      return () => { calls.push('unregistered') }
    },
  }
  const dispose = registerPanelMenuIcons(slots)
  assert.deepEqual(calls[0].input, { name: 'contextMenu.icon', key: PANEL_UNPIN_ICON_KEY })
  assert.equal(calls[0].component, PanelUnpinIcon)
  dispose()
  assert.deepEqual(calls.slice(1), ['unregistered', 'inject-disposed'])
  // A Client without the slot service simply gets no icon registration.
  assert.equal(typeof registerPanelMenuIcons(undefined), 'function')
})

test('mountPanelContextMenu releases the shared popup width floor for its own menu only', () => {
  const restore = captureGlobals('document', 'MutationObserver')
  const attrs = new Set()
  const popup = {
    hasAttribute: name => attrs.has(name),
    setAttribute: (name) => { attrs.add(name) },
    removeAttribute: (name) => { attrs.delete(name) },
    matches: selector => selector === '[data-context-menu]',
    querySelector: () => null,
    nodeType: 1,
  }
  let appended = null
  let removed = false
  const style = { textContent: '', setAttribute() {}, remove() { removed = true } }
  const observed = []
  let disconnected = 0
  globalThis.document = {
    addEventListener() {},
    removeEventListener() {},
    body: {
      querySelectorAll(selector) {
        if (selector === '[data-context-menu]') return [popup]
        if (selector === `[${PANEL_MENU_ATTR}]`) return attrs.has(PANEL_MENU_ATTR) ? [popup] : []
        return []
      },
    },
    head: { appendChild: element => { appended = element } },
    createElement: () => style,
  }
  globalThis.MutationObserver = class {
    observe(target, options) { observed.push({ target, options }) }
    disconnect() { disconnected += 1 }
  }
  try {
    let state = null
    const listeners = new Set()
    const contextMenus = {
      register: () => () => {},
      open() {},
      active: {
        getSnapshot: () => state,
        subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
      },
    }
    const dispose = mountPanelContextMenu({ contextMenus, t: createTranslator(zh) })
    assert.equal(appended, style, 'scroll-popup styles are injected with the menu')
    assert.match(style.textContent, /min-width: 0 !important/, 'the popup floor is released')
    assert.ok(PANEL_MENU_STYLES.includes(PANEL_MENU_ATTR))

    // Another kind of context menu opening must not touch the shared popup.
    state = { kind: 'session', value: {} }
    for (const fn of [...listeners]) fn()
    assert.equal(attrs.has(PANEL_MENU_ATTR), false)
    assert.equal(observed.length, 0)

    // Our menu opening tags the popup so the CSS rule applies to it.
    state = { kind: PANEL_MENU_KIND, value: {} }
    for (const fn of [...listeners]) fn()
    assert.equal(attrs.has(PANEL_MENU_ATTR), true)
    assert.equal(observed.length, 1)
    assert.deepEqual(observed[0].options, { childList: true, subtree: true })

    // Dismissal clears the marker so the next host menu keeps its floor.
    state = null
    for (const fn of [...listeners]) fn()
    assert.equal(attrs.has(PANEL_MENU_ATTR), false)
    assert.ok(disconnected >= 1)

    dispose()
    assert.equal(removed, true, 'styles are withdrawn with the menu')
    assert.equal(listeners.size, 0)
  } finally { restore() }
})

// --- persisted launcher pins ----------------------------------------------------

function createPanelPinsFixture(labels = ['Bots']) {
  const seat = new FakeElement('div', { 'data-slot': 'sidebar' })
  const scrollport = seat.append(new FakeElement('div', { 'data-sidebar-scrollport': '' }))
  const nav = scrollport.append(new FakeElement('nav'))
  const rows = new Map()
  const addRow = (label) => {
    const row = nav.append(new FakeElement('div'))
    row.append(new FakeElement('span')).append(new FakeElement('button', { 'aria-label': label }))
    const pin = row.append(new FakeElement('span'))
      .append(new FakeElement('button', { 'aria-label': `从侧边栏取消固定${label}` }))
    rows.set(label, { row, pin })
    return rows.get(label)
  }
  for (const label of labels) addRow(label)
  const hide = (label) => {
    const entry = rows.get(label)
    if (!entry) return
    const index = nav.children.indexOf(entry.row)
    if (index >= 0) nav.children.splice(index, 1)
  }
  const show = (label) => (rows.has(label) ? nav.append(rows.get(label).row) : addRow(label))
  return { seat, scrollport, nav, rows, addRow, hide, show }
}

const PANEL_NAV_SELECTOR = "[data-slot='sidebar'] [data-sidebar-scrollport] > nav"

function installPanelPinsDocument(fixture) {
  const handlers = new Map()
  const previous = globalThis.document
  globalThis.document = {
    addEventListener(type, fn, capture) { assert.equal(capture, true); handlers.set(type, fn) },
    removeEventListener(type, fn) { assert.equal(handlers.get(type), fn); handlers.delete(type) },
    activeElement: null,
    body: {
      querySelector(selector) { return selector === PANEL_NAV_SELECTOR ? fixture.nav : null },
    },
  }
  return { handlers, restore() { if (previous === undefined) delete globalThis.document; else globalThis.document = previous } }
}

function createPinForm(initial) {
  const writes = []
  let value = { panelPins: [...initial] }
  return {
    writes,
    value: () => value,
    form: {
      getSnapshot: () => ({ status: 'ready', writable: true, value }),
      async mutate(ops) {
        writes.push(ops)
        for (const op of ops) {
          if (op.op === 'set' && op.path[0] === 'panelPins') value = { ...value, panelPins: [...op.value] }
        }
        return true
      },
    },
  }
}

test('panel pin list normalizes stored launcher names', () => {
  assert.deepEqual(panelPinList(undefined), [])
  assert.deepEqual(panelPinList('Bots'), [])
  assert.deepEqual(panelPinList(['Bots', '', 'Bots', 7, '插件市场']), ['Bots', '插件市场'])
  assert.equal(PANEL_PINS_FIELD, 'panelPins')
})

test('writePanelPins persists the hidden launcher names through the config form', async () => {
  const { writes, form, value } = createPinForm([])
  assert.deepEqual(await writePanelPins(form, ['Bots', 'Bots', '插件市场']), ['Bots', '插件市场'])
  const last = writes.at(-1)
  assert.deepEqual(last, [{ op: 'set', path: ['panelPins'], value: ['Bots', '插件市场'] }])
  assert.deepEqual(value().panelPins, ['Bots', '插件市场'])
  assert.deepEqual(readPanelPins(form), ['Bots', '插件市场'])
  // A refused write reports null instead of pretending the list was stored.
  assert.equal(await writePanelPins({ mutate: async () => false }, ['Bots']), null)
  assert.equal(await writePanelPins({ mutate: async () => { throw new Error('read-only') } }, ['Bots']), null)
  assert.deepEqual(readPanelPins(undefined), [])
})

test('mountPanelPins records an unpin, replays it after the next start, and forgets a re-pin', async () => {
  const restoreObserver = captureGlobals('MutationObserver')
  const observers = []
  globalThis.MutationObserver = class {
    constructor(callback) { this.callback = callback; observers.push(this) }
    observe() {}
    disconnect() { this.disconnected = true }
  }
  const fixture = createPanelPinsFixture(['Bots', '插件市场'])
  const { handlers, restore } = installPanelPinsDocument(fixture)
  try {
    const { writes, form, value } = createPinForm([])
    const dispose = mountPanelPins(form)

    // 1. An unpin click (the launcher row's own control) is recorded.
    handlers.get('click')({ target: fixture.rows.get('Bots').pin })
    await new Promise(resolve => setTimeout(resolve, 0))
    assert.deepEqual(writes.at(-1), [{ op: 'set', path: ['panelPins'], value: ['Bots'] }])
    dispose()

    // 2. After a restart the host shows every launcher again: replay the choice.
    const restarted = createPanelPinsFixture(['Bots', '插件市场'])
    const second = installPanelPinsDocument(restarted)
    try {
      const replay = createPinForm(['Bots'])
      const observersBeforeReplay = observers.length
      const disposeReplay = mountPanelPins(replay.form)
      await waitFor(() => restarted.rows.get('Bots').pin.clicks === 1)
      assert.equal(restarted.rows.get('Bots').pin.clicks, 1, 'the recorded launcher is unpinned again')
      assert.equal(restarted.rows.get('插件市场').pin.clicks, 0, 'other launchers stay pinned')
      assert.equal(replay.writes.length, 0, 'replaying does not rewrite the stored list')

      // 3. The host re-pins it through its own "更多" list -> the entry is dropped.
      // The re-pin watcher is installed one settle window after the last replay
      // step, so wait for it instead of guessing how long that takes.
      await waitFor(() => observers.length > observersBeforeReplay)
      restarted.show('Bots')
      observers.at(-1).callback()
      await waitFor(() => replay.writes.length > 0)
      assert.deepEqual(replay.writes.at(-1), [{ op: 'set', path: ['panelPins'], value: [] }])
      assert.deepEqual(replay.value().panelPins, [])
      disposeReplay()
    } finally {
      second.restore()
    }
    assert.equal(value().panelPins.length, 1)
  } finally {
    restore()
    restoreObserver()
  }
})

test('mountPanelPins waits for the config snapshot before replaying the stored pins', async () => {
  const restoreObserver = captureGlobals('MutationObserver')
  globalThis.MutationObserver = class {
    constructor(callback) { this.callback = callback }
    observe() {}
    disconnect() {}
  }
  const fixture = createPanelPinsFixture(['Bots'])
  const { restore } = installPanelPinsDocument(fixture)
  try {
    let state = { status: 'loading', writable: true, value: undefined }
    const listeners = new Set()
    const form = {
      getSnapshot: () => state,
      subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
      async mutate() { return true },
    }
    const dispose = mountPanelPins(form)
    await new Promise(resolve => setTimeout(resolve, 120))
    assert.equal(fixture.rows.get('Bots').pin.clicks, 0, 'nothing replays before the config arrives')
    state = { status: 'ready', writable: true, value: { panelPins: ['Bots'] } }
    for (const fn of [...listeners]) fn()
    await new Promise(resolve => setTimeout(resolve, 120))
    assert.equal(fixture.rows.get('Bots').pin.clicks, 1, 'the stored pin replays once the config lands')
    assert.equal(listeners.size, 0, 'the config subscription is released after the replay starts')
    dispose()
  } finally {
    restore()
    restoreObserver()
  }
})
