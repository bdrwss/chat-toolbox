import test from 'node:test'
import assert from 'node:assert/strict'
import { createMediaToolRegistry } from '../../src/media/registry.js'

test('dynamic media registry resolves identical definitions for declaration and execution scopes', () => {
  let enabled = true
  const image = { name: 'media_generate_image' }
  const video = { name: 'media_generate_video' }
  const task = { name: 'media_task' }
  const all = [image, video, task]
  const registry = createMediaToolRegistry({
    toolEntries: () => (enabled ? all : [task]),
  })
  const agentScope = { id: 'agent-1' }
  assert.deepEqual(registry.getAll(agentScope), [image, video, task])
  assert.equal(registry.get('media_generate_image', agentScope), image)
  assert.equal(registry.get('media_generate_image'), image)
  enabled = false
  assert.deepEqual(registry.getAll(agentScope), [task])
  assert.equal(registry.get('media_generate_image', agentScope), undefined)
})
