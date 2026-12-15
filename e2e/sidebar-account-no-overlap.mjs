#!/usr/bin/env node
/**
 * Geometry regression: the host-owned account menu icon must never change,
 * and every other activity-bar button must stack vertically above it.
 *
 * Renders the shipped stylesheet against a structural copy of DSH's SidebarRoot
 * footer with three footer occupants and two status icons (the worst case),
 * then measures both the account box and the docked icon boxes.
 *
 * Isolated: no DSH profile, account, or network access is touched.
 */
import assert from 'node:assert/strict'
import { evaluate, loadBrowserModule, withIsolatedPage } from './lib/cdp.mjs'

await withIsolatedPage(900, 820, async cdp => {
  await loadBrowserModule(cdp, 'src/styles/activity-bar.js', 'ActivityBarTest')
  await loadBrowserModule(cdp, 'src/sidebar/guards.js', 'Guards')

  const outcome = await evaluate(cdp, async () => {
    const snapshotAccount = (account) => {
      const rect = account.getBoundingClientRect()
      const cs = getComputedStyle(account)
      return {
        html: account.outerHTML,
        className: account.className,
        label: account.getAttribute('aria-label'),
        rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
        style: {
          position: cs.position, width: cs.width, height: cs.height,
          margin: cs.margin, padding: cs.padding, fontSize: cs.fontSize,
          overflow: cs.overflow, color: cs.color, background: cs.backgroundColor,
        },
      }
    }

    // The native account button before the plugin stylesheet is injected.
    const hostStyle = document.createElement('style')
    hostStyle.textContent = `
      .footArea { flex:none; display:flex; flex-direction:column; }
      .footerActions, .settingsArea { flex:none; min-width:0; width:100%; }
      .footerActions { display:flex; }
      .account { display:inline-flex; align-items:center; width:12px; height:44px; margin:4px 0 0; padding:0; overflow:visible; background:#c9ccd1; color:#111; }
      .account .label { display:inline; }
      .occupant { display:block; width:26px; height:42px; margin:4px 2px; }
      .occupant button { width:26px; height:26px; margin:0; }
    `
    document.head.appendChild(hostStyle)
    document.body.style.cssText = 'margin:0;background:#f7f8fa;font:14px system-ui,sans-serif'
    document.body.innerHTML = `
      <div data-slot="sidebar" style="width:280px;height:820px">
        <div class="root" style="position:relative;display:flex;flex-direction:column;height:100%;padding:6px 8px;box-sizing:border-box">
          <div data-sidebar-scrollport style="flex:1"></div>
          <div class="footArea" style="flex:none;display:flex;flex-direction:column">
            <div class="footerActions">
              ${[0, 1, 2].map(i => `<div data-slot="sidebar.footer.action" data-chat-toolbox-dock-state="docked"><div class="occupant"><button type="button" aria-label="插件${i}">${i}</button></div></div>`).join('')}
            </div>
            <div class="settingsArea">
              <div data-slot="sidebar.settings">
                <div class="triggerRow" style="margin:4px 0">
                  <button type="button" id="account" class="account" aria-haspopup="menu" aria-label="账号菜单"><span class="label">账号菜单</span></button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>`

    const account = document.getElementById('account')
    const before = snapshotAccount(account)

    const style = document.createElement('style')
    style.textContent = globalThis.ActivityBarTest.SIDEBAR_ACTIVITY_BAR_STYLES
    document.head.appendChild(style)

    const host = document.createElement('div')
    host.setAttribute('data-chat-toolbox-dock-host', '')
    document.body.appendChild(host)
    for (const label of ['新版本', '连接状态']) {
      const icon = document.createElement('button')
      icon.type = 'button'
      icon.setAttribute('data-chat-toolbox-status-dock', '')
      icon.setAttribute('aria-label', label)
      icon.textContent = label
      host.appendChild(icon)
    }
    // Simulate the dock's measurement of the native account button: its top is
    // 54px above the viewport bottom here, so the lane base is 54 + 4 = 58px.
    document.documentElement.style.setProperty('--dsh-mr-lane-base', '58px')
    document.documentElement.style.setProperty('--dsh-mr-lane-fixed-base', '58px')
    document.documentElement.style.setProperty('--dsh-mr-status-count', '2')

    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const after = snapshotAccount(account)

    const boxes = [...document.querySelectorAll('.occupant button, [data-chat-toolbox-status-dock]')]
      .map(el => {
        const r = el.getBoundingClientRect()
        return { label: el.getAttribute('aria-label'), top: r.top, bottom: r.bottom, left: r.left, right: r.right, centerX: (r.left + r.right) / 2 }
      })
      .sort((a, b) => a.top - b.top)

    const overlaps = (a, b) => a.bottom > b.top && b.bottom > a.top && a.right > b.left && b.right > a.left
    const pairs = []
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        if (overlaps(boxes[i], boxes[j])) pairs.push([boxes[i].label, boxes[j].label])
      }
    }
    const accountTop = after.rect.y
    const overlappingAccount = boxes.filter(box => box.bottom > accountTop).map(box => box.label)

    return { before, after, boxes, pairs, overlappingAccount }
  })

  console.log(JSON.stringify(outcome, null, 2))
  assert.deepEqual(outcome.after, outcome.before, 'the account menu icon must never be restyled or moved by the plugin')
  assert.deepEqual(outcome.pairs, [], 'docked buttons must not overlap each other')
  assert.deepEqual(outcome.overlappingAccount, [], 'docked buttons must stack above the account icon')
  for (let i = 1; i < outcome.boxes.length; i++) {
    const gap = outcome.boxes[i].top - outcome.boxes[i - 1].bottom
    assert.ok(gap >= 3.5, `adjacent docked buttons need a 4px rhythm: ${JSON.stringify(outcome.boxes)}`)
  }
  console.log('PASS account icon is immutable and all docked icons stack vertically')
})
