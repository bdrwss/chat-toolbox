import test from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import renderer from 'react-test-renderer'
import { ReviewCards } from '../src/review/cards.js'
import { createReviewController } from '../src/review/client.js'

const { act } = renderer
const t = key => key

test('review cards sort, select, ignore, restore and remain scoped to one session', async () => {
  const findings = ['low', 'critical', 'medium'].map((severity, i) => ({ severity, title: severity, file: 'example.js',
    ...(i === 2 ? { status: 'stale' } : { id: severity, status: 'pending' }) }))
  const controller = createReviewController({ t, cards: true, review: async () => ({ ok: true, value: { findings } }) })
  const render = sessionId => React.createElement(ReviewCards, { sessionId, controller, t })
  let tree
  await act(async () => { tree = renderer.create(render('a')); controller.start('a') })
  const inputs = () => tree.root.findAllByType('input')
  const click = key => act(() => tree.root.findAllByType('button').find(b => b.children.includes('review.' + key)).props.onClick())
  assert.equal(controller.getSnapshot('a').rows[0].severity, 'critical')
  assert.equal(inputs()[1].props.disabled, true)
  act(() => inputs()[0].props.onChange())
  assert.ok(inputs()[0].props.checked)
  click('ignore')
  assert.ok(!inputs()[0].props.checked && inputs()[0].props.disabled)
  click('restore')
  assert.ok(!inputs()[0].props.disabled)
  act(() => tree.update(render('b')))
  assert.equal(tree.toJSON(), null)
  act(() => tree.update(render('a')))
  act(() => controller.show('a', false))
  assert.equal(inputs().length, 0)
  act(() => tree.root.findByType('button').props.onClick())
  click('clear')
  assert.equal(tree.toJSON(), null)
  act(() => tree.unmount())
  controller.dispose()
})
