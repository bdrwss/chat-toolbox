import React from 'react'

/**
 * Inline stroke icons drawn at 15-16px inside currentColor buttons. Masked or
 * plain SVG glyphs only: no raster images, no external references.
 */

export function RecallIcon() {
  return React.createElement('svg', {
    viewBox: '0 0 16 16', width: 15, height: 15, fill: 'none', 'aria-hidden': true,
  },
  React.createElement('path', {
    d: 'M6 4.2L2.8 7.4L6 10.6',
    stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round',
  }),
  React.createElement('path', {
    d: 'M3.2 7.4H9.6C11.7 7.4 13.4 9.1 13.4 11.2C13.4 12.1 13.1 12.9 12.6 13.5',
    stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round',
  }))
}

export function CopyIcon() {
  return React.createElement('svg', {
    viewBox: '0 0 16 16', width: 15, height: 15, fill: 'none', 'aria-hidden': true,
  },
  React.createElement('rect', {
    x: 5.2, y: 5.2, width: 8.2, height: 8.2, rx: 1.8, stroke: 'currentColor', strokeWidth: 1.4,
  }),
  React.createElement('path', {
    d: 'M10.8 5.2V3.8C10.8 2.9 10.1 2.2 9.2 2.2H3.8C2.9 2.2 2.2 2.9 2.2 3.8V9.2C2.2 10.1 2.9 10.8 3.8 10.8H5.2',
    stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round',
  }))
}

export function CheckIcon() {
  return React.createElement('svg', {
    viewBox: '0 0 16 16', width: 15, height: 15, fill: 'none', 'aria-hidden': true,
  },
  React.createElement('path', {
    d: 'M3.2 8.4L6.4 11.6L12.8 4.8',
    stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round',
  }))
}

export function WarningIcon() {
  return React.createElement('svg', {
    viewBox: '0 0 16 16', width: 16, height: 16, fill: 'none', 'aria-hidden': true,
  },
  React.createElement('circle', {
    cx: 8, cy: 8, r: 6.2, stroke: 'currentColor', strokeWidth: 1.5,
  }),
  React.createElement('path', {
    d: 'M8 4.8V8.4', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round',
  }),
  React.createElement('circle', {
    cx: 8, cy: 11, r: 0.85, fill: 'currentColor',
  }))
}

export function CloseIcon() {
  return React.createElement('svg', {
    viewBox: '0 0 16 16', width: 14, height: 14, fill: 'none', 'aria-hidden': true,
  },
  React.createElement('path', {
    d: 'M4.5 4.5L11.5 11.5M11.5 4.5L4.5 11.5',
    stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round',
  }))
}

export function SpinnerIcon() {
  return React.createElement('svg', {
    viewBox: '0 0 16 16', width: 15, height: 15, fill: 'none', 'aria-hidden': true,
  },
  React.createElement('circle', {
    cx: 8, cy: 8, r: 5.8, stroke: 'currentColor', strokeWidth: 1.7, strokeOpacity: 0.25,
  }),
  React.createElement('path', {
    d: 'M8 2.2A5.8 5.8 0 0 1 13.8 8', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round',
  }))
}

/** Chat bubble glyph for the merged conversation toggle (masked, currentColor ink). */
export const CHAT_BUBBLE_MASK = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%23000' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M13.6 7.9c0 2.4-2.5 4.3-5.6 4.3-.8 0-1.5-.1-2.2-.4L3 13.4l.6-2.1C2.5 10.3 2.4 9.1 2.4 7.9c0-2.4 2.5-4.3 5.6-4.3s5.6 1.9 5.6 4.3Z'/%3E%3C/svg%3E\")"
