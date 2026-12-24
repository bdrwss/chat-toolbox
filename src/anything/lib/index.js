import path from 'node:path'
import { mediaDirectory } from './local-media.js'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { audioReadTool } from './audio-read-tool.js'
import { videoReadTool } from './video-read-tool.js'
import { installMediaContext } from './media-context.js'
import { enabled } from '../../config/domains.js'

function sessionCwd(ctx, exec) {
  const session = exec?.agent?.session
  try {
    const current = ctx.get?.('sessionProjections')?.stateOf?.(session, 'workingDirectory')
    if (typeof current === 'string' && path.isAbsolute(current)) return current
  } catch { /* older hosts may not expose projections */ }
  const cwd = session?.header?.cwd
  return typeof cwd === 'string' && path.isAbsolute(cwd) ? cwd : ''
}

const READER_SKILLS = ['mo-audio-read', 'mo-video-read']

function parseSkill(raw) {
  const text = String(raw || '')
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text)
  if (!match) return { meta: {}, body: text }
  const meta = {}
  for (const line of match[1].split(/\r?\n/)) {
    const hit = /^([A-Za-z][A-Za-z0-9_-]*):\s*(.*)$/.exec(line)
    if (hit) meta[hit[1]] = hit[2].trim().replace(/^['"]|['"]$/g, '')
  }
  return { meta, body: text.slice(match[0].length) }
}

function installReaderSkills(ctx) {
  const register = target => {
    if (!target.skills?.register) return
    for (const name of READER_SKILLS) {
      try {
        const file = fileURLToPath(new URL(`../skills/${name}/SKILL.md`, import.meta.url))
        const parsed = parseSkill(readFileSync(file, 'utf8'))
        target.effect?.(() => target.skills.register({
          name, description: parsed.meta.description, whenToUse: parsed.meta.whenToUse,
          source: 'runtime', content: parsed.body, resourceBase: { kind: 'directory', path: path.dirname(file) },
        }), `mo-anything: skill ${name}`)
      } catch { /* bundled reader skills are optional */ }
    }
  }
  try { ctx.inject?.(['skills'], register) } catch { register(ctx) }
}

function makeSignal(exec, timeoutMs) {
  const timeout = AbortSignal.timeout(timeoutMs)
  return exec?.signal ? AbortSignal.any([exec.signal, timeout]) : timeout
}

export function mountAnything(ctx, config) {
  const switches = {
    mo_audio_read: () => enabled(config, 'anythingAudioRead'),
    mo_video_read: () => enabled(config, 'anythingVideoRead'),
  }
  const host = {
    directory: mediaDirectory(),
    cwd: exec => sessionCwd(ctx, exec),
    makeSignal,
    present: (exec, file, description) => {
      try {
        const session = exec?.agent?.session
        const boundary = ctx.get?.('sessionProjections')?.stateOf?.(session, 'turnBoundary')
        if (session && boundary?.lastTurn !== undefined) session.append?.('deliverables/presented', {
          turn: boundary.lastTurn, callId: exec.callId, files: [{ path: file, description }],
        })
      } catch { /* presentation is optional */ }
    },
  }
  const tools = new Map()
  for (const tool of [audioReadTool(ctx, host), videoReadTool(ctx, host)]) {
    tools.set(tool.name, { ...tool, async execute(args, exec) {
      if (!switches[tool.name]()) throw new Error('Media reader disabled.')
      return tool.execute(args, exec)
    } })
  }
  installReaderSkills(ctx)
  installMediaContext(ctx, switches, () => enabled(config, 'proactiveRead'))
  ctx.tools.include({
    get: name => tools.has(name) && switches[name]() ? tools.get(name) : undefined,
    getAll: () => [...tools.values()].filter(tool => switches[tool.name]()),
  })
}
