import { constants } from 'node:fs'
import { lstat, open, realpath } from 'node:fs/promises'
import { join } from 'node:path'
import { advisorText } from './advisor-context.js'
import { boundedEvidence, indexedSources, readDiff } from './change-evidence.js'

const sourceType = /\.(?:[cm]?[jt]sx?|vue|svelte|css|scss|html|py|rs|go|java|kt|swift|c|cpp|h|hpp|cs|rb|php|dart|lua)$/i
const sensitive = /(?:^|[./_-])(?:env|config|settings|credentials?|secrets?|private|passwords?|tokens?|keys?|auth|node_modules|vendor|dist|build)(?:[./_-]|$)/i

function allowed(path) {
  return typeof path === 'string' && path.length <= 512 && sourceType.test(path) && !sensitive.test(path) &&
    path.split('/').every(part => /^[\p{L}\p{N}_-][\p{L}\p{N}_. -]*$/u.test(part) && !/[. ]$/.test(part)) && advisorText(path) === path
}

export function cleanEvidence(text) {
  if (/PRIVATE KEY|\0|\b[\w-]{0,64}(?:password|token|secret|api[_-]?key|authorization|cookie)["']?\s*[:=][ \t]*(?:`|$|"""|''')/im.test(text)) return ''
  return advisorText(text.replace(/\b[\w+.-]{1,32}:\/\/[^\s/]+@[^\s]*/g, '[redacted]'), 65536)
}

async function inspectFile(root, path) {
  const absolute = join(root, path)
  if (await realpath(absolute) !== absolute) return
  const stat = await lstat(absolute, { bigint: true })
  if (!stat.isFile() || stat.nlink !== 1n || stat.size > 262144n) return
  return { absolute, stat }
}

async function snippet({ absolute, stat }, signal) {
  const handle = await open(absolute, constants.O_RDONLY | (constants.O_NOFOLLOW || 0) | (constants.O_NONBLOCK || 0))
  try {
    const current = await handle.stat({ bigint: true })
    if (current.dev !== stat.dev || current.ino !== stat.ino || current.ctimeNs !== stat.ctimeNs || await realpath(absolute) !== absolute) return ''
    signal.throwIfAborted()
    const data = Buffer.alloc(Number(stat.size) + 1)
    const { bytesRead } = await handle.read(data)
    if (bytesRead !== Number(stat.size) || data.subarray(0, bytesRead).includes(0)) return ''
    return cleanEvidence(new TextDecoder('utf-8', { fatal: true }).decode(data.subarray(0, bytesRead)))
  } finally { await handle.close() }
}

// Candidates come from recent tool events, never from a model-generated glob or an RPC path.
export async function sourceEvidence(cwd, candidates, signal, { diff, source, untracked }) {
  const result = { diff: '', source: '', omitted: 0 }
  if (!diff && !source && !untracked) return result
  signal.throwIfAborted()
  const paths = [...new Set(candidates)]
  const selected = paths.filter(allowed).slice(0, 6)
  result.omitted = paths.length - selected.length
  if (!selected.length) return result
  const root = await realpath(cwd)
  const tracked = diff || source ? await indexedSources(root, signal, selected) : []
  const fresh = untracked ? await indexedSources(root, signal, selected, true) : []
  for (const path of selected) {
    signal.throwIfAborted()
    try {
      const known = tracked.includes(path)
      if (!known && !fresh.includes(path)) { result.omitted++; continue }
      const file = await inspectFile(root, path)
      if (!file) { result.omitted++; continue }
      if (known && diff) {
        const patch = await readDiff(root, signal, { names: false, paths: [path] })
        const clean = /Binary files |GIT binary patch|(?:mode | )120000/.test(patch) ? '' : cleanEvidence(patch)
        if (clean) result.diff += boundedEvidence(clean, 8192) + '\n'
        else if (patch) result.omitted++
      }
      if (known ? source : untracked) {
        const text = await snippet(file, signal)
        if (text) result.source += `${known ? 'Tracked' : 'Untracked'}: ${path}\n${text}\n`
        else result.omitted++
      }
    } catch { result.omitted++ }
  }
  signal.throwIfAborted()
  result.diff = boundedEvidence(result.diff, 16384)
  result.source = boundedEvidence(result.source, 8192)
  return result
}
