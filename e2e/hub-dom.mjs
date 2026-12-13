#!/usr/bin/env node
/** Exercise actual form focus and narrow cards without connecting to DSH. */
import assert from 'node:assert/strict'
import { evaluate, launchBrowser, loadBrowserModule, openPage, pressKey, waitFor } from './lib/cdp.mjs'

const browser = await launchBrowser()
let cdp
try {
  cdp = await openPage(browser)
  const click = selector => evaluate(cdp, s => {
    const element = document.querySelector(s)
    element.focus()
    element.click()
  }, selector)
  const focus = selector => waitFor(cdp, s => document.activeElement.matches(s), { label: `focus ${selector}`, args: [selector] })
  const resize = width => cdp.send('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: false })
  await resize(320)
  await evaluate(cdp, () => { document.body.style.font = '14px system-ui' })
  await loadBrowserModule(cdp, 'e2e/lib/hub-fixture.js', 'HubTest')
  await waitFor(cdp, () => !!document.querySelector('article'))
  assert.equal(await evaluate(cdp, () => {
    const body = document.querySelector('.dsh-ct-hub-body')
    return body.scrollWidth - body.clientWidth
  }), 0, 'the long base preset fits its card')
  const experts = '#dsh-ct-hub-panel-experts'
  for (const [position, text] of [['first', 'Custom prompt'], ['last', 'Host composition']]) {
    const button = `${experts} section:${position}-of-type article:last-child .dsh-ct-hub-item-actions button:nth-child(2)`
    await click(button)
    await waitFor(cdp, value => document.querySelector('[role=dialog] pre')?.textContent === value, { label: text, args: [text] })
    await pressKey(cdp, 'Escape')
    await focus(button)
  }
  await click(`${experts} .dsh-mr-btn-primary`)
  await focus('.dsh-ct-dialog-close')
  assert.equal(await evaluate(cdp, () => document.querySelector('[role=dialog] select').value), 'internationalizationaccessibilityandlocalizationreviewassistant')
  await pressKey(cdp, 'Escape')
  await focus(`${experts} .dsh-mr-btn-primary`)
  await click('input[type=search]')
  await cdp.send('Input.insertText', { text: 'review' })
  await waitFor(cdp, () => !!document.querySelector('.dsh-ct-hub-toolbar .dsh-ct-hub-btn-sm'))
  assert.ok(await evaluate(cdp, () => document.querySelector('input[type=search]').clientWidth > 150))
  await click('#dsh-ct-hub-tab-skills')
  const add = '#dsh-ct-hub-panel-skills .dsh-mr-btn-primary'
  await click(add)
  await focus('.dsh-ct-dialog-close')
  await resize(280)
  assert.ok(await evaluate(cdp, () => {
    const hints = document.querySelectorAll('.dsh-ct-hub-field-hint')
    return hints.length && [...hints].every(field => field.scrollWidth <= field.clientWidth)
  }), 'file path hints fit the narrow form')
  await click('label[for="dsh-ct-hub-skill-when-to-use"]')
  await focus('#dsh-ct-hub-skill-when-to-use')
  await cdp.send('Input.insertText', { text: 'Test 中文' })
  await click('[role=dialog] .dsh-mr-btn-primary')
  await focus('[role=dialog]')
  await pressKey(cdp, 'Escape')
  assert.ok(await evaluate(cdp, () => !!document.querySelector('[role=dialog] input:disabled')))
  assert.equal(await evaluate(cdp, () => globalThis.HubTest.rejectSave()), 'Test 中文')
  await focus('#dsh-ct-hub-skill-name[aria-invalid=true]')
  await pressKey(cdp, 'Escape')
  await focus(add)
  await evaluate(cdp, () => globalThis.HubTest.unmount())
  assert.equal(await evaluate(cdp, () => document.body.style.overflow), '')
  console.log('Hub layout, skill entry, pending save, validation and focus restoration passed')
} finally {
  cdp?.close()
  await browser.close()
}
