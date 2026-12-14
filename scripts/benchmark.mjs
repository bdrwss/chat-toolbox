#!/usr/bin/env node
/** Compare to a trusted local Git revision or source archive with identical fixtures. */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { sourceFiles } from './source-files.mjs'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { cpus } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' })
const args = process.argv.slice(2)
const targets = args.filter(arg => !['--browser', '--catalog', '--logs'].includes(arg))
assert.ok(targets.length <= 1, 'Choose one Git revision or --archive=path/to/source.tar')
const revision = targets[0] ?? '5c2ec8d8c91e05b085642f32865af607f7eeaea9'
const source = revision.startsWith('--archive=') ? readFileSync(revision.slice('--archive='.length)) : undefined
const base = source ? `sha256:${createHash('sha256').update(source).digest('hex')}`
  : git('rev-parse', '--verify', '--end-of-options', `${revision}^{commit}`).trim()
const root = process.cwd()
const temp = mkdtempSync(join(root, 'node_modules', '.toolbox-bench-'))
const rounds = 9
const contextCase = 'assemble prompt context / 30k events'
const snapshotCase = 'capture burst / 40 snapshot files'
const manifestCase = '8 sequential manifest saves / 2k files'
const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i))

function counts(dir) {
  const stats = {}
  const names = source ? sourceFiles(dir) : (dir === root
    ? git('ls-files', '-z', '--cached', '--others', '--exclude-standard')
    : git('ls-tree', '-rz', '--name-only', base)).split('\0')
  for (const path of names) {
    if (!/\.[cm]?js$/.test(path)) continue
    let text
    try { text = readFileSync(join(dir, path), 'utf8').replaceAll('\r\n', '\n') } catch (error) {
      // The index still lists tracked files deleted from an unstaged worktree.
      if (dir === root && error.code === 'ENOENT') continue
      throw error
    }
    const group = path === 'client.js' ? 'bundle' : path.startsWith('src/') || !path.includes('/') ? 'runtime' : path.split('/')[0]
    for (const key of [group, 'total']) {
      const row = stats[key] ??= { files: 0, lines: 0, bytes: 0 }
      row.files++
      row.lines += text.split('\n').length - Number(text.endsWith('\n'))
      row.bytes += Buffer.byteLength(text)
    }
  }
  return stats
}

function fixtures() {
  const ids = range(1000, i => `s${i}`)
  const sessions = { ids, byId: Object.fromEntries(ids.map((id, i) => [id, {
    id, title: `Session ${i}`, updatedAt: (i * 137) % 999, retainedBy: { mainView: Number(i === 913) },
  }])) }
  const workspaces = range(20, i => ({ workspaceId: `w${i}`, path: `/work/${i}`, title: `Project ${i}`, sessionIds: ids.slice(i * 50, i * 50 + 50) }))
  const rows = range(8, i => [`Session ${i * 129}`, 'snippet'])
  const events = []
  for (let turn = 1; turn <= 5000; turn++) {
    const add = (type, data) => events.push({ type, data, seq: events.length })
    add('turn/start', { turn })
    add('step/start', { step: 1 })
    add('user/message', { id: `m${turn}`, source: { kind: 'user' }, content: [{ type: 'text', text: `question ${turn}` }] })
    add('assistant/message', { message: { content: [{ type: 'text', text: `response ${turn}` }, { type: 'text', text: ' 汉字😀'.repeat(32) }] } })
    add('step/end')
    add('turn/end')
  }
  const servers = JSON.stringify({ mcpServers: Object.fromEntries(range(100, i => [`test-${i}`, { command: 'demo', args: ['a', 'b'], env: { LANG: 'en' } }])) })
  const tree = join(temp, 'tree')
  mkdirSync(tree)
  for (let i = 0; i < 256; i++) writeFileSync(join(tree, `${i}.txt`), `fixture ${i}`)
  // Realistic pre-image size: a small source file written once, then recalled.
  const snapshotDir = join(temp, 'snapshots')
  mkdirSync(snapshotDir)
  const snapshotFiles = range(40, i => {
    const path = join(snapshotDir, `file-${i}.txt`)
    writeFileSync(path, `pre-image ${i}\n`.repeat(1024))
    return path
  })
  return { catalog: { workspaces, sessions, t: key => key }, rows, events, servers, tree, snapshotFiles }
}

async function scenarios(dir, { catalog, rows, events, servers, tree, snapshotFiles }) {
  const load = file => import(pathToFileURL(join(dir, 'src', `${file}.js`)))
  const ws = await load('client/workspace-switcher')
  const { computeRecallPlan } = await load('recall-plan')
  const { planHistory, assembleContext } = await load('enhancer/host/context')
  const query = { async observeSession() { return { events } } }
  const ctx = { get: key => key === 'sessionQuery' ? query : null }
  const { mergeImportedProfiles } = await load('enhancer/client/settings/transfer')
  const existing = range(100, i => ({ id: `custom-${i + 1}`, name: i ? `Review ${i + 1}` : 'Review' }))
  const incoming = range(100, () => ({ name: 'Review', provider: 'p', model: 'm', temperature: 0.7, reasoningEffort: '', prompt: 'Rewrite' }))
  const { parseServerJson } = await load('mcp/draft')
  const { scanManifest } = await load('workspace-baseline')
  const { FileSnapshotStore } = await load('file-snapshots')
  const { WorkspaceBaselineStore, capturedManifest } = await load('workspace-baseline-store')
  const entries = (await scanManifest(tree)).entries
  const paths = range(2000, i => [join('src', `dir-${i % 80}`, `file-${i}.js`), { mtimeMs: i + 0.25, size: i }])
  const { workspaces, sessions } = catalog
  let writes = 0
  let snapshots = 0
  let snapshotVerified = false
  return {
    'search 8 rows / 1k sessions': () => {
      const resolve = ws.createSearchResolver?.(catalog) ?? (texts => ws.searchResultOwner(texts, catalog))
      return rows.map(resolve)
    },
    'reconcile 1k sessions': () => ws.reconcileWorkspaceView(undefined, workspaces, sessions, 1),
    'latest recall / 30k events': () => computeRecallPlan(events, events.length - 4),
    'middle recall / 30k events': () => computeRecallPlan(events, 15002),
    'history / 30k events': () => planHistory(events, { maxMessages: 24, maxBytes: 48000 }),
    'merge 100 duplicate profile names': () => mergeImportedProfiles(existing, incoming),
    'import 100 MCP entries': () => parseServerJson(servers),
    'scan 256 files': () => scanManifest(tree),
    'persist 20 manifests': async () => {
      // Start from empty memory each time. Include the final atomic write and readback.
      const statePath = join(temp, `${dir === root ? 'current' : 'base'}-${++writes}.json`)
      const store = new WorkspaceBaselineStore()
      store.statePath = statePath
      for (let i = 0; i < 20; i++) store.set(`m${i}`, { root: tree, startedAt: i, entries, dirs: new Set(), content: new Map() })
      await store.saving
      const saved = JSON.parse(readFileSync(statePath, 'utf8'))
      assert.equal(Object.keys(saved.baselines).length, 20)
      return saved
    },
    [contextCase]: () => assembleContext(ctx, { sessionId: 'fixture', config: {} }),
    [snapshotCase]: async () => {
      // Each capture must reach the file before the tool writes it, so a burst is
      // a sequence of whole-document saves rather than one coalesced write.
      const statePath = join(temp, `${dir === root ? 'current' : 'base'}-snap-${++snapshots}.json`)
      const store = new FileSnapshotStore(undefined, { statePath, now: () => 0, pruneOnStartup: false })
      store.setActiveMessage('s', 'm')
      for (const path of snapshotFiles) assert.equal(await store.capture('s', path), true)
      // The reference store drains through `saving`; this one also closes.
      await (store.close?.() ?? store.saving)
      const bytes = statSync(statePath).size
      if (!snapshotVerified) {
        const saved = JSON.parse(readFileSync(statePath, 'utf8'))
        const files = saved.byMessage.m.files
        assert.equal(Object.keys(files).length, snapshotFiles.length)
        const first = Buffer.from(files[snapshotFiles[0]], 'base64')
        assert.deepStrictEqual(first, readFileSync(snapshotFiles[0]))
        snapshotVerified = true
      }
      return { files: snapshotFiles.length, bytes }
    },
    [manifestCase]: async () => {
      const statePath = join(temp, `${dir === root ? 'current' : 'base'}-seq-${++writes}.json`)
      const store = new WorkspaceBaselineStore(undefined, { statePath })
      for (let i = 0; i < 8; i++) {
        // A real scan has a private table. Change one file and wait for each atomic save.
        const files = new Map(paths).set(paths[i][0], { mtimeMs: i + 1, size: i + 100 })
        const dirs = new Set(range(80, n => join('src', `dir-${n}`)))
        store.set(`m${i}`, capturedManifest?.(tree, i, files, dirs)
          ?? { root: tree, startedAt: i, entries: files, dirs, content: new Map() })
        await store.saving
      }
      const text = readFileSync(statePath, 'utf8')
      const { baselines } = JSON.parse(text)
      assert.equal(Object.keys(baselines).length, 8)
      for (let i = 0; i < 8; i++) assert.deepEqual(baselines[`m${i}`].entries[paths[i][0]], [i + 1, i + 100])
      return text
    },
  }
}

async function sample(run, expected) {
  let count = 0
  let value
  const start = performance.now()
  do {
    value = run()
    if (value instanceof Promise) value = await value
    count++
  } while (performance.now() - start < 15)
  const elapsed = performance.now() - start
  assert.deepStrictEqual(value, expected)
  return elapsed / count
}

async function compare(name, measure) {
  const times = [[], []]
  for (let r = -2; r < rounds; r++) {
    for (const index of r % 2 ? [1, 0] : [0, 1]) {
      const ms = await measure(index)
      if (r >= 0) times[index].push(ms)
    }
  }
  const [baselineMs, currentMs] = times.map(values => [...values].sort((a, b) => a - b)[Math.floor(rounds / 2)])
  return { name, baselineMs, currentMs, speedup: baselineMs / currentMs, samplesMs: times }
}

// Repeated lookups on an unchanged array can hide the cost of building an
// index. Each log below is queried exactly once in the timed interval.
async function logPlans(before, events) {
  const variants = await Promise.all([before, root].map(async dir => {
    const { computeRecallPlan } = await import(pathToFileURL(join(dir, 'src/recall-plan.js')))
    const { planHistory } = await import(pathToFileURL(join(dir, 'src/enhancer/host/context.js')))
    return {
      recall: log => computeRecallPlan(log, 15002),
      history: log => planHistory(log, { maxMessages: 24, maxBytes: 48000 }),
    }
  }))
  const tail = events.slice(-6)
  const results = []
  for (const key of ['recall', 'history']) {
    const expected = variants[0][key](events)
    for (const phase of ['first query', 'one turn appended']) {
      results.push(await compare(`${key} / ${phase}`, index => {
        const run = variants[index][key]
        const logs = range(16, () => {
          if (phase === 'first query') return events.slice()
          const log = events.slice(0, -tail.length)
          run(log)
          log.push(...tail)
          return log
        })
        const start = performance.now()
        const plans = logs.map(run)
        const ms = (performance.now() - start) / logs.length
        for (const plan of plans) assert.deepStrictEqual(plan, expected)
        return ms
      }))
    }
  }
  return results
}

// Isolate the work done for twelve form changes. Exclude mounting, opening,
// finding the controls and unmounting. The renderer has no layout or paint.
async function catalogEdits(before) {
  const { default: React } = await import('react')
  const { default: renderer } = await import('react-test-renderer')
  const { hubZh } = await import('../src/hub/locale.js')
  const t = key => hubZh[key] ?? key
  const timings = []
  for (const kind of ['expert', 'skill']) {
    const expert = kind === 'expert'
    const tabs = await Promise.all([before, root].map(async dir => {
      const mod = await import(pathToFileURL(join(dir, 'src/hub', `${kind}s-tab.js`)))
      return expert ? mod.ExpertsTab : mod.SkillsTab
    }))
    const presets = [{ id: 'standard', isDefault: true }, { id: 'minimal', broken: 'fail' }, { id: 'test', name: 'Own', description: 'metadata' }]
    for (const count of [10, 300]) {
      const items = range(count, i => expert ? {
        id: `expert-${i}`, presetId: `custom-${i}`, name: `Agent ${i}`, base: 'standard', description: `Description ${i}`,
        promptLength: 12, status: ['registered', 'pending', 'unregistered', 'broken'][i % 4],
      } : {
        name: `skill-${i}`, description: `Description ${i}`, whenToUse: 'Context', modelInvocable: i % 3 !== 2,
        managed: !(i % 2), pendingDiscovery: i % 5 === 1, path: i % 4 ? undefined : 'local/skill.txt',
      })
      const value = expert ? { available: true, defaultId: 'standard', presets, experts: items } : { sessionScoped: true, skills: items }
      const remote = { [`${kind}sOverview`]: () => ({ ok: true, value }) }
      timings.push(await compare(`12 name edits / ${count} ${kind}s`, async index => {
        let tree
        try {
          await renderer.act(async () => { tree = renderer.create(React.createElement(tabs[index], { remote, t, sessionId: 'first' })) })
          const add = tree.root.findByProps({ className: 'dsh-mr-btn dsh-mr-btn-primary' })
          await renderer.act(async () => { add.props.onClick() })
          const input = tree.root.findByProps({ id: `dsh-ct-hub-${kind}-name` })
          const start = performance.now()
          for (let i = 0; i < 12; i++) await renderer.act(async () => { input.props.onChange({ target: { value: `name ${i}` } }) })
          const ms = performance.now() - start
          assert.equal(input.props.value, 'name 11')
          assert.equal(tree.root.findAllByType('article').length, count + (expert ? presets.length : 0))
          return ms
        } finally { await renderer.act(async () => { tree?.unmount() }) }
      }))
    }
  }
  return timings
}

// Time the same simulated Host sidebar in one browser, including the scheduled
// frame, DOM writes and synchronous layout. Keep CDP and bundling outside it.
async function browserSearch(before, { catalog, rows }) {
  const { launchBrowser, openPage, evaluate, loadBrowserModule } = await import('../e2e/lib/cdp.mjs')
  const browser = await launchBrowser()
  let cdp
  try {
    cdp = await openPage(browser)
    for (const [index, dir] of [before, root].entries()) {
      await loadBrowserModule(cdp, join(dir, 'src/client/workspace-switcher.js'), `Switcher${index}`)
    }
    return await compare('sidebar input to layout / 1k sessions', async index => {
      const result = await evaluate(cdp, async (key, { workspaces, sessions }, texts) => {
        const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
        document.body.innerHTML = `<aside data-slot="sidebar" style="width:320px">
          <div data-sidebar-workspace-header><span>Workspaces</span><div><input type="text"></div></div>
          <div data-sidebar-list-area>${texts.map(([title, snippet]) =>
            `<div role="treeitem"><span>${title}</span><span>${snippet}</span></div>`).join('')}</div></aside>`
        const dispose = globalThis[key].createWorkspaceSwitcher({
          workspaces: { list: { getSnapshot: () => ({ items: workspaces }) } },
          sessions: { list: { getSnapshot: () => sessions } },
        })
        const input = document.querySelector('input')
        const items = [...document.querySelectorAll('[role="treeitem"]')]
        await frame()
        await frame()
        const start = performance.now()
        input.value = 'Session'
        input.dispatchEvent(new Event('input', { bubbles: true }))
        await frame()
        const visible = items.filter(row => row.getBoundingClientRect().height > 0).map(row => row.firstChild.textContent)
        const ms = performance.now() - start
        dispose()
        return { ms, visible }
      }, `Switcher${index}`, catalog, rows)
      assert.deepStrictEqual(result.visible, ['Session 903'])
      return result.ms
    })
  } finally {
    cdp?.close()
    await browser.close()
  }
}

try {
  const before = join(temp, 'original')
  mkdirSync(before)
  const archive = join(temp, 'base.tar')
  if (source) writeFileSync(archive, source)
  else git('archive', '--format=tar', '-o', archive, base)
  execFileSync('tar', ['-xf', archive, '-C', before])
  const inputs = fixtures()
  const [old, current] = await Promise.all([before, root].map(dir => scenarios(dir, inputs)))
  const results = []
  for (const name of Object.keys(old)) {
    const expected = await old[name]()
    assert.deepStrictEqual(await current[name](), expected, name)
    results.push(await compare(name, index => sample([old, current][index][name], expected)))
  }
  // Keep the original nine-case score comparable. Report the additional paths separately.
  const core = results.filter(item => ![contextCase, snapshotCase, manifestCase].includes(item.name))
  console.log(JSON.stringify({
    base, node: process.version, platform: process.platform, arch: process.arch, cpu: cpus()[0]?.model, rounds,
    baselineSize: counts(before), currentSize: counts(root),
    geometricMean: Math.exp(core.reduce((sum, result) => sum + Math.log(result.speedup), 0) / core.length),
    results: core, supplemental: results.find(item => item.name === contextCase),
    snapshotCapture: results.find(item => item.name === snapshotCase),
    manifestSaves: results.find(item => item.name === manifestCase),
    browser: args.includes('--browser') ? await browserSearch(before, inputs) : undefined,
    catalog: args.includes('--catalog') ? await catalogEdits(before) : undefined,
    logPlans: args.includes('--logs') ? await logPlans(before, inputs.events) : undefined,
  }, null, 2))
} finally {
  rmSync(temp, { recursive: true, force: true })
}
