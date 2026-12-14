import test from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import renderer from 'react-test-renderer'
import { CopyButton } from '../src/shared/copy-button.js'

const { act } = renderer
const h = React.createElement

/** Run `body` with `navigator` replaced; Node's own navigator only has a getter. */
async function withNavigator(value, body) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  Object.defineProperty(globalThis, 'navigator', { value, configurable: true, writable: true })
  try {
    await body()
  } finally {
    if (original === undefined) delete globalThis.navigator
    else Object.defineProperty(globalThis, 'navigator', original)
  }
}

async function mount(props = {}) {
  let tree
  await act(async () => {
    tree = renderer.create(h(CopyButton, {
      text: '内容',
      label: '复制',
      copiedLabel: '已复制',
      className: 'dsh-mr-btn',
      ...props,
    }))
  })
  return tree
}

function button(tree) {
  return tree.root.find(node => node.type === 'button')
}

function label(tree) {
  return button(tree).props.children
}

test('copies the text and says so for a moment', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const written = []
  await withNavigator({ clipboard: { writeText: async text => { written.push(text) } } }, async () => {
    const tree = await mount()
    assert.equal(label(tree), '复制')
    await act(async () => { button(tree).props.onClick() })
    assert.deepEqual(written, ['内容'])
    assert.equal(label(tree), '已复制')
    await act(async () => { t.mock.timers.tick(1600) })
    assert.equal(label(tree), '复制')
    await act(async () => { tree.unmount() })
  })
})

test('reports a clipboard that is missing or refuses', async () => {
  const failed = []
  const onError = () => { failed.push('error') }
  await withNavigator({}, async () => {
    const tree = await mount({ onError })
    await act(async () => { button(tree).props.onClick() })
    assert.equal(label(tree), '复制')
    await act(async () => { tree.unmount() })
  })
  await withNavigator({ clipboard: { writeText: async () => { throw new Error('denied') } } }, async () => {
    const tree = await mount({ onError })
    await act(async () => { button(tree).props.onClick() })
    assert.equal(label(tree), '复制')
    await act(async () => { tree.unmount() })
  })
  assert.deepEqual(failed, ['error', 'error'])
})

test('a failure without a handler is swallowed', async () => {
  await withNavigator({}, async () => {
    const tree = await mount()
    await act(async () => { button(tree).props.onClick() })
    await act(async () => { tree.unmount() })
  })
})

test('unmounting clears the pending reset', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  await withNavigator({ clipboard: { writeText: async () => {} } }, async () => {
    const tree = await mount()
    await act(async () => { button(tree).props.onClick() })
    assert.equal(label(tree), '已复制')
    await act(async () => { tree.unmount() })
    t.mock.timers.tick(1600)
  })
})
