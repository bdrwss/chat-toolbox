import React, { useSyncExternalStore } from 'react'
import { scopedForm } from './config/domains.js'
import { advisorPolicy } from './config/advisor.js'
import { modelGroups } from './config/model-route.js'

const h = React.createElement
const NS = 'chat-toolbox'
export const ADVISOR_PANE_KEY = 'advisor-model'
const ADVISOR_OPTION_ID = 'chat-toolbox-advisor-model'
const EMPTY_GROUPS = Object.freeze([])

// Match DSH's detail-pane CSS without depending on its hashed class names:
// DSW tokens give the same surfaces, hover/press/disabled and focus ring.
const STYLES = `
.dct-advisor-summary{display:flex;align-items:center;gap:8px;box-sizing:border-box;width:100%;min-height:34px;padding:0 12px;border:0;border-radius:var(--dsw-radius-md,8px);background:transparent;color:var(--dsw-alias-label-primary,CanvasText);font:inherit;font-size:13px;line-height:20px;text-align:left;cursor:pointer}
.dct-advisor-summary:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,color-mix(in srgb,CanvasText 6%,transparent))}
.dct-advisor-summary:active:not(:disabled){background:var(--dsw-alias-interactive-bg-hover-solid,color-mix(in srgb,CanvasText 10%,transparent))}
.dct-advisor-summary:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:-2px}
.dct-advisor-summary:disabled{opacity:.5;cursor:default}
.dct-advisor-summary-label{flex:none;color:var(--dsw-alias-label-secondary,GrayText)}
.dct-advisor-summary-value{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:right}
.dct-advisor-summary-chevron{flex:none;width:14px;height:14px;color:var(--dsw-alias-label-tertiary,GrayText)}
.dct-advisor-pane{display:flex;flex-direction:column;gap:6px;padding:0 2px 4px}
.dct-advisor-description{margin:0 10px 2px;color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;line-height:18px;overflow-wrap:anywhere}
.dct-advisor-options{display:flex;flex-direction:column}
.dct-advisor-group{display:flex;flex-direction:column}
.dct-advisor-group-label{padding:8px 10px 2px;color:var(--dsw-alias-label-tertiary,GrayText);font-size:11px;line-height:16px;font-weight:500}
.dct-advisor-option{display:flex;align-items:center;justify-content:space-between;gap:8px;box-sizing:border-box;width:100%;min-height:36px;padding:6px 10px;border:0;border-radius:var(--dsw-radius-md,8px);background:transparent;color:var(--dsw-alias-label-primary,CanvasText);font:inherit;font-size:13px;line-height:20px;text-align:left;cursor:pointer}
.dct-advisor-option:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,color-mix(in srgb,CanvasText 6%,transparent))}
.dct-advisor-option:active:not(:disabled){background:var(--dsw-alias-interactive-bg-hover-solid,color-mix(in srgb,CanvasText 10%,transparent))}
.dct-advisor-option:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3964FE));outline-offset:-2px}
.dct-advisor-option[aria-checked=true]{background:color-mix(in srgb,var(--dsw-alias-brand-primary,#3964FE) 12%,transparent);color:var(--dsw-alias-brand-primary,var(--dsw-alias-link,#2563eb))}
.dct-advisor-option:disabled{opacity:.5;cursor:default}
.dct-advisor-option-copy{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dct-advisor-option-check{flex:none;display:inline-flex;width:16px;height:16px;align-items:center;justify-content:center}
@media (prefers-reduced-motion:reduce){.dct-advisor-summary,.dct-advisor-option{transition:none}}
`

function Chevron({ className }) {
  return h('svg', { viewBox: '0 0 16 16', width: 14, height: 14, fill: 'none', 'aria-hidden': true, className },
    h('path', { d: 'm6 3 5 5-5 5', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' }))
}

function Check() {
  return h('svg', { viewBox: '0 0 16 16', width: 14, height: 14, fill: 'none', 'aria-hidden': true },
    h('path', { d: 'm3.5 8.5 3 3 6-7', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' }))
}

export function routeOf(group, model) {
  return group.id + '/' + model.id
}

function findRoute(value, groups) {
  if (typeof value !== 'string' || value === '') return undefined
  for (const group of groups) {
    for (const model of Array.isArray(group?.models) ? group.models : []) {
      if (routeOf(group, model) === value) return model
    }
  }
  return undefined
}

function routeLabel(value, groups, t) {
  if (value === '') return t('advisorModel.followSession')
  const model = findRoute(value, groups)
  return model ? (model.name || model.id) : value
}

/**
 * One external store per session: the saved advisor route comes from the scoped
 * config form, the selectable models from the composer's directory. Selection
 * writes ONLY the independent advisorModel field; it never calls directory.select
 * and therefore cannot change the session model or its reasoning effort.
 */
export function createAdvisorStore(form, directory) {
  const listeners = new Set()
  let saving = null
  let error = false, disposed = false, source, groups = EMPTY_GROUPS
  const read = () => {
    const formSnap = form?.getSnapshot?.()
    const raw = directory?.store?.getSnapshot?.()?.groups
    if (raw !== source) { source = raw; groups = modelGroups(raw) }
    const { model, hint } = advisorPolicy(formSnap?.value)
    return {
      value: typeof model === 'string' ? model.trim() : '', groups, hint,
      writable: !!formSnap?.value && formSnap.writable !== false && formSnap.status !== 'loading',
      busy: saving !== null, error,
    }
  }
  let snapshot = read()
  const notify = () => {
    if (disposed) return
    const next = read()
    if (Object.keys(next).every(key => next[key] === snapshot[key])) return
    snapshot = next
    for (const fn of listeners) fn()
  }
  const offForm = form?.subscribe?.(notify)
  const offDirectory = directory?.store?.subscribe?.(notify)
  return {
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
    getSnapshot: () => snapshot,
    async select(route) {
      if (disposed || !snapshot.writable || saving !== null || (route !== '' && !findRoute(route, snapshot.groups))) return false
      if (route === snapshot.value) return true
      saving = route
      error = false
      notify()
      try {
        const result = await form.mutate([{ op: 'set', path: ['advisorModel'], value: saving }])
        saving = null
        error = result === false
        notify()
        return !error
      } catch {
        saving = null
        error = true
        notify()
        return false
      }
    },
    dispose() { disposed = true; offForm?.(); offDirectory?.(); listeners.clear() },
  }
}

/** Root-menu summary: label + current advisor route + chevron into the pane. */
export function AdvisorSummary({ store, t, locked, openPane }) {
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
  const label = routeLabel(state.value, state.groups, t)
  return h(React.Fragment, null,
    h('style', null, STYLES),
    h('button', {
      type: 'button', role: 'menuitem', className: 'dct-advisor-summary',
      'data-model-menu-pane': ADVISOR_PANE_KEY, disabled: locked, title: label,
      onClick: () => openPane?.({ key: ADVISOR_PANE_KEY, title: t('advisorModel.menuTitle') }),
    },
      h('span', { className: 'dct-advisor-summary-label' }, t('advisorModel.menuLabel')),
      h('span', { className: 'dct-advisor-summary-value' }, label),
      h(Chevron, { className: 'dct-advisor-summary-chevron' })))
}

/** Detail pane: a radio list mirroring DSH's own model/effort panes. */
export function AdvisorPane({ store, t, locked, reportFailure }) {
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
  const disabled = locked || state.busy || !state.writable
  const choose = async route => {
    if (disabled || state.value === route) return
    if (!(await store.select(route))) reportFailure?.(t('advisorModel.saveFailed'))
  }
  const option = (route, label, missing = false) => h('button', {
    key: route, type: 'button', role: 'menuitemradio', className: 'dct-advisor-option',
    'aria-checked': state.value === route, disabled: disabled || missing, title: label,
    onClick: () => { if (!missing) void choose(route) },
  },
    h('span', { className: 'dct-advisor-option-copy' }, label),
    h('span', { className: 'dct-advisor-option-check' }, state.value === route ? h(Check) : null))
  return h(React.Fragment, null,
    h('style', null, STYLES),
    h('div', { className: 'dct-advisor-pane', 'aria-busy': state.busy },
      h('p', { className: 'dct-advisor-description' }, t('advisorModel.description')),
      h('p', { className: 'dct-advisor-description', role: 'status' }, t(state.writable ? state.hint : 'readOnly')),
      state.error && !reportFailure && h('p', { className: 'dct-advisor-description', role: 'alert' }, t('advisorModel.saveFailed')),
      h('div', { className: 'dct-advisor-options', role: 'menu', 'aria-label': t('advisorModel.menuTitle') },
        option('', t('advisorModel.followSession')),
        state.value && !findRoute(state.value, state.groups) ? option(state.value, state.value, true) : null,
        state.groups.map(group => h('div', { key: group.id, role: 'group', 'aria-label': group.name, className: 'dct-advisor-group' },
          h('div', { className: 'dct-advisor-group-label' }, group.name),
          group.models.map(model => option(routeOf(group, model), model.name)))))))
}

/** Mount the summary row and its detail pane as one independently scoped feature. */
export function mountAdvisorModel(ctx) {
  const form = scopedForm(ctx.configForms?.get?.(NS), 'tools')
  if (!form) return
  const stores = new Map()
  const storeFor = sessionId => {
    const existing = stores.get(sessionId)
    if (existing) return existing.store
    const scope = ctx.get('sessions')?.scope?.(sessionId)
    const store = createAdvisorStore(form, ctx.modelDirectories?.directoryFor?.(sessionId))
    // DSH releases a directory with its session scope. Reopening the same id
    // must get the new directory and never keep a listener on the old one.
    const release = () => { stores.delete(sessionId); store.dispose() }
    const dispose = scope?.effect?.(() => release, 'chat-toolbox: session advisor model') ?? release
    stores.set(sessionId, { store, dispose })
    return store
  }
  const options = 'conversation.input.model.options'
  ctx.slots.inject(options, () => ctx.slots.register({
    name: options, id: ADVISOR_OPTION_ID, priority: -1, order: -80, locale: NS,
    inject: sessionId => ({ store: storeFor(sessionId) }),
  }, AdvisorSummary))
  const pane = 'conversation.input.model.pane'
  ctx.slots.inject(pane, () => ctx.slots.register({
    name: pane, key: ADVISOR_PANE_KEY, locale: NS,
    inject: sessionId => ({ store: storeFor(sessionId) }),
  }, AdvisorPane))
  ctx.effect(() => () => { for (const entry of [...stores.values()]) entry.dispose() },
    'chat-toolbox: advisor model stores')
}
