import { scopedForm } from '../../config/domains.js'
import { createSettingsNavigation, openSettingsSection } from '../settings-navigation.js'
import { registerPromptContextMenu, registerPromptSettings } from './settings/register.js'
import { en, ja, ko, zh } from './locale.js'
import { EnhancePromptButton } from './composer/button.js'
import { collectDraftImages } from './composer/images.js'
import { collectDraftDocuments } from './composer/documents.js'
import { createRulePickerController } from './composer/rule-picker.js'
import { getShortcutService, registerRulePickerShortcut } from './composer/shortcuts.js'
import { createEnhanceShortcutController, registerEnhanceShortcut } from './composer/enhance-shortcut.js'
import { createRewriteController, registerRewriteTrigger } from './composer/rewrite.js'

export { EnhancePromptButton, en, ja, ko, zh }
export { registerPromptContextMenu, registerPromptSettings }

/** Locale namespace and settings-section id owned by the enhancement half. */
export const ENHANCER_NS = 'prompt-enhancer'
/**
 * The merged bundle has exactly one Loader row, so both settings sections read the
 * same configuration form. The toolbox row id is that form's key.
 */
export const CONFIG_FORM_ID = 'chat-toolbox'

/**
 * Register every Client surface owned by prompt enhancement.
 *
 * The merged toolbox client entry calls this with a context that already provides
 * `remote.promptEnhancer`, `slots` and `locale`. `configForms` stays optional here
 * for the same reason the toolbox treats it as optional: a DSH build without
 * configuration forms keeps message recall working, and this half simply has no
 * button or settings page to attach to.
 *
 * @param ctx - Client context with `slots`, `locale`, and `remote.promptEnhancer`.
 * @param remote - The `ctx.remote.promptEnhancer` namespace.
 */
export function mountEnhancerSurfaces(ctx, remote, { rewriteEnabled = true } = {}) {
  ctx.effect(
    () => ctx.locale.register(ENHANCER_NS, { zh, en, ja, ko }),
    'prompt-enhancer: dictionaries',
  )
  ctx.inject(['configForms'], (formCtx) => {
    let form = null
    try {
      form = scopedForm(formCtx.configForms.get(CONFIG_FORM_ID), 'enhancer')
    } catch (error) {
      console.warn(`prompt-enhancer: settings page unavailable: ${error?.message ?? error}`)
    }
    if (!form) return
    const navigation = createSettingsNavigation()
    const rulePicker = createRulePickerController()
    const enhanceShortcut = createEnhanceShortcutController()
    const t = formCtx.locale.bind(ENHANCER_NS)
    const shortcutEnabled = () => form.getSnapshot?.()?.value?.enhanceShortcutEnabled !== false
    const rulePickerEnabled = () => form.getSnapshot?.()?.value?.rulePickerShortcutEnabled !== false
    const shortcuts = getShortcutService(formCtx)
    // Keyboard-only features must never take down the composer button and
    // settings section with them.
    try {
      const disposeShortcut = registerRulePickerShortcut(formCtx, rulePicker, t, rulePickerEnabled)
      formCtx.effect(() => disposeShortcut, 'prompt-enhancer: rule-picker shortcut')
      const disposeEnhance = registerEnhanceShortcut(formCtx, enhanceShortcut, t, shortcutEnabled)
      formCtx.effect(() => disposeEnhance, 'prompt-enhancer: enhance shortcut')
    } catch { /* badge, context menu and button remain available */ }
    const actions = {
      enhance: (request, signal) => remote.enhance(request, signal),
      listModels: (request, signal) => remote.listModels(request, signal),
      preview: (request, signal) => remote.preview(request, signal),
      profileForm: form,
      // Image collection is resolved at call time so a conversation service that
      // mounts after this surface still serves the composer images. A build
      // without the lookup still reports a clean empty result.
      collectImages: (ids, signal) => collectDraftImages(
        typeof formCtx.get === 'function' ? formCtx.get('conversation') : undefined,
        ids,
        signal,
      ),
      // Non-image composer chips are read through the same draft resolver.
      // Their local paths never leave the browser: only a leaf name and the
      // clipped text travel to the Host.
      collectDocuments: (ids, signal, maxChars) => collectDraftDocuments(
        typeof formCtx.get === 'function' ? formCtx.get('conversation') : undefined,
        ids,
        signal,
        maxChars,
      ),
      rulePicker,
      enhanceShortcut,
      shortcuts,
      openSettings: () => openSettingsSection(formCtx),
    }
    const inputFor = sessionId => {
      let actx
      try { actx = ctx.get('sessions')?.scope?.(sessionId) } catch { actx = undefined }
      if (actx === undefined) return undefined
      try { return ctx.get('conversation')?.input?.for?.(actx) } catch { return undefined }
    }
    const rewrite = createRewriteController({
      t,
      profileForm: form,
      enhance: actions.enhance,
      collectImages: actions.collectImages,
      collectDocuments: actions.collectDocuments,
      inputFor,
    })
    actions.rewrite = rewrite
    if (rewriteEnabled) formCtx.effect(() => {
      const unregister = registerRewriteTrigger(ctx, rewrite, t)
      return () => { unregister?.(); rewrite.dispose() }
    }, 'prompt-enhancer: /rewrite trigger')
    registerPromptSettings(formCtx, {
      form,
      navigation,
      listModels: actions.listModels,
      preview: actions.preview,
      shortcuts,
    })
    formCtx.inject(['contextMenus'], (menuCtx) => {
      registerPromptContextMenu(menuCtx, { form, navigation, rulePicker })
    })
    formCtx.slots.inject('conversation.input.right', () => formCtx.slots.register({
      name: 'conversation.input.right',
      id: 'prompt-enhancer',
      order: 30,
      locale: ENHANCER_NS,
      inject: () => actions,
    }, EnhancePromptButton))
  })
}
