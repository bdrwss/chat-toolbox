import test from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import renderer from 'react-test-renderer'
import { JsonImportDialog, JsonImportDock, dictionaries } from '../src/connectors/action.js'
import { act, buttonByText, change, click, dialogs, h, pageText, renderPage, translator } from './fixtures/hub-ui.js'

const ns = 'chat-toolbox-json-import'
const docs = { url: 'https://example.org/mcp?key=fixture_secret', headers: { Authorization: 'Bearer fixture_secret' } }
const local = { command: 'node', args: ['demo.js', 'two words'], cwd: '/demo', env: { TOKEN: 'fixture_secret' } }
const list = (revision, ...names) => ({ available: true, revision, servers: names.map(name => ({ name })) })

async function setup(snapshots, answers = [], lang = 'zh') {
  const calls = [], streams = []
  const remote = {
    async *watchServers(signal) {
      streams.push(signal)
      const value = await snapshots.shift()
      if (value instanceof Error) throw value
      yield { ok: true, value }
      assert.fail('Only the first snapshot should be consumed')
    },
    async saveServer(...args) {
      calls.push(args)
      const answer = answers.shift()
      if (answer instanceof Error) throw answer
      return answer
    },
  }
  const dict = dictionaries[lang]
  function Host({ t }) {
    const [open, setOpen] = React.useState(true)
    return open ? h(JsonImportDialog, { remote, t, onClose: () => setOpen(false) }) : null
  }
  const tree = await renderPage(Host, dict, {})
  const button = key => buttonByText(tree, dict[key])
  assert.equal(streams.length, 0)
  const paste = async data => {
    await change(tree, `${ns}-text`, typeof data === 'string' ? data : JSON.stringify({ mcpServers: data }))
    await click(button('preview'))
  }
  return { tree, calls, streams, button, paste }
}

test('JSON import previews without saving and requires explicit, per-command confirmation', async () => {
  const { tree, calls, streams, button, paste } = await setup([list('one'), list('two'), list('three')], [new Error('fixture_secret'), { ok: true }])
  await paste({ local })
  assert.equal(button('save').props.disabled, true)
  assert.match(pageText(tree), /node.*demo.js.*two words.*\/demo/)
  assert.match(pageText(tree), /环境变量.*TOKEN/)
  assert.doesNotMatch(pageText(tree), /fixture_secret/)
  assert.equal(calls.length, 0)
  await change(tree, `${ns}-0`, true)
  await click(button('save'))
  assert.equal(button('retry').props.disabled, true)
  assert.doesNotMatch(pageText(tree), /fixture_secret/)
  await change(tree, `${ns}-0`, true)
  await click(button('retry'))
  assert.match(pageText(tree), /已导入/)
  assert.deepEqual(calls.map(([draft, revision]) => [draft.name, revision]), [['local', 'two'], ['local', 'three']])
  assert.ok(streams.every(signal => signal.aborted))
})

test('serial import refreshes revisions, skips new conflicts and retries only failed rows', async () => {
  const { tree, calls, streams, button, paste } = await setup([
    list('a', 'old'), list('b'), list('c', 'one'), list('d', 'one', 'NEW_ROW'), list('e', 'one'),
  ], [{ ok: true }, { ok: false, error: { code: 'connectors/conflict', message: 'fixture_secret' } }, { ok: true }])
  await paste({ one: docs, two: docs, 'new-row': docs, old: docs, local, invalid: { type: 'unsupported' } })
  assert.match(pageText(tree), /名称冲突/)
  assert.match(pageText(tree), /请求头.*Authorization/)
  assert.match(pageText(tree), /不支持/)
  await click(button('save'))
  assert.match(pageText(tree), /已导入.*列表已变化/)
  assert.doesNotMatch(pageText(tree), /fixture_secret/)
  await click(button('retry'))
  assert.deepEqual(calls.map(args => [args[0].name, args[1], args.length]), [['one', 'b', 2], ['two', 'c', 2], ['two', 'e', 2]])
  assert.ok(streams.every(signal => signal.aborted))
})

test('invalid JSON and unavailable or refused snapshots never save or expose raw errors', async () => {
  const { tree, calls, streams, button, paste } = await setup([
    new Error('fixture_secret'), { available: false }, list('a'), list('b'),
  ], [{ ok: false, error: { message: 'fixture_secret' } }], 'en')
  await paste('invalid fixture_secret')
  assert.match(pageText(tree), /JSON syntax/)
  assert.equal(streams.length, 0)
  await paste({ docs })
  assert.match(pageText(tree), /permissions/)
  await click(button('preview'))
  assert.match(pageText(tree), /permissions/)
  assert.equal(calls.length, 0)
  await click(button('preview'))
  await click(button('save'))
  assert.match(pageText(tree), /Save failed/)
  assert.doesNotMatch(pageText(tree), /fixture_secret/)
  await click(button('edit'))
  assert.equal(dialogs(tree).length, 1)
  assert.ok(button('preview'))
})

test('closing during save warns of a possible write and prevents further writes', async () => {
  const pending = Promise.withResolvers()
  const { tree, calls, button, paste } = await setup([list('a'), list('b'), list('c')], [pending.promise, { ok: true }])
  await paste({ one: docs, two: docs })
  await click(button('save'))
  assert.equal(calls.length, 1)
  assert.match(pageText(tree), /正在保存的服务器可能已生效/)
  await click(tree.root.find(node => node.type === 'button' && node.props['aria-label'] === '关闭'))
  assert.equal(dialogs(tree).length, 0)
  await act(async () => { pending.resolve({ ok: true }) })
  assert.equal(calls.length, 1)
})

test('closing a pending preview aborts the stream and ignores late snapshots', async () => {
  const pending = Promise.withResolvers()
  const { tree, calls, streams, paste } = await setup([pending.promise])
  await paste({ docs })
  assert.match(pageText(tree), /正在读取服务器列表/)
  await click(tree.root.find(node => node.type === 'button' && node.props['aria-label'] === '关闭'))
  assert.equal(streams[0].aborted, true)
  await act(async () => { pending.resolve(list('late')) })
  assert.equal(dialogs(tree).length, 0)
  assert.equal(calls.length, 0)
})

test('only the transport segment is injected and removed on unmount', async t => {
  const makeElement = () => ({
    className: 'official-segment', attrs: {}, children: [],
    setAttribute(key, value) { this.attrs[key] = value },
    getAttribute(key) { return this.attrs[key] },
    hasAttribute(key) { return Object.hasOwn(this.attrs, key) },
    removeAttribute(key) { delete this.attrs[key] },
    addEventListener(_, run) { this.onclick = run },
    appendChild(node) { this.children.push(node) },
    querySelector() { return this.children.find(node => node.hasAttribute('data-ct-json-import')) },
    remove() { this.removed = true },
  })
  const list = makeElement()
  const first = makeElement()
  first.closest = selector => selector === '[role="tablist"]' ? list : null
  let injected
  let disconnected = false
  const previousDocument = globalThis.document
  const previousObserver = globalThis.MutationObserver
  globalThis.document = {
    getElementById(id) { return id === 'connectors-server-transport-stdio' ? first : null },
    createElement() { injected = makeElement(); return injected },
    body: {},
  }
  globalThis.MutationObserver = class {
    observe() {}
    disconnect() { disconnected = true }
  }
  t.after(() => {
    if (previousDocument === undefined) delete globalThis.document
    else globalThis.document = previousDocument
    if (previousObserver === undefined) delete globalThis.MutationObserver
    else globalThis.MutationObserver = previousObserver
  })
  let tree
  await act(async () => {
    tree = renderer.create(h(JsonImportDock, {
      remote: {}, t: translator(dictionaries.zh),
    }))
  })
  assert.equal(list.children[0], injected)
  assert.equal(injected.getAttribute('data-ct-json-import'), '')
  assert.equal(injected.className, first.className)
  await act(async () => { tree.unmount() })
  assert.equal(injected.removed, true)
  assert.equal(disconnected, true)
})
