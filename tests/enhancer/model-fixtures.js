import { PromptEnhancerService } from '../../src/enhancer/service.js'

export async function* streamOf(...chunks) {
  for (const chunk of chunks) yield chunk
}

export const textChunks = (text, reason = { kind: 'stop' }) => [
  { type: 'block-start', index: 0, blockType: 'text' },
  { type: 'text-delta', index: 0, text },
  { type: 'block-end', index: 0, block: { type: 'text', text } },
  { type: 'finish', reason },
]

// A scripted provider for both matrices. An async stream factory may stall
// between chunks. Spreading it as synchronous chunks would throw before dispatch.
export function matrixHost({
  profiles, activeProfile, responses = [textChunks('润色后的提示词')],
  route = { provider: 'p', model: 'm' }, efforts = ['off', 'max'],
  capture = (_config, options) => options,
} = {}) {
  const calls = []
  const service = Object.create(PromptEnhancerService.prototype)
  service.config = PromptEnhancerService.Config({
    timeoutMs: 5000, maxInputBytes: 32768, maxOutputBytes: 65536, maxOutputTokens: 2048,
    ...(activeProfile === undefined ? {} : { activeProfile }),
    ...(profiles === undefined ? {} : { profiles }),
  })
  service.lifetime = new AbortController()
  service.pending = new Set()
  service.ctx = {
    agents: { get: () => ({ model: { current: () => ({ ...route }) } }) },
    agentDefaultModel: { currentSelection: () => ({ provider: 'dp', model: 'dm' }) },
    llm: {
      prepareCall(config, signal, configure) {
        signal?.throwIfAborted()
        const { provider, model, ...controls } = config
        const prepared = configure(controls, { reasoning: { efforts: efforts.map(id => ({ id })) } })
        return {
          config: { ...prepared, provider, model },
          stream(options) {
            const next = responses.length > 1 ? responses.shift() : responses[0]
            calls.push(capture(config, options))
            return typeof next === 'function' ? next() : streamOf(...next)
          },
        }
      },
    },
    logger: { warn() {} },
  }
  return { service, calls }
}
