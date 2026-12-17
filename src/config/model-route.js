/** Only the first slash separates the provider from its opaque model id. */
export function parseModelRoute(value) {
  if (typeof value !== 'string') return undefined
  const at = value.indexOf('/')
  if (at <= 0) return undefined
  const provider = value.slice(0, at).trim()
  const model = value.slice(at + 1).trim()
  if (!provider || !model || /[\r\n]/u.test(value)) return undefined
  return { provider, model }
}

/** Keep identical providers and models in the same order in both pickers. */
export function modelGroups(groups) {
  const byId = new Map(), seen = new Set()
  for (const raw of Array.isArray(groups) ? groups : []) {
    const id = raw?.id
    if (typeof id !== 'string' || !id.trim() || id.includes('/')) continue
    for (const model of Array.isArray(raw.models) ? raw.models : []) {
      if (typeof model?.id !== 'string') continue
      const route = `${id}/${model.id}`
      if (!parseModelRoute(route) || seen.has(route)) continue
      seen.add(route)
      if (!byId.has(id)) byId.set(id, { id, name: raw.provider?.name || raw.name || id, models: [] })
      byId.get(id).models.push({ id: model.id, name: typeof model.name === 'string' && model.name ? model.name : model.id })
    }
  }
  return [...byId.values()]
}
