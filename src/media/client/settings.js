/**
 * Controlled settings card for image/video generation. It never reads a
 * Profile and never touches localStorage: the host owns persistence and passes
 * the current draft back through `value`. API keys are emit-only patches.
 */
import React from 'react'
import { Notice, SettingsCard, SettingsRow, Switch } from '../../shared/settings-ui.js'
import { settingsDraft } from './model.js'
import { resolveMediaT } from './locale.js'

const h = React.createElement

const IMAGE_PROVIDERS = ['bailian', 'openai', 'fake']
const VIDEO_PROVIDERS = ['bailian', 'openai-videos', 'fake']

function field(value) {
  return value === undefined || value === null ? '' : String(value)
}

function textInput({ id, value, onChange, disabled, placeholder, type = 'text', inputMode }) {
  return h('input', {
    id,
    type,
    className: 'dsh-mr-input dsh-mr-input-text',
    value: field(value),
    disabled,
    placeholder,
    inputMode,
    onChange: event => onChange(event.target.value),
  })
}

function selectInput({ id, value, options, disabled, onChange, t }) {
  const current = field(value)
  const known = options.includes(current)
  return h('select', {
    id,
    className: 'dsh-mr-input dsh-mr-input-text',
    value: current,
    disabled,
    onChange: event => onChange(event.target.value),
  },
  options.map(provider => h('option', {
    key: provider, value: provider,
  }, provider === 'fake' ? `${provider} (${t('media.settings.dev')})` : provider)),
  !known && current ? h('option', { key: current, value: current, disabled: true }, current) : null)
}

function row(title, titleId, controlId, control, hint, hintId) {
  return h(SettingsRow, {
    title,
    titleId,
    controlId,
    control,
    ...(hint === undefined ? {} : { hint, hintId }),
  })
}

/**
 * @param {{
 *   value?: object,
 *   onChange?: (patch: object) => void,
 *   disabled?: boolean,
 *   onSave?: (patch: object) => void,
 *   onTest?: (kind: 'image'|'video') => void,
 *   t?: (key: string) => string,
 *   locale?: string,
 *   status?: string,
 *   error?: string,
 *   saving?: boolean,
 *   resetKey?: string|number,
 * }} props
 */
export function MediaSettingsCard(props) {
  const {
    value, onChange, disabled, onSave, onTest, status, error, saving, resetKey,
  } = props
  const t = resolveMediaT({ t: props.t, locale: props.locale ?? 'zh' }, props.ctx)
  const draft = value && typeof value === 'object' ? value : {}
  const locked = Boolean(disabled || saving)
  const patch = change => {
    if (typeof onChange === 'function') onChange(change)
  }
  const number = key => raw => {
    const parsed = Number(raw)
    patch({ [key]: Number.isFinite(parsed) ? parsed : 0 })
  }
  const secret = (key, id, label) => h('input', {
    // Deliberately uncontrolled with no `value`: a saved key is never echoed.
    key: `${resetKey ?? 'draft'}-${id}`,
    id,
    type: 'password',
    className: 'dsh-mr-input dsh-mr-input-text dsh-media-secret',
    autoComplete: 'new-password',
    placeholder: t('media.settings.apiKeyHint'),
    'aria-label': label,
    disabled: locked,
    onChange: event => patch({ [key]: event.target.value }),
  })

  const imageSection = h(SettingsCard, {
    title: t('media.settings.imageSection'),
    titleId: 'dsh-media-image-title',
    hintId: 'dsh-media-image-hint',
    className: 'dsh-media-settings-card',
  },
  row(t('media.settings.enabled'), 'dsh-media-image-enabled-title', 'dsh-media-image-enabled',
    h(Switch, {
      inputId: 'dsh-media-image-enabled',
      labelledBy: 'dsh-media-image-enabled-title',
      checked: draft.imageEnabled === true,
      disabled: locked,
      onChange: checked => patch({ imageEnabled: checked }),
    })),
  row(t('media.settings.provider'), 'dsh-media-image-provider-title', 'dsh-media-image-provider',
    selectInput({
      id: 'dsh-media-image-provider',
      value: draft.imageProvider,
      options: IMAGE_PROVIDERS,
      disabled: locked,
      t,
      onChange: next => patch({ imageProvider: next }),
    })),
  row(t('media.settings.model'), 'dsh-media-image-model-title', 'dsh-media-image-model',
    textInput({
      id: 'dsh-media-image-model', value: draft.imageModel, disabled: locked,
      onChange: next => patch({ imageModel: next }),
    })),
  row(t('media.settings.baseUrl'), 'dsh-media-image-base-title', 'dsh-media-image-base',
    textInput({
      id: 'dsh-media-image-base', value: draft.imageBaseUrl, disabled: locked,
      placeholder: 'https://', onChange: next => patch({ imageBaseUrl: next }),
    })),
  row(t('media.settings.apiKey'), 'dsh-media-image-key-title', 'dsh-media-image-key',
    secret('imageApiKey', 'dsh-media-image-key', t('media.settings.apiKey')),
    t('media.settings.apiKeyHint'), 'dsh-media-image-key-hint'),
  row(t('media.settings.size'), 'dsh-media-image-size-title', 'dsh-media-image-size',
    textInput({
      id: 'dsh-media-image-size', value: draft.imageSize, disabled: locked,
      onChange: next => patch({ imageSize: next }),
    })),
  row(t('media.settings.count'), 'dsh-media-image-count-title', 'dsh-media-image-count',
    textInput({
      id: 'dsh-media-image-count', value: draft.imageCount, type: 'number', inputMode: 'numeric', disabled: locked,
      onChange: number('imageCount'),
    })))

  const videoSection = h(SettingsCard, {
    title: t('media.settings.videoSection'),
    titleId: 'dsh-media-video-title',
    className: 'dsh-media-settings-card',
  },
  row(t('media.settings.enabled'), 'dsh-media-video-enabled-title', 'dsh-media-video-enabled',
    h(Switch, {
      inputId: 'dsh-media-video-enabled',
      labelledBy: 'dsh-media-video-enabled-title',
      checked: draft.videoEnabled === true,
      disabled: locked,
      onChange: checked => patch({ videoEnabled: checked }),
    })),
  row(t('media.settings.provider'), 'dsh-media-video-provider-title', 'dsh-media-video-provider',
    selectInput({
      id: 'dsh-media-video-provider',
      value: draft.videoProvider,
      options: VIDEO_PROVIDERS,
      disabled: locked,
      t,
      onChange: next => patch({ videoProvider: next }),
    })),
  row(t('media.settings.model'), 'dsh-media-video-model-title', 'dsh-media-video-model',
    textInput({
      id: 'dsh-media-video-model', value: draft.videoModel, disabled: locked,
      onChange: next => patch({ videoModel: next }),
    })),
  row(t('media.settings.baseUrl'), 'dsh-media-video-base-title', 'dsh-media-video-base',
    textInput({
      id: 'dsh-media-video-base', value: draft.videoBaseUrl, disabled: locked,
      placeholder: 'https://', onChange: next => patch({ videoBaseUrl: next }),
    })),
  row(t('media.settings.apiKey'), 'dsh-media-video-key-title', 'dsh-media-video-key',
    secret('videoApiKey', 'dsh-media-video-key', t('media.settings.apiKey')),
    t('media.settings.apiKeyHint'), 'dsh-media-video-key-hint'),
  row(t('media.settings.resolution'), 'dsh-media-video-resolution-title', 'dsh-media-video-resolution',
    textInput({
      id: 'dsh-media-video-resolution', value: draft.videoResolution, disabled: locked,
      onChange: next => patch({ videoResolution: next }),
    })),
  row(t('media.settings.ratio'), 'dsh-media-video-ratio-title', 'dsh-media-video-ratio',
    textInput({
      id: 'dsh-media-video-ratio', value: draft.videoRatio, disabled: locked,
      onChange: next => patch({ videoRatio: next }),
    })),
  row(t('media.settings.duration'), 'dsh-media-video-duration-title', 'dsh-media-video-duration',
    textInput({
      id: 'dsh-media-video-duration', value: draft.videoDuration, type: 'number', inputMode: 'numeric', disabled: locked,
      onChange: number('videoDuration'),
    })))

  const outputSection = h(SettingsCard, {
    title: t('media.settings.outputDir'),
    titleId: 'dsh-media-output-title',
    className: 'dsh-media-settings-card',
  }, row(t('media.settings.outputDir'), 'dsh-media-output-row-title', 'dsh-media-output',
    textInput({
      id: 'dsh-media-output', value: draft.mediaOutputDir, disabled: locked,
      onChange: next => patch({ mediaOutputDir: next }),
    })))

  const actions = h('div', { className: 'dsh-mr-card-actions' },
    h('div', { className: 'dsh-mr-card-buttons' },
      typeof onTest === 'function'
        ? h('button', {
          type: 'button', className: 'dsh-mr-btn', disabled: locked,
          onClick: () => onTest('image'),
        }, t('media.settings.test'))
        : null,
      typeof onTest === 'function'
        ? h('button', {
          type: 'button', className: 'dsh-mr-btn', disabled: locked,
          onClick: () => onTest('video'),
        }, t('media.settings.test'))
        : null,
      h('button', {
        type: 'button',
        className: 'dsh-mr-btn dsh-mr-btn-primary',
        disabled: locked,
        onClick: () => { if (typeof onSave === 'function') onSave(settingsDraft(draft)) },
      }, saving ? t('media.settings.saving') : t('media.settings.save'))),
    status ? h('span', { className: 'dsh-mr-footer-status' }, status) : null)

  return h('div', { className: 'dsh-media-settings', 'data-media-settings': '' },
    h('p', { className: 'dsh-mr-details-text' }, t('media.settings.hint')),
    imageSection,
    videoSection,
    outputSection,
    actions,
    error ? h(Notice, { kind: 'error' }, error) : null)
}
