import { isAbsolute, relative, sep } from 'node:path'
import { stripVTControlCharacters } from 'node:util'

const edits = new Set(['edit', 'write', 'edit_file', 'write_file', 'apply_patch', 'multi_edit'])
const command = /^(node --test|pytest|python -m pytest|npm test|pnpm test)((?: [\w./-]+)*)$/u

function outcome(message, meta, runner) {
  const content = Array.isArray(message.content)
    ? message.content.filter(b => b?.type === 'text' && typeof b.text === 'string').map(b => b.text).join('\n')
    : message.content
  const exits = [meta?.exitCode, message.exitCode].filter(code => code !== undefined)
  if (message.isError || exits.some(code => Number.isInteger(code) && code !== 0)) return 'failed'
  if (typeof content !== 'string' || exits.some(code => code !== 0) || meta?.timedOut || meta?.signal || meta?.stopped
    || meta?.kind === 'background' || meta?.stdout?.truncated || meta?.stderr?.truncated) return 'unavailable'
  const text = stripVTControlCharacters(content).trim()
  if (/\[exit code: -?[1-9]\d*\]/iu.test(text)) return 'failed'
  // DSH can return partial stdout with an interruption marker even on exit zero.
  if (/\[(?:exit code:|timed out|stopped:|killed by signal:|still running|output truncated|some output was dropped|sandbox:)/iu.test(text)
    || /\b(?:[1-9]\d* (?:failed|skipped|errors?|xfailed|xpassed|deselected)|(?:fail|cancelled|skipped|todo) [1-9])/iu.test(text)) return 'unavailable'
  if (runner.endsWith('pytest')) {
    return /(?:^|\n)=* *[1-9]\d* passed(?:, \d+ warnings?)?(?: in [\d.]+s)? *=*$/u.test(text) ? 'verified' : 'unavailable'
  }
  const summary = text.replace(/^(?:ℹ|#) /gmu, '').replace(/\r\n/gu, '\n')
  const total = /^tests (\d+)$/mu.exec(summary)?.[1]
  const passed = /(?:^|\n)pass ([1-9]\d*)(?: |\n)fail 0(?:\n(?:cancelled|skipped|todo) 0)*(?:\nduration_ms [\d.]+)?$/u.exec(summary)?.[1]
  return passed && (total === undefined || passed === total) ? 'verified' : 'unavailable'
}

export function relatedTest(file, source) {
  const test = file.split('/').pop(), target = source.split('/').pop()
  if (target.endsWith('.py')) return test === 'test_' + target || test === target.slice(0, -3) + '_test.py'
  const name = /^(.+)\.[cm]?[jt]sx?$/u.exec(target)?.[1]
  return !!name && /^(.+)\.(?:test|spec)\.[cm]?[jt]sx?$/u.exec(test)?.[1] === name
}

function workspacePath(path, cwd) {
  if (typeof path !== 'string' || path.includes('\0')) return
  const file = (isAbsolute(path) ? relative(cwd, path) : path).split(sep).join('/').replace(/^\.\//u, '')
  if (file && !isAbsolute(file) && !file.split('/').includes('..')) return file
}

// Pair once within a step. Retain only paths and status, never command output.
export function toolEvidence(calls, { type, data, seq }, cwd) {
  if (type === 'tool/call' && typeof data.callId === 'string' && data.callId) {
    calls.set(data.callId, calls.has(data.callId) ? null : { data, seq })
  }
  if (type !== 'tool/result' || !data.message) return
  const { message, meta } = data
  const id = message.toolCallId ?? message.source?.callId
  const call = calls.get(id)
  calls.delete(id)
  if (!call || call.seq >= seq || call.data.turn !== data.turn || call.data.step !== data.step) return
  const { name } = call.data
  if (!edits.has(name) && name !== 'pwsh' && name !== 'bash') return
  let args = name === 'apply_patch' ? null : call.data.arguments ?? call.data.input ?? call.data.args
  try { if (typeof args === 'string') args = JSON.parse(args) } catch { return }
  if (edits.has(name)) {
    if (message.isError) return
    // A patch can stop partway. Use recorded effects, never its requested paths.
    if (name === 'apply_patch' && !Array.isArray(meta?.diffs)) return
    const paths = name === 'apply_patch' ? meta.diffs.map(d => d?.path) : [args?.file_path ?? args?.path]
    const files = [...new Set(paths.map(path => workspacePath(path, cwd)).filter(Boolean))]
    if (files.length) return { kind: 'edit', files, start: call.seq, seq, status: 'modified' }
    return
  }
  const match = typeof args?.command === 'string' && command.exec(args.command)
  if (!match || args.workdir) return { kind: 'shell', start: call.seq }
  const files = match[2].split(' ').slice(1)
  if (files.some(file => file.startsWith('-') || isAbsolute(file) || file.split('/').includes('..'))) return { kind: 'shell', start: call.seq }
  const status = args.run_in_background ? 'unavailable' : outcome(message, meta, match[1])
  return { kind: 'test', runner: match[1], files, start: call.seq, seq, status }
}
