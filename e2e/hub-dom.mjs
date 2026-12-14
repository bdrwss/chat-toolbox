#!/usr/bin/env node
/** Exercise actual form focus and narrow cards without connecting to DSH. */
import assert from 'node:assert/strict'
import { evaluate, loadBrowserModule, pressKey, waitFor, withIsolatedPage } from './lib/cdp.mjs'

await withIsolatedPage(320, 800, async (cdp, resize) => {
  const click = selector => evaluate(cdp, s => {
    const element = document.querySelector(s)
    element.focus()
    element.click()
  }, selector)
  const focus = selector => waitFor(cdp, s => document.activeElement.matches(s), { label: `focus ${selector}`, args: [selector] })
  const checkActions = async selector => {
    const bad = await evaluate(cdp, s => {
      const actions = [...document.querySelectorAll(`${s} button[data-ct-icon]`)]
      return actions.length ? actions.filter(node => !node.title || node.title !== node.getAttribute('aria-label')
        || node.title !== node.textContent || node.offsetWidth < 32 || node.offsetHeight < 32
        || getComputedStyle(node, '::before').maskImage === 'none')
        .map(node => node.dataset.ctIcon) : ['missing buttons']
    }, selector)
    assert.deepEqual(bad, [], `named, visible actions in ${selector}`)
  }
  await evaluate(cdp, () => { document.body.style.font = '14px system-ui' })
  await loadBrowserModule(cdp, 'e2e/lib/hub-fixture.js', 'HubTest')
  await waitFor(cdp, () => !!document.querySelector('article'))
  assert.equal(await evaluate(cdp, () => {
    const body = document.querySelector('.dsh-ct-hub-body')
    return body.scrollWidth - body.clientWidth
  }), 0, 'the long base preset fits its card')
  const experts = '#dsh-ct-hub-panel-experts'
  assert.equal(await evaluate(cdp, () => document.querySelector('article .dsh-ct-hub-avatar svg').childElementCount), 2)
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
  await checkActions(experts)
  await click(`${experts} [data-ct-icon=clear]`)
  await focus(`${experts} input[type=search]`)
  assert.equal(await evaluate(cdp, () => document.activeElement.value), '')
  await click('#dsh-ct-hub-tab-skills')
  await checkActions('#dsh-ct-hub-panel-skills')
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
  await click('#dsh-ct-hub-tab-connectors')
  await waitFor(cdp, () => !!document.querySelector('.dsh-mcp-actions'))
  await checkActions('.dsh-mcp-page')
  const columns = () => evaluate(cdp, () => {
    const cards = [...document.querySelectorAll('.dsh-mcp-card')]
    const list = document.querySelector('.dsh-mcp-list')
    if (list.scrollWidth > list.clientWidth) return -1
    return new Set(cards.map(card => card.offsetLeft)).size
  })
  assert.equal(await columns(), 1)
  assert.equal(await evaluate(cdp, () => new Set([...document.querySelectorAll('.dsh-mcp-toolbar button')]
    .map(node => node.offsetTop)).size), 1, 'connector actions stay on the same line')
  assert.deepEqual(await evaluate(cdp, () => [...document.querySelectorAll('.dsh-mcp-actions button:last-child')]
    .map(button => button.dataset.ctIcon)), ['remove', 'reset'])
  await resize(1000)
  assert.equal(await columns(), 2)
  // Constrain the panel independently of the window, like the settings shell.
  await evaluate(cdp, () => {
    document.querySelector('main').style.cssText = 'width:280px;height:720px'
    globalThis.HubTest.settings(true)
  })
  const record = '#dsh-pe-enhance-shortcut-enabled-record'
  await waitFor(cdp, () => !!document.querySelector('.dsh-pe-shortcut-binding'))
  await checkActions('.dsh-pe-preferences')
  assert.ok(await evaluate(cdp, () => [...document.querySelectorAll('.dsh-pe-summary-label,.dsh-pe-panel,.dsh-pe-context-card')]
    .every(el => el.scrollWidth <= el.clientWidth)))
  await click(record)
  await waitFor(cdp, () => document.activeElement.textContent.includes('Esc') && getComputedStyle(document.activeElement).fontSize !== '0px')
  await pressKey(cdp, 'Escape')
  await focus(`${record}[aria-pressed=false]`)
  const checkPanel = async (selector, width, cols) => {
    assert.equal(await evaluate(cdp, (selector, width) => {
      const main = document.querySelector('main')
      main.style.width = `${width}px`
      const panels = main.querySelector('.dsh-mr-panels') ?? main
      if (panels.scrollWidth > panels.clientWidth) return -1
      return new Set([...main.querySelectorAll(selector)].map(el => el.offsetLeft)).size
    }, selector, width), cols, `${selector} at ${width}px`)
  }
  await checkPanel('.dsh-pe-context-card', 280, 1)
  await checkPanel('.dsh-pe-context-card', 564, 2)
  assert.ok(await evaluate(cdp, () => {
    const select = document.querySelector('#dsh-pe-document-max-chars')
    return !!document.getElementById(select.getAttribute('aria-describedby'))?.textContent
  }))
  await evaluate(cdp, () => globalThis.HubTest.settings(false))
  await waitFor(cdp, () => !!document.querySelector('.dsh-mr-footer'))
  await checkPanel('#dsh-mr-panel-tools .dsh-mr-card', 564, 2)
  await checkPanel('#dsh-mr-panel-tools .dsh-mr-card', 450, 1)
  await checkPanel('#dsh-mr-panel-tools .dsh-mr-card', 280, 1)
  await checkActions('.dsh-mr-footer')
  await click('#dsh-mr-chatZh')
  assert.ok(await evaluate(cdp, () => document.querySelector('.dsh-mr-card-actions button:enabled') !== null
    && document.querySelector('.dsh-mr-footer [data-ct-icon=save]').disabled))
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] })
  assert.ok(await evaluate(cdp, () => {
    const footer = document.querySelector('.dsh-mr-footer')
    return footer.scrollWidth <= footer.clientWidth && [...footer.querySelectorAll('button')].every(button => parseFloat(getComputedStyle(button).fontSize) > 0)
  }), 'forced colors retain readable action names and a contained footer')
  await evaluate(cdp, () => globalThis.HubTest.unmount())
  assert.equal(await evaluate(cdp, () => document.body.style.overflow), '')
  console.log('Hub cards, actions, dialog focus, connector layout, PromptCraft and toolbox settings passed')
})
