/** Browser entry for the isolated Hub check. All data stays on this page. */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { HubPage } from '../../src/hub/page.js'
import { hubEn } from '../../src/hub/locale.js'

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
  skillsOverview: () => ({ skills: [] }),
  skillsSave: ({ skill }) => new Promise(resolve => {
    finish = () => {
      resolve({ ok: false, error: { details: { errors: { name: 'required' } } } })
      return skill.whenToUse
    }
  }),
}
export const rejectSave = () => finish()
export const unmount = () => root.unmount()
root.render(React.createElement(HubPage, { remote, t: key => hubEn[key] ?? key }))
