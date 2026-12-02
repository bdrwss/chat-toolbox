import test from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import renderer from 'react-test-renderer'
import {
  HeaderQuickRecallButton,
  MESSAGE_RECALL_STYLES,
  PendingSteeringDock,
  RecallableUserNodeView,
  RecallToastOverlay,
  SIDEBAR_ACTIVITY_BAR_STYLES,
  en,
  mountActivityBarTitles,
  mountFootActionTooltipPlacement,
  mountPinnedNavWheelGuard,
  mountSidebarSnapGuard,
  mountStylesheet,
  zh,
} from '../src/client.js'
import { RetentionSettingsPage, settingsZh } from '../src/settings-page.js'

const { act } = renderer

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
  assert.match(text, /已执行的文件修改或命令不会自动回滚/)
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
    /scrollport\] > nav\s*\{[^}]*position:\s*absolute;[^}]*inset-block:\s*0;[^}]*inset-inline-start:\s*var\(--dsh-sidebar-inline-padding, 8px\);[^}]*width:\s*40px;[^}]*flex-direction:\s*column;[^}]*overflow-y:\s*auto;[^}]*overscroll-behavior:\s*contain;[^}]*scrollbar-width:\s*none;/s,
  )
  // The head clears the chat toggle (8px + 36px), the New Session row
  // (38px bar + 6px gap), and keeps the panel navigation at y=128 so it lines
  // up with the collapsed rail's reserved New Session slot.
  assert.match(css, /scrollport\] > nav\s*\{[^}]*padding:\s*88px 0 48px;/s)
  // Labels and unpin controls are hidden, buttons become 36px icon squares.
  assert.match(css, /> nav button > span:not\(:first-child\)\s*\{[^}]*display:\s*none;/s)
  assert.match(css, /> nav > div > :nth-child\(n \+ 2\)\s*\{[^}]*display:\s*none;/s)
  assert.match(css, /> nav button\s*\{[^}]*width:\s*36px;[^}]*height:\s*36px;/s)
  // The host changes panel glyphs from 16px (wide) to 18px (rail); pin one
  // size in both states so toggling cannot pop the icons.
  assert.match(css, /> nav button svg\s*\{[^}]*width:\s*18px;[^}]*height:\s*18px;/s)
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
    /html\[data-windows-titlebar\]\[data-mr-sidebar-snap\] \[data-animating\]\s*\{[^}]*transition:\s*none\s*!important;/s,
  )
  assert.match(
    css,
    /html\[data-windows-titlebar\]\[data-mr-sidebar-snap\] \[data-slot='sidebar'\] > div\s*\{[^}]*transition:\s*none\s*!important;/s,
  )
  // The existing collapse toggle is moved into the head of the column and
  // re-skinned as a chat bubble drawn from the button's own ink.
  assert.match(css, /> button\[data-sidebar-toggle\]\s*\{[^}]*position:\s*absolute;[^}]*top:\s*8px;[^}]*inset-inline-start:\s*10px;[^}]*width:\s*36px;[^}]*height:\s*36px;/s)
  assert.match(css, /\[data-sidebar-toggle\] > svg,\s*\[data-slot='sidebar'\] \[data-sidebar-toggle\] > span:not\(\[data-slot\]\)\s*\{[^}]*display:\s*none\s*!important;/s)
  assert.match(css, /\[data-sidebar-toggle\]::before\s*\{[^}]*background-color:\s*currentColor;[^}]*(?:-webkit-)?mask-image:\s*url\("data:image\/svg\+xml,[^"]+%3Cpath[^"]+"\);/s)
  // Expanded New Session row spans the activity bar from y=0 and resets the
  // host's Windows (0,4,0) `margin-top: 6px` rule so the New Session button at
  // y=48 keeps a uniform 4px gap below the toggle (8..44) and above nav (88+).
  assert.match(
    css,
    /\[data-sidebar-scrollport\]\) > div:has\(> \[data-slot='sidebar\.session\.action'\]\)\s*\{[^}]*position:\s*absolute;[^}]*inset-block:\s*0 52px;[^}]*margin:\s*0\s*!important;/s,
  )
  assert.match(
    css,
    /\[data-sidebar-scrollport\]\) > div:has\(> \[data-slot='sidebar\.session\.action'\]\) > \[data-slot='sidebar\.session\.action'\] > button:first-child\s*\{[^}]*position:\s*absolute;[^}]*inset-block-start:\s*48px;[^}]*width:\s*36px;[^}]*height:\s*36px;/s,
  )
  // Additive session actions (e.g. DeepSeek chat import) drop the wide card
  // chrome and match the collapsed rail's flat 36x36 button and 18px glyph.
  assert.match(
    css,
    /\[data-sidebar-scrollport\]\) > div:has\(> \[data-slot='sidebar\.session\.action'\]\) > \[data-slot='sidebar\.session\.action'\] > button:not\(:first-child\)\s*\{[^}]*width:\s*36px;[^}]*height:\s*36px;[^}]*border:\s*0\.5px solid transparent;[^}]*background:\s*transparent;/s,
  )
  assert.match(
    css,
    /\[data-sidebar-scrollport\]\) > div:has\(> \[data-slot='sidebar\.session\.action'\]\) > \[data-slot='sidebar\.session\.action'\] > button:not\(:first-child\):hover\s*\{[^}]*background:\s*var\(--dsw-alias-interactive-bg-hover\);/s,
  )
  assert.match(
    css,
    /\[data-sidebar-scrollport\]\) > div:has\(> \[data-slot='sidebar\.session\.action'\]\) > \[data-slot='sidebar\.session\.action'\] > button:not\(:first-child\) svg,[\s\S]*?button:not\(:first-child\) svg\s*\{[^}]*width:\s*18px;[^}]*height:\s*18px;/s,
  )
  // Active entry gets an accent bar; the account launcher anchors to the foot.
  assert.match(css, /button\[aria-current='page'\]\)::before\s*\{[^}]*var\(--dsw-alias-state-business-primary\)/s)
  assert.match(css, /\[data-slot='sidebar\.settings'\]\)\s*\{[^}]*position:\s*absolute;[^}]*bottom:\s*8px;[^}]*width:\s*40px;/s)
  assert.match(css, /button\[aria-haspopup='menu'\] > span:not\(:first-child\)\s*\{[^}]*display:\s*none;/s)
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
    .filter(line => /^\S/.test(line) && line.trim().endsWith('{') && !line.startsWith('/*'))
  assert.ok(blockRules.length >= 12)
  for (const line of blockRules) {
    assert.ok(
      line.includes('[data-sidebar-scrollport]')
        || line.includes('[data-sidebar-toggle]')
        || line.includes("[data-sidebar-collapsed='true']")
        || line.includes('[data-mr-sidebar-snap]'),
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
  const notDsBot = String.raw`:not\(:has\(\.bt-title-toggle, \.bt-leftcol, \.bt-foot-account, \[data-bt-layout\], \[data-bt-motion\]\)\)`
  // Desktop Windows gives a collapsed sidebar a zero-width grid track and hides
  // its panelList/footArea. Restore a real 56px column without overwriting the
  // frame's inline grid tracks or disturbing a live right panel.
  assert.match(
    css,
    new RegExp(
      String.raw`html\[data-windows-titlebar\]${notDsBot} \[data-sidebar-collapsed='true'\]:not\(\[data-sidebar-drawer\]\) > div:has\(> \[data-slot='sidebar'\]\)\s*\{[^}]*width:\s*56px;[^}]*overflow:\s*visible;[^}]*var\(--dsw-specific-sidebar-fill\)`,
      's',
    ),
  )
  // AppFrame nests the main slot below CenterColumn > MainPanel. Matching only
  // a direct main-slot child leaves the centre at x=0 and overlaps the header
  // with the rail, so the selector must look through that wrapper.
  assert.match(
    css,
    /\[data-sidebar-collapsed='true'\]:not\(\[data-sidebar-drawer\]\) > div:has\(> div \[data-slot='main'\]\)\s*\{[^}]*margin-inline-start:\s*56px;/s,
  )
  assert.equal(
    css.includes("> div:has(> [data-slot='main']) {\n  margin-inline-start: 56px;"),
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
    /\[data-sidebar-collapsed='true'\][\s\S]*?\[data-sidebar-toggle\]::before\s*\{[^}]*width:\s*20px;[^}]*height:\s*20px;[^}]*mask-size:\s*20px 20px;/s,
  )
  // The real New Session button moves out of the caption into the rail's
  // second 36px slot, directly below the chat/collapse toggle.
  assert.match(
    css,
    /\[data-sidebar-collapsed='true'\][\s\S]*? > \[data-slot='sidebar\.session\.action'\] > button:first-child\s*\{[^}]*position:\s*absolute;[^}]*inset-block-start:\s*48px;[^}]*inset-inline-start:\s*10px;[^}]*width:\s*36px;[^}]*height:\s*36px;/s,
  )
  // Additive New Session actions move below the navigation instead of sitting
  // between the toggle and the panel list.
  assert.match(
    css,
    /\[data-sidebar-collapsed='true'\][\s\S]*? > div:has\(> \[data-slot='sidebar\.session\.action'\]\)\s*\{[^}]*order:\s*2;[^}]*flex:\s*none;[^}]*width:\s*56px;[^}]*margin:\s*0 0 52px;/s,
  )
  assert.match(
    css,
    /\[data-sidebar-collapsed='true'\][\s\S]*? > div:has\(> div > nav\)\s*\{[^}]*order:\s*1;[^}]*flex:\s*1 1 auto;[^}]*margin-top:\s*44px;/s,
  )
  // The original nav stays mounted and scrollable in the remaining flow space
  // rather than absolutely overlapping the actions.
  assert.match(
    css,
    /\[data-sidebar-collapsed='true'\][\s\S]*? > div > nav\s*\{[^}]*position:\s*static;[^}]*display:\s*flex;[^}]*flex:\s*1 1 auto;[^}]*gap:\s*4px;[^}]*width:\s*56px;[^}]*padding:\s*0 10px 52px;[^}]*overflow-y:\s*auto;/s,
  )
  assert.match(css, /\[data-sidebar-collapsed='true'\][\s\S]*? > div > nav > div\s*\{[^}]*width:\s*36px;/s)
  assert.match(css, /\[data-sidebar-collapsed='true'\][\s\S]*? > div > nav button\s*\{[^}]*height:\s*36px;/s)
  // The account/settings footer is restored too; it must not inherit the
  // Windows host's `display: none` on the collapsed foot area.
  assert.match(
    css,
    /\[data-sidebar-collapsed='true'\][\s\S]*? > div:has\(> div > \[data-slot='sidebar\.settings'\]\)\s*\{[^}]*position:\s*absolute;[^}]*bottom:\s*8px;[^}]*display:\s*flex;[^}]*width:\s*56px;/s,
  )
  // Both expanded and collapsed settings trigger rows share the same 4px
  // vertical margin so the account button never jumps vertically on toggle.
  assert.match(
    css,
    new RegExp(
      String.raw`\[data-sidebar-scrollport\][\s\S]*? > \[data-slot='sidebar\.settings'\] > div,\s*html\[data-windows-titlebar\]${notDsBot} \[data-sidebar-collapsed='true'\][\s\S]*? > \[data-slot='sidebar\.settings'\] > div\s*\{[^}]*margin:\s*4px 0;`,
      's',
    ),
  )
  // The rail is Windows-only and never affects the overlay drawer.
  assert.match(
    css,
    new RegExp(String.raw`html\[data-windows-titlebar\]${notDsBot} \[data-sidebar-collapsed='true'\]:not\(\[data-sidebar-drawer\]\)`),
  )
})

test('SIDEBAR_ACTIVITY_BAR_STYLES stays inert in DS Bot mode and styles Classic Agent mode return action', () => {
  const css = SIDEBAR_ACTIVITY_BAR_STYLES
  const notDsBot = ':not(:has(.bt-title-toggle, .bt-leftcol, .bt-foot-account, [data-bt-layout], [data-bt-motion]))'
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
  assert.match(css, new RegExp(String.raw`html\[data-windows-titlebar\]${escapeRegExp(notDsBot)},`))
  assert.match(css, new RegExp(String.raw`html${escapeRegExp(notDsBot)} \[data-slot='sidebar'\] > div:has\(\[data-sidebar-scrollport\]\)`))
  assert.match(
    css,
    new RegExp(
      String.raw`html\[data-windows-titlebar\]${escapeRegExp(notDsBot)} \[data-sidebar-collapsed='true'\]:not\(\[data-sidebar-drawer\]\) > div:has\(> \[data-slot='sidebar'\]\)\s*\{[^}]*width:\s*56px;`,
      's',
    ),
  )
  assert.match(
    css,
    new RegExp(
      String.raw`html\[data-windows-titlebar\]${escapeRegExp(notDsBot)} \[data-sidebar-collapsed='true'\]:not\(\[data-sidebar-drawer\]\) > div:has\(> div \[data-slot='main'\]\)\s*\{[^}]*margin-inline-start:\s*56px;`,
      's',
    ),
  )
  assert.match(
    css,
    new RegExp(
      String.raw`html\[data-windows-titlebar\]${escapeRegExp(notDsBot)} \[data-sidebar-collapsed='true'\][\s\S]*? > div:has\(> div > \[data-slot='sidebar\.settings'\]\)\s*\{`,
      's',
    ),
  )
  // Classic Agent mode renders button.bt-return (and fallback button.bt-settings-trigger);
  // keep them icon-only and clear of additive session actions.
  assert.match(css, /:is\([^\n]+\) button\.bt-return\s*\{[^}]*width:\s*36px;[^}]*height:\s*36px;/s)
  assert.match(css, /:has\(button\.bt-return\) > div:has\(> \[data-slot='sidebar\.session\.action'\]\)\s*\{[^}]*inset-block-end:\s*92px;/s)
  assert.match(css, /:has\(button\.bt-return\) > div:has\(> \[data-slot='sidebar\.session\.action'\]\)\s*\{[^}]*margin-bottom:\s*92px;/s)
  assert.match(css, /button\.bt-settings-trigger[\s\S]*?width:\s*36px;\s*height:\s*36px;/s)
  assert.match(
    css,
    /\[data-sidebar-scrollport\][^\n]*button\.bt-settings-trigger > \.bt-settings-trigger-label,\n[^\n]*\[data-sidebar-collapsed='true'\][^\n]*button\.bt-settings-trigger > \.bt-settings-trigger-label\s*\{\s*display:\s*none;\s*\}/s,
  )
})

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

test('mountActivityBarTitles mirrors aria-label to native title on hover and cleans up', () => {
  const prevDocument = globalThis.document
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
    const attrs = new Map([['aria-label', '插件']])
    const button = {
      getAttribute: name => attrs.get(name) ?? null,
      setAttribute: (name, value) => { attrs.set(name, value) },
      removeAttribute: name => { attrs.delete(name) },
    }
    const dispose = mountActivityBarTitles()
    assert.ok(handlers.has('pointerover') && handlers.has('focusin'))
    handlers.get('pointerover')({ target: { closest: () => button } })
    assert.equal(attrs.get('title'), '插件')
    // Non-activity-bar targets are ignored.
    const other = new Map([['aria-label', 'x']])
    handlers.get('pointerover')({ target: { closest: () => null } })
    assert.equal(other.has('title'), false)
    dispose()
    assert.equal(attrs.has('title'), false)
    assert.equal(handlers.size, 0)
  } finally {
    if (prevDocument === undefined) delete globalThis.document
    else globalThis.document = prevDocument
  }
})

test('mountPinnedNavWheelGuard stops propagation only while overflowing nav has scroll room', () => {
  const prevWindow = globalThis.window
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
  } finally {
    if (prevWindow === undefined) delete globalThis.window
    else globalThis.window = prevWindow
  }
})

test('mountSidebarSnapGuard marks sidebar-collapse commits only and cleans up', () => {
  const prevDocument = globalThis.document
  const prevObserver = globalThis.MutationObserver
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
  } finally {
    if (prevDocument === undefined) delete globalThis.document
    else globalThis.document = prevDocument
    if (prevObserver === undefined) delete globalThis.MutationObserver
    else globalThis.MutationObserver = prevObserver
  }
})

test('mountStylesheet injects combined styles into document.head and cleans up on dispose', () => {
  const prevDocument = globalThis.document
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
    assert.ok(appended[0].textContent.includes(SIDEBAR_ACTIVITY_BAR_STYLES))
    assert.ok(appended[0].textContent.includes(MESSAGE_RECALL_STYLES))
    assert.equal(removed, false)
    dispose()
    assert.equal(removed, true)
  } finally {
    if (prevDocument === undefined) delete globalThis.document
    else globalThis.document = prevDocument
  }
})

test('mountFootActionTooltipPlacement registers pointer/focus listeners and disposes them', () => {
  const prevDocument = globalThis.document
  const prevObserver = globalThis.MutationObserver
  const handlers = new Map()
  let observed = false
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
  globalThis.MutationObserver = class {
    observe() { observed = true }
    disconnect() { observed = false }
  }
  try {
    const dispose = mountFootActionTooltipPlacement()
    for (const type of ['pointerover', 'focusin', 'pointerout', 'focusout']) {
      assert.ok(handlers.has(type), `expected ${type} listener`)
    }
    dispose()
    assert.equal(handlers.size, 0)
    assert.equal(observed, false)
  } finally {
    if (prevDocument === undefined) delete globalThis.document
    else globalThis.document = prevDocument
    if (prevObserver === undefined) delete globalThis.MutationObserver
    else globalThis.MutationObserver = prevObserver
  }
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
