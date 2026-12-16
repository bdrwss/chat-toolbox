/** Common list, dialogs and request lifetime for the expert and skill catalogs. */
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { CopyButton } from '../shared/copy-button.js'
import { ConfirmDialog, Modal } from '../shared/dialog.js'
import { Notice, SkeletonLines, iconButton } from '../shared/settings-ui.js'
import { ToastViewport, useToasts } from '../shared/toast.js'
import { hasNamedRows } from '../shared/utils.js'
import { callHubRemote } from './remote-call.js'

const h = React.createElement
const message = error => String(error?.message ?? error)
const status = text => h('p', { className: 'dsh-ct-hub-status' }, text)
const button = (label, onClick, className = '', disabled) => h('button', {
  type: 'button', className: `dsh-mr-btn${className}`, onClick, disabled,
}, label)

/** Icon-only card action. The label stays the native button's accessible name. */
export const action = (icon, label, onClick, disabled) => iconButton(icon, label, {
  onClick, disabled, className: 'dsh-mr-btn dsh-ct-hub-btn-sm',
})

export function section(title, cards, empty, add, tools) {
  return h('section', { className: 'dsh-ct-hub-section' },
    h('div', { className: 'dsh-ct-hub-section-head' },
      h('h3', { className: 'dsh-ct-hub-section-title' }, title),
      h('span', { className: 'dsh-ct-hub-section-count' }, String(cards.length)), tools),
    cards.length ? h('div', { className: 'dsh-ct-hub-grid' }, cards)
      : h('div', { className: 'dsh-ct-hub-empty' }, status(empty), add))
}

export function card({ key, Icon, kind, name, subtitle, badges, description, detail }, ...actions) {
  return h('article', { key, className: 'dsh-ct-hub-item dsh-ct-card' },
    h('div', { className: 'dsh-ct-hub-item-head' },
      h('span', { className: `dsh-ct-hub-avatar${kind ? ` dsh-ct-hub-avatar-${kind}` : ''}`, 'aria-hidden': true }, h(Icon)),
      h('div', { className: 'dsh-ct-hub-item-text' },
        h('h4', { className: 'dsh-ct-hub-item-name' }, name),
        subtitle === undefined ? null : h('span', { className: 'dsh-ct-hub-item-id', title: subtitle }, subtitle))),
    badges,
    description === undefined ? null : h('p', { className: 'dsh-ct-hub-item-desc' }, description),
    detail === undefined ? null : h('p', { className: 'dsh-ct-hub-item-desc' }, detail),
    h('div', { className: 'dsh-ct-hub-item-actions' }, ...actions))
}

function placeholders(t) {
  return h(React.Fragment, null,
    h('p', { className: 'dsh-ct-hub-status', role: 'status' }, t('hubLoading')),
    h('div', { className: 'dsh-ct-hub-grid', 'aria-hidden': true },
      [0, 1, 2, 3, 4, 5].map(key => h('div', { key, className: 'dsh-ct-hub-item dsh-ct-skeleton' }, h(SkeletonLines)))))
}

// A new session owns new reads. A save still belongs to the same Host and
// refreshes whichever session is current when the write completes.
function useCatalog(remote, spec, sessionId, onOverview) {
  const owner = useRef()
  const [state, setState] = useState({})
  const [popup, setPopup] = useState(null)
  useEffect(() => {
    const host = owner.current = { remote }
    return () => { host.dialog = null }
  }, [remote])
  useEffect(() => {
    const host = owner.current
    const scope = { host, sessionId, request: spec.request?.(sessionId) }
    host.scope = scope
    setPopup(host.dialog ?? null)
    let latest = 0
    host.reload = async () => {
      const request = ++latest
      setState(previous => previous.scope === scope ? { ...previous, loading: true } : { scope, loading: true })
      try {
        const overview = await callHubRemote(remote, `${spec.kind}sOverview`, scope.request)
        if (request !== latest) return
        for (const collection of spec.collections) {
          if (!hasNamedRows(overview?.[collection], spec.key)) throw new Error(`Invalid ${collection} list`)
        }
        setState({ scope, overview, loading: false })
        onOverview?.(overview)
      } catch (error) {
        if (request === latest) setState(previous => ({ ...previous, error: message(error), loading: false }))
      }
    }
    void host.reload()
    return () => {
      latest++
      host.scope = undefined
      host.reload = undefined
      if (host.dialog?.scope === scope) host.dialog = null
    }
  }, [remote, spec, sessionId, onOverview])
  const { scope } = state
  const host = scope?.host
  const visible = host && host.remote === remote && scope.sessionId === sessionId
  const dialog = popup && popup.host.remote === remote && (!popup.scope || (visible && popup.scope === scope)) ? popup : null
  return { ...(visible ? state : { scope, loading: true }), dialog, setPopup }
}

export function CatalogTab({ spec, remote, t, startSession, sessionId, toasts: shared, onOverview, search }) {
  const { scope, loading, overview, error, dialog, setPopup } = useCatalog(remote, spec, sessionId, onOverview)
  const host = scope?.host
  const own = useToasts()
  const { toasts, push, dismiss } = shared ?? own
  const [query, updateQuery] = useState(search?.query ?? '')
  const setQuery = value => {
    if (search) search.query = value
    updateQuery(value)
  }
  const searchRef = useRef(null)
  const label = (key, params) => t(spec.prefix + key, params)
  const clearSearch = () => {
    setQuery('')
    searchRef.current?.focus?.()
  }

  // Update the live reference before the next render. A stale click or reply
  // cannot act on a reopened dialog, even when its mode and key are identical.
  function show(next) {
    host.dialog = next
    setPopup(next)
  }
  function close() {
    if (host.dialog?.token === dialog.token && !host.dialog.busy) show(null)
  }

  async function open(mode, key, kind, project) {
    if (!scope || host.scope !== scope || host.dialog?.busy || host.remote !== remote) return
    if (mode === 'create' && spec.disableCreate(overview)) return
    const token = {}
    if (mode === 'create') return show({ host, mode, token, fields: spec.create(overview) })
    const pending = { host, scope, mode, key, token, loading: mode !== 'remove' }
    show(pending)
    if (!pending.loading) return
    try {
      const request = spec.readRequest?.(overview, key, kind) ?? { [spec.key]: key, ...scope.request, ...(project ? { project } : {}) }
      const value = await callHubRemote(remote, `${spec.kind}sRead`, request)
      if (host.dialog !== pending) return
      if (value?.[spec.key] !== key || (kind && value.kind !== kind)) throw new Error(`Unexpected ${spec.kind} details`)
      const result = mode === 'edit' ? { fields: spec.edit(value) } : { value }
      show({ ...pending, loading: false, ...result })
    } catch (error) {
      if (host.dialog !== pending) return
      if (mode === 'detail') show({ ...pending, loading: false, error: message(error) })
      else {
        show(null)
        push('error', `${label('LoadFailed')}: ${message(error)}`)
      }
    }
  }

  const add = primary => iconButton('add', label('New'), {
    onClick: () => open('create'), disabled: spec.disableCreate(overview),
    className: primary ? 'dsh-mr-btn dsh-mr-btn-primary' : 'dsh-mr-btn',
  })

  // Dialog edits leave the catalog intact, including its cards and event handlers.
  const list = useMemo(() => {
    if (!overview) return null
    const needle = query.trim().toLowerCase()
    const matches = (...values) => !needle || values.some(value => typeof value === 'string' && value.toLowerCase().includes(needle))
    return spec.list({ host, overview, t, matches, open, add: add(false), startSession, push })
  }, [spec, overview, t, query, scope, startSession, push])

  async function submit() {
    const current = host.dialog
    if (!host.reload || current?.token !== dialog.token || current.loading || current.busy) return
    const removing = current.mode === 'remove'
    const writing = { ...current, busy: true, errors: {}, hostError: undefined }
    show(writing)
    try {
      const result = removing
        ? await callHubRemote(remote, `${spec.kind}sRemove`, { [spec.key]: dialog.key })
        : await callHubRemote(remote, `${spec.kind}sSave`, { [spec.kind]: current.fields })
      if (!host.reload) return
      if (host.dialog === writing) show(null)
      if (!removing && spec.saved) spec.saved(result, t, push)
      else push('ok', label(removing ? 'Removed' : 'Saved'))
      void host.reload()
    } catch (failure) {
      if (!host.reload) return
      if (removing) {
        if (host.dialog === writing) show(dialog)
        push('error', `${label('RemoveFailed')}: ${message(failure)}`)
      } else if (host.dialog === writing) {
        const errors = failure?.details?.errors
        const problem = errors && typeof errors === 'object' ? { errors } : { hostError: spec.failure?.(failure, t) ?? message(failure) }
        show({ ...writing, busy: false, ...problem })
      }
    }
  }

  function renderDialog() {
    const { mode, key, value, busy = false, fields } = dialog
    const common = { closeLabel: t('hubCloseDialog'), onClose: close }
    const id = `dsh-ct-hub-${spec.kind}`
    if (mode === 'remove') {
      const name = spec.removeName?.(overview, key) ?? key
      return h(ConfirmDialog, {
        title: label('RemoveTitle', { name }), titleId: `${id}-remove-title`, message: label('RemoveMessage', { name }),
        confirmLabel: label('RemoveConfirm'), cancelLabel: label('Cancel'), closeLabel: common.closeLabel,
        busy, onCancel: close, onConfirm: submit,
      })
    }
    if (mode === 'detail') {
      const { title, content, body } = value === undefined ? { title: key } : spec.detail(value, key, overview, t)
      return h(Modal, {
        ...common, title, titleId: `${id}-detail-title`,
        footer: h(React.Fragment, null,
          typeof content === 'string' && content ? h(CopyButton, {
            text: content, label: t('hubCopy'), copiedLabel: t('hubCopied'), className: 'dsh-mr-btn dsh-ct-dialog-foot-start',
            onError: () => push('error', t('hubCopyFailed')),
          }) : null,
          button(label('Close'), close)),
      }, dialog.loading ? status(t('hubLoading')) : null,
      dialog.error === undefined ? null : h(Notice, { kind: 'error' }, `${t(spec.readError)}: ${dialog.error}`), body)
    }
    const update = (key, value) => {
      const current = host.dialog
      if (current?.token !== dialog.token || current.busy) return
      show({ ...current, fields: { ...current.fields, [key]: value } })
    }
    function field(name, title, { tag = 'input', hint, disabled, options, suffix = name } = {}) {
      const inputId = `${id}-${suffix}`
      const limit = spec.limits[name]
      const length = typeof fields[name] === 'string' ? fields[name].length : 0
      const code = dialog.errors?.[name]
      const errorId = typeof code === 'string' ? `${inputId}-error` : undefined
      const copy = errorId && spec.errors[`${name}.${code}`]
      return h('div', { className: 'dsh-ct-hub-field' },
        h('div', { className: 'dsh-ct-hub-field-head' },
          h('label', { htmlFor: inputId }, title),
          limit === undefined ? null : h('span', { className: `dsh-ct-hub-count${length > limit ? ' dsh-ct-hub-count-over' : ''}` }, `${length} / ${limit}`)),
        h(tag, { id: inputId, type: tag === 'input' ? 'text' : undefined, value: fields[name], disabled: busy || disabled,
          'aria-invalid': errorId && true, 'aria-describedby': errorId, onChange: event => update(name, event.target.value) }, options),
        hint === undefined ? null : h('p', { className: 'dsh-ct-hub-field-hint' }, hint),
        errorId ? h('p', { id: errorId, className: 'dsh-ct-hub-field-error', role: 'alert' }, copy ? t(copy) : code) : null)
    }
    return h(Modal, {
      ...common, title: label(mode === 'create' ? 'New' : 'Edit'), titleId: `${id}-form-title`, busy,
      footer: dialog.loading ? undefined : h(React.Fragment, null,
        button(label('Cancel'), close, '', busy), button(label(busy ? 'Saving' : 'Save'), submit, ' dsh-mr-btn-primary', busy)),
    }, dialog.loading ? status(t('hubLoading')) : h(React.Fragment, null,
      spec.form({ t, field, mode, overview, fields, update, busy }),
      dialog.hostError === undefined ? null : h(Notice, { kind: 'error' }, dialog.hostError)))
  }

  return h('div', { className: 'dsh-ct-hub-tab' },
    h('div', { className: 'dsh-ct-hub-toolbar' },
      h('input', { ref: searchRef, className: 'dsh-ct-hub-search', type: 'search', value: query, placeholder: label('Search'),
        'aria-label': label('Search'), onChange: event => setQuery(event.target.value) }),
      query === '' ? null : action('clear', t('hubSearchClear'), clearSearch), add(true),
      iconButton(loading ? 'busy' : 'refresh', loading ? t('hubRefreshing') : t('hubRefresh'), {
        onClick: () => host.reload?.(), disabled: loading,
      })),
    spec.notice?.(overview, t),
    error === undefined ? null : h(Notice, { kind: 'error' }, `${label('LoadFailed')}: ${error}`),
    overview === undefined && loading ? placeholders(t) : list,
    dialog && renderDialog(),
    shared === undefined ? h(ToastViewport, { toasts, onDismiss: dismiss, closeLabel: t('hubCloseToast') }) : null)
}
