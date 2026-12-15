const fs = require('node:fs')
const path = require('node:path')

const [root, term, limitArg] = process.argv.slice(2)
const limit = Number(limitArg || 20)
const needle = term.toLowerCase()

function walk(dir, depth) {
  if (depth > 8) return
  let entries
  try { entries = fs.readdirSync(dir, { withFileTypes: true }) } catch { return }
  for (const entry of entries) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      walk(full, depth + 1)
      continue
    }
    if (!/\.(js|json|md|yml|yaml|ts|tsx|jsx|css|mjs|cjs)$/.test(entry.name)) continue
    let size
    try { size = fs.statSync(full).size } catch { continue }
    if (size > 1024 * 1024) continue
    let text
    try { text = fs.readFileSync(full, 'utf8') } catch { continue }
    if (!text.toLowerCase().includes(needle)) continue
    console.log('FILE ' + full)
    const lines = text.split(/\r?\n/)
    let shown = 0
    for (let i = 0; i < lines.length && shown < limit; i++) {
      if (lines[i].toLowerCase().includes(needle)) {
        const line = lines[i].slice(0, 200)
        console.log(String(i + 1).padStart(5) + ': ' + line)
        shown++
      }
    }
    if (shown >= limit) console.log('... truncated ...')
  }
}

walk(root, 0)
