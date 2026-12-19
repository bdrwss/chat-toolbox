import { boundedEvidence } from './change-evidence.js'
import { cleanEvidence } from './source-evidence.js'

const tools = new Set(['pwsh', 'bash', 'read', 'write', 'edit', 'apply_patch', 'edit_file', 'write_file', 'multi_edit'])
const literals = /^(?:-?\d{1,12}(?:\.\d{1,10})?|true|false|null|undefined|None)$/

function outputOf(message) {
  if (typeof message.content === 'string') return message.content.slice(-32768)
  if (!Array.isArray(message.content)) return ''
  return message.content.slice(-8).filter(block => block?.type === 'text' && typeof block.text === 'string')
    .map(block => block.text.slice(-32768)).join('\n').slice(-32768)
}

// Retain diagnostic fields only. Arbitrary exception messages, command lines,
// stack arguments, absolute directory names and string assertion values stay local.
function diagnostic(line) {
  if (line.length > 1024 || /(?:authorization|token|secret|password|cookie|api[_-]?key|private key|:\/\/)/i.test(line)) return ''
  const location = line.match(/(?:^|[\\/\s(])([\p{L}\d_.-]{1,96}\.[a-z]{1,8})(?::|\()(\d{1,7})(?:[:,](\d{1,6}))?/iu)
  const file = location ? `${location[1]}:${location[2]}${location[3] ? ':' + location[3] : ''}` : ''
  const code = line.match(/\b(?:TS\d{3,6}|ERR_[A-Z_]{2,48}|EACCES|ENOENT|EPERM|EISDIR|ENOSPC|EROFS|ENOTDIR|E\d{4}|CS\d{4}|(?:Assertion|Type|Syntax|Reference|Range|Value|Runtime|Import|Key|Index|Attribute|ModuleNotFound|Name)Error)\b/)?.[0]
  if (code) return [file, code].filter(Boolean).join(' ')
  const test = line.match(/^(?:FAIL|FAILED|not ok \d+ -|✖|×)\s+([\p{L}\d_. /-]{1,120})(?: \([\d.]+ms\))?$/u)
  if (test && !test[1].includes('/')) return 'Failed test: ' + test[1].trim()
  const assertion = line.match(/^(expected|actual|received)\s*[:=]\s*(\S+)$/i)
  if (assertion && literals.test(assertion[2])) return `${assertion[1]}: ${assertion[2]}`
  const lint = line.match(/^(\d{1,7}:\d{1,6})\s+error\s+.+?\s{2,}([@\w/-]{2,72})$/)
  if (lint) return `Lint ${lint[1]} ${lint[2]}`
  return file
}

export function errorEvidence(events) {
  const calls = new Map()
  const recent = []
  for (const { type, data, surfaceOp } of events) {
    if (!data || (surfaceOp !== undefined && surfaceOp !== 'append')) continue
    if (type === 'turn/start' || type === 'session/end-seed' || (type === 'user/message' && data.source?.kind === 'user')) {
      calls.clear()
      recent.length = 0
    }
    if (type === 'tool/call' && typeof data.callId === 'string' && tools.has(data.name)) calls.set(data.callId, data.name)
    if (type !== 'tool/result' || !data.message) continue
    const message = data.message
    const id = message.toolCallId ?? message.source?.callId
    const name = calls.get(id)
    if (!name) continue
    calls.delete(id)
    const text = outputOf(message)
    const exit = data.meta?.exitCode ?? message.exitCode ?? Number(text.match(/\[exit code: (-?\d{1,10})\]\s*$/i)?.[1])
    const failedExit = Number.isSafeInteger(exit) && exit !== 0
    if (!message.isError && !failedExit) continue
    const details = new Set()
    if (!/PRIVATE KEY/i.test(text)) {
      for (const line of text.split(/\r?\n/)) {
        const field = diagnostic(line.trim())
        if (field) details.add(field)
        if (details.size >= 12) break
      }
    }
    const header = `${name} failed${failedExit ? ` (exit ${exit})` : ''}`
    recent.push(cleanEvidence([header, ...details].join('\n')) || header)
    if (recent.length > 3) recent.shift()
  }
  return boundedEvidence(recent.reverse().join('\n\n'), 8192)
}
