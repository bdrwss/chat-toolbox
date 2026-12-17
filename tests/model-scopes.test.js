import test from 'node:test'
import assert from 'node:assert/strict'
import { Context } from '@deepseek-ai/cordis'
import { createFeatureScopes } from '../src/shared/feature-scopes.js'
import { mountEffortSlider } from '../src/effort-slider.js'
import { mountModelMenu } from '../src/model-menu.js'

/**
 * Regression: a scope mount callback must never return ctx.inject(...). Cordis
 * reads a callback's return value as the effect's cleanup function; an inject
 * fiber there throws "Invalid effect" and is swallowed by feature-scopes, so the
 * model-menu enhancers silently vanished on real DSH. These tests use a REAL
 * Context so that behaviour is caught, not a permissive stub.
 */
async function harness(t) {
  const root = new Context()
  const slots = new Map()
  const registered = () => [...slots.keys()]
  root.provide('slots', {
    [Symbol.for('cordis.tracker')]: { property: 'ctx' },
    inject(name, run) { return this.ctx.effect(run, name) },
    register(options) {
      const key = options.name + '/' + (options.id ?? options.key)
      slots.set(key, options)
      return () => { slots.delete(key) }
    },
    entries() { return [] },
    entriesOfSlot() { return [] },
  })
  root.provide('modelDirectories', {
    directoryFor: () => ({ store: { subscribe: () => () => {}, getSnapshot: () => ({}) } }),
  })
  root.provide('remote.agentTeams', {})
  root.provide('locale', { resolveText: text => text })
  t.after(async () => { await root.fiber.dispose() })
  return { root, slots, registered }
}

const settle = () => new Promise(resolve => setTimeout(resolve, 30))

test('model enhancers mount through real cordis feature scopes (no Invalid effect)', async t => {
  const h = await harness(t)
  const scopes = createFeatureScopes(h.root)
  // The exact production wiring: dependencies declared on the scope, and the
  // mount callback returns nothing (not a nested inject fiber).
  scopes.set('effortSlider', true, ['modelDirectories'], ctx => { mountEffortSlider(ctx) })
  scopes.set('modelLabel', true, undefined, ctx => { mountModelMenu(ctx, { labelEnabled: true, teamEnabled: false }) })
  scopes.set('agentTeam', true, ['remote.agentTeams'], ctx => { mountModelMenu(ctx, { labelEnabled: false, teamEnabled: true }) })
  await settle()
  const keys = h.registered()
  assert.ok(keys.includes('conversation.input.model.options/chat-toolbox-effort'), 'effort slider mounted: ' + keys.join(', '))
  assert.ok(keys.includes('conversation.input.model.label/undefined'), 'model label mounted: ' + keys.join(', '))
  assert.ok(keys.includes('conversation.input.model.options/agent-team'), 'agent team mounted: ' + keys.join(', '))
  await scopes.dispose()
  await settle()
  assert.deepEqual(h.registered(), [], 'all model slots released on dispose')
})

test('a scope switch off then on restores the native state and keeps siblings', async t => {
  const h = await harness(t)
  const scopes = createFeatureScopes(h.root)
  const label = ctx => { mountModelMenu(ctx, { labelEnabled: true, teamEnabled: false }) }
  const team = ctx => { mountModelMenu(ctx, { labelEnabled: false, teamEnabled: true }) }
  scopes.set('modelLabel', true, undefined, label)
  scopes.set('agentTeam', true, ['remote.agentTeams'], team)
  await settle()
  assert.deepEqual(h.registered().sort(), [
    'conversation.input.model.label/undefined',
    'conversation.input.model.options/agent-team',
  ])

  // Switch the label off: DSH's native label returns while the team switch stays.
  scopes.set('modelLabel', false, undefined, label)
  await settle()
  assert.equal(h.registered().includes('conversation.input.model.label/undefined'), false, 'label withdrawn')
  assert.ok(h.registered().includes('conversation.input.model.options/agent-team'), 'sibling team unaffected')

  // Switch it back on without a reload.
  scopes.set('modelLabel', true, undefined, label)
  await settle()
  assert.deepEqual(h.registered().sort(), [
    'conversation.input.model.label/undefined',
    'conversation.input.model.options/agent-team',
  ], 'label restored, exactly once')
  await scopes.dispose()
  await settle()
  assert.deepEqual(h.registered(), [])
})
