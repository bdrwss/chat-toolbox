/**
 * 专家 tab: the Host's own presets (read-only) beside the plugin's experts.
 *
 * A Host preset is listed, opened as the YAML it composes, and used to start a
 * session. A plugin expert can also be created, edited, and deleted; it is
 * registered as a real preset, so 「使用」 behaves exactly like a Host preset.
 *
 * Details, the editor, and the delete confirmation open as dialogs over the
 * list: nothing is inserted into the page, so the cards keep their place.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CopyButton } from '../client/copy-button.js'
import { ConfirmDialog, Modal } from '../client/dialog.js'
import { Notice, SkeletonLines, Spinner } from '../client/settings-ui.js'
import { ToastViewport, useToasts } from '../client/toast.js'
import { ExpertIcon, PresetIcon } from './icons.js'
import { callHubRemote } from './remote-call.js'

const h = React.createElement

/** What the Host accepts per field; a test keeps it equal to the store's own limits. */
export const EXPERT_FIELD_LIMITS = Object.freeze({ id: 48, name: 60, description: 200, prompt: 8000 })

/** Field errors the Host answers with, mapped to their copy. */
const FIELD_ERROR_KEYS = Object.freeze({
  'id.required': 'hubExpertErrorIdRequired',
  'id.pattern': 'hubExpertErrorIdPattern',
  'name.required': 'hubExpertErrorNameRequired',
  'name.too-long': 'hubExpertErrorNameTooLong',
  'description.too-long': 'hubExpertErrorDescriptionTooLong',
  'base.required': 'hubExpertErrorBaseRequired',
  'prompt.required': 'hubExpertErrorPromptRequired',
  'prompt.too-long': 'hubExpertErrorPromptTooLong',
})

const STATUS_KEYS = Object.freeze({
  registered: 'hubExpertsStatusRegistered',
  broken: 'hubExpertsStatusBroken',
  unregistered: 'hubExpertsStatusUnregistered',
  pending: 'hubExpertsStatusPending',
})

/**
 * DSH ships these four presets without display metadata; its own UI translates
 * the ids. Use the same copy, but only for an unnamed row: a declaration that
 * publishes its own name and description is user-authored and must stay as-is.
 */
const BUILTIN_PRESET_COPY = Object.freeze({
  standard: { name: 'hubPresetStandardName', description: 'hubPresetStandardDescription' },
  ptc: { name: 'hubPresetPtcName', description: 'hubPresetPtcDescription' },
  minimal: { name: 'hubPresetMinimalName', description: 'hubPresetMinimalDescription' },
  cordis: { name: 'hubPresetCordisName', description: 'hubPresetCordisDescription' },
})

function presetDisplay(item, t) {
  const keys = item?.name === undefined ? BUILTIN_PRESET_COPY[item.id] : undefined
  if (keys !== undefined) {
    return { name: t(keys.name), description: t(keys.description) }
  }
  return {
    name: item?.name ?? item?.id ?? '',
    ...(item?.description === undefined ? {} : { description: item.description }),
  }
}

function statusClass(status) {
  if (status === 'registered') return 'dsh-ct-hub-badge'
  return status === 'pending' ? 'dsh-ct-hub-badge dsh-ct-hub-badge-warn' : 'dsh-ct-hub-badge dsh-ct-hub-badge-error'
}

function emptyEditor(base) {
  return {
    mode: 'create',
    id: '',
    name: '',
    description: '',
    base,
    prompt: '',
    errors: {},
    hostError: undefined,
    saving: false,
  }
}

/**
 * @param {{ remote: object, t: (key: string, params?: object) => string, startSession?: (presetId: string) => void, toasts?: object }} props
 */
export function ExpertsTab({ remote, t, startSession, toasts: shared }) {
  const [overview, setOverview] = useState(undefined)
  const [error, setError] = useState(undefined)
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [detail, setDetail] = useState(null)
  const [editor, setEditor] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [removing, setRemoving] = useState(false)
  // The hub owns one toast list for all tabs; a tab mounted on its own keeps its own.
  const own = useToasts()
  const { toasts, push, dismiss } = shared ?? own
  const disposed = useRef(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const value = await callHubRemote(remote, 'expertsOverview')
      if (disposed.current) return
      setOverview(value)
      setError(undefined)
    } catch (failure) {
      if (disposed.current) return
      setError(String(failure?.message ?? failure))
    } finally {
      if (!disposed.current) setLoading(false)
    }
  }, [remote])

  useEffect(() => {
    disposed.current = false
    void load()
    return () => { disposed.current = true }
  }, [load])

  const matches = useCallback((item) => {
    const needle = query.trim().toLowerCase()
    if (needle === '') return true
    return [item.id, presetDisplay(item, t).name, presetDisplay(item, t).description].some(value =>
      typeof value === 'string' && value.toLowerCase().includes(needle))
  }, [query, t])
  const experts = useMemo(() => (overview?.experts ?? []).filter(matches), [overview, matches])
  const presets = useMemo(() => (overview?.presets ?? []).filter(matches), [overview, matches])

  const openDetail = useCallback(async (id) => {
    setDetail({ id, loading: true })
    try {
      const value = await callHubRemote(remote, 'expertsRead', { id })
      if (disposed.current) return
      setDetail({ id, loading: false, value })
    } catch (failure) {
      if (disposed.current) return
      setDetail({ id, loading: false, error: String(failure?.message ?? failure) })
    }
  }, [remote])

  const openEdit = useCallback(async (id) => {
    setEditor({ ...emptyEditor(''), mode: 'edit', id, loading: true })
    try {
      const value = await callHubRemote(remote, 'expertsRead', { id })
      if (disposed.current) return
      setEditor({
        mode: 'edit',
        id: value.id,
        name: value.name ?? '',
        description: value.description ?? '',
        base: value.base ?? '',
        prompt: value.prompt ?? '',
        errors: {},
        hostError: undefined,
        saving: false,
      })
    } catch (failure) {
      if (disposed.current) return
      setEditor(null)
      push('error', `${t('hubExpertsLoadFailed')}: ${String(failure?.message ?? failure)}`)
    }
  }, [push, remote, t])

  const save = useCallback(async () => {
    if (editor === null || editor.loading === true) return
    setEditor(current => ({ ...current, saving: true, errors: {}, hostError: undefined }))
    try {
      await callHubRemote(remote, 'expertsSave', {
        expert: {
          id: editor.id,
          name: editor.name,
          description: editor.description,
          base: editor.base,
          prompt: editor.prompt,
        },
      })
      if (disposed.current) return
      setEditor(null)
      push('ok', t('hubExpertsSaved'))
      await load()
    } catch (failure) {
      if (disposed.current) return
      const errors = failure?.details?.errors
      if (errors !== null && typeof errors === 'object') {
        setEditor(current => ({ ...current, saving: false, errors }))
      } else {
        const text = String(failure?.code ?? '').endsWith('expert-base-unknown')
          ? t('hubExpertErrorBaseUnknown')
          : String(failure?.message ?? failure)
        setEditor(current => ({ ...current, saving: false, hostError: text }))
      }
    }
  }, [editor, load, push, remote, t])

  const remove = useCallback(async (id) => {
    setRemoving(true)
    try {
      await callHubRemote(remote, 'expertsRemove', { id })
      if (disposed.current) return
      setConfirm(null)
      push('ok', t('hubExpertsRemoved'))
      setDetail(current => (current?.id === id ? null : current))
      await load()
    } catch (failure) {
      if (disposed.current) return
      push('error', `${t('hubExpertsRemoveFailed')}: ${String(failure?.message ?? failure)}`)
    } finally {
      if (!disposed.current) setRemoving(false)
    }
  }, [load, push, remote, t])

  const use = useCallback((presetId) => {
    if (typeof startSession !== 'function') {
      push('error', t('hubExpertsStartFailed'))
      return
    }
    try {
      startSession(presetId)
    } catch (failure) {
      push('error', `${t('hubExpertsStartFailed')}: ${String(failure?.message ?? failure)}`)
    }
  }, [push, startSession, t])

  const fieldError = (field) => {
    const code = editor?.errors?.[field]
    if (typeof code !== 'string') return undefined
    const key = FIELD_ERROR_KEYS[`${field}.${code}`]
    return key === undefined ? code : t(key)
  }

  const renderSection = (title, count, cards, emptyText, action) => {
    // A list that exists but shows nothing after a search says so, instead of
    // leaving a count of zero under an empty grid.
    const blank = cards.length === 0
      ? emptyText ?? (query.trim() === '' ? undefined : t('hubExpertsNoMatch'))
      : undefined
    return h('section', { className: 'dsh-ct-hub-section' },
      h('div', { className: 'dsh-ct-hub-section-head' },
        h('h3', { className: 'dsh-ct-hub-section-title' }, title),
        h('span', { className: 'dsh-ct-hub-section-count' }, String(count))),
      blank === undefined
        ? h('div', { className: 'dsh-ct-hub-grid' }, cards)
        : h('div', { className: 'dsh-ct-hub-empty' },
          h('p', { className: 'dsh-ct-hub-status' }, blank),
          action === undefined ? null : action))
  }

  const renderExpert = (item) => h('article', { key: item.id, className: 'dsh-ct-hub-item dsh-ct-card' },
    h('div', { className: 'dsh-ct-hub-item-head' },
      h('span', { className: 'dsh-ct-hub-avatar dsh-ct-hub-avatar-expert', 'aria-hidden': true }, h(ExpertIcon)),
      h('div', { className: 'dsh-ct-hub-item-text' },
        h('h4', { className: 'dsh-ct-hub-item-name' }, item.name),
        h('span', { className: 'dsh-ct-hub-item-id' }, item.presetId))),
    h('div', { className: 'dsh-ct-hub-badges' },
      h('span', { className: 'dsh-ct-hub-badge' }, `${t('hubExpertsBase')}: ${item.base}`),
      h('span', { className: statusClass(item.status) }, t(STATUS_KEYS[item.status] ?? 'hubExpertsStatusPending'))),
    item.description === undefined ? null : h('p', { className: 'dsh-ct-hub-item-desc' }, item.description),
    item.detail === undefined ? null : h('p', { className: 'dsh-ct-hub-item-desc' }, item.detail),
    h('div', { className: 'dsh-ct-hub-item-actions' },
      h('button', {
        type: 'button',
        className: 'dsh-mr-btn dsh-ct-hub-btn-use dsh-ct-hub-btn-sm',
        disabled: item.status !== 'registered',
        onClick: () => { use(item.presetId) },
      }, t('hubExpertsUse')),
      h('button', {
        type: 'button',
        className: 'dsh-mr-btn dsh-ct-hub-btn-sm',
        onClick: () => { void openDetail(item.id) },
      }, t('hubExpertsDetail')),
      h('button', {
        type: 'button',
        className: 'dsh-mr-btn dsh-ct-hub-btn-sm',
        onClick: () => { void openEdit(item.id) },
      }, t('hubExpertsEdit')),
      h('button', {
        type: 'button',
        className: 'dsh-mr-btn dsh-ct-hub-btn-sm',
        onClick: () => { setConfirm(item.id) },
      }, t('hubExpertsRemove'))))

  const renderPreset = (item) => {
    const display = presetDisplay(item, t)
    return h('article', { key: item.id, className: 'dsh-ct-hub-item dsh-ct-card' },
      h('div', { className: 'dsh-ct-hub-item-head' },
        h('span', { className: 'dsh-ct-hub-avatar', 'aria-hidden': true }, h(PresetIcon)),
        h('div', { className: 'dsh-ct-hub-item-text' },
          h('h4', { className: 'dsh-ct-hub-item-name' }, display.name),
          h('span', { className: 'dsh-ct-hub-item-id' }, item.id))),
      h('div', { className: 'dsh-ct-hub-badges' },
        item.isDefault ? h('span', { className: 'dsh-ct-hub-badge' }, t('hubExpertsDefault')) : null,
        item.broken === undefined ? null : h('span', { className: 'dsh-ct-hub-badge dsh-ct-hub-badge-error' }, t('hubExpertsBroken'))),
      display.description === undefined ? null : h('p', { className: 'dsh-ct-hub-item-desc' }, display.description),
      item.broken === undefined ? null : h('p', { className: 'dsh-ct-hub-item-desc' }, item.broken),
      h('div', { className: 'dsh-ct-hub-item-actions' },
        h('button', {
          type: 'button',
          className: 'dsh-mr-btn dsh-ct-hub-btn-use dsh-ct-hub-btn-sm',
          disabled: item.broken !== undefined,
          onClick: () => { use(item.id) },
        }, t('hubExpertsUse')),
        h('button', {
          type: 'button',
          className: 'dsh-mr-btn dsh-ct-hub-btn-sm',
          onClick: () => { void openDetail(item.id) },
        }, t('hubExpertsDetail'))))
  }

  const renderDetail = () => {
    const value = detail.value
    const display = value?.kind === 'preset' ? presetDisplay(value, t) : {
      name: value?.name ?? detail.id,
      ...(value?.description === undefined ? {} : { description: value.description }),
    }
    const content = value === undefined ? undefined : (value.kind === 'preset' ? value.content : value.prompt)
    const base = value?.kind === 'expert' ? (overview?.presets ?? []).find(item => item.id === value.base) : undefined
    return h(Modal, {
      title: display.name,
      titleId: 'dsh-ct-hub-expert-detail-title',
      closeLabel: t('hubCloseDialog'),
      onClose: () => { setDetail(null) },
      footer: h(React.Fragment, null,
        typeof content === 'string' && content !== ''
          ? h(CopyButton, {
            text: content,
            label: t('hubCopy'),
            copiedLabel: t('hubCopied'),
            className: 'dsh-mr-btn dsh-ct-dialog-foot-start',
            onError: () => { push('error', t('hubCopyFailed')) },
          })
          : null,
        h('button', {
          type: 'button',
          className: 'dsh-mr-btn',
          onClick: () => { setDetail(null) },
        }, t('hubExpertsClose'))),
    },
    detail.loading === true ? h('p', { className: 'dsh-ct-hub-status' }, t('hubLoading')) : null,
    detail.error !== undefined
      ? h(Notice, { kind: 'error' }, `${t('hubExpertsLoadFailed')}: ${detail.error}`)
      : null,
    value === undefined ? null : h(React.Fragment, null,
      h('p', { className: 'dsh-ct-hub-item-id' }, value.kind === 'preset' ? value.id : value.presetId),
      value.kind === 'expert'
        ? h('div', { className: 'dsh-ct-hub-badges' },
          h('span', { className: 'dsh-ct-hub-badge' },
            `${t('hubExpertsBase')}: ${base === undefined ? value.base : presetDisplay(base, t).name}`),
          h('span', { className: statusClass(value.status) }, t(STATUS_KEYS[value.status] ?? 'hubExpertsStatusPending')),
          h('span', { className: 'dsh-ct-hub-badge' },
            t('hubExpertsPromptLength', { count: typeof value.prompt === 'string' ? value.prompt.length : value.promptLength ?? 0 })))
        : null,
      display.description === undefined
        ? null
        : h('p', { className: 'dsh-ct-hub-item-desc dsh-ct-hub-detail-desc' }, display.description),
      value.broken === undefined ? null : h(Notice, { kind: 'error' }, value.broken),
      h('pre', { className: 'dsh-ct-hub-code' }, content || t('hubExpertsNoContent'))))
  }

  const renderEditor = () => {
    const update = patch => setEditor(current => ({ ...current, ...patch }))
    const control = (field, label, input, hint) => {
      const limit = EXPERT_FIELD_LIMITS[field]
      const length = typeof editor[field] === 'string' ? editor[field].length : 0
      return h('div', { className: 'dsh-ct-hub-field' },
        h('div', { className: 'dsh-ct-hub-field-head' },
          h('label', { htmlFor: `dsh-ct-hub-expert-${field}` }, label),
          limit === undefined
            ? null
            : h('span', { className: `dsh-ct-hub-count${length > limit ? ' dsh-ct-hub-count-over' : ''}` }, `${length} / ${limit}`)),
        input,
        hint === undefined ? null : h('p', { className: 'dsh-ct-hub-field-hint' }, hint),
        fieldError(field) === undefined ? null : h('p', { className: 'dsh-ct-hub-field-error', role: 'alert' }, fieldError(field)))
    }
    const reading = editor.loading === true
    return h(Modal, {
      title: editor.mode === 'create' ? t('hubExpertsNew') : t('hubExpertsEdit'),
      titleId: 'dsh-ct-hub-expert-form-title',
      closeLabel: t('hubCloseDialog'),
      busy: editor.saving === true,
      onClose: () => { setEditor(null) },
      footer: reading ? undefined : h(React.Fragment, null,
        h('button', {
          type: 'button',
          className: 'dsh-mr-btn',
          disabled: editor.saving,
          onClick: () => { setEditor(null) },
        }, t('hubExpertsCancel')),
        h('button', {
          type: 'button',
          className: 'dsh-mr-btn dsh-mr-btn-primary',
          disabled: editor.saving,
          onClick: () => { void save() },
        }, editor.saving ? t('hubExpertsSaving') : t('hubExpertsSave'))),
    },
    reading ? h('p', { className: 'dsh-ct-hub-status' }, t('hubLoading')) : h(React.Fragment, null,
      control('id', t('hubExpertsFieldId'), h('input', {
        id: 'dsh-ct-hub-expert-id',
        type: 'text',
        value: editor.id,
        disabled: editor.mode === 'edit',
        onChange: event => update({ id: event.target.value }),
      }), t('hubExpertsFieldIdHint')),
      control('name', t('hubExpertsFieldName'), h('input', {
        id: 'dsh-ct-hub-expert-name',
        type: 'text',
        value: editor.name,
        onChange: event => update({ name: event.target.value }),
      })),
      control('description', t('hubExpertsFieldDescription'), h('input', {
        id: 'dsh-ct-hub-expert-description',
        type: 'text',
        value: editor.description,
        onChange: event => update({ description: event.target.value }),
      })),
      control('base', t('hubExpertsFieldBase'), h('select', {
        id: 'dsh-ct-hub-expert-base',
        value: editor.base,
        onChange: event => update({ base: event.target.value }),
      },
      h('option', { value: '' }, ''),
      (overview?.presets ?? []).map(preset => h('option', { key: preset.id, value: preset.id },
        `${presetDisplay(preset, t).name}（${preset.id}）`)))),
      control('prompt', t('hubExpertsPrompt'), h('textarea', {
        id: 'dsh-ct-hub-expert-prompt',
        value: editor.prompt,
        onChange: event => update({ prompt: event.target.value }),
      }), t('hubExpertsPromptHint')),
      editor.hostError === undefined ? null : h(Notice, { kind: 'error' }, editor.hostError)))
  }

  const confirmTarget = confirm === null
    ? undefined
    : (overview?.experts ?? []).find(item => item.id === confirm)

  return h('div', { className: 'dsh-ct-hub-tab' },
    h('div', { className: 'dsh-ct-hub-toolbar' },
      h('input', {
        className: 'dsh-ct-hub-search',
        type: 'search',
        value: query,
        placeholder: t('hubExpertsSearch'),
        'aria-label': t('hubExpertsSearch'),
        onChange: event => setQuery(event.target.value),
      }),
      query === '' ? null : h('button', {
        type: 'button',
        className: 'dsh-mr-btn dsh-ct-hub-btn-sm',
        onClick: () => { setQuery('') },
      }, t('hubSearchClear')),
      h('button', {
        type: 'button',
        className: 'dsh-mr-btn dsh-mr-btn-primary',
        disabled: overview?.available !== true,
        onClick: () => { setEditor(emptyEditor(overview?.defaultId ?? overview?.presets?.[0]?.id ?? '')) },
      }, t('hubExpertsNew')),
      h('button', {
        type: 'button',
        className: 'dsh-mr-btn',
        disabled: loading,
        onClick: () => { void load() },
      }, loading ? h(React.Fragment, null, h(Spinner), t('hubRefreshing')) : t('hubRefresh'))),
    error === undefined ? null : h(Notice, { kind: 'error' }, `${t('hubExpertsLoadFailed')}: ${error}`),
    overview === undefined
      ? (loading
        ? h(React.Fragment, null,
          h('p', { className: 'dsh-ct-hub-status', role: 'status' }, t('hubLoading')),
          h('div', { className: 'dsh-ct-hub-grid', 'aria-hidden': true },
            [0, 1, 2, 3, 4, 5].map(index => h('div', { key: index, className: 'dsh-ct-hub-item dsh-ct-skeleton' },
              h(SkeletonLines)))))
        : null)
      : h(React.Fragment, null,
        overview.available ? null : h(Notice, { kind: 'warn' }, t('hubExpertsUnavailable')),
        renderSection(t('hubExpertsMine'), experts.length, experts.map(renderExpert),
          overview.experts.length === 0 ? t('hubExpertsEmptyMine') : undefined,
          overview.experts.length === 0
            ? h('button', {
              type: 'button',
              className: 'dsh-mr-btn',
              disabled: overview.available !== true,
              onClick: () => { setEditor(emptyEditor(overview.defaultId ?? overview.presets?.[0]?.id ?? '')) },
            }, t('hubExpertsNew'))
            : undefined),
        renderSection(t('hubExpertsHost'), presets.length, presets.map(renderPreset),
          overview.presets.length === 0 ? t('hubExpertsEmptyHost') : undefined)),
    detail === null ? null : renderDetail(),
    editor === null ? null : renderEditor(),
    confirm === null ? null : h(ConfirmDialog, {
      title: t('hubExpertsRemoveTitle', { name: confirmTarget?.name ?? confirm }),
      titleId: 'dsh-ct-hub-expert-remove-title',
      message: t('hubExpertsRemoveMessage'),
      confirmLabel: t('hubExpertsRemoveConfirm'),
      cancelLabel: t('hubExpertsCancel'),
      closeLabel: t('hubCloseDialog'),
      busy: removing,
      onCancel: () => { setConfirm(null) },
      onConfirm: () => { void remove(confirm) },
    }),
    shared === undefined ? h(ToastViewport, { toasts, onDismiss: dismiss, closeLabel: t('hubCloseToast') }) : null)
}
