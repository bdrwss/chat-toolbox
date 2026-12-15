import { access, constants, stat } from 'node:fs/promises'
import { delimiter, join } from 'node:path'

// Inspect only the two default CLI names. Never run PATH entries or expose paths.
export async function readReviewTools(signal) {
  signal?.throwIfAborted()
  const windows = process.platform === 'win32'
  const directories = (process.env.PATH ?? '').split(delimiter).filter(Boolean)
  const extensions = windows
    ? (process.env.PATHEXT || '.COM;.EXE;.BAT;.CMD').split(';').filter(ext => /^\.\w+$/.test(ext))
    : ['']
  async function available(name) {
    for (const directory of directories) {
      const base = windows ? directory.replace(/^"(.*)"$/, '$1') : directory
      if (!base) continue
      for (const extension of extensions) {
        signal?.throwIfAborted()
        const file = join(base, name + extension)
        try {
          if (!(await stat(file)).isFile()) continue
          if (!windows) await access(file, constants.X_OK)
          return true
        } catch {
          // Missing or inaccessible candidates do not rule out later PATH entries.
        }
      }
    }
    return false
  }
  const [gh, glab] = await Promise.all([available('gh'), available('glab')])
  signal?.throwIfAborted()
  return { gh, glab }
}
