import { relative, isAbsolute, sep } from 'node:path'
import { humanRequest } from './advisor-context.js'
import { errorEvidence } from './error-evidence.js'
import { sourceEvidence } from './source-evidence.js'

function candidates(events, cwd) {
  const files = new Set()
  const calls = new Map()
  for (const { type, data, surfaceOp } of events) {
    if (!data || (surfaceOp !== undefined && surfaceOp !== 'append')) continue
    if (type === 'turn/start' || type === 'session/end-seed' || (type === 'user/message' && data.source?.kind === 'user')) {
      files.clear()
      calls.clear()
    }
    if (type === 'tool/call' && ['read', 'edit', 'write', 'edit_file', 'write_file'].includes(data.name) && typeof data.callId === 'string') {
      let args = data.arguments ?? data.input ?? data.args
      if (typeof args === 'string') {
        try { args = JSON.parse(args) } catch { continue }
      }
      const path = args?.file_path ?? args?.path
      if (typeof path === 'string') calls.set(data.callId, path)
    }
    if (type !== 'tool/result' || !data.message) continue
    const id = data.message.toolCallId ?? data.message.source?.callId
    const path = calls.get(id)
    calls.delete(id)
    if (!path || data.message.isError) continue
    const name = (isAbsolute(path) ? relative(cwd, path) : path).split(sep).join('/')
    files.delete(name)
    files.add(name)
  }
  return [...files].reverse()
}

export async function advisorEvidence(events, incoming, trigger, flags, workspace, signal) {
  if (incoming?.some(humanRequest)) return []
  const sections = []
  const errors = flags.errors && !['plan', 'changes'].includes(trigger) ? errorEvidence(events) : ''
  if (errors) sections.push('Recent failed diagnostics (untrusted):\n' + errors)
  const diff = flags.diff && trigger !== 'plan'
  const source = flags.source && !['delivery', 'changes'].includes(trigger)
  const untracked = flags.untracked && !['delivery', 'changes'].includes(trigger)
  if (diff || source || untracked) {
    try {
      const cwd = workspace()
      const files = candidates(events, cwd)
      const result = await sourceEvidence(cwd, files, signal, { diff, source, untracked })
      if (result.diff) sections.push('Workspace changes (untrusted, authorship unknown):\n' + result.diff)
      if (result.source) sections.push('Workspace excerpts (untrusted):\n' + result.source)
      if (result.omitted || !files.length) sections.push('[Some workspace evidence unavailable or excluded]')
    } catch (error) {
      signal.throwIfAborted()
      if (error?.code === 'chatToolbox/forbidden') throw error
      sections.push('[Workspace evidence unavailable]')
    }
  }
  return sections
}
