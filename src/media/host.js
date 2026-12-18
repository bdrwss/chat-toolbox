import { join } from 'node:path'
import { AgentToolRegistry } from '@deepseek-ai/dsh-tools/pipeline'
import { getProvider } from './providers/index.js'
import { MediaRuntime } from './runtime.js'
import { MediaTaskStore } from './task-store.js'
import { registerMediaHttp } from './http.js'


/**
 * Composition root for media generation. Kept out of ChatToolboxService so
 * provider and UI changes do not entangle the existing Typert host service.
 */
export function createMediaHost(ctx, config) {
  const dshHome = process.env.DSH_HOME || join(process.env.USERPROFILE || process.env.HOME || '.', '.dsh')
  const store = new MediaTaskStore(join(dshHome, 'chat-toolbox', 'media-tasks.json'), { logger: ctx.logger })
  // Resolve the configured adapter for each call. Volatile model/base URL and
  // provider changes therefore apply without rebuilding the whole tool tree.
  const providers = new Proxy({}, {
    get(_target, id) {
      if (!['bailian', 'openai', 'openai-videos', 'fake'].includes(id)) return undefined
      return {
        supports: { image: true, video: true },
        defaultModel: {},
        async generate(request) {
          const kind = request.kind === 'video' ? 'video' : 'image'
          return getProvider(kind, runtime.config()).generate(request)
        },
      }
    },
  })
  const runtime = new MediaRuntime(ctx, { config }, providers, store, undefined)
  const ready = runtime.init()

  // Register once and let the standard per-Agent registry filter visibility.
  // Definitions keep object identity between ToolStep capture and execution.
  const registry = new AgentToolRegistry()
  const disposers = runtime.tools().map(tool => registry.register(tool))
  const uninclude = ctx.tools.include(registry)
  const syncAgent = agent => {
    if (!agent) return
    const names = runtime.toolEntries().map(tool => tool.name)
    try { registry.set(agent, names) } catch { /* agent is being disposed */ }
  }
  const offCreated = ctx.on('agent/created', ({ agent }) => syncAgent(agent))
  const offStep = ctx.on('agent/pre-step', async ({ agent }, next) => {
    syncAgent(agent)
    return next()
  })
  const unguard = ctx.tools.guard(exec => {
    if (exec.name === 'media_generate_image' && !runtime.enabled('image')) return 'Image generation is disabled in Chat Toolbox settings.'
    if (exec.name === 'media_generate_video' && !runtime.enabled('video')) return 'Video generation is disabled in Chat Toolbox settings.'
    return undefined
  })
  const unroute = registerMediaHttp(ctx, runtime)
  let disposed = false
  return {
    runtime,
    ready,
    dispose() {
      if (disposed) return
      disposed = true
      offCreated?.()
      offStep?.()
      uninclude()
      unguard()
      for (const dispose of disposers.reverse()) dispose()
      unroute()
      runtime.dispose()
    },
  }
}
