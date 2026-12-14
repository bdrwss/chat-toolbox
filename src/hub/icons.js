/** Glyphs for the expert / skill / connector hub. */
import React from 'react'

const h = React.createElement

/** Shared attributes of every card glyph: 16px, stroked, decorative. */
function glyph(size, ...children) {
  return h('svg', {
    viewBox: '0 0 16 16',
    width: size,
    height: size,
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.3,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
    focusable: 'false',
  }, ...children)
}

/**
 * Left-navigation launcher glyph: one hub node joined to three satellites, so
 * the entry reads as "the place that gathers experts, skills, and connectors"
 * and stays distinct from the sidebar's own apps glyph.
 * @param {{ size?: number }} props - `size` in CSS pixels; the sidebar asks for 16–18.
 */
export function HubPanelIcon({ size = 18 }) {
  return h('svg', {
    viewBox: '0 0 16 16',
    width: size,
    height: size,
    fill: 'none',
    'aria-hidden': true,
    focusable: 'false',
  },
  h('circle', { cx: 8, cy: 8, r: 1.9, fill: 'currentColor' }),
  h('circle', { cx: 3.2, cy: 3.8, r: 1.5, stroke: 'currentColor', strokeWidth: 1.3 }),
  h('circle', { cx: 12.8, cy: 3.8, r: 1.5, stroke: 'currentColor', strokeWidth: 1.3 }),
  h('circle', { cx: 8, cy: 13.4, r: 1.5, stroke: 'currentColor', strokeWidth: 1.3 }),
  h('path', {
    d: 'M4.4 5 6.7 6.8M11.6 5 9.3 6.8M8 9.9v2',
    stroke: 'currentColor',
    strokeWidth: 1.3,
    strokeLinecap: 'round',
  }))
}

/** An expert of the plugin's own: a head and shoulders. */
export function ExpertIcon({ size = 16 }) {
  return glyph(size,
    h('circle', { cx: 8, cy: 5.4, r: 2.5 }),
    h('path', { d: 'M3.4 13.6c.6-2.6 2.3-4 4.6-4s4 1.4 4.6 4' }))
}

/** A preset the Host ships: layers it composes. */
export function PresetIcon({ size = 16 }) {
  return glyph(size,
    h('path', { d: 'M8 2.4 13.6 5.4 8 8.4 2.4 5.4Z' }),
    h('path', { d: 'M2.4 8.4 8 11.4l5.6-3M2.4 11.2 8 14.2l5.6-3' }))
}

/** A skill: a bolt. */
export function SkillIcon({ size = 16 }) {
  return glyph(size, h('path', { d: 'M9.2 1.8 4 9h3.6L6.8 14.2 12 7H8.4Z' }))
}
