import React, { useEffect, useRef, useState } from 'react'
import { remoteValueOf } from '../../../client/utils.js'

const h = React.createElement

/**
 * Collapsible package release notes. The file is fetched only on first expand
 * and rendered as preformatted text, never as Markdown or HTML.
 */
export function ChangelogPanel({ changelog, t }) {
  const [open, setOpen] = useState(false)
  const [state, setState] = useState({ status: 'idle', text: '', truncated: false })
  const request = useRef(0)
  const controller = useRef(null)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      request.current += 1
      controller.current?.abort()
    }
  }, [])

  const load = async () => {
    if (typeof changelog !== 'function' || state.status === 'loading' || state.status === 'ready') return
    const seq = ++request.current
    controller.current?.abort()
    const abort = new AbortController()
    controller.current = abort
    setState(current => ({ ...current, status: 'loading' }))
    try {
      const response = await changelog(abort.signal)
      if (!mounted.current || seq !== request.current) return
      const value = remoteValueOf(response)
      if (typeof value?.text !== 'string') throw new Error('changelog unavailable')
      setState({
        status: value.text === '' ? 'empty' : 'ready',
        text: value.text,
        truncated: value.truncated === true,
      })
    } catch (error) {
      if (!mounted.current || seq !== request.current || error?.name === 'AbortError') return
      setState(current => ({ ...current, status: 'error' }))
    }
  }

  const toggle = () => {
    const next = !open
    setOpen(next)
    if (next) void load()
  }

  const panelId = 'dsh-pe-changelog-panel'
  return h('section', { className: 'dsh-pe-changelog' },
    h('button', {
      type: 'button',
      id: 'dsh-pe-changelog-toggle',
      className: 'dsh-pe-changelog-toggle',
      'aria-expanded': open,
      'aria-controls': panelId,
      onClick: toggle,
    }, h('span', null, t('changelogTitle')), h('span', { 'aria-hidden': true }, open ? '▴' : '▾')),
    open ? h('div', { id: panelId, className: 'dsh-pe-changelog-body' },
      state.status === 'loading' ? h('p', { className: 'dsh-pe-hint' }, t('changelogLoading')) : null,
      state.status === 'error' ? h('div', { className: 'dsh-pe-changelog-empty' },
        h('p', { className: 'dsh-pe-hint dsh-pe-hint-warn', role: 'alert' }, t('changelogFailed')),
        h('button', { id: 'dsh-pe-changelog-retry', type: 'button', className: 'dsh-pe-btn', onClick: load }, t('changelogRetry'))) : null,
      state.status === 'empty' ? h('p', { className: 'dsh-pe-hint' }, t('changelogEmpty')) : null,
      state.status === 'ready' ? h(React.Fragment, null,
        h('pre', { className: 'dsh-pe-changelog-text' }, state.text),
        state.truncated ? h('p', { className: 'dsh-pe-hint' }, t('changelogTruncated')) : null) : null) : null)
}
