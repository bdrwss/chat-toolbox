const COMMAND_ID = 'prompt-enhancer.rule-picker'

/**
 * Register the rule-picker command through DSH's own command system.
 *
 * Ctrl+J is a valid desktop default but Web rejects a bare Ctrl+J as a browser
 * shortcut. Register only desktop defaults; Web users can assign a combination
 * in DSH shortcut settings. Any other collision also degrades to an unbound
 * command instead of breaking the PromptCraft child plugin.
 *
 * Never access `ctx.console` here: it is not an injected client service in this
 * composition and reading it throws "cannot get property console without inject".
 */
export function registerRulePickerShortcut(ctx, controller, t) {
  let shortcuts
  try { shortcuts = ctx?.get?.('shortcuts') ?? ctx?.shortcuts } catch { shortcuts = undefined }
  if (typeof shortcuts?.register !== 'function') return () => {}
  const definition = defaults => ({
    id: COMMAND_ID,
    label: () => t('shortcutSwitchRules'),
    aliases: ['prompt craft rules', 'enhancement rules', '切换提示词规则'],
    defaults,
    regions: ['editable', 'page'],
    modals: [],
    resolve() {
      return {
        status: 'handled',
        run() { controller.openFromShortcut() },
      }
    },
  })
  const binding = { code: 'KeyJ', modifiers: ['control'] }
  const platforms = ['windows', 'linux', 'macos']
  const defaults = Object.fromEntries(
    platforms.map(platform => [`desktop:${platform}`, binding]),
  )
  try {
    return shortcuts.register(definition(defaults))
  } catch {
    try {
      const dispose = shortcuts.register(definition({}))
      controller.setShortcutConflict(true)
      return () => {
        dispose?.()
        controller.setShortcutConflict(false)
      }
    } catch {
      // The badge and context menu remain fully usable without a shortcut.
      return () => {}
    }
  }
}
