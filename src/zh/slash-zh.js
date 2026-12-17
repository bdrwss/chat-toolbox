/**
 * Display-only Chinese descriptions for the `/` slash menu — public facade.
 *
 * The implementation lives in the cohesive `./slash/` module group:
 *   dict.js   built-in dictionary, override merge, translation resolution, built-ins
 *   rows.js   pure menu-row span classification
 *   live.js   shared live toggle state + refresh hook
 *   guard.js  the DOM display-layer guard (MutationObserver)
 *
 * This facade re-exports the public surface so existing importers (client.js,
 * settings-page.js, tests) keep a single stable entry point. The feature never
 * edits SKILL.md, the host catalog, or RPC payloads, so skill/command behavior is
 * unchanged; names, aliases, icons, and proper nouns stay verbatim.
 */
export {
  SLASH_ZH_DEFAULTS,
  isBuiltinCommand,
  mergeSlashDict,
  translateDescription,
  isUntranslatedRow,
} from './slash/dict.js'
export { classifySpans } from './slash/rows.js'
export { getSlashLive, setSlashLive, addSlashRefreshHook } from './slash/live.js'
export { mountSlashZhGuard } from './slash/guard.js'