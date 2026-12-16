/** Browser entry for the isolated Hub check. All data stays on this page. */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { HubPage } from 'dsh-chat-toolbox/src/hub-surface.js'
import { hubEn } from 'dsh-chat-toolbox/src/hub/locale.js'
import { mountStylesheet } from 'dsh-chat-toolbox/src/styles/stylesheet.js'
import { RetentionSettingsPage, settingsEn } from 'dsh-chat-toolbox/src/settings-page.js'
import { ProfileSettingsPage } from 'dsh-chat-toolbox/src/enhancer/client/settings/page.js'
import { createProfileDraftStore } from 'dsh-chat-toolbox/src/enhancer/client/settings/draft-store.js'
import { en } from 'dsh-chat-toolbox/src/enhancer/client/locale.js'

const removeStyles = mountStylesheet()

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
export function settings(prompt) {
  root.render(React.createElement(prompt ? ProfileSettingsPage : RetentionSettingsPage, {
    form: {
      ...store({ status: 'ready', writable: true, value: {} }),
      mutate(ops) { writes.push(ops); return true },
    },
    t: key => (prompt ? en : settingsEn)[key] ?? key,
    draftStore: createProfileDraftStore(), listModels: async () => ({ ok: true, value: { routes: [] } }),
    shortcuts: { catalog: store([{ id: 'prompt-enhancer.enhance', keys: ['Ctrl', '+', 'E'] }]), config: store({ status: 'ready' }) },
  }))
}
export function showTab(tab) {
  root.render(React.createElement(HubPage, { remote, tab, t: key => hubEn[key] ?? key }))
}
showTab('experts')
