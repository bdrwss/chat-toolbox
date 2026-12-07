/**
 * Batch queue for conversation-area machine translation.
 *
 * The chat transcript streams: the same row can change several times per second,
 * and React re-renders can re-create text. The queue therefore
 * - coalesces a burst into one batch after a short quiet window,
 * - never asks twice for the same text (cache + in-flight merge),
 * - keeps at most two batches in flight and eight batches per minute,
 * - reports every batch item back through `onResult`, so a single failure cannot
 *   starve the rest of the batch.
 *
 * Transport-agnostic: `translate(texts, signal)` resolves to either the Remote
 * envelope (`{ ok, value: { translations } }`) or a plain `{ translations }` /
 * array result, which keeps the queue unit-testable without a Host.
 */

/** Extract `[{ text, zh, error }]` from any supported transport result. */
function translationsOf(response) {
  if (Array.isArray(response)) return response
  if (!response || typeof response !== 'object') return []
  if ('ok' in response) {
    if (response.ok !== true) {
      const code = response.error?.code ?? response.error?.message ?? 'unavailable'
      const error = new Error('translation request rejected')
      error.code = String(code)
      throw error
    }
    return response.value?.translations ?? []
  }
  return response.translations ?? []
}

/** Map a thrown error onto the result codes the client understands. */
export function translationErrorCode(error) {
  const code = typeof error?.code === 'string' ? error.code : ''
  const message = typeof error?.message === 'string' ? error.message : ''
  if (/TRANSLATION_TIMEOUT|TIMEOUT|ABORT/i.test(code) || /timeout|timed out/i.test(message)) return 'timeout'
  if (/TRANSLATION_UNAVAILABLE|UNAVAILABLE|SESSION_INACTIVE/i.test(code)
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
 * @param {() => number} [options.now]
 */
export function createChatZhQueue(options = {}) {
  const {
    translate,
    onResult = () => {},
    debounceMs = 350,
    batchSize = 20,
    concurrency = 2,
    maxPerMinute = 8,
    cacheLimit = 2000,
    now = () => Date.now(),
    setTimer = (fn, ms) => setTimeout(fn, ms),
    clearTimer = id => clearTimeout(id),
  } = options

  const cache = new Map()
  const pending = new Set()
  const inflight = new Set()
  const controllers = new Set()
  const requestTimes = []
  let timer = null
  let active = 0
  let requests = 0
  let disposed = false

  const cacheGet = text => cache.get(text)
  const cacheSet = (text, zh) => {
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
    if (disposed || timer !== null) return
    timer = setTimer(() => {
      timer = null
      pump()
    }, delay ?? debounceMs)
  }

  const run = async (batch) => {
    const controller = typeof AbortController === 'function' ? new AbortController() : null
    if (controller) controllers.add(controller)
    try {
      const response = await translate(batch, controller?.signal)
      const byText = new Map()
      for (const item of translationsOf(response)) {
        if (!item || typeof item.text !== 'string') continue
        byText.set(item.text, item)
      }
      for (const text of batch) {
        if (disposed) return
        const item = byText.get(text)
        const zh = item && typeof item.zh === 'string' ? item.zh.trim() : ''
        if (zh !== '') {
          cacheSet(text, zh)
          onResult(text, zh, null)
        } else {
          onResult(text, null, item?.error ?? 'failed')
        }
      }
    } catch (error) {
      if (!disposed) {
        const code = translationErrorCode(error)
        for (const text of batch) onResult(text, null, code)
      }
    } finally {
      if (controller) controllers.delete(controller)
      for (const text of batch) inflight.delete(text)
      active = Math.max(0, active - 1)
      if (!disposed) pump()
    }
  }

  function pump() {
    if (disposed) return
    while (active < concurrency && pending.size > 0) {
      const delay = rateDelay()
      if (delay > 0) { schedule(delay); return }
      const batch = [...pending].slice(0, batchSize)
      for (const text of batch) {
        pending.delete(text)
        inflight.add(text)
      }
      requestTimes.push(now())
      requests += 1
      active += 1
      void run(batch)
    }
  }

  return {
    /** Queue one fragment; duplicates, cached texts, and in-flight texts are ignored. */
    enqueue(text) {
      if (disposed || typeof text !== 'string' || text === '') return
      if (cache.has(text) || pending.has(text) || inflight.has(text)) return
      pending.add(text)
      schedule()
    },
    /** Cached translation for one fragment, or undefined. */
    get: cacheGet,
    /** Flush the quiet window early (tests and the disposal path). */
    flush() {
      if (disposed) return
      if (timer !== null) { clearTimer(timer); timer = null }
      pump()
    },
    stats() {
      return { requests, cached: cache.size, pending: pending.size, inflight: inflight.size, active }
    },
    dispose() {
      disposed = true
      if (timer !== null) { clearTimer(timer); timer = null }
      pending.clear()
      for (const controller of controllers) {
        try { controller.abort() } catch { /* ignore */ }
      }
      controllers.clear()
    },
  }
}