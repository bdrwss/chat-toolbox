import React, { useSyncExternalStore } from 'react'
import { IconButtonWithTooltip } from '../shared/tooltip.js'
import {
  getChatZhLive,
  nextChatZhState,
  setChatZhLive,
  subscribeChatZh,
  writeChatZhConfig,
} from './chat/live.js'

// Three distinct silhouettes at the native header's 15px icon size.
const GLYPHS = {
  original: 'M2.8 13.5 8 2.5l5.2 11M4.6 9.7h6.8',
  bilingual: 'M1 13.5 4.5 5 8 13.5M2.2 10.5h4.6M10.9 1.8v1.9M7.6 3.7h7.1M13 3.7c-.6 3.2-2.2 5.4-4.7 6.7M9 5.5c1.2 2.2 3.1 4 5.7 4.9',
  zh: 'M8 1.6v2.3M1.8 4h12.4M11.4 4c-.9 4.9-3.9 8.1-9.2 10M4.1 6.2c1.8 3.9 5.2 6.3 9.7 7.8',
}

function ZhGlyph({ mode }) {
  return React.createElement('svg', {
    viewBox: '0 0 16 16', width: 15, height: 15, fill: 'none', 'aria-hidden': true, focusable: false,
  }, React.createElement('path', {
    d: GLYPHS[mode], stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round',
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
export function ChatZhToggleButton({ t, shortcut, disabled = false }) {
  const state = useSyncExternalStore(subscribeChatZh, getChatZhLive, getChatZhLive)
  const mode = state.enabled === false ? 'original' : state.mode
  const label = [
    t(mode === 'original' ? 'chatZh.toggleOff' : mode === 'zh' ? 'chatZh.toggleZh' : 'chatZh.toggleBilingual'),
    typeof shortcut === 'string' && shortcut.trim(),
    state.translator === false && t('chatZh.dictionaryMode'),
  ].filter(Boolean).join(' · ')
  return React.createElement(IconButtonWithTooltip, {
    className: 'dsh-mr-header-btn',
    disabled,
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
  }, React.createElement(ZhGlyph, { mode }))
}