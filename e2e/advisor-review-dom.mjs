#!/usr/bin/env node
/** Browser check: /advisor and /review slash commands mount in a live DSH Web. */
import assert from 'node:assert/strict'
import { evaluate, navigate, pressKey, typeInto, waitFor, withIsolatedPage } from './lib/cdp.mjs'
import { toolSwitchDialog } from './smoke.mjs'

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

export async function run(address, fixture, prepareReview) {
  await withIsolatedPage(1280, 900, async (cdp, resize) => {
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
    if (fixture) {
      stage('multimodal detail, save, back and keyboard focus')
      const entry = '[data-model-menu-pane="chat-toolbox-multimodal"]'
      const toggle = '[data-model-menu-multimodal]'
      await waitFor(cdp, s => !!document.querySelector(s), { args: [entry], label: 'multimodal summary' })
      const click = s => evaluate(cdp, s => document.querySelector(s).click(), s)
      assert.equal(await evaluate(cdp, () => document.querySelectorAll('[data-model-menu-media]').length), 0)
      await click(entry)
      await waitFor(cdp, s => document.querySelector(s)?.getAttribute('aria-checked') === 'false', { args: [toggle], label: 'media hidden' })
      await waitFor(cdp, () => document.activeElement.matches('.dct-menu-back'), { label: 'detail keyboard entry' })
      await pressKey(cdp, 'ArrowDown')
      await waitFor(cdp, s => document.activeElement.matches(s), { args: [toggle], label: 'reach media switch with keyboard' })
      await pressKey(cdp, 'Space')
      await waitFor(cdp, () => document.querySelectorAll('[data-model-menu-media]:enabled').length === 3, { label: 'available media' })
      await click('.dct-menu-back')
      const inlineRows = () => waitFor(cdp, (entry, toggle) => {
        const menu = document.querySelector('[data-model-menu][role="menu"]')
        return menu && !menu.querySelector(entry + ',' + toggle + ',.dct-menu-back,.dct-menu-hint')
          && [...menu.querySelectorAll('[data-model-menu-media]:enabled')].map(row => row.dataset.modelMenuMedia).join() === 'image,audio,video'
      }, { args: [entry, toggle], label: 'three direct media rows replace the summary' })
      await inlineRows()
      await pressKey(cdp, 'ArrowUp')
      await waitFor(cdp, () => document.activeElement.dataset.modelMenuMedia === 'video', { label: 'reach direct media rows by keyboard' })
      const reopen = async () => {
        await waitFor(cdp, () => !document.querySelector('[data-dsh-media-picker]')
          && document.activeElement.matches('button[aria-haspopup="menu"][title="advisor-writer"]'), { label: 'return to main model trigger' })
        await pressKey(cdp, 'Enter')
        await inlineRows()
      }
      const listReads = () => evaluate(cdp, () => performance.getEntriesByType('resource')
        .filter(entry => ['/api/mo-image/config', '/api/mo-anything/config', '/api/mo-image/dsh-models'].includes(new URL(entry.name).pathname)).length)
      for (const [kind, name] of [['image', 'Fixture Edit'], ['video', 'Fixture Video'], ['audio', 'Fixture Audio']]) {
        stage(kind + ' discovery, selection and persistence')
        const category = '[data-model-menu-media="' + kind + '"]'
        const picker = '[data-model-menu] [data-dsh-media-picker="' + kind + '"]'
        const row = picker + ' [role="menuitemradio"]'
        await click(category)
        await waitFor(cdp, (s, n) => document.querySelectorAll(s).length === n,
          { args: [row, kind === 'image' ? 2 : 1], label: kind + ' models from the media directory' })
        assert.ok(await evaluate(cdp, s => {
          const panel = document.querySelector(s)
          return panel.querySelector('[role="searchbox"]') === document.activeElement
            && panel.textContent.includes('Magpie Advisor Fixture')
            && !panel.closest('dialog') && panel.scrollWidth <= panel.clientWidth + 1
        }, picker), 'native grouped picker fits the menu and focuses search')
        if (kind === 'image') {
          await pressKey(cdp, 'ArrowDown')
          await waitFor(cdp, s => document.querySelector(s + '[data-highlighted]')?.textContent === 'Fixture Edit',
            { args: [row], label: 'keyboard highlight' })
          await cdp.send('Input.insertText', { text: 'fixture-edit' })
          await waitFor(cdp, s => document.querySelectorAll(s).length === 1, { args: [row], label: 'filter by model ID' })
          await pressKey(cdp, 'Enter')
        } else await click(row)
        await reopen()
        await waitFor(cdp, (s, name) => document.querySelector(s)?.title === name, { args: [category, name], label: 'saved media summary' })
        const before = await listReads()
        await click(category)
        await waitFor(cdp, (s, name) => document.querySelector(s + '[aria-checked="true"]')?.textContent === name,
          { args: [row, name], label: 'checked model on reopen' })
        assert.equal(await listReads(), before, 'a recent model list opens without fetching it again')
        if (kind === 'image') {
          await click(picker + ' [data-ct-icon="refresh"]')
          await waitFor(cdp, s => !!document.querySelector(s + ' [data-ct-icon="refresh"]:enabled')
            && !!document.querySelector(s + ' [aria-checked="true"]') && document.activeElement.matches('[role="searchbox"]'),
          { args: [picker], label: 'manual refresh retains selection and search focus' })
          assert.equal(await listReads(), before + 2, 'one config read and one provider lookup on manual refresh')
        }
        await pressKey(cdp, 'Escape')
        await reopen()
      }
      stage('restoring the nested media menu without reloading the model lists')
      await pressKey(cdp, 'Escape')
      const { openTools, closeTools } = toolSwitchDialog(cdp)
      await openTools()
      await click('[aria-controls="dct-groupModels"]')
      const inline = '#dsh-mr-all-multimodalMenuInlineEnabled'
      await waitFor(cdp, s => document.querySelector(s + ':enabled:checked')?.checkVisibility()
        && !!document.querySelector('#dsh-mr-all-multimodalMenuEnabled:checked'), { args: [inline], label: 'inline mode on by default' })
      await click(inline)
      await waitFor(cdp, s => !!document.querySelector('.dct-switch-list[aria-busy=false] ' + s + ':not(:checked)')
        && !!document.querySelector('#dsh-mr-all-multimodalMenuEnabled:checked'), { args: [inline], label: 'only the layout changed' })
      await closeTools()
      await click('button[aria-haspopup="menu"][title="advisor-writer"]')
      await waitFor(cdp, s => !!document.querySelector(s) && !document.querySelector('[data-model-menu-media]'),
        { args: [entry], label: 'original multimodal summary restored' })
      await click(entry)
      await waitFor(cdp, () => !!document.querySelector('[data-model-menu-media="image"][title="Fixture Edit"]'), { label: 'saved image in submenu' })
      const before = await listReads()
      await click('[data-model-menu-media="image"]')
      await waitFor(cdp, () => !!document.querySelector('[data-dsh-media-picker="image"] [aria-checked=true]'), { label: 'saved selection in nested mode' })
      assert.equal(await listReads(), before, 'layout changes keep the cached directory')
      await pressKey(cdp, 'Escape')
      await pressKey(cdp, 'Enter')
      await waitFor(cdp, s => !!document.querySelector(s), { args: [entry], label: 'nested mode persisted' })
      await click(entry)
      await waitFor(cdp, s => !!document.querySelector(s), { args: [toggle], label: 'media controls' })
      await click(toggle)
      await waitFor(cdp, s => document.querySelector(s)?.matches('[aria-checked=false][aria-busy=false]'), { args: [toggle], label: 'media hidden again' })
      await pressKey(cdp, 'Escape')
      await waitFor(cdp, s => document.activeElement.matches(s), { args: [entry], label: 'Escape restores menu row focus' })
    }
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
    await waitFor(cdp, () => {
      const native = document.querySelector('[data-advisor-trigger="manual"] details[open]')
      return native?.textContent.includes('Fixture advice from the second model.')
    }, { label: 'keyboard expansion' })
    await pressKey(cdp, 'Escape')
    assert.equal(await evaluate(cdp, () => !!document.querySelector('[data-advisor-trigger="manual"] details[open]')), false)
    // Keep the dock card visible to compare against the completed turn below.
    stage('automatic delivery and main model response')
    await settle(cdp)
    await waitFor(cdp, sel => document.querySelector(sel)?.textContent.trim() === '',
      { args: [COMPOSER], label: 'successful manual command consumed' })
    await typeInto(cdp, COMPOSER, 'Fixture task for delivery')
    await pressKey(cdp, 'Enter')
    await waitFor(cdp, () => document.body.innerText.includes('Fixture revised answer'), { label: 'revised answer', timeoutMs: 25000 })
    await waitFor(cdp, () => !!document.querySelector('[data-placement="turn"] [data-advisor-trigger="delivery"] [data-state="partial"]'),
      { label: 'durable assessment' })
    await waitFor(cdp, () => !!document.querySelector('[data-turn-process="1"]:enabled[aria-expanded]'),
      { label: 'completed turn process control' })
    const setProcessOpen = async open => {
      await evaluate(cdp, expanded => {
        const control = document.querySelector('[data-turn-process="1"][aria-expanded]')
        if (control.getAttribute('aria-expanded') !== String(expanded)) control.click()
      }, open)
      await waitFor(cdp, expanded => {
        const control = document.querySelector('[data-turn-process="1"]')
        const cards = [...document.querySelectorAll('[data-chat-turn="1"][data-turn-process-member][data-chat-flow-kind="chat-toolbox-advisor"]')]
        // The host collapses the flow wrapper and keeps its children mounted.
        return control?.getAttribute('aria-expanded') === String(expanded) && cards.length === 2
          && cards.every(card => {
            let wrapper = card
            while (getComputedStyle(wrapper).display === 'contents') wrapper = wrapper.parentElement
            return card.hasAttribute('data-turn-process-hidden') !== expanded
              && (wrapper.getBoundingClientRect().height > 0) === expanded
          })
          && document.body.innerText.includes('Fixture revised answer')
      }, { args: [open], label: `process and both advisor cards ${open ? 'expanded' : 'collapsed'}` })
    }
    await setProcessOpen(true)
    stage('advisor cards follow their own questions across a single turn')
    const order = () => evaluate(cdp, () => [...document.querySelectorAll('[data-chat-node-key]')].flatMap(n => {
      const trigger = n.querySelector('.dct-advice-row')?.dataset.advisorTrigger
      if (trigger) return [trigger]
      if (n.dataset.chatFlowKind === 'user') return ['user']
      if (n.dataset.chatFlowKind !== 'assistant-step') return []
      return n.textContent.includes('Fixture revised answer') ? ['final']
        : n.textContent.includes('Fixture answer before review') ? ['draft'] : []
    }))
    const expected = ['manual', 'user', 'plan', 'draft', 'delivery', 'final']
    console.log('  Flow order:', await order())
    assert.deepEqual(await order(), expected)
    for (const width of [1920, 900, 1280]) {
      await resize(width)
      await settle(cdp)
      const widths = await evaluate(cdp, () => [...document.querySelectorAll('.dct-advice-row')].map(n => n.getBoundingClientRect().width))
      assert.ok(widths[0] > 0 && widths.every(w => Math.abs(w - widths[0]) < 1))
    }
    const positions = await evaluate(cdp, async () => {
      const cards = [...document.querySelectorAll('.dct-advice-row details')]
      const headers = cards.map(card => card.querySelector('summary'))
      const bodies = cards.map(card => card.querySelector('summary + .dct-advice-body'))
      const transcript = cards[0].closest('[data-conversation-scroll]')
      const frame = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      headers.forEach(header => header.click())
      await frame()
      headers[1].scrollIntoView({ block: 'start', behavior: 'instant' })
      await frame()
      const snapshot = () => ({ tops: headers.map(h => h.getBoundingClientRect().top),
        offsets: bodies.map(b => b.scrollTop), outer: transcript.scrollTop })
      const states = [snapshot()]
      for (const [i, body] of bodies.entries()) {
        if (body.getBoundingClientRect().top < headers[i].getBoundingClientRect().bottom - 1) throw new Error('overlap')
        body.scrollTop = 100 + i
        await frame()
        states.push(snapshot())
      }
      return states
    })
    for (const [index, state] of positions.entries()) {
      assert.deepEqual(state.tops, positions[0].tops)
      assert.equal(state.outer, positions[0].outer)
      assert.deepEqual(state.offsets, [100, 101, 102].map((value, i) => i < index ? value : 0))
    }
    stage('the turn process control hides and restores both cards')
    await setProcessOpen(false)
    await setProcessOpen(true)
    assert.deepEqual(await order(), expected)
    assert.deepEqual(await evaluate(cdp, () => [...document.querySelectorAll('.dct-advice-row details[open] .dct-advice-body')]
      .map(body => body.scrollTop)), [100, 101, 102])
    await typeInto(cdp, COMPOSER, '/advisor Fixture private question again')
    await pressKey(cdp, 'Enter')
    await waitFor(cdp, () => document.querySelectorAll('[data-placement="turn"] [data-state="private"]').length === 2,
      { label: 'second private answer in the flow' })
    assert.deepEqual(await order(), [...expected, 'manual'])
    assert.deepEqual(await evaluate(cdp, () => [...document.querySelectorAll('.dct-advice-row details[open] .dct-advice-body')]
      .map(body => body.scrollTop)), [100, 101, 102])
    await evaluate(cdp, () => document.querySelector('[data-advisor-trigger="delivery"] summary').click())
    const card = await evaluate(cdp, () => {
      const nodes = document.querySelectorAll('[data-placement="turn"] [data-advisor-trigger="delivery"]')
      const node = nodes[0]
      const detail = node.querySelector('details')
      const collapsed = !detail.open
      detail.querySelector('summary').click()
      const fields = [...detail.querySelectorAll('dd')].map(field => field.innerText)
      return [nodes.length, collapsed, !!node.querySelector('.dct-advice-time'),
        fields.includes('advisor-local/advisor-reader'),
        fields.some(field => field.startsWith('Fixture advice from the second model.')),
        fields.includes('Fixture verification completed.')]
    })
    assert.deepEqual(card, [1, true, true, true, true, true])
    assert.deepEqual(fixture, { manual: 2, plan: 1, delivery: 1, answered: 1, assessed: 1, final: 1, unexpected: 0 })
    stage('a later turn leaves prior cards at the original events')
    await typeInto(cdp, COMPOSER, 'Fixture follow-up task')
    await pressKey(cdp, 'Enter')
    await waitFor(cdp, () => document.body.innerText.includes('Follow-up complete'), { label: 'follow-up reply' })
    const appended = [...expected, 'manual', 'user', 'delivery']
    assert.deepEqual(await order(), appended)
    assert.deepEqual(await evaluate(cdp, () => [...document.querySelectorAll('.dct-advice-row details[open] .dct-advice-body')]
      .slice(0, 2).map(body => body.scrollTop)), [100, 101])
    await waitFor(cdp, () => !!document.querySelector('[data-turn-process="2"]:enabled[aria-expanded]'),
      { label: 'second turn settled' })
    await evaluate(cdp, () => document.querySelector('[data-turn-process="2"][aria-expanded="false"]')?.click())
    const secondVisible = () => evaluate(cdp, () => document.body.innerText.includes('Follow-up complete')
      && !!document.querySelector('[data-chat-turn="2"][data-chat-flow-kind="chat-toolbox-advisor"]:not([data-turn-process-hidden])'))
    await settle(cdp)
    assert.ok(await secondVisible())
    await setProcessOpen(false)
    assert.ok(await secondVisible())
    await setProcessOpen(true)
    const openTool = async index => {
      await evaluate(cdp, () => document.querySelector('.dct-coding-tools').click())
      await waitFor(cdp, () => document.querySelectorAll('.dct-coding-menu [role=menuitem]').length === 2, { label: 'two coding tools' })
      await evaluate(cdp, i => document.querySelectorAll('.dct-coding-menu [role=menuitem]')[i].click(), index)
    }
    stage('current acceptance checklist')
    await openTool(0)
    await waitFor(cdp, () => document.querySelector('.dct-checklist summary')?.textContent.includes('Fixture follow-up task'), { label: 'current requirements' })
    assert.equal(await evaluate(cdp, () => document.querySelector('.dct-checklist').textContent.includes('Fixture task for delivery')), false)
    await evaluate(cdp, () => document.querySelector('.dct-checklist summary').click())
    await waitFor(cdp, () => !!document.querySelector('.dct-checklist details[open]'), { label: 'source reference' })
    await pressKey(cdp, 'Escape')
    await waitFor(cdp, () => !document.querySelector('.dct-checklist'), { label: 'closed panel' })
    stage('coding records preview and clear')
    await waitFor(cdp, () => document.activeElement.matches('.dct-coding-tools'), { label: 'return to coding tools' })
    await openTool(1)
    await waitFor(cdp, () => document.querySelector('.dct-checklist summary')?.textContent.includes('Fixture follow-up task'), { label: 'task record' })
    await evaluate(cdp, () => [...document.querySelectorAll('.dct-accept')].find(b => /恢复摘要|Restore summary/u.test(b.textContent)).click())
    await waitFor(cdp, () => document.querySelector('.dct-checklist')?.textContent.includes('不授予任何操作权限'), { label: 'bounded preview' })
    await pressKey(cdp, 'Escape')
    await waitFor(cdp, () => !document.querySelector('.dct-checklist'), { label: 'cancel preview' })
    await waitFor(cdp, () => document.activeElement.matches('.dct-coding-tools'), { label: 'return to coding tools' })
    await openTool(1)
    await waitFor(cdp, () => !!document.querySelector('.dct-checklist summary'), { label: 'retained records' })
    await evaluate(cdp, () => [...document.querySelectorAll('.dct-accept')].find(b => /清除记录|Clear records/u.test(b.textContent)).click())
    await waitFor(cdp, () => [...document.querySelectorAll('.dct-accept')].some(b => /^(确认|Confirm)$/u.test(b.textContent)), { label: 'explicit clear' })
    await evaluate(cdp, () => [...document.querySelectorAll('.dct-accept')].find(b => /^(确认|Confirm)$/u.test(b.textContent)).click())
    await waitFor(cdp, () => /已清除|Records cleared/u.test(document.querySelector('.dct-checklist')?.textContent), { label: 'cleared task' })
    await pressKey(cdp, 'Escape')
    stage('review in active session')
    await prepareReview()
    await settle(cdp)
    await typeInto(cdp, COMPOSER, '/review fixture')
    await pressKey(cdp, 'Enter')
    // The fixture returns one finding, then rejects it in the independent check.
    await waitFor(cdp, () => !!document.querySelector('.dct-review input:enabled'), { label: 'selectable finding' }).catch(async error => {
      console.log('  Review state', await evaluate(cdp, () => ({ button: !!document.querySelector('.dct-review-btn'),
        card: !!document.querySelector('.dct-review'), draft: document.querySelector('[data-composer-input]')?.textContent.includes('/review'),
        plain: document.body.innerText.includes('Synthetic review') })))
      throw error
    })
    stage('select and submit')
    await evaluate(cdp, () => document.querySelector('.dct-review input').click())
    await pressKey(cdp, 'Escape')
    await waitFor(cdp, () => !document.querySelector('.dct-review'), { label: 'closed review' })
    stage('composer controls coexist with a draft and review results')
    await settle(cdp)
    await typeInto(cdp, COMPOSER, 'abc')
    for (const width of [320, 375, 480, 768, 900, 1280]) {
      await resize(width)
      const metrics = await evaluate(cdp, async () => {
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        const tools = document.querySelector('.dct-coding-tools')
        const review = document.querySelector('.dct-review-btn[aria-haspopup]')
        const send = document.querySelector('button[class*="_primary"][aria-busy]')
        const model = document.querySelector('button[aria-haspopup="menu"][title="advisor-writer"]')
        const enhance = document.querySelector('.dsh-pe-button')
        return [tools, review, send, model, enhance].map(node => {
          if (!node) return null
          const r = node.getBoundingClientRect()
          return [Math.round(r.left), Math.round(r.right), Math.round(r.top), Math.round(r.bottom),
            node.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))]
        })
      })
      assert.ok(metrics.every(box => box && box[0] >= 0 && box[1] <= width && box[4]),
        'composer controls must be visible and clickable at ' + width + 'px ' + JSON.stringify(metrics))
      for (const [i, a] of metrics.entries()) {
        for (const b of metrics.slice(i + 1)) {
          assert.ok(a[1] <= b[0] || b[1] <= a[0] || a[3] <= b[2] || b[3] <= a[2], 'overlap at ' + width)
        }
      }
    }
    await settle(cdp)
    await pressKey(cdp, 'ControlA')
    await pressKey(cdp, 'Backspace')
    await evaluate(cdp, () => document.querySelector('.dct-review-btn[aria-haspopup]').click())
    await waitFor(cdp, () => !!document.querySelector('.dct-review input:checked'), { label: 'retained selection' })
    await evaluate(cdp, () => document.querySelector('[role="dialog"] .dct-review-btn:not(article button)').click())
    await waitFor(cdp, () => document.querySelector('.dct-review')?.innerText.includes('Fixture guarded'), { label: 'independent verdict' })
    console.log('  PASS structured review, selection, Escape and read-only feedback')
    await cdp.send('Page.reload')
    await waitFor(cdp, () => document.querySelectorAll('[data-advisor-trigger="delivery"]').length === 2,
      { label: 'replayed advisor records', timeoutMs: 15000 })
    assert.deepEqual(await order(), appended.filter(item => item !== 'manual'))
    console.log('  PASS independent cards, later turn and durable replay')
  })
}

if (process.argv[1] && process.argv[1].endsWith('advisor-review-dom.mjs')) await run(process.argv[2])
