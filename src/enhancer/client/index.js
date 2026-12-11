import { createSettingsNavigation } from '../settings-navigation.js'
import { registerPromptContextMenu, registerPromptSettings } from './settings/register.js'
import { en, ja, ko, zh } from './locale.js'
import { EnhancePromptButton } from './composer/button.js'
import { collectDraftImages } from './composer/images.js'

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
export function mountEnhancerSurfaces(ctx, remote) {
  ctx.effect(
    () => ctx.locale.register(ENHANCER_NS, { zh, en, ja, ko }),
    'prompt-enhancer: dictionaries',
  )
  ctx.inject(['configForms'], (formCtx) => {
    let form = null
    try {
      form = formCtx.configForms.get(CONFIG_FORM_ID) ?? null
    } catch (error) {
      console.warn(`prompt-enhancer: settings page unavailable: ${error?.message ?? error}`)
    }
    if (!form) return
    const navigation = createSettingsNavigation()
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
    }
    registerPromptSettings(formCtx, {
      form,
      navigation,
      listModels: actions.listModels,
      preview: actions.preview,
    })
    formCtx.inject(['contextMenus'], (menuCtx) => {
      registerPromptContextMenu(menuCtx, { form, navigation })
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
