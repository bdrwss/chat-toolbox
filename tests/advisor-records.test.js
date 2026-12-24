import assert from 'node:assert/strict'
import test from 'node:test'
import React, { useState } from 'react'
import renderer from 'react-test-renderer'
import { AdvisorDock, AdvisorRecord, AdvisorFlowRecord, AdvisorToolView, decisionState } from '../src/advisor/records.js'
import { createAdvisorController, createAdvisorJournal } from '../src/advisor/client.js'
import { commonEn, commonZh } from '../src/locale/toolbox.js'
import { TRIGGERS } from '../src/host/advisor-state.js'

const { act } = renderer
const h = React.createElement
const t = (key, params = {}) => {
  assert.ok(commonZh[key], `missing zh ${key}`)
  assert.ok(commonEn[key], `missing en ${key}`)
  return commonZh[key].replace('{n}', String(params.n))
}
const opinion = { id: 'review', turn: 2, live: true, trigger: 'decision', reason: 'Do these tests cover races?',
  provider: 'p', model: 'model/name', elapsedMs: 1347, status: 'pending', text: 'Verify the retry.\n<script>untrusted</script>' }
function Disclosure({ title, open, expandable, onToggle, collapsedContent, headerAccessory, keepContentWhenOpen, children }) {
  return h('div', { className: 'dct-native-disclosure', 'data-open': open || undefined },
    h('button', { className: 'dct-native-toggle', type: 'button', disabled: !expandable,
      'aria-expanded': expandable ? open : undefined, onClick: onToggle }, title),
    (keepContentWhenOpen || !open) && collapsedContent, headerAccessory, open && children)
}
const shared = { Disclosure, icon: null }
const openDisclosure = () => ({ expanded: true, toggle() {} })
const closedDisclosure = () => ({ expanded: false, toggle() {} })
function useNativeDisclosure() {
  const [expanded, setExpanded] = useState(false)
  return { expanded, toggle: () => setExpanded(open => !open) }
}
function render(element) {
  let tree
  act(() => { tree = renderer.create(element) })
  return tree
}

test('all review reasons, bilingual labels and decisions render inside the shared disclosure as selectable text', () => {
  assert.equal(decisionState(opinion), 'pending')
  assert.equal(decisionState({ ...opinion, live: false }), 'unassessed')
  for (const trigger of TRIGGERS) {
    const tree = render(h(AdvisorRecord, { ...shared, useDisclosure: openDisclosure, row: { ...opinion, trigger }, t }))
    assert.equal(tree.root.findAllByType('script').length, 0)
    assert.equal(tree.root.findAllByType('details').length, 0)
    const fields = tree.root.findAllByType('dd').map(field => field.children.join(''))
    assert.equal(fields[0], 'p/model/name')
    assert.ok(fields[1].includes(opinion.reason))
    assert.equal(fields[2], opinion.text)
    assert.equal(tree.root.findByProps({ className: 'dct-advice-time' }).children[0], '1.3 秒')
    const row = tree.root.findByType(Disclosure)
    assert.equal(row.props.expandOnRowClick, true)
    assert.equal(row.props.keepContentWhenOpen, true)
    assert.equal(row.props.open, true)
    act(() => tree.unmount())
  }
  for (const state of ['private', 'pending', 'accepted', 'partial', 'rejected', 'failed', 'timeout', 'unassessed', 'running']) {
    const decided = ['accepted', 'partial', 'rejected'].includes(state)
    const row = { ...opinion, status: decided || state === 'unassessed' ? 'pending' : state,
      live: state !== 'unassessed', decision: decided ? state : null, elapsedMs: 9, assessment: decided ? 'Why' : '' }
    const tree = render(h(AdvisorRecord, { ...shared, useDisclosure: openDisclosure, row, t }))
    assert.equal(tree.root.findByProps({ 'data-state': state }).children[0], t('advisor.state.' + state))
    assert.equal(tree.root.findByProps({ className: 'dct-advice-time' }).children[0], '9 毫秒')
    assert.equal(tree.root.findAllByType('dt').some(node => node.children.includes(t('advisor.field.assessment'))), decided)
    act(() => tree.unmount())
  }
})

test('the collapsed summary keeps a full long model and never invents missing or invalid elapsed time', () => {
  const model = 'a'.repeat(84)
  for (const elapsedMs of [undefined, -1, NaN, 0]) {
    const tree = render(h(AdvisorRecord, { ...shared, useDisclosure: closedDisclosure, row: { ...opinion, model, elapsedMs }, t }))
    assert.deepEqual(tree.root.findByProps({ className: 'dct-advice-model' }).children, [model])
    assert.equal(tree.root.findAllByProps({ className: 'dct-advice-time' }).length, elapsedMs === 0 ? 1 : 0)
    assert.equal(tree.root.findAllByType('dd').length, 0)
    act(() => tree.unmount())
  }
})

test('the supplied disclosure hook owns expansion and records follow the right turn or local session only', () => {
  const journal = createAdvisorJournal()
  journal.add('other', { ...opinion, id: 'other-session', text: 'other-secret' })
  journal.add('here', { ...opinion, trigger: 'manual', turn: undefined })
  let rows = []
  const useProjection = name => { assert.equal(name, 'toolboxAdvisor'); return rows }
  const dock = () => h(AdvisorDock, { ...shared, useDisclosure: useNativeDisclosure, journal, sessionId: 'here', useProjection, t })
  const tree = render(dock())
  assert.equal(tree.root.findAllByType(Disclosure).length, 1)
  assert.doesNotMatch(JSON.stringify(tree.toJSON()), /other-secret/)
  const disclosure = tree.root.findByType(Disclosure)
  assert.equal(disclosure.props.open, false)
  act(() => tree.root.findByProps({ className: 'dct-native-toggle' }).props.onClick())
  assert.equal(tree.root.findByType(Disclosure).props.open, true)
  assert.equal(tree.root.findAllByType('dd').length > 0, true)
  rows = [opinion]
  act(() => tree.update(dock()))
  assert.equal(tree.toJSON(), null)
  assert.deepEqual(journal.read('here'), [])
  rows = [{ ...opinion, live: false }]
  act(() => tree.update(dock()))
  assert.equal(tree.toJSON(), null)
  const tail = id => h(AdvisorFlowRecord, { ...shared, node: { data: { id } }, sessionId: 'here', journal, useProjection, t })
  act(() => tree.update(tail(1)))
  assert.equal(tree.toJSON(), null)
  act(() => tree.update(tail(opinion.id)))
  assert.equal(tree.root.findAllByType(Disclosure).length, 1)
  assert.equal(tree.root.findByProps({ 'data-state': 'unassessed' }).children[0], '未评估')
  act(() => tree.unmount())
})

test('two records with the same trigger each own their summary and scrollable body', () => {
  const rows = ['First advice', 'Second advice'].map((text, id) => ({
    ...opinion, id: String(id), live: false, turn: 2, trigger: 'complex', text,
  }))
  const journal = createAdvisorJournal()
  const tail = pinned => h(React.Fragment, null, rows.map(row => h(AdvisorFlowRecord, {
    ...shared, useDisclosure: openDisclosure, node: { data: { id: row.id } }, key: row.id,
    journal, sessionId: 'here', useProjection: () => [...rows].reverse(), t, pinned,
  })))
  const tree = render(tail(true))
  const cards = tree.root.findAllByProps({ className: 'dct-advice-row' })
  assert.equal(cards.length, 2)
  cards.forEach((card, index) => {
    const body = card.findByProps({ className: 'dct-advice-body' })
    assert.equal(body.props.tabIndex, 0)
    assert.equal(body.props['aria-label'], t('advisor.title'))
    assert.ok(body.findAllByType('dd').some(field => field.children.includes(rows[index].text)))
  })
  const closed = render(h(React.Fragment, null, rows.map(row => h(AdvisorRecord, {
    ...shared, useDisclosure: closedDisclosure, key: row.id, row, t, pinned: false,
  }))))
  assert.equal(closed.root.findAllByProps({ className: 'dct-advice-body' }).length, 0)
  assert.equal(closed.root.findAllByType(Disclosure).length, 2)
  act(() => { closed.unmount(); tree.unmount() })
})

test('native advisor tool rows track projected assessments, preparing state and raw errors', () => {
  const running = { args: { text: key => key === 'reason' ? 'Check the plan' : undefined } }
  const props = { ...shared, useDisclosure: openDisclosure, callId: 'call', t, useProjection: () => [] }
  const preparing = render(h(AdvisorToolView, { ...props, phase: 'preparing', block: running }))
  assert.equal(preparing.root.findByType(Disclosure).props.expandable, false)
  act(() => preparing.unmount())
  const started = render(h(AdvisorToolView, { ...props, phase: 'start', block: running }))
  assert.equal(started.root.findByProps({ 'data-state': 'running' }).children[0], '咨询中')
  assert.equal(started.root.findByType(Disclosure).props.running, true)
  assert.ok(started.root.findAllByType('dd').some(field => field.children.join('').includes('Check the plan')))
  act(() => started.unmount())
  const result = { ...running, kind: 'tool-result', content: [{ type: 'text', text: 'Advice' }], isError: false,
    meta: { advisor: opinion } }
  const assessed = render(h(AdvisorToolView, { ...props, phase: 'result', block: result,
    useProjection: () => [{ ...opinion, callId: 'call', decision: 'accepted', assessment: 'Verified' }] }))
  assert.equal(assessed.root.findByProps({ 'data-state': 'accepted' }).children[0], '已采纳')
  assert.ok(assessed.root.findAllByType('dd').some(field => field.children.includes('Verified')))
  act(() => assessed.unmount())
  const failed = render(h(AdvisorToolView, { ...props, phase: 'result', block: { ...result, meta: undefined,
    isError: true, error: { name: 'Error', code: 'unavailable' }, content: [{ type: 'text', text: 'Raw failure' }] } }))
  assert.equal(failed.root.findByProps({ 'data-state': 'failed' }).children[0], '咨询失败')
  assert.ok(failed.root.findAllByType('dd').some(field => field.children.includes('Raw failure')))
  act(() => failed.unmount())
})

test('manual reviews can be canceled, retried after errors and dismissed without stale messages', async () => {
  const journal = createAdvisorJournal()
  const facade = { notify(level, text) { notices.push({ level, text }) } }
  const runs = [], notices = []
  const controller = createAdvisorController({ journal, t, inputFor: () => facade, review(request, signal) {
    const job = Promise.withResolvers()
    runs.push({ job, request, signal })
    return job.promise
  } })
  const ask = (signal, envelope) => controller.matchEnter({ sessionId: 's' }, '/advisor Q', signal, envelope)
  const tree = render(h(AdvisorDock, { ...shared, sessionId: 's', journal, useProjection: () => undefined, t }))
  await assert.rejects(ask(undefined, { attachments: 1 }), /附件/)
  assert.equal(runs.length, 0)
  await act(async () => { await ask(); await ask() })
  assert.equal(runs.length, 1)
  assert.equal(notices[0].text, t('advisor.running'))
  act(() => tree.root.findByProps({ 'aria-label': '取消咨询' }).props.onClick())
  assert.ok(runs[0].signal.aborted)
  runs[0].job.resolve({ ok: true, value: { text: 'stale answer' } })
  await act(async () => { await ask(); runs[1].job.reject(new Error('PRIVATE_ERROR')) })
  assert.equal(notices.length, 1, 'do not duplicate a visible error card in a separate notice')
  assert.equal(journal.read('s')[0].errorKey, 'advisor.failed')
  assert.equal(journal.read('s').length, 1)
  assert.doesNotMatch(JSON.stringify(journal.read('s')), /PRIVATE_ERROR|stale/)
  assert.equal(controller.getSnapshot('s'), undefined)
  await act(async () => { await ask(); runs[2].job.resolve({ ok: false, error: { code: 'chatToolbox/advisor-timeout' } }) })
  assert.equal(journal.read('s').at(-1).status, 'timeout')
  await act(async () => { await ask(); runs[3].job.resolve({ ok: true, value: { ...opinion, delivered: false } }) })
  assert.equal(journal.read('s').at(-1).status, 'private')
  act(() => tree.root.findAllByProps({ 'aria-label': '关闭记录' }).at(-1).props.onClick())
  assert.equal(journal.read('s').length, 2)
  const parent = new AbortController()
  await act(async () => { await ask(parent.signal); parent.abort() })
  assert.ok(runs[4].signal.aborted)
  await act(async () => { await ask(); controller.dispose() })
  assert.ok(runs[5].signal.aborted)
  assert.equal(controller.getSnapshot('s'), undefined)
  act(() => tree.unmount())
})

test('manual history is bounded in memory and hiding records uses only the original session notice', async () => {
  const journal = createAdvisorJournal()
  for (let i = 0; i < 40; i++) journal.add(String(i), { id: i })
  assert.equal(journal.read('0').length, 0)
  for (let i = 0; i < 10; i++) journal.add('s', { id: i })
  assert.equal(journal.read('s').length, 6)
  journal.clear()
  const notices = []
  const controller = createAdvisorController({ t, journal, showRecords: () => false,
    inputFor: id => ({ notify: (level, text) => notices.push([id, level, text]) }),
    review: async () => ({ ok: true, value: { text: 'answer' } }) })
  await controller.matchEnter({ sessionId: 'here' }, '/advisor test', new AbortController().signal)
  assert.deepEqual(notices.at(-1), ['here', 'info', 'answer'])
  assert.deepEqual(journal.read('here'), [])
  controller.dispose()
})
