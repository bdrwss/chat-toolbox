import React from 'react'
import { ChevronDownIcon, DownloadIcon, EditIcon, PlayIcon, PlusIcon, PromptLogoIcon, TrashIcon, UploadIcon } from '../icons.js'
import { Styles } from '../styles.js'
import {
  ContextToggle, CustomEditor, DefaultEditor, DocumentLimitSelect, Notice,
  ProfilePreviewPanel, ProfileSummaryCard,
} from './components.js'
import { DOCUMENT_LIMITS, documentCharLimit, isDocumentCharChoice } from '../../documents.js'
import { ruleProfileOptions } from './helpers.js'
import { CONTEXT_PREFERENCES, preferenceEnabled } from './preferences.js'
import { downloadTextFile } from './transfer.js'
import { ShortcutPreference } from './shortcut-controls.js'
import { ChangelogPanel } from './changelog-panel.js'
import { ENHANCE_SHORTCUT_COMMAND_ID } from '../composer/enhance-shortcut.js'
import { RULE_PICKER_SHORTCUT_COMMAND_ID } from '../composer/shortcuts.js'
import { usePreviewRunner } from './use-preview.js'
import { PENDING_PROFILE_VALUE, useProfileEditor } from './use-profile-editor.js'

const h = React.createElement

export { PENDING_PROFILE_VALUE }

/** The Prompt enhancement settings section. */
export function ProfileSettingsPage({ form, navigation, listModels, draftStore, t, preview, shortcuts, changelog }) {
  const {
    snapshot, value, active, profiles, activeProfile, activeBuiltin, activeExists,
    models, loadModels, busy, notice, error,
    detailsOpen, promptOpen, confirmDelete,
    draft, dirty, writable, validation, isCreating,
    addDisabled, addTitle, showModelStatus, showDetailsToggle,
    readOnlyNotice, hasNotices, pendingLabel,
    actions,
  } = useProfileEditor({ form, navigation, draftStore, listModels, t })
  const previewRunner = usePreviewRunner({ preview, t, resetKey: active })

  // Preferences write one field at a time through the same config form.
  const setPreference = (path, enabled) => {
    void actions.write([{ op: 'set', path: [path], value: enabled }], t('contextSaved'), t('saveFailed'))
  }
  const shortcutOn = value?.enhanceShortcutEnabled !== false
  const ruleBadgeVisible = value?.ruleBadgeVisible !== false
  const rulePickerShortcutOn = value?.rulePickerShortcutEnabled !== false
  const documentChars = documentCharLimit(value?.documentMaxChars)
  const documentChoices = isDocumentCharChoice(documentChars)
    ? DOCUMENT_LIMITS.choices
    : [...DOCUMENT_LIMITS.choices, documentChars].sort((left, right) => left - right)

  const importInput = React.useRef(null)
  const onExport = () => {
    const payload = actions.exportProfiles()
    if (payload !== undefined) downloadTextFile(payload.filename, payload.text)
  }
  const onImportFile = event => {
    const input = event.target
    const file = input.files?.[0]
    if (file === undefined) return
    void (async () => {
      try {
        await actions.importProfiles(await file.text())
      } catch {
        actions.reportError(t('importFailed'))
      } finally {
        input.value = ''
      }
    })()
  }

  const body = value === undefined
    ? h('div', { className: 'dsh-pe-loading' },
      snapshot.status === 'unavailable' ? t('unavailable') : t('loading'))
    : h(React.Fragment, null,
      h('div', { className: 'dsh-pe-header' },
        h('div', { className: 'dsh-pe-header-icon' }, h(PromptLogoIcon, { size: 26 })),
        h('div', { className: 'dsh-pe-head' },
          h('h2', null, t('settingsNav')),
          h('p', null, t('settingsDescription')))),
      h('div', { className: 'dsh-pe-panel' },
        h('div', { className: 'dsh-pe-panel-head' },
          h('div', { className: 'dsh-pe-head' },
            h('strong', null, t('profileList')),
            h('p', null, t('profileSummary'))),
          h('div', { className: 'dsh-pe-panel-controls' },
            h('div', { className: 'dsh-pe-select-wrap' },
              h('select', {
                id: 'dsh-pe-profile-select',
                className: 'dsh-pe-profile-select',
                'aria-label': t('profileList'),
                value: isCreating ? PENDING_PROFILE_VALUE : active,
                disabled: busy || !writable,
                onChange: event => { void actions.selectProfile(event.target.value) },
              },
              !activeExists ? h('option', { value: active, disabled: true }, t('invalidActiveOption')) : null,
              ruleProfileOptions(profiles, t).map(option => h('option', {
                key: option.id,
                value: option.id,
                'data-builtin': option.builtin ? 'true' : undefined,
              }, option.name)),
              isCreating ? h('option', { value: PENDING_PROFILE_VALUE }, pendingLabel) : null),
              h('span', { className: 'dsh-pe-select-chevron', 'aria-hidden': true }, h(ChevronDownIcon))),
            h('button', {
              id: 'dsh-pe-export-profiles',
              type: 'button',
              className: 'dsh-pe-icon-btn',
              disabled: busy || profiles.length === 0,
              'aria-label': t('exportProfiles'),
              title: profiles.length === 0 ? t('exportEmpty') : t('exportProfiles'),
              onClick: onExport,
            }, h(DownloadIcon)),
            h('button', {
              id: 'dsh-pe-import-profiles',
              type: 'button',
              className: 'dsh-pe-icon-btn',
              disabled: busy || !writable || isCreating,
              'aria-label': t('importProfiles'),
              title: isCreating ? t('importWhileEditing') : (writable ? t('importProfiles') : t('readOnly')),
              onClick: () => { importInput.current?.click?.() },
            }, h(UploadIcon)),
            h('input', {
              id: 'dsh-pe-import-file',
              type: 'file',
              accept: 'application/json,.json',
              style: { display: 'none' },
              onChange: onImportFile,
              tabIndex: -1,
              'aria-hidden': true,
            }),
            showDetailsToggle ? h('button', {
              type: 'button',
              id: 'dsh-pe-edit-profile',
              className: 'dsh-pe-icon-btn',
              'aria-expanded': detailsOpen,
              'aria-controls': 'dsh-pe-profile-editor',
              'aria-label': detailsOpen ? t('collapseDetails') : t('details'),
              title: detailsOpen ? t('collapseDetails') : t('details'),
              onClick: actions.toggleDetails,
            }, h(EditIcon)) : null,
            !isCreating && activeProfile !== undefined ? h('button', {
              type: 'button',
              className: `dsh-pe-icon-btn dsh-pe-icon-btn-danger${confirmDelete === active ? ' dsh-pe-icon-btn-danger-confirm' : ''}`,
              disabled: busy || !writable || dirty,
              title: dirty ? t('deleteDirtyNote') : (confirmDelete === active ? t('confirmDelete') : t('deleteProfile')),
              'aria-label': confirmDelete === active ? t('confirmDelete') : t('deleteProfile'),
              onClick: () => { void actions.requestDelete() },
            }, h(TrashIcon)) : null,
            h('button', {
              id: 'dsh-pe-add-profile',
              type: 'button',
              className: 'dsh-pe-icon-btn',
              disabled: addDisabled,
              'aria-label': addDisabled ? addTitle : t('addProfile'),
              title: addTitle,
              onClick: () => { actions.addProfile() },
            }, h(PlusIcon)),
            h('button', {
              id: 'dsh-pe-preview-toggle',
              type: 'button',
              className: `dsh-pe-icon-btn${previewRunner.open ? ' dsh-pe-icon-btn-primary' : ''}`,
              disabled: busy || isCreating,
              'aria-expanded': previewRunner.open,
              'aria-controls': 'dsh-pe-preview',
              'aria-label': previewRunner.open ? t('previewClose') : t('previewOpen'),
              title: isCreating ? t('previewWhileEditing') : (previewRunner.open ? t('previewClose') : t('previewOpen')),
              onClick: previewRunner.toggle,
            }, h(PlayIcon)))),
        value !== undefined && value !== null
          ? h('div', { className: 'dsh-pe-preferences' },
            h('div', { className: 'dsh-pe-context-card' },
              h('strong', { className: 'dsh-pe-preferences-title' }, t('contextSourcesTitle')),
              CONTEXT_PREFERENCES.map(preference => h(ContextToggle, {
                key: preference.path,
                inputId: `dsh-pe-${preference.path}`,
                titleId: `dsh-pe-${preference.path}-title`,
                hintId: `dsh-pe-${preference.path}-hint`,
                title: t(preference.titleKey),
                hint: t(preference.hintKey),
                checked: preferenceEnabled(value, preference.source),
                disabled: busy || !writable,
                onChange: enabled => setPreference(preference.path, enabled),
              }))),
              h(DocumentLimitSelect, {
                inputId: 'dsh-pe-document-max-chars',
                label: t('documentMaxCharsTitle'),
                hint: t('documentMaxCharsHint'),
                value: documentChars,
                choices: documentChoices,
                disabled: busy || !writable || !preferenceEnabled(value, 'files'),
                onChange: chars => setPreference('documentMaxChars', chars),
              }),
            h('div', { className: 'dsh-pe-context-card' },
              h(ContextToggle, {
                inputId: 'dsh-pe-rule-badge-visible',
                titleId: 'dsh-pe-rule-badge-visible-title',
                hintId: 'dsh-pe-rule-badge-visible-hint',
                title: t('ruleBadgeVisibleTitle'),
                hint: t('ruleBadgeVisibleHint'),
                checked: ruleBadgeVisible,
                disabled: busy || !writable,
                onChange: visible => {
                  void actions.write([{ op: 'set', path: ['ruleBadgeVisible'], value: visible }], t('allChangesSaved'), t('saveFailed'))
                },
              }),
              h(ShortcutPreference, {
                commandId: ENHANCE_SHORTCUT_COMMAND_ID,
                shortcuts,
                t,
                inputId: 'dsh-pe-enhance-shortcut-enabled',
                titleId: 'dsh-pe-enhance-shortcut-title',
                hintId: 'dsh-pe-enhance-shortcut-hint',
                title: t('enhanceShortcutTitle'),
                hint: t('enhanceShortcutHint'),
                checked: shortcutOn,
                disabled: busy || !writable,
                onChange: enabled => setPreference('enhanceShortcutEnabled', enabled),
              }),
              h(ShortcutPreference, {
                commandId: RULE_PICKER_SHORTCUT_COMMAND_ID,
                shortcuts,
                t,
                inputId: 'dsh-pe-rule-picker-shortcut-enabled',
                titleId: 'dsh-pe-rule-picker-shortcut-title',
                hintId: 'dsh-pe-rule-picker-shortcut-hint',
                title: t('rulePickerShortcutTitle'),
                hint: t('rulePickerShortcutHint'),
                checked: rulePickerShortcutOn,
                disabled: busy || !writable,
                onChange: enabled => setPreference('rulePickerShortcutEnabled', enabled),
              })))
          : null,
        showModelStatus ? h('div', { className: 'dsh-pe-model-status' },
          models.status === 'loading' ? h('span', { className: 'dsh-pe-hint' }, t('modelsLoading')) : null,
          models.status === 'error' ? h(React.Fragment, null,
            h('span', { className: 'dsh-pe-hint dsh-pe-hint-warn' }, t('modelsFailed')),
            h('button', { type: 'button', className: 'dsh-pe-btn', onClick: () => { void loadModels() } }, t('retryModels'))) : null,
          models.status === 'ready' && models.routes.length === 0 ? h('span', { className: 'dsh-pe-hint' }, t('noModelsHint')) : null) : null,
        detailsOpen ? null : h(ProfileSummaryCard, {
          t, profile: activeProfile, activeBuiltin, active, activeExists, isCreating,
          routes: models.routes, modelsStatus: models.status,
        }),
        !isCreating && !activeExists
          ? h('div', { className: 'dsh-pe-editor' },
            h('p', { className: 'dsh-pe-hint dsh-pe-hint-warn' }, t('invalidActiveHint')))
          : !detailsOpen
            ? null
            : isCreating
              ? h(CustomEditor, {
                t, draft, writable, busy, dirty: true, isCreating: true,
                validation: draft === undefined ? null : validation,
                routes: models.routes, modelsStatus: models.status,
                promptOpen,
                onUpdate: actions.updateDraft,
                onSave: () => { void actions.save() },
                onDiscard: actions.discard,
                onCancelCreate: actions.cancelCreate,
                onTogglePrompt: actions.togglePrompt,
              })
              : activeBuiltin !== undefined
                ? h(DefaultEditor, {
                  t,
                  rule: activeBuiltin,
                  promptOpen,
                  setPromptOpen: actions.togglePrompt,
                  onDuplicate: actions.duplicateBuiltin,
                  duplicateDisabled: addDisabled,
                })
                : h(CustomEditor, {
                  t, draft, writable, busy, dirty, isCreating: false,
                  validation: draft === undefined ? null : validation,
                  routes: models.routes, modelsStatus: models.status,
                  promptOpen,
                  onUpdate: actions.updateDraft,
                  onSave: () => { void actions.save() },
                  onDiscard: actions.discard,
                  onCancelCreate: actions.cancelCreate,
                  onTogglePrompt: actions.togglePrompt,
                })),
        previewRunner.open ? h(ProfilePreviewPanel, {
          t,
          sample: previewRunner.sample,
          state: previewRunner.state,
          onChange: previewRunner.setSample,
          onRun: () => { void previewRunner.run() },
          onCancel: previewRunner.cancel,
        }) : null,
      hasNotices ? h('div', { className: 'dsh-pe-notices' },
        !activeExists ? h(Notice, { kind: 'warn' }, t('invalidActive')) : null,
        readOnlyNotice ? h(Notice, { kind: 'warn' }, t('readOnly')) : null,
        error !== undefined ? h(Notice, { kind: 'error' }, error) : null,
        notice !== undefined ? h(Notice, { kind: 'ok' }, notice.text) : null) : null,
      h(ChangelogPanel, { changelog, t }))

  return h('div', { className: 'dsh-pe-settings-page', 'aria-busy': busy },
    h(Styles),
    body)
}
