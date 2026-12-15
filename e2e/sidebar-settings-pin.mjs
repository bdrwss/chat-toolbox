import assert from 'node:assert/strict'
import { evaluate, loadBrowserModule, withIsolatedPage } from './lib/cdp.mjs'

await withIsolatedPage(900, 820, async cdp => {
  await loadBrowserModule(cdp, 'src/styles/activity-bar.js', 'Bar')
  await loadBrowserModule(cdp, 'src/sidebar/sidebar-entry.js', 'Dock')
  const result = await evaluate(cdp, async () => {
    document.body.innerHTML = `<div data-slot="sidebar.settings"><div><div data-slot="settings.launcher">
      <div data-inset><div><button id="account" aria-haspopup="menu" aria-expanded="false">账号</button></div></div>
      </div></div></div>`
    const sheet = document.createElement('style')
    sheet.textContent = globalThis.Bar.SIDEBAR_ACTIVITY_BAR_STYLES
    document.head.append(sheet)
    const account = document.querySelector('#account')
    let menu, contribution, action, opened = 0
    const close = () => {
      menu?.remove()
      account.setAttribute('aria-expanded', 'false')
    }
    account.onclick = () => {
      if (menu?.isConnected) return close()
      account.setAttribute('aria-expanded', 'true')
      menu = document.createElement('div')
      menu.setAttribute('role', 'menu')
      menu.innerHTML = '<button><span>设置</span><kbd>Ctrl + ,</kbd></button><button>意见反馈</button>'
      menu.firstChild.onclick = () => { opened++; close() }
      document.body.append(menu)
    }
    const dispose = globalThis.Dock.mountSidebarEntryDock({
      contextMenus: {
        register(entry) { contribution = entry; return () => {} },
        open(target) {
          // A pointer press outside the account popup dismisses both menus
          // before the shared action receives click if they remain stacked.
          if (target.value.pin && menu.isConnected) return
          action = contribution.resolve(target.value)[0]
        },
      },
    })
    const rail = () => document.querySelector('[data-chat-toolbox-status-dock="settings"]')
    const check = condition => { if (!condition) throw new Error('Settings pin assertion failed') }
    const invoke = async (target, label) => {
      action = null
      target.dispatchEvent(new MouseEvent('contextmenu', { button: 2, bubbles: true, cancelable: true }))
      await new Promise(resolve => setTimeout(resolve, 0))
      check(action?.label === `sidebar.dock.${label}` && action.icon.key)
      action.run()
    }
    for (let i = 0; i < 3; i++) {
      account.click()
      await Promise.resolve()
      check(menu.firstChild.offsetWidth && !rail())
      await invoke(menu.querySelector('span'), 'pinSettings')
      check(rail()?.offsetWidth === 36 && !menu.isConnected)
      rail().click()
      await Promise.resolve()
      check(opened === i + 1 && !menu.isConnected)
      account.click()
      await Promise.resolve()
      check(!menu.firstChild.offsetWidth && menu.lastChild.offsetWidth && rail())
      await invoke(rail().querySelector('svg'), 'unpin')
      check(!rail())
    }
    account.click()
    await Promise.resolve()
    menu.firstChild.click()
    dispose()
    return opened
  })
  assert.equal(result, 4)
})
