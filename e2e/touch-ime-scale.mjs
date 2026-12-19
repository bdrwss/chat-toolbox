#!/usr/bin/env node
/** Verify touch activation, IME composition and display-scale layouts. */
import assert from 'node:assert/strict'
import { evaluate, loadBrowserModule, pressKey, waitFor, withIsolatedPage } from './lib/cdp.mjs'

const tap = async (cdp, selector) => {
  const point = await evaluate(cdp, sel => {
    const element = document.querySelector(sel)
    if (element === null || !element.checkVisibility()) throw new Error('Missing visible touch target ' + sel)
    const box = element.getBoundingClientRect()
    return { x: box.left + box.width / 2, y: box.top + box.height / 2, radiusX: 1, radiusY: 1, force: 1, id: 1 }
  }, selector)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point], modifiers: 0 })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], modifiers: 0 })
}

const compose = async (cdp, text) => {
  await cdp.send('Input.imeSetComposition', {
    text, selectionStart: text.length, selectionEnd: text.length, replacementStart: 0, replacementEnd: 0,
  })
}

const checkBounds = cdp => evaluate(cdp, () => {
  const failed = []
  const panel = document.querySelector('.dsh-ct-dialog-panel')
  const body = document.querySelector('.dsh-ct-dialog-body')
  const list = document.querySelector('.dct-switch-list')
  if (!panel || !body || !list || panel.scrollWidth > panel.clientWidth + 1
    || body.scrollWidth > body.clientWidth + 1 || list.scrollWidth > list.clientWidth + 1) failed.push('horizontal overflow')
  for (const element of document.querySelectorAll('.dsh-ct-dialog-header button,.dsh-ct-dialog-footer button,.dct-switch-search input,.dct-switch-search button')) {
    if (!element.checkVisibility()) continue
    const box = element.getBoundingClientRect()
    if (box.left < -1 || box.right > innerWidth + 1 || box.top < -1 || box.bottom > innerHeight + 1) failed.push(element.outerHTML.slice(0, 80))
  }
  return failed
})

await withIsolatedPage(375, 800, async cdp => {
  await loadBrowserModule(cdp, 'e2e/lib/hub-fixture.js', 'HubTest')
  await waitFor(cdp, () => !!document.querySelector('article'))
  await evaluate(cdp, () => globalThis.HubTest.settings(false, true))
  await waitFor(cdp, () => !!document.querySelector('#dsh-mr-more-switches'))

  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 375, height: 800, deviceScaleFactor: 2, mobile: false })
  await evaluate(cdp, () => {
    globalThis.touchTrace = []
    const target = document.querySelector('#dsh-mr-more-switches')
    for (const type of ['pointerdown', 'pointerup', 'click']) {
      target.addEventListener(type, event => globalThis.touchTrace.push({ type, pointerType: event.pointerType }), { once: false })
    }
  })
  await tap(cdp, '#dsh-mr-more-switches')
  await waitFor(cdp, () => !!document.querySelector('.dct-switch-search input'), { label: 'touch opens switch dialog' })
  assert.ok(await evaluate(cdp, () => touchTrace.some(event => event.pointerType === 'touch')), 'touch input produces touch pointer events')
  await tap(cdp, '.dct-switch-group')
  await waitFor(cdp, () => document.querySelector('.dct-switch-group')?.getAttribute('aria-expanded') === 'false',
    { label: 'touch collapses switch group' })
  await tap(cdp, '.dct-switch-search input')
  assert.equal(await evaluate(cdp, () => document.activeElement?.type), 'search', 'touch focuses search input')

  await compose(cdp, '验收')
  assert.equal(await evaluate(cdp, () => document.activeElement?.value), '验收', 'IME composition reaches search input')
  await pressKey(cdp, 'Escape')
  assert.deepEqual(await evaluate(cdp, () => ({
    value: document.activeElement?.value, focused: document.activeElement?.type === 'search', dialog: !!document.querySelector('[role=dialog]'),
  })), { value: '', focused: true, dialog: true }, 'IME Escape cancels composition without closing dialog')
  await compose(cdp, '验收')
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' })
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 })
  await waitFor(cdp, () => document.querySelectorAll('.dct-switch-list input').length === 4, { label: 'IME commit filters switches' })

  const scales = [1, 1.25, 1.5, 2, 3]
  for (const scale of scales) {
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 800, deviceScaleFactor: scale, mobile: false })
    assert.deepEqual(await checkBounds(cdp), [], '320px CSS viewport at device scale ' + scale)
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: Math.round(1280 / scale), height: Math.round(800 / scale), deviceScaleFactor: scale, mobile: false,
    })
    assert.deepEqual(await checkBounds(cdp), [], '1280px browser zoom equivalent at ' + scale)
  }

  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false })
  await pressKey(cdp, 'Escape')
  await evaluate(cdp, () => globalThis.HubTest.unmount())
  assert.equal(await evaluate(cdp, () => document.body.style.overflow), '')
  console.log('Touch activation, Chinese IME composition, and display-scale layouts passed')
})
