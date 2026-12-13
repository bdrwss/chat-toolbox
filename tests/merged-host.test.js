import './isolated-home.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { Context } from '@deepseek-ai/cordis'
import ChatToolboxService from '../index.js'
import { PromptEnhancerService } from '../src/enhancer/service.js'
import TYPERT_REMOTE from '../remote.js'

/**
 * The merge puts two Remote services behind one Loader row. This is the only
 * place that proves it against a real Cordis context: the enhancement service
 * must land in the toolbox plugin's own fiber, or the Typert Gateway (which
 * resolves services from the root context) could never reach it.
 */
test('one Loader row provides both Remote services on the same Cordis fiber', async () => {
  const root = new Context()
  const registered = []
  try {
    root.provide('typert', {
      register(manifest) {
        registered.push(manifest)
        return () => {}
      },
    })
    for (const name of [
      'sessions',
      'sessionController',
      'sessionQuery',
      'agents',
      'agentDefaultModel',
      'workspaceRegistry',
      'remoteAccess',
      'llm',
    ]) {
      root.provide(name, {})
    }

    await root.plugin(ChatToolboxService, { pruneOnStartup: false, persist: false })

    assert.ok(root.chatToolbox instanceof ChatToolboxService, 'chatToolbox service is provided')
    assert.ok(root.promptEnhancer instanceof PromptEnhancerService, 'promptEnhancer service is provided')
    const sandbox = join(process.env.DSH_HOME, 'chat-toolbox')
    assert.equal(root.chatToolbox.snapshots.statePath, join(sandbox, 'file-snapshots.json'))
    assert.equal(root.chatToolbox.baselines.statePath, join(sandbox, 'workspace-baselines.json'))
    assert.equal(root.chatToolbox.chatZhDictPath, join(sandbox, 'chat-zh.json'))
    assert.equal(root.chatToolbox.snapshots.legacyStatePath, join(process.env.DSH_HOME, 'message-recall-pro', 'file-snapshots.json'))
    assert.equal(
      root.promptEnhancer.ctx,
      root.chatToolbox.ctx,
      'both services live in the Loader row fiber, not a child fiber',
    )
    // One live config object, so a volatile field read by either half stays live.
    assert.equal(root.promptEnhancer.config, root.chatToolbox.config)

    // Exactly one contribution per package + face, declaring both services.
    assert.equal(registered.length, 1)
    assert.equal(registered[0].package, 'dsh-chat-toolbox')
    assert.deepEqual(registered[0].model.services.map(service => service.key), ['chatToolbox', 'promptEnhancer'])
    assert.equal(registered[0].invocations.length, Object.keys(TYPERT_REMOTE.methods).length)
  } finally {
    await root.fiber.dispose()
  }
})

test('a leftover standalone prompt-enhancer install degrades to the toolbox half', async () => {
  const root = new Context()
  try {
    root.provide('typert', { register: () => () => {} })
    for (const name of [
      'sessions',
      'sessionController',
      'sessionQuery',
      'agents',
      'agentDefaultModel',
      'workspaceRegistry',
      'remoteAccess',
      'llm',
    ]) {
      root.provide(name, {})
    }
    // Simulate the old plugin still owning the service key.
    root.provide('promptEnhancer', {})
    root.promptEnhancer = { legacy: true }

    await root.plugin(ChatToolboxService, { pruneOnStartup: false, persist: false })

    assert.ok(root.chatToolbox instanceof ChatToolboxService, 'the toolbox half still activates')
    assert.equal(root.chatToolbox.enhancer, null, 'the enhancement half is skipped instead of failing the row')
    assert.deepEqual(root.promptEnhancer, { legacy: true }, 'the other provider keeps its service')
  } finally {
    await root.fiber.dispose()
  }
})

test('unloading the row disposes both services', async () => {
  const root = new Context()
  try {
    root.provide('typert', { register: () => () => {} })
    for (const name of [
      'sessions',
      'sessionController',
      'sessionQuery',
      'agents',
      'agentDefaultModel',
      'workspaceRegistry',
      'remoteAccess',
      'llm',
    ]) {
      root.provide(name, {})
    }
    const fiber = root.plugin(ChatToolboxService, { pruneOnStartup: false, persist: false })
    await fiber
    assert.ok(root.promptEnhancer)
    await fiber.dispose()
    assert.equal(root.reflect.get('chatToolbox', false), undefined)
    assert.equal(root.reflect.get('promptEnhancer', false), undefined)
  } finally {
    await root.fiber.dispose()
  }
})
