import { dirname } from 'node:path'
import { mkdirSync, appendFileSync } from 'node:fs'
import { RemoteError } from '@deepseek-ai/dsh-typert-protocol'
import { failure } from '../shared/remote-error.js'
import { readJson, writeJson } from '../shared/json-store.js'
import { readLive as readConfigValue } from '../config/retention-settings.js'
import { normalizeChatZhTarget } from './chat/target.js'
import { protectChatText } from './chat/classify.js'
import { advisorMaxCalls, featureFlags } from '../config/domains.js'
import { readMediaConfig } from '../media/config.js'

/** One translation batch stays small so a burst never becomes a long request. */
const CHAT_ZH_MAX_BATCH = 20
/** Per-fragment cap; longer values are reported as skipped instead of truncated mid-word. */
const CHAT_ZH_MAX_CHARS = 1200
/**
 * A fragment that starts with this marker is a client diagnostics frame, not text to
 * translate: it is dropped from the batch and never reaches the translator.
 */
const CHAT_ZH_PROBE_PREFIX = '\u0001probe:'
/** Map one translator failure onto the per-item codes the client can act on. */
export function translationFailureCode(error) {
  const code = typeof error?.code === 'string' ? error.code.toUpperCase().replaceAll('-', '_') : ''
  const message = typeof error?.message === 'string' ? error.message : ''
  if (/TIMEOUT/i.test(code) || /timeout|timed out/i.test(message)) return 'timeout'
  if (/SESSION_REQUIRED|SESSION_INACTIVE|FORBIDDEN|BAD_REQUEST/i.test(code)) return 'session'
  if (/UNAVAILABLE|INACTIVE/i.test(code)
    || /unavailable|not configured|not available|fetch failed|ENOTFOUND|ECONN/i.test(message)) return 'unavailable'
  return 'failed'
}

function readToggle(raw) {
  return readConfigValue(raw) !== false
}

function dictionaryEntries(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  return Object.fromEntries(Object.entries(raw).filter(([key, value]) => key && typeof value === 'string' && value))
}

/** A missing, replaced or malformed dictionary must not keep the old cache alive. */
function readDictionary(path, cache) {
  return readJson(path, cache, raw => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Expected a dictionary')
    return dictionaryEntries(raw)
  }, {})
}

/** The configured conversation translation target when it is a valid tag, else `zh-CN`. */
function configuredChatZhTarget(config) {
  return normalizeChatZhTarget(readConfigValue(config?.chatZhTarget)) ?? 'zh-CN'
}

/** True when the optional translator service is mounted with the two calls the Chinese layers need. */
function hasTranslator(translator) {
  return Boolean(translator && typeof translator.resolve === 'function' && typeof translator.translate === 'function')
}

/**
 * Append-only diagnostics writer for `translateChat`. Without a path it is a no-op, so
 * the default (logging off) never touches the filesystem.
 * @param {string | undefined} path
 */
function createChatZhLogger(path) {
  if (path === undefined) return () => { /* logging is opt-in */ }
  return (payload) => {
    try {
      mkdirSync(dirname(path), { recursive: true })
      appendFileSync(path, `${JSON.stringify(payload)}\n`, 'utf8')
    } catch { /* diagnostics only */ }
  }
}

export const withTranslation = Base => class TranslationHost extends Base {
  translator() {
    if (!readToggle(this.config?.zhEnabled) || readConfigValue(this.config?.translatorMode) === 'dictionary') return undefined
    return this.ctx.get('translator')
  }

  readSlashZhOverrides() {
    this.slashZhCache = readDictionary(this.slashZhOverridesPath, this.slashZhCache)
    return this.slashZhCache.value
  }

  readChatZhDict() {
    this.chatZhCache = readDictionary(this.chatZhDictPath, this.chatZhCache)
    return this.chatZhCache.value
  }

  /** Read one string config field, tolerating schemastery refs and plain values. */
  readConfigString(raw, fallback, allowed) {
    const value = readConfigValue(raw)
    if (typeof value !== 'string' || value.trim() === '') return fallback
    const trimmed = value.trim()
    return allowed === undefined || allowed.includes(trimmed) ? trimmed : fallback
  }

  /**
   * Live UI toggles for the client; re-read on every query so settings changes apply at once.
   * `chatZhTranslator` tells the client whether the translator service is mounted, and
   * `chatZhTarget` is always a validated language tag (`zh-CN` when the setting is not).
   */
  async uiOptions(signal) {
    signal?.throwIfAborted()
    this.syncExpertPresets()
    const flags = featureFlags(this.config); this.syncCodingDiagnostics?.()
    return {
      ...flags,
      slashMenuZh: readToggle(this.config?.zhEnabled) && readToggle(this.config?.slashMenuZh),
      slashZhOverrides: flags.zhEnabled ? this.readSlashZhOverrides() : {},
      chatZh: readToggle(this.config?.zhEnabled) && readToggle(this.config?.chatZh),
      chatZhMode: this.readConfigString(this.config?.chatZhMode, 'bilingual', ['bilingual', 'zh']),
      chatZhTarget: configuredChatZhTarget(this.config),
      chatZhTranslator: flags.zhEnabled ? hasTranslator(this.translator()) : false,
      translatorMode: readConfigValue(this.config?.translatorMode) === 'dictionary' ? 'dictionary' : 'host',
      chatZhDict: flags.zhEnabled ? this.readChatZhDict() : {},
      ...readMediaConfig(this.config),
      advisorMaxCalls: advisorMaxCalls(this.config),
      advisorModel: this.readConfigString(this.config?.advisorModel, '', undefined),
      reviewModel: this.readConfigString(this.config?.reviewModel, '', undefined),
    }
  }

  /**
   * Enumerate every slash-menu row for a session: host/plugin commands plus the
   * skill catalog, each with its source description. This is the data behind the
   * menu, so a scan covers rows even while the menu is closed.
   *
   * Skills come from the same Session-addressed catalog the menu reads
   * (`skills/list` → `sessionSkillCatalog`): it resolves the session's cwd and
   * preset scope and keeps only user-invocable skills. The root `skills`
   * registry is the wrong view — the Web composition disables the host
   * `skill-filesystem` row and each preset owns local discovery — so reading it
   * reported only the host-plane runtime skills and missed every preset skill
   * the menu shows.
   */
  async scanSlash(request, signal) {
    signal?.throwIfAborted()
    if (!readToggle(this.config?.zhEnabled)) throw failure('disabled', 'Chinese tools are turned off')
    const sessionId = typeof request?.sessionId === 'string' ? request.sessionId : undefined
    const rows = []
    const seen = new Set()
    const push = (source, name, description) => {
      if (typeof name !== 'string' || name === '') return
      const key = `${source}:${name}`
      if (seen.has(key)) return
      seen.add(key)
      rows.push({ source, name, description: typeof description === 'string' ? description : '' })
    }
    // A catalog we cannot read makes the scan incomplete. Reporting it beats the
    // old behaviour: skipping commands and claiming "0 untranslated".
    let incomplete = false
    try {
      // Commands are the data behind the menu's command rows. Resolve the exact
      // receiving agent when the session has one (the menu calls commands.list
      // with that same agent, so scoped shadows agree). When no live agent is
      // registered — a cold, archived or just-opened session — fall back to the
      // global command view instead of dropping every command. commands.list(
      // undefined) returns the global layer, which is where plugin commands such
      // as /timeline live; the previous agent-only guard silently omitted them.
      const agent = sessionId === undefined ? undefined : this.ctx.agents?.get?.(sessionId)
      const commands = this.ctx.get('commands')
      if (typeof commands?.list === 'function') {
        try {
          signal?.throwIfAborted()
          for (const descriptor of commands.list(agent)) {
            push('command', descriptor?.name, descriptor?.description)
          }
        } catch (error) {
          if (signal?.aborted) throw error
          incomplete = true
        }
      } else {
        incomplete = true
      }
      // Skills come from the same Session-addressed catalog the menu reads.
      for (const summary of await this.scanSkills(sessionId, signal)) {
        push('skill', summary?.name, summary?.description)
      }
      // Carry the persisted dictionary so the client can reconcile translations over
      // the same proven RPC, independent of the uiOptions poll and of the GUI origin.
      return { rows, overrides: this.readSlashZhOverrides(), incomplete }
    } catch (error) {
      if (error instanceof RemoteError) throw error
      throw failure('scan-failed', error instanceof Error ? error.message : 'Failed to scan the slash catalog')
    }
  }

  /**
   * Skill rows visible to one session, preferring the Session-addressed catalog
   * that serves the slash menu so the scan and the menu agree. Falls back to the
   * host registry when that service is absent (non-Web compositions) or when the
   * session cannot be inspected; an aborted request is never swallowed.
   * @param {string|undefined} sessionId session whose cwd and preset select the view
   * @param {AbortSignal|undefined} signal caller lifetime
   * @returns {Promise<Array<{name:string, description?:string}>>}
   */
  async scanSkills(sessionId, signal) {
    const catalog = this.ctx.get('sessionSkillCatalog')
    if (sessionId !== undefined && typeof catalog?.list === 'function') {
      try {
        const value = await catalog.list({ sessionId }, signal)
        return Array.isArray(value?.skills) ? value.skills : []
      } catch (error) {
        if (signal?.aborted) throw error
        // An unknown session or a cold catalog degrades to the host registry below.
      }
    }
    const skills = this.ctx.get('skills')
    if (typeof skills?.list !== 'function') return []
    const summaries = await skills.list({ sessionId, signal })
    return Array.isArray(summaries) ? summaries : []
  }

  /**
   * Machine-translate untranslated descriptions to Simplified Chinese through the
   * optional translator service (anonymous Bing by default; no API key or tokens).
   * Rejects with translator-unavailable when the service is not mounted.
   */
  async translateSlash(request, signal) {
    signal?.throwIfAborted()
    if (!readToggle(this.config?.zhEnabled)) throw failure('disabled', 'Chinese tools are turned off')
    const translator = this.translator()
    if (!translator || typeof translator.resolve !== 'function' || typeof translator.translate !== 'function') {
      throw failure('translator-unavailable', 'The translator service is not available; enable the translation plugin to use Translate.')
    }
    const all = Array.isArray(request?.items) ? request.items : []
    const items = all.slice(0, 60)
    // Count every item that will not be translated: those beyond the batch cap
    // plus empty-description / nameless rows dropped below. This matches
    // translateChat's "skipped = everything not sent" convention.
    let skipped = Math.max(0, all.length - items.length)
    const translations = []
    for (const item of items) {
      signal?.throwIfAborted()
      const text = typeof item?.description === 'string' ? item.description : ''
      if (text === '' || typeof item?.name !== 'string') { skipped += 1; continue }
      const spec = translator.resolve({ text, targetLanguage: 'zh-CN' })
      const zh = await translator.translate(spec, signal)
      translations.push({ source: item.source === 'skill' ? 'skill' : 'command', name: item.name, zh: String(zh ?? '') })
    }
    // Explicit truncation count so the client can tell the user rather than silently drop.
    return { translations, skipped }
  }

  /**
   * Machine-translate conversation row fragments through the optional translator
   * service (anonymous Bing by default: no API key, no Session writes).
   *
   * Each fragment is resolved and translated on its own with its own try/catch, so a
   * timeout on one row cannot drop the rest of the batch; the result reports a
   * `zh: null` plus an error code per failure. The batch is capped at
   * `CHAT_ZH_MAX_BATCH` fragments of at most `CHAT_ZH_MAX_CHARS` characters each;
   * anything beyond that is counted in `skipped` rather than sent.
   *
   * While `chatZh` is off the call answers with an empty result and touches neither
   * the translator nor the log. `\u0001probe:` frames are a client diagnostics channel:
   * they are dropped from the batch and never translated, while the real fragments in
   * the same request still go through; a request carrying only probes answers
   * `{ translations: [], skipped: 0 }` without contacting the translator. The target
   * language is `request.target` when it is a valid tag (see `normalizeChatZhTarget`),
   * else the configured one, else `zh-CN`.
   *
   * Diagnostics are opt-in: nothing is written unless `DSH_CHAT_TOOLBOX_TRANSLATE_LOG`
   * is exactly `1` when the call arrives. Even then `this.chatZhLogPath` receives
   * metadata only (timestamps, event names, counts, target language), never a
   * fragment's text or a probe's payload.
   */
  activeChatTranslationSession(sessionId) {
    if (typeof sessionId !== 'string' || sessionId.trim() === '') {
      throw failure('bad-request', 'An active sessionId is required for durable translation')
    }
    const id = sessionId.trim()
    this.assertSessionAccess?.(id)
    const agent = this.ctx.agents?.get?.(id)
    if (!agent) throw failure('session-inactive', 'The conversation for translation is not active')
    return id
  }

  async translateChat(request, signal) {
    signal?.throwIfAborted()
    const entries = Array.isArray(request?.texts) ? request.texts : []
    if (!readToggle(this.config?.chatZh) || !readToggle(this.config?.zhEnabled) || readConfigValue(this.config?.translatorMode) === 'dictionary') {
      return { translations: [], skipped: entries.filter(value => typeof value === 'string').length }
    }
    const debug = createChatZhLogger(
      process.env.DSH_CHAT_TOOLBOX_TRANSLATE_LOG === '1' ? this.chatZhLogPath : undefined,
    )
    debug({ at: Date.now(), event: 'enter', raw: Array.isArray(request?.texts) ? request.texts.length : -1 })
    const isProbe = value => typeof value === 'string' && value.startsWith(CHAT_ZH_PROBE_PREFIX)
    const probes = entries.filter(isProbe)
    const raw = entries.filter(value => !isProbe(value))
    // A probe's payload stays out of the log; only its size is recorded.
    for (const probe of probes) {
      debug({ at: Date.now(), event: 'probe', bytes: Buffer.byteLength(probe.slice(CHAT_ZH_PROBE_PREFIX.length), 'utf8') })
    }
    if (probes.length > 0 && raw.length === 0) return { translations: [], skipped: 0 }
    const translator = this.translator()
    if (!hasTranslator(translator)) {
      debug({ at: Date.now(), event: 'unavailable' })
      throw failure('translator-unavailable', 'The translator service is not available; enable the translation plugin to use conversation Chinese.')
    }
    const target = normalizeChatZhTarget(request?.target) ?? configuredChatZhTarget(this.config)
    const requestedSession = typeof request?.sessionId === 'string' && request.sessionId.trim() !== ''
      ? request.sessionId.trim()
      : undefined
    let sessionId
    const texts = []
    for (const value of raw) {
      if (typeof value !== 'string') continue
      const text = value.trim()
      if (text === '' || text.length > CHAT_ZH_MAX_CHARS) continue
      if (texts.length >= CHAT_ZH_MAX_BATCH) break
      if (!texts.includes(text)) texts.push(text)
    }
    const skipped = Math.max(0, raw.length - texts.length)
    debug({ at: Date.now(), event: 'call', count: texts.length, target })
    const translations = []
    for (const text of texts) {
      signal?.throwIfAborted()
      const protectedText = protectChatText(text)
      try {
        let translated
        try {
          const spec = translator.resolve({
            text: protectedText.text,
            targetLanguage: target,
            ...(sessionId === undefined ? {} : { sessionId }),
          })
          translated = await translator.translate(spec, signal)
        } catch (error) {
          if (signal?.aborted) throw error
          const code = typeof error?.code === 'string' ? error.code : ''
          // Paid official routes require a durable active Session. Anonymous
          // routes stay stateless unless they explicitly ask for one.
          if (code !== 'TRANSLATION_SESSION_REQUIRED' || requestedSession === undefined || sessionId !== undefined) throw error
          sessionId = this.activeChatTranslationSession(requestedSession)
          const spec = translator.resolve({ text: protectedText.text, targetLanguage: target, sessionId })
          translated = await translator.translate(spec, signal)
        }
        const zh = protectedText.restore(typeof translated === 'string' ? translated : '')
        if (zh === null || zh === '') translations.push({ text, zh: null, error: 'failed' })
        else translations.push({ text, zh })
      } catch (error) {
        if (signal?.aborted) throw error
        translations.push({ text, zh: null, error: translationFailureCode(error) })
      }
    }
    debug({ at: Date.now(), event: 'done', ok: translations.filter(item => item.zh !== null).length, failed: translations.filter(item => item.zh === null).length })
    return { translations, skipped }
  }

  /** Merge overrides into the user slash-zh.json dictionary, persist, and return the merged map. */
  async saveSlashOverrides(request, signal) {
    signal?.throwIfAborted()
    if (!readToggle(this.config?.zhEnabled)) throw failure('disabled', 'Chinese tools are turned off')
    try {
      const current = readDictionary(this.slashZhOverridesPath)
      if (current.error) throw current.error
      const merged = { ...current.value, ...dictionaryEntries(request?.entries) }
      writeJson(this.slashZhOverridesPath, merged)
      this.slashZhCache = null
      return { overrides: merged }
    } catch (error) {
      throw failure('save-failed', error instanceof Error ? error.message : 'Failed to write the slash dictionary')
    }
  }

}
