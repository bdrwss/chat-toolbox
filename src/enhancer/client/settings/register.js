import { openPromptConfiguration, openSettingsSection, SETTINGS_SECTION_ID } from '../../settings-navigation.js'
import { missingClientCapabilities } from '../../compat.js'
import { createProfileDraftStore } from './draft-store.js'
import { extractProfileId, readActiveProfileId, ruleProfileOptions } from './helpers.js'
import { ProfileSettingsPage } from './page.js'
import { PromptSettingsRow } from './row.js'
import { SettingsSectionIcon } from './components.js'

const NS = 'prompt-enhancer'
const SECTION_ID = SETTINGS_SECTION_ID

/**
 * Register the settings row, the settings section, and its icon.
 *
 * The right-click "configure prompt" menu is registered separately by
 * `registerPromptContextMenu`, so a DSH build without the shared context-menu
 * service still gets the settings surfaces (and the reverse).
 */
export function registerPromptSettings(ctx, { form, navigation, listModels, preview, shortcuts, changelog }) {
  const t = ctx.locale.bind(NS)
  const openPage = () => openSettingsSection(ctx, SECTION_ID)
  const draftStore = createProfileDraftStore()
  // `contextMenus` is registered separately, so it is not this surface's dependency.
  const missing = missingClientCapabilities(ctx, ['slots', 'slots.entries', 'configForms'])
  if (missing.length > 0) {
    console.warn(`prompt-enhancer: DSH capabilities changed or missing: ${missing.join(', ')}; affected settings surfaces are disabled`)
  }
  // Each surface registers independently: a renamed slot or menu API in a
  // future DSH disables only that surface, never the enhance button.
  const guarded = (label, register) => {
    try { register() } catch (error) {
      console.warn(`prompt-enhancer: ${label} unavailable in this DSH version: ${error?.message ?? error}`)
    }
  }
  guarded('settings.general.item', () => ctx.slots.inject('settings.general.item', () => ctx.slots.register({
    name: 'settings.general.item',
    id: 'prompt-enhancer',
    order: 25,
    locale: NS,
    inject: () => ({ form, openPage }),
  }, PromptSettingsRow)))
  guarded('settings.section', () => ctx.slots.inject('settings.section', () => ctx.slots.register({
    name: 'settings.section',
    id: SECTION_ID,
    order: 25,
    label: () => t('settingsNav'),
    locale: NS,
    inject: () => ({ form, navigation, listModels, draftStore, preview, shortcuts, changelog }),
  }, ProfileSettingsPage)))
  guarded('settings.section.icon', () => ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
    name: 'settings.section.icon',
    id: SECTION_ID,
    order: 25,
    locale: NS,
  }, SettingsSectionIcon)))
}

/** Register the sparkle button's right-click "configure prompt" menu. */
export function registerPromptContextMenu(ctx, { form, navigation, rulePicker }) {
  if (typeof ctx.contextMenus?.register !== 'function') return
  const t = ctx.locale.bind(NS)
  try {
    ctx.effect(() => ctx.contextMenus.register({
      id: 'prompt-enhancer',
      target: 'prompt-enhancer.button',
      order: 20,
      resolve(target) {
        const explicitId = extractProfileId(target)
        const value = form.getSnapshot?.()?.value
        const profiles = Array.isArray(value?.profiles) ? value.profiles : []
        const active = value?.activeProfile ?? readActiveProfileId(form)
        const options = ruleProfileOptions(profiles, t)
        const switchRules = {
          id: 'switch-rules',
          label: t('switchRules'),
          children: options.map(option => ({
            id: `rule-${option.id}`,
            label: `${option.id === active ? '✓ ' : ''}${option.name}`,
            disabled: option.id === active || rulePicker?.getSnapshot?.().busy === true,
            failureLabel: t('activateFailed'),
            run: async () => {
              if (rulePicker !== undefined) {
                const accepted = await rulePicker.select(form, option.id)
                if (!accepted) throw new Error(t('activateFailed'))
                return
              }
              const accepted = await form.mutate([{ op: 'set', path: ['activeProfile'], value: option.id }])
              if (!accepted) throw new Error(t('activateFailed'))
            },
          })),
        }
        return [switchRules, {
          id: 'configure-prompt',
          label: t('configurePrompt'),
          separatorBefore: true,
          failureLabel: t('openFailed'),
          run: async () => {
            const opened = await openPromptConfiguration(ctx, navigation, explicitId ?? readActiveProfileId(form))
            return opened
          },
        }]
      },
    }), 'prompt-enhancer: configure prompt menu')
  } catch (error) {
    console.warn(`prompt-enhancer: contextMenus unavailable in this DSH version: ${error?.message ?? error}`)
  }
}
