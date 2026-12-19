import React, { useEffect, useRef, useState } from 'react'
import { Modal } from '../shared/dialog.js'
import { parseServers } from './parse.js'

const h = React.createElement
const NS = 'chat-toolbox-json-import'
const zh = {
  title: '从 JSON 导入', close: '关闭', preview: '预览', edit: '返回编辑', save: '导入所选', retry: '重试所选',
  source: '粘贴 MCP 服务器 JSON',
  loading: '正在读取服务器列表…', headers: '请求头（值已隐藏）', env: '环境变量（值已隐藏）',
  stop: '关闭会停止后续导入。正在保存的服务器可能已生效，请在连接器列表中核对。',
  invalid: '无法识别配置。请检查 JSON 格式和服务器列表。', unavailable: '无法获取官方服务器列表，请检查权限后重试。',
  hint: '导入后将立即启用所选服务器。已有同名配置会跳过。', local: '本地命令', folder: '工作目录', defaultFolder: '宿主默认目录',
  confirm: '我已核对上述命令，允许它以我的权限在沙箱外运行。', ready: '待导入', done: '已导入', saving: '正在导入…',
  failed: '保存失败，请检查配置和权限后重试。', conflict: '服务器列表已变化，请重试。',
  'name-taken': '名称冲突，已跳过', 'name-invalid': '名称无效', unsupported: '包含不支持的字段或类型',
  'invalid-server': '服务器配置无效', 'invalid-url': '地址无效', 'invalid-command': '命令无效', 'invalid-fields': '字段无效', disabled: '已停用，跳过导入',
}
const en = {
  title: 'Import from JSON', close: 'Close', preview: 'Preview', edit: 'Back to edit', save: 'Import selected', retry: 'Retry selected',
  source: 'Paste MCP server JSON',
  loading: 'Loading the server list…', headers: 'Headers (values hidden)', env: 'Environment (values hidden)',
  stop: 'Closing stops remaining imports. The current save may still take effect. Check the server list.',
  invalid: 'Check the JSON syntax and server list.', unavailable: 'Could not load the server list. Check permissions and retry.',
  hint: 'Selected servers start on import. Existing names are skipped.', local: 'Local command', folder: 'Working directory', defaultFolder: 'Host default',
  confirm: 'I reviewed this command and allow it to run outside the sandbox with my permissions.', ready: 'Pending', done: 'Imported', saving: 'Importing…',
  failed: 'Save failed. Check the configuration and permissions and retry.', conflict: 'The server list changed. Retry to check again.',
  'name-taken': 'Name in use, skipped', 'name-invalid': 'Invalid name', unsupported: 'Unsupported field or type',
  'invalid-server': 'Invalid server', 'invalid-url': 'Invalid URL', 'invalid-command': 'Invalid command', 'invalid-fields': 'Invalid fields', disabled: 'Disabled, skipped',
}
export const dictionaries = Object.freeze({ zh, en })

const styles = `
.ct-json-btn{cursor:pointer;font:inherit;font-size:13px;font-weight:500;border-radius:8px;border:1px solid var(--dsw-alias-border-l2,GrayText);background:transparent;color:inherit;padding:5px 12px;min-height:32px;max-width:100%;overflow-wrap:anywhere}
.ct-json-btn:hover:enabled{background:var(--dsw-alias-interactive-bg-hover,ButtonFace)}
.ct-json-btn:active:enabled{background:var(--dsw-alias-interactive-bg-hover-solid,ButtonShadow)}
.ct-json-btn:disabled{cursor:default;opacity:.5}
.ct-json-btn:focus-visible,.ct-json-body :focus-visible{outline:2px solid var(--dsw-alias-brand-primary,Highlight);outline-offset:2px}
.ct-json-body,.ct-json-item{display:grid;gap:10px;min-width:0;overflow-wrap:anywhere;font-size:13px}
.ct-json-item,.ct-json-body textarea{padding:12px;border-radius:10px;border:1px solid var(--dsw-alias-border-l2,GrayText)}
.ct-json-body textarea{box-sizing:border-box;width:100%;resize:vertical;color:inherit;background:transparent;font:13px/1.5 monospace}
.ct-json-item label{display:flex;align-items:flex-start;gap:6px;cursor:pointer}
.ct-json-item label input{flex:none;accent-color:var(--dsw-alias-brand-primary,Highlight)}
.ct-json-body textarea[aria-invalid=true]{border-color:var(--dsw-alias-state-error-primary,Firebrick)}
@media(pointer:coarse){.ct-json-item label,.ct-json-btn{min-height:40px}}
.ct-json-body [role=alert]{color:var(--dsw-alias-state-error-primary,CanvasText)}
.ct-json-body code{white-space:pre-wrap;unicode-bidi:isolate;direction:ltr}
`

// Keep only the first revision and the names. Never retain raw server configurations.
async function snapshot(remote, signal) {
  const controller = new AbortController()
  const cancel = () => controller.abort()
  signal.throwIfAborted()
  signal.addEventListener('abort', cancel, { once: true })
  const timer = setTimeout(cancel, 15000)
  try {
    for await (const frame of remote.watchServers(controller.signal)) {
      controller.signal.throwIfAborted()
      const list = frame?.value ?? frame
      if (frame?.ok === false || !list?.available || !list.revision || !Array.isArray(list.servers)) break
      return { revision: list.revision, names: list.servers.map(server => server.name) }
    }
    throw new Error('unavailable')
  } finally {
    clearTimeout(timer)
    signal.removeEventListener('abort', cancel)
    cancel()
  }
}

function button(label, onClick, disabled = false, extra) {
  return h('button', { type: 'button', className: 'ct-json-btn', onClick, disabled, ...extra }, label)
}

export function JsonImportDialog({ remote, t, onClose }) {
  const [text, setText] = useState('')
  const [rows, setRows] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const active = useRef(null)
  useEffect(() => () => active.current?.abort(), [])

  async function run(work) {
    if (active.current) return
    const request = new AbortController()
    active.current = request
    setBusy(true)
    setError('')
    try {
      await work(request.signal)
    } catch {
      if (!request.signal.aborted) setError('unavailable')
    } finally {
      if (!request.signal.aborted) setBusy(false)
      active.current = null
    }
  }

  function preview(signal) {
    const load = names => {
      try { return parseServers(text, names) } catch { return [] }
    }
    if (!load([]).length) return setError('invalid')
    return snapshot(remote, signal).then(({ names }) => {
      if (!signal.aborted) setRows(load(names).map(row => ({ ...row, selected: row.draft?.transport === 'streamable-http' })))
    })
  }

  function patch(index, change) {
    setRows(current => current.map((row, i) => i === index ? { ...row, ...change } : row))
  }

  async function save(signal) {
    for (const [index, row] of rows.entries()) {
      if (!row.selected || row.error || row.status === 'done') continue
      signal.throwIfAborted()
      patch(index, { status: 'saving' })
      let status = 'failed'
      try {
        const { names, revision } = await snapshot(remote, signal)
        signal.throwIfAborted()
        const current = parseServers(text, names)[index]
        if (current.error || !current.draft || current.name !== row.name) {
          patch(index, { selected: false, error: current.error ?? 'invalid-server', status: undefined })
          continue
        }
        // No row id: only create. Never pass a signal in the optional edit-id position.
        const answer = await remote.saveServer(current.draft, revision)
        if (answer?.ok === true) status = 'done'
        else if (answer?.error?.code === 'connectors/conflict') status = 'conflict'
      } catch {
        if (signal.aborted) return
      }
      if (signal.aborted) return
      patch(index, { status, selected: status !== 'done' && row.draft.transport !== 'stdio' })
    }
  }

  const reviewing = rows.length > 0
  const retry = rows.some(row => ['failed', 'conflict'].includes(row.status))
  const footer = reviewing ? h(React.Fragment, null,
    button(t('edit'), () => setRows([]), busy),
    button(t(retry ? 'retry' : 'save'), () => run(save), busy || !rows.some(row => row.selected)))
    : button(t('preview'), () => run(preview), busy || !text.trim())
  const close = () => {
    active.current?.abort()
    onClose()
  }
  return h(Modal, { title: t('title'), titleId: NS, closeLabel: t('close'), onClose: close, footer },
    h('style', null, styles),
    h('div', { className: 'ct-json-body' }, error && h('div', { role: 'alert' }, t(error)),
      busy && h('div', { role: 'status' }, t(reviewing ? 'stop' : 'loading')),
      !reviewing && h(React.Fragment, null,
        h('label', { htmlFor: `${NS}-text` }, t('source')),
        h('textarea', { id: `${NS}-text`, rows: 9, 'data-ct-initial-focus': '', spellCheck: false, autoComplete: 'off', value: text, disabled: busy,
          placeholder: '{"mcpServers":{"docs":{"url":"https://example.com/mcp"}}}', 'aria-invalid': error === 'invalid',
          onChange: event => { setText(event.target.value); setError('') } })),
      reviewing && h('div', null, t('hint')),
      rows.map(({ draft, name, selected, error: problem, status }, index) => {
        const local = draft?.transport === 'stdio'
        const keys = (local ? draft.env : draft?.headers ?? []).map(entry => entry.key)
        if (draft?.auth === 'token') keys.unshift('Authorization')
        return h('section', { key: index, className: 'ct-json-item' },
          h('strong', null, name || `#${index + 1}`),
          keys.length > 0 && h('div', null, t(local ? 'env' : 'headers'), ' ', h('code', null, keys.join(', '))),
          local && !problem && status !== 'done' && h(React.Fragment, null,
            h('div', null, t('local'), ' ', h('code', null, JSON.stringify([draft.command, ...draft.args]))),
            h('div', null, t('folder'), ' ', h('code', null, draft.cwd ? JSON.stringify(draft.cwd) : t('defaultFolder')))),
          draft && !problem && status !== 'done' && h('label', null,
            h('input', { type: 'checkbox', checked: selected, disabled: busy, id: `${NS}-${index}`,
              onChange: event => patch(index, { selected: event.target.checked }) }),
            local ? t('confirm') : new URL(draft.url).origin),
          h('div', { role: 'status' }, t(problem || status || 'ready')))
      })))
}

/** Add the import entry as the third segment of the official transport control. */
export function JsonImportDock({ remote, t }) {
  const [open, setOpen] = useState(false)
  const injected = useRef(null)
  useEffect(() => {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return
    let stopped = false
    const attach = () => {
      if (stopped) return
      const first = document.getElementById('connectors-server-transport-stdio')
      const list = first?.closest?.('[role="tablist"]')
      if (list === null || list === undefined || list.querySelector('[data-ct-json-import]')) return
      const control = document.createElement('button')
      control.type = 'button'
      control.setAttribute('role', 'tab')
      control.setAttribute('aria-label', t('title'))
      control.setAttribute('data-ct-json-import', '')
      control.className = first.className
      control.textContent = t('title')
      control.addEventListener('click', () => setOpen(true))
      list.appendChild(control)
      injected.current = control
    }
    attach()
    const observer = new MutationObserver(attach)
    observer.observe(document.body, { childList: true, subtree: true })
    return () => {
      stopped = true
      observer.disconnect()
      injected.current?.remove()
      injected.current = null
    }
  }, [t])
  return open ? h(JsonImportDialog, { remote, t, onClose: () => setOpen(false) }) : null
}

export function mountJsonImport(ctx, remote) {
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'chat-toolbox: JSON import dictionaries')
  ctx.slots.inject('shell.overlay', () => ctx.slots.register({
    name: 'shell.overlay', id: NS, order: 20, locale: NS, inject: () => ({ remote }),
  }, JsonImportDock))
}
