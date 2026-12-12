import { CONTEXT_SWITCHES, contextSwitchEnabled } from '../../host/context.js'

/** Client-side view of the same tri-state inheritance used by the Host. */
export function preferenceEnabled(value, source) {
  if (value === undefined || value === null) return true
  return contextSwitchEnabled(value, source)
}

export const CONTEXT_PREFERENCES = Object.freeze([
  { source: 'history', path: CONTEXT_SWITCHES.history, titleKey: 'referenceContextTitle', hintKey: 'referenceContextHint' },
  { source: 'images', path: CONTEXT_SWITCHES.images, titleKey: 'referenceImagesTitle', hintKey: 'referenceImagesHint' },
  { source: 'files', path: CONTEXT_SWITCHES.files, titleKey: 'referenceFilesTitle', hintKey: 'referenceFilesHint' },
])

/** One settings write per switch; undefined means the form is still loading. */
export function preferenceWrite(path, enabled) {
  return [{ op: 'set', path: [path], value: enabled }]
}
