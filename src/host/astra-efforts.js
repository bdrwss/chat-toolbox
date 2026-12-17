// DSH 0.3.0-rc.2 accepts arbitrary effort ids at the LLM boundary, but its Pi
// adapter only accepts Pi's built-in levels. Keep the compatibility code here:
// no provider replacement, settings edits, global fetch or prototype changes.
const astra = /(?:^|[/:~|])gpt-6\.3-astra$/i
const standard = ['low', 'medium', 'high', 'xhigh', 'max']
const extra = [{ id: 'ultra', name: 'Ultra' }, { id: 'persistent', name: 'Persistent' }]

export function isAstraPersistent(selection) {
  return selection?.reasoningEffort === 'persistent' && astra.test(selection.model)
}

function supportsExtension(model) {
  if (!model?.reasoning || !astra.test(model.id)) return false
  if (!standard.every(id => model.thinkingLevelMap?.[id] === id)) return false
  if (model.api === 'openai-completions') {
    if (model.compat?.supportsReasoningEffort === false || (model.compat?.thinkingFormat ?? 'openai') !== 'openai') return false
  } else if (model.api !== 'openai-responses' || model.compat?.supportsMidConvoEffort) return false
  // Only custom gateways. The first-party OpenAI protocols use other controls.
  const url = URL.parse(model.baseUrl)
  return !!url && ['https:', 'http:'].includes(url.protocol)
    && !/(^|\.)(openai\.com|chatgpt\.com)\.?$/i.test(url.hostname)
}

// Keep Pi's normal auth, replay, tools, cancellation and timeout path. Only this
// request sees a different wire spelling for Pi's internal high level. Check the
// serialized field too, so a conflicting compatibility dialect cannot send high.
function forEffort(snapshot, effort) {
  const { models } = snapshot
  return { ...snapshot, models: {
    getModel: (provider, id) => models.getModel(provider, id),
    streamSimple(model, context, options) {
      const mapped = { ...model, thinkingLevelMap: { ...model.thinkingLevelMap, high: effort } }
      return models.streamSimple(mapped, context, {
        ...options,
        onPayload(payload) {
          const wire = model.api === 'openai-responses' ? payload.reasoning?.effort : payload.reasoning_effort
          if (wire !== effort) throw new Error('The selected Astra reasoning mode could not be encoded')
          return payload
        },
      })
    },
  } }
}

function extend(adapter, isEnabled) {
  // Private snapshot access is version-specific. Leave unknown or already
  // decorated implementations alone, including another plugin's own overrides.
  if (adapter?.constructor?.name !== 'PiAiAdapter' || !Object.isExtensible(adapter)
    || !['current', 'resolveModel', 'prepareCall', 'streamWithSnapshot'].every(k => typeof adapter[k] === 'function')
    || Object.hasOwn(adapter, 'resolveModel') || Object.hasOwn(adapter, 'prepareCall')) return
  const { prepareCall, resolveModel, streamWithSnapshot } = adapter
  const prepare = async (provider, id, signal) => {
    // Consult the live switch on every call so disabling immediately returns the
    // adapter to the Host/official behaviour, even without a reload.
    if (!isEnabled() || !astra.test(id)) return prepareCall.call(adapter, provider, id, signal)
    // Pi captures current() synchronously in prepareCall. Capture that same
    // generation before the await, even if the profile changes before dispatch.
    const snapshot = adapter.current()
    const call = await prepareCall.call(adapter, provider, id, signal)
    const { reasoning } = call.model
    if (!reasoning || !supportsExtension(snapshot.models.getModel(provider, id))) return call
    const additions = extra.filter(item => !reasoning.efforts.some(level => level.id === item.id))
    if (!additions.length) return call
    return {
      ...call,
      model: { ...call.model, reasoning: { ...reasoning, efforts: [...reasoning.efforts, ...additions] } },
      stream(options) {
        const effort = options.reasoningEffort
        if (!additions.some(item => item.id === effort)) return call.stream(options)
        return streamWithSnapshot.call(adapter, { ...options, reasoningEffort: 'high' }, forEffort(snapshot, effort))
      },
    }
  }
  const resolve = (provider, id, signal) => astra.test(id)
    ? prepare(provider, id, signal).then(call => call.model)
    : resolveModel.call(adapter, provider, id, signal)
  Object.defineProperties(adapter, {
    resolveModel: { value: resolve, writable: true, configurable: true },
    prepareCall: { value: prepare, writable: true, configurable: true },
  })
  return () => {
    if (adapter.resolveModel === resolve) delete adapter.resolveModel
    if (adapter.prepareCall === prepare) delete adapter.prepareCall
  }
}

export function mountAstraEfforts(ctx, isEnabled = () => true) {
  const registry = ctx.llm?.adapters
  if (!(registry instanceof Map)) return
  const installed = new Map()
  // Adapter registrations announce their own catalog changes. A toolbox hot
  // load/unload or a switch flip also needs to invalidate open directories.
  const notify = adapters => {
    for (const [provider, { adapter }] of registry) {
      if (adapters && !adapters.has(adapter)) continue
      try {
        if (adapter.current().models.getModels(provider).some(supportsExtension)) ctx.emit('llm/models-updated', provider)
      } catch { /* A stale profile or a failing directory observer must not prevent disposal. */ }
    }
  }
  const refresh = () => {
    // Keep the (cheap, call-time-gated) override installed for the adapter's
    // whole lifetime. `prepare` consults the live switch on every call, so a
    // disabled switch behaves exactly like the native Host adapter and re-enabling
    // works without a reload or a config-change event. This avoids the classic
    // trap where a switch off at startup can never be toggled back on.
    const changed = new Set(installed.keys())
    const active = new Set(Array.from(registry.values(), route => route.adapter))
    for (const [adapter, restore] of installed) {
      if (!active.has(adapter)) {
        restore()
        installed.delete(adapter)
      }
    }
    for (const adapter of active) {
      if (installed.has(adapter)) continue
      const restore = extend(adapter, isEnabled)
      if (restore) {
        installed.set(adapter, restore)
        changed.add(adapter)
      }
    }
    notify(changed)
  }
  const stop = ctx.effect(() => {
    refresh()
    return () => {
      const changed = new Set(installed.keys())
      for (const restore of installed.values()) restore()
      installed.clear()
      notify(changed)
    }
  }, 'chat-toolbox: Astra reasoning efforts')
  ctx.on('llm/adapters-updated', refresh)
  return () => { stop(); installed.clear() }
}
