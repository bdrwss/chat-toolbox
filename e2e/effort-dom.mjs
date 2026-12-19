import assert from 'node:assert/strict'
import { withIsolatedPage, evaluate, loadBrowserModule, pressKey, waitFor } from './lib/cdp.mjs'

await withIsolatedPage(400, 300, async cdp => {
  await loadBrowserModule(cdp, 'e2e/lib/effort-fixture.js', 'EffortTest')
  await waitFor(cdp, () => document.querySelector('input')?.offsetWidth > 0)
  const [x, y, width, height, ticks] = await evaluate(cdp, () => {
    const r = document.querySelector('input').getBoundingClientRect()
    const track = document.querySelector('.dct-effort-track > div')
    const model = document.querySelector('button:has([data-model-id])')
    model.focus()
    model.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'ArrowDown' }))
    globalThis.range = document.activeElement
    globalThis.blurs = 0
    globalThis.range.addEventListener('blur', () => globalThis.blurs++)
    return [r.left, r.top + r.height / 2, r.width, track.offsetHeight, track.childElementCount]
  })
  assert.deepEqual([width, height, ticks], [216, 20, 3])
  assert.equal(await evaluate(cdp, () => document.activeElement.type), 'range')
  const mouse = (type, offset) => cdp.send('Input.dispatchMouseEvent', { type, x: x + offset, y,
    button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 })
  const inspect = () => evaluate(cdp, () => [document.querySelector('input')?.getAttribute('aria-valuetext'), globalThis.EffortTest.calls.length])
  await mouse('mousePressed', 8)
  await mouse('mouseMoved', width / 2)
  assert.deepEqual(await inspect(), ['Medium', 0])
  await mouse('mouseMoved', width - 8)
  assert.deepEqual(await inspect(), ['High', 0])
  await mouse('mouseReleased', width - 8)
  await waitFor(cdp, () => globalThis.EffortTest.calls.length === 1 && !!document.querySelector('input[aria-busy=true]'))
  assert.deepEqual(await inspect(), ['High', 1])
  const stable = () => evaluate(cdp, () => [globalThis.blurs, document.activeElement === globalThis.range,
    getComputedStyle(document.querySelector('.dct-effort-track')).opacity])
  assert.deepEqual(await stable(), [0, true, '1'])
  await mouse('mousePressed', 8)
  await mouse('mouseReleased', 8)
  assert.deepEqual(await inspect(), ['High', 1])
  await evaluate(cdp, () => globalThis.EffortTest.finishSelection({ ok: true, value: undefined }))
  await waitFor(cdp, () => {
    const input = document.querySelector('input')
    return input && !input.disabled && input.getAttribute('aria-valuetext') === 'High'
      && document.activeElement === input
  })
  assert.equal(await evaluate(cdp, () => !!document.querySelector('[data-model-menu]')), true)
  assert.deepEqual(await evaluate(cdp, () => globalThis.EffortTest.dismissals), [])
  assert.deepEqual(await stable(), [0, true, '1'])

  const bounds = await evaluate(cdp, () => {
    const r = document.querySelector('input').getBoundingClientRect()
    return [r.left, r.top + r.height / 2]
  })
  const secondMouse = (type, offset) => cdp.send('Input.dispatchMouseEvent', { type, x: bounds[0] + offset, y: bounds[1],
    button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 })
  await secondMouse('mousePressed', width / 2)
  await secondMouse('mouseReleased', width / 2)
  await waitFor(cdp, () => globalThis.EffortTest.calls.length === 2 && !!document.querySelector('input[aria-busy=true]'))
  await evaluate(cdp, () => globalThis.EffortTest.finishSelection({ ok: false,
    error: { code: 'test/failed', message: 'expected failure' } }))
  await waitFor(cdp, () => {
    const input = document.querySelector('input')
    return input && !input.disabled && input.valueAsNumber === 2 && document.activeElement === input
  })
  assert.deepEqual(await evaluate(cdp, () => globalThis.EffortTest.calls), ['high', 'medium'].map(reasoningEffort => ({ provider: 'test', model: 'm', reasoningEffort })))
  assert.equal(await evaluate(cdp, () => globalThis.EffortTest.failures.length), 1)
  assert.deepEqual(await stable(), [0, true, '1'])
  assert.equal(await evaluate(cdp, () => !!document.querySelector('[data-model-menu]')), true)

  for (const type of ['rawKeyDown', 'keyUp']) {
    await cdp.send('Input.dispatchKeyEvent', { type, key: 'ArrowLeft', code: 'ArrowLeft', windowsVirtualKeyCode: 37 })
  }
  await waitFor(cdp, () => globalThis.EffortTest.calls.length === 3)
  assert.deepEqual(await inspect(), ['Medium', 3])
  await evaluate(cdp, () => globalThis.EffortTest.finishSelection({ ok: true }))
  await waitFor(cdp, () => !!document.querySelector('input[aria-busy=false]'))
  assert.deepEqual(await stable(), [0, true, '1'])
  await evaluate(cdp, () => {
    const slider = document.querySelector('input')
    slider.valueAsNumber = 0
    slider.dispatchEvent(new Event('input'))
    slider.dispatchEvent(new PointerEvent('pointercancel'))
  })
  assert.deepEqual(await inspect(), ['Medium', 3], 'cancelled gestures never change the committed value')
  await pressKey(cdp, 'Escape')
  await waitFor(cdp, () => !document.querySelector('[data-model-menu]'))
  await evaluate(cdp, () => document.querySelector('#trigger').click())
  await waitFor(cdp, () => !!document.querySelector('input'))
  await evaluate(cdp, () => document.body.dispatchEvent(new PointerEvent('pointerdown', {
    bubbles: true, cancelable: true,
  })))
  await waitFor(cdp, () => !document.querySelector('[data-model-menu]'))
})
