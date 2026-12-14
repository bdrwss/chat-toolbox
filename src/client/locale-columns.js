/** Keep translations beside one shared key, in the order of the named exports. */
export function localeColumns(rows) {
  const entries = Object.entries(rows)
  return entries[0][1].map((_, column) => Object.fromEntries(
    entries.map(([key, translations]) => [key, translations[column]]),
  ))
}
