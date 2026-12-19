import test from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import renderer from 'react-test-renderer'
import { CodingTools } from '../src/coding-tools.js'

const { act } = renderer

test('coding panel waits for confirmation and drops prior session content', async () => {
  const calls = []
  const report = async (req, signal) => {
    calls.push({ req, signal })
    return { records: [{ seq: 1, summary: 'private', kind: 'task', source: 'user', status: 'pending' }], token: 'snapshot', summary: 'preview' }
  }
  const render = sessionId => React.createElement(CodingTools, { sessionId, records: report, t: key => key })
  let tree
  await act(async () => { tree = renderer.create(render('s')) })
  const click = key => act(async () => { tree.root.findAllByType('button').find(b => b.children.includes('continuity.' + key)).props.onClick() })
  await act(async () => tree.root.findByType('select').props.onChange({ target: { value: 'records' } }))
  await click('resume')
  assert.match(JSON.stringify(tree.toJSON()), /preview/)
  assert.equal(calls.length, 1)
  await click('confirm')
  assert.deepEqual(calls[1].req, { sessionId: 's', action: 'resume', token: 'snapshot' })
  await click('clear')
  assert.equal(calls.length, 2)
  await click('confirm')
  assert.equal(calls[2].req.action, 'clear')
  await act(async () => tree.update(render('other')))
  assert.ok(calls[2].signal.aborted)
  assert.doesNotMatch(JSON.stringify(tree.toJSON()), /preview|private/)
  await act(async () => tree.unmount())
})

test('panel loads on demand, filters, cancels pending refresh and resets on session switch', async () => {
  const calls = []
  const report = (req, signal) => new Promise(resolve => calls.push({ req, signal, resolve }))
  const render = sessionId => React.createElement(CodingTools, { sessionId, acceptance: report, t: key => key })
  let tree
  await act(async () => { tree = renderer.create(render('s')) })
  const click = key => act(async () => { tree.root.findAllByType('button').find(b => b.children.includes('acceptance.' + key)).props.onClick() })
  assert.equal(calls.length, 0)
  await act(async () => tree.root.findByType('select').props.onChange({ target: { value: 'acceptance' } }))
  const items = ['pending', 'verified'].map(status => ({ description: 'private', evidence: [], status, kind: 'test' }))
  await act(async () => calls[0].resolve({ items }))
  assert.equal(tree.root.findAllByType('details').length, 2)
  await click('remaining')
  assert.equal(tree.root.findAllByType('details').length, 1)
  await click('refresh')
  await act(async () => tree.update(render('other')))
  assert.ok(calls[1].signal.aborted)
  await act(async () => calls[1].resolve({ items }))
  assert.doesNotMatch(JSON.stringify(tree.toJSON()), /private/)
  await act(async () => tree.unmount())
})
