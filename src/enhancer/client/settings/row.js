import React, { useState } from 'react'
import { SettingHint } from '../../../shared/settings-ui.js'
import { ChevronIcon } from '../icons.js'
import { Notice } from './components.js'
import { activeProfileName } from './helpers.js'
import { useConfig } from './hooks.js'

const h = React.createElement

/** One General-settings row for the prompt-enhancement page. */
export function PromptSettingsRow({ form, openPage, t }) {
  const snapshot = useConfig(form)
  const [failed, setFailed] = useState(null)
  const onFailure = error => setFailed(error?.code === 'foreign-shell' ? 'foreignShell' : 'openFailed')
  const current = snapshot.value === undefined ? t('loading') : activeProfileName(snapshot.value, t)
  return h('div', { className: 'dsh-pe-settings-row' },
    h('div', { className: 'dsh-mr-entry' },
    h('button', {
      type: 'button',
      className: 'dsh-pe-settings-link',
      onClick: () => {
        setFailed(null)
        try {
          const opened = openPage()
          if (opened && typeof opened.catch === 'function') opened.catch(onFailure)
        } catch (error) { onFailure(error) }
      },
    },
    h('span', { className: 'dsh-pe-settings-title' }, t('settingsRow'))),
    h(SettingHint, { text: t('settingsRowDescription') }),
    h('span', { className: 'dsh-pe-settings-value' },
      h('span', null, `${t('currentProfile')}: `, h('span', { className: 'dsh-pe-settings-value-name' }, current)),
      h(ChevronIcon))),
    failed ? h(Notice, { kind: 'error' }, t(failed)) : null)
}
