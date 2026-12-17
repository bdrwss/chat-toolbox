import { createUserMessage } from '@deepseek-ai/dsh-llm'
import { budget, clockSource, deadlineOf, modeInstructions, persistentProjection, sampleWindow } from './persistent-budget.js'
import { formatUtc, mountClock, persistentRoot } from './persistent-clock.js'

// Use the checked-in public model fields, verified against the local catalog.
// Do not load credentials, user settings or arbitrary cache text into a prompt.
function renderMode(names) {
  let instructions = modeInstructions.trim()
  if (!names.has('update_up_next')) {
    instructions = instructions.replace(/^Call `update_up_next`.*$/m,
      'Before a long wait, briefly explain what you will check when you wake up.')
  }
  if (!names.has('send_message_to_user_async')) {
    instructions = instructions.replace('`functions.send_message_to_user_async` when available, or commentary otherwise,', 'commentary')
  }
  const guidance = []
  if (names.has('clock_sleep')) guidance.push('Use clock_sleep with duration_ms for interruptible waits. Respond to new input before waiting again.')
  if (names.has('create_goal') && names.has('get_goal') && names.has('update_goal')) {
    guidance.push('For a long-running direct human request, check get_goal and use create_goal early if there is no unfinished goal. Keep the same goal active across rounds while useful work remains. Verify the result and use update_goal to complete it when done. Respect stop, pause, blocker, round-limit and resume rules. Never create a replacement goal to bypass a stop. A renewed deadline does not grant continuation permission.')
  }
  return ['<persistent_mode>', instructions, ...guidance, '</persistent_mode>'].join('\n\n')
}

function renderBudget(window, names) {
  const instructions = names.has('clock_curr_time') ? budget.instructions.replaceAll('clock.curr_time', 'clock_curr_time')
    : budget.instructions.replace(/ You can use clock\.curr_time[^.]*\./, '')
  // The turn number distinguishes independent tasks begun in the same second.
  return `<developer_instructions>${instructions}</developer_instructions>\nPersistent task started in turn ${window.firstTurn}.`
}

/** One request snapshot drives instructions, reminder and replay. The Goal
 * driver alone owns scheduling, round limits and permission to continue. */
export async function mountAstraPersistent(ctx, { now = Date.now, isEnabled = () => true } = {}) {
  const handle = await ctx.sessionProjections.register(persistentProjection)
  ctx.fiber.assertActive()
  mountClock(ctx, now, isEnabled)
  const samples = new WeakMap()
  function read({ agent, modelSelection, toolStep }) {
    // A disabled Persistent feature contributes no instructions, clock tools or
    // time reminders, so an overlapping Harness/official feature is unobstructed.
    if (!isEnabled()) return
    if (!modelSelection || !persistentRoot(agent, modelSelection)) return
    // AgentLoop captures a fresh selection for each proposed step, and passes
    // it unmodified from assembly to pre-step. A retry uses that same assembly.
    const previous = samples.get(modelSelection)
    if (previous) return previous
    const { open } = handle.stateOf(agent.session)
    if (!open) return
    const sampledAt = now()
    const window = sampleWindow(open, sampledAt)
    const names = new Set(toolStep?.declarations.map(tool => tool.name))
    const sample = { open, window, sampledAt, names }
    samples.set(modelSelection, sample)
    return sample
  }

  function section(name, order, retirement, render) {
    ctx.systemPrompt.section({
      name: `chat-toolbox:${name}`, order, interpolate: false, retirement,
      text(context) {
        const sample = read(context)
        return sample ? render(sample) : ''
      },
    })
  }
  // Separate sections allow a renewal to replace just the deadline. Empty
  // contributions revoke previous instructions; compaction rebuilds all three.
  section('persistent-mode', 10110, 'The previously provided persistent-mode instructions no longer apply.',
    ({ names }) => renderMode(names))
  section('persistent-budget', 10111, 'The previous reasoning budget no longer applies.',
    ({ window, names }) => renderBudget(window, names))
  section('persistent-deadline', 10112, 'The previous task deadline no longer applies.',
    ({ window }) => budget.deadline_template.replace('{{ deadline }}', formatUtc(deadlineOf(window))))

  ctx.on('agent/pre-step', async ({ agent, modelSelection, turn, step, messages, signal }, next) => {
    const decision = await next()
    if (signal.aborted || !isEnabled() || decision.kind !== 'enter' || !persistentRoot(agent, modelSelection)) return decision
    // Never resurrect a withdrawn prompt or a rejected continuation. An empty
    // step after a tool result, on the other hand, is a real inference.
    if (!decision.messages.length && (step === 1 || messages.length)) return decision
    const sample = samples.get(modelSelection)
    if (!sample || sample.open.turn !== turn) return decision
    const { open, sampledAt, window } = sample
    if (open.lastSample !== null && sampledAt - open.lastSample < 1000 && window === open.window) return decision
    const text = `<current_time_reminder>It is ${formatUtc(sampledAt)}.</current_time_reminder>`
    const reminder = createUserMessage({
      content: [{ type: 'text', text }],
      source: { kind: clockSource, sampledAt, turn, form: 'snapshot', sections: [{ name: clockSource, text }] },
    })
    return { ...decision, messages: [...decision.messages, reminder] }
  }, { prepend: true })
}
