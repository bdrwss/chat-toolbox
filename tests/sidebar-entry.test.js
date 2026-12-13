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
  FOOTER_SLOT,
  MENU_VALUE,
  SIDEBAR_ACTIVITY_BAR_STYLES,
  dockButtonOf,
  dockLabelOf,
  dockRowAlignment,
  dockVisible,
  footerOccupantOf,
  mountSidebarEntryDock,
  zh,
} from '../src/client.js'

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
  const parsed = /^([a-zA-Z]+)?((?:\[[^\]]+\])*)$/.exec(selector)
  if (!parsed) return false
  const [, tag, attrText] = parsed
  if (tag && node.tagName !== tag.toUpperCase()) return false
  if (node.nodeType === 1 && selector.startsWith('.') && !String(node.attrs.class ?? '').split(' ').includes(selector.slice(1))) return false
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
function installDocument({ footerLabels = ['Remote'] } = {}) {
  const previous = { document: globalThis.document, observer: globalThis.MutationObserver }
  const observers = []
  globalThis.MutationObserver = class {
    constructor(callback) { this.callback = callback; observers.push(this) }
    observe() {}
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
  const settingsArea = root.appendChild(new FakeElement('div', { class: 'settingsArea x1y2' }))
  const triggerRow = settingsArea.appendChild(new FakeElement('div'))
  const trigger = triggerRow.appendChild(new FakeElement('button', { 'aria-haspopup': 'menu', 'aria-label': '账号', 'aria-expanded': 'true' }))
  const handlers = new Map()
  globalThis.document = {
    body,
    head,
    documentElement: html,
    createElement: (tag) => new FakeElement(tag),
    addEventListener(type, fn) { handlers.set(type, fn) },
    removeEventListener(type, fn) { if (handlers.get(type) === fn) handlers.delete(type) },
  }
  return {
    html, body, lane, occupants, trigger, handlers, observers,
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
    const popup = dom.body.appendChild(new FakeElement('div'))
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
    const popup = dom.body.appendChild(new FakeElement('div'))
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
    const popup = dom.body.appendChild(new FakeElement('div'))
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

test('DOCK_MENU_STYLES explicitly left-aligns the injected row and label', () => {
  const css = DOCK_MENU_STYLES
  assert.match(css, /\[data-chat-toolbox-dock-menu-row\]\s*\{[^}]*text-align:\s*start;[^}]*justify-content:\s*flex-start;/s)
  assert.match(css, /\.chat-toolbox-dock-menu-label\s*\{[^}]*text-align:\s*start;/s)
})

test('DOCK_MENU_STYLES hides the pin glyph until the row is hovered', () => {
  const css = DOCK_MENU_STYLES
  assert.match(css, /\[data-chat-toolbox-dock-menu-row\]\s*\{[^}]*display:\s*flex;[^}]*gap:\s*8px;[^}]*align-self:\s*stretch;/s)
  assert.match(css, /\.chat-toolbox-dock-menu-label\s*\{[^}]*flex:\s*1 1 auto;/s)
  assert.match(css, /\[data-chat-toolbox-dock-menu-row\] > svg\s*\{[^}]*flex:\s*none;[^}]*width:\s*16px;[^}]*height:\s*16px;/s)
  assert.match(css, /\[data-chat-toolbox-dock-menu-pin\]\s*\{[^}]*display:\s*none;[^}]*width:\s*22px;[^}]*height:\s*22px;/s)
  assert.match(css, /\[data-chat-toolbox-dock-menu-row\]:hover \[data-chat-toolbox-dock-menu-pin\]\s*\{[^}]*display:\s*inline-flex;/s)
  assert.match(css, /\[data-chat-toolbox-dock-menu-pin\]:hover:not\(:disabled\)\s*\{[^}]*background:[^};]*interactive-bg-hover/s)
})

test('SIDEBAR_ACTIVITY_BAR_STYLES pins the footer lane above the avatar with icon-only occupants', () => {
  const css = SIDEBAR_ACTIVITY_BAR_STYLES
  assert.match(css, /div:has\(> \[data-slot='sidebar\.footer\.action'\]\)\s*\{[^}]*position:\s*absolute;[^}]*inset-block-end:\s*52px;[^}]*width:\s*40px;/s)
  assert.match(css, /\[data-slot='sidebar\.footer\.action'\]\[data-chat-toolbox-dock-state='menu'\]\s*\{[^}]*display:\s*none\s*!important;/s)
  assert.match(css, /\[data-slot='sidebar\.footer\.action'\]\s*\{\s*display:\s*flex;\s*flex-direction:\s*row;\s*flex-wrap:\s*nowrap;/s)
  assert.match(css, /\[data-slot='sidebar\.footer\.action'\] button\s*\{[^}]*width:\s*36px;[^}]*height:\s*36px;/s)
  assert.match(css, /\[data-slot='sidebar\.footer\.action'\] button > span:not\(:first-child\),[\s\S]*?\.dshRemoteSidebarLabel,[\s\S]*?\.dshRemoteExitLink\s*\{\s*display:\s*none;/s)
  assert.match(css, /inset-block:\s*0 calc\(52px \+ var\(--dsh-mr-dock-count, 0\) \* 40px\);/s)
  assert.match(css, /\[data-sidebar-collapsed='true'\][\s\S]*?display:\s*flex;\s*\}/s)
})
