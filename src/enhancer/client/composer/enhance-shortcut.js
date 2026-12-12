const COMMAND_ID = 'prompt-enhancer.enhance'

/** Per-composer handlers; only the visible Session owns a global shortcut. */
export function createEnhanceShortcutController() {
  const owners = new Map()
  return {
    register(sessionId, owner) {
      owners.set(sessionId, owner)
      return () => {
        if (owners.get(sessionId) === owner) owners.delete(sessionId)
      }
    },
    trigger() {
      const available = [...owners.values()].filter(owner => {
        try { return owner.available() } catch { return false }
      })
      const owner = available.at(-1)
      if (owner === undefined) return false
      try { owner.trigger() } catch { return false }
      return true
    },
  }
}

/**
 * Register the enhance command with DSH. Desktop gets Ctrl/Cmd+E; Web gets
 * Ctrl+Alt+E because bare Ctrl+E is not an allowed browser binding here.
 * Registration failure only loses the shortcut: the composer button and the
 * rest of PromptCraft must still mount.
 */
export function registerEnhanceShortcut(ctx, controller, t, enabled) {
  let shortcuts
  try { shortcuts = ctx?.get?.('shortcuts') ?? ctx?.shortcuts } catch { shortcuts = undefined }
  if (typeof shortcuts?.register !== 'function') return () => {}
  const definition = defaults => ({
    id: COMMAND_ID,
    label: () => t('enhanceShortcutLabel'),
    aliases: ['enhance prompt', 'rewrite prompt', '提示词增强'],
    defaults,
    regions: ['editable', 'page'],
    modals: [],
    resolve() {
      if (enabled?.() === false) return { status: 'pass' }
      return controller.trigger()
        ? { status: 'handled', run() {} }
        : { status: 'pass' }
    },
  })
  const platforms = ['windows', 'linux', 'macos']
  const desktop = Object.fromEntries(platforms.map(platform => [
    `desktop:${platform}`,
    { code: 'KeyE', modifiers: [platform === 'macos' ? 'meta' : 'control'] },
  ]))
  const web = Object.fromEntries(platforms.map(platform => [
    `web:${platform}`,
    { code: 'KeyE', modifiers: ['control', 'alt'] },
  ]))
  try {
    return shortcuts.register(definition({ ...desktop, ...web }))
  } catch {
    try { return shortcuts.register(definition({})) } catch { return () => {} }
  }
}
