/** Browser entry for the isolated Hub check. All data stays on this page. */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { HubPage } from 'dsh-chat-toolbox/src/hub-surface.js'
import { hubEn } from 'dsh-chat-toolbox/src/hub/locale.js'
import { mountStylesheet } from 'dsh-chat-toolbox/src/styles/stylesheet.js'
import { mcpSettingsEn } from 'dsh-chat-toolbox/src/mcp/page.js'
import { RetentionSettingsPage, settingsEn } from 'dsh-chat-toolbox/src/settings-page.js'
import { ProfileSettingsPage } from 'dsh-chat-toolbox/src/enhancer/client/settings/page.js'
import { createProfileDraftStore } from 'dsh-chat-toolbox/src/enhancer/client/settings/draft-store.js'
import { en } from 'dsh-chat-toolbox/src/enhancer/client/locale.js'

const removeStyles = mountStylesheet()

const root = createRoot(document.body.appendChild(document.createElement('main')))
const expert = {
  id: 'review', name: 'Contract review', status: 'registered', presetId: 'chat-toolbox-expert-review',
  base: 'internationalizationaccessibilityandlocalizationreviewassistant',
}
let finish
const remote = {
  expertsOverview: () => ({
    available: true, defaultId: expert.presetId, presetCount: 3,
    presets: [{ id: expert.base }, { id: expert.id }], experts: [expert],
  }),
  expertsRead: ({ id, kind }) => kind === 'preset' ? { kind, id, content: 'Host composition' } : { ...expert, kind, prompt: 'Custom prompt' },
  mcpOverview: () => ({
    available: true, writable: true, documentPath: `${expert.base}/mcp.json`,
    servers: ['user', 'inherited'].map(origin => ({
      name: `${origin}-${expert.base}`, source: 'configured', origin, toolNamespace: `mcp__${origin}__`,
      draft: { transport: 'stdio', command: 'local', enabled: true }, status: { state: 'connected', toolCount: 1 },
    })),
  }),
  mcpStatuses: () => ({ servers: [] }),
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
root.render(React.createElement(HubPage, { remote, t: key => hubEn[key] ?? mcpSettingsEn[key] ?? key }))
