import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { sourceFiles } from '../scripts/source-files.mjs'
import { THEME_ALIASES } from '../src/styles/theme.js'

const root = new URL('../src/', import.meta.url)
const read = path => readFileSync(new URL(path, root), 'utf8')

test('every DSH theme alias has a non-empty local fallback and is in the inventory', () => {
  const used = new Set()
  for (const file of sourceFiles(fileURLToPath(root))) {
    const text = read(file)
    for (const hit of text.matchAll(/var\(\s*(--dsw-alias-[\w-]+)/g)) {
      used.add(hit[1])
      const suffix = text.slice(hit.index + hit[0].length)
      assert.match(suffix.slice(0, 100), /^\s*,\s*[^\s),;]/, file + ' ' + hit[1])
    }
  }
  assert.deepEqual([...used].sort(), THEME_ALIASES)
})

function entries(file) {
  const result = new Map()
  for (const [section, strings] of Object.entries(JSON.parse(read('locale/' + file + '.json')))) {
    for (const [key, value] of Object.entries(strings)) {
      const name = section + '.' + key
      assert.equal(typeof value, 'string', file + ' ' + name)
      assert.ok(value.trim(), file + ' ' + name)
      const tokens = [...value.matchAll(/\{([a-zA-Z0-9_.]+)\}/g)].map(m => m[1]).sort()
      result.set(name, tokens)
    }
  }
  return result
}

for (const [base, others] of [['zh', ['en']], ['prompt.zh', ['prompt.en', 'prompt.ja', 'prompt.ko']]]) {
  const reference = entries(base)
  for (const file of others) test(file + ' covers the same messages and variables as ' + base, () => {
    const current = entries(file)
    assert.deepEqual([...current.keys()].sort(), [...reference.keys()].sort())
    for (const [key, tokens] of reference) assert.deepEqual(current.get(key), tokens, file + ' ' + key)
  })
}
