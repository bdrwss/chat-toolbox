import { useSyncExternalStore } from 'react'
import { findBuiltinRule } from '../../profiles.js'
import { activeCustomProfile, ruleProfileOptions } from '../settings/helpers.js'

/**
 * One rule-picker occurrence per plugin bundle, shared by every composer slot.
 * Only the visible/connected composer owner may open it from a global shortcut.
 */
export function createRulePickerController() {
  let snapshot = { open: false, owner: null, anchor: null, busy: false, error: undefined, shortcutConflict: false }
  const listeners = new Set()
  const owners = new Map()
  const emit = () => { for (const listener of [...listeners]) listener() }
  const patch = value => { snapshot = { ...snapshot, ...value }; emit() }

  const controller = {
    getSnapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    registerOwner(owner, isAvailable) {
      owners.set(owner, isAvailable)
      return () => {
        owners.delete(owner)
        if (snapshot.owner === owner) controller.close()
      }
    },
    open(owner, anchor = null) {
      patch({ open: true, owner, anchor, error: undefined })
    },
    toggle(owner, anchor = null) {
      if (snapshot.open && snapshot.owner === owner) controller.close()
      else controller.open(owner, anchor)
    },
    openFromShortcut() {
      const entries = [...owners.entries()]
      const available = entries.filter(([, check]) => {
        try { return check() !== false } catch { return false }
      })
      const [owner] = (available.length > 0 ? available : entries).at(-1) ?? []
      if (owner === undefined) return false
      controller.open(owner, null)
      return true
    },
    close() {
      if (!snapshot.open && snapshot.error === undefined) return
      patch({ open: false, owner: null, anchor: null, busy: false, error: undefined })
    },
    setShortcutConflict(value) {
      if (snapshot.shortcutConflict === value) return
      patch({ shortcutConflict: value })
    },
    async select(form, id) {
      if (snapshot.busy) return false
      const value = form?.getSnapshot?.()?.value
      const profiles = Array.isArray(value?.profiles) ? value.profiles : []
      if (activeCustomProfile(profiles, id) === undefined && findBuiltinRule(id) === undefined) return false
      if (value?.activeProfile === id) {
        controller.close()
        return true
      }
      patch({ busy: true, error: undefined })
      try {
        const accepted = await form.mutate([{ op: 'set', path: ['activeProfile'], value: id }])
        if (!accepted) {
          patch({ busy: false, error: 'activateFailed' })
          return false
        }
        controller.close()
        return true
      } catch {
        patch({ busy: false, error: 'activateFailed' })
        return false
      }
    },
  }
  return controller
}

/** React binding for the picker host. */
export function useRulePicker(controller) {
  return useSyncExternalStore(controller.subscribe, controller.getSnapshot)
}

/** Coordinates for a fixed-position menu; null means centered near the bottom on small screens. */
export function pickerPosition(anchor, viewportWidth = 1024, menuWidth = 292) {
  const width = Math.min(menuWidth, Math.max(220, viewportWidth - 16))
  if (anchor === null || !Number.isFinite(anchor.left) || !Number.isFinite(anchor.top)) {
    return { left: Math.max(8, (viewportWidth - width) / 2), bottom: 84, width, placement: 'above' }
  }
  const left = Math.min(Math.max(8, anchor.right - width), Math.max(8, viewportWidth - width - 8))
  const above = anchor.top > 330
  return above
    ? { left, bottom: Math.max(8, (globalThis.innerHeight ?? 768) - anchor.top + 8), width, placement: 'above' }
    : { left, top: anchor.bottom + 8, width, placement: 'below' }
}

/** Current selection and rows shared by the menu, badge and context-menu provider. */
export function currentRuleSelection(value, t) {
  const profiles = Array.isArray(value?.profiles) ? value.profiles : []
  const active = typeof value?.activeProfile === 'string' && value.activeProfile !== '' ? value.activeProfile : 'default'
  const options = ruleProfileOptions(profiles, t)
  return {
    active,
    options,
    current: options.find(option => option.id === active),
  }
}
