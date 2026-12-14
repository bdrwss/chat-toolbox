// A separate child fiber owns each feature's slots, subscriptions and effects.
// Queue replacement behind disposal so rapid switches cannot duplicate keyed slots.
export function createFeatureScopes(ctx) {
  const entries = new Map()
  let closed = false
  const set = (name, key, mount) => {
    if (closed || entries.get(name)?.key === key) return
    const previous = entries.get(name)
    const entry = { key }
    entries.set(name, entry)
    entry.ready = (async () => {
      if (previous) {
        await previous.ready
        await previous.fiber?.dispose()
      }
      if (closed || !key || entries.get(name) !== entry) return
      entry.fiber = ctx.inject(['slots'], scope => mount(scope))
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
