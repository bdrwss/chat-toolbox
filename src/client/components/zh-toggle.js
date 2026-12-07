import React, { useSyncExternalStore } from 'react'
import { IconButtonWithTooltip } from '../tooltip.js'
import {
  getChatZhLive,
  nextChatZhState,
  setChatZhLive,
  subscribeChatZh,
  writeChatZhConfig,
} from '../zh/live.js'

/** `A` beside a compact 文-like mark: a translation glyph that stays legible at 15px. */
function ZhGlyph() {
  return React.createElement('svg', {
    viewBox: '0 0 16 16', width: 15, height: 15, fill: 'none', 'aria-hidden': true,
  },
  React.createElement('path', {
    d: 'M2.6 13L5.4 4.4L8.2 13',
    stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round',
  }),
  React.createElement('path', {
    d: 'M3.6 10.2H7.2',
    stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round',
  }),
  React.createElement('path', {
    d: 'M10.4 4.6H14.2',
    stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round',
  }),
  React.createElement('circle', { cx: 12.3, cy: 3.2, r: 0.7, fill: 'currentColor' }),
  React.createElement('path', {
    d: 'M11.1 6.4L13.6 8.8M13.6 6.4L11.1 8.8',
    stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round',
  }))
}

/**
 * Session-header quick toggle: 双语 → 仅中文 → 关 → 双语.
 *
 * The live state flips at once (the mounted guard re-renders synchronously), and
 * the same choice is persisted through the plugin's config form, so the Host poll
 * that follows agrees instead of flipping it back. When the form refuses the
 * write the button returns to the saved choice; without a config form at all the
 * choice lasts for this session.
 */
export function ChatZhToggleButton({ t }) {
  const state = useSyncExternalStore(subscribeChatZh, getChatZhLive, getChatZhLive)
  const label = state.enabled === false
    ? t('chatZh.toggleOff')
    : state.mode === 'zh'
      ? t('chatZh.toggleZh')
      : t('chatZh.toggleBilingual')
  return React.createElement(IconButtonWithTooltip, {
    className: 'dsh-mr-header-btn',
    label,
    side: 'bottom',
    onClick: () => {
      const next = nextChatZhState(state)
      setChatZhLive({
        enabled: next.enabled,
        mode: next.mode,
        target: state.target,
        dict: state.dict,
      })
      // When the config form refuses the write, fall back to what is really
      // saved: the new choice would only last until the next poll, which is
      // harder to notice than a button that returns at once.
      void writeChatZhConfig({ chatZh: next.enabled, chatZhMode: next.mode }).then((persisted) => {
        if (persisted === false) {
          setChatZhLive({ enabled: state.enabled, mode: state.mode, target: state.target, dict: state.dict })
        }
      })
    },
  }, React.createElement(ZhGlyph))
}