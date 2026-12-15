// Only translate data that the official new-server form can save without loss.
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const canonical = key => key.toUpperCase().replace(/[^A-Z0-9_]/g, '_')
const text = value => typeof value === 'string' && value !== '' && !value.includes('\0') && !value.includes('${credential:')
const exact = value => text(value) && value.trim() === value
const reserved = new Set(['__jsExpr', '__proto__', 'constructor', 'prototype'])

function invalid() { throw new Error('invalid-json') }

// JSON.parse silently overwrites duplicate keys. After syntax validation, scan only
// strings and object boundaries, decoding escaped key names before comparison.
function rejectDuplicates(source) {
  const stack = []
  for (const [token] of source.matchAll(/[{}]|"(?:[^"\\]|\\.)*"\s*:?/g)) {
    if (token === '{') stack.push(new Set())
    else if (token === '}') stack.pop()
    else if (token.endsWith(':')) {
      const key = JSON.parse(token.slice(0, -1))
      const keys = stack.at(-1)
      if (keys.has(key)) invalid()
      keys.add(key)
    }
  }
}

function entries(text) {
  if (typeof text !== 'string') invalid()
  const source = text.trim()
  let root
  try { root = JSON.parse(source) } catch { invalid() }
  if (!record(root)) invalid()
  rejectDuplicates(source)
  const wrapper = ['mcpServers', 'servers'].find(key => Object.hasOwn(root, key))
  if (wrapper) {
    if (Object.keys(root).length !== 1 || !record(root[wrapper])) invalid()
    root = root[wrapper]
  } else if (Object.hasOwn(root, 'name') && !record(root.name)) {
    const { name, ...server } = root
    return [[name, server]]
  }
  const rows = Object.entries(root)
  if (!rows.length || !rows.some(([, value]) => record(value))) invalid()
  return rows
}

function fields(draft, values = {}) {
  if (!record(values)) return 'invalid-fields'
  const seen = new Set()
  const local = draft.transport === 'stdio'
  for (const [key, value] of Object.entries(values)) {
    if (!exact(key) || reserved.has(key) || !text(value) || seen.has(canonical(key))) return 'invalid-fields'
    seen.add(canonical(key))
    if (local) {
      if (/[=\r\n]/.test(key)) return 'invalid-fields'
      draft.env.push({ key, value, secret: true })
    } else {
      if (!/^[!#$%&'*+.^_`|~\w-]+$/.test(key) || /[\r\n]/.test(value)) return 'invalid-fields'
      if (key.toLowerCase() === 'authorization' && /^bearer(?:\s|$)/i.test(value)) {
        const token = /^bearer +([^\s]+)$/i.exec(value)?.[1]
        if (!token) return 'invalid-fields'
        draft.auth = 'token'
        draft.token = token
      } else draft.headers.push({ key, value, secret: true })
    }
  }
}

function populate(draft, server) {
  if (!record(server)) return 'invalid-server'
  if (server.enabled === false || server.disabled === true) return 'disabled'
  if ((server.enabled !== undefined && server.enabled !== true) ||
      (server.disabled !== undefined && server.disabled !== false)) return 'invalid-server'
  const transports = [server.transport, server.type].filter(value => value !== undefined)
    .map(value => value === 'http' ? 'streamable-http' : value)
  if (transports.some(value => value !== 'stdio' && value !== 'streamable-http')) return 'unsupported'
  if (new Set(transports).size > 1) return 'invalid-server'
  draft.transport = transports[0] ?? (Object.hasOwn(server, 'command') ? 'stdio' : 'streamable-http')
  const local = draft.transport === 'stdio'
  const allowed = local ? ['command', 'args', 'env', 'cwd'] : ['url', 'headers']
  allowed.push('type', 'transport', 'enabled', 'disabled')
  if (Object.keys(server).some(key => !allowed.includes(key))) return 'unsupported'
  if (local) {
    const { command, args = [], cwd = '' } = server
    if (!exact(command) || !Array.isArray(args) || !args.every(exact) || (cwd !== '' && !exact(cwd))) return 'invalid-command'
    Object.assign(draft, { command, args, cwd })
    return fields(draft, server.env)
  }
  if (!exact(server.url) || !/^https?:\/\//i.test(server.url) || /[\r\n\t]/.test(server.url)) return 'invalid-url'
  try {
    const url = new URL(server.url)
    if (url.username || url.password) return 'invalid-url'
  } catch { return 'invalid-url' }
  draft.url = server.url
  return fields(draft, server.headers)
}

/** Invalid rows expose only a name and a stable code, never a partial draft or raw parser error. */
export function parseServers(text, existingNames = []) {
  const rows = entries(text)
  const seen = new Set(Array.from(existingNames, canonical))
  const conflicts = new Set()
  for (const [name] of rows) {
    if (typeof name !== 'string') continue
    const key = canonical(name)
    if (seen.has(key)) conflicts.add(key)
    seen.add(key)
  }
  return rows.map(([name, server]) => {
    if (typeof name !== 'string' || !/^[A-Za-z0-9_-]{1,32}$/.test(name) || reserved.has(name)) {
      return { name: '', draft: undefined, error: 'name-invalid' }
    }
    const draft = {
      name, transport: 'streamable-http', url: '', headers: [], command: '', args: [], env: [], cwd: '',
      auth: 'none', token: '', clientId: '', scope: '',
    }
    const error = conflicts.has(canonical(name)) ? 'name-taken' : populate(draft, server)
    return { name, draft: error ? undefined : draft, error }
  })
}
