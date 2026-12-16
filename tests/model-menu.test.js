import test from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import { act, create } from 'react-test-renderer'
import { ModelLabel, TeamSwitch, displayName } from '../src/model-menu.js'

test('only the trigger shortens the first middle-dot suffix, preserving badges and catalog data', () => {
  const model = Object.freeze({ id: 'm', name: 'GPT-6.3 Astra   · ChatGPT · Extra' })
  assert.equal(ModelLabel({ model, placement: 'trigger' }), 'GPT-6.3 Astra')
  for (const placement of ['menu', 'option']) assert.equal(ModelLabel({ model, placement }), model.name)
  assert.equal(displayName('  Model.1  ', 'trigger'), '  Model.1  ')
  assert.equal(displayName(' A·B', 'trigger'), ' A')
  const badge = { text: 'Beta', tone: 'info' }
  const view = ModelLabel({ model: { ...model, badge }, placement: 'trigger', resolveText: s => s })
  assert.deepEqual(view.props.children.map(c => c.props.children), ['Beta', 'GPT-6.3 Astra'])
})

test('team switch follows session state, handles failure, retries and keeps official disable confirmation', async () => {
  const calls = []
  let enabled = false, selection = { lastUsed: null }, child = false
  const render = (locked = false) => React.createElement(TeamSwitch, {
    useSession: () => child, useSessions: () => false, locked,
    useProjection: key => key === 'agentTeam' ? { enabled } : selection,
    t: (key, params) => params?.message ?? key,
    reportFailure: message => calls.push(message), dismiss: () => calls.push('dismiss'),
    actions: { requestDisableConfirmation: () => calls.push('confirm'),
      selectTeamMode: async value => { calls.push(value); return calls.length === 1 ? 'failed' : null } },
  })
  const view = create(render())
  const button = () => view.root.findByProps({ role: 'switch' }).props
  const click = () => act(async () => { await button().onClick() })
  await click()
  assert.equal(button()['aria-checked'], false)
  await click()
  enabled = true
  view.update(render())
  assert.equal(button()['aria-checked'], true)
  await click()
  selection = { lastUsed: {} }
  view.update(render())
  await click()
  assert.deepEqual(calls, [true, 'failed', true, false, 'dismiss', 'confirm'])
  view.update(render(true))
  assert.equal(button().disabled, true)
  selection = undefined
  view.update(render())
  assert.equal(button().disabled, true)
  child = true
  view.update(render())
  assert.equal(view.toJSON(), null)
  view.unmount()
})
