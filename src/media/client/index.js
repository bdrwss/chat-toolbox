/**
 * DSH Web client media UI. Import this module from the client entry to
 * register tool views and to mount the controlled settings card.
 *
 * No Client package imports: only React and local project modules are used, so
 * the existing esbuild configuration (external: react/react-dom/zod) can bundle
 * it unchanged.
 */
export {
  MEDIA_TOOL_IMAGE,
  MEDIA_TOOL_TASK,
  MEDIA_TOOL_VIDEO,
} from '../contracts.js'

export {
  DEFAULT_MEDIA_ENDPOINT,
  DEFAULT_TASK_ENDPOINT,
  MEDIA_SETTINGS_FIELDS,
  MEDIA_TOOL_SLOT,
  MAX_PROMPT_CHARS,
  POLL_INTERVAL_MS,
  boundText,
  defaultFetchTask,
  defaultFetchTaskUrl,
  defaultMediaUrl,
  firstDefined,
  firstSafeUrl,
  initialPollState,
  isActiveStatus,
  isSafeMediaUrl,
  mediaCardModel,
  mediaTaskOf,
  mediaUrl,
  normalizeFetchedTask,
  pollReducer,
  settingsDraft,
  shouldPoll,
} from './model.js'

export { mediaClientEn, mediaClientZh, resolveMediaT } from './locale.js'
export { MEDIA_CLIENT_STYLES } from './styles.js'
export { MediaGenerationRow, mountMediaToolViews } from './views.js'
export { MediaSettingsCard } from './settings.js'
