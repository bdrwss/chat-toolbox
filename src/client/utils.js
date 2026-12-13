import React, { useEffect, useState } from 'react'

/** Resolve a delegated event target, including text inside a control. */
export function elementOf(node) {
  const element = typeof node?.closest === 'function' ? node : node?.parentElement
  return typeof element?.closest === 'function' ? element : null
}

/**
 * Read a Remote answer as its value: the Remote envelope (`{ ok, value }`), a
 * `{ value }` frame, or the bare value. Every answer-reading call site goes
 * through this, so a protocol detail cannot silently turn a good answer into
 * "rejected".
 * @param {unknown} response
 * @returns {any}
 */
export function remoteValueOf(response) {
  if (response === null || typeof response !== 'object') return undefined
  if ('ok' in response) return response.ok === true ? response.value : undefined
  return 'value' in response ? response.value : response
}

/** Reset Host-owned forms before rendering a different Remote namespace. */
export function useRemoteKey(remote) {
  const [host, setHost] = useState({ remote, key: 0 })
  if (remote !== host.remote) setHost({ remote, key: host.key + 1 })
  return host.key
}

/** A sparse response would leave an undefined item in a card loop. */
export function hasNamedRows(rows, key = 'name') {
  if (!Array.isArray(rows)) return false
  for (const row of rows) if (typeof row?.[key] !== 'string' || !row[key]) return false
  return true
}

function pad2(value) {
  return String(value).padStart(2, '0')
}

/** Clock label for a message timestamp: HH:mm today, localized date otherwise. */
export function formatMessageClock(time, t, now = Date.now()) {
  if (typeof time !== 'number' || !Number.isFinite(time)) return ''
  const date = new Date(time)
  const current = new Date(now)
  const clock = `${pad2(date.getHours())}:${pad2(date.getMinutes())}`
  if (
    date.getFullYear() === current.getFullYear()
    && date.getMonth() === current.getMonth()
    && date.getDate() === current.getDate()
  ) {
    return clock
  }
  const params = { y: date.getFullYear(), m: date.getMonth() + 1, d: date.getDate() }
  const md = date.getFullYear() === current.getFullYear()
    ? t('clock.md', params)
    : t('clock.ymd', params)
  return `${md} ${clock}`
}

/** Re-render once per local calendar day so date labels roll over at midnight. */
export function useCalendarDay() {
  const [day, setDay] = useState(() => {
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    return d.getTime()
  })
  useEffect(() => {
    const next = new Date()
    next.setHours(24, 0, 0, 0)
    const delay = Math.max(next.getTime() - Date.now(), 1000)
    const timer = setTimeout(() => {
      const updated = new Date()
      updated.setHours(0, 0, 0, 0)
      setDay(updated.getTime())
    }, delay)
    return () => { clearTimeout(timer) }
  }, [day])
  return day
}

const EMPTY_TEXT_FACTS = Object.freeze({})
const EMPTY_INBOX_LIST = Object.freeze([])
const FALLBACK_USE_ACCESS = () => true
const FALLBACK_USE_CHAT = () => false
const FALLBACK_USE_LATEST_CHAT = () => true

export {
  EMPTY_TEXT_FACTS,
  EMPTY_INBOX_LIST,
  FALLBACK_USE_ACCESS,
  FALLBACK_USE_CHAT,
  FALLBACK_USE_LATEST_CHAT,
}

/** Split user message content into composer-ready text, attachments, and other blocks. */
export function extractUserContentParts(content) {
  const blocks = Array.isArray(content) ? content : []
  const texts = []
  const attachments = []
  const extraBlocks = []
  for (const block of blocks) {
    if (!block || typeof block !== 'object') {
      extraBlocks.push(block)
      continue
    }
    if (block.type === 'text' && typeof block.text === 'string') {
      texts.push(block.text)
    } else if (block.type === 'image' && block.attachment !== undefined) {
      attachments.push({ type: 'image', image: { attachment: block.attachment } })
    } else if (block.type === 'file' && block.attachment !== undefined) {
      attachments.push({ type: 'file', file: block.attachment })
    } else {
      extraBlocks.push(block)
    }
  }
  return {
    text: texts.join(''),
    attachments,
    extraBlocks,
  }
}

/** Whether an Escape keypress is owned by an active editable or overlay control. */
export function isEscapeOwnedByActiveControl(event) {
  if (event.defaultPrevented || event.isComposing) return true
  const active = typeof document !== 'undefined' ? document.activeElement : null
  const target = active || event.target
  if (!target || typeof target !== 'object') return false
  if (target.isContentEditable) return true
  const tag = typeof target.tagName === 'string' ? target.tagName.toUpperCase() : ''
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  if (typeof target.closest === 'function') {
    if (target.closest('[contenteditable="true"], [contenteditable=""], [role="dialog"], [role="menu"], [role="listbox"]')) {
      return true
    }
  }
  return false
}
