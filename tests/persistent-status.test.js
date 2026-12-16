/** Import before anything else so no module can resolve a real profile. */
import { home } from './isolated-home.js'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import renderer from 'react-test-renderer'
import {
  PERSISTENT_DOCK_ID,
  PERSISTENT_DOCK_ORDER,
  PERSISTENT_PROJECTION_KEY,
  PersistentStatusDock,
  elapsedMs,
  formatDeadline,
  formatDuration,
  normalizePersistentProjection,
  phaseLabelOf,
  phaseToneOf,
  remainingMs,
} from '../src/persistent-status.js'
import en from '../src/locale/en.json' with { type: 'json' }
import zh from '../src/locale/zh.json' with { type: 'json' }

// AGENTS.md: keep every scratch path inside the isolated home.
const tempRoot = join(home, 'persistent-status-temp')
mkdirSync(tempRoot, { recursive: true })
process.env.TEMP = process.env.TMP = process.env.TMPDIR = tempRoot

const { act } = renderer

function createTranslator(dict) {
  const strings = dict.common ?? dict
  return (key, params = {}) => {
    let text = strings[key] ?? key
    for (const [k, v] of Object.entries(params)) text = text.replaceAll(`{${k}}`, String(v))
    return text
  }
}

const BASE = Object.freeze({
  startedAt: 1_000_000,
  anchorAt: 1_000_000,
  deadline: 1_400_000,
  refreshCount: 3,
  refreshIntervalMs: 43_200_000,
  endedAt: null,
  phase: 'running',
})

/** Render and register cleanup on the test context, so a failed assert cannot leak a timer. */
function render(t, overrides = {}, options = {}) {
  const projection = Object.hasOwn(overrides, 'projection') ? overrides.projection : { ...BASE, ...overrides }
  const translator = createTranslator(options.dict ?? en)
  let tree
  act(() => {
    tree = renderer.create(React.createElement(PersistentStatusDock, {
      useProjection: key => {
        assert.equal(key, PERSISTENT_PROJECTION_KEY)
        return projection
      },
      t: translator,
      locale: options.locale ?? 'en-US',
      timeZone: options.timeZone ?? 'UTC',
      now: options.now ?? (() => options.at ?? 1_010_000),
      tickMs: options.tickMs ?? 1000,
    }))
  })
  let disposed = false
  tree.dispose = () => {
    if (disposed) return
    disposed = true
    act(() => { tree.unmount() })
  }
  t.after(tree.dispose)
  return tree
}

function textOf(node) {
  if (node === null || node === undefined) return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  if (typeof node === 'object' && 'props' in node) return textOf(node.props.children)
  return ''
}

const valuesOf = tree => tree.root.findAllByType('dd').map(dd => textOf(dd.props.children))

test('dock uses a fresh, late cell id so it never replaces or crowds the shipped composer cells', () => {
  assert.equal(PERSISTENT_DOCK_ID.startsWith('chat-toolbox-'), true)
  assert.equal(PERSISTENT_DOCK_ID === 'activity' || PERSISTENT_DOCK_ID === 'usage', false)
  assert.ok(PERSISTENT_DOCK_ORDER > 1, 'added after the shipped activity=0 and usage=1 cells')
  assert.equal(PERSISTENT_PROJECTION_KEY, 'toolboxPersistent')
})

test('normalizePersistentProjection fails closed outside Persistent mode and on malformed data', () => {
  for (const value of [null, undefined, 0, 'running', {}, { phase: 'idle' },
    { ...BASE, startedAt: Number.NaN }, { ...BASE, deadline: 'soon' },
    { ...BASE, endedAt: 'frozen' }, { ...BASE, refreshCount: Number.NaN }, { ...BASE, deadline: 1e20 },
  ]) {
    assert.equal(normalizePersistentProjection(value), null, JSON.stringify(value))
  }
  const state = normalizePersistentProjection({ ...BASE, refreshCount: 2.9, endedAt: 1_200_000 })
  assert.equal(state.refreshCount, 2, 'fractional counts are truncated, not believed verbatim')
  assert.equal(state.endedAt, 1_200_000)
  assert.equal(state.refreshIntervalMs, 43_200_000)
  assert.equal(normalizePersistentProjection({ ...BASE, refreshIntervalMs: undefined }).refreshIntervalMs, null)
})

test('elapsed and remaining follow the local clock and freeze at endedAt', () => {
  const live = normalizePersistentProjection(BASE)
  assert.equal(elapsedMs(live, 1_010_000), 10_000)
  assert.equal(remainingMs(live, 1_010_000), 390_000)
  assert.equal(remainingMs(live, 1_500_000), -100_000)
  const frozen = normalizePersistentProjection({ ...BASE, endedAt: 1_200_000 })
  assert.equal(elapsedMs(frozen, 9_000_000), 200_000)
  assert.equal(remainingMs(frozen, 9_000_000), 200_000)
})

test('duration is compact and the deadline always carries a calendar date and time zone', () => {
  assert.equal(formatDuration(0), '00:00:00')
  assert.equal(formatDuration(3_661_000), '01:01:01')
  assert.equal(formatDuration(-5), '00:00:00')
  const text = formatDeadline(Date.UTC(2026, 11, 16, 3, 45, 0), 'en-US', 'UTC')
  assert.match(text, /2026/)
  assert.match(text, /UTC/)
  const local = formatDeadline(Date.UTC(2026, 11, 16, 3, 45, 0), 'zh', 'Asia/Shanghai')
  assert.match(local, /11:45:00/)
  assert.match(local, /GMT\+8|中国标准时间/)
  assert.equal(formatDeadline(Number.NaN), '')
})

test('waiting explicitly means waiting for a later Goal round, not an auto-running job', () => {
  for (const t of [createTranslator(en), createTranslator(zh)]) {
    const label = phaseLabelOf('waiting', t)
    assert.match(label, /Goal/)
    assert.match(t('persistent.resume'), /resume|恢复/i)
    assert.doesNotMatch(label, /\brunning\b|运行中/i)
  }
  assert.notEqual(phaseToneOf('waiting'), 'brand')
  assert.equal(phaseToneOf('running'), 'brand')
  assert.equal(phaseToneOf('complete'), 'success')
  assert.equal(phaseToneOf('error'), 'error')
})

test('dock renders nothing when the projection is null, absent or malformed', t => {
  for (const projection of [null, undefined, {}, { ...BASE, phase: 'unknown' }]) {
    const tree = render(t, { projection })
    assert.equal(tree.toJSON(), null)
    tree.dispose()
  }
})

test('dock shows elapsed, remaining, deadline with date/timezone, refresh count and on-request refresh note', t => {
  const tree = render(t)
  const root = tree.root.find(el => el.props['data-chat-toolbox-persistent'] === '')
  assert.equal(root.type, 'details')
  const summary = tree.root.findByType('summary')
  assert.match(textOf(summary), /00:06:30/)
  assert.deepEqual(valuesOf(tree), [
    '00:00:10',
    '00:06:30',
    formatDeadline(BASE.deadline, 'en-US', 'UTC'),
    '3',
  ])
  const time = tree.root.findByType('time')
  assert.equal(time.props.dateTime, new Date(BASE.deadline).toISOString())
  const note = tree.root.findByProps({ className: 'dsh-pt-note' })
  assert.match(textOf(note.props.children), /next model request/)
  assert.match(textOf(note.props.children), /12 hours/)
  assert.equal(summary.props['aria-describedby'], note.props.id)
  const currentTarget = { open: true }
  root.props.onKeyDown({ key: 'Escape', currentTarget, stopPropagation() {} })
  assert.equal(currentTarget.open, false)
  assert.equal(tree.root.findAllByType('button').length, 0, 'no refresh button or server polling')
  const status = tree.root.findAll(el => el.props.role === 'status')
  assert.equal(status.length, 1, 'only the phase is a polite live region')
  assert.equal(textOf(status[0].props.children), 'Running')
})

test('overdue budget is labelled and a waiting run never claims to be running', t => {
  const overdue = render(t, { deadline: 1_005_000 })
  const root = overdue.root.find(el => el.props['data-chat-toolbox-persistent'] === '')
  assert.equal(root.props['data-overdue'], 'true')
  assert.match(valuesOf(overdue)[1], /overdue/)

  const waiting = render(t, { phase: 'waiting' }, { dict: zh })
  const waitRoot = waiting.root.find(el => el.props['data-chat-toolbox-persistent'] === '')
  assert.equal(waitRoot.props['data-phase'], 'waiting')
  const text = JSON.stringify(waiting.toJSON())
  assert.match(text, /等待下一轮 Goal/)
  assert.doesNotMatch(text, /运行中/)
  assert.match(text, /下一次模型请求/)
  assert.match(text, /是否需要恢复/)
  const due = render(t, {}, { at: BASE.anchorAt + BASE.refreshIntervalMs, dict: zh })
  assert.match(textOf(due.root.findByType('p')), /等待下一次模型请求/)
})

test('only the local clock ticks and its interval is cleared on unmount and for frozen states', t => {
  const originals = {
    setInterval: globalThis.setInterval,
    clearInterval: globalThis.clearInterval,
  }
  const created = []
  const cleared = []
  globalThis.setInterval = (fn, delay) => {
    const id = { fn, delay }
    created.push(id)
    return id
  }
  globalThis.clearInterval = id => { cleared.push(id) }
  try {
    let current = 1_000_000
    const tree = render(t, { endedAt: null, tickMs: 1000 }, { now: () => current })
    assert.equal(created.length, 1)
    assert.equal(created[0].delay, 1000)
    assert.equal(valuesOf(tree)[0], '00:00:00')
    current = 1_002_000
    act(() => { created[0].fn() })
    assert.equal(valuesOf(tree)[0], '00:00:02', 'elapsed follows the current time each tick')
    tree.dispose()
    assert.deepEqual(cleared, [created[0]], 'the interval is disposed with the component')

    const frozen = render(t, { endedAt: 1_200_000 })
    assert.equal(valuesOf(frozen)[0], '00:03:20')
    assert.equal(created.length, 1, 'a frozen endedAt starts no timer')
  } finally {
    globalThis.setInterval = originals.setInterval
    globalThis.clearInterval = originals.clearInterval
  }
})

test('both locale dictionaries carry the same Persistent keys and interpolation tokens', () => {
  const tokens = dict => Object.fromEntries(
    Object.entries(dict.common)
      .filter(([key]) => key.startsWith('persistent.'))
      .map(([key, value]) => [key, [...value.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort()]),
  )
  assert.deepEqual(tokens(en), tokens(zh))
  assert.ok(Object.keys(tokens(en)).length >= 14)
})
