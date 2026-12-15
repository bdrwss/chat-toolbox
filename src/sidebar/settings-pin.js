const preference = 'dsh-chat-toolbox.settingsPinned'
const hidden = 'data-chat-toolbox-settings-hidden'

/** Keep the shell's original action, including its current settings section. */
export function settingsPin(t, seat, refresh) {
  let pinned = false
  try { pinned = globalThis.localStorage?.getItem(preference) === '1' } catch { /* session only */ }
  let icon, item, trigger
  let opening = false

  function open() {
    if (item?.isConnected) return item.click()
    if (!trigger?.isConnected || opening) return
    // The shell mounts its menu lazily. Forward the click before first paint.
    opening = true
    trigger.click()
  }

  function display() {
    if (icon) item?.setAttribute(hidden, '')
    else item?.removeAttribute(hidden)
  }

  function clear() {
    icon?.remove()
    icon = undefined
    display()
    item = trigger = undefined
    opening = false
  }

  return {
    clear,
    visible: () => Boolean(icon),
    owns: button => Boolean(button && button === (icon ?? item)),
    cancelOpen() { opening = false },
    attach(menu) {
      const button = Array.from(menu.querySelectorAll('button')).find(node =>
        /^(设置|設定|Settings|설정)(?:\s*(?:Ctrl|Cmd|⌘|Control|Meta)|$)/i.test((node.textContent ?? '').trim()))
      if (!button) return false
      item = button
      display()
      if (!opening) return false
      opening = false
      button.click()
      return true
    },
    sync(slots, host, isAccount) {
      if (!pinned) {
        icon?.remove()
        icon = undefined
        display()
        return
      }
      trigger = slots.flatMap(slot => Array.from(slot.querySelectorAll("button[aria-haspopup='menu']"))).find(isAccount)
      if (!trigger) return clear()
      if (!icon?.isConnected) {
        icon = document.createElement('button')
        icon.type = 'button'
        icon.title = t('sidebar.dock.settings')
        icon.setAttribute('aria-label', icon.title)
        icon.setAttribute(seat, 'settings')
        icon.innerHTML = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M10 2h4l.7 2.6 2 .9 2.5-1.3 2.6 4.4-2.2 1.9v3l2.2 1.9-2.6 4.4-2.5-1.3-2 .9L14 22h-4l-.7-2.6-2-.9-2.5 1.3-2.6-4.4 2.2-1.9v-3L2.2 8.6l2.6-4.4 2.5 1.3 2-.9Z"/><circle cx="12" cy="12" r="3.3"/></svg>'
        icon.addEventListener('click', open)
        host().appendChild(icon)
      }
      display()
    },
    action(pin, key) {
      return {
        id: pin ? 'pin' : 'unpin',
        label: t(pin ? 'sidebar.dock.pinSettings' : 'sidebar.dock.unpin'),
        icon: { key },
        run() {
          pinned = pin
          try { globalThis.localStorage?.setItem(preference, pin ? '1' : '0') } catch { /* session only */ }
          refresh()
        },
      }
    },
  }
}
