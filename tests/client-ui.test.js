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
import { SWITCHES } from '../src/config/domains.js'
import { SETTINGS_STYLES } from '../src/shared/settings-ui.js'
import { RETENTION_DEFAULTS } from '../src/config/retention-settings.js'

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

test('RecallableUserNodeView explains the disabled action for subagent sessions', () => {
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
  assert.equal(recallButtons.length, 1)
  assert.equal(recallButtons[0].props['aria-disabled'], true)
  assert.equal(recallButtons[0].props.onClick, undefined)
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

test('SIDEBAR_ACTIVITY_BAR_STYLES renders the expanded sidebar as an icon column with a chat-bubble toggle', () => {
  const css = SIDEBAR_ACTIVITY_BAR_STYLES
  // The shell root becomes the positioning context for the column.
  assert.match(css, /\[data-slot='sidebar'\] > div:has\(\[data-sidebar-scrollport\]\)\s*\{[^}]*position:\s*relative;/s)
  // The icon column spans the whole sidebar, so the scroll region must stop
  // being the navigation's containing block. The host styles that region from a
  // CSS module, so it only answers to generated class names: the release is
  // structural, and it must drop BOTH the host's `position: relative` and the
  // `container-type: size` that independently qualify it as a containing block.
  assert.match(
    css,
    /\[data-sidebar-scrollport\]\)\s*\{[^}]*position:\s*static;[^}]*container-type:\s*normal;[^}]*padding-inline-start:\s*46px;/s,
  )
  // The region's bottom fade is dropped with it; re-anchored to the root it
  // would paint over the account button.
  assert.match(css, /\[data-sidebar-scrollport\]\) > span\[aria-hidden='true'\]\s*\{[^}]*display:\s*none;/s)
  // Content column is offset to make room for the icon column.
  assert.match(css, /padding-inline-start:\s*46px;/)
  // Navigation is lifted out of the scrolling grid into the icon column, flush
  // with the chat toggle at the head and the account button at the foot.
  assert.match(
    css,
    /scrollport\] > nav\s*\{[^}]*position:\s*absolute;[^}]*inset-block:\s*0;[^}]*inset-inline-start:\s*3px;[^}]*width:\s*40px;[^}]*flex-direction:\s*column;[^}]*overflow-y:\s*auto;[^}]*overscroll-behavior:\s*contain;[^}]*scrollbar-width:\s*none;/s,
  )

  assert.match(css, /scrollport\] > nav\s*\{[^}]*padding:\s*48px 0 48px;/s)
  // The activity bar reuses the sidebar fill, so the two columns read as one
  // surface; a 0.5px divider on the column's inner edge is what separates them.
  // Both the full-height strip and the nav paint the fill (the nav sits above
  // any host background on the scroll region), and the strip is border-box so
  // the divider lands exactly on the 46px boundary with the workspace list.
  assert.match(css, /--dsh-mr-activity-bar-fill:\s*var\(--dsw-specific-sidebar-fill\)/s)
  assert.match(css, /scrollport\] > nav\s*\{[^}]*background:\s*var\(--dsh-mr-activity-bar-fill\);/s)
  assert.match(
    css,
    /\[data-sidebar-scrollport\]\)\s*::before\s*\{[^}]*box-sizing:\s*border-box;[^}]*width:\s*46px;[^}]*background:\s*var\(--dsh-mr-activity-bar-fill\);/s,
  )
  // The divider is an opaque 1px rule at a fixed x, not a blurry 0.5px border.
  // It sits at 45px — INSIDE the 46px band — so the centre column's composer
  // and status-bar surfaces cannot paint over its bottom half.
  assert.match(
    css,
    /\[data-sidebar-scrollport\]\)\s*::after\s*\{[^}]*inset-inline-start:\s*45px;[^}]*width:\s*1px;[^}]*background:\s*var\(--dsw-alias-border-l3,color-mix\(in srgb,CanvasText 20%,transparent\)\);/s,
  )
  assert.match(
    css,
    /\[data-sidebar-collapsed='true'\][\s\S]*? > div:not\(:has\(\[data-sidebar-scrollport\]\)\)::after\s*\{[^}]*inset-inline-start:\s*45px;[^}]*width:\s*1px;/s,
  )
  // Every icon in the expanded column is centred inside the 46px band painted
  // on the root: inset = (46 - box) / 2, so 3px for the 40px nav/row/launcher
  // boxes and 5px for the 36px toggle. Anchoring these to the host's inline
  // padding instead put the whole column 5px right of the band's centre, which
  // read as icons hugging the band's right edge.
  assert.match(css, /\[data-sidebar-scrollport\]\)\s*::before\s*\{[^}]*width:\s*46px;/s)
  assert.match(css, /:has\(\[data-slot='sidebar\.brand\.name'\]\) > button\[data-sidebar-toggle\]\s*\{[^}]*inset-inline-start:\s*5px;/s)
  assert.match(css, /> div > div:has\(> \[data-slot='sidebar\.settings'\]\)\s*\{[^}]*inset-inline-start:\s*3px;/s)
  assert.match(css, /> div:has\(> \[data-slot='sidebar\.session\.action'\]\)\s*\{[^}]*inset-inline-start:\s*3px;/s)
  assert.match(css, /> div > div:has\(button\.bt-return\)[^{]*\{[^}]*inset-inline-start:\s*3px;/s)
  // Labels and unpin controls are hidden, buttons become 36px icon squares.
  assert.match(css, /> nav button > span:not\(:first-child\)\s*\{[^}]*display:\s*none;/s)
  assert.match(css, /> nav > div > :nth-child\(n \+ 2\)\s*\{[^}]*display:\s*none;/s)
  assert.match(css, /> nav button\s*\{[^}]*width:\s*36px;[^}]*height:\s*36px;/s)
  // The host changes panel glyphs from 16px (wide) to 18px (rail); pin one
  // size in both states so toggling cannot pop the icons.
  assert.match(css, /> nav button svg,[^{}]*\{[^}]*width:\s*18px !important;[^}]*height:\s*18px !important;/s)
  // The host's rail-entry keyframes start at opacity 0 and translate 49px.
  // The rail already occupies its final coordinates in both states, so that
  // animation is what reads as blinking; keep the controls stable.
  assert.match(
    css,
    /\[data-sidebar-scrollport\] > nav,[\s\S]*?\[data-sidebar-collapsed='true'\][\s\S]*?animation:\s*none\s*!important;/s,
  )
  // A sidebar toggle suppresses only the frame/root width transition for that
  // commit; the centre must never sweep across the rail during the swap.
  assert.match(
    css,
    /&\[data-windows-titlebar\]\[data-mr-sidebar-snap\] \[data-animating\]:not\(\[data-sidebar-drawer\]\)\s*\{[^}]*transition:\s*none\s*!important;/s,
  )
  assert.match(
    css,
    /&\[data-windows-titlebar\]\[data-mr-sidebar-snap\] \[data-animating\]:not\(\[data-sidebar-drawer\]\) \[data-slot='sidebar'\] > div\s*\{[^}]*transition:\s*none\s*!important;/s,
  )
  // The existing collapse toggle is moved into the head of the column and
  // re-skinned as a chat bubble drawn from the button's own ink. Its 5px inset
  // is the same band centring as the nav: (46 - 36) / 2.
  assert.match(css, /> button\[data-sidebar-toggle\]\s*\{[^}]*position:\s*absolute;[^}]*top:\s*8px;[^}]*inset-inline-start:\s*5px;[^}]*width:\s*36px;[^}]*height:\s*36px;/s)
  assert.match(css, /\[data-sidebar-toggle\] > svg,\s*\[data-slot='sidebar'\] \[data-sidebar-toggle\] > span:not\(\[data-slot\]\)\s*\{[^}]*display:\s*none\s*!important;/s)
  assert.match(css, /\[data-sidebar-toggle\]::before\s*\{[^}]*background-color:\s*currentColor;[^}]*(?:-webkit-)?mask-image:\s*url\("data:image\/svg\+xml,[^"]+%3Cpath[^"]+"\);/s)

  assert.match(
    css,
    /\[data-sidebar-scrollport\]\) > div:has\(> \[data-slot='sidebar\.session\.action'\]\)\s*\{[^}]*position:\s*absolute;[^}]*inset-block:\s*0 calc\(52px \+ var\(--dsh-mr-dock-count, 0\) \* 40px\);[^}]*margin:\s*0\s*!important;/s,
  )
  assert.match(
    css,
    /scrollport\]\)[^{}]*sidebar\.session\.action[^{}]* > button:first-child,\s*[^{}]*sidebar-collapsed[^{}]*sidebar\.session\.action[^{}]* > button:first-child\s*\{\s*display: none !important;/s,
  )
  // Additive session actions (e.g. DeepSeek chat import) drop the wide card
  // chrome and match the collapsed rail's flat 36x36 button and 18px glyph.
  assert.match(
    css,
    /\[data-sidebar-scrollport\]\) > div:has\(> \[data-slot='sidebar\.session\.action'\]\) > \[data-slot='sidebar\.session\.action'\] > button:not\(:first-child\)\s*\{[^}]*background:\s*transparent;/s,
  )
  assert.match(
    css,
    /\[data-sidebar-scrollport\]\) > div:has\(> \[data-slot='sidebar\.session\.action'\]\) > \[data-slot='sidebar\.session\.action'\] > button:not\(:first-child\):hover\s*\{[^}]*background:\s*var\(--dsw-alias-interactive-bg-hover,color-mix\(in srgb,CanvasText 7%,transparent\)\);/s,
  )
  assert.match(
    css,
    /\[data-sidebar-scrollport\]\) > div:has\(> \[data-slot='sidebar\.session\.action'\]\) \[data-slot='sidebar\.session\.action'\] button svg,[^{}]*\[data-sidebar-collapsed='true'\][^{}]*\[data-slot='sidebar\.session\.action'\] button svg,[^{}]*\{[^}]*width:\s*18px !important;[^}]*height:\s*18px !important;/s,
  )
  // Active entry gets an accent bar; the account launcher anchors to the foot.
  assert.match(css, /button\[aria-current='page'\]\)::before\s*\{[^}]*var\(--dsw-alias-state-business-primary,Highlight\)/s)
  assert.match(css, /\[data-slot='sidebar\.settings'\]\)\s*\{[^}]*position:\s*absolute;[^}]*bottom:\s*8px;[^}]*width:\s*40px;/s)
  const accountLabelRule = /:is\(button\[aria-haspopup='menu'\], button\[aria-haspopup='dialog'\], button\.bt-settings-trigger\) > :not\(:first-child\)\s*\{[^}]*display:\s*none\s*!important;/s
  assert.match(css, accountLabelRule, 'all three account trigger variants hide their labels')
  assert.match(css, /button\.bt-settings-trigger\)\s*\{[^}]*margin-inline:\s*auto !important;\s*font-size:\s*0\s*!important;\s*overflow:\s*hidden\s*!important;\s*\}/s,
    'the icon-only account button clips any residual text')
  assert.match(css, /:not\(:first-child\)\s*\{\s*display:\s*none\s*!important;/s,
    'non-avatar children are hidden with important specificity')
  assert.match(css, /> \[data-inset\]\s*\{[^}]*flex:\s*0 0 36px\s*!important;[^}]*width:\s*36px\s*!important;[^}]*margin-inline:\s*auto\s*!important;/s,
    'the launcher wrapper is centred at a fixed 36px in both states')
  // Workspace list keeps its own scrolling next to the column.
  assert.match(
    css,
    /\[data-slot='sidebar'\] > div \[data-sidebar-scrollport\]:has\(\[data-slot='sidebar\.workspaces'\]\)\s*\{[^}]*grid-template-rows:\s*8px 0 2px minmax\(0,\s*1fr\);[^}]*container-type:\s*normal;[^}]*overflow-y:\s*clip;/s,
  )
  assert.match(css, /\[data-slot='sidebar\.workspaces'\] \[data-sidebar-list-area\]\s*\{[^}]*overflow-y:\s*auto;/s)
  // Expanded geometry is pinned to the expanded sidebar; the Windows rail has
  // its own explicit collapsed guards below, and only the toggle skin is shared.
  const blockRules = css
    .split('\n')
    .filter(line => /^\S/.test(line) && line.trim().endsWith('{') && !line.startsWith('/*') && !line.startsWith('@') && !/^(from|to|\d+%)\b/.test(line.trim()))
  assert.ok(blockRules.length >= 12)
  for (const line of blockRules) {
    assert.ok(
      line.startsWith('html:not(:has(.bt-title-toggle,')
        || line.includes('[data-sidebar-scrollport]')
        || line.includes('[data-sidebar-toggle]')
        || line.includes("[data-sidebar-collapsed='true']")
        || line.includes('[data-mr-sidebar-snap]')
        // The fixed status host is guarded by the same DS Bot :has() clause
        // but is intentionally outside the scrolling sidebar subtree.
        || line.includes('body > [data-chat-toolbox-dock-host]')
        || line.endsWith('[data-side][data-mr-session-tip] {'),
      `expected an expanded, collapsed-rail, or toggle-only guard on selector: ${line}`,
    )

    // Host styles are CSS modules: their class names are generated at build
    // time, so a selector written against a literal host class silently never
    // matches. Reach every host element structurally instead.
    assert.equal(
      /\.(scrollRegion|scrollFade|scrollArea|root|panelList|registry)\b/.test(line),
      false,
      `host CSS-module class selector cannot match: ${line}`,
    )
    assert.equal(
      /\.dsw-/.test(line),
      false,
      `host primitive class selector is not a supported contract: ${line}`,
    )
  }
})

test('SIDEBAR_ACTIVITY_BAR_STYLES keeps a persistent Windows rail after the host collapses its sidebar track', () => {
  const css = SIDEBAR_ACTIVITY_BAR_STYLES
  assert.equal(css.split('html:not(:has(.bt-title-toggle,').length - 1, 1)
  // Desktop Windows gives a collapsed sidebar a zero-width grid track and hides
  // its panelList/footArea. Restore a real 46px column without overwriting the
  // frame's inline grid tracks or disturbing a live right panel.
  assert.match(
    css,
    new RegExp(
      String.raw`&\[data-windows-titlebar\] \[data-sidebar-collapsed='true'\]:not\(\[data-sidebar-drawer\]\) > div:has\(> \[data-slot='sidebar'\]\)\s*\{[^}]*width:\s*46px;[^}]*overflow:\s*visible;[^}]*var\(--dsw-specific-sidebar-fill\)`,
      's',
    ),
  )
  // AppFrame nests the main slot below CenterColumn > MainPanel. Matching only
  // a direct main-slot child leaves the centre at x=0 and overlaps the header
  // with the rail, so the selector must look through that wrapper.
  assert.match(
    css,
    /\[data-sidebar-collapsed='true'\]:not\(\[data-sidebar-drawer\]\) > div:has\(> div \[data-slot='main'\]\)\s*\{[^}]*margin-inline-start:\s*46px;/s,
  )
  assert.equal(
    css.includes("> div:has(> [data-slot='main']) {\n  margin-inline-start: 46px;"),
    false,
    'the centre selector must not require main to be a direct child',
  )
  // The chat toggle must leave the Windows caption and occupy the same first
  // 36px slot as the expanded activity bar (y=48-84), not the 28px caption box.
  assert.match(
    css,
    /\[data-sidebar-collapsed='true'\][\s\S]*? > div:has\(> button\[data-sidebar-toggle\]\)\s*\{[^}]*height:\s*44px;[^}]*padding:\s*8px 0 0;/s,
  )
  assert.match(
    css,
    /\[data-sidebar-collapsed='true'\][\s\S]*? > button\[data-sidebar-toggle\]\s*\{[^}]*position:\s*static;[^}]*width:\s*36px;[^}]*height:\s*36px;[^}]*border-radius:\s*var\(--dsw-radius-md, 12px\)/s,
  )
  assert.match(
    css,
    /\[data-sidebar-collapsed='true'\][\s\S]*?\[data-sidebar-toggle\]::before\s*\{[^}]*width:\s*18px;[^}]*height:\s*18px;[^}]*mask-size:\s*18px 18px;/s,
  )

  // Additive New Session actions move below the navigation instead of sitting
  // between the toggle and the panel list.
  assert.match(
    css,
    /\[data-sidebar-collapsed='true'\][\s\S]*? > div:has\(> \[data-slot='sidebar\.session\.action'\]\)\s*\{[^}]*order:\s*2;[^}]*flex:\s*none;[^}]*width:\s*46px;[^}]*margin:\s*0 0 calc\(52px \+ var\(--dsh-mr-dock-count, 0\) \* 40px\);/s,
  )
  assert.match(
    css,
    /\[data-sidebar-collapsed='true'\][\s\S]*? > div:has\(> div > nav\)\s*\{[^}]*order:\s*1;[^}]*flex:\s*1 1 auto;[^}]*margin-top:\s*4px;/s,
  )
  // The original nav stays mounted and scrollable in the remaining flow space
  // rather than absolutely overlapping the actions.
  assert.match(
    css,
    /\[data-sidebar-collapsed='true'\][\s\S]*? > div > nav\s*\{[^}]*position:\s*static;[^}]*display:\s*flex;[^}]*flex:\s*1 1 auto;[^}]*gap:\s*4px;[^}]*width:\s*46px;[^}]*padding:\s*0 0 calc\(52px \+ var\(--dsh-mr-dock-count, 0\) \* 40px\);[^}]*overflow-y:\s*auto;/s,
  )
  assert.match(css, /\[data-sidebar-collapsed='true'\][^{}]* > div > nav > div,[^{}]*\{[^}]*width:\s*36px;/s)
  assert.match(css, /\[data-sidebar-collapsed='true'\][\s\S]*? > div > nav button\s*\{[^}]*height:\s*36px;/s)
  // The account/settings footer is restored too; it must not inherit the
  // Windows host's `display: none` on the collapsed foot area.
  assert.match(
    css,
    /\[data-sidebar-collapsed='true'\][\s\S]*? > div:has\(> div > \[data-slot='sidebar\.settings'\]\)\s*\{[^}]*position:\s*absolute;[^}]*bottom:\s*8px;[^}]*display:\s*flex;[^}]*width:\s*46px;/s,
  )
  // Both expanded and collapsed settings trigger rows share the same 4px
  // vertical margin so the account button never jumps vertically on toggle.
  assert.match(
    css,
    new RegExp(
      String.raw`\[data-sidebar-scrollport\][^{}]* > \[data-slot='sidebar\.settings'\] > div:is\(:first-child[^{}]*:nth-child\(2\)[^{}]*,\s*&\[data-windows-titlebar\] \[data-sidebar-collapsed='true'\][^{}]* > \[data-slot='sidebar\.settings'\] > div:is\(:first-child[^{}]*:nth-child\(2\)[^{}]*\{[^}]*margin:\s*4px 0;`,
      's',
    ),
  )
  // The rail is Windows-only and never affects the overlay drawer.
  assert.match(
    css,
    new RegExp(String.raw`&\[data-windows-titlebar\] \[data-sidebar-collapsed='true'\]:not\(\[data-sidebar-drawer\]\)`),
  )
})

test('SIDEBAR_ACTIVITY_BAR_STYLES shares one button/icon/paint contract across wide, rail and transition states', () => {
  const css = SIDEBAR_ACTIVITY_BAR_STYLES
  const contract = /\{[^}]*box-sizing:\s*border-box\s*!important;[^}]*width:\s*36px\s*!important;[^}]*height:\s*36px\s*!important;[^}]*padding:\s*0\s*!important;[^}]*color:\s*var\(--dsw-alias-label-primary,CanvasText\)\s*!important;[^}]*transform:\s*none\s*!important;/s
  assert.match(css, contract, 'one rule fixes geometry and ink for every activity-bar button')
  const buttons = css.slice(0, css.search(contract)).split('}').at(-1)
  for (const mode of ["[data-sidebar-scrollport]", "[data-sidebar-collapsed='true']"]) {
    assert.ok(buttons.split('\n').some(line => line.includes(mode) && line.includes("[data-slot='sidebar.session.action'] button:not(:first-child),")),
      `import must keep the 36px button box in ${mode}`)
  }
  assert.match(css, /\[data-slot='sidebar\.session\.action'\] button:not\(:first-child\),[^{}]*\{[^}]*border:\s*0 !important;/s)
  assert.match(css, /button:first-of-type[\s\S]*?width:\s*36px\s*!important;/s,
    'panel and footer selectors target the primary button, never secondary actions')
  assert.match(css, /button\.dshRemoteExitLink\s*\{[^}]*display:\s*none\s*!important;[^}]*width:\s*0\s*!important;/s,
    'Remote’s second exit action cannot be revived by the shared primary-button contract')
  assert.match(css, /\.dshRemoteSidebarEntry,[\s\S]*?button\[data-chat-toolbox-status-dock\]\s*\{[^}]*width:\s*36px\s*!important;/s)
  assert.match(css, /button svg,[\s\S]*?\[data-chat-toolbox-status-dock\] > svg\s*\{[^}]*width:\s*18px\s*!important;[^}]*height:\s*18px\s*!important;[^}]*color:\s*inherit;/s)
  assert.match(css, /\[data-sidebar-toggle\]::before,[\s\S]*?\[data-sidebar-toggle\]::before\s*\{[^}]*width:\s*18px\s*!important;[^}]*mask-size:\s*18px 18px\s*!important;/s)
  assert.match(css, /button:is\(:hover, :active\):not\(:disabled\):not\(\[aria-disabled="true"\]\):is\(&\),[^{}]*\{[^}]*interactive-bg-hover,color-mix\(in srgb,CanvasText 7%,transparent\)\)\s*!important;[^}]*transform:\s*none !important;/s)
  assert.match(css, /button:is\(:disabled, \[aria-disabled='true'\]\):is\(&\)\s*\{[^}]*opacity:\s*0\.48\s*!important;/s)
  assert.match(css, /button\[aria-expanded='true'\]:is\(&\)\s*\{[^}]*interactive-bg-hover,color-mix\(in srgb,CanvasText 7%,transparent\)\)\s*!important;/s,
    'an open More menu keeps its selected background')
  // The snap rule must cancel the parent's fade/slide too, not just animations
  // on the button. It is limited to non-drawer, non-macOS shell transitions.
  assert.match(css, /\[data-mr-sidebar-snap\][^{]*\[data-animating\]:not\(\[data-sidebar-drawer\]\)[^{]*\[data-slot='sidebar'\] > div > \*\s*\{[^}]*opacity:\s*1\s*!important;[^}]*transform:\s*none\s*!important;[^}]*transition:\s*none\s*!important;/s)
  assert.match(css, /\[data-mr-sidebar-snap\][^{]*\[data-animating\]:not\(\[data-sidebar-drawer\]\)\s*\{[^}]*transition:\s*none\s*!important;/s,
    'drawer toggles keep their normal overlay motion')
})

test('SIDEBAR_ACTIVITY_BAR_STYLES stays inert in DS Bot mode and styles Classic Agent mode return action', () => {
  const css = SIDEBAR_ACTIVITY_BAR_STYLES
  const notDsBot = ':not(:has(.bt-title-toggle, .bt-leftcol, .bt-foot-account, [data-bt-layout], [data-bt-motion]))'
  assert.equal(css.split(`html${notDsBot} {`).length - 1, 1, 'single shared DS Bot boundary')
  // Selectors must never nest `html ... html` (impossible in DOM, silently disables rules).
  const selectorLines = css
    .split('\n')
    .filter(line => /^\S/.test(line) && (line.trim().endsWith('{') || line.trim().endsWith(',')) && !line.startsWith('/*'))
  for (const line of selectorLines) {
    assert.equal(
      /\bhtml\b.*\bhtml\b/.test(line.replace(/:is\([^)]+\)/g, '')),
      false,
      `selector must not nest html inside html: ${line}`,
    )
    // ds-bot's SettingsShell keeps .bt-settings-row mounted in Classic Agent mode,
    // so guarding on it would hide the activity bar when exiting DS Bot mode.
    assert.equal(
      line.includes('.bt-settings-row'),
      false,
      `DS Bot guard must not match SettingsShell (.bt-settings-row): ${line}`,
    )
  }
  // Every expanded and Windows-rail rule excludes DS Bot mode so DSH's hidden sidebar
  // stays 0px wide (preventing ds-bot from subtracting 56px from _centerCol margin)
  // and its hidden footer never paints a second settings icon over DS Bot.
  assert.match(css, new RegExp(String.raw`&\[data-windows-titlebar\],`))
  assert.match(css, new RegExp(String.raw`& \[data-slot='sidebar'\] > div:has\(\[data-sidebar-scrollport\]\)`))
  assert.match(
    css,
    new RegExp(
      String.raw`&\[data-windows-titlebar\] \[data-sidebar-collapsed='true'\]:not\(\[data-sidebar-drawer\]\) > div:has\(> \[data-slot='sidebar'\]\)\s*\{[^}]*width:\s*46px;`,
      's',
    ),
  )
  assert.match(
    css,
    new RegExp(
      String.raw`&\[data-windows-titlebar\] \[data-sidebar-collapsed='true'\]:not\(\[data-sidebar-drawer\]\) > div:has\(> div \[data-slot='main'\]\)\s*\{[^}]*margin-inline-start:\s*46px;`,
      's',
    ),
  )
  assert.match(
    css,
    new RegExp(
      String.raw`&\[data-windows-titlebar\] \[data-sidebar-collapsed='true'\][\s\S]*? > div:has\(> div > \[data-slot='sidebar\.settings'\]\)\s*\{`,
      's',
    ),
  )
  // Classic Agent mode renders button.bt-return (and fallback button.bt-settings-trigger);
  // keep them icon-only and clear of additive session actions.
  assert.match(css, /:is\([^\n]+\) button\.bt-return,[^{}]*\{[^}]*width:\s*36px !important;[^}]*height:\s*36px !important;/s)
  assert.match(css, /:has\(button\.bt-return\) > div:has\(> \[data-slot='sidebar\.session\.action'\]\)\s*\{[^}]*inset-block-end:\s*calc\(92px \+ var\(--dsh-mr-dock-count, 0\) \* 40px\);/s)
  assert.match(css, /:has\(button\.bt-return\) > div:has\(> \[data-slot='sidebar\.session\.action'\]\)\s*\{[^}]*margin-bottom:\s*calc\(92px \+ var\(--dsh-mr-dock-count, 0\) \* 40px\);/s)
  assert.match(css, /button\[aria-haspopup='dialog'\][^{}]*\{[^}]*width:\s*36px !important;\s*height:\s*36px !important;/s,
    'the default SettingsRoot fallback (dialog) shares the account icon contract')
  assert.match(css, /\.bt-settings-trigger > \.bt-settings-trigger-label\s*\{\s*display:\s*none;\s*\}/s)
})

test('activity CSS keeps one mode guard, shared state rules and native notice layout', () => {
  const css = SIDEBAR_ACTIVITY_BAR_STYLES
  assert.equal(css.split('html:not(:has(.bt-title-toggle,').length - 1, 1)
  assert.equal(css.split('button:is(:hover, :active)').length - 1, 1)
  assert.equal(css.split('button:focus-visible:is(&)').length - 1, 1)
  assert.equal(css.split(':is(&)').length - 1, 4, 'only resolve the structural selector after the button state')
  assert.match(css, /:has\(> \[data-slot='settings\.launcher\.notifications'\]\)\s*\{[^}]*100cqi/)
  assert.doesNotMatch(css, /button\[aria-disabled\]\s*[,{}]/)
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
          assert.equal(selector, 'nav')
          if (!nav) return null
          return { ...nav, matches: scope => {
            assert.ok(scope.includes('[data-sidebar-scrollport] > nav'))
            assert.ok(scope.includes("[data-sidebar-collapsed='true']"))
            return true
          } }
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

    assert.equal(dispatch(null, 60), false, 'outside a nav the long activity selector is never matched')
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
        parentElement: { closest: () => ({ matches: () => true, scrollHeight: 300, clientHeight: 140, scrollTop: 10 }) },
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
    const picker = appended[0].textContent.match(/\[role="menu"\] > \[role="presentation"\][^{]*_itemName[^{]*_itemDesc[^{]*\{([^}]+)\}/)?.[1]
    assert.ok(picker, 'scroll only the preset menu viewport with paired names and descriptions')
    assert.match(picker, /max-height: min\(480px, 60dvh\)/)
    assert.match(picker, /overflow-y: auto/)
    assert.match(picker, /overscroll-behavior-y: contain/)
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

test('every feature switch saves only its own key and diagnostics can be refreshed', async () => {
  const calls = []
  const store = createStore({ value: {}, status: 'ready', writable: true })
  const form = { getSnapshot: store.getSnapshot, subscribe: store.subscribe, async mutate(ops) { calls.push(ops); return true } }
  let tree
  await act(async () => {
    tree = renderer.create(React.createElement(RetentionSettingsPage, { form, t: createTranslator(settingsZh) }))
  })
  try {
    const features = ['recallEnabled', 'sidebarActivityBar', 'enhancerEnabled', 'zhEnabled', 'hubEnabled']
    // Tool switches are consolidated inside the dialog; slashMenuZh remains a
    // dedicated card on the main page.
    await act(async () => { tree.root.findByProps({ id: 'dsh-mr-more-switches' }).props.onClick() })
    for (const key of features) {
      const input = tree.root.findByProps({ id: 'dsh-mr-all-' + key })
      assert.equal(input.props.checked, true)
      await act(async () => { await input.props.onChange({ target: { checked: false } }) })
      assert.deepEqual(calls.at(-1), [{ op: 'set', path: [key], value: false }])
    }
    const slashInput = tree.root.findByProps({ id: 'dsh-mr-slashMenuZh' })
    await act(async () => { await slashInput.props.onChange({ target: { checked: false } }) })
    assert.deepEqual(calls.at(-1), [{ op: 'set', path: ['slashMenuZh'], value: false }])
    await act(async () => { tree.root.findByProps({ id: 'dsh-mr-translator-dictionary' }).props.onChange() })
    assert.deepEqual(calls.at(-1), [{ op: 'set', path: ['translatorMode'], value: 'dictionary' }])
    const refresh = tree.root.findByProps({ 'aria-label': settingsZh['probe.refresh'] })
    await act(async () => { refresh.props.onClick() })
    assert.equal(tree.root.findAll(n => String(n.props.id).startsWith('dsh-mr-probe-')).length, 6)
    assert.equal(calls.length, features.length + 2)
  } finally { act(() => tree.unmount()) }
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

test('settings scan counts the English /timeline row and clears it after translation', async () => {
  const store = createStore({ value: {}, status: 'ready', writable: true })
  const form = { getSnapshot: store.getSnapshot, subscribe: store.subscribe, async mutate() { return true } }
  const savedEntries = []
  let translatedOnce = false
  const rows = [
    { source: 'command', name: 'timeline', description: 'Open Timeline or import a task-tree checkpoint' },
    { source: 'command', name: 'compact', description: 'Summarize conversation' },
    { source: 'skill', name: 'office', description: 'Create or edit Office files' },
  ]
  const slashTools = {
    sessionId: () => 's-1',
    scan: async () => ({ ok: true, value: { rows, overrides: translatedOnce ? { 'command:timeline': '打开时间线' } : {}, incomplete: false } }),
    translate: async items => ({ ok: true, value: { translations: items.map(i => ({ source: i.source, name: i.name, zh: '译:' + i.name })), skipped: 0 } }),
    save: async entries => { savedEntries.push(entries); return { ok: true, value: { overrides: entries } } },
  }
  let tree
  await act(async () => {
    tree = renderer.create(React.createElement(RetentionSettingsPage, { form, t: createTranslator(settingsZh), slashTools }))
  })
  const buttonByLabel = label => tree.root.findAllByType('button').find(b => b.props.children === label)
  const scan = buttonByLabel(settingsZh.slashScan)
  await act(async () => { scan.props.onClick() })
  assert.ok(tree.root.findAllByType('div').some(d => String(d.props.children).includes('扫描到 3 行，其中 1 行未翻译')),
    'only /timeline is pending: built-in compact and dictionary-covered office are excluded')
  // Simulate a completed translation: the saved dictionary now has command:timeline.
  translatedOnce = true
  await act(async () => { buttonByLabel(settingsZh.slashScan).props.onClick() })
  assert.ok(tree.root.findAllByType('div').some(d => String(d.props.children).includes('扫描到 3 行，其中 0 行未翻译')),
    'translated /timeline is no longer counted')
  tree.unmount()
})

test('settings scan surfaces an incomplete catalog instead of a clean count', async () => {
  const store = createStore({ value: {}, status: 'ready', writable: true })
  const form = { getSnapshot: store.getSnapshot, subscribe: store.subscribe, async mutate() { return true } }
  const slashTools = {
    sessionId: () => 's-1',
    scan: async () => ({ ok: true, value: { rows: [], overrides: {}, incomplete: true } }),
    translate: async () => ({ ok: true, value: { translations: [], skipped: 0 } }),
    save: async () => ({ ok: true, value: { overrides: {} } }),
  }
  let tree
  await act(async () => {
    tree = renderer.create(React.createElement(RetentionSettingsPage, { form, t: createTranslator(settingsZh), slashTools }))
  })
  const scan = tree.root.findAllByType('button').find(b => b.props.children === settingsZh.slashScan)
  await act(async () => { scan.props.onClick() })
  assert.ok(tree.root.findAllByType('div').some(d => String(d.props.children).includes(settingsZh.slashScanIncomplete)))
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
      'dsh-mr-slashMenuZh', 'dsh-mr-chatZh',
      'dsh-mr-chatZhMode-bilingual', 'dsh-mr-chatZhMode-zh', 'dsh-mr-chatZhTarget',
      'dsh-mr-maxMessages', 'dsh-mr-maxRedo', 'dsh-mr-maxAgeDays',
      'dsh-mr-pruneOnLimit', 'dsh-mr-pruneOnStartup', 'dsh-mr-pruneIntervalMinutes',
      'dsh-mr-persist',
    ]
    const assertMounted = () => {
      for (const id of ids) assert.equal(tree.root.findAll(node => node.props.id === id).length, 1, `${id} is mounted once`)
    }
    assertMounted()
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

test('data and cleanup drafts save and reset independently without changing tool preferences', async () => {
  const calls = []
  const store = createStore({ value: { slashMenuZh: false }, status: 'ready', writable: true })
  const form = { getSnapshot: store.getSnapshot, subscribe: store.subscribe, async mutate(ops) { calls.push(ops); return true } }
  let tree
  await act(async () => {
    tree = renderer.create(React.createElement(RetentionSettingsPage, { form, t: createTranslator(settingsZh) }))
  })
  try {
    const control = id => tree.root.findByProps({ id: 'dsh-mr-' + id })
    const tab = async id => act(async () => control('tab-' + id).props.onClick())
    const change = async (id, target) => act(async () => { control(id).props.onChange({ target }) })
    const click = async label => act(async () => {
      const button = tree.root.findByType('footer').findAllByType('button').find(b => b.props.children === label)
      assert.equal(button.props.disabled, false)
      await button.props.onClick()
    })
    const ops = fields => Object.entries(fields).map(([key, value]) => ({ op: 'set', path: [key], value }))
    await tab('cleanup')
    await change('pruneIntervalMinutes', { value: 'invalid' })
    await tab('data')
    await change('maxMessages', { value: '250' })
    await change('maxRedo', { value: '30' })
    await change('maxAgeDays', { value: '7' })
    await change('persist', { checked: false })
    await click(settingsZh.save)
    assert.deepEqual(calls[0], ops({ maxMessages: 250, maxRedo: 30, maxAgeDays: 7, persist: false }))
    await click(settingsZh.reset)
    const { maxMessages, maxRedo, maxAgeDays, persist, pruneIntervalMinutes, pruneOnLimit, pruneOnStartup } = RETENTION_DEFAULTS
    assert.deepEqual(calls[1], ops({ maxMessages, maxRedo, maxAgeDays, persist }))
    await tab('cleanup')
    assert.equal(control('pruneIntervalMinutes').props['aria-invalid'], true)
    await change('pruneIntervalMinutes', { value: '60' })
    await change('pruneOnLimit', { checked: false })
    await change('pruneOnStartup', { checked: false })
    await click(settingsZh.save)
    assert.deepEqual(calls[2], ops({ pruneIntervalMinutes: 60, pruneOnLimit: false, pruneOnStartup: false }))
    await click(settingsZh.reset)
    assert.deepEqual(calls[3], ops({ pruneIntervalMinutes, pruneOnLimit, pruneOnStartup }))
    assert.equal(calls.length, 4)
    assert.equal(control('slashMenuZh').props.checked, false)
  } finally { act(() => tree.unmount()) }
})


// --- consolidated switch display & “Switch settings” dialog --------------------

test('tool page shows no inline tool switches, only a Switch settings button', async () => {
  const store = createStore({ value: {}, status: 'ready', writable: true })
  const form = { getSnapshot: store.getSnapshot, subscribe: store.subscribe, async mutate() { return true } }
  let tree
  await act(async () => {
    tree = renderer.create(React.createElement(RetentionSettingsPage, { form, t: createTranslator(settingsZh) }))
  })
  try {
    // No tool switch is rendered inline; every switch lives in the dialog.
    for (const key of SWITCHES) {
      assert.equal(tree.root.findAll(node => node.props.id === 'dsh-mr-' + key).length, 0, key + ' not inline')
      assert.equal(tree.root.findAll(node => node.props.id === 'dsh-mr-all-' + key).length, 0, key + ' hidden until opened')
    }
    const settingsButton = tree.root.findByProps({ id: 'dsh-mr-more-switches' })
    assert.equal(settingsButton.children[0], settingsZh.switchSettings)
    assert.equal(settingsButton.props['aria-haspopup'], 'dialog')
    assert.equal(settingsButton.props['aria-expanded'], false)
  } finally { act(() => tree.unmount()) }
})

test('Switch settings stays viewable while read-only but its switches cannot be changed', async () => {
  const store = createStore({ value: {}, status: 'ready', writable: false })
  const form = { getSnapshot: store.getSnapshot, subscribe: store.subscribe, async mutate() { return false } }
  let tree
  await act(async () => {
    tree = renderer.create(React.createElement(RetentionSettingsPage, { form, t: createTranslator(settingsZh) }))
  })
  try {
    const button = tree.root.findByProps({ id: 'dsh-mr-more-switches' })
    assert.equal(button.props.disabled, false, 'dialog can still be opened to view switches')
    await act(async () => { button.props.onClick() })
    const input = tree.root.findByProps({ id: 'dsh-mr-all-recallEnabled' })
    assert.equal(input.props.checked, true)
    assert.equal(input.props.disabled, true, 'individual switches stay disabled when read-only')
  } finally { act(() => tree.unmount()) }
})

test('Switch settings dialog lists every switch and preserves state across reopen', async () => {
  const calls = []
  const store = createStore({ value: { versionTimelineEnabled: false }, status: 'ready', writable: true })
  const form = { getSnapshot: store.getSnapshot, subscribe: store.subscribe, async mutate(ops) { calls.push(ops); store.set({ value: { ...store.getSnapshot().value, [ops[0].path[0]]: ops[0].value }, status: 'ready', writable: true }); return true } }
  let tree
  await act(async () => {
    tree = renderer.create(React.createElement(RetentionSettingsPage, { form, t: createTranslator(settingsZh) }))
  })
  try {
    await act(async () => { tree.root.findByProps({ id: 'dsh-mr-more-switches' }).props.onClick() })
    const dialog = tree.root.findByProps({ role: 'dialog' })
    assert.ok(dialog, 'dialog opened')
    assert.equal(tree.root.findByProps({ id: 'dsh-mr-more-switches' }).props['aria-expanded'], true)
    // All switches are present in the dialog with unique, prefixed ids.
    for (const key of SWITCHES) {
      assert.equal(tree.root.findAll(node => node.props.id === 'dsh-mr-all-' + key).length, 1, key + ' in dialog')
    }
    const off = tree.root.findByProps({ id: 'dsh-mr-all-versionTimelineEnabled' })
    assert.equal(off.props.checked, false, 'dialog reflects stored value')

    // Toggling a switch writes through the shared form immediately.
    const inDialog = tree.root.findByProps({ id: 'dsh-mr-all-recallEnabled' })
    assert.equal(inDialog.props.checked, true)
    await act(async () => { inDialog.props.onChange({ target: { checked: false } }) })
    assert.deepEqual(calls.at(-1), [{ op: 'set', path: ['recallEnabled'], value: false }])
    assert.equal(tree.root.findByProps({ id: 'dsh-mr-all-recallEnabled' }).props.checked, false, 'dialog row synced')

    // Toggle the same switch again; the immediate write uses the same form path.
    const recall = tree.root.findByProps({ id: 'dsh-mr-all-recallEnabled' })
    await act(async () => { recall.props.onChange({ target: { checked: true } }) })
    assert.equal(tree.root.findByProps({ id: 'dsh-mr-all-recallEnabled' }).props.checked, true, 'dialog row updated')

    // Close via the close button, then reopen: saved state persists.
    await act(async () => { tree.root.findByProps({ 'aria-label': settingsZh.close }).props.onClick() })
    assert.equal(tree.root.findAll(node => node.props.role === 'dialog').length, 0, 'dialog closed')
    await act(async () => { tree.root.findByProps({ id: 'dsh-mr-more-switches' }).props.onClick() })
    assert.equal(tree.root.findByProps({ id: 'dsh-mr-all-recallEnabled' }).props.checked, true, 'state persisted after reopen')
  } finally { act(() => tree.unmount()) }
})


test('tools tab stacks cards in two independent content-height columns', async () => {
  const store = createStore({ value: {}, status: 'ready', writable: true })
  const form = { getSnapshot: store.getSnapshot, subscribe: store.subscribe, async mutate() { return true } }
  let tree
  await act(async () => {
    tree = renderer.create(React.createElement(RetentionSettingsPage, { form, t: createTranslator(settingsZh) }))
  })
  try {
    const panels = tree.root.findAll(node => node.props.id === 'dsh-mr-panel-tools')
    assert.equal(panels.length, 1)
    const columns = tree.root.findAll(node => node.props.className === 'dsh-mr-columns')
    assert.equal(columns.length, 1, 'one two-column container')
    const colDivs = tree.root.findAll(node => node.props.className === 'dsh-mr-column')
    assert.equal(colDivs.length, 2, 'two independent columns')

    // Each column owns its own cards; the tool card and slash dictionary are in
    // the first column, translator and chat Chinese in the second.
    const isCard = node => typeof node.props.className === 'string' && /(^|\s)dsh-mr-card(\s|$)/.test(node.props.className)
    const first = colDivs[0].findAll(isCard)
    const second = colDivs[1].findAll(isCard)
    const toolsCard = first.find(card => card.props['aria-labelledby'] === 'dsh-mr-features-title')
    assert.ok(toolsCard, 'tools card in first column')
    // The Switch settings button is the header control, not a bottom action row.
    assert.equal(tree.root.findAll(node => node.props.id === 'dsh-mr-more-switches').length, 1)
    assert.equal(toolsCard.findAll(node => node.props.className === 'dsh-mr-card-actions').length, 0, 'no bottom action row')
    assert.ok(first.some(card => card.props['aria-labelledby'] === 'dsh-mr-slashMenuZh-card-title'), 'slash dictionary in first column')
    assert.ok(second.some(card => card.props['aria-labelledby'] === 'dsh-mr-translator-title'), 'translator card in second column')
    assert.ok(second.some(card => card.props['aria-labelledby'] === 'dsh-mr-chatZh-card-title'), 'chat zh card in second column')

    // The layout CSS must not stretch row-mates to equal height.
    assert.match(SETTINGS_STYLES, /\.dsh-mr-columns\{display:flex;flex-direction:column/)
    assert.match(SETTINGS_STYLES, /\.dsh-mr-columns\{[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)[^}]*align-items:start/)

    // A collapsed details disclosure renders no body children visible (native
    // details owns it), so the card stays compact by content height alone.
    const slashDetails = tree.root.findAll(node => node.props.className === 'dsh-mr-details')
    assert.ok(slashDetails.length >= 1, 'slash dictionary disclosure present')
  } finally { act(() => tree.unmount()) }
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
      const watch = observers.at(-1)
      watch.callback([{ type: 'childList', target: { nodeType: 1 } }])
      await new Promise(resolve => setTimeout(resolve, 180))
      assert.equal(replay.writes.length, 0, 'a sibling mutation cannot trigger re-pin replay')
      watch.callback([{ type: 'childList', target: restarted.nav }])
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

test('the pin observer follows a live nav moved to a new scrollport and then replaced', async t => {
  const restoreObserver = captureGlobals('MutationObserver')
  const targets = new Set()
  let observer
  globalThis.MutationObserver = class {
    constructor(callback) { this.callback = callback; observer = this }
    observe(node) { targets.add(node) }
    disconnect() { targets.clear() }
  }
  const fixture = createPanelPinsFixture([])
  const { restore } = installPanelPinsDocument(fixture)
  const source = createPinForm(['Bots'])
  const dispose = mountPanelPins(source.form)
  t.after(() => { dispose(); restore(); restoreObserver() })
  await waitFor(() => targets.has(fixture.scrollport))
  const next = fixture.seat.append(new FakeElement('div', { 'data-sidebar-scrollport': '' }))
  const old = fixture.nav
  next.append(old)
  observer.callback([{ type: 'childList', target: fixture.scrollport, removedNodes: [old] }])
  assert.ok(targets.has(next), 'the new scrollport must be observed')
  assert.ok(!targets.has(fixture.scrollport))
  const wrapper = fixture.seat.append(new FakeElement('div'))
  wrapper.append(next)
  observer.callback([{ type: 'childList', target: fixture.seat, removedNodes: [next] }])
  assert.ok(targets.has(wrapper), 'moving the whole scrollport must rebind its ancestor path')
  const fresh = createPanelPinsFixture(['Bots'])
  old.isConnected = false
  fixture.nav = next.append(fresh.nav)
  observer.callback([{ type: 'childList', target: next, addedNodes: [fixture.nav], removedNodes: [old] }])
  assert.ok(targets.has(fixture.nav))
  await waitFor(() => source.writes.length === 1)
  assert.deepEqual(source.value().panelPins, [])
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
