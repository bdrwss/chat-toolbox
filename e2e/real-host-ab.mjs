#!/usr/bin/env node
/**
 * Real-host A/B: the plugin's own per-mutation cost on a live DSH sidebar.
 *
 * `e2e/nav-performance.mjs` measures a host-shaped fixture page. This script
 * measures the real thing — a running `dsh web` whose sidebar is the host's own
 * markup — with two workloads that differ only in what they invalidate:
 *
 *   style   toggle a class on 30 sidebar nodes and set an attribute every third
 *           step: nothing changes geometry, so the cost is style recalculation
 *           (this is the phase the audit attributed the plugin's overhead to)
 *   layout  toggle inline padding on the same nodes: every step invalidates
 *           layout, so the delta also carries Layout
 *
 * Both workloads force a layout read after every step, which is what a real
 * user action does when the host measures the list it is about to render.
 *
 * The script measures one side; the A/B comes from running it twice with the
 * profile pointed at two packages. Nothing here swaps bundles, reads user data
 * or writes to the profile, so run it only against an isolated instance:
 *
 *   $base = $env:TEMP + '/toolbox-real-ab'
 *   $env:USERPROFILE = "$base/home"; $env:DSH_HOME = "$base/dsh"
 *   dsh plugin --profile web add <checkout>          # or a preserved baseline copy
 *   dsh web --no-open --port 0                        # prints the URL to pass in
 *   node e2e/real-host-ab.mjs --url <url> --label after
 *   dsh plugin --profile web add <baseline copy>      # restart, then --label before
 *
 * Usage:
 *   node e2e/real-host-ab.mjs --url <url> --label before|after
 *   node e2e/real-host-ab.mjs --url <url> --mode layout --rounds 12 --json out.json
 *   node e2e/real-host-ab.mjs --url <url> --shot e2e/artifacts/perf/host.png
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { evaluate, navigate, waitFor, withIsolatedPage } from './lib/cdp.mjs'

const args = process.argv.slice(2)
const flag = (name, fallback) => {
  const index = args.indexOf('--' + name)
  return index === -1 ? fallback : args[index + 1]
}

const url = flag('url')
if (url === undefined) {
  console.error('usage: node e2e/real-host-ab.mjs --url <isolated instance url> [--label name] [--mode style|layout]')
  process.exit(2)
}

const label = flag('label', 'run')
const mode = flag('mode', 'style')
const rounds = Number(flag('rounds', '9'))
const clients = Number(flag('clients', '30'))
const steps = Number(flag('steps', '30'))
const shotPath = flag('shot')
const jsonPath = flag('json')

const SIDEBAR = "[data-slot='sidebar']"

await withIsolatedPage(1360, 900, async cdp => {
  await cdp.send('Performance.enable')
  await navigate(cdp, url)
  // Wait for the host sidebar, not a plugin node: the same script has to measure a
  // profile without the plugin (the native column), where no plugin node exists.
  await waitFor(cdp, () => Boolean(document.querySelector("[data-slot='sidebar']")), { label: 'host sidebar', timeoutMs: 30000 })
  await new Promise(resolve => setTimeout(resolve, 4000))

  if (shotPath !== undefined) {
    const shots = [
      [shotPath, undefined],
      [shotPath.replace(/\.png$/, '-sidebar.png'), { x: 0, y: 0, width: 320, height: 900, scale: 1 }],
    ]
    for (const [target, clip] of shots) {
      const shot = await cdp.send('Page.captureScreenshot', { format: 'png', ...(clip === undefined ? {} : { clip }) })
      const png = Buffer.from(shot.data, 'base64')
      await mkdir(dirname(target), { recursive: true })
      await writeFile(target, png)
      console.error(target + ' ' + png.length + ' bytes')
    }
  }

  const setup = await evaluate(cdp, (clients, sidebarSelector) => {
    const root = document.querySelector(sidebarSelector)
    // The host slot is used rather than a plugin marker: it exists in every
    // build, so before/after runs share the same node set.
    const pool = root === null ? [] : Array.from(root.querySelectorAll('div, button, span, nav')).filter(node => node !== root)
    const stride = Math.max(1, Math.floor(pool.length / clients))
    const nodes = pool.filter((_, index) => index % stride === 0).slice(0, clients)
    const state = { nodes, longTasks: [] }
    window.__realHostAb = state
    if (typeof PerformanceObserver === 'function') {
      try {
        new PerformanceObserver(list => {
          for (const entry of list.getEntries()) state.longTasks.push(Math.round(entry.duration))
        }).observe({ type: 'longtask', buffered: false })
      } catch {}
    }
    return {
      sidebarPool: pool.length,
      nodes: nodes.length,
      marks: document.querySelectorAll('[data-ctb-sb]').length,
      switcher: document.querySelector('[data-chat-toolbox-workspace-name]') !== null,
      documentElements: document.querySelectorAll('*').length,
    }
  }, clients, SIDEBAR)

  const metrics = async () => {
    const { metrics: list } = await cdp.send('Performance.getMetrics')
    const map = {}
    for (const entry of list) map[entry.name] = entry.value
    return map
  }

  const measureOnce = async () => {
    const before = await metrics()
    const pageMs = await evaluate(cdp, (steps, mode) => {
      const { nodes, longTasks } = window.__realHostAb
      longTasks.length = 0
      const started = performance.now()
      for (let step = 0; step < steps; step += 1) {
        for (const node of nodes) {
          if (!node.isConnected) continue
          if (mode === 'layout') node.style.paddingTop = step % 2 === 0 ? '1px' : '0px'
          else {
            node.classList.toggle('ctb-real-host-ab')
            if (step % 3 === 0) node.setAttribute('data-ctb-real-host-ab', String(step))
          }
        }
        void document.documentElement.offsetHeight
      }
      return Math.round((performance.now() - started) * 100) / 100
    }, steps, mode)
    const after = await metrics()
    const longTasks = await evaluate(cdp, () => window.__realHostAb.longTasks.slice())
    // CDP reports durations in seconds; every other bench converts with *1000.
    const delta = key => Math.round((after[key] - before[key]) * 1e5) / 100
    return {
      pageMs,
      styleMs: delta('RecalcStyleDuration'),
      layoutMs: delta('LayoutDuration'),
      scriptMs: delta('ScriptDuration'),
      taskMs: delta('TaskDuration'),
      longTasks,
    }
  }

  await measureOnce() // warm-up, discarded

  const samples = []
  for (let index = 0; index < rounds; index += 1) {
    samples.push(await measureOnce())
    if (mode === 'layout') await evaluate(cdp, () => { for (const node of window.__realHostAb.nodes) node.style.paddingTop = '' })
  }

  const summarize = key => {
    const values = samples.map(sample => sample[key])
    const sorted = [...values].sort((left, right) => left - right)
    return {
      p50: sorted[Math.floor(sorted.length / 2)],
      max: Math.max(...values),
      total: Math.round(values.reduce((total, value) => total + value, 0) * 100) / 100,
    }
  }

  const report = {
    label,
    mode,
    rounds,
    steps,
    nodes: setup.nodes,
    sidebarPool: setup.sidebarPool,
    marks: setup.marks,
    switcher: setup.switcher,
    documentElements: setup.documentElements,
    style: summarize('styleMs'),
    layout: summarize('layoutMs'),
    script: summarize('scriptMs'),
    task: summarize('taskMs'),
    page: summarize('pageMs'),
    longTaskCount: samples.reduce((total, sample) => total + sample.longTasks.length, 0),
    samples: samples.map(sample => ({ styleMs: sample.styleMs, layoutMs: sample.layoutMs, pageMs: sample.pageMs })),
  }

  if (jsonPath !== undefined) {
    await mkdir(dirname(jsonPath), { recursive: true })
    await writeFile(jsonPath, JSON.stringify(report, null, 2) + '\n')
  }
  console.log(JSON.stringify(report))
})
