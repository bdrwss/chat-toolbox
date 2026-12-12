/**
 * 技能 tab: searchable catalog, instruction preview, and a small creator.
 *
 * The list follows the current Session when one is open, so preset-owned
 * skills appear exactly where the / menu sees them. Adding writes a new
 * `~/.dsh/skills/<name>/SKILL.md`; deleting is offered only for skills this
 * plugin created and still recognizes in its ownership manifest.
 *
 * The instruction preview, the creator, and the delete confirmation open as
 * dialogs over the list: nothing is inserted into the page, so the cards keep
 * their place.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CopyButton } from '../client/copy-button.js'
import { ConfirmDialog, Modal } from '../client/dialog.js'
import { Notice, SkeletonLines, Spinner } from '../client/settings-ui.js'
import { ToastViewport, useToasts } from '../client/toast.js'
import { SkillIcon } from './icons.js'
import { callHubRemote } from './remote-call.js'

const h = React.createElement

/** What the Host accepts per field; a test keeps it equal to the store's own limits. */
export const SKILL_FIELD_LIMITS = Object.freeze({ name: 64, description: 1024, whenToUse: 1024, body: 100000 })

const FIELD_ERROR_KEYS = Object.freeze({
  'name.required': 'hubSkillErrorNameRequired',
  'name.pattern': 'hubSkillErrorNamePattern',
  'description.required': 'hubSkillErrorDescriptionRequired',
  'description.too-long': 'hubSkillErrorDescriptionTooLong',
  'whenToUse.too-long': 'hubSkillErrorWhenToUseTooLong',
  'body.required': 'hubSkillErrorBodyRequired',
  'body.too-long': 'hubSkillErrorBodyTooLong',
})

function emptyEditor() {
  return {
    name: '',
    description: '',
    whenToUse: '',
    body: '',
    userInvocable: true,
    modelInvocable: true,
    errors: {},
    hostError: undefined,
    saving: false,
  }
}

/**
 * @param {{ remote: object, t: Function, sessionId?: string, toasts?: object }} props
 */
export function SkillsTab({ remote, t, sessionId, toasts: shared }) {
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
  const sessionRef = useRef(sessionId)
  sessionRef.current = sessionId

  const request = useCallback(() => {
    const id = sessionRef.current
    return typeof id === 'string' && id !== '' ? { sessionId: id } : {}
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const value = await callHubRemote(remote, 'skillsOverview', request())
      if (disposed.current) return
      setOverview(value)
      setError(undefined)
    } catch (failure) {
      if (disposed.current) return
      setError(String(failure?.message ?? failure))
    } finally {
      if (!disposed.current) setLoading(false)
    }
  }, [remote, request])

  useEffect(() => {
    disposed.current = false
    void load()
    return () => { disposed.current = true }
  }, [load, sessionId])

  const skills = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const list = overview?.skills ?? []
    if (needle === '') return list
    return list.filter(skill => [skill.name, skill.description, skill.whenToUse].some(value =>
      typeof value === 'string' && value.toLowerCase().includes(needle)))
  }, [overview, query])

  const openDetail = useCallback(async (name) => {
    setDetail({ name, loading: true })
    try {
      const value = await callHubRemote(remote, 'skillsRead', { name, ...request() })
      if (disposed.current) return
      setDetail({ name, loading: false, value })
    } catch (failure) {
      if (disposed.current) return
      setDetail({ name, loading: false, error: String(failure?.message ?? failure) })
    }
  }, [remote, request])

  const save = useCallback(async () => {
    if (editor === null) return
    setEditor(current => ({ ...current, saving: true, errors: {}, hostError: undefined }))
    try {
      await callHubRemote(remote, 'skillsSave', {
        skill: {
          name: editor.name,
          description: editor.description,
          whenToUse: editor.whenToUse,
          body: editor.body,
          userInvocable: editor.userInvocable,
          modelInvocable: editor.modelInvocable,
        },
      })
      if (disposed.current) return
      setEditor(null)
      push('ok', t('hubSkillSaved'))
      await load()
    } catch (failure) {
      if (disposed.current) return
      const errors = failure?.details?.errors
      setEditor(current => ({
        ...current,
        saving: false,
        ...(errors !== null && typeof errors === 'object'
          ? { errors }
          : { hostError: String(failure?.message ?? failure) }),
      }))
    }
  }, [editor, load, push, remote, t])

  const remove = useCallback(async (name) => {
    setRemoving(true)
    try {
      await callHubRemote(remote, 'skillsRemove', { name })
      if (disposed.current) return
      setConfirm(null)
      push('ok', t('hubSkillRemoved'))
      setDetail(current => (current?.name === name ? null : current))
      await load()
    } catch (failure) {
      if (disposed.current) return
      push('error', `${t('hubSkillRemoveFailed')}: ${String(failure?.message ?? failure)}`)
    } finally {
      if (!disposed.current) setRemoving(false)
    }
  }, [load, push, remote, t])

  const fieldError = (field) => {
    const code = editor?.errors?.[field]
    if (typeof code !== 'string') return undefined
    const key = FIELD_ERROR_KEYS[`${field}.${code}`]
    return key === undefined ? code : t(key)
  }

  const renderField = (field, label, input, hint) => {
    const limit = SKILL_FIELD_LIMITS[field]
    const length = typeof editor[field] === 'string' ? editor[field].length : 0
    return h('div', { className: 'dsh-ct-hub-field' },
      h('div', { className: 'dsh-ct-hub-field-head' },
        h('label', { htmlFor: `dsh-ct-hub-skill-${field}` }, label),
        h('span', { className: `dsh-ct-hub-count${length > limit ? ' dsh-ct-hub-count-over' : ''}` }, `${length} / ${limit}`)),
      input,
      hint === undefined ? null : h('p', { className: 'dsh-ct-hub-field-hint' }, hint),
      fieldError(field) === undefined ? null : h('p', { className: 'dsh-ct-hub-field-error', role: 'alert' }, fieldError(field)))
  }

  const renderEditor = () => {
    const update = patch => setEditor(current => ({ ...current, ...patch }))
    return h(Modal, {
      title: t('hubSkillNew'),
      titleId: 'dsh-ct-hub-skill-form-title',
      closeLabel: t('hubCloseDialog'),
      busy: editor.saving === true,
      onClose: () => { setEditor(null) },
      footer: h(React.Fragment, null,
        h('button', {
          type: 'button', className: 'dsh-mr-btn', disabled: editor.saving,
          onClick: () => { setEditor(null) },
        }, t('hubSkillCancel')),
        h('button', {
          type: 'button', className: 'dsh-mr-btn dsh-mr-btn-primary', disabled: editor.saving,
          onClick: () => { void save() },
        }, editor.saving ? t('hubSkillSaving') : t('hubSkillSave'))),
    },
    renderField('name', t('hubSkillFieldName'), h('input', {
      id: 'dsh-ct-hub-skill-name',
      type: 'text',
      value: editor.name,
      onChange: event => update({ name: event.target.value }),
    }), t('hubSkillFieldNameHint')),
    renderField('description', t('hubSkillFieldDescription'), h('input', {
      id: 'dsh-ct-hub-skill-description',
      type: 'text',
      value: editor.description,
      onChange: event => update({ description: event.target.value }),
    }), t('hubSkillFieldDescriptionHint')),
    renderField('whenToUse', t('hubSkillFieldWhenToUse'), h('input', {
      id: 'dsh-ct-hub-skill-when-to-use',
      type: 'text',
      value: editor.whenToUse,
      onChange: event => update({ whenToUse: event.target.value }),
    })),
    renderField('body', t('hubSkillFieldBody'), h('textarea', {
      id: 'dsh-ct-hub-skill-body',
      value: editor.body,
      onChange: event => update({ body: event.target.value }),
    }), t('hubSkillFieldBodyHint')),
    h('div', { className: 'dsh-ct-hub-checks' },
      h('label', null, h('input', {
        type: 'checkbox',
        checked: editor.userInvocable,
        onChange: event => update({ userInvocable: event.target.checked }),
      }), t('hubSkillUserInvocable')),
      h('label', null, h('input', {
        type: 'checkbox',
        checked: editor.modelInvocable,
        onChange: event => update({ modelInvocable: event.target.checked }),
      }), t('hubSkillModelInvocable'))),
    editor.hostError === undefined ? null : h(Notice, { kind: 'error' }, editor.hostError))
  }

  const renderDetail = () => {
    const value = detail.value
    const content = value?.content
    const badged = value?.managed === true || value?.pendingDiscovery === true || value?.modelInvocable === false
    return h(Modal, {
      title: value?.name ?? detail.name,
      titleId: 'dsh-ct-hub-skill-detail-title',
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
          type: 'button', className: 'dsh-mr-btn',
          onClick: () => { setDetail(null) },
        }, t('hubSkillClose'))),
    },
    detail.loading ? h('p', { className: 'dsh-ct-hub-status' }, t('hubLoading')) : null,
    detail.error !== undefined ? h(Notice, { kind: 'error' }, `${t('hubSkillReadFailed')}: ${detail.error}`) : null,
    value === undefined ? null : h(React.Fragment, null,
      value.path === undefined ? null : h('p', { className: 'dsh-ct-hub-item-id' }, value.path),
      badged
        ? h('div', { className: 'dsh-ct-hub-badges' },
          value.managed ? h('span', { className: 'dsh-ct-hub-badge' }, t('hubSkillManaged')) : null,
          value.pendingDiscovery === true
            ? h('span', { className: 'dsh-ct-hub-badge dsh-ct-hub-badge-warn' }, t('hubSkillPendingDiscovery'))
            : null,
          value.modelInvocable === false
            ? h('span', { className: 'dsh-ct-hub-badge' }, t('hubSkillUserOnly'))
            : null)
        : null,
      value.description === undefined || value.description === ''
        ? null
        : h('p', { className: 'dsh-ct-hub-item-desc dsh-ct-hub-detail-desc' }, value.description),
      value.whenToUse === undefined || value.whenToUse === ''
        ? null
        : h('div', { className: 'dsh-ct-hub-detail-note' },
          h('span', { className: 'dsh-ct-hub-detail-label' }, t('hubSkillWhenToUseLabel')),
          h('p', { className: 'dsh-ct-hub-item-desc dsh-ct-hub-detail-desc' }, value.whenToUse)),
      value.truncated ? h(Notice, { kind: 'warn' }, t('hubSkillTruncated')) : null,
      content === undefined
        ? h('p', { className: 'dsh-ct-hub-status' }, t('hubSkillNoFile'))
        : h('pre', { className: 'dsh-ct-hub-code' }, content)))
  }

  return h('div', { className: 'dsh-ct-hub-tab' },
    h('div', { className: 'dsh-ct-hub-toolbar' },
      h('input', {
        className: 'dsh-ct-hub-search',
        type: 'search',
        value: query,
        placeholder: t('hubSkillSearch'),
        'aria-label': t('hubSkillSearch'),
        onChange: event => setQuery(event.target.value),
      }),
      query === '' ? null : h('button', {
        type: 'button', className: 'dsh-mr-btn dsh-ct-hub-btn-sm',
        onClick: () => { setQuery('') },
      }, t('hubSearchClear')),
      h('button', {
        type: 'button', className: 'dsh-mr-btn dsh-mr-btn-primary',
        onClick: () => { setEditor(emptyEditor()) },
      }, t('hubSkillNew')),
      h('button', {
        type: 'button', className: 'dsh-mr-btn', disabled: loading,
        onClick: () => { void load() },
      }, loading ? h(React.Fragment, null, h(Spinner), t('hubRefreshing')) : t('hubRefresh'))),
    h('p', { className: 'dsh-ct-hub-status' },
      overview?.sessionScoped === true ? t('hubSkillsScopeSession') : t('hubSkillsScopeRegistry')),
    overview?.warning === 'session-catalog-failed'
      ? h(Notice, { kind: 'warn' }, t('hubSkillsSessionFallback'))
      : null,
    overview?.manifestWarning !== undefined
      ? h(Notice, { kind: 'warn' }, t('hubSkillManifestWarning'))
      : null,
    error === undefined ? null : h(Notice, { kind: 'error' }, `${t('hubSkillLoadFailed')}: ${error}`),
    overview === undefined
      ? (loading
        ? h(React.Fragment, null,
          h('p', { className: 'dsh-ct-hub-status', role: 'status' }, t('hubLoading')),
          h('div', { className: 'dsh-ct-hub-grid', 'aria-hidden': true },
            [0, 1, 2, 3, 4, 5].map(index => h('div', { key: index, className: 'dsh-ct-hub-item dsh-ct-skeleton' },
              h(SkeletonLines)))))
        : null)
      : h('section', { className: 'dsh-ct-hub-section' },
        h('div', { className: 'dsh-ct-hub-section-head' },
          h('h3', { className: 'dsh-ct-hub-section-title' }, t('hubSkillsCatalog')),
          h('span', { className: 'dsh-ct-hub-section-count' }, String(skills.length))),
        skills.length === 0
          ? h('div', { className: 'dsh-ct-hub-empty' },
            h('p', { className: 'dsh-ct-hub-status' }, overview.skills.length === 0 ? t('hubSkillsEmpty') : t('hubSkillNoMatch')),
            overview.skills.length === 0
              ? h('button', {
                type: 'button', className: 'dsh-mr-btn',
                onClick: () => { setEditor(emptyEditor()) },
              }, t('hubSkillNew'))
              : null)
          : h('div', { className: 'dsh-ct-hub-grid' }, skills.map(skill => h('article', {
            key: skill.name,
            className: 'dsh-ct-hub-item dsh-ct-card',
          },
          h('div', { className: 'dsh-ct-hub-item-head' },
            h('span', { className: 'dsh-ct-hub-avatar dsh-ct-hub-avatar-skill', 'aria-hidden': true }, h(SkillIcon)),
            h('div', { className: 'dsh-ct-hub-item-text' },
              h('h4', { className: 'dsh-ct-hub-item-name' }, skill.name),
              skill.path === undefined ? null : h('span', { className: 'dsh-ct-hub-item-id' }, skill.path))),
          h('div', { className: 'dsh-ct-hub-badges' },
            skill.managed ? h('span', { className: 'dsh-ct-hub-badge' }, t('hubSkillManaged')) : null,
            skill.pendingDiscovery === true
              ? h('span', { className: 'dsh-ct-hub-badge dsh-ct-hub-badge-warn' }, t('hubSkillPendingDiscovery'))
              : null,
            skill.modelInvocable === false
              ? h('span', { className: 'dsh-ct-hub-badge' }, t('hubSkillUserOnly'))
              : null),
          h('p', { className: 'dsh-ct-hub-item-desc' }, skill.description),
          h('div', { className: 'dsh-ct-hub-item-actions' },
            h('button', {
              type: 'button', className: 'dsh-mr-btn dsh-ct-hub-btn-sm',
              onClick: () => { void openDetail(skill.name) },
            }, t('hubSkillDetail')),
            skill.managed
              ? h('button', {
                type: 'button', className: 'dsh-mr-btn dsh-ct-hub-btn-sm',
                onClick: () => { setConfirm(skill.name) },
              }, t('hubSkillRemove'))
              : null))))),
    detail === null ? null : renderDetail(),
    editor === null ? null : renderEditor(),
    confirm === null ? null : h(ConfirmDialog, {
      title: t('hubSkillRemoveTitle', { name: confirm }),
      titleId: 'dsh-ct-hub-skill-remove-title',
      message: t('hubSkillRemoveMessage', { name: confirm }),
      confirmLabel: t('hubSkillRemoveConfirm'),
      cancelLabel: t('hubSkillCancel'),
      closeLabel: t('hubCloseDialog'),
      busy: removing,
      onCancel: () => { setConfirm(null) },
      onConfirm: () => { void remove(confirm) },
    }),
    shared === undefined ? h(ToastViewport, { toasts, onDismiss: dismiss, closeLabel: t('hubCloseToast') }) : null)
}
