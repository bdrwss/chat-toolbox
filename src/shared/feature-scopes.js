// A separate child fiber owns each feature's slots, subscriptions and effects.
// Queue replacement behind disposal so rapid switches cannot duplicate keyed slots.
export function createFeatureScopes(ctx) {
  const entries = new Map()
  let closed = false
  /**
   * `set(name, key, deps, mount)` creates a child fiber for one feature. `deps`
   * are declared up front so the mount callback already receives a context that
   * has them. Never return `ctx.inject(...)` from a mount callback: cordis reads
   * the return value as the effect's cleanup function and throws "Invalid
   * effect", which silently drops the whole feature (this is exactly how the
   * model-menu enhancers disappeared). The nested injection is done here, where
   * the returned value is the fiber we await, not an effect callback result.
   */
  const set = (name, key, deps, mount) => {
    // Backward-compatible 3-argument form: set(name, key, mount).
    if (typeof deps === 'function' && mount === undefined) {
      mount = deps
      deps = undefined
    }
    if (closed || entries.get(name)?.key === key) return
    if (deps === undefined || deps === null) deps = ['slots']
    else if (!Array.isArray(deps) || !deps.includes('slots')) deps = ['slots', ...deps]
    const previous = entries.get(name)
    const entry = { key }
    entries.set(name, entry)
    entry.ready = (async () => {
      if (previous) {
        await previous.ready
        await previous.fiber?.dispose()
      }
      if (closed || !key || entries.get(name) !== entry) return
      entry.fiber = ctx.inject(deps, scope => mount(scope))
      await entry.fiber
    })().catch(() => console.warn('chat-toolbox: unavailable client surface', name))
  }
  const dispose = async () => {
    closed = true
    await Promise.allSettled([...entries.values()].map(async entry => {
      await entry.ready
      await entry.fiber?.dispose()
    }))
    entries.clear()
  }
  return { set, dispose }
}
