import test from 'node:test'
import assert from 'node:assert/strict'
import { act, h, renderPage, textOf } from './fixtures/hub-ui.js'
import { ToastViewport, useToasts } from '../src/shared/toast.js'

/** Mount the viewport with its hook and hand the hook's API to the test. */
async function mount(api) {
  function Probe() {
    const toasts = useToasts()
    Object.assign(api, toasts)
    return h(ToastViewport, { toasts: toasts.toasts, onDismiss: toasts.dismiss, closeLabel: '关闭提示' })
  }
  return renderPage(Probe, {})
}

test('the live region stays mounted while empty and shows a pushed toast', async () => {
  const api = {}
  const tree = await mount(api)
  const region = tree.root.find(node => node.props.role === 'status')
  assert.equal(region.props['aria-live'], 'polite')
  assert.equal(textOf(tree.toJSON()), '')

  await act(async () => { api.push('ok', '已保存') })
  assert.ok(textOf(tree.toJSON()).includes('已保存'))
  const toast = tree.root.find(node => typeof node.props.className === 'string'
    && node.props.className.includes('dsh-ct-toast-ok'))
  assert.equal(toast.props.role, undefined, 'only a failure is announced assertively')

})

test('a toast can be dismissed by hand, and an empty or missing text is ignored', async () => {
  const api = {}
  const tree = await mount(api)
  await act(async () => { api.push('ok', '') })
  await act(async () => { api.push('ok', undefined) })
  assert.equal(textOf(tree.toJSON()), '')

  await act(async () => { api.push('error', '保存失败') })
  const toast = tree.root.find(node => typeof node.props.className === 'string'
    && node.props.className.includes('dsh-ct-toast-error'))
  assert.equal(toast.props.role, 'alert')
  await act(async () => {
    tree.root.find(node => node.props['aria-label'] === '关闭提示').props.onClick()
  })
  assert.equal(textOf(tree.toJSON()).includes('保存失败'), false)
})

test('only the newest toasts stay visible', async () => {
  const api = {}
  const tree = await mount(api)
  await act(async () => {
    for (const text of ['一', '二', '三', '四']) api.push('ok', text)
  })
  const text = textOf(tree.toJSON())
  assert.equal(text.includes('一'), false)
  assert.ok(text.includes('二') && text.includes('三') && text.includes('四'))
})

test('a burst keeps timers only for visible toasts and ignores late replies after unmount', async () => {
  const api = {}, tree = await mount(api), pending = new Set()
  const { setTimeout, clearTimeout } = globalThis
  try {
    globalThis.setTimeout = fn => { pending.add(fn); return fn }
    globalThis.clearTimeout = fn => pending.delete(fn)
    await act(async () => { for (let i = 0; i < 100; i++) api.push('ok', String(i)) })
    assert.equal(pending.size, 3)
    await act(async () => { tree.unmount() })
    api.push('error', 'late')
    assert.equal(pending.size, 0)
  } finally { Object.assign(globalThis, { setTimeout, clearTimeout }) }
})

test('a toast dismisses itself, and a failure stays twice as long', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const api = {}
  const tree = await mount(api)
  await act(async () => { api.push('ok', '已保存') })
  await act(async () => { api.push('error', '保存失败') })
  await act(async () => { t.mock.timers.tick(4000) })
  let text = textOf(tree.toJSON())
  assert.equal(text.includes('已保存'), false)
  assert.ok(text.includes('保存失败'))
  await act(async () => { t.mock.timers.tick(4000) })
  assert.equal(textOf(tree.toJSON()).includes('保存失败'), false)
})

test('unmounting clears the pending dismissals', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const api = {}
  const tree = await mount(api)
  await act(async () => { api.push('ok', '已保存') })
  await act(async () => { tree.unmount() })
  t.mock.timers.tick(8000)
  assert.deepEqual(api.toasts.map(toast => toast.text), ['已保存'])
})

test('with a DOM the toasts render into the page body', async () => {
  const previous = globalThis.document
  // The test renderer treats a portal container as a node with a children list.
  globalThis.document = { body: { nodeType: 1, children: [], createNodeMock: () => null } }
  try {
    const api = {}
    const tree = await mount(api)
    await act(async () => { api.push('ok', '已保存') })
    // The toast lives under the portal container, not under the tree's root.
    const toast = tree.root.find(node => typeof node.props.className === 'string'
      && node.props.className.includes('dsh-ct-toast-ok'))
    assert.ok(textOf(toast.children).includes('已保存'))
    await act(async () => { tree.unmount() })
  } finally {
    if (previous === undefined) delete globalThis.document
    else globalThis.document = previous
  }
})
