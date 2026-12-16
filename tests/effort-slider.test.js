import test from 'node:test'
import assert from 'node:assert/strict'
import { effortScale } from '../src/effort-slider.js'

function scale(provider, defaultEffort, reasoningEffort) {
  const efforts = ['off', 'low', 'high'].map(id => ({ id, name: id.toUpperCase() }))
  return effortScale({ current: { provider, model: 'm', reasoningEffort },
    groups: [{ id: provider, models: [{ id: 'm', reasoning: { efforts, defaultEffort } }] }] }, () => 'Default')
}

test('model default, explicit selection and provider default map to distinct ticks', () => {
  assert.equal(scale('custom', 'low').index, 1)
  assert.equal(scale('custom', 'low', 'high').index, 2)
  assert.equal(scale('custom').index, 0)
  assert.deepEqual(scale('custom').levels.map(l => l.name), ['Default', 'OFF', 'LOW', 'HIGH'])
})

test('official routes hide off unless it is the default and unknown choices fall back', () => {
  for (const provider of ['deepseek-account', 'deepseek-official']) {
    assert.deepEqual(scale(provider, 'low').levels.map(l => l.id), ['low', 'high'])
    assert.equal(scale(provider, 'off').levels[0].id, 'off')
    assert.equal(scale(provider, 'low', 'unknown'), null)
  }
  assert.equal(effortScale({ current: null }), null)
  assert.equal(effortScale({ current: { provider: 'x' }, groups: [] }), null)
})
