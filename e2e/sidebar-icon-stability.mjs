#!/usr/bin/env node
/**
 * Computed-style regression for the activity-bar icon buttons.
 *
 * Renders the shipped stylesheet beside a structural copy of DSH's SidebarRoot
 * and the host's wide/collapsed metrics. No profile, account or network is
 * touched. Unlike the string assertions in tests/client-ui.test.js this catches
 * inheritance, animation and selector-specificity failures: the same controls
 * are measured before, during and after collapse/expand.
 */
import assert from 'node:assert/strict'
import { evaluate, loadBrowserModule, withIsolatedPage } from './lib/cdp.mjs'

await withIsolatedPage(1000, 900, async cdp => {
  await loadBrowserModule(cdp, 'src/styles/activity-bar.js', 'ActivityBarTest')
  await loadBrowserModule(cdp, 'src/sidebar/guards.js', 'SidebarGuards')
  const outcome = await evaluate(cdp, async () => {
    const css = globalThis.ActivityBarTest.SIDEBAR_ACTIVITY_BAR_STYLES
    const style = document.createElement('style')
    style.textContent = css
    document.head.appendChild(style)

    // The relevant host rules from ui-sidebar SidebarRoot.module.css. Class
    // names are arbitrary here because the plugin reaches elements structurally.
    const host = document.createElement('style')
    host.textContent = `
      :root {
        --dsh-sidebar-inline-padding: 8px;
        --dsh-sidebar-paint-inset: 3px;
        --dsh-sidebar-row-padding: 12px;
        --dsh-sidebar-label-gap: 6px;
        --dsw-radius-sm: 8px;
        --dsw-radius-md: 12px;
        --dsw-alias-label-primary: #202124;
        --dsw-alias-label-secondary: #666b73;
        --dsw-alias-label-caption: #9aa0a6;
        --dsw-alias-interactive-bg-hover: rgba(32,33,36,.08);
        --dsw-alias-interactive-bg-hover-solid: rgba(32,33,36,.14);
        --dsw-alias-border-l3: #dedfe2;
        --dsw-specific-sidebar-fill: #f7f8fa;
        --dsw-alias-button-elevated-fill: #fff;
        --dsw-alias-button-floating-hover: #f0f1f3;
        --dsw-focus-ring-width: 2px;
        --dsw-focus-ring-color: #3964fe;
        --ds-transition-duration-slow: 300ms;
        --ds-ease-in-out: ease;
      }
      * { box-sizing: border-box; }
      html, body { margin: 0; }
      body { font: 14px system-ui, sans-serif; background: #fff; }
      button { font: inherit; }
      .root { display:flex; flex-direction:column; height:900px; padding:6px 8px; color:var(--dsw-alias-label-primary); background:var(--dsw-specific-sidebar-fill); }
      .logoRow { flex:none; display:flex; align-items:center; justify-content:flex-end; height:60px; padding:8px 0 8px 8px; overflow:hidden; }
      .brand { flex:1; min-width:0; }
      .iconButton { position:relative; flex:none; display:inline-flex; align-items:center; justify-content:center; width:28px; height:28px; border:0; border-radius:8px; padding:0; background:transparent; color:var(--dsw-alias-label-secondary); }
      .iconButton:hover { background:var(--dsw-alias-interactive-bg-hover); }
      .collapsed { padding:0; }
      .collapsed .logoRow { height:44px; padding:8px 0 0; justify-content:center; overflow:visible; }
      .collapsed .iconButton { width:36px; height:36px; border-radius:12px; color:var(--dsw-alias-label-primary); }
      .collapsed .toggle { color:var(--dsw-alias-label-primary); }
      .fading > * { opacity:0; transition:opacity 150ms ease; }
      .wide { animation: wide-in 200ms ease; }
      @keyframes wide-in { from { opacity:0; } }
      .railIn .iconButton, .railIn .newSessionRow > [data-slot='sidebar.session.action'] > *,
      .railIn .panelList, .railIn .regionArea { animation: rail-in 150ms ease backwards; }
      .railIn .footArea { animation: rail-fade-in 150ms ease backwards; }
      @keyframes rail-in { from { opacity:0; transform:translateX(49px); } }
      @keyframes rail-fade-in { from { opacity:0; } }
      .newSessionRow { flex:none; display:flex; align-items:center; gap:6px; margin:0 4px; }
      .newSession { position:relative; flex:1 1 auto; min-width:0; display:flex; align-items:center; justify-content:center; height:38px; padding:8px 12px; border:.5px solid var(--dsw-alias-border-l3); border-radius:12px; background:var(--dsw-alias-button-elevated-fill); color:var(--dsw-alias-label-primary); }
      .collapsed .newSessionRow { flex-direction:column; align-items:center; gap:4px; margin:0 0 12px; }
      .collapsed .newSession { flex:none; width:36px; height:36px; padding:0; border-color:transparent; background:transparent; }
      .scrollRegion { position:relative; flex:1; min-height:0; display:flex; flex-direction:column; }
      .scrollArea { display:grid; grid-template-rows:8px 0 2px minmax(0,1fr); flex:1; min-height:0; }
      .collapsed .scrollRegion { margin-top:44px; }
      .collapsed .scrollArea { display:flex; flex-direction:column; }
      .panelList { display:flex; flex-direction:column; gap:2px; margin:0; padding:0; }
      .collapsed .panelList { gap:12px; margin-bottom:12px; }
      .panelEntry { position:relative; display:flex; border-inline:3px solid transparent; border-radius:12px; }
      .panelRow { display:flex; align-items:center; gap:6px; min-height:32px; width:100%; margin:0; padding:5px 9px; border:0; border-inline:3px solid transparent; border-radius:12px; background:transparent; color:var(--dsw-alias-label-primary); }
      .panelGlyph { display:inline-flex; width:16px; height:16px; }
      .panelTitle { min-width:0; overflow:hidden; white-space:nowrap; }
      .panelUnpin { position:absolute; right:0; top:2px; width:28px; height:28px; padding:0; border:0; opacity:0; }
      .collapsed .panelEntry { border-inline:0; }
      .collapsed .panelRow { width:36px; height:36px; justify-content:center; padding:0; color:var(--dsw-alias-label-primary); }
      .collapsed .panelGlyph { width:18px; height:18px; }
      .footArea { flex:none; display:flex; flex-direction:column; }
      .footerActions, .settingsArea { flex:none; min-width:0; width:100%; }
      .footerActions { display:flex; }
      .collapsed .footArea { align-items:center; }
      .collapsed .footerActions, .collapsed .settingsArea { display:flex; justify-content:center; width:auto; }
      .triggerRow { display:flex; align-items:center; gap:8px; width:100%; margin:4px 0; }
      .accountRoot { position:relative; flex:1; min-width:0; }
      .accountRoot[data-inset='true'] { margin-inline:2px; }
      .account { user-select:none; display:flex; align-items:center; width:100%; height:44px; gap:8px; padding:6px 9px; border:0; border-inline:3px solid transparent; border-radius:12px; background:transparent; color:var(--dsw-alias-label-primary); font:14px system-ui,sans-serif; }
      .account[data-signed-out='false']:not([data-collapsed='true']) { padding:6px; border-inline:0; }
      .account[data-collapsed='true'] { box-sizing:border-box; width:36px; height:36px; justify-content:center; gap:0; padding:0; border-inline:0; }
      .avatar { display:flex; align-items:center; justify-content:center; flex:none; width:24px; height:24px; border-radius:50%; background:#c9ccd1; }
      .label { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
      .remote { width:36px; height:36px; padding:0; display:flex; align-items:center; justify-content:center; }
      .dshRemoteExitLink { display:inline-flex; width:auto; height:28px; padding:0 8px; }
      .hiddenStatus { display:none; }
      .center { min-width:0; }
      .channelSelect { width:auto; height:32px; padding:0 12px; }
    `
    document.head.appendChild(host)

    document.documentElement.setAttribute('data-windows-titlebar', '')
    document.body.innerHTML = `
      <div id="frame" data-sidebar-collapsed="true" data-animating>
        <div id="sidebar-col">
        <div data-slot="sidebar" style="width:46px">
          <div id="root" class="root collapsed" style="width:46px">
            <div class="logoRow">
              <span class="brand" id="brand" style="display:none">DeepSeek</span>
              <button id="toggle" class="iconButton toggle" data-sidebar-toggle aria-label="展开">
                <svg width="16" height="16" viewBox="0 0 16 16"><path d="M2 3h12v10H2z"/></svg>
              </button>
            </div>
            <div class="newSessionRow" id="new-session-row">
              <div data-slot="sidebar.session.action">
                <button id="new-session" class="newSession" aria-label="新会话">
                  <span><span><svg width="14" height="14" viewBox="0 0 16 16"><path d="M8 3v10M3 8h10"/></svg></span><span class="label">新会话</span></span>
                </button>
              </div>
            </div>
            <div class="scrollRegion">
              <div class="scrollArea">
                <nav class="panelList" aria-label="导航">
                  <div class="panelEntry">
                    <button id="panel-one" class="panelRow" aria-label="插件" aria-current="page">
                      <span class="panelGlyph"><svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6"/></svg></span>
                      <span class="panelTitle">插件</span>
                    </button>
                    <button id="unpin" class="panelUnpin" aria-label="取消固定"><svg width="14" height="14"/></button>
                  </div>
                  <div class="panelEntry">
                    <button id="panel-two" class="panelRow" aria-label="任务">
                      <span class="panelGlyph"><svg width="16" height="16" viewBox="0 0 16 16"><rect x="2" y="2" width="12" height="12"/></svg></span>
                      <span class="panelTitle">任务</span>
                    </button>
                  </div>
                </nav>
              </div>
            </div>
            <div class="footArea" id="foot">
              <div class="footerActions">
                <div data-slot="sidebar.footer.action" data-chat-toolbox-dock-state="docked">
                  <button id="remote" class="remote" aria-label="Remote"><svg width="18" height="18" viewBox="0 0 16 16"><path d="M2 8h12"/></svg></button>
                  <button id="remote-exit" class="dshRemoteExitLink" aria-label="退出 Remote">退出</button>
                </div>
              </div>
              <div class="settingsArea">
                <div data-slot="sidebar.settings"><div class="triggerRow">
                  <div class="accountRoot" data-inset="true">
                    <button id="account" class="account" data-collapsed="true" data-signed-out="false" aria-haspopup="menu" aria-label="账号">
                      <span class="avatar" id="account-avatar"><svg width="18" height="18" viewBox="0 0 16 16"><circle cx="8" cy="8" r="7"/></svg></span>
                      <span class="label" id="account-label">A.</span>
                    </button>
                  </div>
                  <button id="native-update" aria-disabled="false" class="hiddenStatus"><span><svg></svg></span><span>新版本</span></button>
                </div></div>
              </div>
            </div>
          </div>
        </div>
        </div>
        <main class="center">conversation</main>
      </div>
      <div id="settings-portal">
        <button id="channel-select" class="channelSelect" aria-haspopup="menu">模型频道</button>
      </div>
      <div data-chat-toolbox-dock-host>
        <button id="status" data-chat-toolbox-status-dock aria-label="连接状态"><svg width="18" height="18" viewBox="0 0 16 16"><path d="M3 8h10"/></svg></button>
      </div>`

    let accountClicks = 0
    document.getElementById('account').addEventListener('click', () => { accountClicks += 1 })
    const ids = ['toggle', 'panel-one', 'panel-two', 'remote', 'account', 'status']
    const metrics = id => {
      const el = document.getElementById(id)
      const rect = el.getBoundingClientRect()
      const cs = getComputedStyle(el)
      const svg = el.querySelector('svg')
      const sr = svg?.getBoundingClientRect()
      const scs = svg ? getComputedStyle(svg) : null
      return {
        rect: { x: +rect.x.toFixed(2), y: +rect.y.toFixed(2), width: +rect.width.toFixed(2), height: +rect.height.toFixed(2) },
        padding: cs.padding,
        margin: cs.margin,
        borderWidth: cs.borderTopWidth,
        color: cs.color,
        opacity: cs.opacity,
        transform: cs.transform,
        transitionProperty: cs.transitionProperty,
        animationName: cs.animationName,
        flex: cs.flex,
        ...(id === 'account' ? (() => {
          const avatar = document.getElementById('account-avatar')
          const label = document.getElementById('account-label')
          const ar = avatar.getBoundingClientRect()
          return {
            avatar: { x: +ar.x.toFixed(2), y: +ar.y.toFixed(2), width: +ar.width.toFixed(2), height: +ar.height.toFixed(2) },
            labelDisplay: getComputedStyle(label).display,
            labelText: label.textContent,
          }
        })() : {}),
        parent: id === 'toggle' ? (() => {
          const p = el.parentElement
          const pr = p.getBoundingClientRect()
          const pcs = getComputedStyle(p)
          return { x: pr.x, width: pr.width, justify: pcs.justifyContent, padding: pcs.padding, margin: pcs.margin, className: p.className }
        })() : undefined,
        svg: sr ? { width: +sr.width.toFixed(2), height: +sr.height.toFixed(2), color: scs.color, opacity: scs.opacity, transform: scs.transform } : null,
      }
    }
    const snapshot = label => {
      if (document.getElementById('new-session').getClientRects().length) throw new Error(`New session visible: ${label}`)
      return { label, samples: Object.fromEntries(ids.map(id => [id, metrics(id)])) }
    }
    const frames = []
    const waitFrame = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const settle = async (ms = 380) => { await new Promise(r => setTimeout(r, ms)); await waitFrame() }

    await settle()
    // The initial fixture starts collapsed. Expand into the host's fading wide phase.
    const root = document.getElementById('root')
    const frame = document.getElementById('frame')
    const setWide = (wide, fading = false, railIn = false) => {
      if (wide) delete frame.dataset.sidebarCollapsed
      else frame.dataset.sidebarCollapsed = 'true'
      root.classList.toggle('collapsed', !wide)
      root.classList.toggle('fading', fading)
      root.classList.toggle('railIn', railIn)
      root.style.width = wide ? '280px' : '46px'
      const brand = document.getElementById('brand')
      brand.style.display = wide ? '' : 'none'
      if (wide) brand.setAttribute('data-slot', 'sidebar.brand.name')
      else brand.removeAttribute('data-slot')
      const accountButton = document.getElementById('account')
      if (wide) accountButton.removeAttribute('data-collapsed')
      else accountButton.setAttribute('data-collapsed', 'true')
      const scroll = root.querySelector('.scrollArea')
      if (wide) scroll.setAttribute('data-sidebar-scrollport', '')
      else scroll.removeAttribute('data-sidebar-scrollport')
    }

    const main = frame.querySelector('main')
    main.dataset.slot = 'main.conversation'
    const task = { id: 'task-a', retainedBy: { mainView: 1 } }
    const opened = []
    const dispose = globalThis.SidebarGuards.mountPanelNavigation({
      sessions: { list: { getSnapshot: () => ({ byId: { 'task-a': task } }) } },
      uiWorkspace: { openSession(id) { opened.push(id); main.dataset.slot = 'main.conversation' } },
    })
    const toggle = document.getElementById('toggle')
    toggle.onclick = () => setWide(frame.dataset.sidebarCollapsed === 'true')
    const panelOne = document.getElementById('panel-one')
    panelOne.onclick = () => { delete main.dataset.slot; task.retainedBy.mainView = 0 }
    setWide(true)
    document.getElementById('unpin').click()
    await waitFrame()
    if (frame.hasAttribute('data-sidebar-collapsed')) throw new Error('Unpin collapsed sidebar')
    panelOne.click()
    await waitFrame()
    if (frame.dataset.sidebarCollapsed !== 'true') throw new Error('Launcher did not collapse sidebar')
    document.getElementById('panel-two').click()
    await waitFrame()
    toggle.click()
    if (opened.join() !== 'task-a' || frame.hasAttribute('data-sidebar-collapsed')) throw new Error('Task not restored')
    const anchor = document.createElement('span')
    anchor.style.setProperty('anchor-name', '--more')
    anchor.innerHTML = '<button aria-haspopup="menu" aria-expanded="true">More</button>'
    root.querySelector('nav').append(anchor)
    const menu = document.createElement('div')
    menu.setAttribute('role', 'menu')
    menu.style.setProperty('position-anchor', '--more')
    menu.innerHTML = '<div><div><button role="menuitem">Review</button></div><div><button role="menuitem" aria-label="Pin"></button></div></div>'
    document.body.append(menu)
    const [review, pin] = menu.querySelectorAll('button')
    review.onclick = panelOne.onclick
    for (const order of [[review, panelOne], [panelOne, review]]) {
      task.retainedBy.mainView = 1
      opened.length = 0
      for (const launcher of order) {
        launcher.click()
        await waitFrame()
        if (frame.dataset.sidebarCollapsed !== 'true') throw new Error('Mixed navigation failed')
      }
      toggle.click()
      if (opened.join() !== 'task-a' || frame.hasAttribute('data-sidebar-collapsed')) throw new Error('Mixed return failed')
    }
    delete main.dataset.slot
    pin.click()
    await waitFrame()
    if (frame.hasAttribute('data-sidebar-collapsed')) throw new Error('Pin collapsed sidebar')
    anchor.remove()
    menu.remove()
    dispose()
    panelOne.click()
    await waitFrame()
    if (frame.hasAttribute('data-sidebar-collapsed')) throw new Error('Navigation still active after disposal')
    toggle.onclick = panelOne.onclick = null
    setWide(false)
    await settle()
    frames.push(snapshot('collapsed'))
    document.documentElement.setAttribute('data-mr-sidebar-snap', '')
    setWide(true, true, false)
    await new Promise(r => setTimeout(r, 40))
    frames.push(snapshot('expanded-transition-40ms'))
    await settle()
    setWide(true, false, false)
    await waitFrame()
    frames.push(snapshot('expanded'))

    setWide(false, true, false)
    await new Promise(r => setTimeout(r, 40))
    frames.push(snapshot('collapsing-transition-40ms'))
    setWide(false, false, true)
    await new Promise(r => setTimeout(r, 40))
    frames.push(snapshot('collapsed-rail-in-40ms'))
    await settle()
    frames.push(snapshot('collapsed-again'))
    document.documentElement.removeAttribute('data-mr-sidebar-snap')
    await new Promise(r => setTimeout(r, 20))
    frames.push(snapshot('snap-release-20ms'))
    await settle(220)
    frames.push(snapshot('snap-release-240ms'))

    const unpinOpacity = getComputedStyle(document.getElementById('unpin')).opacity
    const exit = document.getElementById('remote-exit')
    const exitStyle = getComputedStyle(exit)
    const exitRect = exit.getBoundingClientRect()
    const remoteExit = {
      display: exitStyle.display,
      width: exitRect.width,
      height: exitRect.height,
      visible: exitRect.width > 0 || exitRect.height > 0 || exitStyle.visibility === 'visible' && exitStyle.display !== 'none',
    }
    const channel = document.getElementById('channel-select')
    const channelStyle = getComputedStyle(channel)
    const settingsPortal = {
      width: channel.getBoundingClientRect().width,
      height: channel.getBoundingClientRect().height,
      padding: channelStyle.padding,
    }
    const account = document.getElementById('account')
    const ar = account.getBoundingClientRect()
    const hit = document.elementFromPoint(ar.x + ar.width / 2, ar.y + ar.height / 2)
    account.click()
    // The ordinary compact rail has one settings slot, without a Windows caption.
    document.documentElement.removeAttribute('data-windows-titlebar')
    const compactAccount = metrics('account')
    account.setAttribute('aria-haspopup', 'dialog')
    const dialog = metrics('account')
    account.removeAttribute('aria-haspopup')
    account.classList.add('bt-settings-trigger')
    const classic = metrics('account')
    const panel = document.getElementById('panel-one')
    panel.focus()
    const focusRing = getComputedStyle(panel).outlineWidth
    panel.setAttribute('aria-expanded', 'true')
    panel.setAttribute('aria-disabled', 'true')
    const status = document.getElementById('status')
    status.disabled = true
    await settle(150)
    const states = [focusRing, getComputedStyle(panel).backgroundColor, getComputedStyle(panel).opacity, getComputedStyle(status).opacity]
    return {
      frames, unpinOpacity, remoteExit, settingsPortal, compactAccount, dialog, classic, states, cssLength: css.length,
      accountInteraction: {
        clicks: accountClicks,
        hit: hit?.closest?.('button')?.id ?? hit?.tagName ?? null,
        expandedLabel: frames.find(f => f.label === 'expanded').samples.account.labelDisplay,
        collapsedLabel: frames.find(f => f.label === 'collapsed').samples.account.labelDisplay,
      },
    }
  })

  // Dispatch browser input. Synthetic mouse events do not change CSS :hover or :active.
  const pointer = (type, point, buttons = 0) => cdp.send('Input.dispatchMouseEvent', {
    type, ...point, buttons, ...(type === 'mouseMoved' ? {} : { button: 'left', clickCount: 1 }),
  })
  const paint = id => evaluate(cdp, async id => {
    const button = document.getElementById(id)
    // Flush style before awaiting any running background transition.
    await Promise.all(button.getAnimations().map(animation => animation.finished))
    const css = getComputedStyle(button)
    return [button.matches('button:hover'), button.matches('button:active'), css.backgroundColor, css.opacity, css.transform]
  }, id)
  const clear = 'rgba(0, 0, 0, 0)', highlight = 'rgba(32, 33, 36, 0.08)'
  for (const id of ['status', 'account', 'panel-two']) {
    const point = await evaluate(cdp, id => {
      document.documentElement.setAttribute('data-windows-titlebar', '')
      const button = document.getElementById(id)
      button.disabled = false
      const rect = button.getBoundingClientRect()
      const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2
      if (document.elementFromPoint(x, y)?.closest('button') !== button) throw new Error('obscured ' + id)
      return { x, y }
    }, id)
    await pointer('mouseMoved', point)
    assert.deepEqual(await paint(id), [true, false, highlight, '1', 'none'], id + ' hover')
    await pointer('mousePressed', point, 1)
    assert.deepEqual(await paint(id), [true, true, 'rgba(32, 33, 36, 0.14)', '1', 'none'], id + ' press')
    await pointer('mouseReleased', point)
    await pointer('mouseMoved', { x: 600, y: 200 })
    assert.deepEqual(await paint(id), [false, false, clear, '1', 'none'], id + ' leave')
    await evaluate(cdp, id => {
      const button = document.getElementById(id)
      if (id === 'status') button.disabled = true
      else button.setAttribute('aria-disabled', 'true')
    }, id)
    await pointer('mouseMoved', point)
    assert.deepEqual(await paint(id), [true, false, clear, '0.48', 'none'], id + ' disabled hover')
    await pointer('mouseMoved', { x: 600, y: 200 })
  }

  const byLabel = Object.fromEntries(outcome.frames.map(frame => [frame.label, frame.samples]))
  const reference = byLabel.expanded
  const fields = ['rect', 'padding', 'borderWidth', 'color', 'opacity', 'transform', 'flex', 'svg', 'avatar', 'labelDisplay']
  const differences = []
  for (const [label, samples] of Object.entries(byLabel)) {
    for (const [id, sample] of Object.entries(samples)) {
      for (const field of fields) {
        const a = JSON.stringify(reference[id][field])
        const b = JSON.stringify(sample[field])
        // y may legitimately differ while the two host layouts swap, but the
        // activity-bar contract reserves the same slots in both states.
        if (a !== b) differences.push({ label, id, field, expected: reference[id][field], actual: sample[field] })
      }
    }
  }
  if (differences.length > 0) console.error('DEBUG_DIFF', JSON.stringify(differences.slice(0, 3), null, 2), JSON.stringify(byLabel.collapsed.toggle.parent), JSON.stringify(byLabel.expanded.toggle.parent))
  assert.deepEqual(differences, [], `icon metrics changed across states: ${JSON.stringify(differences.slice(0, 12), null, 2)}`)
  assert.equal(outcome.unpinOpacity, '0', 'secondary unpin control must retain its hover-only visibility')
  assert.equal(outcome.remoteExit.display, 'none', 'Remote exit action stays hidden beside the docked icon')
  assert.equal(outcome.remoteExit.width, 0)
  assert.equal(outcome.remoteExit.height, 0)
  assert.ok(outcome.settingsPortal.width > 36, 'a portalled settings select keeps its labelled width')
  assert.equal(outcome.settingsPortal.height, 32)
  assert.equal(outcome.settingsPortal.padding, '0px 12px')
  for (const button of [outcome.compactAccount, outcome.dialog, outcome.classic]) {
    assert.equal(button.labelDisplay, 'none', 'each compact account variant hides its label')
    assert.deepEqual([button.rect.width, button.rect.height], [36, 36])
  }
  assert.deepEqual(outcome.states, ['2px', 'rgba(32, 33, 36, 0.08)', '0.48', '0.48'], 'focus, expanded, aria-disabled and disabled styles')
  assert.deepEqual(outcome.accountInteraction, {
    clicks: 1,
    hit: 'account',
    expandedLabel: 'none',
    collapsedLabel: 'none',
  }, 'the account button stays clickable with no leaked label in either state')
  console.log(JSON.stringify({
    pass: true,
    controls: Object.keys(reference),
    button: reference['panel-one'],
    snapshots: outcome.frames.map(frame => frame.label),
  }, null, 2))
})
