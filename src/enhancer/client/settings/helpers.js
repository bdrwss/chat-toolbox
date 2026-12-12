import {
  BUILTIN_RULES, DEFAULT_PROFILE_ID, findBuiltinRule, modelRouteValue, parseModelRouteValue,
} from '../../profiles.js'

export { modelRouteValue, parseModelRouteValue }

export function profileName(profile) {
  return profile?.name ?? ''
}

/** Localized name of a built-in rule; its prompt remains unlocalized. */
export function builtinRuleName(ruleOrId, t) {
  const rule = typeof ruleOrId === 'string' ? findBuiltinRule(ruleOrId) : ruleOrId
  return rule === undefined ? '' : t(rule.nameKey)
}

/** Custom profiles win an id collision so existing user data is never hidden. */
export function activeCustomProfile(profiles, activeId) {
  return (Array.isArray(profiles) ? profiles : []).find(profile => profile.id === activeId)
}

export function activeBuiltinRule(profiles, activeId) {
  if (activeCustomProfile(profiles, activeId) !== undefined) return undefined
  return findBuiltinRule(activeId)
}

/** Selector rows: built-ins first, then user profiles; shadowed ids appear once as the user profile. */
export function ruleProfileOptions(profiles, t) {
  const list = Array.isArray(profiles) ? profiles : []
  const builtins = BUILTIN_RULES
    .filter(rule => activeCustomProfile(list, rule.id) === undefined)
    .map(rule => ({
      id: rule.id,
      name: builtinRuleName(rule, t),
      badge: t(rule.badgeKey),
      builtin: true,
    }))
  const customs = list.map(profile => ({
    id: profile.id,
    name: profileName(profile),
    badge: profileBadge(profile.name),
    builtin: false,
  }))
  return [...builtins, ...customs]
}

/** Short badge: CJK first character, otherwise the first two characters. */
export function profileBadge(name) {
  const text = typeof name === 'string' ? name.trim() : ''
  if (text === '') return '??'
  const characters = [...text]
  return /[\u3400-\u9fff\uf900-\ufaff]/u.test(characters[0])
    ? characters[0]
    : characters.slice(0, 2).join('').toUpperCase()
}

export function activeProfileName(value, t) {
  const active = value?.activeProfile ?? DEFAULT_PROFILE_ID
  const custom = activeCustomProfile(value?.profiles, active)
  if (custom !== undefined) return profileName(custom) || t('invalidActiveOption')
  const builtin = findBuiltinRule(active)
  if (builtin !== undefined) return builtinRuleName(builtin, t)
  return t('invalidActiveOption')
}

export function sameRoute(route, profile) {
  return route.provider === profile.provider && route.model === profile.model
}

export function routeLabel(route) {
  return `${route.name} · ${route.providerName}`
}

export function nextProfileId(profiles) {
  let index = 1
  while (profiles.some(profile => profile.id === `custom-${index}`)) index += 1
  return `custom-${index}`
}

export function uniqueProfileName(profiles, base) {
  const name = base.trim()
  if (!profiles.some(profile => profile.name === name)) return name
  let index = 2
  while (profiles.some(profile => profile.name === `${name} ${index}`)) index += 1
  return `${name} ${index}`
}

export function nextProfileName(profiles, t) {
  let index = 1
  while (profiles.some(profile => profile.name === `${t('customProfileName')} ${index}`)) index += 1
  return `${t('customProfileName')} ${index}`
}

export function temperatureValue(draft) {
  if (draft === undefined) return Number.NaN
  if (typeof draft.temperature === 'number') return draft.temperature
  const text = String(draft.temperature).trim()
  return text === '' ? Number.NaN : Number(text)
}

export function validateDraft(draft, t, profiles = [], id = draft.id) {
  if (draft.name.trim() === '') return { ok: false, message: t('nameRequired') }
  if (profiles.some(profile => profile.id !== id && profile.name === draft.name.trim())) {
    return { ok: false, message: t('nameTaken') }
  }
  if (draft.provider === '' || draft.model === '') return { ok: false, message: t('modelRequired') }
  if (draft.prompt.trim() === '') return { ok: false, message: t('promptRequired') }
  const temperature = temperatureValue(draft)
  if (!Number.isFinite(temperature) || temperature < 0 || temperature > 2) {
    return { ok: false, message: t('temperatureInvalid') }
  }
  return {
    ok: true,
    value: {
      ...draft,
      name: draft.name.trim(),
      temperature,
      prompt: draft.prompt,
    },
  }
}

export function sameDraft(left, right) {
  return left !== undefined && right !== undefined
    && left.name.trim() === right.name && left.provider === right.provider && left.model === right.model
    && temperatureValue(left) === right.temperature && left.reasoningEffort === right.reasoningEffort
    && left.prompt === right.prompt
}

export function isExactProfileMatch(draft, profile) {
  return draft !== undefined && profile !== undefined
    && draft.name === profile.name
    && draft.provider === profile.provider
    && draft.model === profile.model
    && String(draft.temperature) === String(profile.temperature)
    && draft.reasoningEffort === profile.reasoningEffort
    && draft.prompt === profile.prompt
}

export function extractProfileId(target) {
  // DSH MenuRegistry unwraps target.value before calling resolve(value, signal);
  // also tolerate the outer { kind, value } envelope for callers or tests that pass it directly.
  if (typeof target?.profileId === 'string' && target.profileId !== '') return target.profileId
  if (typeof target?.value?.profileId === 'string' && target.value.profileId !== '') return target.value.profileId
  return undefined
}

export function readActiveProfileId(form) {
  const active = form?.getSnapshot?.()?.value?.activeProfile
  return typeof active === 'string' && active !== '' ? active : undefined
}
