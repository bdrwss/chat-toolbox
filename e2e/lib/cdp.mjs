/**
 * Dependency-free browser driver for the PromptCraft E2E smoke test.
 *
 * The repo keeps its browser tests free of new dependencies: a Chromium-family
 * browser is launched with a throwaway profile, exposes the DevTools protocol
 * on an ephemeral port, and this module speaks CDP over the WebSocket built
 * into Node 22+. `Runtime.evaluate` drives DOM interactions and `Input.*`
 * inserts real text into the composer, so the page runs exactly as a user's.
 */

import { existsSync } from 'node:fs'
import { mkdtemp } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnOwned, stopOwned } from './process.mjs'

const BROWSER_CANDIDATES = [
  process.env.E2E_BROWSER,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
]

/** Locate a Chromium-family browser (E2E_BROWSER overrides the search). */
export function resolveBrowser(explicit) {
  const candidates = explicit ? [explicit] : BROWSER_CANDIDATES
  const found = candidates.find(candidate => candidate && existsSync(candidate))
  if (found === undefined) {
    throw new Error('No Chromium/Edge browser found; set E2E_BROWSER to its executable path')
  }
  return found
}

/** Use a separate profile and create a private browser context before navigation. */
export async function launchBrowser({ executable } = {}) {
  const browser = resolveBrowser(executable)
  const userDataDir = await mkdtemp(join(tmpdir(), 'dsh-pe-e2e-'))
  const child = spawnOwned(browser, [
    '--headless=new', '--remote-debugging-address=127.0.0.1', '--remote-debugging-port=0',
    '--user-data-dir=' + userDataDir,
    '--no-first-run', '--no-default-browser-check', '--disable-background-networking',
    '--disable-sync', '--disable-component-update', '--disable-crash-reporter',
    '--disable-breakpad', '--no-proxy-server', '--disable-gpu', '--hide-scrollbars', '--mute-audio',
  ], { stdio: ['ignore', 'ignore', 'pipe'] })
  let control
  try {
    const endpoint = await new Promise((resolve, reject) => {
      let buffer = ''
      const fail = () => {
        const detail = process.env.E2E_DEBUG === '1' && buffer.trim() ? `: ${buffer.trim().slice(-600)}` : ''
        reject(new Error('Browser failed to expose a local DevTools endpoint' + detail))
      }
      const timer = setTimeout(fail, 25_000)
      child.stderr.setEncoding('utf8')
      const read = chunk => {
        buffer = (buffer + chunk).slice(-4096)
        const match = buffer.match(/DevTools listening on (ws:\/\/127\.0\.0\.1:\d+\/devtools\/browser\/[\w-]+)\s/)
        if (!match) return
        clearTimeout(timer)
        child.stderr.off('data', read)
        child.stderr.resume()
        resolve(match[1])
      }
      child.stderr.on('data', read)
      child.once('error', fail)
      child.once('exit', () => { clearTimeout(timer); fail() })
    })
    control = await connect(endpoint)
    const { browserContextId } = await control.send('Target.createBrowserContext', { disposeOnDetach: true })
    const { targetId } = await control.send('Target.createTarget', { url: 'about:blank', browserContextId })
    return {
      endpoint, targetId,
      async close() {
        control.close()
        stopOwned(child)
      },
    }
  } catch (error) {
    control?.close()
    stopOwned(child)
    throw error
  }
}

/** Minimal CDP client: request/response ids plus one-shot event waits. */
function connect(webSocketUrl) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(webSocketUrl)
    const pending = new Map()
    const listeners = new Map()
    let nextId = 1
    const client = {
      send(method, params = {}) {
        const id = nextId++
        return new Promise((resolveRequest, rejectRequest) => {
          pending.set(id, { resolve: resolveRequest, reject: rejectRequest, method })
          socket.send(JSON.stringify({ id, method, params }))
        })
      },
      once(method, timeoutMs = 15_000) {
        return new Promise((resolveEvent, rejectEvent) => {
          const set = listeners.get(method) ?? new Set()
          const handler = params => {
            clearTimeout(timer)
            set.delete(handler)
            resolveEvent(params)
          }
          set.add(handler)
          listeners.set(method, set)
          const timer = setTimeout(() => {
            set.delete(handler)
            rejectEvent(new Error(`Timed out waiting for ${method}`))
          }, timeoutMs)
        })
      },
      close() {
        for (const { reject: rejectRequest, method } of pending.values()) {
          rejectRequest(new Error(`CDP connection closed while waiting for ${method}`))
        }
        pending.clear()
        socket.close()
      },
    }
    socket.addEventListener('open', () => resolve(client))
    socket.addEventListener('error', () => reject(new Error('Cannot connect to DevTools')))
    socket.addEventListener('close', () => {
      client.close()
      reject(new Error('DevTools connection closed'))
    })
    socket.addEventListener('message', event => {
      const message = JSON.parse(event.data)
      if (message.id !== undefined) {
        const entry = pending.get(message.id)
        if (entry === undefined) return
        pending.delete(message.id)
        if (message.error !== undefined) entry.reject(new Error(`${entry.method}: ${message.error.message}`))
        else entry.resolve(message.result)
        return
      }
      for (const handler of [...(listeners.get(message.method) ?? [])]) handler(message.params)
    })
  })
}

/** Attach only to the new private page, never the browser's default page. */
export async function openPage(browser) {
  const base = browser.endpoint
    .replace(/^ws:\/\//, 'http://')
    .replace(/\/devtools\/browser\/.*$/, '')
  const targets = await (await fetch(`${base}/json/list`)).json()
  const target = targets.find(entry => entry.id === browser.targetId && entry.type === 'page')
  if (target === undefined) throw new Error('The browser exposes no page target to attach to')
  const cdp = await connect(target.webSocketDebuggerUrl)
  await cdp.send('Page.enable')
  await cdp.send('Runtime.enable')
  // Headless browsers do not always grant the page real focus, and Lexical only
  // accepts input while the document is focused. Emulate focus like Playwright.
  try { await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true }) } catch {}
  try { await cdp.send('Page.bringToFront') } catch {}
  return cdp
}

/** Bundle a source module for an isolated page. Live smoke tests need no bundler. */
export async function loadBrowserModule(cdp, entry, globalName) {
  const { build } = await import('esbuild')
  // Keep the fixture in the checkout, but resolve its component imports against
  // the current package root. The npm tarball does not contain an e2e directory.
  const entryPoint = entry === 'e2e/lib/hub-fixture.js' ? fileURLToPath(new URL('./hub-fixture.js', import.meta.url)) : entry
  const { outputFiles } = await build({
    entryPoints: [entryPoint], alias: { 'dsh-chat-toolbox': process.cwd() },
    bundle: true, format: 'iife', globalName, platform: 'browser', write: false,
    external: ['@deepseek-ai/dsh-client-ui-primitives'],
  })
  const { exceptionDetails } = await cdp.send('Runtime.evaluate', { expression: outputFiles[0].text })
  if (exceptionDetails) throw new Error(`Failed to load ${entry}: ${exceptionDetails.exception?.description ?? exceptionDetails.text}`)
}

/** Keep the isolated page alive through setup and assertions. */
export async function withIsolatedPage(width, height, run) {
  const browser = await launchBrowser()
  let cdp
  try {
    cdp = await openPage(browser)
    const resize = width => cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
    await resize(width)
    return await run(cdp, resize)
  } finally {
    try { cdp?.close() } finally { await browser.close() }
  }
}

/** Evaluate a function in the page with JSON-serializable arguments. */
export async function evaluate(cdp, fn, ...args) {
  const expression = `(${fn.toString()})(${args.map(argument => JSON.stringify(argument)).join(', ')})`
  const { result, exceptionDetails } = await cdp.send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
    userGesture: true,
  })
  if (exceptionDetails !== undefined) {
    const detail = exceptionDetails.exception?.description ?? exceptionDetails.text
    throw new Error(`Page evaluation failed: ${detail}`)
  }
  return result.value
}

/** Navigate and wait until the new document finished loading. */
export async function navigate(cdp, url) {
  await Promise.all([cdp.once('Page.loadEventFired', 30_000), cdp.send('Page.navigate', { url })])
  await waitFor(cdp, () => document.readyState === 'complete', { label: 'document.readyState=complete', timeoutMs: 15_000 })
}

/** Poll a predicate in the page until it returns truthy. */
export async function waitFor(cdp, predicate, { timeoutMs = 15_000, intervalMs = 100, label = 'page condition', args = [] } = {}) {
  const started = Date.now()
  for (;;) {
    const value = await evaluate(cdp, predicate, ...args)
    if (value) return value
    if (Date.now() - started > timeoutMs) throw new Error(`Timed out after ${String(timeoutMs)}ms waiting for ${label}`)
    await new Promise(resolve => setTimeout(resolve, intervalMs))
  }
}

/**
 * Focus an element and insert text the way real input arrives.
 *
 * The composer is a Lexical editor whose input handlers attach after the first
 * paint, so a single insert can be dropped if the harness is still settling.
 * Retry with a synthetic `execCommand('insertText')` (which emits the
 * beforeinput/input pair Lexical listens for) before giving up.
 */
export async function typeInto(cdp, selector, text) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const focused = await evaluate(cdp, sel => {
      const element = document.querySelector(sel)
      if (element === null) return false
      element.focus()
      const selection = window.getSelection()
      const range = document.createRange()
      range.selectNodeContents(element)
      range.collapse(false)
      selection.removeAllRanges()
      selection.addRange(range)
      return document.activeElement === element || element.contains(document.activeElement)
    }, selector)
    if (!focused) throw new Error(`Cannot focus ${selector}`)
    await cdp.send('Input.insertText', { text })
    await new Promise(resolve => setTimeout(resolve, 120))
    if (await evaluate(cdp, sel => (document.querySelector(sel)?.textContent ?? '') !== '', selector)) return
    await evaluate(cdp, (sel, value) => {
      const element = document.querySelector(sel)
      if (element === null) return false
      element.focus()
      const selection = window.getSelection()
      selection.removeAllRanges()
      const range = document.createRange()
      range.selectNodeContents(element)
      range.collapse(false)
      selection.addRange(range)
      return document.execCommand('insertText', false, value)
    }, selector, text)
    await new Promise(resolve => setTimeout(resolve, 200))
    if (await evaluate(cdp, sel => (document.querySelector(sel)?.textContent ?? '') !== '', selector)) return
  }
  throw new Error(`Could not type into ${selector}: the editor did not accept text`)
}

const KEYS = {
  ArrowUp: { key: 'ArrowUp', code: 'ArrowUp', windowsVirtualKeyCode: 38 },
  ArrowDown: { key: 'ArrowDown', code: 'ArrowDown', windowsVirtualKeyCode: 40 },
  Enter: { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 },
  Tab: { key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 },
  Space: { key: ' ', code: 'Space', windowsVirtualKeyCode: 32 },
  Escape: { key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 },
  Backspace: { key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 },
  ControlA: { key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65, modifiers: 2 },
}

/** Press one key or chord; the page sees the same keyboard events as a user's. */
export async function pressKey(cdp, name) {
  const descriptor = KEYS[name]
  if (descriptor === undefined) throw new Error(`Unsupported key ${name}`)
  const { modifiers = 0, ...rest } = descriptor
  const down = name === 'Enter' ? { type: 'keyDown', text: '\r' } : { type: 'rawKeyDown' }
  await cdp.send('Input.dispatchKeyEvent', { ...down, modifiers, ...rest })
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', modifiers, ...rest })
}

/** Hover an element (pointer events only; no layout movement needed). */
export async function hover(cdp, selector) {
  await evaluate(cdp, sel => {
    const element = document.querySelector(sel)
    if (element === null) throw new Error(`Missing ${sel}`)
    const rect = element.getBoundingClientRect()
    const shared = {
      bubbles: true, cancelable: true, composed: true,
      clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2,
    }
    element.dispatchEvent(new PointerEvent('pointerover', { ...shared, pointerType: 'mouse' }))
    element.dispatchEvent(new MouseEvent('mouseover', shared))
    element.dispatchEvent(new MouseEvent('mouseenter', shared))
  }, selector)
}

/** Open the context menu of an element at its center. */
export async function openContextMenu(cdp, selector) {
  await evaluate(cdp, sel => {
    const element = document.querySelector(sel)
    if (element === null) throw new Error(`Missing ${sel}`)
    const rect = element.getBoundingClientRect()
    const shared = {
      bubbles: true, cancelable: true, composed: true, button: 2, buttons: 2,
      clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2,
    }
    element.dispatchEvent(new PointerEvent('pointerdown', { ...shared, pointerType: 'mouse' }))
    element.dispatchEvent(new MouseEvent('mousedown', shared))
    element.dispatchEvent(new MouseEvent('contextmenu', shared))
  }, selector)
}
