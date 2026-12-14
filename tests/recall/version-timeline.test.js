import test from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import renderer from 'react-test-renderer'
import { HeaderQuickRecallButton } from '../../src/recall/header-recall.js'
import { RecallableUserNodeView } from '../../src/recall/message-node.js'
import { PendingSteeringDock } from '../../src/recall/pending-dock.js'
import { recallZh } from '../../src/recall/locale.js'
import { zh } from '../../src/shared/strings.js'
import { textOf } from '../fixtures/ui-fixtures.js'

const { act } = renderer
const h = React.createElement
const dict = { ...zh, ...recallZh }
const t = (key, params) => dict[key].replace(/{(\w+)}/g, (_, name) => params[name])
const history = {
  currentId: 'now',
  versions: [
    { id: 'now', parentId: 'root', title: '当前对话', at: 3, preview: '当前内容', messageCount: 4, archived: false },
    { id: 'root', title: '初始对话', at: 1, preview: '原始内容', messageCount: 8, archived: true },
    { id: 'other', parentId: 'root', title: '其他分支', at: 2, preview: '另一个版本', messageCount: 2, archived: true },
  ],
}
const state = { busySessionId: null, busyTargetKey: null, undoing: false }
const user = { kind: 'user', data: { seq: 1, source: { kind: 'user' }, content: [] } }
const common = {
  sessionId: 'now', t,
  recallStore: { getSnapshot: () => state, subscribe: () => () => {} },
  useSession: selector => selector({ subagent: null, removed: false }),
  useChat: selector => selector({ order: ['a'], nodes: new Map([['a', user]]) }),
  useProjection: () => ({}), useAccess: () => true,
}

async function renderHistory(ctx, props = {}) {
  const log = []
  const defaults = {
    ...common,
    versions: async (request, signal) => { log.push(['query', request, signal.aborted]); return history },
    restoreVersion: async (request, signal) => { log.push(['restore', request, signal.aborted]); return { sessionId: 'result' } },
    openSession: async (id, signal) => { log.push(['open', id, signal.aborted]); return true },
    ...props,
  }
  let tree
  act(() => { tree = renderer.create(h(HeaderQuickRecallButton, defaults)) })
  ctx.after(() => act(() => { tree.unmount() }))
  const root = tree.root
  const button = label => root.find(node => node.type === 'button' && textOf(node) === label)
  const trigger = root.find(node => node.type === 'button' && node.props['data-recall-trigger'] === 'versions')
  assert.equal(trigger.props['aria-label'], t('versions.title'))
  assert.equal(log.length, 0, 'loading is lazy')
  await act(async () => { trigger.props.onClick() })
  const click = label => act(async () => { await button(label).props.onClick() })
  return { tree, root, defaults, button, click, log }
}

test('timeline compares branches, follows keyboard and pointer selection, and opens the RPC result', async ctx => {
  const { root, log, click } = await renderHistory(ctx)
  assert.deepEqual(log, [['query', { sessionId: 'now' }, false]])
  const list = root.findByProps({ role: 'listbox' })
  const options = list.findAllByProps({ role: 'option' })
  assert.deepEqual(options.map(node => node.props['data-version-id']), ['now', 'other', 'root'])
  assert.equal(options[0].props['aria-current'], true)
  assert.equal(options[2].props['aria-selected'], true)
  assert.match(textOf(options[1]), /从版本 1 分支/)
  assert.match(textOf(root), /当前内容.*原始内容.*\+4.*不会改动磁盘上的文件/)
  const key = key => act(() => list.props.onKeyDown({ key, preventDefault() {}, stopPropagation() {} }))
  key('ArrowUp')
  assert.equal(list.props['aria-activedescendant'], options[1].props.id)
  assert.match(textOf(root), /另一个版本.*-2/)
  key('Home')
  assert.equal(root.findAllByProps({ 'data-primary': 'true' }).length, 0, 'no restore for current session')
  act(() => options[1].props.onClick())
  await click('恢复此版本')
  assert.deepEqual(log.slice(1), [
    ['restore', { sessionId: 'now', versionId: 'other' }, false], ['open', 'result', false],
  ])
  assert.equal(root.findAllByProps({ role: 'dialog' }).length, 0)
})

test('the injected workspace can open the restored session, with the root first on tied timestamps', async ctx => {
  const opened = []
  const { root, click } = await renderHistory(ctx, {
    versions: async () => ({ currentId: 'now', versions: [{ ...history.versions[0], at: 1 }, history.versions[1]] }),
    openSession: undefined,
    uiWorkspace: { openSession(id) { opened.push(id) } },
  })
  assert.match(textOf(root.findByProps({ role: 'listbox' })), /V2.*从版本 1 分支.*V1/)
  await click('恢复此版本')
  assert.deepEqual(opened, ['result'])
})

test('load and restore failures stay visible, a navigation retry does not restore twice', async ctx => {
  let loads = 0, restores = 0, opens = 0
  const { root, click } = await renderHistory(ctx, {
    versions: async () => { if (++loads === 1) throw new Error('offline'); return history },
    restoreVersion: async () => { if (++restores === 1) return null; return { sessionId: 'restored' } },
    openSession: async () => ++opens > 1,
  })
  const error = () => textOf(root.findByProps({ role: 'alert' }))
  assert.equal(error(), t('versions.loadError'))
  await click('重试')
  await click('恢复此版本')
  assert.equal(error(), t('versions.restoreError'))
  assert.equal(opens, 0)
  await click('恢复此版本')
  assert.equal(error(), t('versions.openError'))
  await click('重新打开会话')
  assert.equal(restores, 2)
  assert.equal(opens, 2)
  assert.equal(root.findAllByProps({ role: 'dialog' }).length, 0)
})

test('cancel aborts a pending restore and ignores a late success', async ctx => {
  const pending = Promise.withResolvers()
  let signal
  const { root, button, click, log } = await renderHistory(ctx, {
    restoreVersion: (_, requestSignal) => { signal = requestSignal; return pending.promise },
  })
  act(() => { void button('恢复此版本').props.onClick() })
  assert.equal(button('正在恢复…').props.disabled, true)
  await click('取消')
  assert.equal(signal.aborted, true)
  await act(async () => { pending.resolve({ sessionId: 'stale' }) })
  assert.equal(log.length, 1, 'no navigation after cancel')
  assert.equal(root.findAllByProps({ role: 'dialog' }).length, 0)
})

test('changing sessions discards a pending history query, even on a blank replacement', async ctx => {
  const pending = Promise.withResolvers()
  let signal
  const { root, defaults, tree } = await renderHistory(ctx, {
    useChat: () => false,
    versions: (_, requestSignal) => { signal = requestSignal; return pending.promise },
  })
  assert.equal(textOf(root.findByProps({ role: 'status' })), t('versions.loading'))
  act(() => tree.update(h(HeaderQuickRecallButton, { ...defaults, sessionId: 'elsewhere' })))
  assert.equal(signal.aborted, true)
  await act(async () => { pending.resolve(history) })
  assert.equal(root.findAllByProps({ role: 'dialog' }).length, 0)
})

test('current session alone offers no restore action', async ctx => {
  const { root } = await renderHistory(ctx, { versions: async () => ({ ...history, versions: [history.versions[0]] }) })
  assert.equal(textOf(root.findByProps({ role: 'status' })), t('versions.empty'))
  assert.equal(root.findAllByProps({ 'data-primary': 'true' }).length, 0)
})

test('read-only and subagent actions retain keyboard and hover explanations without activating', async ctx => {
  const { root, button } = await renderHistory(ctx, { useAccess: () => false })
  assert.equal(button('恢复此版本').props.disabled, true)
  assert.match(textOf(root), /无权撤回/)
  const check = (view, trigger, reason) => {
    const action = view.find(node => node.type === 'button' && node.props['data-recall-trigger'] === trigger)
    assert.equal(action.props['aria-disabled'], true)
    assert.equal(action.props['aria-label'], t(reason))
    assert.equal(action.props.onClick, undefined)
    assert.equal(typeof action.props.onFocus, 'function')
    assert.equal(typeof action.props.onMouseEnter, 'function')
  }
  check(root, 'header-latest', 'error.forbidden')
  let tree
  act(() => {
    tree = renderer.create(h(React.Fragment, null,
      h(RecallableUserNodeView, { ...common, node: user, renderFactorySlot: () => null, useSession: f => f({ subagent: {} }) }),
      h(PendingSteeringDock, { ...common, useAccess: () => false, useProjection: () => ({ 'next-step': [{ ...user.data, id: 1 }] }) })))
  })
  ctx.after(() => act(() => { tree.unmount() }))
  check(tree.root, 'message', 'error.subagentUnsupported')
  check(tree.root, 'pending-steering', 'error.forbidden')
})

test('source header prefers the host chain and falls back to the supplied label if the slot is unavailable', ctx => {
  const source = { kind: 'schedule', title: '每日汇总' }
  const props = {
    ...common, node: { ...user, data: { ...user.data, source } }, ownsBeforeSlot: false,
    renderFactorySlot: () => h('span', null, '正文'),
  }
  let tree
  act(() => { tree = renderer.create(h(RecallableUserNodeView, { ...props, renderSlotChain: () => null })) })
  ctx.after(() => act(() => { tree.unmount() }))
  assert.equal(textOf(tree.root), '每日汇总正文')
  act(() => tree.update(h(RecallableUserNodeView, { ...props, renderSlotChain(name, owner) {
    assert.equal(name, 'conversation.chat.user.before')
    assert.equal(owner.source, source)
    return h('span', null, '原生来源')
  } })))
  assert.equal(textOf(tree.root), '原生来源正文')
})
