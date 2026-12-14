import { readdirSync } from 'node:fs'
import { join } from 'node:path'

const skip = new Set(['node_modules', '.git', 'dist', 'artifacts', 'graphify-out'])

/** Yield portable relative names even in a source archive with no Git index. */
export function* sourceFiles(root, prefix = '') {
  for (const entry of readdirSync(join(root, prefix), { withFileTypes: true })) {
    const name = prefix + entry.name
    if (entry.isDirectory() && !skip.has(entry.name)) yield* sourceFiles(root, `${name}/`)
    else if (entry.isFile() && /\.[cm]?js$/.test(name)) yield name
  }
}
