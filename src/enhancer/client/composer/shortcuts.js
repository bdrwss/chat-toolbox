export const RULE_PICKER_SHORTCUT_COMMAND_ID = 'prompt-enhancer.rule-picker'
const COMMAND_ID = RULE_PICKER_SHORTCUT_COMMAND_ID

/** Resolve the optional DSH shortcut service without reading an uninjected property. */
export function getShortcutService(ctx) {
  try {
    const service = ctx?.get?.('shortcuts') ?? ctx?.shortcuts
    return service && typeof service.describeBinding === 'function' && typeof service.edit === 'function'
      ? service
      : undefined
  } catch {
    return undefined
  }
}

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
export function registerRulePickerShortcut(ctx, controller, t, enabled) {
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
      if (enabled?.() === false) return { status: 'pass' }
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
  const currentProfile = `${shortcuts.runtime ?? 'desktop'}:${shortcuts.platform ?? 'windows'}`
  try {
    return shortcuts.register(definition(defaults))
  } catch {
    // DSH validates every declared profile atomically. One unsupported Linux
    // Web default must not erase a valid Windows/macOS default on the same
    // client. Retry only the active profile before giving up and going unbound.
    const localDefault = defaults[currentProfile]
    if (localDefault !== undefined) {
      try { return shortcuts.register(definition({ [currentProfile]: localDefault })) } catch {}
    }
    try {
      const dispose = shortcuts.register(definition({}))
      if (enabled?.() !== false) controller.setShortcutConflict(true)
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
