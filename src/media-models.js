function text(value) { return typeof value === 'string' ? value.trim() : '' }
function list(value) { return Array.isArray(value) ? value : typeof value === 'string' ? [value] : [] }

/** Read only declared output fields; inputModalities describes understanding, not generation. */
export function mediaOutputKind(model) {
  const values = [
    model?.kind, model?.outputKind, model?.output_kind,
    model?.mediaKind, model?.media_kind, model?.generationKind, model?.generation_kind,
    model?.output, model?.outputType, model?.output_type,
    ...list(model?.outputModalities), ...list(model?.output_modalities),
    ...list(model?.supported_endpoint_types), ...list(model?.supportedEndpointTypes),
    ...list(model?.modalities?.output), ...list(model?.architecture?.output_modalities),
    ...list(model?.capabilities?.output), ...list(model?.capabilities?.outputModalities),
    ...list(model?.capabilities?.modalities?.output), ...list(model?.architecture?.output),
  ].filter(value => typeof value === 'string').map(value => value.toLowerCase().replaceAll('_', '-'))
  if (values.some(value => /^(?:video|video-generation|openai-video)$/.test(value))) return 'video'
  if (values.some(value => /^(?:image|image-generation)$/.test(value))) return 'image'
  if (values.length) return 'other'
}

/** DSH's base model type has no output field, so also accept established generation families. */
export function isMediaGenerationModel(model, kind) {
  const declared = mediaOutputKind(model)
  if (declared) return declared === kind
  const name = `${text(model?.id) || (typeof model === 'string' ? model : '')} ${text(model?.name)}`
  const pattern = kind === 'image'
    ? /(?:gpt[-_. ]?image|dall[-_. ]?e|seedream|imagen|flux|stable[-_. ]?diffusion|sdxl|qwen[-_. ]?image|wanx|cogview|gemini[-\w.]*[-_.]image)/iu
    : /(?:sora|seedance|veo(?:[-_. \d]|$)|kling|hailuo|ltx[-_. ]?video|cogvideo|runway|wan[\w.-]*t2v|text[-_. ]?to[-_. ]?video)/iu
  return pattern.test(name)
}

function mediaGroup(group, kind) {
  const provider = { id: group.id, name: group.provider?.name || group.name || group.id }
  const models = (Array.isArray(group.models) ? group.models : [])
    .map(model => typeof model === 'string' ? { id: model, name: model } : model)
    .filter(model => text(model?.id) && isMediaGenerationModel(model, kind))
    .map(model => ({ ...model, providerId: model.providerId ?? group.id }))
  return { provider, models }
}

/** Images and videos aggregate every DSH provider; an explicit id restricts one group. */
export function mediaModels(snapshot, kind, providerId) {
  if (providerId === undefined) {
    const groups = (Array.isArray(snapshot?.groups) ? snapshot.groups : [])
      .map(group => mediaGroup(group, kind)).filter(group => group.models.length)
    return { scope: 'all', groups, models: groups.flatMap(group => group.models) }
  }
  const group = snapshot?.groups?.find(item => item.id === (providerId ?? snapshot?.current?.provider))
  if (!group) return { scope: 'provider', provider: null, models: [] }
  return { scope: 'provider', ...mediaGroup(group, kind) }
}

export function mediaModelKey(model) {
  return `${model?.providerId ?? ''}/${model?.id ?? ''}`
}

const PARAMETER_LABELS = {
  aspect: 'media.aspect', ratio: 'media.aspect', aspect_ratio: 'media.aspect', quality: 'media.quality',
  background: 'media.background', duration: 'media.duration', seconds: 'media.duration',
  size: 'media.size', resolution: 'media.resolution',
}

function parameterChoices(raw) {
  const values = []
  for (const choice of Array.isArray(raw?.choices) ? raw.choices : []) {
    const value = choice && typeof choice === 'object' ? choice.value : choice
    if (!['string', 'number', 'boolean'].includes(typeof value)) continue
    if (values.some(item => Object.is(item.value, value))) continue
    const label = choice && typeof choice === 'object' && typeof choice.label === 'string' ? choice.label
      : typeof raw.labels?.[String(value)] === 'string' ? raw.labels[String(value)] : String(value)
    values.push({ value, label })
  }
  return values
}

function validParameterValue(field, value) {
  if (value === undefined) return false
  if (field.choices.length) return field.choices.some(choice => Object.is(choice.value, value))
  if (field.kind === 'text') return typeof value === 'string'
  return typeof value === 'number' && Number.isFinite(value)
    && (!field.integer || Number.isSafeInteger(value))
    && (field.step === 'any' || Math.abs((value - (field.min ?? 0)) / field.step - Math.round((value - (field.min ?? 0)) / field.step)) < 1e-8)
    && (field.min === undefined || value >= field.min) && (field.max === undefined || value <= field.max)
}

export function mediaParameterValue(field, values) {
  if (Object.hasOwn(values, field.key) && validParameterValue(field, values[field.key])) return values[field.key]
  return validParameterValue(field, field.default) ? field.default : undefined
}

/** Recheck explicit values against the live definition before sending anything billable. */
export function mediaRequestOptions(fields, values) {
  if (!values || typeof values !== 'object' || Array.isArray(values)) return null
  for (const [key, value] of Object.entries(values)) {
    const field = fields.find(item => item.key === key)
    if (!field || !validParameterValue(field, value)) return null
  }
  const options = {}
  for (const field of fields) {
    const value = mediaParameterValue(field, values)
    if (value !== undefined) options[field.key] = value
  }
  return options
}

export function mediaParameterSummary(fields, values, unsetLabel) {
  const parts = fields.map(field => {
    const value = mediaParameterValue(field, values)
    if (value === undefined) return undefined
    if (field.choices.length) return field.choices.find(choice => Object.is(choice.value, value))?.label
    return `${value}${field.unit || ''}`
  }).filter(value => value !== undefined)
  return parts.length ? parts.join(' · ') : unsetLabel
}

/** Only metadata declared by the selected model produces fields or initial values. */
export function mediaParameterSpec(_kind, model) {
  const raw = model?.optionSpec
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { fields: [] }
  const fields = []
  for (const [key, spec] of Object.entries(raw)) {
    if (!/^[a-z][a-z0-9_]{0,63}$/i.test(key) || /^(?:constructor|prototype|model|prompt|provider|providerId|kind|sessionId|base_?url|url|api_?key|headers|authorization|stream)$/i.test(key)) continue
    if (!spec || typeof spec !== 'object' || Array.isArray(spec) || spec.picker === false) continue
    const numeric = spec.type === 'number' || spec.type === 'integer'
    const choices = parameterChoices(spec)
    if (spec.type === 'boolean' && !choices.length) {
      choices.push({ value: false, label: 'false' }, { value: true, label: 'true' })
    }
    let kind = choices.length ? key === 'aspect' || key === 'ratio' || key === 'aspect_ratio' ? 'ratio'
      : key === 'background' && choices.length <= 2 ? 'segment' : 'select' : numeric ? 'number' : 'text'
    if (!choices.length && numeric && Number.isFinite(spec.min) && Number.isFinite(spec.max) && spec.min <= spec.max) kind = 'range'
    const field = {
      key, kind, choices, default: spec.default, integer: spec.type === 'integer',
      labelKey: PARAMETER_LABELS[key],
      label: typeof spec.label === 'string' ? spec.label : typeof spec.labelZh === 'string' ? spec.labelZh
        : typeof spec.labelEn === 'string' ? spec.labelEn : key,
      ...(Number.isFinite(spec.min) ? { min: spec.min } : {}),
      ...(Number.isFinite(spec.max) ? { max: spec.max } : {}),
      step: Number.isFinite(spec.step) && spec.step > 0 ? spec.step : spec.type === 'integer' ? 1 : 'any',
      unit: typeof spec.unit === 'string' ? spec.unit : '',
      placeholder: typeof spec.placeholder === 'string' ? spec.placeholder : undefined,
    }
    fields.push(field)
  }
  return { fields }
}
