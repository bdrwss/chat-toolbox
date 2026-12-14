import test from 'node:test'
import assert from 'node:assert/strict'
import { readHubStatus } from '../../src/hub/status.js'

/**
 * The hub's Host read is the one place that decides whether a source is
 * "unavailable" or "empty". A missing or failing source must never fail the
 * whole answer, and an aborted call must still reject.
 */

test('a DSH without any source reports every source as unavailable', async () => {
  const status = await readHubStatus({})
  assert.deepEqual(status.experts, { available: false, count: 0, reason: 'presets-missing' })
  assert.deepEqual(status.skills, { registry: false, sessionCatalog: false })
  assert.deepEqual(status.connectors, { available: false, writable: false, count: 0 })
})

test('presets are counted and the default id is reported', async () => {
  const status = await readHubStatus({
    presets: {
      defaultId: 'standard',
      async list() { return [{ id: 'standard' }, { id: 'cordis' }] },
    },
  })
  assert.deepEqual(status.experts, { available: true, count: 2, defaultId: 'standard' })
})

test('a preset registry without a default id omits the field', async () => {
  const status = await readHubStatus({ presets: { async list() { return [] } } })
  assert.deepEqual(status.experts, { available: true, count: 0 })
})

test('a failing preset read is reported as unavailable instead of thrown', async () => {
  const status = await readHubStatus({
    presets: { async list() { throw new Error('registry is still starting') } },
  })
  assert.deepEqual(status.experts, { available: false, count: 0, reason: 'presets-failed' })
})

test('the summary counts usable preset ids and reports an invalid registry as unavailable', async () => {
  const status = list => readHubStatus({ presets: { list } }).then(result => result.experts)
  assert.deepEqual(await status(() => [null, { id: 'x' }, { id: '' }]), { available: true, count: 1 })
  assert.deepEqual(await status(() => ({})), { available: false, count: 0, reason: 'presets-failed' })
})

test('cancellation while reading the final source discards the summary', async () => {
  const controller = new AbortController()
  await assert.rejects(readHubStatus({ mcp: { overview: () => { controller.abort(); return {} } } }, controller.signal), { name: 'AbortError' })
})

test('the two skill views are reported separately', async () => {
  const both = await readHubStatus({
    skills: { list: () => [] },
    sessionCatalog: { list: () => ({ skills: [] }) },
  })
  assert.deepEqual(both.skills, { registry: true, sessionCatalog: true })

  const registryOnly = await readHubStatus({ skills: { list: () => [] } })
  assert.deepEqual(registryOnly.skills, { registry: true, sessionCatalog: false })
})

test('connectors reuse the MCP console overview', async () => {
  const status = await readHubStatus({
    mcp: { overview: () => ({ available: true, writable: true, servers: [{ name: 'firecrawl' }] }) },
  })
  assert.deepEqual(status.connectors, { available: true, writable: true, count: 1 })
})

test('an unavailable MCP manager keeps its reason', async () => {
  const status = await readHubStatus({
    mcp: {
      overview: () => ({ available: false, writable: false, unavailableReason: 'manager-missing', servers: [] }),
    },
  })
  assert.deepEqual(status.connectors, { available: false, writable: false, count: 0, reason: 'manager-missing' })
})

test('a throwing MCP console is reported as unavailable', async () => {
  const status = await readHubStatus({
    mcp: { overview() { throw new Error('profile document is unreadable') } },
  })
  assert.deepEqual(status.connectors, { available: false, writable: false, count: 0 })
})

test('an aborted call rejects instead of being swallowed', async () => {
  const controller = new AbortController()
  controller.abort()
  await assert.rejects(() => readHubStatus({ presets: { async list() { return [] } } }, controller.signal))
})
