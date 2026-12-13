#!/usr/bin/env node
/**
 * Geometry smoke test for the bottom activity-bar stack (Remote / update /
 * account). Renders the real plugin stylesheet against the host SidebarRoot
 * footer structure plus ds-harness-remote's own entry CSS, then measures the
 * visible button boxes: the two gaps around the update icon must match.
 *
 * Isolated: no DSH profile, account, or network access is touched.
 */
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { launchBrowser, openPage, evaluate } from './lib/cdp.mjs'

const result = await build({
  entryPoints: ['src/client/styles/activity-bar.js'],
  bundle: true,
  format: 'iife',
  globalName: 'ActivityBarTest',
  platform: 'browser',
  write: false,
})
const source = result.outputFiles[0].text

const browser = await launchBrowser({ headless: true })
try {
  const cdp = await openPage(browser)
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 900, height: 820, deviceScaleFactor: 1, mobile: false })
  await cdp.send('Runtime.evaluate', { expression: source })

  const outcome = await evaluate(cdp, async () => {
    const css = globalThis.ActivityBarTest.SIDEBAR_ACTIVITY_BAR_STYLES
    const style = document.createElement('style')
    style.textContent = css
    document.head.appendChild(style)

    // Host SidebarRoot.module.css base rules the dock builds on. In
    // particular .footerActions supplies display:flex; the plugin only adds
    // flex-direction/gap, so omitting it would make `gap` inert.
    const hostStyle = document.createElement('style')
    hostStyle.textContent = `
      .footArea { flex:none; display:flex; flex-direction:column; }
      .settingsArea, .footerActions { flex:none; min-width:0; width:100%; }
      .footerActions { display:flex; }
    `
    document.head.appendChild(hostStyle)

    // ds-harness-remote's own shipped rules (class specificity, not inline
    // styles — otherwise they would artificially beat the dock overrides).
    const remoteStyle = document.createElement('style')
    remoteStyle.textContent = `
      .dshRemoteSidebarEntry { box-sizing:border-box; flex:none; width:36px; min-width:36px; display:block; margin:4px 2px; }
      .dshRemoteSidebarEntry.isWide { width:fit-content; min-width:36px; max-width:100%; height:42px; }
      .dshRemoteModeButton { box-sizing:border-box; width:36px; height:36px; min-height:36px; display:flex; align-items:center; justify-content:center; margin:0; padding:0; }
    `
    document.head.appendChild(remoteStyle)

    // Host tokens used by the rules under test.
    const rootStyle = document.documentElement.style
    rootStyle.setProperty('--dsh-sidebar-inline-padding', '8px')
    rootStyle.setProperty('--dsh-sidebar-paint-inset', '3px')
    rootStyle.setProperty('--dsw-radius-md', '12px')
    rootStyle.setProperty('--dsw-alias-label-primary', '#222')
    rootStyle.setProperty('--dsw-alias-interactive-bg-hover', '#eee')
    rootStyle.setProperty('--dsw-alias-brand-primary-new-colorprimary-new-color', '#2f6fed')

    document.body.style.cssText = 'margin:0;background:#f7f8fa;font:14px system-ui,sans-serif'
    // Match the host: expanded column is `[data-slot=sidebar] > div` and has
    // a scrollport descendant. The plugin positions the footer lane absolutely
    // against the foot area's positioned ancestor chain; the host root is a
    // flex column of height 100%.
    document.body.innerHTML = `
      <div data-slot="sidebar" style="width:280px;height:820px">
        <div class="root" style="position:relative;display:flex;flex-direction:column;height:100%;padding:6px 8px;box-sizing:border-box">
          <div data-sidebar-scrollport style="flex:1"></div>
          <div class="footArea" style="flex:none;display:flex;flex-direction:column">
            <div class="footerActions">
              <div data-slot="sidebar.footer.action" data-chat-toolbox-dock-state="docked">
                <div class="dshRemoteSidebarEntry isWide" id="remote-entry">
                  <button class="dshRemoteModeButton" type="button" aria-label="Remote">
                    <svg width="18" height="18" viewBox="0 0 16 16"><rect x="2" y="3" width="12" height="9"/></svg>
                  </button>
                </div>
              </div>
            </div>
            <div class="settingsArea">
              <div data-slot="sidebar.settings">
                <div class="triggerRow" style="margin:4px 0">
                  <button type="button" aria-haspopup="menu" aria-label="账号" id="account"
                          style="width:36px;height:36px;display:flex;align-items:center;justify-content:center;margin:0 auto;padding:0">
                    <span style="width:24px;height:24px;border-radius:50%;background:#444;display:block"></span>
                  </button>
                  <button type="button" aria-label="新版本" data-chat-toolbox-status-source
                          style="display:none">新版本</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>`

    // The dock owns a body-level fixed host for status icons. Reproduce that
    // node; geometry is what matters here.
    const host = document.createElement('div')
    host.setAttribute('data-chat-toolbox-dock-host', '')
    document.body.appendChild(host)
    const update = document.createElement('button')
    update.type = 'button'
    update.setAttribute('data-chat-toolbox-status-dock', '')
    update.setAttribute('aria-label', '新版本')
    update.id = 'update-icon'
    update.innerHTML = '<svg width="18" height="18" viewBox="0 0 16 16"><path d="M8 2v8M4 7l4 4 4-4"/></svg>'
    host.appendChild(update)
    document.documentElement.style.setProperty('--dsh-mr-status-count', '1')

    // The plugin's SB_FOOT_LANE selector targets the wrapper div containing
    // the footer slot; give it the lane's expected styles by matching that
    // structure: .footerActions is that wrapper.
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))

    const box = (sel) => {
      const el = document.querySelector(sel)
      const r = el.getBoundingClientRect()
      const cs = getComputedStyle(el)
      return {
        top: +r.top.toFixed(2), bottom: +r.bottom.toFixed(2),
        left: +r.left.toFixed(2), right: +r.right.toFixed(2),
        width: +r.width.toFixed(2), height: +r.height.toFixed(2),
        marginTop: cs.marginTop, marginBottom: cs.marginBottom,
        position: cs.position,
      }
    }

    const remote = box('.dshRemoteModeButton')
    const remoteEntry = box('.dshRemoteSidebarEntry')
    const updateBox = box('#update-icon')
    const account = box('#account')

    // Vertical gap between adjacent visible 36px control boxes.
    const remoteToUpdate = +(updateBox.top - remote.bottom).toFixed(2)
    const updateToAccount = +(account.top - updateBox.bottom).toFixed(2)
    const overlaps = remote.bottom > updateBox.top || updateBox.bottom > account.top

    return {
      remote, remoteEntry, update: updateBox, account,
      gaps: { remoteToUpdate, updateToAccount },
      overlap: overlaps,
      lanePosition: getComputedStyle(host).position,
      laneBottom: getComputedStyle(host).bottom,
    }
  })

  console.log(JSON.stringify(outcome, null, 2))
  assert.equal(outcome.overlap, false, 'buttons must not overlap')
  for (const box of [outcome.remote, outcome.update, outcome.account]) {
    assert.equal((box.left + box.right) / 2, 23, 'each button is centred in the 46px rail')
  }
  assert.ok(Math.abs(outcome.gaps.remoteToUpdate - outcome.gaps.updateToAccount) <= 1,
    `vertical gaps differ: ${JSON.stringify(outcome.gaps)}`)
  // Both should be the lane's 4px rhythm (subpixel rounding tolerated).
  assert.ok(Math.abs(outcome.gaps.remoteToUpdate - 4) <= 1,
    `Remote→update gap should be 4px, got ${outcome.gaps.remoteToUpdate}`)
  assert.ok(Math.abs(outcome.gaps.updateToAccount - 4) <= 1,
    `update→account gap should be 4px, got ${outcome.gaps.updateToAccount}`)
  console.log('PASS footer spacing', outcome.gaps)
} finally {
  await browser.close()
}
