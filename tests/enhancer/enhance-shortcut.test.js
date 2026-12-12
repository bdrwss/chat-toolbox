import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createEnhanceShortcutController, registerEnhanceShortcut,
} from '../../src/enhancer/client/composer/enhance-shortcut.js'

test('enhance shortcut controller invokes only an available owner', () => {
  const controller = createEnhanceShortcutController()
  let background = 0
  let visible = 0
  controller.register('background', { available: () => false, trigger: () => { background += 1 } })
  controller.register('visible', { available: () => true, trigger: () => { visible += 1 } })
  assert.equal(controller.trigger(), true)
  assert.equal(background, 0)
  assert.equal(visible, 1)
})

test('enhance command defaults cover desktop and web, and the live switch can pass', () => {
  const definitions = []
  const ctx = {
    get(name) {
      if (name !== 'shortcuts') throw new Error(`cannot get ${name}`)
      return { register(definition) { definitions.push(definition); return () => {} } }
    },
  }
  const controller = createEnhanceShortcutController()
  let triggered = 0
  controller.register('s1', { available: () => true, trigger: () => { triggered += 1 } })
  let enabled = true
  assert.doesNotThrow(() => registerEnhanceShortcut(ctx, controller, key => key, () => enabled))
  assert.equal(definitions.length, 1)
  const definition = definitions[0]
  assert.equal(definition.id, 'prompt-enhancer.enhance')
  assert.equal(definition.defaults['desktop:windows'].code, 'KeyE')
  assert.deepEqual(definition.defaults['desktop:macos'].modifiers, ['meta'])
  assert.deepEqual(definition.defaults['web:windows'].modifiers, ['control', 'alt'])
  const resolution = definition.resolve()
  assert.equal(resolution.status, 'handled')
  resolution.run()
  assert.equal(triggered, 1)
  enabled = false
  assert.deepEqual(definition.resolve(), { status: 'pass' })
})

test('a rejected all-platform default still retries the active platform', () => {
  const definitions = []
  const ctx = {
    get() {
      return {
        runtime: 'web',
        platform: 'windows',
        register(definition) {
          if (Object.keys(definition.defaults).length !== 1) throw new Error('one unsupported platform rejects all')
          definitions.push(definition)
          return () => {}
        },
      }
    },
  }
  registerEnhanceShortcut(ctx, createEnhanceShortcutController(), key => key, () => true)
  assert.equal(definitions.length, 1)
  assert.deepEqual(Object.keys(definitions[0].defaults), ['web:windows'])
})

test('enhance shortcut falls back to unbound and never throws when registration fails', () => {
  const definitions = []
  const ctx = {
    get(name) {
      if (name !== 'shortcuts') throw new Error(`cannot get ${name}`)
      return {
        register(definition) {
          if (Object.keys(definition.defaults).length > 0) throw new Error('Unsupported Web shortcut')
          definitions.push(definition)
          return () => {}
        },
      }
    },
  }
  assert.doesNotThrow(() => registerEnhanceShortcut(ctx, createEnhanceShortcutController(), key => key, () => true))
  assert.equal(definitions.length, 1)
  assert.deepEqual(definitions[0].defaults, {})

  const broken = { get() { throw new Error('cannot get shortcuts') } }
  assert.doesNotThrow(() => registerEnhanceShortcut(broken, createEnhanceShortcutController(), key => key, () => true))
})
