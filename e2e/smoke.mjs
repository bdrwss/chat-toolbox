#!/usr/bin/env node
/** Real PromptCraft checks. Only the isolated launcher supplies a live target. */
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { SWITCHES } from '../src/config/domains.js'
import { en, ja, ko, zh } from '../src/enhancer/client/locale.js'
import { settingsZh, settingsEn } from '../src/locale/toolbox.js'
import {
  evaluate, hover, navigate, openContextMenu, pressKey, typeInto, waitFor, withIsolatedPage,
} from './lib/cdp.mjs'

const DRAFT = 'Summarize the failing login flow and name the likely root cause'
const SPARKLE = 'button.dsh-pe-button'
const ENABLED = SPARKLE + ':enabled[aria-disabled="false"]'
const BADGE = 'button[data-dsh-pe-rule-trigger]'
const COMPOSER = '[data-composer-input]'
const labels = key => [zh, en, ja, ko].map(locale => locale[key])

async function settleUi(cdp) {
  await waitFor(cdp, sel => {
    const composer = document.querySelector(sel)
    if (!composer?.isContentEditable || composer.closest('[inert]')) return false
    composer.focus()
    return document.activeElement === composer || composer.contains(document.activeElement)
  }, { args: [COMPOSER], label: 'editable composer', timeoutMs: 45_000 })
}

function composerText(cdp) {
  return evaluate(cdp, sel => document.querySelector(sel)?.textContent ?? '', COMPOSER)
}

async function checkEmpty(cdp) {
  await waitFor(cdp, (sparkle, badge) => document.querySelector('.dsh-pe-owner-anchor')
    && !document.querySelector(sparkle) && !document.querySelector(badge)
    && !document.querySelector('.dsh-pe-control, .dsh-pe-tooltip, .dsh-pe-rule-picker'),
  { label: 'mounted composer without an empty control or tooltip', args: [SPARKLE, BADGE] })
  assert.equal(await composerText(cdp), '')
}

// A clean Web profile can ask for sign-in over the already editable composer.
// Dismiss only that optional prompt with Escape before checking pointer targets.
async function dismissSignIn(cdp) {
  const signIn = () => {
    const dialog = document.querySelector('[role="presentation"] [role="dialog"]')
    return !!dialog && /登录|sign in|login|ログイン|로그인/iu.test(dialog.textContent)
  }
  if (!await evaluate(cdp, signIn)) return
  await pressKey(cdp, 'Escape')
  await waitFor(cdp, () => !document.querySelector('[role="presentation"] [role="dialog"]'), { label: 'sign-in dismissed' })
  await settleUi(cdp)
}

async function openRulePicker(cdp) {
  const target = await evaluate(cdp, (sparkle, badge) => {
    const primary = document.querySelector(sparkle)
    const rule = document.querySelector(badge)
    const main = primary.getBoundingClientRect()
    const box = rule.getBoundingClientRect()
    const group = primary.closest('.dsh-pe-control').getBoundingClientRect()
    const middle = rect => [rect.left + rect.width / 2, rect.top + rect.height / 2]
    const [x, y] = middle(box)
    const label = rule.querySelector('.dsh-pe-active-rule')
    return {
      x, y, width: box.width, height: box.height, dx: box.right - main.right, dy: box.bottom - main.bottom,
      fits: group.width === main.width && group.height === main.height && main.width === 30 && main.height === 30,
      hit: document.elementFromPoint(...middle(main))?.closest('button') === primary
        && document.elementFromPoint(x, y)?.closest('button') === rule,
      textOnly: !rule.querySelector('svg') && !!label?.textContent && label.scrollWidth <= label.clientWidth,
    }
  }, ENABLED, BADGE)
  assert.deepEqual([target.width, target.height, target.dx, target.dy], [15, 15, 3, 4])
  assert.ok(target.fits && target.hit && target.textOnly, 'independent hit areas and legible badge within one button slot')
  const point = { x: target.x, y: target.y, button: 'left', clickCount: 1 }
  await cdp.send('Input.dispatchMouseEvent', { ...point, type: 'mousePressed' })
  await cdp.send('Input.dispatchMouseEvent', { ...point, type: 'mouseReleased' })
  await waitFor(cdp, () => !!document.querySelector('.dsh-pe-rule-picker [role="option"][aria-selected="true"]'),
    { label: 'selected rule after clicking the corner badge' })
}

async function checkPickerSettings(cdp, keyboard) {
  await openRulePicker(cdp)
  const point = await evaluate(cdp, names => {
    const picker = document.querySelector('.dsh-pe-rule-picker')
    const footer = picker.querySelector('.dsh-pe-rule-actions')
    const actions = footer.querySelectorAll('button')
    const button = actions[0]
    if (actions.length !== 1 || !button.matches('[data-pe-settings="open"]') || button.disabled
      || picker.querySelector('[data-pe-settings="configure"]') || !names.includes(button.textContent.trim())) return null
    const rect = button.getBoundingClientRect()
    const x = rect.right - 12
    const y = rect.top + rect.height / 2
    if (rect.width !== footer.getBoundingClientRect().width || document.elementFromPoint(x, y)?.closest('button') !== button) return null
    return { x, y, button: 'left', clickCount: 1 }
  }, labels('settingsRow'))
  assert.ok(point, 'exactly one full-width PromptCraft settings button')
  if (keyboard) {
    await pressKey(cdp, 'Tab')
    await waitFor(cdp, () => document.activeElement?.matches('.dsh-pe-rule-actions [data-pe-settings="open"]'),
      { label: 'keyboard focus on the sole settings row' })
    await pressKey(cdp, 'Space')
  } else {
    await cdp.send('Input.dispatchMouseEvent', { ...point, type: 'mousePressed' })
    await cdp.send('Input.dispatchMouseEvent', { ...point, type: 'mouseReleased' })
  }
  await checkEditor(cdp, false)
  assert.equal(await evaluate(cdp, () => document.querySelector('#dsh-pe-profile-select').value), 'default')
  await pressKey(cdp, 'Escape')
  await waitFor(cdp, () => !document.querySelector('.dsh-pe-settings-page, .dsh-pe-rule-picker'))
  await settleUi(cdp)
  assert.equal(await composerText(cdp), DRAFT)
}

async function checkTooltip(cdp, selector, key) {
  await hover(cdp, selector)
  await waitFor(cdp, (selector, names) => {
    const anchor = document.querySelector(selector)
    const tooltip = document.getElementById(anchor?.getAttribute('aria-describedby'))
    const name = anchor?.getAttribute('aria-label')
    return names.includes(name) && tooltip?.matches('.dsh-pe-tooltip[role="tooltip"]')
      && getComputedStyle(tooltip).visibility === 'visible' && tooltip.getBoundingClientRect().height > 0
      && tooltip.textContent.includes(name)
  }, { label: 'localized tooltip associated with its trigger', timeoutMs: 4_000, args: [selector, labels(key)] })
}

async function openPromptMenu(cdp) {
  await openContextMenu(cdp, ENABLED)
  await waitFor(cdp, (configure, rules) => {
    const items = [...document.querySelectorAll('[role="menuitem"]')].filter(node => node.getClientRects().length)
    return [configure, rules].every(names => items.some(item => names.some(name => item.textContent.includes(name))))
  }, { label: 'configuration and switch-rule menu items', args: [labels('configurePrompt'), labels('switchRules')] })
}

function configurePrompt(cdp) {
  return evaluate(cdp, names => [...document.querySelectorAll('[role="menuitem"]')]
    .find(node => node.getClientRects().length && names.some(name => node.textContent.includes(name))).click(), labels('configurePrompt'))
}

const toggleEditor = cdp => evaluate(cdp, () => document.querySelector('#dsh-pe-edit-profile').click())

async function checkEditor(cdp, expanded) {
  await waitFor(cdp, expanded => {
    const page = document.querySelector('.dsh-pe-settings-page')
    const toggle = page?.querySelector('#dsh-pe-edit-profile')
    if (!page?.querySelector('#dsh-pe-profile-select') || !page.querySelector('h2')?.textContent.includes('PromptCraft')
      || toggle?.getAttribute('aria-expanded') !== String(expanded)) return false
    const editor = document.getElementById(toggle.getAttribute('aria-controls'))
    const rows = page.querySelectorAll('.dsh-pe-summary-row')
    return expanded ? editor?.getBoundingClientRect().height > 0 && !rows.length : !editor && rows.length === 4
  }, { label: 'profile details and summary state', args: [expanded] })
}

async function closeAndClear(cdp) {
  await pressKey(cdp, 'Escape')
  await waitFor(cdp, () => !document.querySelector('.dsh-pe-settings-page,.dsh-mr-settings-page'), { label: 'settings panel to close' })
  await settleUi(cdp)
  assert.equal(await composerText(cdp), DRAFT)
  await pressKey(cdp, 'ControlA')
  await pressKey(cdp, 'Backspace')
  await checkEmpty(cdp)
}

// Start and stop on the page clock. Protocol calls and driver waits between
// actions stay outside the interval. A layout read confirms the new view exists.
async function measureInteractions(cdp) {
  const samples = { draft: [], settings: [], editor: [] }
  for (let round = -2; round < 9; round++) {
    const time = async (name, selector, act) => {
      await evaluate(cdp, (event, target) => {
        if (document.querySelector(target)) throw new Error(`Already mounted: ${target}`)
        window.toolboxTiming = new Promise(resolve => {
          const observer = new MutationObserver(() => {
            if (document.querySelector(target)?.getBoundingClientRect().height > 0) finish(performance.now() - start)
          })
          let start
          const begin = () => {
            start = performance.now()
            observer.observe(document.body, { subtree: true, childList: true, attributes: true })
          }
          const finish = ms => {
            clearTimeout(timer)
            document.removeEventListener(event, begin, true)
            observer.disconnect()
            resolve(ms)
          }
          const timer = setTimeout(() => finish(null), 5000)
          document.addEventListener(event, begin, { capture: true, once: true })
        })
      }, name === 'draft' ? 'beforeinput' : 'click', selector)
      await act()
      const ms = await evaluate(cdp, () => window.toolboxTiming)
      assert.ok(Number.isFinite(ms), `No layout for ${name}`)
      if (round >= 0) samples[name].push(ms)
    }
    // A selection reset during dialog teardown can drop the first insert. Wait
    // for the caret before timing and fail if this single insert is lost. The
    // ordinary smoke helper can fall back to a second insert after 120 ms.
    const ready = await evaluate(cdp, async sel => {
      const editor = document.querySelector(sel)
      editor.focus()
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      return !editor.textContent && document.activeElement === editor && editor.contains(window.getSelection()?.anchorNode)
    }, COMPOSER)
    assert.ok(ready, 'expected a focused, empty composer with a caret')
    await time('draft', ENABLED, () => cdp.send('Input.insertText', { text: DRAFT }))
    assert.equal(await composerText(cdp), DRAFT)
    await openPromptMenu(cdp)
    await time('settings', '#dsh-pe-edit-profile', () => configurePrompt(cdp))
    await time('editor', '#dsh-pe-profile-editor', () => toggleEditor(cdp))
    await toggleEditor(cdp)
    await closeAndClear(cdp)
  }
  console.log('PromptCraft samples in ms', JSON.stringify(samples))
}

export function toolSwitchDialog(cdp) {
  const openTools = async () => {
    await settleUi(cdp)
    await checkEmpty(cdp)
    await typeInto(cdp, COMPOSER, DRAFT)
    await waitFor(cdp, s => !!document.querySelector(s), { args: [ENABLED] })
    await dismissSignIn(cdp)
    await openPromptMenu(cdp)
    await configurePrompt(cdp)
    await checkEditor(cdp, false)
    await waitFor(cdp, labels => {
      const control = [...document.querySelectorAll('button,[role=tab],[role=menuitem]')]
        .find(node => node.getClientRects().length && labels.includes(node.textContent.trim()))
      if (!control) return false
      control.click()
      return true
    }, { args: [[settingsZh.settingsNav, settingsEn.settingsNav]], label: 'toolbox navigation' })
    await waitFor(cdp, () => {
      const button = document.querySelector('#dsh-mr-more-switches:enabled')
      if (!button) return false
      button.focus()
      button.click()
      return true
    }, { label: 'switch settings button' })
    await waitFor(cdp, keys => keys.every(key => document.getElementById('dsh-mr-all-' + key))
      && ['recallEnabled', 'versionTimelineEnabled', 'sidebarActivityBar', 'zhEnabled', 'enhancerEnabled', 'hubEnabled']
        .every(name => document.getElementById('dsh-mr-all-' + name)?.disabled === false),
    { args: [SWITCHES], label: 'complete switch list and six live switches' })
  }
  const closeTools = async () => {
    await pressKey(cdp, 'Escape')
    await waitFor(cdp, () => document.activeElement.matches('#dsh-mr-more-switches[aria-expanded=false]'),
      { label: 'return focus to switch settings' })
    await closeAndClear(cdp)
  }
  return { openTools, closeTools }
}

// Re-read the disposable profile after a real reload so local React state cannot pass alone.
async function checkToolPersistence(cdp) {
  const { openTools, closeTools } = toolSwitchDialog(cdp)
  const checkBar = expected => waitFor(cdp, on => {
    const toggle = document.getElementById('dsh-mr-all-sidebarActivityBar')
    const sheets = document.head.querySelectorAll('style[data-dsh-toolbox-activity-bar]')
    return toggle?.checked === on && !toggle.disabled && sheets.length === Number(on)
      && !toggle.matches('[aria-disabled=true]') && !!toggle.closest('[aria-busy=false]')
      && document.getElementById('dsh-mr-all-enhancerEnabled')?.checked === true
  }, { args: [expected], label: 'saved activity bar setting and style ownership' })
  const toggle = () => evaluate(cdp, () => document.getElementById('dsh-mr-all-sidebarActivityBar').click())
  console.log('  Open the toolbox switch dialog and check the complete switch list')
  await openTools()
  await checkBar(true)
  console.log('  Turn off the activity bar in the isolated profile')
  await toggle()
  await checkBar(false)
  await closeTools()
  console.log('  Reload the client and confirm the saved choice')
  await Promise.all([cdp.once('Page.loadEventFired', 30_000), cdp.send('Page.reload', { ignoreCache: true })])
  await openTools()
  await checkBar(false)
  console.log('  Re-enable the activity bar and check a single stylesheet')
  await toggle()
  await checkBar(true)
  await closeTools()
}

export async function runSmoke(address) {
  await withIsolatedPage(1280, 850, async cdp => {
    // Progress is a fixed list of check names. No host strings, URLs, exception
    // payloads, screenshots or dumps of a potentially unauthenticated page.
    const check = name => console.log('  ' + name)
    check('Load the isolated composer')
    await navigate(cdp, address)
    await settleUi(cdp)
    check('Empty composer hides both controls without reserving space')
    await checkEmpty(cdp)
    check('Typing shows the sparkle and a 15px square badge at its lower right')
    await typeInto(cdp, COMPOSER, DRAFT)
    await waitFor(cdp, sel => !!document.querySelector(sel), { label: 'enabled button', args: [ENABLED] })
    assert.equal(await composerText(cdp), DRAFT)
    await dismissSignIn(cdp)
    await checkTooltip(cdp, ENABLED, 'enhance')
    await checkTooltip(cdp, BADGE, 'switchRules')
    await openRulePicker(cdp)
    await pressKey(cdp, 'Escape')
    await waitFor(cdp, () => !document.querySelector('.dsh-pe-rule-picker'))
    check('Switch to a two-letter rule and back without widening the corner or changing the draft')
    for (const key of ['badgeWorkbuddy', 'badgeDefault']) {
      await openRulePicker(cdp)
      await evaluate(cdp, names => [...document.querySelectorAll('.dsh-pe-rule-option[role="option"]')]
        .find(row => names.includes(row.querySelector('.dsh-pe-rule-badge')?.textContent)).click(), labels(key))
      await waitFor(cdp, (selector, names) => !document.querySelector('.dsh-pe-rule-picker')
        && names.includes(document.querySelector(selector)?.textContent),
      { args: [BADGE, labels(key)], label: 'updated badge after rule switch' })
      assert.equal(await composerText(cdp), DRAFT)
    }
    check('Only PromptCraft settings remains in the footer, clickable across the whole row')
    await checkPickerSettings(cdp, false)
    check('Tab and Space open that same settings row and preserve the draft')
    await checkPickerSettings(cdp, true)
    check('Right-click offers rule switching and opens PromptCraft settings')
    await openPromptMenu(cdp)
    await configurePrompt(cdp)
    await checkEditor(cdp, false)
    check('Expand details, reveal the built-in read-only prompt, then restore the summary')
    await toggleEditor(cdp)
    await checkEditor(cdp, true)
    await evaluate(cdp, () => document.querySelector('button[aria-controls="dsh-pe-default-prompt"]').click())
    await waitFor(cdp, () => {
      const prompt = document.querySelector('#dsh-pe-default-prompt')
      return prompt?.readOnly && prompt.value.length > 0
    })
    await toggleEditor(cdp)
    await checkEditor(cdp, false)
    check('Escape keeps the draft and clearing it hides both controls')
    await closeAndClear(cdp)
    await checkToolPersistence(cdp)
    if (process.env.E2E_TIMINGS === '1') await measureInteractions(cdp)
  })
}

// Preserve the package's test:e2e script without accepting a URL or a dirty profile.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { runCli } = await import('./isolated.mjs')
  await runCli([...process.argv.slice(2), 'smoke'], runSmoke)
}
