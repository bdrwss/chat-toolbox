import test from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import renderer from 'react-test-renderer'
import { zh, en } from '../../src/shared/strings.js'
import { ChatZhToggleButton } from '../../src/zh/zh-toggle.js'
import { setChatZhConfigWriter, setChatZhLive } from '../../src/zh/chat/live.js'

const { act } = renderer

test('the header shows three different line icons, the actual binding and the current translation channel', async () => {
  let tree
  const view = props => React.createElement(ChatZhToggleButton, { t: key => zh[key], ...props })
  setChatZhConfigWriter(async () => true)
  setChatZhLive({ ready: true, enabled: false })
  act(() => { tree = renderer.create(view({})) })
  const button = () => tree.root.findByType('button').props
  try {
    assert.equal(button()['aria-label'], zh['chatZh.toggleOff'], 'unknown availability should not claim a missing service')
    act(() => {
      tree.update(view({ shortcut: ' Alt+Q ' }))
      setChatZhLive({ translator: false, translatorMode: 'dictionary' })
    })
    const paths = new Set()
    for (const key of ['chatZh.toggleOff', 'chatZh.toggleBilingual', 'chatZh.toggleZh']) {
      assert.equal(button()['aria-label'], [zh[key], 'Alt+Q', zh['chatZh.dictionaryMode']].join(' · '))
      assert.equal(tree.root.findByType('svg').props['aria-hidden'], true)
      const path = tree.root.findByType('path').props
      assert.equal(path.stroke, 'currentColor')
      paths.add(path.d)
      await act(async () => { button().onClick(); await Promise.resolve() })
    }
    assert.equal(paths.size, 3)
    act(() => {
      setChatZhLive({ translator: true })
      tree.update(view({ disabled: true, t: key => en[key] }))
    })
    assert.equal(button()['aria-label'], en['chatZh.toggleOff'])
    assert.equal(button()['aria-disabled'], true)
    assert.equal(button().onClick, undefined)
    assert.equal(typeof button().onFocus, 'function', 'the explanation remains available on focus')
  } finally {
    act(() => { tree.unmount() })
  }
})
