import React from 'react'
import { iconButton } from '../../../shared/settings-ui.js'
import { TooltipButton } from '../composer/tooltip.js'
import { DEFAULT_PROFILE_ID, findBuiltinRule } from '../../profiles.js'
import { modelRouteValue, parseModelRouteValue, routeLabel, sameRoute } from './helpers.js'
import { CheckIcon, ChevronDownIcon, ChevronIcon, CloseIcon, ErrorIcon, PromptMarkIcon, SpinnerIcon, UndoIcon, WarnIcon } from '../icons.js'

const h = React.createElement

const NOTICE_ICONS = {
  ok: CheckIcon,
  error: ErrorIcon,
  warn: WarnIcon,
}

export function Notice({ kind, children }) {
  if (children === undefined || children === null || children === '') return null
  const Icon = NOTICE_ICONS[kind] ?? null
  return h('div', {
    className: `dsh-pe-notice dsh-pe-notice-${kind}`,
    role: kind === 'error' ? 'alert' : 'status',
  },
  Icon === null ? null : h('span', { className: 'dsh-pe-notice-icon', 'aria-hidden': true }, h(Icon)),
  children)
}

export function Field({ label, htmlFor, wide, hint, children }) {
  return h('div', { className: `dsh-pe-field${wide ? ' dsh-pe-field-wide' : ''}` },
    h('label', { htmlFor }, label),
    children,
    hint === undefined ? null : h('p', { className: 'dsh-pe-hint' }, hint))
}

/** Navigation icon for the settings section list. */
export function SettingsSectionIcon({ size = 16 }) {
  return h(PromptMarkIcon, { size })
}

/**
 * Always-visible summary of the currently selected profile. Each field is one
 * row with its own title (模型名称 / 温度 / 推理档 / 提示词) followed by the
 * value; the prompt value keeps its complete text and original line structure.
 * It reads the persisted profile, so it stays in sync with the profile list and
 * refreshes as soon as a save or profile switch lands. Hidden while the full
 * editor is open, because the editor shows the same fields in editable form.
 */
function ProfileSummaryCard({ t, profile, activeBuiltin, activeExists, isCreating, routes, modelsStatus }) {
  if (isCreating || !activeExists) return null
  const row = (key, label, value, extraClassName) => h('div', {
    className: `dsh-pe-summary-row${extraClassName === undefined ? '' : ` ${extraClassName}`}`,
    'data-line': key,
  },
  h('div', { className: 'dsh-pe-summary-label' }, label),
  h('div', { className: 'dsh-pe-summary-value' }, value))
  if (activeBuiltin !== undefined) {
    return h('div', {
      className: 'dsh-pe-summary',
      'data-summary': activeBuiltin.id === DEFAULT_PROFILE_ID ? 'default' : 'builtin-rule',
    },
    row('model', t('summaryModelLabel'), t('defaultModel')),
    row('temperature', t('temperature'), t('defaultTemperature')),
    row('reasoning', t('reasoning'), t('defaultReasoning')),
    row('prompt', t('prompt'), t(activeBuiltin.summaryPromptKey), 'dsh-pe-summary-prompt'))
  }
  if (profile === undefined) return null
  const currentRoute = routes.find(route => sameRoute(route, profile))
  const modelLabel = currentRoute === undefined ? profile.model : routeLabel(currentRoute)
  const effortLabel = profile.reasoningEffort === ''
    ? t('reasoningDefault')
    : (currentRoute?.reasoningEfforts?.find(effort => effort.id === profile.reasoningEffort)?.name ?? profile.reasoningEffort)
  const modelsPending = modelsStatus !== 'ready'
  const prompt = typeof profile.prompt === 'string' ? profile.prompt : ''
  return h('div', { className: 'dsh-pe-summary', 'data-summary': 'custom' },
    row('model', t('summaryModelLabel'), modelsPending ? '…' : modelLabel),
    row('temperature', t('temperature'), Number.isFinite(profile.temperature) ? String(profile.temperature) : '…'),
    row('reasoning', t('reasoning'), modelsPending ? '…' : effortLabel),
    row('prompt', t('prompt'), prompt.trim() === '' ? t('promptEmptySummary') : prompt, 'dsh-pe-summary-prompt'))
}

function promptDisclosure(t, open, controls, onClick) {
  const label = t(open ? 'hidePrompt' : 'showPrompt')
  return h(TooltipButton, { buttonProps: {
    className: 'dsh-pe-icon-btn', 'aria-expanded': open, 'aria-controls': controls, 'aria-label': label, onClick,
  } }, h(open ? ChevronDownIcon : ChevronIcon), h('span', { className: 'dsh-pe-sr-only' }, label))
}

function BuiltinEditor({ t, rule, promptOpen, setPromptOpen, onDuplicate, duplicateDisabled }) {
  return h('div', { id: 'dsh-pe-profile-editor', className: 'dsh-pe-editor' },
    h('div', { className: 'dsh-pe-readonly' },
      h('div', { className: 'dsh-pe-readonly-item' }, h('span', null, t('model')), h('span', null, t('defaultModel'))),
      h('div', { className: 'dsh-pe-readonly-item' }, h('span', null, t('temperature')), h('span', null, t('defaultTemperature'))),
      h('div', { className: 'dsh-pe-readonly-item' }, h('span', null, t('reasoning')), h('span', null, t('defaultReasoning'))),
      h('div', { className: 'dsh-pe-readonly-item' }, h('span', null, t('prompt')), h('span', null, t(rule.summaryPromptKey)))),
    h('p', { className: 'dsh-pe-hint' }, t(rule.noteKey)),
    h('div', { className: 'dsh-pe-actions' },
      iconButton('copy', t('duplicateBuiltin'), {
        id: 'dsh-pe-duplicate-builtin',
        className: 'dsh-pe-btn',
        disabled: duplicateDisabled,
        title: duplicateDisabled ? t('duplicateBuiltinDisabled') : t('duplicateBuiltinHint'),
        onClick: onDuplicate,
      })),
    h('div', { className: promptOpen ? 'dsh-pe-prompt-box' : undefined },
      h('div', { className: 'dsh-pe-prompt-head' },
        h('strong', null, t('promptConfiguration')),
        promptDisclosure(t, promptOpen, 'dsh-pe-default-prompt', () => { setPromptOpen(value => !value) })),
      promptOpen ? h('div', { className: 'dsh-pe-field dsh-pe-field-wide' },
        h('textarea', {
          id: 'dsh-pe-default-prompt',
          readOnly: true,
          value: rule.prompt,
          'aria-label': t('prompt'),
          spellCheck: false,
        })) : null))
}

/** Backwards-compatible named import for consumers of the former default editor. */
export function DefaultEditor(props) {
  return h(BuiltinEditor, { ...props, rule: props.rule ?? { ...findBuiltinRule(DEFAULT_PROFILE_ID) } })
}

function CustomEditor({
  t, draft, writable, busy, dirty, isCreating, validation, routes, modelsStatus,
  promptOpen, onUpdate, onSave, onDiscard,
  onCancelCreate, onTogglePrompt,
}) {
  if (draft === undefined) return null
  const currentRoute = routes.find(route => sameRoute(route, draft))
  const routeOptions = currentRoute === undefined
    ? [{
      provider: draft.provider, providerName: draft.provider, model: draft.model, name: draft.model,
      reasoningEfforts: [],
    }, ...routes]
    : routes
  const effortOptions = currentRoute?.reasoningEfforts ?? []
  const hasEffort = draft.reasoningEffort === '' || effortOptions.some(effort => effort.id === draft.reasoningEffort)
  const validationFailed = validation !== null && !validation.ok
  const validationMessage = validationFailed ? validation.message : ''
  const nameInvalid = validationMessage === t('nameRequired') || validationMessage === t('nameTaken')
  const modelInvalid = validationMessage === t('modelRequired')
  const promptInvalid = validationMessage === t('promptRequired')
  const temperatureInvalid = validationMessage === t('temperatureInvalid')
  const validationErrorId = 'dsh-pe-validation-error'
  const showSave = isCreating || dirty
  return h('div', { id: 'dsh-pe-profile-editor', className: 'dsh-pe-editor' },
    h('div', { className: 'dsh-pe-fields' },
      h(Field, { label: t('profileName'), htmlFor: 'dsh-pe-profile-name' },
        h('input', {
          id: 'dsh-pe-profile-name', type: 'text', value: draft.name, maxLength: 80,
          disabled: busy || !writable,
          'aria-invalid': nameInvalid ? 'true' : undefined,
          'aria-describedby': nameInvalid ? validationErrorId : undefined,
          onChange: event => { onUpdate({ name: event.target.value }) },
        })),
      h(Field, { label: t('model'), htmlFor: 'dsh-pe-model' },
        h('select', {
          id: 'dsh-pe-model',
          value: modelRouteValue(draft.provider, draft.model),
          disabled: busy || !writable,
          'aria-invalid': modelInvalid ? 'true' : undefined,
          'aria-describedby': modelInvalid ? validationErrorId : undefined,
          onChange: event => {
            const route = parseModelRouteValue(event.target.value)
            if (route === null) return
            const target = routes.find(candidate => sameRoute(candidate, { ...route, name: '' }))
            const effort = target?.reasoningEfforts?.some(item => item.id === draft.reasoningEffort)
              ? draft.reasoningEffort : ''
            onUpdate({ ...route, reasoningEffort: effort })
          },
        }, routeOptions.map(route => h('option', {
          key: modelRouteValue(route.provider, route.model),
          value: modelRouteValue(route.provider, route.model),
        }, routeLabel(route))))),
      h(Field, {
        label: t('temperature'),
        htmlFor: 'dsh-pe-temperature',
        hint: temperatureInvalid ? t('temperatureInvalid') : undefined,
      },
      h('input', {
        id: 'dsh-pe-temperature', type: 'number', min: 0, max: 2, step: 0.1,
        value: String(draft.temperature),
        disabled: busy || !writable,
        'aria-invalid': temperatureInvalid ? 'true' : undefined,
        onChange: event => { onUpdate({ temperature: event.target.value }) },
      })),
      h(Field, {
        label: t('reasoning'),
        htmlFor: 'dsh-pe-reasoning',
        hint: modelsStatus === 'ready' && !hasEffort ? t('reasoningUnsupported') : undefined,
      },
      h('select', {
        id: 'dsh-pe-reasoning',
        value: draft.reasoningEffort,
        disabled: busy || !writable,
        onChange: event => { onUpdate({ reasoningEffort: event.target.value }) },
      },
      h('option', { value: '' }, t('reasoningDefault')),
      draft.reasoningEffort !== '' && !hasEffort
        ? h('option', { value: draft.reasoningEffort }, draft.reasoningEffort)
        : null,
      effortOptions.map(effort => h('option', { key: effort.id, value: effort.id }, effort.name)))),
      h('div', { className: `dsh-pe-field dsh-pe-field-wide${promptOpen ? ' dsh-pe-prompt-box' : ''}` },
        h('div', { className: 'dsh-pe-prompt-head' },
          h('strong', null, t('promptConfiguration')),
          promptDisclosure(t, promptOpen, 'dsh-pe-custom-prompt', onTogglePrompt)),
        promptOpen ? h(React.Fragment, null,
          h('textarea', {
            id: 'dsh-pe-custom-prompt',
            value: draft.prompt,
            maxLength: 65536,
            disabled: busy || !writable,
            'aria-label': t('prompt'),
            'aria-invalid': promptInvalid ? 'true' : undefined,
            'aria-describedby': promptInvalid ? validationErrorId : undefined,
            spellCheck: false,
            onChange: event => { onUpdate({ prompt: event.target.value }) },
          }),
          h('p', { className: 'dsh-pe-char-count' }, `${draft.prompt.length} / 65536`)) : null,
        h('p', { className: 'dsh-pe-hint' }, t('customPromptNote')))),
    validationFailed
      ? h('p', { id: validationErrorId, className: 'dsh-pe-hint dsh-pe-hint-warn', role: 'alert' }, validation.message)
      : null,
    h('div', { className: 'dsh-pe-actions' },
      isCreating
        ? h('span', { className: 'dsh-pe-badge dsh-pe-badge-warn' }, t('unsavedNewBadge'))
        : (dirty
          ? h('span', { className: 'dsh-pe-badge dsh-pe-badge-warn' }, t('unsaved'))
          : h('span', { className: 'dsh-pe-hint dsh-pe-actions-status', role: 'status' }, t('allChangesSaved'))),
      isCreating
        ? h('button', {
          type: 'button',
          className: 'dsh-pe-icon-btn',
          disabled: busy,
          'aria-label': t('cancelCreate'),
          title: t('cancelCreate'),
          onClick: onCancelCreate,
        }, h(CloseIcon))
        : (dirty ? h('button', {
          type: 'button',
          className: 'dsh-pe-icon-btn',
          disabled: busy || !writable,
          'aria-label': t('discard'),
          title: t('discard'),
          onClick: onDiscard,
        }, h(UndoIcon)) : null),
      showSave ? h('button', {
        type: 'button',
        className: 'dsh-pe-icon-btn dsh-pe-icon-btn-primary',
        disabled: busy || !writable || !validation?.ok,
        'aria-label': t('save'),
        title: busy ? t('saving') : t('save'),
        onClick: onSave,
      }, busy ? h(SpinnerIcon) : h(CheckIcon)) : null))
}

/**
 * One title + hint on the left and a pill switch on the right, for the single
 * enhancement toggle the settings page exposes. The native input keeps its
 * id/checked/onChange contract; only its appearance changes.
 */
export function ContextToggle({ inputId, titleId, hintId, title, hint, checked, disabled, onChange }) {
  return h('div', { className: 'dsh-pe-context-toggle' },
    h('div', { className: 'dsh-pe-context-toggle-text' },
      h('label', { id: titleId, htmlFor: inputId, className: 'dsh-pe-context-toggle-title' }, title),
      h('p', { id: hintId, className: 'dsh-pe-hint' }, hint)),
    h('label', { className: 'dsh-pe-switch' },
      h('input', {
        id: inputId,
        type: 'checkbox',
        checked,
        disabled,
        'aria-describedby': hint === undefined ? undefined : hintId,
        onChange: event => onChange(event.target.checked),
      }),
      h('span', { className: 'dsh-pe-switch-track', 'aria-hidden': true })))
}

/** Numeric per-document read cap, kept separate from the on/off switch. */
export function DocumentLimitSelect({ inputId, label, hint, value, choices, disabled, onChange }) {
  const hintId = `${inputId}-hint`
  return h('div', { className: 'dsh-pe-document-limit' },
    h('div', { className: 'dsh-pe-context-toggle-text' },
      h('label', { htmlFor: inputId, className: 'dsh-pe-context-toggle-title' }, label),
      hint === undefined ? null : h('p', { id: hintId, className: 'dsh-pe-hint' }, hint)),
    h('select', {
      id: inputId,
      className: 'dsh-pe-document-limit-select',
      value,
      disabled,
      'aria-describedby': hint === undefined ? undefined : hintId,
      onChange: event => onChange(Number(event.target.value)),
    }, choices.map(choice => h('option', { key: choice, value: choice }, String(choice)))))
}

/**
 * Sandbox for one enhancement with the saved profile. The result is read-only
 * and stays here; nothing is written to the composer and nothing is sent.
 */
function ProfilePreviewPanel({ t, sample, state, onChange, onRun, onCancel }) {
  const running = state.status === 'running'
  return h('div', { id: 'dsh-pe-preview', className: 'dsh-pe-preview' },
    h('div', { className: 'dsh-pe-preview-head' },
      h('strong', null, t('previewTitle')),
      h('p', { className: 'dsh-pe-hint' }, t('previewHint'))),
    h('label', { className: 'dsh-pe-preview-label', htmlFor: 'dsh-pe-preview-input' }, t('previewPlaceholder')),
    h('textarea', {
      id: 'dsh-pe-preview-input',
      className: 'dsh-pe-preview-input',
      rows: 3,
      value: sample,
      placeholder: t('previewPlaceholder'),
      onChange: event => onChange(event.target.value),
    }),
    h('div', { className: 'dsh-pe-preview-actions' },
      iconButton(running ? 'clear' : 'use', t(running ? 'cancel' : 'previewRun'), {
        id: 'dsh-pe-preview-run', className: 'dsh-pe-btn', onClick: running ? onCancel : onRun,
      }),
      state.status === 'error' ? h(Notice, { kind: 'error' }, state.message) : null,
      state.status === 'cancelled' ? h('span', { className: 'dsh-pe-hint' }, t('previewCancelled')) : null),
    state.status === 'done'
      ? h('div', { className: 'dsh-pe-preview-result' },
        h('label', { className: 'dsh-pe-preview-label', htmlFor: 'dsh-pe-preview-output' }, t('previewResult')),
        h('textarea', {
          id: 'dsh-pe-preview-output',
          className: 'dsh-pe-preview-output',
          rows: 6,
          readOnly: true,
          value: state.text,
        }))
      : null)
}

export { CustomEditor, ProfileSummaryCard, ProfilePreviewPanel }
