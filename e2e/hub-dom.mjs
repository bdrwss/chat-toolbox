#!/usr/bin/env node
/** Exercise actual form focus and narrow cards without connecting to DSH. */
import assert from 'node:assert/strict'
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { evaluate, loadBrowserModule, pressKey, waitFor, withIsolatedPage } from './lib/cdp.mjs'

await withIsolatedPage(320, 800, async (cdp, resize) => {
  const regressions = []
  const click = selector => evaluate(cdp, s => {
    const element = document.querySelector(s)
    element.focus()
    element.click()
  }, selector)
  const focus = selector => waitFor(cdp, s => document.activeElement.matches(s), { label: `focus ${selector}`, args: [selector] })
  const checkActions = async selector => {
    const bad = await evaluate(cdp, s => {
      const actions = [...document.querySelectorAll(`${s} button[data-ct-icon]`)]
      return actions.length ? actions.filter(node => !node.textContent.trim() || node.getAttribute('aria-label') !== node.textContent
        || node.offsetWidth < 32 || node.offsetHeight < 32
        || getComputedStyle(node, '::before').maskImage === 'none')
        .map(node => node.closest('[data-ct-icon]').dataset.ctIcon) : ['missing buttons']
    }, selector)
    assert.deepEqual(bad, [], `named, visible actions in ${selector}`)
  }
  await evaluate(cdp, () => { document.body.style.font = '14px system-ui' })
  await loadBrowserModule(cdp, 'e2e/lib/hub-fixture.js', 'HubTest')
  await waitFor(cdp, () => !!document.querySelector('article'))
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  assert.deepEqual(await evaluate(cdp, () => {
    const sample = document.createElement('div')
    document.body.append(sample)
    const moving = ['dsh-mr-spinner', 'dsh-pe-spinner', 'dsh-mr-dock-panel', 'dsh-mr-toast',
      'dsh-mr-toast-progress', 'dsh-ct-dialog-panel'].filter(name => {
      sample.className = name
      sample.style.animationDuration = name === 'dsh-mr-toast-progress' ? '2s' : ''
      return getComputedStyle(sample).animationName !== 'none'
    })
    sample.remove()
    return moving
  }), [], 'reduced motion wins over later rules and the inline countdown duration')
  await cdp.send('Emulation.setEmulatedMedia', { features: [] })
  assert.equal(await evaluate(cdp, () => {
    const body = document.querySelector('.dsh-ct-hub')
    return body.scrollWidth - body.clientWidth
  }), 0, 'the long base preset fits its card')
  const experts = '.dsh-ct-hub'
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
  await evaluate(cdp, s => document.querySelector(s).focus(), `${experts} [data-ct-icon=clear]`)
  await waitFor(cdp, () => {
    const button = document.activeElement
    const tooltip = document.getElementById(button.getAttribute('aria-describedby'))
    return tooltip?.matches('[role=tooltip]') && tooltip.textContent === button.getAttribute('aria-label')
  }, { label: 'focused action tooltip' })
  // Download while filtered, then restore the same file through the native file input.
  const downloadPath = await mkdtemp(join(tmpdir(), 'hub-experts-'))
  try {
    const snapshot = () => evaluate(cdp, () => globalThis.HubTest.experts)
    const writes = () => evaluate(cdp, () => globalThis.HubTest.expertWrites)
    const original = await snapshot()
    await cdp.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath })
    await click('[data-expert-transfer="export"]')
    const deadline = Date.now() + 10000
    let filename
    while (!filename && Date.now() < deadline) {
      filename = (await readdir(downloadPath)).find(name => name.endsWith('.json'))
      if (!filename) await delay(50)
    }
    assert.ok(filename, 'browser downloaded an expert JSON file')
    const file = join(downloadPath, filename)
    const exported = JSON.parse(await readFile(file, 'utf8'))
    assert.deepEqual(exported.experts, original, 'all custom fields, no Host presets or runtime metadata')
    await click(`${experts} [data-ct-icon=clear]`)
    await focus(`${experts} input[type=search]`)
    assert.equal(await evaluate(cdp, () => document.activeElement.value), '')

    const confirm = '[role=dialog] button.dsh-mr-btn-primary:enabled'
    const closed = () => waitFor(cdp, () => !document.querySelector('[role=dialog]'), { label: 'dialog closed' })
    await click('section:first-of-type article [data-ct-icon=edit]')
    await waitFor(cdp, () => !!document.querySelector('[role=dialog] textarea'))
    await click('[role=dialog] textarea')
    await pressKey(cdp, 'ControlA')
    await cdp.send('Input.insertText', { text: 'Local edit' })
    await click(confirm)
    await closed()
    await click('section:first-of-type article:last-child [data-ct-icon=remove]')
    await waitFor(cdp, () => !!document.querySelector('.dsh-ct-btn-danger'))
    await click('.dsh-ct-btn-danger')
    await closed()
    const local = { ...original[0], prompt: 'Local edit' }
    assert.deepEqual(await snapshot(), [local])

    const preview = async () => {
      await click('[data-expert-transfer="import"]')
      await waitFor(cdp, () => !!document.querySelector('[role=dialog] input[type=file]'))
      const { result } = await cdp.send('Runtime.evaluate', { expression: `document.querySelector('[role=dialog] input[type=file]')` })
      await cdp.send('DOM.setFileInputFiles', { objectId: result.objectId, files: [file] })
      await waitFor(cdp, names => {
        const dialog = document.querySelector('[role=dialog]')
        return dialog?.querySelector('input[type=checkbox]:not(:checked)') && names.every(name => dialog.textContent.includes(name))
      }, { args: [original.map(row => row.name)], label: 'preview with overwrite off' })
    }
    await preview()
    await pressKey(cdp, 'Escape')
    await closed()
    assert.deepEqual(await writes(), ['build'], 'cancelling preview does not save')
    await preview()
    await click(confirm)
    await closed()
    assert.deepEqual(await writes(), ['build', 'review'], 'skip existing by default')
    assert.deepEqual(await snapshot(), [local, original[1]])
    await preview()
    assert.equal(await evaluate(cdp, s => !!document.querySelector(s), confirm), false, 'all conflicts require opt-in')
    await click('[role=dialog] input[type=checkbox]')
    assert.deepEqual(await writes(), ['build', 'review'], 'overwrite waits for explicit confirmation')
    await evaluate(cdp, () => globalThis.HubTest.rejectNextExpertSave('review'))
    await click(confirm)
    await waitFor(cdp, () => {
      const pending = document.querySelectorAll('[role=dialog] details')
      return pending.length === 1 && pending[0].textContent.includes('Contract review')
        && !!document.querySelector('[role=dialog] input[type=checkbox]:not(:checked)')
    }, { label: 'failed save retains only unfinished rows and resets overwrite' })
    assert.deepEqual(await writes(), ['build', 'review', 'build'])
    await click('[role=dialog] input[type=checkbox]')
    await click(confirm)
    await closed()
    assert.deepEqual(await writes(), ['build', 'review', 'build', 'review'], 'retry skips completed rows')
    assert.deepEqual(await snapshot(), original, 'export and reimport preserved every field')
    console.log('Expert download, edit, remove, preview, cancellation, skip and overwrite passed')
  } finally {
    await rm(downloadPath, { recursive: true, force: true })
  }
  await evaluate(cdp, () => globalThis.HubTest.showTab('skills'))
  await waitFor(cdp, () => !document.querySelector('article') && !!document.querySelector('.dsh-ct-hub .dsh-mr-btn-primary'))
  await checkActions('.dsh-ct-hub')
  const add = '.dsh-ct-hub .dsh-mr-btn-primary'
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
  assert.equal(await evaluate(cdp, () => document.querySelectorAll('.dsh-ct-hub [role=tablist]').length), 0)
  await resize(1000)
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
  await waitFor(cdp, selector => {
    const button = document.querySelector(selector)
    return button?.getAttribute('aria-pressed') === 'true' && button.textContent.includes('Esc') && getComputedStyle(button).fontSize !== '0px'
  }, { label: 'recording with visible Escape hint', args: [record] })
  await pressKey(cdp, 'Escape')
  await waitFor(cdp, selector => {
    const button = document.querySelector(selector)
    return button?.getAttribute('aria-pressed') === 'false' && !button.disabled && button.tabIndex === 0
      && document.querySelector('.dsh-pe-shortcut-keys')?.textContent === 'Ctrl+E'
  }, { label: 'cancelled recording retains previous binding', args: [record] })
  if (!await evaluate(cdp, selector => document.activeElement.matches(selector), record)) {
    regressions.push('Escape did not restore focus to the shortcut recorder')
  }
  const checkPanel = async (selector, width, cols) => {
    const metrics = await evaluate(cdp, (selector, width) => {
      const main = document.querySelector('main')
      main.style.width = `${width}px`
      const panels = main.querySelector('.dsh-mr-panels') ?? main
      const columns = new Set([...main.querySelectorAll(selector)].map(el => el.offsetLeft)).size
      return { columns, overflow: panels.scrollWidth - panels.clientWidth }
    }, selector, width)
    assert.equal(metrics.columns, cols, `${selector} at ${width}px`)
    if (metrics.overflow > 0) regressions.push(`${selector} overflows by ${metrics.overflow}px at ${width}px`)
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
  await click('#dsh-mr-more-switches')
  const search = '.dct-switch-search input'
  await focus(search)
  assert.ok(await evaluate(cdp, () => {
    const input = document.activeElement
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', isComposing: true, bubbles: true }))
    return input.isConnected && input === document.activeElement && input.matches('input[type=search]')
  }), 'Escape during composition stays with the input method')
  const group = '[aria-controls=dct-groupConversation]'
  const more = '[aria-controls=dct-groupExtensions]'
  await pressKey(cdp, 'Tab')
  await focus(group)
  await pressKey(cdp, 'Space')
  await pressKey(cdp, 'Tab')
  await focus(more)
  await pressKey(cdp, 'Enter')
  await click(search)
  await cdp.send('Input.insertText', { text: 'TASK ACCEPTANCE' })
  await waitFor(cdp, () => document.querySelectorAll('.dct-switch-list input').length === 4)
  await click('.dct-switch-search button')
  await focus(search)
  assert.ok(await evaluate(cdp, () => document.querySelectorAll('.dct-switch-list input').length === 61
    && document.querySelector('[aria-controls=dct-groupConversation]').getAttribute('aria-expanded') === 'false'
    && document.querySelector('#dsh-mr-all-hubEnabled:enabled').checkVisibility()))
  await evaluate(cdp, () => globalThis.HubTest.rejectNextSwitch())
  await click('#dsh-mr-all-hubEnabled')
  await focus('#dsh-mr-all-hubEnabled')
  assert.ok(await evaluate(cdp, () => document.querySelector('#dsh-mr-all-hubEnabled').checked
    && document.querySelector('.dct-switch-meta [role=alert] #dct-switch-retry') && !globalThis.HubTest.writes.length))
  await click('#dct-switch-retry')
  await focus(search)
  await waitFor(cdp, () => globalThis.HubTest.writes.length === 1
    && document.querySelector('#dsh-mr-all-hubEnabled:enabled')?.checked === false, { label: 'immediate tool preference' })
  assert.deepEqual(await evaluate(cdp, () => globalThis.HubTest.writes[0]), [{ op: 'set', path: ['hubEnabled'], value: false }])
  assert.ok(await evaluate(cdp, () => {
    const track = key => document.querySelector('#dsh-mr-all-' + key + ' + .dsh-mr-switch-track')
    const on = track('enhancerEnabled')
    const off = track('hubEnabled')
    return getComputedStyle(on).backgroundColor !== getComputedStyle(off).backgroundColor
  }), 'checked and unchecked switches differ without depending on thumb animation')
  assert.ok(await evaluate(cdp, () => document.querySelector('.dct-switch-meta').textContent.includes('Saved')
    && document.querySelector('#dsh-mr-all-expertsEnabled').disabled))
  await pressKey(cdp, 'Escape')
  await focus('#dsh-mr-more-switches[aria-expanded=false]')
  await click('#dsh-mr-chatZh')
  assert.ok(await evaluate(cdp, () => document.querySelector('.dsh-mr-card-actions [data-ct-icon=save]:enabled') !== null
    && !document.querySelector('.dsh-mr-footer [data-ct-icon=save]') && globalThis.HubTest.writes.length === 1))
  await click('.dsh-mr-card-actions [data-ct-icon=save]:enabled')
  await waitFor(cdp, () => globalThis.HubTest.writes.length === 2
    && !!document.querySelector('.dsh-mr-card-actions [data-ct-icon=save]:disabled'), { label: 'translation card save' })
  assert.deepEqual(await evaluate(cdp, () => globalThis.HubTest.writes[1].map(op => op.path)), [['chatZh'], ['chatZhMode'], ['chatZhTarget']])
  await click('#dsh-mr-tab-data')
  await waitFor(cdp, () => !!document.querySelector('#dsh-mr-tab-data[aria-selected=true]'), { label: 'saved settings leave without a warning' })
  await checkActions('.dsh-mr-footer')
  assert.ok(await evaluate(cdp, () => document.querySelector('.dsh-mr-footer [data-ct-icon=save]').disabled))
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] })
  assert.ok(await evaluate(cdp, () => {
    const footer = document.querySelector('.dsh-mr-footer')
    return footer.scrollWidth <= footer.clientWidth && [...footer.querySelectorAll('button')].every(button => parseFloat(getComputedStyle(button).fontSize) > 0)
  }), 'forced colors retain readable action names and a contained footer')
  const sizes = [320, 360, 375, 480, 748, 768, 900, 1280, 1920]
  // Model browser zoom with a smaller CSS viewport and its corresponding device scale.
  const viewport = (width, scale = 1) => cdp.send('Emulation.setDeviceMetricsOverride', {
    width: Math.round(width / scale), height: Math.round(800 / scale), deviceScaleFactor: scale, mobile: false,
  })
  const layouts = [...sizes.map(width => [width, 1]), [1280, 1.25], [1280, 1.5], [1280, 2]]
  for (const zh of [false, true]) {
    await evaluate(cdp, zh => {
      document.body.style.cssText = 'margin:0;color-scheme:light dark;background:Canvas;color:CanvasText;font:14px system-ui'
      document.querySelector('main').style.cssText = 'width:100%;height:100dvh'
      globalThis.HubTest.conversation(zh)
    }, zh)
    await waitFor(cdp, () => document.querySelectorAll('.dct-advice-model').length === 2)
    const scheme = { name: 'prefers-color-scheme', value: zh ? 'dark' : 'light' }
    await cdp.send('Emulation.setEmulatedMedia', { features: [scheme] })
    for (const [width, scale] of layouts) {
      await viewport(width, scale)
      const bad = await evaluate(cdp, () => {
        const failed = []
        for (const node of document.querySelectorAll('.dct-advice-model,.dct-advice-row,.dct-advice-row [data-disclosure-row],.dsh-mr-dock-panel,.dsh-pt-status')) {
          if (node.scrollWidth > node.clientWidth + 1 || node.getBoundingClientRect().right > innerWidth + 1) {
            failed.push(node.className || node.tagName)
          }
        }
        for (const row of document.querySelectorAll('.dct-advice-row')) {
          const fields = [...row.querySelectorAll('.dct-advice-summary span,.dct-advice-action')]
          if (fields.length < 4 || fields.some(n => !n.checkVisibility() || !n.textContent || !n.clientHeight)) failed.push('missing fields')
          const summary = row.querySelector('[data-disclosure-row]').getBoundingClientRect()
          if (row.querySelector('.dct-advice-action')?.getBoundingClientRect().left < summary.right - 1) failed.push('cancel overlap')
        }
        return failed
      })
      assert.deepEqual(bad, [], 'conversation layout ' + [zh, width, scale])
    }
    await evaluate(cdp, () => {
      const draft = document.querySelector('.fixture-chat input')
      draft.focus()
      draft.value = 'abc'
      draft.setSelectionRange(1, 2)
      globalThis.tick = document.querySelector('.dsh-pt-elapsed').textContent
    })
    await waitFor(cdp, () => globalThis.tick !== document.querySelector('.dsh-pt-elapsed').textContent, { label: 'timer updated' })
    assert.ok(await evaluate(cdp, () => {
      const draft = document.activeElement
      return draft.value === 'abc' && draft.selectionStart === 1 && draft.selectionEnd === 2
        && !!document.querySelector('.dsh-mr-dock-btn') && !!document.querySelector('.dct-advice-time')
    }), 'timer updates leave the draft and selection alone')
    await evaluate(cdp, zh => globalThis.HubTest.settings(false, zh), zh)
    await waitFor(cdp, () => !!document.querySelector('#dsh-mr-more-switches'))
    await click('#dsh-mr-more-switches')
    await focus(search)
    for (const [width, scale] of layouts) {
      await viewport(width, scale)
      assert.ok(await evaluate(cdp, () => {
        const panel = document.querySelector('.dsh-ct-dialog-panel')
        const input = document.querySelector('.dct-switch-search input')
        const list = document.querySelector('.dct-switch-list')
        list.scrollTop = list.scrollHeight
        const end = list.querySelector('section:last-child button').getBoundingClientRect()
        return [panel, list, panel.querySelector('.dsh-ct-dialog-body')].every(node => node.scrollWidth <= node.clientWidth + 1)
          && input.getBoundingClientRect().top >= 0 && end.bottom <= innerHeight && end.top >= input.getBoundingClientRect().bottom
      }), 'switch dialog bounds ' + [zh, width, scale])
    }
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
    await viewport(375)
    await cdp.send('Input.insertText', { text: zh ? '验收' : 'task acceptance' })
    await waitFor(cdp, () => document.querySelectorAll('.dct-switch-list input').length === 4)
    const point = await evaluate(cdp, () => {
      const box = document.querySelector('.dct-switch-group').getBoundingClientRect()
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
    })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await waitFor(cdp, () => !!document.querySelector('.dct-switch-group[aria-expanded=false]'), { label: 'touch collapse' })
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false })
    await pressKey(cdp, 'Escape')
    await focus('#dsh-mr-more-switches[aria-expanded=false]')
  }
  console.log('Bilingual advisor summaries, timer focus, switch zoom and touch passed')
  await evaluate(cdp, () => globalThis.HubTest.unmount())
  assert.equal(await evaluate(cdp, () => document.body.style.overflow), '')
  for (const regression of regressions) console.error('Hub regression: ' + regression)
  assert.deepEqual(regressions, [])
  console.log('Hub cards, actions, dialog focus, PromptCraft and toolbox settings passed')
})
