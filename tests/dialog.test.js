import test from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import renderer from 'react-test-renderer'
import { ConfirmDialog, Modal } from '../src/shared/dialog.js'

const { act } = renderer
const h = React.createElement

/** Concatenated text of one rendered node, instances included. */
function textOf(node) {
  if (node === null || node === undefined) return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join(' ')
  if (Array.isArray(node.children)) return textOf(node.children)
  return ''
}

/** Mount one dialog and let its effects run before the test looks at it. */
async function mount(props = {}, children = h('p', null, '正文'), options) {
  let tree
  await act(async () => {
    tree = renderer.create(h(Modal, {
      title: '详情',
      titleId: 'dialog-title',
      closeLabel: '关闭弹窗',
      onClose: () => {},
      ...props,
    }, children), options)
  })
  return tree
}

function dialogOf(tree) {
  return tree.root.find(node => node.props.role === 'dialog')
}

function backdropOf(tree) {
  return tree.root.find(node => typeof node.props.className === 'string'
    && node.props.className.includes('dsh-ct-dialog-backdrop'))
}

function buttonByText(tree, label) {
  return tree.root.find(node => node.type === 'button' && textOf(node.props.children) === label)
}

test('a dialog names itself and closes from its button or a press on the backdrop', async () => {
  const closed = []
  const tree = await mount({ onClose: () => { closed.push('close') } })
  const dialog = dialogOf(tree)
  assert.equal(dialog.props['aria-modal'], 'true')
  assert.equal(dialog.props['aria-labelledby'], 'dialog-title')
  assert.equal(tree.root.find(node => node.props.id === 'dialog-title').props.children, '详情')
  assert.ok(textOf(tree.toJSON()).includes('正文'))

  tree.root.find(node => node.props['aria-label'] === '关闭弹窗').props.onClick()
  const backdrop = backdropOf(tree)
  backdrop.props.onMouseDown({ target: backdrop, currentTarget: backdrop })
  // A press that starts inside the panel must not cancel.
  backdrop.props.onMouseDown({ target: dialog, currentTarget: backdrop })
  assert.deepEqual(closed, ['close', 'close'])
  await act(async () => { tree.unmount() })
})

test('a dialog without a footer renders none', async () => {
  const tree = await mount()
  assert.equal(tree.root.findAll(node => typeof node.props.className === 'string'
    && node.props.className.includes('dsh-ct-dialog-foot')).length, 0)
  await act(async () => { tree.unmount() })
})

test('a busy dialog cannot be closed', async () => {
  const closed = []
  const tree = await mount({ busy: true, onClose: () => { closed.push('close') } })
  const close = tree.root.find(node => node.props['aria-label'] === '关闭弹窗')
  assert.equal(close.props.disabled, true)
  close.props.onClick()
  const backdrop = backdropOf(tree)
  backdrop.props.onMouseDown({ target: backdrop, currentTarget: backdrop })
  assert.deepEqual(closed, [])
  await act(async () => { tree.unmount() })
})

test('Escape cancels the dialog unless it is busy', async () => {
  const previous = globalThis.window
  const listeners = []
  globalThis.window = {
    addEventListener(type, fn, capture) { listeners.push({ type, fn, capture }) },
    removeEventListener(type, fn) {
      const at = listeners.findIndex(entry => entry.fn === fn)
      if (at !== -1) listeners.splice(at, 1)
    },
  }
  const escape = () => ({
    key: 'Escape',
    defaultPrevented: false,
    isComposing: false,
    preventDefault() {},
    stopImmediatePropagation() {},
  })
  try {
    const closed = []
    const tree = await mount({ onClose: () => { closed.push('close') } })
    assert.equal(listeners.length, 1)
    assert.equal(listeners[0].type, 'keydown')
    assert.equal(listeners[0].capture, true)
    listeners[0].fn(escape())
    // Another key, an already handled Escape, and an IME composition are left alone.
    listeners[0].fn({ ...escape(), key: 'Enter' })
    listeners[0].fn({ ...escape(), defaultPrevented: true })
    listeners[0].fn({ ...escape(), isComposing: true })
    assert.deepEqual(closed, ['close'])

    await act(async () => {
      tree.update(h(Modal, {
        title: '详情', titleId: 'dialog-title', closeLabel: '关闭弹窗', busy: true,
        onClose: () => { closed.push('close') },
      }))
    })
    listeners[0].fn(escape())
    assert.deepEqual(closed, ['close'])

    await act(async () => { tree.unmount() })
    assert.equal(listeners.length, 0)
  } finally {
    if (previous === undefined) delete globalThis.window
    else globalThis.window = previous
  }
})

test('with a DOM the dialog locks the page, keeps Tab inside, and returns the focus', async () => {
  const previousDocument = globalThis.document
  const previousWindow = globalThis.window
  const focused = []
  const opener = { isConnected: true, focus() { focused.push('opener') } }
  const first = { focus() { focused.push('first') } }
  const last = { focus() { focused.push('last') } }
  const panel = {
    contains: node => node === first || node === last,
    querySelector: () => first,
    querySelectorAll: () => [first, last],
    focus() { focused.push('panel') },
  }
  // The test renderer treats a portal container as a node with a children list
  // and asks it for the mock of every host element below the portal.
  const createNodeMock = element => (element.props.role === 'dialog' ? panel : null)
  globalThis.document = {
    body: { nodeType: 1, style: { overflow: 'auto' }, children: [], createNodeMock },
    activeElement: opener,
  }
  globalThis.window = { addEventListener() {}, removeEventListener() {} }
  const tab = (shiftKey = false) => ({ key: 'Tab', shiftKey, preventDefault() {} })
  try {
    const tree = await mount()
    assert.equal(globalThis.document.body.style.overflow, 'hidden')
    assert.deepEqual(focused, ['first'], 'focus moves to the first control of the panel')

    const dialog = dialogOf(tree)
    globalThis.document.activeElement = first
    dialog.props.onKeyDown(tab())
    assert.deepEqual(focused, ['first', 'last'])
    globalThis.document.activeElement = last
    dialog.props.onKeyDown(tab())
    assert.deepEqual(focused, ['first', 'last', 'first'])
    globalThis.document.activeElement = first
    dialog.props.onKeyDown(tab(true))
    assert.deepEqual(focused, ['first', 'last', 'first', 'last'])
    // Focus that is not on a control of the panel comes back to the first one.
    globalThis.document.activeElement = opener
    dialog.props.onKeyDown(tab())
    assert.deepEqual(focused, ['first', 'last', 'first', 'last', 'first'])
    // Any other key is left to the control that has the focus.
    dialog.props.onKeyDown({ key: 'Enter', preventDefault() { throw new Error('not prevented') } })

    // Chromium can keep the disabled Save button active until the next frame.
    const saving = busy => act(async () => { tree.update(h(Modal, { title: '详情', busy })) })
    last.disabled = true
    globalThis.document.activeElement = last
    await saving(true)
    assert.equal(focused.at(-1), 'panel')
    last.disabled = false
    globalThis.document.activeElement = panel
    panel.querySelector = selector => selector.includes('aria-invalid') ? last : first
    await saving(false)
    assert.equal(focused.at(-1), 'last', 'a failed save returns focus to the invalid field')

    await act(async () => { tree.unmount() })
    assert.equal(focused.at(-1), 'opener')
    assert.equal(globalThis.document.body.style.overflow, 'auto', 'the page scroll is restored')
  } finally {
    if (previousDocument === undefined) delete globalThis.document
    else globalThis.document = previousDocument
    if (previousWindow === undefined) delete globalThis.window
    else globalThis.window = previousWindow
  }
})

test('a panel that owns the focus keeps it, and a panel with nothing to focus takes it', async () => {
  const previousDocument = globalThis.document
  const previousWindow = globalThis.window
  const focused = []
  const opener = { isConnected: true, focus() { focused.push('opener') } }
  const panel = {
    contains: node => node === opener,
    querySelector: () => null,
    querySelectorAll: () => [],
    focus() { focused.push('panel') },
  }
  const createNodeMock = element => (element.props.role === 'dialog' ? panel : null)
  globalThis.document = {
    body: { nodeType: 1, style: {}, children: [], createNodeMock },
    activeElement: opener,
  }
  globalThis.window = { addEventListener() {}, removeEventListener() {} }
  try {
    const tree = await mount()
    assert.deepEqual(focused, [], 'a control that already has the focus keeps it')
    dialogOf(tree).props.onKeyDown({ key: 'Tab', shiftKey: false, preventDefault() {} })
    assert.deepEqual(focused, ['panel'], 'with nothing to focus, the panel itself takes it')
    await act(async () => { tree.unmount() })
    assert.deepEqual(focused, ['panel', 'opener'])
  } finally {
    if (previousDocument === undefined) delete globalThis.document
    else globalThis.document = previousDocument
    if (previousWindow === undefined) delete globalThis.window
    else globalThis.window = previousWindow
  }
})

test('a confirmation names the action and reports which button was chosen', async () => {
  const chosen = []
  let tree
  await act(async () => {
    tree = renderer.create(h(ConfirmDialog, {
      title: '删除专家「法律审阅」？',
      titleId: 'confirm-title',
      message: '此操作无法撤销。',
      confirmLabel: '确认删除',
      cancelLabel: '取消',
      closeLabel: '关闭弹窗',
      onConfirm: () => { chosen.push('confirm') },
      onCancel: () => { chosen.push('cancel') },
    }))
  })
  const text = textOf(tree.toJSON())
  assert.ok(text.includes('删除专家「法律审阅」？'))
  assert.ok(text.includes('此操作无法撤销。'))
  const confirm = buttonByText(tree, '确认删除')
  assert.ok(confirm.props.className.includes('dsh-ct-btn-danger'))
  confirm.props.onClick()
  buttonByText(tree, '取消').props.onClick()
  tree.root.find(node => node.props['aria-label'] === '关闭弹窗').props.onClick()
  assert.deepEqual(chosen, ['confirm', 'cancel', 'cancel'])
  await act(async () => { tree.unmount() })
})
