#!/usr/bin/env node
/** Browser check: /advisor and /review slash commands mount in a live DSH Web. */
import assert from 'node:assert/strict'
import { evaluate, navigate, pressKey, typeInto, waitFor, withIsolatedPage } from './lib/cdp.mjs'

const COMPOSER = '[data-composer-input]'

async function settle(cdp) {
  await waitFor(cdp, sel => {
    const el = document.querySelector(sel)
    if (!el?.isContentEditable || el.closest('[inert]')) return false
    el.focus()
    return document.activeElement === el || el.contains(document.activeElement)
  }, { args: [COMPOSER], label: 'editable composer', timeoutMs: 45_000 })
}

async function dismissSignIn(cdp) {
  const has = () => !!document.querySelector('[role="presentation"] [role="dialog"]')
  if (await evaluate(cdp, has)) {
    await pressKey(cdp, 'Escape')
    await waitFor(cdp, () => !document.querySelector('[role="presentation"] [role="dialog"]'), { label: 'sign-in dismissed' })
    await settle(cdp)
  }
}

export async function run(address, fixture) {
  await withIsolatedPage(1280, 900, async cdp => {
    await navigate(cdp, address)
    await settle(cdp)
    await dismissSignIn(cdp)
    const mounted = await evaluate(cdp, () => !!document.querySelector(
      '[data-dsh-toolbox-activity-bar], .dsh-mr-card, .dsh-pe-button'))
    assert.ok(mounted, 'the toolbox plugin client must be mounted')
    // Use the real model menu and slash picker. Do not print drafts, model lists or host data.
    const stage = label => console.log('  Checking ' + label)
    stage('model-menu contribution')
    await waitFor(cdp, local => [...document.querySelectorAll('button[aria-haspopup="menu"][aria-busy][title]:not([disabled])')]
      .some(button => !local || button.title.includes('advisor-writer')), { args: [!!fixture], label: 'ready model menu' })
    await evaluate(cdp, local => [...document.querySelectorAll('button[aria-haspopup="menu"][aria-busy][title]:not([disabled])')]
      .find(button => !local || button.title.includes('advisor-writer')).click(), !!fixture)
    stage('advisor model detail pane')
    await waitFor(cdp, () => !!document.querySelector('[data-model-menu-pane="advisor-model"]'), { label: 'advisor menu' })
    await evaluate(cdp, () => document.querySelector('[data-model-menu-pane="advisor-model"]').click())
    await waitFor(cdp, () => !!document.querySelector('.dct-advisor-option[aria-checked="true"]'), { label: 'current advisor' })
    if (fixture) {
      stage('saving an independent reviewer')
      await evaluate(cdp, () => document.querySelector('.dct-advisor-option[title="advisor-reader"]').click())
      await waitFor(cdp, () => !!document.querySelector('.dct-advisor-option[title="advisor-reader"][aria-checked="true"]'),
        { label: 'saved advisor route' })
      assert.ok(await evaluate(cdp, () => !!document.querySelector('button[aria-haspopup="menu"][title="advisor-writer"]')))
    }
    await pressKey(cdp, 'Escape')
    if (await evaluate(cdp, () => !!document.querySelector('[data-model-menu]'))) await pressKey(cdp, 'Escape')
    await settle(cdp)
    stage('advisor and review commands')
    await typeInto(cdp, COMPOSER, '/')
    await waitFor(cdp, () => {
      const options = [...document.querySelectorAll('[role="option"]')].map(e => e.textContent.toLowerCase())
      return ['advisor', 'review'].every(name => options.some(text => text.includes(name)))
    }, { label: 'advisor and review options' }).catch(async error => {
      const state = await evaluate(cdp, () => {
        const options = [...document.querySelectorAll('[role="option"]')].map(e => e.textContent.toLowerCase())
        return { count: options.length, advisor: options.some(t => t.includes('advisor')), review: options.some(t => t.includes('review')),
          open: !!document.querySelector('[data-model-menu]'), prefix: document.querySelector('[data-composer-input]')?.textContent === '/' }
      })
      console.log('  Slash menu status', state)
      throw error
    })
    const point = await evaluate(cdp, () => {
      const option = [...document.querySelectorAll('[role="option"]')].find(e => e.textContent.toLowerCase().includes('advisor'))
      option.scrollIntoView({ block: 'center' })
      const box = option.getBoundingClientRect()
      return { x: box.left + box.width / 2, y: box.top + box.height / 2 }
    })
    for (const type of ['mousePressed', 'mouseReleased']) {
      await cdp.send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 })
    }
    stage('advisor insertion')
    await waitFor(cdp, sel => document.querySelector(sel)?.textContent.trim() === '/advisor',
      { args: [COMPOSER], label: 'advisor question prefix' })
    console.log('  PASS model picker, selected state, Escape, /advisor insertion and /review visibility')
    if (!fixture) return
    stage('private manual card')
    await typeInto(cdp, COMPOSER, ' Fixture private question')
    await pressKey(cdp, 'Enter')
    await waitFor(cdp, () => !!document.querySelector('[data-advisor-trigger="manual"] [data-state="private"]'),
      { label: 'private answer' }).catch(async error => {
        console.log('  Manual result state', await evaluate(cdp, () => ({
          cards: document.querySelectorAll('.dct-advice-row').length,
          status: document.querySelector('.dct-advice-state')?.dataset.state,
          surfaced: document.body.innerText.includes('Fixture advice from the second model.'),
          failed: /Could not get advice|未能取得顾问建议/u.test(document.body.innerText),
        })))
        throw error
      })
    stage('keyboard expansion of private answer')
    assert.equal(fixture.manual, 1)
    assert.equal(fixture.answered, 0)
    await evaluate(cdp, () => document.querySelector('[data-advisor-trigger="manual"] summary').focus())
    await pressKey(cdp, 'Enter')
    await waitFor(cdp, () => document.querySelector('[data-advisor-trigger="manual"] details[open]')?.textContent
      .includes('Fixture advice from the second model.'), { label: 'keyboard expansion' })
    await pressKey(cdp, 'Escape')
    assert.equal(await evaluate(cdp, () => !!document.querySelector('[data-advisor-trigger="manual"] details[open]')), false)
    await evaluate(cdp, () => document.querySelector('[data-advisor-trigger="manual"] button').click())
    stage('automatic delivery and main model response')
    await settle(cdp)
    await waitFor(cdp, sel => document.querySelector(sel)?.textContent.trim() === '',
      { args: [COMPOSER], label: 'successful manual command consumed' })
    await typeInto(cdp, COMPOSER, 'Fixture task for delivery')
    await pressKey(cdp, 'Enter')
    await waitFor(cdp, () => document.body.innerText.includes('Fixture revised answer'), { label: 'revised answer', timeoutMs: 25000 })
    await waitFor(cdp, () => !!document.querySelector('[data-placement="turn"] [data-advisor-trigger="delivery"] [data-state="partial"]'),
      { label: 'durable assessment' })
    const card = await evaluate(cdp, () => {
      const nodes = document.querySelectorAll('[data-advisor-trigger="delivery"]')
      const detail = nodes[0].querySelector('details')
      const collapsed = !detail.open
      detail.querySelector('summary').click()
      const fields = [...detail.querySelectorAll('dd')].map(node => node.innerText)
      return [nodes.length, collapsed && detail.open, !!detail.querySelector('.dct-advice-time'),
        fields.includes('advisor-local/advisor-reader'), fields.includes('Fixture advice from the second model.'),
        fields.includes('Fixture verification completed.')]
    })
    assert.deepEqual(card, [1, true, true, true, true, true])
    assert.deepEqual(fixture, { manual: 1, delivery: 1, answered: 1, assessed: 1, final: 1, unexpected: 0 })
    console.log('  PASS private answer, keyboard, automatic review, main assessment and revised answer')
  })
}

if (process.argv[1] && process.argv[1].endsWith('advisor-review-dom.mjs')) await run(process.argv[2])
