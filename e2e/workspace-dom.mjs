#!/usr/bin/env node
/** Isolated Chromium smoke test for the workspace controller (no DSH data). */
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { evaluate, loadBrowserModule, withIsolatedPage } from './lib/cdp.mjs'

const artifacts = process.env.E2E_ARTIFACTS || 'e2e/artifacts'

await withIsolatedPage(900, 640, async cdp => {
  await loadBrowserModule(cdp, 'src/sidebar/workspace-switcher.js', 'WorkspaceSwitcherTest')
  await loadBrowserModule(cdp, 'src/styles/message-recall.js', 'TooltipStyles')
  const outcome = await evaluate(cdp, async () => {
    const nextFrame = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const T = globalThis.WorkspaceSwitcherTest
    const listeners = new Map()
    const state = {
      workspaces: {
        items: [
          { workspaceId: 'a', title: 'alpha-project', path: 'C:\\work\\alpha-project', sessionIds: ['sa1', 'sa2'] },
          { workspaceId: 'b', title: 'beta-long-workspace-name-that-must-ellipsize', path: 'C:\\work\\beta', sessionIds: ['sb1'] },
        ],
        archivedSessionIds: [], pinnedSessionIds: [],
      },
      sessions: {
        ids: ['sa1', 'sa2', 'sb1'],
        byId: {
          sa1: { id: 'sa1', title: 'A running task', blank: false, updatedAt: 200, retainedBy: { mainView: 1 } },
          sa2: { id: 'sa2', title: 'A older history', blank: false, updatedAt: 100 },
          sb1: { id: 'sb1', title: 'B history', blank: false, updatedAt: 150 },
        },
        phase: 'ready',
      },
      menu: null,
    }
    const sourceOf = key => ({
      getSnapshot: () => state[key],
      subscribe(fn) { const set = listeners.get(key) ?? new Set(); set.add(fn); listeners.set(key, set); return () => set.delete(fn) },
      set(next) { state[key] = next; for (const fn of listeners.get(key) ?? []) fn() },
    })
    const workspaces = sourceOf('workspaces')
    const sessions = sourceOf('sessions')
    const menu = sourceOf('menu')
    const calls = []
    const layout = sourceOf('layout')
    layout.getSnapshot = () => ({ layoutInfo: { sidebar: 264 } })
    layout.actions = { setSidebar(width) { calls.push(['setSidebar', width]); layout.getSnapshot = () => ({ layoutInfo: { sidebar: width } }) } }
    const registered = []
    const errors = []
    document.documentElement.style.setProperty('--dsw-alias-label-secondary', '#666')
    document.documentElement.style.setProperty('--dsw-alias-label-tertiary', '#8a8a8a')
    document.documentElement.style.setProperty('--dsw-alias-label-primary', '#222')
    document.documentElement.style.setProperty('--dsw-alias-interactive-bg-hover', '#ececec')
    document.body.style.cssText = 'margin:0;background:#f7f8fa;font:14px system-ui,"Segoe UI",sans-serif'
    document.body.innerHTML = `
      <aside data-slot="sidebar" style="width:280px;padding:12px 10px;box-sizing:border-box">
        <div data-sidebar-workspace-header style="display:flex;align-items:center;gap:4px;height:36px;padding-left:8px;overflow:visible">
          <span class="stock-title" style="color:#8a8a8a;white-space:nowrap">工作区</span>
          <div class="searchSlot">
            <div class="search">
              <input type="text" tabindex="-1" style="flex:1;width:0;min-width:0;opacity:0" aria-label="搜索会话">
              <button class="searchButton" aria-label="搜索会话" style="flex:none;width:28px;height:28px">S</button>
            </div>
          </div>
          <div class="headerActions">
            <button class="iconButton" aria-label="视图选项" style="width:28px;height:28px">V</button>
            <button class="iconButton" aria-label="添加工作区" style="width:28px;height:28px">+</button>
          </div>
        </div>
        <div data-sidebar-list-area>
          <div class="group-a"><div data-row-key="workspace:a" role="treeitem" aria-expanded="true"><button data-context-menu-trigger aria-label="A actions">…</button><button aria-label="在 A 中新建会话">＋</button></div>
            <div data-row-key="session:sa1" role="treeitem">A running task</div>
            <div data-row-key="session:sa2" role="treeitem">A older history</div>
          </div>
          <div class="group-b"><div data-row-key="workspace:b" role="treeitem" aria-expanded="true"><button data-context-menu-trigger aria-label="B actions">…</button><button aria-label="在 B 中新建会话">＋</button></div>
            <div data-row-key="session:sb1" role="treeitem">B history</div>
          </div>
        </div>
      </aside>`
    const stock = document.body.innerHTML
    for (const row of document.querySelectorAll('[data-row-key="workspace:a"],[data-row-key="workspace:b"]')) {
      row.addEventListener('click', () => row.setAttribute('aria-expanded', row.getAttribute('aria-expanded') === 'true' ? 'false' : 'true'))
      for (const button of row.querySelectorAll('button')) {
        button.addEventListener('click', event => {
          event.stopPropagation()
          calls.push(['original:' + button.getAttribute('aria-label')])
        })
      }
    }
    const contextMenus = {
      active: menu,
      register(def) { registered.push(def); return () => {} },
      open(target, point) { calls.push(['menu', target.kind, target.value.workspaceId, point.x]); state.menu = target; for (const fn of listeners.get('menu') ?? []) fn() },
      close() { state.menu = null; for (const fn of listeners.get('menu') ?? []) fn() },
    }
    const uiWorkspace = {
      openSession(id) { calls.push(['openSession', id]) },
      openWorkspace(id) { calls.push(['openWorkspace', id]); return Promise.resolve() },
      startSession(id) { calls.push(['startSession', id]) },
      cancel() { throw new Error('cancel must never be called') },
      stop() { throw new Error('stop must never be called') },
      archiveSession() { throw new Error('archive must never be called') },
    }
    const dispose = T.createWorkspaceSwitcher({
      workspaces: { list: workspaces }, sessions: { list: sessions }, uiWorkspace, contextMenus,
      slots: { entries: name => name === 'root' ? [{ store: { create: () => layout } }] : [] },
      t: (key, params = {}) => ({
        'workspace.switch': '切换工作区', 'workspace.ungrouped': '未分组', 'workspace.defaultName': '默认工作区',
        'workspace.moreActions': '工作区“{name}”的操作', 'workspace.newSessionIn': '在“{name}”中新建会话',
      })[key]?.replaceAll('{name}', params.name ?? '') ?? key,
      onError: (message, error) => errors.push([message, String(error)]),
    })
    const name = document.querySelector('[data-chat-toolbox-workspace-name]')
    const more = document.querySelector('[data-chat-toolbox-workspace-more]')
    const plus = document.querySelector('[data-chat-toolbox-workspace-plus]')
    if (!name || !more || !plus) {
      return { fatal: 'switcher controls missing', html: document.body.innerHTML, errors, registered: registered.length }
    }
    const visible = selector => !document.querySelector(selector).hasAttribute('data-chat-toolbox-workspace-hidden')
      && getComputedStyle(document.querySelector(selector)).display !== 'none'
    const initial = {
      title: name.textContent,
      plusLabel: plus.getAttribute('aria-label'),
      aSession: visible('[data-row-key="session:sa1"]'),
      bSession: visible('[data-row-key="session:sb1"]'),
      bGroupHidden: document.querySelector('.group-b').hasAttribute('data-chat-toolbox-workspace-hidden'),
      stockTitleHidden: document.querySelector('.stock-title').hasAttribute('data-chat-toolbox-workspace-hidden'),
      headerWidth: document.querySelector('[data-sidebar-workspace-header]').getBoundingClientRect().width,
      switcherWidth: name.getBoundingClientRect().width,
      scrollWidth: document.querySelector('[data-sidebar-workspace-header]').scrollWidth,
      clientWidth: document.querySelector('[data-sidebar-workspace-header]').clientWidth,
    }
    const styles = document.createElement('style')
    styles.textContent = globalThis.TooltipStyles.MESSAGE_RECALL_STYLES
    document.head.appendChild(styles)
    plus.dispatchEvent(new PointerEvent('pointerenter'))
    await new Promise(resolve => setTimeout(resolve, 550))
    const tip = document.querySelector('.dsh-mr-tooltip').getBoundingClientRect()
    if (tip.left < 8 || tip.right > innerWidth - 8) {
      throw new Error(`Workspace tooltip outside margins: ${tip.left}..${tip.right}`)
    }
    styles.remove()
    plus.click()
    more.click()
    const moreA = calls.at(-1)
    const chevron = name.querySelector('.dsh-mr-ws-chevron')
    chevron.style.transition = 'none'
    name.click()
    await nextFrame()
    const expanded = getComputedStyle(chevron).transform !== 'none'
    const switcherOpen = calls.at(-1)
    const definition = registered.find(item => item.target === T.WORKSPACE_MENU_KIND)
    const chooseB = definition.resolve().find(item => item.id === 'workspace:b')
    chooseB.run()
    const switching = getComputedStyle(name.querySelector('.dsh-mr-ws-name')).color
    await nextFrame()
    const afterMenu = {
      expanded, switching, collapsed: getComputedStyle(chevron).transform === 'none',
      title: name.textContent,
      plusLabel: plus.getAttribute('aria-label'),
      open: calls.filter(call => call[0] === 'openSession'),
      bSession: visible('[data-row-key="session:sb1"]'),
      aSessionHidden: document.querySelector('[data-row-key="session:sa1"]').hasAttribute('data-chat-toolbox-workspace-hidden'),
      aGroupHidden: document.querySelector('.group-a').hasAttribute('data-chat-toolbox-workspace-hidden'),
      moreTargetReady: true,
    }
    const wheel = new WheelEvent('wheel', { deltaY: 100, deltaX: 0, bubbles: true, cancelable: true })
    const notPrevented = name.dispatchEvent(wheel)
    await nextFrame()
    const afterWheel = {
      title: name.textContent,
      defaultPrevented: !notPrevented,
      opens: calls.filter(call => call[0] === 'openSession'),
    }
    const input = document.querySelector('[data-sidebar-workspace-header] input')
    const results = document.createElement('div')
    results.innerHTML = '<div role="treeitem" id="match"><span>A running task</span></div><div role="treeitem" id="other"><span>B history</span></div>'
    document.querySelector('[data-sidebar-list-area]').appendChild(results)
    const outside = document.createElement('div')
    outside.innerHTML = '<div role="treeitem" id="unrelated"><span>In another panel</span></div>'
    document.querySelector('[data-slot="sidebar"]').appendChild(outside)
    input.value = 'task'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await nextFrame()
    const search = [visible('#match'), visible('#other'), visible('#unrelated')]
    state.sessions.byId.sa1.title = 'Renamed'
    sessions.set(state.sessions)
    await nextFrame()
    search.push(visible('#match'))
    results.querySelector('#match span').firstChild.nodeValue = 'Renamed'
    await nextFrame()
    search.push(visible('#match'))
    // A virtualized tree can recycle a search row without replacing its text.
    const recycled = results.querySelector('#match')
    // MutationObserver stops following a detached branch once removal has
    // been delivered. A virtualizer can change it before the next frame.
    recycled.remove()
    await Promise.resolve()
    recycled.querySelector('span').textContent = 'B history'
    results.prepend(recycled)
    await nextFrame()
    const detached = [visible('#match')]
    const ownerList = results.parentElement
    results.remove()
    await Promise.resolve()
    recycled.querySelector('span').textContent = 'Renamed'
    ownerList.append(results)
    await nextFrame()
    detached.push(visible('#match'))
    recycled.setAttribute('data-row-key', 'session:sb1')
    await nextFrame()
    const keyed = [visible('#match'), recycled.hasAttribute(T.SEARCH_RESULT_ATTR)]
    input.value = ''
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await nextFrame()
    keyed.push(visible('#match'))
    recycled.setAttribute('data-row-key', 'session:sa1')
    await nextFrame()
    keyed.push(visible('#match'))
    search.push(visible('#match'), visible('#other'), results.querySelectorAll('[data-chat-toolbox-search-result]').length)
    // Keep both catalog and DOM references. Membership, in-place role changes
    // and reuse after removal must invalidate only the state they own.
    input.value = 'renamed'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    recycled.removeAttribute('data-row-key')
    await nextFrame()
    const reused = [visible('#match'), recycled.hasAttribute(T.SEARCH_RESULT_ATTR)]
    state.workspaces.items[0].sessionIds.pop()
    state.workspaces.items[1].sessionIds.push('sa2')
    state.workspaces.items[0].title = 'Alpha renamed'
    workspaces.set(state.workspaces)
    await nextFrame()
    reused.push(visible('[data-row-key="session:sa2"]'), name.textContent)
    recycled.removeAttribute('role')
    results.querySelector('#other').remove()
    await nextFrame()
    reused.push(recycled.hasAttribute(T.SEARCH_RESULT_ATTR))
    state.workspaces.items[0].title = 'alpha-project'
    state.workspaces.items[0].sessionIds.push(state.workspaces.items[1].sessionIds.pop())
    workspaces.set(state.workspaces)
    await nextFrame()
    globalThis.__remountSidebar = async () => {
      document.body.innerHTML = ''
      await nextFrame()
      document.body.innerHTML = stock
      await nextFrame()
      const current = document.querySelector(`[${T.NAME_ATTR}]`)
      return [current?.textContent, visible('[data-row-key="session:sb1"]')]
    }
    globalThis.__clearWorkspaces = async () => {
      const input = document.querySelector('[data-sidebar-workspace-header] input')
      input.value = 'again'
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await nextFrame()
      workspaces.set({ ...state.workspaces, items: [] })
      await nextFrame()
      return document.querySelectorAll('[data-chat-toolbox-workspace-switcher], [data-chat-toolbox-workspace-hidden], [data-chat-toolbox-search-result], [data-chat-toolbox-workspace-view]').length
    }
    globalThis.__disposeWorkspaceSwitcher = dispose
    return { initial, moreA, switcherOpen, afterMenu, afterWheel, search, keyed, reused, detached, errors, calls }
  })
  const widths = [300, 320, 360, 420]
  const measurements = []
  for (const sidebarWidth of widths) {
    await evaluate(cdp, (width) => {
      const sidebar = document.querySelector('[data-slot="sidebar"]')
      sidebar.style.width = `${width}px`
      sidebar.style.boxSizing = 'border-box'
      const header = document.querySelector('[data-sidebar-workspace-header]')
      // The activity-bar stylesheet offsets the whole content column by 46px;
      // include it here so the width check measures the real remaining room.
      header.parentElement.style.paddingLeft = '46px'
      header.parentElement.style.paddingRight = '0'
      header.style.paddingLeft = '12px'
      header.style.paddingRight = '1px'
      header.style.marginRight = '-4px'
    }, sidebarWidth)
    await new Promise(resolve => setTimeout(resolve, 60))
    measurements.push(await evaluate(cdp, (width) => {
      const header = document.querySelector('[data-sidebar-workspace-header]')
      const controls = [
        ['more', '[data-chat-toolbox-workspace-more]'],
        ['plus', '[data-chat-toolbox-workspace-plus]'],
        ['search', '[data-sidebar-workspace-header] button[aria-label="搜索会话"]'],
        ['view', '[data-sidebar-workspace-header] [aria-label="视图选项"]'],
        ['add', '[data-sidebar-workspace-header] [aria-label="添加工作区"]'],
      ].map(([id, selector]) => {
        const el = document.querySelector(selector)
        const r = el.getBoundingClientRect()
        const style = getComputedStyle(el)
        return {
          id, top: Math.round(r.top), left: Math.round(r.left), right: Math.round(r.right), width: Math.round(r.width),
          height: Math.round(r.height), display: style.display, visibility: style.visibility,
          opacity: style.opacity,
        }
      })
      const hr = header.getBoundingClientRect()
      const name = header.querySelector('[data-chat-toolbox-workspace-name]').getBoundingClientRect()
      const chevron = header.querySelector('.dsh-mr-ws-chevron').getBoundingClientRect()
      const ancestry = ['[data-chat-toolbox-workspace-name]', '[data-chat-toolbox-workspace-plus]', 'button[aria-label="搜索会话"]', '[aria-label="视图选项"]'].map((selector) => {
        let el = document.querySelector(selector)
        const chain = []
        while (el && el !== document.body) {
          const r = el.getBoundingClientRect()
          const s = getComputedStyle(el)
          chain.push({ tag: el.tagName, cls: String(el.className).slice(0, 70), left: Math.round(r.left), right: Math.round(r.right), width: Math.round(r.width), margin: s.margin, padding: s.padding, gap: s.gap, flex: s.flex, maxWidth: s.maxWidth, overflow: s.overflow })
          el = el.parentElement
        }
        return { selector, chain }
      })
      return {
        width, header: { left: Math.round(hr.left), right: Math.round(hr.right), width: Math.round(hr.width) },
        nameBottom: name.bottom, nameWidth: name.width,
        chevronInset: name.right - chevron.right,
        scrollWidth: header.scrollWidth, clientWidth: header.clientWidth, controls, ancestry,
      }
    }, sidebarWidth))
  }
  await evaluate(cdp, () => { document.querySelector('[data-slot="sidebar"]').style.width = '280px' })
  if (outcome.fatal) {
    await mkdir(artifacts, { recursive: true })
    await writeFile(join(artifacts, 'workspace-dom-failure.json'), JSON.stringify(outcome, null, 2))
    throw new Error(`${outcome.fatal}: ${JSON.stringify(outcome.errors)}\n${outcome.html?.slice(0, 2000)}`)
  }
  assert.equal(outcome.initial.title, 'alpha-project')
  assert.match(outcome.initial.plusLabel, /alpha-project/)
  assert.deepEqual(outcome.keyed, [false, false, false, true], 'recycled session rows follow the current key')
  assert.deepEqual(outcome.search, [true, false, true, false, true, true, true, 0])
  assert.equal(outcome.initial.aSession, true)
  assert.equal(outcome.initial.bSession, false)
  assert.deepEqual(outcome.detached, [false, true], 'reinserted search results must use their current titles')
  assert.deepEqual(outcome.reused, [true, true, false, 'Alpha renamed', false])
  assert.equal(outcome.initial.bGroupHidden, true)
  assert.equal(outcome.initial.stockTitleHidden, true)
  assert.ok(outcome.initial.switcherWidth > 40)
  assert.ok(outcome.initial.scrollWidth <= outcome.initial.clientWidth + 1, 'header must not overflow')
  assert.equal(outcome.moreA[1], 'workspace')
  assert.equal(outcome.moreA[2], 'a')
  assert.equal(outcome.switcherOpen[1], TKind())
  assert.deepEqual(outcome.afterMenu.open, [['openSession', 'sb1']])
  assert.match(outcome.afterMenu.plusLabel, /beta-long/)
  assert.equal(outcome.afterMenu.bSession, true)
  assert.equal(outcome.afterMenu.aSessionHidden, true)
  assert.equal(outcome.afterMenu.aGroupHidden, true)
  assert.equal(outcome.afterWheel.title, 'alpha-project')
  assert.equal(outcome.afterWheel.defaultPrevented, true)
  assert.deepEqual(outcome.afterWheel.opens, [['openSession', 'sb1'], ['openSession', 'sa1']])
  assert.equal(outcome.afterMenu.expanded, true, 'the open menu rotates the chevron')
  assert.equal(outcome.afterMenu.collapsed, true, 'closing the menu resets the chevron')
  assert.equal(outcome.afterMenu.switching, 'rgb(102, 102, 102)')
  assert.deepEqual(await evaluate(cdp, () => globalThis.__remountSidebar()), ['alpha-project', false])
  assert.equal(await evaluate(cdp, () => globalThis.__clearWorkspaces()), 0)
  const cleaned = await evaluate(cdp, () => {
    globalThis.__disposeWorkspaceSwitcher()
    return {
      rootRemoved: document.querySelector('[data-chat-toolbox-workspace-switcher]') === null,
      hiddenLeft: document.querySelectorAll('[data-chat-toolbox-workspace-hidden]').length,
      stockTitleRestored: !document.querySelector('.stock-title').hasAttribute('data-chat-toolbox-workspace-hidden'),
      styleRemoved: document.querySelector('[data-chat-toolbox-workspace-switcher-styles]') === null,
    }
  })
  await mkdir(artifacts, { recursive: true })
  await writeFile(join(artifacts, 'workspace-dom-result.json'), JSON.stringify({ outcome, measurements }, null, 2))
  assert.deepEqual(cleaned, { rootRemoved: true, hiddenLeft: 0, stockTitleRestored: true, styleRemoved: true })
  assert.deepEqual(outcome.errors, [])
  assert.ok(outcome.calls.some(call => call[0] === 'setSidebar' && call[1] === 300), 'expected 264px to be raised to 300px')
  for (const measurement of measurements) {
    const visible = measurement.controls.filter(control => control.width >= 24 && control.height >= 24
      && control.display !== 'none' && control.visibility !== 'hidden' && control.opacity !== '0')
    assert.equal(visible.length, 5, `${measurement.width}px: expected five visible controls, got ${JSON.stringify(measurement.controls)}`)
    assert.ok(measurement.nameWidth >= measurement.clientWidth - 14, 'selector fills the first row')
    assert.equal(measurement.chevronInset, 4, 'chevron stays at the right padding')
    for (const control of measurement.controls) {
      assert.ok(control.top > measurement.nameBottom, `${control.id} must sit below the selector`)
      assert.equal(control.top, measurement.controls[0].top, 'actions share one row')
      assert.ok(control.left >= measurement.header.left - 1, `${measurement.width}px: ${control.id} clipped left`)
      assert.ok(control.right <= measurement.header.right + 1, `${measurement.width}px: ${control.id} clipped right (${control.right} > ${measurement.header.right})`)
    }
    const gaps = measurement.controls.slice(1).map((control, index) => control.left - measurement.controls[index].right)
    for (const gap of gaps) assert.ok(Math.abs(gap - 4) <= 1, `${measurement.width}px: inconsistent action gap ${gaps.join(',')}`)
  }
  console.log('PASS isolated workspace DOM smoke')
  console.log(JSON.stringify({ initial: outcome.initial, widths: measurements.map(item => ({ width: item.width, header: item.header, scrollWidth: item.scrollWidth, clientWidth: item.clientWidth, controls: item.controls.map(control => ({ id: control.id, left: control.left, right: control.right, width: control.width })) })), afterMenu: outcome.afterMenu, afterWheel: outcome.afterWheel, cleaned }, null, 2))
})

function TKind() { return 'chatToolboxWorkspaceSwitcher' }
