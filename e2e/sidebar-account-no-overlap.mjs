#!/usr/bin/env node
// DSH 0.3 puts settings.notice before settings.launcher. Remote compact mode
// appends a portal to that second row after the sidebar has mounted.
import assert from 'node:assert/strict'
import { evaluate, loadBrowserModule, withIsolatedPage } from './lib/cdp.mjs'

await withIsolatedPage(900, 820, async cdp => {
  await loadBrowserModule(cdp, 'src/styles/activity-bar.js', 'Bar')
  await loadBrowserModule(cdp, 'src/sidebar/sidebar-entry.js', 'Dock')
  const frames = await evaluate(cdp, async () => {
    document.body.innerHTML = `
      <style>
        body { margin:0 }
        [data-slot] { display:contents }
        .root { width:300px;height:820px;display:flex;flex-direction:column }
        .settingsArea, .footerActions { width:100% }
        .triggerRow { display:flex;gap:8px;position:relative;width:100%;margin:4px 0 }
        [data-inset] { flex:1;min-width:0;margin-inline:2px }
        #account { display:flex;width:100%;height:44px;padding:6px;gap:8px }
        #avatar { flex:none;width:24px;height:24px;background:blue;border-radius:50% }
        .dshRemoteAccountEntryButton { width:26px;height:26px }
      </style>
      <div data-slot="sidebar"><div class="root">
        <div data-sidebar-scrollport><nav></nav></div>
        <div class="footArea">
          <div class="footerActions"><div data-slot="sidebar.footer.action"><button id="other" aria-label="Other">+</button></div></div>
          <div class="settingsArea"><div data-slot="sidebar.settings">
            <div><div><div data-slot="settings.notice"></div></div></div>
            <div class="triggerRow"><div data-slot="settings.launcher"><div data-inset="true"><div>
              <button id="account" aria-label="账号菜单" aria-haspopup="menu"><span id="avatar"></span><span id="label">Username</span></button>
            </div></div></div></div>
          </div></div>
        </div>
      </div></div>`
    const sheet = document.createElement('style')
    sheet.textContent = globalThis.Bar.SIDEBAR_ACTIVITY_BAR_STYLES
    document.head.append(sheet)
    const dispose = globalThis.Dock.mountSidebarEntryDock()
    const snapshot = async () => {
      await new Promise(resolve => setTimeout(resolve, 120))
      return ['account', 'remote', 'other', 'avatar', 'label'].map(id => {
        const el = document.getElementById(id)
        if (!el) return null
        const { x, y, width, height } = el.getBoundingClientRect()
        const hit = document.elementFromPoint(x + width / 2, y + height / 2)?.closest('button')?.id
        return [x, y, width, height, hit]
      })
    }
    const before = await snapshot()
    const portal = document.createElement('span')
    portal.innerHTML = '<div class="dshRemoteAccountEntry"><button id="remote" class="dshRemoteAccountEntryButton" aria-label="Remote"><svg width="18" height="18"><rect width="16" height="12"/></svg></button></div>'
    document.querySelector('.triggerRow').append(portal)
    const compact = await snapshot()
    portal.remove()
    const after = await snapshot()
    dispose()
    return { before, compact, after }
  })
  console.log(frames)
  const [account, remote, other, avatar, label] = frames.compact
  assert.deepEqual(account, [5, 772, 36, 36, 'account'])
  assert.deepEqual(remote, [5, 732, 36, 36, 'remote'])
  assert.deepEqual(other, [5, 692, 36, 36, 'other'])
  assert.deepEqual(avatar, [11, 778, 24, 24, 'account'])
  assert.equal(label[2], 0)
  assert.deepEqual(frames.before[0], account)
  assert.deepEqual(frames.before[2], [5, 732, 36, 36, 'other'])
  assert.deepEqual(frames.after, frames.before)
})
