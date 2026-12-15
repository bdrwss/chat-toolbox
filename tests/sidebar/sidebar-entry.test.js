import test from 'node:test'
import assert from 'node:assert/strict'

import {
  DOCK_COUNT_VAR,
  DOCK_MENU_KIND,
  DOCK_MENU_LABEL_CLASS,
  DOCK_MENU_PIN_ATTR,
  DOCK_MENU_ROW_ATTR,
  DOCK_MENU_STYLES,
  DOCK_STATE_ATTR,
  DOCKED_VALUE,
  DOCK_HOST_ATTR,
  FOOTER_SLOT,
  MENU_VALUE,
  SIDEBAR_ACTIVITY_BAR_STYLES,
  STATUS_DOCK_ATTR,
  STATUS_COUNT_VAR,
  UPDATE_ACTIVE_ATTR,
  UPDATE_ICON_ATTR,
  desktopUpdateCopy,
  desktopUpdateFaceOf,
  dockButtonOf,
  dockLabelOf,
  dockRowAlignment,
  dockVisible,
  footerOccupantOf,
  mountSidebarEntryDock,
  settingsStatusButtons,
  zh,
} from '../../src/client.js'

/**
 * A minimal DOM: parent/child links, attributes, a tiny selector engine
 * (tag + [attr], [attr='v'], [attr*='v'], descendant combinators), text
 * content, cloneNode and listeners — only what the dock touches.
 */
class FakeElement {
  constructor(tag, attrs = {}) {
    this.nodeType = 1
    this.tagName = tag.toUpperCase()
    this.attrs = { ...attrs }
    this.children = []
    this.parentElement = null
    this.isConnected = true
    this.listeners = []
    this.style = {
      props: {},
      setProperty(name, value) { this.props[name] = value },
      removeProperty(name) { delete this.props[name] },
    }
    this.ownerDocument = {
      createElement: (name) => new FakeElement(name),
      createElementNS: (namespace, name) => new FakeElement(name),
    }
  }

  append(...nodes) { for (const node of nodes) this.appendChild(node); return this }
  appendChild(node) { node.parentElement?.removeChild?.(node); node.parentElement = this; this.children.push(node); return node }
  insertBefore(node, reference) {
    const index = reference ? this.children.indexOf(reference) : -1
    node.parentElement?.removeChild?.(node)
    if (index < 0 || reference === null) this.children.push(node)
    else this.children.splice(Math.min(index, this.children.length), 0, node)
    node.parentElement = this
    return node
  }
  remove() { this.isConnected = false; this.parentElement?.removeChild(this) }
  removeChild(node) {
    const index = this.children.indexOf(node)
    if (index >= 0) this.children.splice(index, 1)
    if (node.parentElement === this) node.parentElement = null
    return node
  }
  setAttribute(name, value) { this.attrs[name] = String(value) }
  getAttribute(name) { return Object.hasOwn(this.attrs, name) ? this.attrs[name] : null }
  hasAttribute(name) { return Object.hasOwn(this.attrs, name) }
  removeAttribute(name) { delete this.attrs[name] }
  addEventListener(type, fn) { this.listeners.push([type, fn]) }
  removeEventListener(type, fn) { this.listeners = this.listeners.filter(([t, f]) => !(t === type && f === fn)) }
  fire(type, event = {}) { for (const [t, fn] of [...this.listeners]) if (t === type) fn.call(this, event) }
  click() { this.fire('click') }

  cloneNode() {
    const copy = new FakeElement(this.tagName, { ...this.attrs })
    copy.text = this.text
    for (const child of this.children) copy.appendChild(child.cloneNode())
    return copy
  }

  closest(selector) {
    for (let node = this; node; node = node.parentElement) {
      if (matches(node, selector)) return node
    }
    return null
  }

  matches(selector) { return matches(this, selector) }

  get textContent() {
    if (this.text !== undefined) return this.text
    return this.children.map(child => (child.nodeType === 1 ? child.textContent : '')).join('')
  }

  set textContent(value) {
    this.children = []
    this.text = String(value)
  }

  querySelectorAll(selector) {
    const out = []
    const walk = (node) => {
      for (const child of node.children) {
        if (child.nodeType !== 1) continue
        if (matches(child, selector)) out.push(child)
        walk(child)
      }
    }
    walk(this)
    return out
  }

  querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null }
}

/** Supports `tag`, `[attr]`, `[attr='v']`, `[attr*='v']`, `.class`, and `A B`. */
function matches(node, selector) {
  return selector.split(',').map(part => part.trim()).some(part => matchComplex(node, part))
}

function matchComplex(node, selector) {
  const parts = selector.split(/\s+/).filter(Boolean)
  if (!matchSimple(node, parts[parts.length - 1])) return false
  let scope = node.parentElement
  for (let i = parts.length - 2; i >= 0; i -= 1) {
    while (scope && !matchSimple(scope, parts[i])) scope = scope.parentElement
    if (!scope) return false
    scope = scope.parentElement
  }
  return true
}

function matchSimple(node, selector) {
  if (selector.startsWith('.')) return String(node.attrs.class ?? '').split(' ').includes(selector.slice(1))
  const parsed = /^([a-zA-Z]+)?((?:\[[^\]]+\])*)$/.exec(selector)
  if (!parsed) return false
  const [, tag, attrText] = parsed
  if (tag && node.tagName !== tag.toUpperCase()) return false
  const re = /\[([\w-]+)(?:([*^$|~]?=)'([^']*)')?\]/g
  let match
  while ((match = re.exec(attrText ?? ''))) {
    const [, name, op, value] = match
    const actual = node.getAttribute(name)
    if (actual === null) return false
    if (op === '*=') { if (!actual.includes(value)) return false }
    else if (value !== undefined && actual !== value) return false
  }
  return true
}

function createTranslator() {
  return (key, params = {}) => {
    let text = zh[key] ?? key
    for (const [k, v] of Object.entries(params)) text = text.replaceAll(`{${k}}`, String(v))
    return text
  }
}

function createForm(initial = {}) {
  const writes = []
  let value = { panelPins: [...(initial.panelPins ?? [])] }
  const listeners = new Set()
  return {
    writes,
    value: () => value,
    form: {
      getSnapshot: () => ({ status: 'ready', writable: true, value }),
      subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
      async mutate(ops) {
        writes.push(ops)
        for (const op of ops) if (op.op === 'set') value = { ...value, [op.path[0]]: [...op.value] }
        return true
      },
    },
  }
}

/** Sidebar body: a footer seat with one Remote entry and an account trigger row. */
function installDocument({ footerLabels = ['Remote'], statusLabels = [], update = null, collapsed = false } = {}) {
  const previous = { document: globalThis.document, observer: globalThis.MutationObserver }
  const observers = []
  globalThis.MutationObserver = class {
    constructor(callback) { this.callback = callback; observers.push(this) }
    observe(target, options) { this.target = target; this.options = options; this.disconnected = false }
    disconnect() { this.disconnected = true }
  }
  const html = new FakeElement('html')
  const head = html.appendChild(new FakeElement('head'))
  const body = html.appendChild(new FakeElement('body'))
  const seat = body.appendChild(new FakeElement('div', { 'data-slot': 'sidebar' }))
  const root = seat.appendChild(new FakeElement('div'))
  const footArea = root.appendChild(new FakeElement('div'))
  const lane = footArea.appendChild(new FakeElement('div'))
  const occupants = footerLabels.map((label) => {
    const occupant = lane.appendChild(new FakeElement('div', { 'data-slot': FOOTER_SLOT }))
    const button = occupant.appendChild(new FakeElement('button', { 'aria-label': label }))
    button.appendChild(new FakeElement('svg'))
    return { occupant, button }
  })
  const settingsArea = footArea.appendChild(new FakeElement('div', { class: 'settingsArea x1y2' }))
  const settingsSlot = settingsArea.appendChild(new FakeElement('div', { 'data-slot': 'sidebar.settings' }))
  const triggerRow = settingsSlot.appendChild(new FakeElement('div'))
  const trigger = triggerRow.appendChild(new FakeElement('button', { 'aria-haspopup': 'menu', 'aria-label': '账号', 'aria-expanded': 'true' }))
  // DSH's settings trigger row also hosts transient status buttons: the desktop
  // update indicator is one of them, with an icon span and a visible label span.
  const status = statusLabels.map((label) => {
    const button = triggerRow.appendChild(new FakeElement('button', { 'aria-label': label }))
    if (label === '新版本') button.setAttribute('aria-disabled', 'false')
    const wrapper = button.appendChild(new FakeElement('span'))
    wrapper.setAttribute('aria-hidden', 'true')
    wrapper.appendChild(new FakeElement('svg'))
    button.appendChild(new FakeElement('span')).text = label
    return button
  })
  // The collapsed host unmounts the update pill and renders a non-interactive
  // blue dot inside the expand toggle instead.
  let toggle = null
  let updateDot = null
  if (collapsed) {
    const logoRow = root.appendChild(new FakeElement('div'))
    toggle = logoRow.appendChild(new FakeElement('button', { 'data-sidebar-toggle': '' }))
    updateDot = toggle.appendChild(new FakeElement('span', { role: 'img', 'aria-label': '新版本：0.3.0-rc.1' }))
  }
  // Live settings-shell injected face, as read from the slot registration.
  const updateState = { value: update, listeners: new Set(), opens: 0 }
  const updateObservable = {
    getSnapshot: () => updateState.value,
    subscribe(fn) { updateState.listeners.add(fn); return () => updateState.listeners.delete(fn) },
  }
  const slots = {
    entries(name) {
      return name === 'sidebar.settings'
        ? [{ inject: () => ({
          openDesktopUpdate: () => { updateState.opens += 1 },
          hooks: { desktopUpdate: updateObservable },
        }) }]
        : []
    },
    subscribe() { return () => {} },
  }
  const handlers = new Map()
  const collapse = () => {
    for (const button of status) button.remove()
    const logoRow = root.appendChild(new FakeElement('div'))
    toggle = logoRow.appendChild(new FakeElement('button', { 'data-sidebar-toggle': '' }))
    updateDot = toggle.appendChild(new FakeElement('span', { role: 'img', 'aria-label': '新版本：0.3.0-rc.1' }))
    return updateDot
  }
  const expand = () => {
    toggle?.parentElement?.remove()
    updateDot = null
    for (const button of status) {
      button.isConnected = true
      triggerRow.appendChild(button)
    }
  }
  globalThis.document = {
    body,
    head,
    documentElement: html,
    querySelectorAll() { return [] },
    createElement: (tag) => new FakeElement(tag),
    addEventListener(type, fn) { handlers.set(type, fn) },
    removeEventListener(type, fn) { if (handlers.get(type) === fn) handlers.delete(type) },
  }
  let lastHost = null
  const dockHost = () => {
    const found = body.querySelector(`[${DOCK_HOST_ATTR}]`)
    if (found) lastHost = found
    return lastHost
  }
  return {
    html, body, lane, occupants, trigger, status, toggle, updateDot, slots, updateState, handlers, observers,
    dockHost,
    collapse,
    expand,
    setUpdate(view) {
      updateState.value = view
      for (const listener of [...updateState.listeners]) listener()
    },
    restore() {
      if (previous.document === undefined) delete globalThis.document
      else globalThis.document = previous.document
      if (previous.observer === undefined) delete globalThis.MutationObserver
      else globalThis.MutationObserver = previous.observer
    },
  }
}

const contextMenuEvent = (target) => ({
  button: 2,
  target,
  clientX: 8,
  clientY: 16,
  preventDefault() { this.defaultPrevented = true },
  stopPropagation() {},
})

test('dock helpers read labels and visibility from the shared pin list', () => {
  const occupant = new FakeElement('div', { 'data-slot': FOOTER_SLOT })
  const button = occupant.appendChild(new FakeElement('button', { 'aria-label': 'Remote' }))
  assert.equal(dockButtonOf(occupant), button)
  assert.equal(dockLabelOf(occupant), 'Remote')
  assert.equal(dockVisible('Remote', []), true)
  assert.equal(dockVisible('Remote', ['Bots']), true)
  assert.equal(dockVisible('Remote', ['Remote']), false)
  assert.equal(dockVisible('', ['']), true)
  assert.equal(footerOccupantOf(button), occupant)
  assert.equal(footerOccupantOf(new FakeElement('div')), null)
})

test('mountSidebarEntryDock docks footer occupants and shifts the pinned stacks', () => {
  const dom = installDocument()
  try {
    const { form } = createForm()
    const dispose = mountSidebarEntryDock({ form, t: createTranslator() })
    const [entry] = dom.occupants
    assert.equal(entry.occupant.getAttribute(DOCK_STATE_ATTR), DOCKED_VALUE)
    assert.equal(dom.html.style.props[DOCK_COUNT_VAR], '1')

    dispose()
    assert.equal(entry.occupant.hasAttribute(DOCK_STATE_ATTR), false, 'markers are cleared on dispose')
    assert.equal(dom.html.style.props[DOCK_COUNT_VAR], undefined)
  } finally {
    dom.restore()
  }
})

test('an unpinned occupant hides, is re-pinned from the account menu, and persists through panelPins', async () => {
  const dom = installDocument()
  try {
    const { form, writes, value } = createForm()
    const dispose = mountSidebarEntryDock({ form, t: createTranslator() })
    const [entry] = dom.occupants

    // Right-click unpins directly when the shared context menu is absent.
    dom.handlers.get('contextmenu')(contextMenuEvent(entry.button))
    assert.equal(entry.occupant.getAttribute(DOCK_STATE_ATTR), MENU_VALUE)
    assert.equal(dom.html.style.props[DOCK_COUNT_VAR], '0')
    await new Promise(resolve => setTimeout(resolve, 0))
    assert.deepEqual(writes.at(-1), [{ op: 'set', path: ['panelPins'], value: ['Remote'] }])

    // Clicking the account trigger arms the popup watcher.
    let triggerClicks = 0
    dom.trigger.addEventListener('click', () => { triggerClicks += 1 })
    dom.handlers.get('click')({ target: dom.trigger, defaultPrevented: false })
    // The account menu popup mounts: two native items.
    const popup = dom.body.appendChild(new FakeElement('div', { role: 'menu' }))
    popup.appendChild(new FakeElement('button')).text = '设置'
    popup.appendChild(new FakeElement('button')).text = '退出登录'
    dom.observers.at(-1).callback([{ addedNodes: [popup] }])

    // The injected entry is a row: the entry's own icon, the entry name, and
    // a pin glyph button that only paints while the row is hovered.
    const row = popup.children.at(-1)
    assert.equal(row.getAttribute(DOCK_MENU_ROW_ATTR), '')
    assert.equal(row.children[0].tagName.toUpperCase(), 'SVG', 'the row carries the entry icon')
    assert.equal(row.children[0].getAttribute('width'), '16')
    assert.equal(row.children[1].className, DOCK_MENU_LABEL_CLASS)
    assert.equal(row.children[1].textContent, 'Remote', 'the row shows the entry name')
    const pin = row.children[2]
    assert.equal(pin.getAttribute(DOCK_MENU_PIN_ATTR), '')
    assert.equal(pin.title, '固定Remote')
    assert.equal(pin.children[0]?.tagName.toUpperCase(), 'SVG', 'the pin carries the pushpin glyph')
    // The row runs the entry's own button on click — the same action the
    // nav-bar button performs (its dialog); the pin glyph only pins.
    const entryClicks = []
    entry.button.addEventListener('click', () => entryClicks.push(1))
    row.fire('click', { preventDefault() {}, stopPropagation() {} })
    assert.equal(entry.occupant.getAttribute(DOCK_STATE_ATTR), MENU_VALUE, 'clicking the row does not pin')
    assert.deepEqual(entryClicks, [1], 'the row click runs the entry button itself')
    row.fire('keydown', { target: pin, key: 'Enter' })
    pin.fire('click', { preventDefault() {}, stopPropagation() {} })
    assert.deepEqual(entryClicks, [1], 'the pin does not also run the entry button')

    assert.equal(entry.occupant.getAttribute(DOCK_STATE_ATTR), DOCKED_VALUE, 'the entry is pinned back into the column')
    assert.equal(dom.html.style.props[DOCK_COUNT_VAR], '1')
    assert.equal(row.isConnected, false, 'the pinned row leaves the menu')
    assert.equal(triggerClicks, 1, 'pinning clicks the account trigger once to close the menu')
    await new Promise(resolve => setTimeout(resolve, 0))
    assert.deepEqual(value().panelPins, [])
    dispose()
  } finally {
    dom.restore()
  }
})

test('a stored pin hides its occupant on the next start until the account menu re-pins it', () => {
  const dom = installDocument()
  try {
    const { form } = createForm({ panelPins: ['Remote'] })
    const dispose = mountSidebarEntryDock({ form, t: createTranslator() })
    const [entry] = dom.occupants
    assert.equal(entry.occupant.getAttribute(DOCK_STATE_ATTR), MENU_VALUE)
    assert.equal(dom.html.style.props[DOCK_COUNT_VAR], '0')

    // The config form reconciling (e.g. the settings page saving) re-applies.
    let triggerClicks = 0
    dom.trigger.addEventListener('click', () => { triggerClicks += 1 })
    dom.handlers.get('click')({ target: dom.trigger, defaultPrevented: false })
    const popup = dom.body.appendChild(new FakeElement('div', { role: 'menu' }))
    popup.appendChild(new FakeElement('button')).text = '退出登录'
    dom.observers.at(-1).callback([{ addedNodes: [popup] }])
    const row = popup.children.at(-1)
    assert.equal(row.getAttribute(DOCK_MENU_ROW_ATTR), '')
    assert.equal(row.children[0].tagName.toUpperCase(), 'SVG')
    assert.equal(row.children[1].textContent, 'Remote')
    const pin = row.children[2]
    assert.equal(pin.getAttribute(DOCK_MENU_PIN_ATTR), '')
    // aria-expanded=false means the menu is already closed: do not click
    // the trigger, or that would reopen it.
    dom.trigger.setAttribute('aria-expanded', 'false')
    pin.fire('click', { preventDefault() {}, stopPropagation() {} })
    assert.equal(entry.occupant.getAttribute(DOCK_STATE_ATTR), DOCKED_VALUE)
    assert.equal(row.isConnected, false)
    assert.equal(triggerClicks, 0, 'a closed menu is not toggled back open')
    dispose()
  } finally {
    dom.restore()
  }
})

test('with the shared context menu the right-click opens a dock menu instead of unpinning', () => {
  const dom = installDocument()
  try {
    const { form } = createForm()
    const registrations = []
    let opened = null
    const contextMenus = {
      register(options) { registrations.push(options); return () => {} },
      open(params, point) { opened = { params, point } },
    }
    const dispose = mountSidebarEntryDock({ form, t: createTranslator(), contextMenus })
    const [entry] = dom.occupants
    assert.deepEqual(registrations.map(options => options.target), [DOCK_MENU_KIND])

    dom.handlers.get('contextmenu')(contextMenuEvent(entry.button))
    assert.equal(entry.occupant.getAttribute(DOCK_STATE_ATTR), DOCKED_VALUE, 'the menu does not unpin by itself')
    assert.equal(opened.params.kind, DOCK_MENU_KIND)
    assert.equal(opened.params.value.label, 'Remote')

    const item = registrations[0].resolve(opened.params.value)[0]
    assert.equal(item.label, '取消固定')
    assert.equal(item.icon?.key, 'chat-toolbox.panel-unpin', 'the item carries the pin glyph')
    item.run()
    assert.equal(entry.occupant.getAttribute(DOCK_STATE_ATTR), MENU_VALUE)
    dispose()
  } finally {
    dom.restore()
  }
})

test('a popup without account items and un-armed clicks are left alone', () => {
  const dom = installDocument()
  try {
    const { form } = createForm()
    const dispose = mountSidebarEntryDock({ form, t: createTranslator() })
    const [entry] = dom.occupants

    // An unrelated popup (no account item text) is not decorated.
    const popup = dom.body.appendChild(new FakeElement('div', { role: 'menu' }))
    popup.appendChild(new FakeElement('button')).text = '复制'
    dom.observers.at(-1).callback([{ addedNodes: [popup] }])
    assert.equal(popup.children.length, 1)
    assert.equal(entry.occupant.getAttribute(DOCK_STATE_ATTR), DOCKED_VALUE)

    // An account-looking popup without a preceding trigger click is ignored.
    const late = dom.body.appendChild(new FakeElement('div'))
    late.appendChild(new FakeElement('button')).text = '退出登录'
    dom.observers.at(-1).callback([{ addedNodes: [late] }])
    assert.equal(late.children.length, 1)
    dispose()
  } finally {
    dom.restore()
  }
})

test('only a live account anchor can arm the short-lived popup observer', () => {
  const dom = installDocument()
  const { form } = createForm({ panelPins: ['Remote'] })
  const dispose = mountSidebarEntryDock({ form })
  const watch = dom.observers.at(-1)
  let observes = 0
  watch.observe = () => { observes++ }
  try {
    const row = dom.trigger.parentElement
    const notice = row.appendChild(new FakeElement('div', { 'data-slot': 'settings.launcher.notifications' }))
    const menu = dom.body.appendChild(new FakeElement('div', { role: 'menu' }))
    menu.appendChild(new FakeElement('button')).text = 'Settings'
    for (const owner of [notice, row]) {
      const other = owner.appendChild(dom.trigger.cloneNode())
      dom.handlers.get('click')({ target: other })
      watch.callback([{ addedNodes: [menu] }])
    }
    assert.equal(observes, 0)
    assert.equal(menu.children.length, 1)
    dom.handlers.get('click')({ target: dom.trigger })
    assert.equal(observes, 1)
    watch.callback([{ addedNodes: [menu] }])
    assert.equal(menu.children.length, 2)
    assert.equal(watch.disconnected, true)
  } finally { dispose(); dom.restore() }
})

test('dockRowAlignment derives the native icon/text offsets for injected rows', () => {
  assert.equal(dockRowAlignment(null), null)
  assert.equal(dockRowAlignment({}), null)

  // Native item: left 10, icon at 22 (12px inset), icon 16 wide, label at 46
  // (so the icon slot contributes 24px before the text), item height 32.
  const a = dockRowAlignment({
    itemLeft: 10,
    itemHeight: 32.4,
    marginLeft: '4px',
    marginRight: '4px',
    iconLeft: 22,
    iconWidth: 16,
    textLeft: 46,
  })
  assert.deepEqual(a.row, {
    marginLeft: '4px',
    marginRight: '4px',
    minHeight: '32px',
    paddingLeft: '12px',
    gap: '8px',
  })
  assert.deepEqual(a.icon, { width: '16px', height: '16px' })

  // Label further right than icon+gap: the extra slot space becomes the gap.
  const b = dockRowAlignment({ itemLeft: 0, iconLeft: 8, iconWidth: 16, textLeft: 40 })
  assert.equal(b.row.paddingLeft, '8px')
  assert.equal(b.row.gap, '16px')

  // No icon geometry: solve the start padding against a 16px glyph + 8px gap.
  const c = dockRowAlignment({ itemLeft: 0, textLeft: 34 })
  assert.equal(c.row.paddingLeft, '10px')
  assert.deepEqual(c.icon, {})
})

test('settingsStatusButtons finds only non-launcher buttons in the settings trigger row', () => {
  const dom = installDocument({ statusLabels: ['新版本', '重连'] })
  try {
    assert.deepEqual(settingsStatusButtons(), dom.status)
  } finally {
    dom.restore()
  }
})

test('only direct status controls are eligible, even if a notice or dialog contains identical markup', () => {
  const dom = installDocument({ statusLabels: ['通知'] })
  const row = dom.trigger.parentElement
  const original = dom.status[0]
  const untouched = []
  const deep = row.appendChild(new FakeElement('div', { 'data-slot': 'settings.launcher' }))
  const slot = deep.appendChild(new FakeElement('div', { 'data-slot': 'settings.launcher.notifications' }))
  for (const attrs of [{ 'data-front': 'true' }, { 'data-front': 'false', 'aria-hidden': 'true' }]) {
    const card = slot.appendChild(new FakeElement('aside', attrs))
    const status = card.appendChild(new FakeElement('div', { role: 'status' }))
    untouched.push(status.appendChild(original.cloneNode()), card.appendChild(original.cloneNode()))
    untouched.push(card.appendChild(new FakeElement('button', { 'aria-label': 'Close' })))
  }
  for (const role of ['alert', 'status', 'dialog', 'menu', 'alertdialog']) {
    const owner = row.appendChild(new FakeElement('div', { role }))
    untouched.push(owner.appendChild(original.cloneNode()))
  }
  for (const attrs of [{ 'aria-pressed': 'false' }, { 'aria-expanded': 'false' }, { 'aria-haspopup': 'listbox' }, { hidden: '' }, { role: 'switch' }, { inert: '' }]) {
    const other = row.appendChild(original.cloneNode())
    Object.assign(other.attrs, attrs)
    untouched.push(other)
  }
  untouched.push(row.appendChild(new FakeElement('button', { 'aria-label': '通知', 'aria-disabled': 'false' })))
  row.querySelectorAll = () => { throw new Error('status discovery must not walk descendants') }
  const dispose = mountSidebarEntryDock()
  try {
    assert.deepEqual(settingsStatusButtons(), [original])
    assert.equal(dom.dockHost().querySelectorAll('button').length, 1)
    assert.ok(untouched.every(button => !button.hasAttribute(STATUS_DOCK_ATTR)))
    let clicks = 0
    original.addEventListener('click', () => { clicks++ })
    const icon = dom.dockHost().querySelector('button')
    icon.click()
    slot.appendChild(original)
    icon.click()
    assert.equal(clicks, 1, 'a recycled source cannot receive clicks through a stale proxy')
    dispose.refresh()
    assert.ok(!original.hasAttribute(STATUS_DOCK_ATTR) && !icon.isConnected)
  } finally { dispose(); dom.restore() }
})

test('a normal button with a live badge stays a button while a footer notice cannot be pinned', () => {
  const dom = installDocument({ footerLabels: ['通知', 'Dismiss'] })
  const [normal, other] = dom.occupants
  normal.button.appendChild(new FakeElement('span', { role: 'status' }))
  const card = other.occupant.appendChild(new FakeElement('aside', { 'data-front': 'true' }))
  card.appendChild(other.button)
  const form = createForm()
  const dispose = mountSidebarEntryDock({ form: form.form })
  try {
    assert.equal(dockButtonOf(normal.occupant), normal.button)
    assert.equal(normal.occupant.getAttribute(DOCK_STATE_ATTR), DOCKED_VALUE)
    const extra = normal.occupant.appendChild(new FakeElement('div', { role: 'alert' }))
    assert.equal(dockButtonOf(normal.occupant), null, 'a badge must not obscure a later sibling alert')
    extra.remove()
    assert.equal(dockButtonOf(other.occupant), null)
    assert.equal(other.occupant.hasAttribute(DOCK_STATE_ATTR), false)
    const event = contextMenuEvent(other.button)
    dom.handlers.get('contextmenu')(event)
    assert.ok(!event.defaultPrevented)
    assert.deepEqual(form.writes, [])
  } finally { dispose(); dom.restore() }
})

test('a live update with an error dot never consumes a CTA or an unrecognized action', () => {
  const dom = installDocument({ statusLabels: ['新版本'], update: { failed: true } })
  const source = dom.status[0]
  const copy = source.cloneNode()
  const row = dom.trigger.parentElement
  const notice = row.appendChild(new FakeElement('div', { 'data-slot': 'settings.launcher.notifications' }))
  notice.appendChild(copy)
  const glyph = source.children[0]
  glyph.children[0].remove()
  glyph.appendChild(new FakeElement('span'))
  const dispose = mountSidebarEntryDock({ slots: dom.slots })
  try {
    const icon = dom.dockHost().querySelector('button')
    assert.ok(icon.hasAttribute(UPDATE_ICON_ATTR) && source.hasAttribute(STATUS_DOCK_ATTR))
    assert.equal(copy.hasAttribute(STATUS_DOCK_ATTR), false)
    icon.click()
    assert.equal(dom.updateState.opens, 1)
    notice.appendChild(source)
    dispose.refresh()
    assert.equal(source.hasAttribute(STATUS_DOCK_ATTR), false)
    dom.setUpdate({ presentation: { phase: 'idle' } })
    icon.click()
    assert.equal(dom.updateState.opens, 1)
  } finally { dispose(); dom.restore() }
})

test('status buttons dock as icon-only nav buttons and are never pinnable', () => {
  const dom = installDocument({ statusLabels: ['连接异常'] })
  try {
    const { form, writes } = createForm()
    const registrations = []
    let opened = 0
    const contextMenus = {
      register(options) { registrations.push(options); return () => {} },
      open() { opened += 1 },
    }
    const dispose = mountSidebarEntryDock({ form, t: createTranslator(), contextMenus })
    const [source] = dom.status
    assert.equal(source.getAttribute(STATUS_DOCK_ATTR), '', 'the pill is marked as docked status')
    const icons = dom.dockHost().querySelectorAll(`button[${STATUS_DOCK_ATTR}]`)
    assert.equal(icons.length, 1, 'one nav icon stands in for the pill')
    const icon = icons[0]
    assert.equal(icon.getAttribute('aria-label'), '连接异常')
    assert.equal(icon.title, '连接异常\n状态指示，不可固定')
    assert.equal(icon.getAttribute('aria-description'), '状态指示，不可固定')
    assert.equal(icon.querySelector('svg')?.tagName.toUpperCase(), 'SVG', 'the icon mirrors the pill glyph')
    assert.equal(dom.html.style.props[DOCK_COUNT_VAR], '2', 'status icons share the lane offset with docked launchers')

    // The icon runs the source button: DSH still owns the action.
    const clicks = []
    source.addEventListener('click', () => clicks.push(1))
    icon.fire('click', {})
    assert.deepEqual(clicks, [1])

    // Status is not a launcher: no pin menu, no config write, no account-menu row.
    assert.deepEqual(registrations.map(options => options.target), [DOCK_MENU_KIND])
    dom.handlers.get('contextmenu')(contextMenuEvent(icon))
    assert.equal(opened, 0, 'right-click does not open a pin menu')
    assert.deepEqual(writes, [], 'nothing is written to panelPins')

    dispose()
    assert.equal(source.hasAttribute(STATUS_DOCK_ATTR), false, 'the source pill is restored on dispose')
    assert.equal(dom.dockHost()?.querySelectorAll(`button[${STATUS_DOCK_ATTR}]`).length ?? 0, 0)
    assert.equal(dom.html.style.props[DOCK_COUNT_VAR], undefined)
  } finally {
    dom.restore()
  }
})

test('a DS Bot shell suspends the dock without modifying pins and disabled status icons never forward clicks', () => {
  const dom = installDocument({ statusLabels: ['重连'] })
  const { form, writes } = createForm()
  const [source] = dom.status
  source.setAttribute('aria-keyshortcuts', 'Alt+R')
  source.setAttribute('aria-disabled', 'true')
  let clicks = 0
  source.addEventListener('click', () => { clicks += 1 })
  const dispose = mountSidebarEntryDock({ form, t: createTranslator() })
  try {
    const icon = dom.dockHost().querySelector('button')
    assert.equal(icon.title, '重连 · Alt+R\n状态指示，不可固定')
    assert.equal(icon.getAttribute('aria-disabled'), 'true')
    icon.click()
    assert.equal(clicks, 0)
    dom.body.setAttribute('data-bt-layout', 'team')
    dispose.refresh()
    assert.equal(icon.isConnected, false)
    assert.equal(source.hasAttribute(STATUS_DOCK_ATTR), false)
    assert.equal(dom.occupants[0].occupant.hasAttribute(DOCK_STATE_ATTR), false)
    dom.body.removeAttribute('data-bt-layout')
    source.removeAttribute('aria-disabled')
    dispose.refresh()
    dom.dockHost().querySelector('button').click()
    assert.equal(clicks, 1)
    assert.deepEqual(writes, [])
  } finally { dispose(); dom.restore() }
})

test('only the current DS Bot marker observes class changes and disposal releases it', () => {
  const dom = installDocument({ statusLabels: ['重连'] })
  const dispose = mountSidebarEntryDock()
  try {
    const [rootWatch] = dom.observers
    assert.ok(!rootWatch.options.attributeFilter.includes('class'))
    const marker = dom.body.appendChild(new FakeElement('div', { class: 'bt-leftcol' }))
    dispose.refresh()
    const watch = dom.observers.at(-1)
    assert.equal(watch.target, marker)
    assert.deepEqual(watch.options, { attributeFilter: ['class'] })
    assert.equal(dom.status[0].hasAttribute(STATUS_DOCK_ATTR), false)
    marker.removeAttribute('class')
    watch.callback()
    assert.equal(watch.disconnected, true)
    assert.equal(dom.status[0].hasAttribute(STATUS_DOCK_ATTR), true)
    marker.setAttribute('class', 'bt-foot-account')
    dispose.refresh()
    assert.equal(watch.disconnected, false)
    dispose()
    assert.equal(watch.disconnected, true)
    marker.removeAttribute('class')
    watch.callback()
    assert.equal(dom.status[0].hasAttribute(STATUS_DOCK_ATTR), false)
  } finally { dispose(); dom.restore() }
})

test('streaming chat and a status-only change both avoid document scans', async () => {
  const dom = installDocument({ statusLabels: ['新版本'] })
  const { form } = createForm()
  const dispose = mountSidebarEntryDock({ form, t: createTranslator() })
  const original = dom.body.querySelectorAll.bind(dom.body)
  const scans = []
  dom.body.querySelectorAll = selector => { scans.push(selector); return original(selector) }
  try {
    const target = dom.body.appendChild(new FakeElement('article'))
    dom.observers[0].callback([{ target, addedNodes: [new FakeElement('span')] }])
    await new Promise(resolve => setTimeout(resolve, 180))
    assert.deepEqual(scans, [])
    const [source] = dom.status
    source.setAttribute('aria-label', '更新已就绪')
    dom.observers[0].callback([{ target: source, type: 'attributes', attributeName: 'aria-label' }])
    await new Promise(resolve => setTimeout(resolve, 180))
    assert.equal(scans.length, 0, 'a status update stays within the known settings row')
    assert.equal(source.hasAttribute(STATUS_DOCK_ATTR), true, 'a generic update clone still owns its source')
    assert.equal(dom.dockHost().querySelector('button').getAttribute('aria-label'), '更新已就绪')
  } finally { dispose(); dom.restore() }
})

test('generic status icons follow a changing label and leave with the button', async () => {
  const dom = installDocument({ statusLabels: ['连接异常'] })
  try {
    const { form } = createForm()
    const dispose = mountSidebarEntryDock({ form, t: createTranslator() })
    const [source] = dom.status
    const icon = dom.dockHost().querySelector(`button[${STATUS_DOCK_ATTR}]`)

    source.setAttribute('aria-label', '正在重连')
    dom.observers[0].callback([])
    await new Promise(resolve => setTimeout(resolve, 180))
    assert.equal(icon.getAttribute('aria-label'), '正在重连', 'the nav icon tracks the status label')

    source.remove()
    dom.observers[0].callback([])
    await new Promise(resolve => setTimeout(resolve, 180))
    assert.equal(icon.isConnected, false, 'the nav icon leaves when the status button does')
    assert.equal(dom.html.style.props[DOCK_COUNT_VAR], '1')
    dispose()
  } finally {
    dom.restore()
  }
})

test('a profile with no footer actions still gets a status lane', () => {
  const dom = installDocument({ footerLabels: [], statusLabels: ['重试'] })
  try {
    const { form } = createForm()
    const dispose = mountSidebarEntryDock({ form, t: createTranslator() })
    assert.equal(dom.html.style.props[DOCK_COUNT_VAR], '1')
    const host = dom.dockHost()
    assert.ok(host, 'a body-level host is created even without footer actions')
    assert.equal(host.querySelector(`button[${STATUS_DOCK_ATTR}]`)?.getAttribute('aria-label'), '重试')
    dispose()
    assert.equal(host.isConnected, false, 'the host is removed on dispose')
  } finally {
    dom.restore()
  }
})

test('desktop update state drives one icon in expanded and collapsed states', () => {
  const view = { failed: false, opening: false, presentation: { phase: 'available', version: '0.3.0-rc.1' } }
  const dom = installDocument({ statusLabels: ['新版本'], update: view, collapsed: true })
  try {
    const { form, writes } = createForm()
    const settingsT = (key, params) => {
      const dict = {
        'desktop.update.available': '新版本',
        'desktop.update.versionDetail': '新版本：{version}',
        'desktop.update.progress': '{percent}%',
        'desktop.update.downloadDetail': '正在下载更新：{percent}%\n目标版本：{version}',
        'desktop.update.retry': '重试更新',
        'desktop.update.checking': '正在检查更新…',
      }
      let text = dict[key] ?? key
      for (const [name, value] of Object.entries(params ?? {})) text = text.replaceAll(`{${name}}`, String(value))
      return text
    }
    const dispose = mountSidebarEntryDock({
      form, t: createTranslator(), settingsT, slots: dom.slots,
    })
    // Collapsed: the original pill is gone in the real host; our controller
    // still paints the update icon from the settings face.
    const icon = dom.dockHost().querySelector(`button[${UPDATE_ICON_ATTR}]`)
    assert.ok(icon, 'the update icon exists without the expanded pill')
    assert.equal(icon.getAttribute('aria-label'), '新版本')
    assert.equal(icon.title, '新版本：0.3.0-rc.1\n状态指示，不可固定', 'retain version detail alongside the pin restriction')
    assert.equal(dom.html.style.props[DOCK_COUNT_VAR], '2', 'Remote + update share the same lane offset')
    assert.equal(dom.html.hasAttribute(UPDATE_ACTIVE_ATTR), true, 'the document flag hides the blue dot from the first frame')
    assert.equal(writes.length, 0, 'update status never touches panelPins')

    // Click runs DSH's own openDesktopUpdate action.
    icon.fire('click', {})
    assert.equal(dom.updateState.opens, 1)

    // Phase changes flow through the observable: 新版本 → 下载中 → 重试.
    dom.setUpdate({ failed: false, opening: false, presentation: { phase: 'downloading', percent: 42, version: '0.3.0-rc.1' } })
    assert.equal(icon.getAttribute('aria-label'), '42%')
    assert.match(icon.title, /42%/)
    assert.equal(icon.getAttribute('data-update-spinning'), 'false', 'download progress is not a spinner')
    dom.setUpdate({ failed: false, opening: false, presentation: { phase: 'checking' } })
    assert.equal(icon.getAttribute('aria-label'), '正在检查更新…')
    assert.equal(icon.getAttribute('aria-disabled'), 'true')
    icon.fire('click', {})
    assert.equal(dom.updateState.opens, 1, 'a disabled update action remains inert')
    assert.equal(icon.getAttribute('data-update-spinning'), 'true')
    const checkingGlyph = icon.querySelector('svg')
    dom.setUpdate({ failed: false, opening: true, presentation: { phase: 'checking' } })
    assert.equal(icon.querySelector('svg'), checkingGlyph,
      'an opening/disabled snapshot must not recreate or restart the spinner glyph')
    dom.setUpdate({ failed: true, opening: false })
    assert.equal(icon.getAttribute('aria-label'), '重试更新')

    // Idle removes the icon and its reserved slot without a second marker.
    dom.setUpdate({ failed: false, opening: false, presentation: { phase: 'idle' } })
    assert.equal(icon.style.props.display, 'none')
    assert.equal(dom.html.style.props[DOCK_COUNT_VAR], '1')

    dispose()
    assert.equal(dom.html.hasAttribute(UPDATE_ACTIVE_ATTR), false, 'the native update visuals are restored on dispose')
  } finally {
    dom.restore()
  }
})

test('an idle-to-available update snapshot creates the single icon before hiding native UI', () => {
  const available = { failed: false, opening: false, presentation: { phase: 'available', version: '1.2.3' } }
  const dom = installDocument({ statusLabels: ['新版本'], update: { failed: false, presentation: { phase: 'idle' } } })
  try {
    const { form } = createForm()
    const dispose = mountSidebarEntryDock({ form, t: createTranslator(), slots: dom.slots })
    assert.equal(dom.dockHost()?.querySelectorAll(`button[${UPDATE_ICON_ATTR}]`).length ?? 0, 0,
      'idle creates no reserved icon')
    assert.equal(dom.html.hasAttribute(UPDATE_ACTIVE_ATTR), false,
      'native update UI is not suppressed while idle')
    assert.equal(dom.status[0].hasAttribute(STATUS_DOCK_ATTR), false)
    assert.equal(dom.html.style.props[STATUS_COUNT_VAR], '0')

    // The observable notification itself, with no DOM mutation/rescan delay.
    dom.setUpdate(available)
    const icons = dom.dockHost().querySelectorAll(`button[${UPDATE_ICON_ATTR}]`)
    assert.equal(icons.length, 1, 'the same synchronous callback creates the icon')
    assert.equal(dom.html.hasAttribute(UPDATE_ACTIVE_ATTR), true)
    assert.equal(dom.status[0].hasAttribute(STATUS_DOCK_ATTR), true, 'the native pill is hidden')
    assert.equal(dom.html.style.props[STATUS_COUNT_VAR], '1')

    dom.setUpdate({ failed: false, presentation: { phase: 'idle' } })
    assert.equal(icons[0].style.props.display, 'none')
    assert.equal(dom.html.hasAttribute(UPDATE_ACTIVE_ATTR), false,
      'idle restores the native entry instead of hiding it forever')
    assert.equal(dom.status[0].hasAttribute(STATUS_DOCK_ATTR), false)
    assert.equal(dom.html.style.props[STATUS_COUNT_VAR], '0')

    dom.setUpdate(available)
    assert.equal(dom.dockHost().querySelectorAll(`button[${UPDATE_ICON_ATTR}]`).length, 1,
      're-availability reuses/reveals exactly one icon')
    dispose()
  } finally {
    dom.restore()
  }
})

test('desktopUpdateCopy follows DSH phases and stays hidden when idle', () => {
  const zh = (key, params) => {
    const dict = {
      'desktop.update.available': '新版本',
      'desktop.update.progress': '{percent}%',
      'desktop.update.retry': '重试更新',
      'desktop.update.checking': '正在检查更新…',
      'desktop.update.versionDetail': '{label}：{version}',
    }
    return (dict[key] ?? key).replace(/\{(\w+)\}/g, (m, name) => String(params?.[name] ?? m))
  }
  assert.equal(desktopUpdateCopy({ failed: false, presentation: { phase: 'idle' } }, zh), null)
  assert.equal(desktopUpdateCopy({ failed: false }, zh), null)
  const available = desktopUpdateCopy({ failed: false, presentation: { phase: 'available', version: '1.2.3' } }, zh)
  assert.equal(available.label, '新版本')
  assert.equal(available.detail, '新版本：1.2.3')
  assert.equal(available.disabled, false)
  const checking = desktopUpdateCopy({ failed: false, presentation: { phase: 'checking' } }, zh)
  assert.equal(checking.busy, true)
  assert.equal(checking.disabled, true)
  const downloading = desktopUpdateCopy({ failed: false, presentation: { phase: 'downloading', percent: 12 } }, zh)
  assert.equal(downloading.label, '12%')
  assert.equal(downloading.disabled, false, 'downloads keep their click enabled')
  const failed = desktopUpdateCopy({ failed: true }, zh)
  assert.equal(failed.label, '重试更新')
})

test('desktopUpdateFaceOf reads the settings slot injected action and observable', () => {
  const observable = { getSnapshot: () => ({ failed: false }) }
  const open = () => {}
  const face = desktopUpdateFaceOf({
    entries: name => name === 'sidebar.settings'
      ? [{ inject: () => ({ openDesktopUpdate: open, hooks: { desktopUpdate: observable } }) }]
      : [],
  })
  assert.equal(face.open, open)
  assert.equal(face.update, observable)
  assert.equal(desktopUpdateFaceOf(null), null)
  assert.equal(desktopUpdateFaceOf({ entries: () => { throw new Error('gone') } }), null)
})

test('disabling the activity bar suspends every dock marker and restores on re-enable', async () => {
  const dom = installDocument({ statusLabels: ['连接异常'] })
  try {
    const { form } = createForm()
    let enabled = true
    const dispose = mountSidebarEntryDock({ form, t: createTranslator(), active: () => enabled })
    const [source] = dom.status
    assert.equal(source.hasAttribute(STATUS_DOCK_ATTR), true)
    enabled = false
    dispose.refresh()
    assert.equal(source.hasAttribute(STATUS_DOCK_ATTR), false, 'the host pill is visible again without waiting for a DOM mutation')
    assert.equal(dom.dockHost()?.querySelectorAll(`button[${STATUS_DOCK_ATTR}]`).length ?? 0, 0)
    assert.equal(dom.html.style.props[DOCK_COUNT_VAR], undefined)
    enabled = true
    dom.observers[0].callback([])
    await new Promise(resolve => setTimeout(resolve, 180))
    assert.equal(source.hasAttribute(STATUS_DOCK_ATTR), true, 're-enabling restores the docked icon')
    dispose()
  } finally {
    dom.restore()
  }
})

test('the update icon survives an expanded to collapsed transition exactly once', async () => {
  const view = { failed: false, opening: false, presentation: { phase: 'available', version: '0.3.0-rc.1' } }
  const dom = installDocument({ statusLabels: ['新版本'], update: view })
  try {
    const { form } = createForm()
    const dispose = mountSidebarEntryDock({ form, t: createTranslator(), slots: dom.slots })
    const countIcons = () => dom.dockHost().querySelectorAll(`button[${UPDATE_ICON_ATTR}]`).length
    assert.equal(countIcons(), 1, 'expanded: one update icon')

    // Collapse: DSH unmounts the pill and mounts the toggle badge instead.
    const dot = dom.collapse()
    dom.observers[0].callback([])
    await new Promise(resolve => setTimeout(resolve, 180))
    assert.equal(countIcons(), 1, 'collapsed: the same single icon remains')
    assert.equal(dom.status[0].hasAttribute(STATUS_DOCK_ATTR), false,
      'a detached source cannot leak its hide marker into another surface')
    assert.equal(dot.hasAttribute(STATUS_DOCK_ATTR), false, 'the dot itself is untouched')
    assert.equal(dom.html.hasAttribute(UPDATE_ACTIVE_ATTR), true,
      'the document-level rule hides the replacement dot from its first frame')
    assert.equal(dom.html.style.props[DOCK_COUNT_VAR], '2')

    // Expand again: the pill remounts and is hidden, with no duplicate icon.
    const pill = dom.status[0]
    dom.expand()
    dom.observers[0].callback([])
    await new Promise(resolve => setTimeout(resolve, 180))
    assert.equal(countIcons(), 1, 'expanded again: still one update icon')
    assert.equal(pill.hasAttribute(STATUS_DOCK_ATTR), true)
    dispose()
  } finally {
    dom.restore()
  }
})

test('update icon survives React replacing the entire footer subtree on collapse', async () => {
  const view = { failed: false, opening: false, presentation: { phase: 'available', version: '0.3.0-rc.1' } }
  const dom = installDocument({ statusLabels: ['新版本'], update: view })
  try {
    const { form } = createForm()
    const dispose = mountSidebarEntryDock({ form, t: createTranslator(), slots: dom.slots })
    const host = dom.dockHost()
    const icon = host.querySelector(`button[${UPDATE_ICON_ATTR}]`)
    assert.ok(icon, 'expanded update icon lives in the body host')

    // React unmounts footArea and mounts the collapsed rail's own footer.
    // The body host is not part of that subtree, so the same node survives.
    const oldFoot = dom.trigger.parentElement.parentElement
    oldFoot.remove()
    dom.collapse()
    dom.observers[0].callback([])
    await new Promise(resolve => setTimeout(resolve, 180))

    assert.equal(dom.dockHost(), host, 'the host was not recreated')
    assert.equal(host.querySelector(`button[${UPDATE_ICON_ATTR}]`), icon, 'the exact icon node survived')
    assert.equal(dom.html.hasAttribute(UPDATE_ACTIVE_ATTR), true, 'native blue dot stays suppressed')

    dom.expand()
    dom.observers[0].callback([])
    await new Promise(resolve => setTimeout(resolve, 180))
    assert.equal(host.querySelectorAll(`button[${UPDATE_ICON_ATTR}]`).length, 1, 'no duplicate after re-expand')
    dispose()
  } finally {
    dom.restore()
  }
})

test('DOCK_MENU_STYLES explicitly left-aligns the injected row and label', () => {
  const css = DOCK_MENU_STYLES
  assert.match(css, /\[data-chat-toolbox-dock-menu-row\]\s*\{[^}]*text-align:\s*start;[^}]*justify-content:\s*flex-start;/s)
  assert.match(css, /\.chat-toolbox-dock-menu-label\s*\{[^}]*text-align:\s*start;/s)
})

test('DOCK_MENU_STYLES reveals the pin on hover or keyboard focus and outlines both controls', () => {
  const css = DOCK_MENU_STYLES
  assert.match(css, /\[data-chat-toolbox-dock-menu-row\]\s*\{[^}]*display:\s*flex;[^}]*gap:\s*8px;[^}]*align-self:\s*stretch;/s)
  assert.match(css, /\.chat-toolbox-dock-menu-label\s*\{[^}]*flex:\s*1 1 auto;/s)
  assert.match(css, /\[data-chat-toolbox-dock-menu-row\] > svg\s*\{[^}]*flex:\s*none;[^}]*width:\s*16px;[^}]*height:\s*16px;/s)
  assert.match(css, /\[data-chat-toolbox-dock-menu-pin\]\s*\{[^}]*display:\s*none;[^}]*width:\s*22px;[^}]*height:\s*22px;/s)
  assert.match(css, /\[data-chat-toolbox-dock-menu-row\]:hover \[data-chat-toolbox-dock-menu-pin\],\s*\[data-chat-toolbox-dock-menu-row\]:focus-within \[data-chat-toolbox-dock-menu-pin\]\s*\{[^}]*display:\s*inline-flex;/s)
  assert.match(css, /\[data-chat-toolbox-dock-menu-row\]:focus-visible,\s*\[data-chat-toolbox-dock-menu-pin\]:focus-visible\s*\{[^}]*outline: var\(--dsw-focus-ring-width/s)
  assert.match(css, /\[data-chat-toolbox-dock-menu-pin\]:hover:not\(:disabled\)\s*\{[^}]*background:[^};]*interactive-bg-hover/s)
})

test('SIDEBAR_ACTIVITY_BAR_STYLES pins the footer lane above the avatar with icon-only occupants', () => {
  const css = SIDEBAR_ACTIVITY_BAR_STYLES
  assert.match(css, /div:has\(> \[data-slot='sidebar\.footer\.action'\]\[data-chat-toolbox-dock-state\]\)\s*\{[^}]*position:\s*absolute;[^}]*inset-block-end:\s*calc\(var\(--dsh-mr-lane-base, 52px\) \+ var\(--dsh-mr-status-count, 0\) \* 40px\);[^}]*width:\s*40px;/s)
  assert.match(css, /div:has\(> \[data-slot='sidebar\.footer\.action'\]\[data-chat-toolbox-dock-state\]\)\s*\{[^}]*display:\s*flex\s*!important;[^}]*flex-direction:\s*column;/s,
    'the footer lane always stacks vertically, independent of host CSS')
  assert.match(css, /\[data-slot='sidebar\.footer\.action'\]\[data-chat-toolbox-dock-state='menu'\]\s*\{[^}]*display:\s*none\s*!important;/s)
  assert.match(css, /\[data-slot='sidebar\.footer\.action'\]\[data-chat-toolbox-dock-state\]\s*\{\s*display:\s*flex;\s*flex-direction:\s*row;\s*flex-wrap:\s*nowrap;/s)
  assert.match(css, /\[data-slot='sidebar\.footer\.action'\]\[data-chat-toolbox-dock-state\] button\s*\{[^}]*width:\s*36px;[^}]*height:\s*36px;/s)
  // Remote's own .isWide root stays 42px after its button is flattened to
  // 36px; it must be flattened too or the icon spacing above the update
  // button is 6px larger than the gap below it.
  assert.match(css, /\[data-slot='sidebar\.footer\.action'\]\[data-chat-toolbox-dock-state\] > \.dshRemoteSidebarEntry,[\s\S]*?\.dshRemoteSidebarEntry\s*\{[^}]*width:\s*36px;[^}]*height:\s*36px;[^}]*margin:\s*0;/s)
  assert.match(css, /\[data-slot='sidebar\.footer\.action'\]\[data-chat-toolbox-dock-state\] button > span:not\(:first-child\),[\s\S]*?\.dshRemoteSidebarLabel,[\s\S]*?\.dshRemoteExitLink\s*\{\s*display:\s*none;/s)
  assert.match(css, /inset-block:\s*0 calc\(52px \+ var\(--dsh-mr-dock-count, 0\) \* 40px\);/s)
  assert.match(css, /\[data-sidebar-collapsed='true'\][^{}]* > div:has\(> div > \[data-slot='sidebar\.settings'\]\)\s*\{[^}]*display:\s*flex;[^}]*flex-direction:\s*column;/s,
    'the collapsed settings footer restores a vertical flex stack')
})

test('SIDEBAR_ACTIVITY_BAR_STYLES hides the status pill and paints an icon-only nav button', () => {
  const css = SIDEBAR_ACTIVITY_BAR_STYLES
  assert.doesNotMatch(css, /button\[aria-disabled\]/, 'aria-disabled alone never suppresses an action')
  // Generic cloned status sources stay hidden in the settings row.
  assert.match(css, /button\[data-chat-toolbox-status-dock\]\s*\{\s*display:\s*none\s*!important;/s)
  // The suppression is a document-level attribute rule, so nodes React mounts
  // during the collapse/expand commit are hidden before their first paint.
  assert.match(css, /&\[data-chat-toolbox-update-active\][^{]*\[data-sidebar-toggle\][^{]*\[role='img'\][^{]*\{\s*display:\s*none\s*!important;/s)
  assert.match(css, /body > \[data-chat-toolbox-dock-host\]\s*\{[^}]*position:\s*fixed;[^}]*flex-direction:\s*column;[^}]*left:\s*5px;[^}]*bottom:\s*var\(--dsh-mr-lane-fixed-base, 52px\);/s)
  assert.match(css, /body > \[data-chat-toolbox-dock-host\] > button\[data-chat-toolbox-status-dock\]\s*\{[^}]*width:\s*36px !important;[^}]*height:\s*36px !important;/s)
  assert.match(css, /\[data-chat-toolbox-status-dock\]\s*\{[^{}]*button:is\(:hover, :active\):not\(:disabled\):not\(\[aria-disabled="true"\]\):is\(&\),[^{}]*\{[^}]*interactive-bg-hover/s)
})
