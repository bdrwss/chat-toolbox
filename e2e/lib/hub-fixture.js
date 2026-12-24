/** Browser entry for the isolated Hub check. All data stays on this page. */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { ADVISOR_RECORD_STYLES, AdvisorRecord } from 'dsh-chat-toolbox/src/advisor/records.js'
import { PersistentStatusDock } from 'dsh-chat-toolbox/src/persistent-status.js'
import { PendingSteeringDock } from 'dsh-chat-toolbox/src/recall/pending-dock.js'
import { commonZh, commonEn, recallZh, recallEn } from 'dsh-chat-toolbox/src/locale/toolbox.js'
import { HubPage } from 'dsh-chat-toolbox/src/hub-surface.js'
import { hubEn } from 'dsh-chat-toolbox/src/hub/locale.js'
import { mountStylesheet } from 'dsh-chat-toolbox/src/styles/stylesheet.js'
import { RetentionSettingsPage, settingsEn, settingsZh } from 'dsh-chat-toolbox/src/settings-page.js'
import { ProfileSettingsPage } from 'dsh-chat-toolbox/src/enhancer/client/settings/page.js'
import { createProfileDraftStore } from 'dsh-chat-toolbox/src/enhancer/client/settings/draft-store.js'
import { en } from 'dsh-chat-toolbox/src/enhancer/client/locale.js'

const removeStyles = mountStylesheet()

function Disclosure({ title, open, expandable, onToggle, collapsedContent, headerAccessory, keepContentWhenOpen, children }) {
  const h = React.createElement
  const keyDown = event => {
    if (!expandable || (event.key !== 'Enter' && event.key !== ' ')) return
    event.preventDefault()
    onToggle()
  }
  return h('div', { 'data-open': open || undefined },
    h('div', { className: 'dct-fixture-disclosure-header' },
      h('div', { className: 'dct-fixture-disclosure-row', 'data-disclosure-row': '', role: expandable ? 'button' : undefined,
        tabIndex: expandable ? 0 : undefined, 'aria-expanded': expandable ? open : undefined,
        onClick: expandable ? onToggle : undefined, onKeyDown: keyDown }, title, (keepContentWhenOpen || !open) && collapsedContent),
      headerAccessory),
    open && children)
}

const root = createRoot(document.body.appendChild(document.createElement('main')))
const base = 'internationalizationaccessibilityandlocalizationreviewassistant'
export const experts = [
  { id: 'build', name: '开发搭档', base, description: '实现与验证', prompt: '复用已有组件。\n验证交互。' },
  { id: 'review', name: 'Contract review', base, description: 'Check contracts', prompt: 'Custom prompt' },
]
export const expertWrites = []
let rejectedId
export function rejectNextExpertSave(id) { rejectedId = id }
const summary = ({ id, name, base, description, prompt }) => ({
  id, name, base, description, promptLength: prompt.length, status: 'registered', presetId: `chat-toolbox-expert-${id}`,
})
let finish
const remote = {
  expertsOverview: () => ({
    available: true, defaultId: 'chat-toolbox-expert-review', presetCount: experts.length + 2,
    presets: [{ id: base }, { id: 'review' }], experts: experts.map(summary),
  }),
  expertsRead: ({ id, kind }) => {
    if (kind === 'preset') return { kind, id, content: 'Host composition' }
    const expert = experts.find(row => row.id === id)
    return { ...summary(expert), kind: 'expert', prompt: expert.prompt }
  },
  expertsSave: ({ expert }) => {
    if (expert.id === rejectedId) {
      rejectedId = undefined
      throw new Error('Fixture write denied')
    }
    const index = experts.findIndex(row => row.id === expert.id)
    expertWrites.push(expert.id)
    if (index < 0) experts.push(expert)
    else experts[index] = expert
    return { expert: summary(expert) }
  },
  expertsRemove: ({ id }) => {
    const index = experts.findIndex(row => row.id === id)
    if (index < 0) throw new Error('Unknown expert')
    experts.splice(index, 1)
    return { removed: true }
  },
  skillsOverview: () => ({ skills: [] }),
  skillsSave: ({ skill }) => new Promise(resolve => {
    finish = () => {
      resolve({ ok: false, error: { details: { errors: { name: 'required' } } } })
      return skill.whenToUse
    }
  }),
}
export const rejectSave = () => finish()
export function unmount() {
  root.unmount()
  removeStyles()
}
const store = value => ({ getSnapshot: () => value, subscribe: () => () => {} })
export const writes = []
let denyWrite = false
export function rejectNextSwitch() { denyWrite = true }
export function settings(prompt, zh = false) {
  let snapshot = { status: 'ready', writable: true, value: {} }
  const listeners = new Set()
  root.render(React.createElement(prompt ? ProfileSettingsPage : RetentionSettingsPage, {
    form: {
      getSnapshot: () => snapshot,
      subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener) },
      mutate(ops) {
        if (ops.some(op => op.op !== 'set' || op.path.length !== 1)) throw Error('Unexpected settings operation')
        if (denyWrite) { denyWrite = false; return false }
        writes.push(ops)
        const value = { ...snapshot.value }
        for (const op of ops) value[op.path[0]] = op.value
        snapshot = { ...snapshot, value }
        for (const listener of listeners) listener()
        return true
      },
    },
    t: key => (prompt ? en : zh ? settingsZh : settingsEn)[key] ?? key,
    draftStore: createProfileDraftStore(), listModels: async () => ({ ok: true, value: { routes: [] } }),
    shortcuts: { catalog: store([{ id: 'prompt-enhancer.enhance', keys: ['Ctrl', '+', 'E'] }]), config: store({ status: 'ready' }) },
  }))
}
export function showTab(tab) {
  root.render(React.createElement(HubPage, { remote, tab, t: key => hubEn[key] ?? key }))
}
showTab('experts')

export function conversation(zh) {
  const h = React.createElement
  const dict = zh ? { ...commonZh, ...recallZh } : { ...commonEn, ...recallEn }
  const t = (key, values = {}) => (dict[key] ?? key).replace(/\{(\w+)\}/g, (_, name) => values[name])
  const model = 'example-advisor-long-model-name-2026-reasoning'
  const row = { model, trigger: 'plan', status: 'accepted', elapsedMs: 12212 }
  const state = { phase: 'running', refreshCount: 0, startedAt: 0, deadline: 86400000 }
  root.render(h('div', { className: 'fixture-chat' },
    h('style', null, ADVISOR_RECORD_STYLES),
    h('style', null, '.dct-fixture-disclosure-header{display:flex;align-items:center;min-width:0}.dct-fixture-disclosure-row{display:flex;align-items:center;flex:1 1 auto;min-width:0;cursor:pointer}.dct-fixture-disclosure-row:focus-visible{outline:2px solid Highlight}'),
    h('section', { className: 'dct-advice', 'data-placement': 'turn' },
      h(AdvisorRecord, { Disclosure, t, row, pinned: true }),
      h(AdvisorRecord, { Disclosure, t, row: { ...row, model: 'LongModel'.repeat(9), trigger: 'manual', status: 'running', cancel() {} } })),
    h(PendingSteeringDock, { t, sessionId: 'fixture', recallStore: store({}), useAccess: () => true,
      useSession: fn => fn({ subagent: null }), useProjection: () => ({ 'next-step': [
        { id: 'item', content: [{ type: 'text', text: '…'.repeat(180) }], source: { kind: 'user' } },
      ] }) }),
    h('input', { 'aria-label': 'Draft' }),
    h(PersistentStatusDock, { t, useProjection: () => state, tickMs: 100, now: () => Date.now() % 86400000 })))
}
