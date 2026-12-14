/** Shared fixtures for the Hub, its two catalogs and the standalone MCP page. */
import { afterEach } from 'node:test'
import React from 'react'
import renderer from 'react-test-renderer'

export const { act } = renderer
export const h = React.createElement
export const envelope = value => ({ ok: true, value })
export const flush = () => act(async () => { await Promise.resolve() })

/** Simulate the Gateway envelope, recording calls before a deferred reply. */
export function mockRemote(methods) {
  const calls = [], remote = { calls }
  for (const [method, [op, reply]] of Object.entries(methods)) {
    remote[method] = async (...args) => {
      const signal = args.at(-1)
      const call = args.length > 1 ? { op, request: args[0], signal } : { op, signal, argCount: args.length }
      calls.push(call)
      const value = typeof reply === 'function' ? await reply(call.request, signal) : reply
      if (value instanceof Error) {
        const { code, message, details } = value
        return { ok: false, error: { code, message, details } }
      }
      return envelope(value)
    }
  }
  return remote
}

export function translator(dict) {
  return (key, params = {}) => {
    let text = dict[key] ?? key
    for (const [name, value] of Object.entries(params)) text = text.replaceAll(`{${name}}`, String(value))
    return text
  }
}

const mounted = new Set()
afterEach(async () => {
  for (const tree of mounted) await act(async () => { tree.unmount() })
  mounted.clear()
})

export async function renderPage(Component, dict, props) {
  let tree
  await act(async () => {
    tree = renderer.create(h(Component, { t: translator(dict), ...props }))
    mounted.add(tree)
  })
  await flush()
  return tree
}

export function textOf(node) {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  const children = Array.isArray(node) ? node : node?.children
  return node?.type !== 'style' && Array.isArray(children) ? children.map(textOf).join(' ') : ''
}

export const pageText = tree => textOf(tree.toJSON())
export const dialogs = tree => tree.root.findAll(node => node.props.role === 'dialog')
export const buttons = tree => tree.root.findAll(node => node.type === 'button')
export const buttonByText = (tree, label) => buttons(tree).find(node => textOf(node.props.children) === label)

export async function click(node) {
  await act(async () => { node.props.onClick() })
  await flush()
}

export async function change(tree, id, value) {
  const input = tree.root.find(node => node.props.id === id)
  const target = input.props.type === 'checkbox' ? { checked: value } : { value }
  await act(async () => { input.props.onChange({ target }) })
  await flush()
}

export async function withClipboard(run) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  const written = []
  const clipboard = { writeText: async text => { written.push(text) } }
  Object.defineProperty(globalThis, 'navigator', { value: { clipboard }, configurable: true, writable: true })
  try { await run(written) } finally {
    if (original === undefined) delete globalThis.navigator
    else Object.defineProperty(globalThis, 'navigator', original)
  }
}
