import { isAstraPersistent } from './astra-efforts.js'

const maxSleepMs = 12 * 60 * 60 * 1000

export function formatUtc(ms) {
  return new Date(ms).toISOString().slice(0, 19).replace('T', ' ') + ' UTC'
}

export function persistentRoot(agent, selection = agent?.model?.current?.()) {
  return !!agent?.session && agent.session.header.origin !== 'subagent' && isAstraPersistent(selection)
}

function assertArgs(args, count) {
  if (!args || typeof args !== 'object' || Array.isArray(args) || Object.keys(args).length !== count) {
    throw new TypeError('Unexpected clock arguments')
  }
}

// Inclusion is queried at ToolStep.capture, before agent/pre-step. Return the same
// definitions on lookup and enumeration so Harness can pin them for this step.
export function mountClock(ctx, now, isEnabled = () => true) {
  const sleepers = new Map()
  const wake = (agent, reason) => sleepers.get(agent)?.(reason)
  ctx.on('agent/inbox/inserted', ({ agent }) => wake(agent, 'input'))
  ctx.on('session/event', (session, event) => {
    if (event.type !== 'model/selection' && event.type !== 'goal/change') return
    if (event.type === 'model/selection' ? isAstraPersistent(event.data) : event.data.goal?.phase === 'active') return
    const agent = ctx.agents.get(session.id)
    if (agent?.session === session) wake(agent, 'stopped')
  })
  ctx.effect(() => () => {
    for (const finish of sleepers.values()) finish('stopped')
  }, 'chat-toolbox: stop Persistent waits')

  function wait(agent, duration, signal) {
    signal.throwIfAborted()
    if (agent.inbox.nextStep.length || agent.inbox.nextTurn.length) return 'input'
    if (sleepers.has(agent)) throw new Error('This agent is already sleeping')
    return new Promise((resolve, reject) => {
      const onAbort = () => finish('abort')
      const timer = setTimeout(() => finish('elapsed'), duration)
      function finish(reason) {
        clearTimeout(timer)
        signal.removeEventListener('abort', onAbort)
        sleepers.delete(agent)
        if (reason === 'abort') reject(signal.reason)
        else if (reason === 'stopped') reject(new Error('Persistent wait stopped'))
        else resolve(reason)
      }
      sleepers.set(agent, finish)
      signal.addEventListener('abort', onAbort, { once: true })
    })
  }

  const entries = [{
    name: 'clock_curr_time', host: 'independent',
    description: 'Return the current time in UTC.',
    parameters: { type: 'object', properties: {}, additionalProperties: false },
    output: {
      schema: { type: 'object', properties: { current_time: { type: 'string' } }, required: ['current_time'], additionalProperties: false },
      render: (_, value) => [{ type: 'text', text: `It is ${value.current_time}.` }],
    },
    isConcurrencySafe: () => true,
    async execute(args, { agent, signal }) {
      signal.throwIfAborted()
      if (!isEnabled() || !persistentRoot(agent)) throw new Error('Persistent clock unavailable')
      assertArgs(args, 0)
      return { current_time: formatUtc(now()) }
    },
  }, {
    name: 'clock_sleep', host: 'independent',
    description: 'Pause until the duration elapses or new input arrives for this turn. Returns elapsed wall time.',
    parameters: {
      type: 'object', additionalProperties: false, required: ['duration_ms'],
      properties: { duration_ms: { type: 'integer', minimum: 1, maximum: maxSleepMs, description: 'Milliseconds to wait, from 1 to 43200000.' } },
    },
    output: { schema: { type: 'string' }, render: (_, text) => [{ type: 'text', text }] },
    async execute(args, { agent, signal }) {
      assertArgs(args, 1)
      const duration = args.duration_ms
      if (!Number.isInteger(duration) || duration < 1 || duration > maxSleepMs) {
        throw new RangeError(`duration_ms must be between 1 and ${maxSleepMs}`)
      }
      if (!isEnabled() || !persistentRoot(agent)) throw new Error('Persistent clock unavailable')
      const start = performance.now()
      const reason = await wait(agent, duration, signal)
      signal.throwIfAborted()
      const elapsed = ((performance.now() - start) / 1000).toFixed(4)
      const message = reason === 'input' ? 'Sleep interrupted by new input.' : 'Sleep completed.'
      return `Wall time: ${elapsed} seconds\n${message}`
    },
  }]
  // As with Harness's AgentToolRegistry, the unscoped catalog can list names
  // for policy validation. Execution always requires the exact scoped agent.
  const visible = scope => isEnabled() && (scope === undefined || persistentRoot(scope))
  ctx.tools.include({
    get: (name, scope) => visible(scope) ? entries.find(tool => tool.name === name) : undefined,
    getAll: scope => visible(scope) ? entries : [],
  })
}
