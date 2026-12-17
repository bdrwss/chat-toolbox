/**
 * Batch queue for conversation-area machine translation.
 *
 * The chat transcript streams: the same row can change several times per second,
 * and React re-renders can re-create text. The queue therefore
 * - coalesces a burst into one batch after a short quiet window,
 * - never asks twice for the same text (cache + in-flight merge),
 * - keeps at most two batches in flight and eight batches per minute,
 * - reports every batch item back through `onResult`, so a single failure cannot
 *   starve the rest of the batch,
 * - backs off a fragment that failed to translate (longer after each failure,
 *   parked for good after too many) and pauses every request for a while after a
 *   batch the Host rejected outright, so a missing translator service or a dead
 *   endpoint can never turn into an endless retry loop.
 *
 * `cancel` (the feature was switched off) drops the queued work and aborts the
 * request in flight without recording a failure; `clear` (a new target language)
 * forgets every translation; `reset` (the translator came back) gives every
 * parked fragment a fresh start.
 *
 * Transport-agnostic: `translate(texts, signal)` resolves to either the Remote
 * envelope (`{ ok, value: { translations } }`) or a plain `{ translations }` /
 * array result, which keeps the queue unit-testable without a Host.
 */

/** Quiet time before a failed fragment is asked again; indexed by failures so far. */
export const CHAT_ZH_RETRY_DELAYS = Object.freeze([15_000, 60_000, 300_000, 900_000, 3_600_000])
/** After this many failures a fragment waits for an explicit `reset()`. */
export const CHAT_ZH_MAX_ATTEMPTS = 6
/** How long every request waits after a batch the Host rejected outright. */
export const CHAT_ZH_BREAKER_MS = 60_000
/** Consecutive rejected batches (other than "service unavailable") before the same pause. */
const REJECTED_BATCHES_BEFORE_PAUSE = 3

function rejectResponse(error) {
  const code = error?.code ?? error?.message ?? 'unavailable'
  const rejection = new Error('translation request rejected')
  rejection.code = String(code)
  return rejection
}

/** Extract `[{ text, zh, error }]` from any supported transport result. */
function translationsOf(response) {
  if (Array.isArray(response)) return response
  if (!response || typeof response !== 'object') return []
  if ('ok' in response) {
    if (response.ok !== true) {
      throw rejectResponse(response.error)
    }
    return response.value?.translations ?? []
  }
  return response.translations ?? []
}

/** Map a thrown error onto the result codes the client understands. */
export function translationErrorCode(error) {
  const code = typeof error?.code === 'string' ? error.code.toUpperCase().replaceAll('-', '_') : ''
  const message = typeof error?.message === 'string' ? error.message : ''
  if (/TRANSLATION_TIMEOUT|TIMEOUT|ABORT/i.test(code) || /timeout|timed out/i.test(message)) return 'timeout'
  if (/SESSION_REQUIRED|SESSION_INACTIVE|FORBIDDEN|BAD_REQUEST/i.test(code)) return 'session'
  if (/TRANSLATION_UNAVAILABLE|UNAVAILABLE/i.test(code)
    || /unavailable|not configured|not available|fetch failed|ENOTFOUND|ECONN/i.test(message)) return 'unavailable'
  return 'failed'
}

/**
 * @param {object} options
 * @param {(texts: string[], signal?: AbortSignal) => Promise<unknown>} options.translate
 * @param {(text: string, zh: string | null, error: string | null) => void} [options.onResult]
 * @param {number} [options.debounceMs] quiet window before a batch flushes
 * @param {number} [options.batchSize]
 * @param {number} [options.concurrency]
 * @param {number} [options.maxPerMinute]
 * @param {number} [options.cacheLimit]
 * @param {readonly number[]} [options.retryDelays]
 * @param {number} [options.maxAttempts]
 * @param {number} [options.breakerMs]
 * @param {() => number} [options.now]
 */
export function createChatZhQueue(options = {}) {
  const {
    translate,
    onResult = () => {},
    debounceMs = 350,
    breakerMs = CHAT_ZH_BREAKER_MS,
    now = () => Date.now(),
    setTimer = (fn, ms) => setTimeout(fn, ms),
    clearTimer = id => clearTimeout(id),
  } = options

  const positive = (n, fallback) => Number.isSafeInteger(n) && n > 0 ? n : fallback
  const batchSize = positive(options.batchSize, 20)
  const concurrency = positive(options.concurrency, 2)
  const maxPerMinute = positive(options.maxPerMinute, 8)
  const maxAttempts = positive(options.maxAttempts, CHAT_ZH_MAX_ATTEMPTS)
  const cacheLimit = options.cacheLimit === 0 ? 0 : positive(options.cacheLimit, 2000)
  const retryDelays = Array.isArray(options.retryDelays) && options.retryDelays.length
    && options.retryDelays.every(delay => Number.isFinite(delay) && delay >= 0) ? options.retryDelays : CHAT_ZH_RETRY_DELAYS
  const cache = new Map()
  const pending = new Set()
  const inflight = new Set()
  /** Failures so far, per text; a fragment stops being retried after `maxAttempts`. */
  const attempts = new Map()
  /** text -> earliest time it may be asked again; a parked fragment is due once that time passes. */
  const parked = new Map()
  const controllers = new Set()
  const requestTimes = []
  /** Bumped by cancellation or `clear()`: a batch started under an older generation is discarded. */
  let generation = 0
  /** No request leaves before this time (a batch the Host rejected outright). */
  let breakerUntil = 0
  let rejectedBatches = 0
  let timer = null
  let wakeTimer = null
  let wakeAt = null
  let active = 0
  let requests = 0
  let disposed = false
  const failures = new Map()
  let lastSkipped = 0

  function report(text, zh, error) {
    if (error) failures.set(text, error)
    else failures.delete(text)
    // A detached view must not turn a successful batch into a transport error.
    try { onResult(text, zh, error) } catch { /* Continue with the next fragment. */ }
  }

  function noteSkipped(count) {
    if (Number.isSafeInteger(count) && count >= 0) lastSkipped = count
  }
  const cacheGet = text => cache.get(text)
  const cacheSet = (text, zh) => {
    attempts.delete(text)
    parked.delete(text)
    if (cache.has(text)) cache.delete(text)
    cache.set(text, zh)
    while (cache.size > cacheLimit) {
      const oldest = cache.keys().next().value
      cache.delete(oldest)
    }
  }

  const rateDelay = () => {
    const cutoff = now() - 60000
    while (requestTimes.length > 0 && requestTimes[0] <= cutoff) requestTimes.shift()
    if (requestTimes.length < maxPerMinute) return 0
    return Math.max(250, requestTimes[0] + 60000 - now())
  }

  const schedule = (delay) => {
    if (disposed || !pending.size || timer !== null) return
    timer = setTimer(() => {
      timer = null
      pump()
    }, delay ?? debounceMs)
  }

  /** Remember a failure: wait longer after each one, and stop after `maxAttempts`. */
  const park = (text) => {
    const count = (attempts.get(text) ?? 0) + 1
    attempts.set(text, count)
    parked.set(text, count >= maxAttempts ? Infinity : now() + retryDelays[Math.min(count, retryDelays.length) - 1])
    // run() arms one wake timer after parking the entire batch.
  }

  const clearWake = () => {
    if (wakeTimer !== null) { clearTimer(wakeTimer); wakeTimer = null }
    wakeAt = null
  }

  /** One timer for the next moment anything can move again (breaker or parked fragment). */
  const scheduleWake = () => {
    if (disposed) return
    const time = now()
    let earliest = breakerUntil > time ? breakerUntil : Infinity
    if (earliest === Infinity) {
      for (const notBefore of parked.values()) {
        if (notBefore < earliest) earliest = notBefore
      }
    }
    if (earliest === Infinity) { clearWake(); return }
    if (wakeTimer !== null && wakeAt <= earliest) return
    clearWake()
    wakeAt = earliest
    wakeTimer = setTimer(() => {
      wakeTimer = null
      wakeAt = null
      releaseDue()
    }, Math.max(0, earliest - time))
  }

  /** Move every parked fragment whose wait is over back into the queue. */
  const releaseDue = () => {
    if (disposed) return
    const time = now()
    if (breakerUntil > time) { scheduleWake(); return }
    breakerUntil = 0
    for (const [text, notBefore] of parked) {
      if (notBefore > time) continue
      parked.delete(text)
      if (!cache.has(text) && !inflight.has(text)) pending.add(text)
    }
    scheduleWake()
    schedule()
  }

  const run = async (batch, startedAt) => {
    const controller = typeof AbortController === 'function' ? new AbortController() : null
    if (controller) controllers.add(controller)
    try {
      const response = await translate(batch, controller?.signal)
      // The target language changed while this batch was in flight: what came back
      // is for the old target, so it must not be cached or shown.
      if (startedAt !== generation) return
      const byText = new Map()
      const value = response && typeof response === 'object' && 'ok' in response ? response.value : response
        ?? (Array.isArray(response) ? response : undefined)
      noteSkipped(value?.skipped)
      for (const item of translationsOf(response)) {
        if (!item || typeof item.text !== 'string') continue
        byText.set(item.text, item)
      }
      rejectedBatches = 0
      for (const text of batch) {
        if (startedAt !== generation) return
        const item = byText.get(text)
        const zh = item && typeof item.zh === 'string' ? item.zh.trim() : ''
        if (zh !== '') {
          cacheSet(text, zh)
          report(text, zh, null)
        } else {
          park(text)
          report(text, null, item?.error ?? 'failed')
        }
      }
    } catch (error) {
      // An aborted request is the user switching the feature off, not a failure.
      if (startedAt === generation) {
        const code = translationErrorCode(error)
        if (code === 'unavailable') breakerUntil = now() + breakerMs
        else if (++rejectedBatches >= REJECTED_BATCHES_BEFORE_PAUSE) breakerUntil = now() + breakerMs
        for (const text of batch) {
          if (startedAt !== generation) return
          park(text)
          report(text, null, code)
        }
      }
    } finally {
      // An old completion cannot free a slot or remove a duplicate belonging
      // to the next target. Some transports ignore the abort signal entirely.
      if (startedAt === generation) {
        if (controller) controllers.delete(controller)
        for (const text of batch) inflight.delete(text)
        active--
        scheduleWake()
        pump()
      }
    }
  }

  function pump() {
    if (disposed) return
    if (breakerUntil > now()) { scheduleWake(); return }
    while (active < concurrency && pending.size > 0) {
      const delay = rateDelay()
      if (delay > 0) { schedule(delay); return }
      const batch = []
      for (const text of pending) {
        batch.push(text)
        pending.delete(text)
        inflight.add(text)
        if (batch.length >= batchSize) break
      }
      requestTimes.push(now())
      requests += 1
      active += 1
      void run(batch, generation)
    }
  }

  function cancel() {
    generation++
    if (timer !== null) { clearTimer(timer); timer = null }
    clearWake()
    pending.clear()
    inflight.clear()
    attempts.clear()
    parked.clear()
    failures.clear()
    lastSkipped = 0
    breakerUntil = rejectedBatches = active = 0
    // Keep the rolling rate limit across switches, including aborted calls.
    const interrupted = [...controllers]
    controllers.clear()
    for (const controller of interrupted) controller.abort()
  }

  return {
    /**
     * Queue one fragment. Duplicates, cached texts, and in-flight texts are
     * ignored, and a fragment that failed keeps its waiting time.
     */
    enqueue(text) {
      if (disposed || typeof text !== 'string' || text === '') return
      if (cache.has(text) || pending.has(text) || inflight.has(text)) return
      const due = parked.get(text)
      if (due !== undefined && due > now()) return
      if (due !== undefined) parked.delete(text)
      if (breakerUntil > now()) {
        // The queue is paused: keep the fragment for the moment the pause ends.
        parked.set(text, 0)
        scheduleWake()
        return
      }
      pending.add(text)
      schedule()
    },
    /** Cached translation for one fragment, or undefined. */
    get: cacheGet,
    /** Flush the quiet window early (tests and the disposal path). */
    flush() {
      if (disposed) return
      if (timer !== null) { clearTimer(timer); timer = null }
      releaseDue()
      pump()
    },
    stats() {
      return {
        requests, cached: cache.size, pending: pending.size, inflight: inflight.size, active,
        parked: parked.size, breaker: breakerUntil > now(), failed: failures.size, skipped: lastSkipped,
      }
    },
    /** The feature was switched off: drop queued work and abort the request in flight. */
    cancel,
    /** A new target language invalidates all cached and outstanding translations. */
    clear() {
      cache.clear()
      cancel()
    },
    /** The translator came back: every parked fragment starts over. */
    reset() {
      breakerUntil = 0
      rejectedBatches = 0
      failures.clear()
      for (const text of parked.keys()) {
        if (!cache.has(text) && !inflight.has(text)) pending.add(text)
      }
      attempts.clear()
      parked.clear()
      clearWake()
      schedule()
    },
    dispose() {
      disposed = true
      cancel()
    },
  }
}
