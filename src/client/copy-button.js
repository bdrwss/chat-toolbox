/**
 * A button that copies one block of text and says so for a moment.
 *
 * It uses the Clipboard API only: where that is unavailable (an insecure
 * context) the caller is told, so the page can offer the manual way instead of
 * failing silently.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { iconButton } from './settings-ui.js'

const FEEDBACK_MS = 1600

/**
 * @param {{ text: string, label: string, copiedLabel: string, className: string, onError?: () => void }} props
 */
export function CopyButton({ text, label, copiedLabel, className, onError }) {
  const [copied, setCopied] = useState(false)
  const timer = useRef(undefined)

  useEffect(() => () => {
    if (timer.current !== undefined) clearTimeout(timer.current)
  }, [])

  const copy = useCallback(async () => {
    try {
      const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard
      if (clipboard === undefined || typeof clipboard.writeText !== 'function') {
        throw new Error('clipboard unavailable')
      }
      await clipboard.writeText(text)
      setCopied(true)
      if (timer.current !== undefined) clearTimeout(timer.current)
      timer.current = setTimeout(() => { setCopied(false) }, FEEDBACK_MS)
      // A pending reset must not keep a Node test process alive.
      timer.current?.unref?.()
    } catch {
      onError?.()
    }
  }, [onError, text])

  return iconButton(copied ? 'done' : 'copy', copied ? copiedLabel : label, {
    className, onClick: () => { void copy() },
  })
}
