#!/usr/bin/env node
/** Offline account surface. The slot wrappers mirror the DSH 0.2.2-rc.5 Web tree.
 * No account, network requests, model responses or production copy are used. */
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { evaluate, loadBrowserModule, pressKey, withIsolatedPage } from './lib/cdp.mjs'

// A readout for old builds that fail today's behavioral assertions. The
// isolated package runner must always execute the full suite.
const measureOnly = resolve(process.argv[1]) === fileURLToPath(import.meta.url) && process.argv[2] === '--measure'

await withIsolatedPage(1280, 820, async cdp => {
  await loadBrowserModule(cdp, 'src/styles/activity-bar.js', 'Bar')
  await loadBrowserModule(cdp, 'src/sidebar/sidebar-entry.js', 'Dock')
  await loadBrowserModule(cdp, 'src/sidebar/guards.js', 'Guards')
  const results = await evaluate(cdp, async only => {
    const q = s => document.querySelector(s)
    const sheet = text => {
      const el = document.createElement('style')
      el.textContent = text
      document.head.append(el)
      return el
    }
    sheet(`
      * { box-sizing:border-box }
      body { margin:0; font:14px system-ui; background:#fff }
      .clip { width:360px; height:820px; overflow:hidden }
      [data-slot] { display:contents }
      .side { display:flex; flex-direction:column; width:100%; height:100%; padding:6px 8px; background:#f6f7f9 }
      [data-sidebar-scrollport] { flex:1 }
      .foot { display:flex; flex-direction:column }
      .settings { width:100%; min-width:0 }
      .row { display:flex; align-items:center; position:relative; gap:8px; width:100%; margin:4px 0 }
      .owner { position:relative; flex:1; min-width:0; margin-inline:2px }
      .anchor { display:inline-flex; width:100% }
      .trigger { width:100%; height:44px; display:flex; align-items:center; padding:6px; border:0; background:transparent }
      .avatar { display:block; width:24px; height:24px; border-radius:50%; background:#4568b1 }
      .notices { position:absolute; inset-inline:0; bottom:calc(100% + 4px); z-index:1 }
      .stack { width:100%; max-width:280px; position:relative; isolation:isolate }
      .card { position:relative; width:100%; padding:20px; font:14px/22px system-ui; border-radius:16px; background:white; box-shadow:0 1px 10px #0002 }
      .card[data-front=false] { position:absolute; inset:0; height:100%; transform:translateY(-4px) scaleX(.97); pointer-events:none; z-index:-1; overflow:hidden }
      .copy { display:flex; flex-direction:column; gap:2px; overflow-wrap:anywhere }
      .copy p { margin:0; white-space:pre-wrap }
      .copy strong { line-height:20px }
      .close { position:absolute; top:6px; right:6px; padding:0; width:18px; height:18px; background:transparent; border:0 }
      .action { min-height:28px; padding:4px 10px; margin-top:12px; border:0; border-radius:8px; color:#204fa5; background:#ecf1fc }
      .action:focus-visible, .close:focus-visible { outline:2px solid Highlight }
    `)
    document.body.innerHTML = `<div class="clip" data-sidebar-collapsed="false"><div data-slot="sidebar"><div class="side">
      <div data-sidebar-scrollport></div><div class="foot"><div class="settings"><div data-slot="sidebar.settings"><div class="row">
      <div data-slot="settings.launcher"><div class="owner" data-inset="true">
      <div class="notices"><div data-slot="settings.launcher.notifications"><div class="stack">
        <aside data-front="false" aria-hidden="true" class="card"><div role="status">Earlier</div><button tabindex="-1" class="close" aria-label="Dismiss">×</button></aside>
        <aside data-front="true" aria-hidden="false" class="card"><div role="status" class="copy"><strong>功能更新</strong><p>新版本已上线，可以在账户设置里查看详情。</p></div>
          <button class="action" aria-disabled="false" aria-label="Retry"><span aria-hidden="true"><svg width="10" height="10"></svg></span><span>查看详情</span></button>
          <button class="action" aria-haspopup="menu" id="more"><span>更多</span><span>操作</span></button>
          <button class="close" aria-label="Dismiss">×</button></aside>
      </div></div></div><span class="anchor"><button class="trigger" aria-haspopup="menu" data-collapsed="false" data-signed-out="false" aria-label="Account"><span class="avatar"></span><span>Account</span></button></span></div></div>
      </div><div role="dialog"><button id="ordinary" aria-disabled="false" aria-label="Notification">通知设置</button></div>
      </div></div></div></div></div></div><main></main>`
    q('[role=dialog]').style.position = 'fixed'
    q('[role=dialog]').style.left = '600px'
    const root = q('.clip'), card = q('[data-front=true]'), copy = q('p'), action = q('.action')
    const close = card.querySelector('.close'), more = q('#more'), account = q('.trigger'), slot = q('.notices')
    const clicks = { close: 0, action: 0, more: 0, account: 0, ordinary: 0, update: 0 }
    for (const [name, node] of Object.entries({ close, action, more, account, ordinary: q('#ordinary') })) {
      node.onclick = () => { clicks[name]++ }
    }
    const measure = () => {
      const range = document.createRange()
      range.selectNodeContents(copy)
      const box = card.getBoundingClientRect(), rect = close.getBoundingClientRect()
      return { width: box.width, body: copy.offsetWidth, height: box.height, left: box.left, right: box.right,
        lines: new Set([...range.getClientRects()].map(r => Math.round(r.top))).size,
        close: rect.width, action: action.offsetWidth, more: more.offsetWidth,
        hit: document.elementFromPoint(rect.x + 9, rect.y + 9) === close,
        icons: document.querySelectorAll('[data-chat-toolbox-dock-host] button').length,
        marked: slot.querySelectorAll('[data-chat-toolbox-status-dock]').length }
    }
    const before = measure(), bar = sheet(globalThis.Bar.SIDEBAR_ACTIVITY_BAR_STYLES)
    const release = globalThis.Dock.mountSidebarEntryDock(), titles = globalThis.Guards.mountActivityBarTitles()
    const enabled = measure()
    if (only) {
      await document.fonts.ready
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      return { before, enabled, stable: measure() }
    }
    const sizes = [300, 320, 360, 420].map(width => { root.style.width = width + 'px'; return { limit: width, ...measure() } })
    root.style.width = '360px'
    const owner = q('[data-slot="settings.launcher"]')
    owner.replaceWith(q('.owner'))
    const unwrapped = measure()
    q('.row').prepend(owner)
    owner.append(q('.owner'))
    slot.hidden = true
    const hidden = card.getClientRects().length === 0
    slot.hidden = false
    const background = q('[data-front=false]')
    const stack = [getComputedStyle(background).pointerEvents, background.querySelector('button').tabIndex, background.getAttribute('aria-hidden')]
    const update = document.createElement('button')
    update.setAttribute('aria-disabled', 'false')
    update.setAttribute('aria-label', 'Notifications')
    update.innerHTML = '<span aria-hidden="true"><svg></svg></span><span>Notifications</span>'
    update.onclick = () => { clicks.update++ }
    q('.row').append(update)
    await Promise.resolve()
    const icon = q('[data-chat-toolbox-dock-host] button[aria-label="Notifications"]')
    icon?.click()
    const dot = globalThis.Dock.setUpdatePresentationActive(true)
    const updateMode = { visible: !!icon?.offsetWidth, source: update.offsetWidth, cta: action.offsetWidth, ordinary: q('#ordinary').offsetWidth }
    more.focus()
    const borrowed = more.hasAttribute('title')
    more.click()
    q('#ordinary').click()
    account.click()
    const triggerWidth = account.offsetWidth
    update.setAttribute('aria-disabled', 'true')
    icon?.click()
    update.removeAttribute('aria-disabled')
    card.append(update)
    icon?.click()
    await Promise.resolve()
    const recycled = [update.hasAttribute('data-chat-toolbox-status-dock'), !!icon?.isConnected]
    update.remove()
    dot()
    let scans = 0
    const original = document.body.querySelectorAll.bind(document.body)
    document.body.querySelectorAll = s => { scans++; return original(s) }
    await new Promise(resolve => setTimeout(resolve, 190))
    scans = 0
    const originalCopy = copy.textContent
    for (let i = 0; i < 120; i++) {
      copy.textContent = originalCopy + i
      q('main').textContent = String(i)
      await Promise.resolve()
    }
    copy.textContent = originalCopy
    await new Promise(resolve => setTimeout(resolve, 200))
    const streamScans = scans
    delete document.body.querySelectorAll
    q('.row').append(update)
    await Promise.resolve()
    const modeChanges = [update.hasAttribute('data-chat-toolbox-status-dock')]
    const branch = document.createElement('section'), marker = document.createElement('div')
    branch.append(marker)
    q('main').append(branch)
    marker.setAttribute('data-bt-layout', 'team')
    await Promise.resolve()
    modeChanges.push(update.hasAttribute('data-chat-toolbox-status-dock'))
    branch.remove()
    await new Promise(resolve => setTimeout(resolve, 180))
    modeChanges.push(update.hasAttribute('data-chat-toolbox-status-dock'))
    // Keep suspension while another marker survives the first removal.
    const second = document.createElement('div')
    second.setAttribute('data-bt-motion', 'active')
    q('main').append(marker, second)
    await Promise.resolve()
    const multiple = [update.hasAttribute('data-chat-toolbox-status-dock')]
    marker.remove()
    await Promise.resolve()
    multiple.push(update.hasAttribute('data-chat-toolbox-status-dock'))
    second.remove()
    await Promise.resolve()
    multiple.push(update.hasAttribute('data-chat-toolbox-status-dock'))
    const column = document.createElement('div')
    column.className = 'bt-leftcol'
    q('main').append(column)
    await Promise.resolve()
    const byClass = [update.hasAttribute('data-chat-toolbox-status-dock')]
    column.classList.add('unrelated')
    await Promise.resolve()
    byClass.push(update.hasAttribute('data-chat-toolbox-status-dock'))
    column.classList.remove('bt-leftcol')
    await Promise.resolve()
    byClass.push(update.hasAttribute('data-chat-toolbox-status-dock'))
    update.remove()
    await Promise.resolve()
    document.body.setAttribute('data-bt-layout', 'team')
    const bot = measure()
    document.body.removeAttribute('data-bt-layout')
    globalThis.finishNoticeTest = () => {
      const same = q('.action') === action && q('[data-front=true] .close') === close
      const focused = document.activeElement === close
      titles(); release(); bar.disabled = true
      return { same, focused, restored: measure(), clicks }
    }
    action.focus()
    return { before, enabled, sizes, unwrapped, hidden, stack, updateMode, borrowed, triggerWidth, recycled, streamScans, modeChanges, multiple, byClass, bot }
  }, measureOnly)
  if (measureOnly) {
    assert.deepEqual(results.stable, results.enabled, 'layout must settle before comparing builds')
    console.log('Notice geometry', JSON.stringify(results))
    return
  }
  await pressKey(cdp, 'Enter')
  await evaluate(cdp, () => document.querySelector('[data-front=true] .close').focus())
  await pressKey(cdp, 'Space')
  const final = await evaluate(cdp, () => globalThis.finishNoticeTest())
  console.log('Notice metrics', JSON.stringify({ ...results, ...final }))
  const { before, enabled, sizes, unwrapped, hidden, stack, updateMode, borrowed, triggerWidth, recycled, streamScans, bot } = results
  assert.equal(before.width, 280)
  for (const sample of [...sizes, enabled, unwrapped]) {
    assert.ok(sample.body >= 170 && sample.lines <= 3, 'normal text measure')
    assert.ok(sample.left >= 46 && sample.right <= (sample.limit ?? 360), 'no clipping or rail overlap')
    assert.equal(sample.close, 18)
    assert.equal(sample.hit, true)
    assert.equal(sample.action, before.action)
    assert.equal(sample.more, before.more)
    assert.equal(sample.marked + sample.icons, 0)
  }
  assert.equal(enabled.width, before.width)
  assert.equal(hidden, true)
  assert.deepEqual(stack, ['none', -1, 'true'])
  assert.equal(borrowed, false)
  // The account trigger keeps its native full-row width; only docked icons
  // are compacted into the 36px activity-bar lane.
  assert.ok(triggerWidth > 36)
  assert.equal(updateMode.visible, true)
  assert.equal(updateMode.source, 0)
  assert.ok(updateMode.ordinary > 36 && updateMode.cta === before.action)
  assert.deepEqual(recycled, [false, false])
  assert.deepEqual(results.modeChanges, [true, false, true], 'removing the DS Bot shell must resume the dock')
  assert.deepEqual(results.multiple, [false, false, true], 'resume only after the final DS Bot marker leaves')
  assert.deepEqual(results.byClass, [false, false, true], 'a live shell can leave DS Bot by changing class')
  assert.equal(streamScans, 0)
  assert.deepEqual(bot, before)
  assert.deepEqual(final.restored, before)
  assert.ok(final.same && final.focused)
  assert.deepEqual(final.clicks, { close: 1, action: 1, more: 1, account: 1, ordinary: 1, update: 1 })
  console.log('PASS native notices, focus, update action, host ownership and cleanup')
})
