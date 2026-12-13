export const MAX_NAME_LENGTH = 120

// Reserve room for the suffix without leaving half of a surrogate pair.
function numberedName(base, number) {
  const suffix = ` ${number}`
  const limit = MAX_NAME_LENGTH - suffix.length
  if (base.length <= limit) return base + suffix
  return base.slice(0, limit).replace(/[\uD800-\uDBFF]$/u, '').trimEnd() + suffix
}

/** Reserve the first free id and name in display order for one edit or import. */
export function profileAllocator(profiles) {
  const ids = new Set(profiles.map(profile => profile.id))
  const names = new Set(profiles.map(profile => profile.name))
  const nextSuffix = new Map()
  let nextId = 1
  return {
    id() {
      while (ids.has(`custom-${nextId}`)) nextId += 1
      return `custom-${nextId++}`
    },
    name(base, numbered = false) {
      // New profiles start at 1. Copies/imports keep the base, then start at 2.
      let suffix = nextSuffix.get(base) ?? (numbered ? 1 : 2)
      let name = numbered ? numberedName(base, suffix++) : base
      while (names.has(name)) name = numberedName(base, suffix++)
      nextSuffix.set(base, suffix)
      names.add(name)
      return name
    },
  }
}
