import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MAX_TIMER_MS,
  configEqual,
  configValueOf,
  draftValueOf,
  draftValueText,
  formatList,
  formatPairs,
  hasConfigValue,
  isExpression,
  jsonEntryOfDraft,
  normalizeEntry,
  normalizeStatus,
  normalizeTransport,
  parseExpressionText,
  parseList,
  parsePairs,
  parseServerJson,
  serializeEntry,
  serverJsonText,
  suggestServerName,
  uniqueServerName,
  validateDraft,
} from '../../src/shared/mcp-draft.js'

test('expression markers round-trip between config and draft', () => {
  const marker = { __jsExpr: 'process.env.GITHUB_TOKEN' }
  assert.equal(isExpression(marker), true)
  assert.equal(isExpression({ __jsExpr: 'x', extra: 1 }), false)
  assert.equal(isExpression({ js: 'x' }), false)
  assert.equal(isExpression('x'), false)

  assert.deepEqual(draftValueOf(marker), { js: 'process.env.GITHUB_TOKEN' })
  assert.deepEqual(configValueOf({ js: 'process.env.GITHUB_TOKEN' }), marker)
  assert.equal(draftValueOf('literal'), 'literal')
  assert.equal(draftValueOf(42), '')
  assert.equal(configValueOf(42), '')
  assert.equal(hasConfigValue('  '), false)
  assert.equal(hasConfigValue({ js: ' ' }), false)
  assert.equal(hasConfigValue({ js: 'process.env.X' }), true)
  assert.equal(hasConfigValue('x'), true)
})

test('normalizeEntry reads one stdio entry and keeps its expression fields', () => {
  const draft = normalizeEntry({
    transport: 'stdio',
    command: { __jsExpr: 'process.env.MCP_CMD' },
    args: ['-y', { __jsExpr: 'process.env.PKG' }],
    env: { GITHUB_TOKEN: { __jsExpr: 'process.env.GITHUB_TOKEN' }, EMPTY: '' },
    cwd: '/repo',
    url: 'https://ignored.example/mcp',
    headers: { X: 'ignored' },
    enabled: false,
    startupTimeoutMs: 1200,
    toolCallTimeoutMs: 3000,
    closeTimeoutMs: 4000,
    reconnect: { enabled: false, initialDelayMs: 100, maxDelayMs: 200, maxAttempts: 3 },
  })
  assert.deepEqual(draft, {
    transport: 'stdio',
    enabled: false,
    command: { js: 'process.env.MCP_CMD' },
    args: ['-y', { js: 'process.env.PKG' }],
    env: { GITHUB_TOKEN: { js: 'process.env.GITHUB_TOKEN' }, EMPTY: '' },
    cwd: '/repo',
    startupTimeoutMs: 1200,
    toolCallTimeoutMs: 3000,
    closeTimeoutMs: 4000,
    reconnect: { enabled: false, initialDelayMs: 100, maxDelayMs: 200, maxAttempts: 3 },
  })
})

test('normalizeEntry reads one streamable-http entry and ignores stdio fields', () => {
  const draft = normalizeEntry({
    transport: 'streamable-http',
    url: 'https://mcp.example.com/mcp',
    headers: { Authorization: { __jsExpr: '`Bearer ${process.env.TOKEN}`' } },
    command: 'ignored',
    args: ['ignored'],
    env: { A: 'ignored' },
    cwd: '/ignored',
  })
  assert.deepEqual(draft, {
    transport: 'streamable-http',
    enabled: true,
    url: 'https://mcp.example.com/mcp',
    headers: { Authorization: { js: '`Bearer ${process.env.TOKEN}`' } },
  })
  // A missing or malformed entry still yields an editable stdio draft.
  assert.deepEqual(normalizeEntry(undefined), {
    transport: 'stdio',
    enabled: true,
    command: '',
    args: [],
    env: {},
    cwd: '',
  })
})

test('serializeEntry drops empty fields and keeps only the transport it uses', () => {
  const stdio = serializeEntry({
    transport: 'stdio',
    command: 'npx',
    args: ['-y', '', 'pkg'],
    env: { A: '1', B: '' },
    cwd: '',
    url: 'https://ignored.example/mcp',
    headers: { X: 'ignored' },
    enabled: true,
    startupTimeoutMs: 1000,
    toolCallTimeoutMs: -1,
    closeTimeoutMs: MAX_TIMER_MS + 1,
    reconnect: {},
  })
  assert.deepEqual(stdio, {
    transport: 'stdio',
    command: 'npx',
    args: ['-y', 'pkg'],
    env: { A: '1' },
    enabled: true,
    startupTimeoutMs: 1000,
  })

  const http = serializeEntry({
    transport: 'streamable-http',
    url: 'https://mcp.example.com/mcp',
    headers: { Authorization: { js: 'Bearer' } },
    command: 'ignored',
    args: ['ignored'],
    env: { A: 'ignored' },
    cwd: '/ignored',
    enabled: false,
    reconnect: { enabled: true, initialDelayMs: 10, maxDelayMs: 20, maxAttempts: 2 },
  })
  assert.deepEqual(http, {
    transport: 'streamable-http',
    url: 'https://mcp.example.com/mcp',
    headers: { Authorization: { __jsExpr: 'Bearer' } },
    enabled: false,
    reconnect: { enabled: true, initialDelayMs: 10, maxDelayMs: 20, maxAttempts: 2 },
  })

  // An empty draft still produces a valid disabled-by-intent entry shape.
  assert.deepEqual(serializeEntry({}), { transport: 'stdio', enabled: true })
})

test('an unchanged draft serializes back to the entry it came from', () => {
  const entry = {
    transport: 'stdio',
    command: 'npx',
    args: ['-y', '@modelcontextprotocol/server-github'],
    env: { GITHUB_TOKEN: { __jsExpr: 'process.env.GITHUB_TOKEN' } },
    enabled: true,
  }
  assert.deepEqual(serializeEntry(normalizeEntry(entry)), entry)
})

test('validateDraft checks the name, the transport fields, and the timers', () => {
  const ok = validateDraft(
    { transport: 'stdio', command: 'npx', args: ['-y'], env: {}, cwd: '' },
    { name: 'github', originalName: 'github', existingNames: ['github', 'web'] },
  )
  assert.equal(ok.ok, true)
  assert.deepEqual(ok.errors, {})

  const nameErrors = validateDraft({ transport: 'stdio', command: 'npx' }, { name: 'bad name!' })
  assert.equal(nameErrors.ok, false)
  assert.equal(nameErrors.errors.name, 'mcpErrorNamePattern')
  assert.equal(validateDraft({}, { name: '' }).errors.name, 'mcpErrorNameRequired')
  assert.equal(
    validateDraft({ transport: 'stdio', command: 'npx' }, { name: 'web', existingNames: ['web'] }).errors.name,
    'mcpErrorNameTaken',
  )
  assert.equal(
    validateDraft({ transport: 'stdio', command: 'npx' }, { name: 'web', originalName: 'web', existingNames: ['web'] }).ok,
    true,
    'editing a server keeps its own name',
  )

  assert.equal(validateDraft({ transport: 'stdio' }, { name: 'x' }).errors.command, 'mcpErrorCommandRequired')
  assert.equal(
    validateDraft({ transport: 'stdio', command: 'https://mcp.context7.com/mcp' }, { name: 'x' }).errors.command,
    'mcpErrorCommandLooksLikeUrl',
  )
  assert.equal(validateDraft({ transport: 'streamable-http' }, { name: 'x' }).errors.url, 'mcpErrorUrlRequired')
  assert.equal(
    validateDraft({ transport: 'streamable-http', url: 'ftp://example.com' }, { name: 'x' }).errors.url,
    'mcpErrorUrlScheme',
  )
  assert.equal(validateDraft({ transport: 'stdio', command: 'npx', startupTimeoutMs: 0 }, { name: 'x' }).errors.startupTimeoutMs, 'mcpErrorTimer')
  assert.equal(
    validateDraft({ transport: 'stdio', command: 'npx', reconnect: { maxAttempts: 1.5 } }, { name: 'x' }).errors.reconnectMaxAttempts,
    'mcpErrorTimer',
    'reconnect error keys match editor field names so the page can highlight them',
  )
  assert.equal(validateDraft({ transport: 'stdio', command: 'npx', args: [{ nope: 1 }] }, { name: 'x' }).errors.args, 'mcpErrorArgsInvalid')
  assert.equal(validateDraft({ transport: 'streamable-http', url: 'https://ok.example/mcp' }, { name: 'x' }).ok, true)
})

test('parsePairs and formatPairs round-trip the env and header editors', () => {
  assert.deepEqual(parsePairs('A=1\n\nB=two=2\nbad\n'), { value: { A: '1', B: 'two=2' }, errors: ['line 4'] })
  assert.deepEqual(parsePairs(''), { value: {}, errors: [] })
  assert.equal(formatPairs({ A: '1', B: '2' }), 'A=1\nB=2')
  assert.equal(formatPairs({ Authorization: 'Bearer x' }, ':'), 'Authorization: Bearer x')
  assert.equal(formatPairs(undefined), '')

  assert.deepEqual(parsePairs('Authorization: Bearer x\n: bad', ':'), { value: { Authorization: 'Bearer x' }, errors: ['line 2'] })
  assert.deepEqual(parseList(' -y \n\n pkg \n'), ['-y', 'pkg'])
  assert.equal(formatList(['-y', 'pkg']), '-y\npkg')
  assert.equal(formatList(undefined), '')
})

test('editor text round-trips !!js expressions in lists and pairs', () => {
  // An expression in args/env/headers must survive read -> edit -> save; a bare
  // { js } value used to render as an empty line and be dropped on save.
  assert.equal(formatList([{ js: 'process.env.ARG' }, 'literal']), '!!js process.env.ARG\nliteral')
  assert.deepEqual(parseList(formatList([{ js: 'process.env.ARG' }])).map(parseExpressionText), [{ js: 'process.env.ARG' }])

  assert.equal(formatPairs({ TOKEN: { js: 'process.env.TOKEN' } }, '='), 'TOKEN=!!js process.env.TOKEN')
  const envPairs = parsePairs(formatPairs({ TOKEN: { js: 'process.env.TOKEN' } }, '='), '=')
  assert.deepEqual(parseExpressionText(envPairs.value.TOKEN), { js: 'process.env.TOKEN' })
  assert.equal(formatPairs({ Authorization: { js: 'process.env.TOKEN' } }, ':'), 'Authorization: !!js process.env.TOKEN')

  assert.equal(draftValueText({ js: 'x' }), '!!js x')
  assert.equal(draftValueText('plain'), 'plain')
  assert.deepEqual(parseExpressionText('!!js  process.env.X'), { js: 'process.env.X' })
  assert.equal(parseExpressionText('  !!js process.env.X'), '  !!js process.env.X', 'leading whitespace keeps a literal spelling')
  assert.equal(parseExpressionText('plain'), 'plain')
})

test('URL expressions are valid for streamable-http and scheme checks skip them', () => {
  assert.equal(validateDraft({ transport: 'streamable-http', url: { js: 'process.env.MCP_URL' } }, { name: 'x' }).ok, true)
  assert.equal(validateDraft({ transport: 'streamable-http', url: 'ftp://bad' }, { name: 'x' }).errors.url, 'mcpErrorUrlScheme')
  assert.equal(validateDraft({ transport: 'streamable-http' }, { name: 'x' }).errors.url, 'mcpErrorUrlRequired')
})

test('an unfamiliar transport is preserved instead of being rewritten to stdio', () => {
  // A profile using a transport this manager build does not know must not lose
  // its url/headers when the settings page opens and saves the entry.
  assert.equal(normalizeTransport('sse'), 'sse')
  assert.equal(normalizeTransport('stdio'), 'stdio')
  assert.equal(normalizeTransport(undefined), 'stdio')
  assert.equal(normalizeTransport(''), 'stdio')

  const draft = normalizeEntry({ transport: 'sse', url: 'https://x.example/mcp', headers: { A: 'b' } })
  assert.equal(draft.transport, 'sse')
  assert.equal(draft.url, 'https://x.example/mcp')
  assert.deepEqual(draft.headers, { A: 'b' })

  const saved = serializeEntry({ ...draft })
  assert.equal(saved.transport, 'sse', 'saving keeps the original transport')
  assert.equal(saved.url, 'https://x.example/mcp')
  assert.deepEqual(saved.headers, { A: 'b' })
  assert.equal(validateDraft(draft, { name: 'x' }).ok, true, 'HTTP fields validate for any non-stdio transport')
})

test('normalizeStatus flattens every manager state the page labels', () => {
  assert.deepEqual(normalizeStatus(undefined), { state: 'connecting' })
  assert.deepEqual(normalizeStatus({ state: 'connected', toolCount: 3, connectedAt: 1 }), { state: 'connected', toolCount: 3 })
  assert.deepEqual(normalizeStatus({ state: 'reconnecting', attempt: 2, maxAttempts: 10, nextRetryAtMs: 5, lastError: 'boom' }), {
    state: 'reconnecting', attempt: 2, maxAttempts: 10, nextRetryAtMs: 5, lastError: 'boom',
  })
  assert.deepEqual(normalizeStatus({ state: 'failed', reason: 'cleanup', result: { closeConfirmed: false, cleanupError: 'x' } }), {
    state: 'failed', reason: 'cleanup', closeConfirmed: false,
  })
  assert.deepEqual(normalizeStatus({ state: 'closed', result: { closeConfirmed: true } }), { state: 'closed', closeConfirmed: true })
  assert.deepEqual(normalizeStatus({ state: 'disabled' }), { state: 'disabled' })
  assert.deepEqual(normalizeStatus({ state: 'waiting-credentials', lastError: '' }), { state: 'waiting-credentials' })
})

test('parseServerJson reads the usual mcpServers document into form drafts', () => {
  const result = parseServerJson(JSON.stringify({
    mcpServers: {
      filesystem: {
        command: 'npx',
        args: ['-y', '@modelcontextprotocol/server-filesystem', 1],
        env: { LOG_LEVEL: 'info', PORT: 3000 },
      },
      remote: { type: 'http', url: 'https://example.invalid/mcp', headers: { Authorization: 'Bearer x' } },
    },
  }))
  assert.equal(result.error, undefined)
  assert.deepEqual(result.servers.map(entry => entry.name), ['filesystem', 'remote'])
  assert.deepEqual(result.servers.map(entry => entry.errors), [[], []])
  const [stdio, http] = result.servers.map(entry => entry.draft)
  assert.equal(stdio.transport, 'stdio')
  assert.equal(stdio.command, 'npx')
  assert.deepEqual(stdio.args, ['-y', '@modelcontextprotocol/server-filesystem', '1'])
  assert.deepEqual(stdio.env, { LOG_LEVEL: 'info', PORT: '3000' })
  assert.equal(http.transport, 'streamable-http')
  assert.equal(http.url, 'https://example.invalid/mcp')
  assert.deepEqual(http.headers, { Authorization: 'Bearer x' })
})

test('parseServerJson accepts the manager key and a bare server map', () => {
  assert.equal(parseServerJson(JSON.stringify({ servers: { a: { command: 'a' } } })).servers.length, 1)
  const bare = parseServerJson(JSON.stringify({ a: { command: 'a' }, b: { url: 'https://b.invalid/mcp' } }))
  assert.equal(bare.error, undefined)
  assert.deepEqual(bare.servers.map(entry => entry.name), ['a', 'b'])
  // An empty or unrelated object is not a server map.
  assert.equal(parseServerJson('{}').error.code, 'mcpImportShape')
  assert.equal(parseServerJson('{"mcpServers":{}}').error.code, 'mcpImportNoEntries')
  assert.equal(parseServerJson('not json').error.code, 'mcpImportJsonSyntax')
  assert.equal(parseServerJson('[]').error.code, 'mcpImportShape')
})

test('parseServerJson reports bad names, conflicts, shapes, and unsupported transports', () => {
  const existing = parseServerJson(JSON.stringify({
    mcpServers: {
      'Bad Name': { command: 'x' },
      taken: { command: 'x' },
      sse: { type: 'sse', url: 'https://example.invalid/sse' },
      broken: { args: '-y' },
      weird: { env: { TOKEN: { value: 'x' } } },
      scalar: 'npx',
      empty: {},
    },
  }), { existingNames: ['taken'] })
  const byName = Object.fromEntries(existing.servers.map(entry => [entry.name, entry.errors.map(issue => issue.code)]))
  assert.ok(byName['Bad Name'].includes('mcpErrorNamePattern'))
  assert.ok(byName.taken.includes('mcpErrorNameTaken'))
  assert.deepEqual(byName.sse, ['mcpImportUnsupportedTransport'])
  assert.ok(byName.broken.includes('mcpImportArgsShape'))
  assert.ok(byName.weird.includes('mcpImportPairValue'))
  assert.ok(byName.scalar.includes('mcpImportEntryShape'))
  assert.ok(byName.empty.includes('mcpErrorCommandRequired'))

  // The server being edited keeps its own name available.
  const editing = parseServerJson(JSON.stringify({ mcpServers: { taken: { command: 'y' } } }), {
    existingNames: ['taken'], originalName: 'taken',
  })
  assert.deepEqual(editing.servers[0].errors, [])
})

test('JSON import converts mixed scalars once and reports unrecognized transport names', () => {
  const { servers } = parseServerJson(JSON.stringify({ mcpServers: {
    local: { command: '!!js run', args: [0, true, '!!js item', null], env: { E: false, invalid: [] } },
    remote: { type: 'http', url: 'https://example.invalid', headers: { Page: 3, Enabled: '!!js ready' } },
    unknown: { type: 'constructor', command: 'demo' },
  } }))
  assert.deepEqual(servers[0].draft.args, ['0', 'true', { js: 'item' }, ''])
  assert.deepEqual(servers[0].draft.env, { E: 'false', invalid: '' })
  assert.deepEqual(servers[0].errors.map(error => error.code), ['mcpImportArgsShape', 'mcpImportPairValue'])
  assert.deepEqual(servers[1].draft.headers, { Page: '3', Enabled: { js: 'ready' } })
  assert.equal(servers[2].errors[0].code, 'mcpImportUnsupportedTransport')
})

test('parseServerJson keeps the raw transport and URL for an unsupported type and rejects alias impostors', () => {
  const unsupported = parseServerJson(JSON.stringify({ mcpServers: {
    sse: { type: 'sse', url: 'https://example.invalid/sse', headers: { Authorization: 'token' } },
  } }))
  const entry = unsupported.servers[0]
  assert.equal(entry.draft.transport, 'sse')
  assert.equal(entry.draft.url, 'https://example.invalid/sse')
  assert.deepEqual(entry.draft.headers, { Authorization: 'token' })
  assert.deepEqual(entry.errors.map(issue => issue.code), ['mcpImportUnsupportedTransport'])

  // A non-string alias must not be coerced into a known transport name.
  const impostor = parseServerJson(JSON.stringify({ mcpServers: {
    bad: { transport: ['http'], url: 'https://example.invalid/mcp' },
  } }))
  assert.deepEqual(impostor.servers[0].errors.map(issue => issue.code), ['mcpImportUnsupportedTransport'])

  // Import-shape errors keep their order ahead of the shared field errors.
  const ordered = parseServerJson(JSON.stringify({ mcpServers: { broken: { args: '-y' } } }))
  assert.deepEqual(ordered.servers[0].errors.map(issue => issue.code), ['mcpImportArgsShape', 'mcpErrorCommandRequired'])
})

test('parseServerJson survives pathological transports without blocking the good entry', () => {
  const { servers } = parseServerJson(JSON.stringify({ mcpServers: {
    badObject: { transport: { toString: null }, url: 'https://bad.invalid/mcp' },
    badArray: { transport: [{ toString: 0 }], url: 'https://bad.invalid/mcp' },
    badString: { transport: 'constructor', command: 'x' },
    good: { command: 'npx', args: ['-y', 'pkg'] },
  } }))
  assert.deepEqual(servers.map(entry => entry.errors.map(issue => issue.code)), [
    ['mcpImportUnsupportedTransport'],
    ['mcpImportUnsupportedTransport'],
    ['mcpImportUnsupportedTransport'],
    [],
  ])
  assert.deepEqual(servers.slice(0, 3).map(entry => entry.errors[0].params.transport), ['[object]', '[array]', 'constructor'])
  assert.deepEqual(servers[3].draft, {
    transport: 'stdio', enabled: true, command: 'npx', args: ['-y', 'pkg'], env: {}, cwd: '',
  })
  assert.ok(!JSON.stringify(servers).includes('toString'), 'object contents must not leak into the report')
})

test('parseServerJson reports each name problem once with the form codes', () => {
  const result = parseServerJson(JSON.stringify({ mcpServers: {
    '': { command: 'x' },
    'Bad Name': { command: 'y' },
  } }))
  const byName = Object.fromEntries(result.servers.map(entry => [entry.name, entry.errors.map(issue => issue.code)]))
  assert.deepEqual(byName[''], ['mcpErrorNameRequired'])
  assert.deepEqual(byName['Bad Name'], ['mcpErrorNamePattern'])
})

test('JSON export uses the common shape and parses back to the same drafts', () => {
  const stdio = normalizeEntry({ command: 'npx', args: ['-y', 'pkg'], env: { TOKEN: 'x' }, enabled: false })
  const http = normalizeEntry({ transport: 'streamable-http', url: 'https://example.invalid/mcp' })
  assert.deepEqual(jsonEntryOfDraft(stdio), {
    command: 'npx', args: ['-y', 'pkg'], env: { TOKEN: 'x' }, enabled: false,
  })
  assert.deepEqual(jsonEntryOfDraft(http), { type: 'http', url: 'https://example.invalid/mcp' })

  const text = serverJsonText([
    { name: 'a', draft: stdio },
    { name: 'b', draft: http },
    { name: 'registered-only' },
  ])
  const document = JSON.parse(text)
  assert.deepEqual(Object.keys(document.mcpServers), ['a', 'b'])
  const reparsed = parseServerJson(text)
  assert.deepEqual(reparsed.servers.map(entry => entry.draft), [stdio, http])

  // Expression markers export as the same `!!js ` text the form uses and come
  // back as expressions, not as literal commands.
  const expressed = normalizeEntry({
    command: { __jsExpr: 'process.env.MCP_CMD' },
    env: { TOKEN: { __jsExpr: 'process.env.TOKEN' } },
  })
  const expressionJson = JSON.stringify(jsonEntryOfDraft(expressed))
  assert.ok(expressionJson.includes('!!js process.env.MCP_CMD'))
  const importedExpression = parseServerJson(`{"mcpServers":{"x":${expressionJson}}}`)
  assert.deepEqual(importedExpression.servers[0].draft, expressed)
  assert.equal(serverJsonText([]), '{\n  "mcpServers": {}\n}\n')
})

test('suggestServerName derives short names from packages, scripts, and URLs', () => {
  const stdio = (command, args) => ({ transport: 'stdio', command, args })
  assert.equal(suggestServerName(stdio('npx', ['-y', '@upstash/context7-mcp'])), 'context7')
  assert.equal(suggestServerName(stdio('npx', ['-y', '@modelcontextprotocol/server-filesystem'])), 'filesystem')
  assert.equal(suggestServerName(stdio('npx', ['-y', 'mcp-server-github'])), 'github')
  assert.equal(suggestServerName(stdio('uvx', ['mcp-server-fetch'])), 'fetch')
  assert.equal(suggestServerName(stdio('node', ['C:/tools/my-server/index.js'])), 'index')
  assert.equal(suggestServerName(stdio('C:\\tools\\custom-mcp.exe', [])), 'custom')
  assert.equal(suggestServerName({
    transport: 'stdio',
    command: 'npx',
    args: ['--api-key', 'secret', '-y', '@upstash/context7-mcp@latest'],
  }), 'context7')

  assert.equal(suggestServerName({ transport: 'stdio', command: 'https://mcp.context7.com/mcp' }), 'context7')
  assert.equal(suggestServerName({ transport: 'streamable-http', url: 'https://mcp.context7.com/mcp' }), 'context7')
  assert.equal(suggestServerName({ transport: 'streamable-http', url: 'https://example.com/mcp' }), 'example')
  assert.equal(suggestServerName({ transport: 'streamable-http', url: 'http://localhost:3000/mcp' }), 'local')

  // Nothing identifiable yet: do not invent "npx" or an empty name.
  assert.equal(suggestServerName(stdio('npx', [])), undefined)
  assert.equal(suggestServerName(stdio('npx', ['--api-key', 'secret'])), undefined)
  assert.equal(suggestServerName({ transport: 'streamable-http', url: 'not a url' }), undefined)
  assert.equal(suggestServerName({ transport: 'streamable-http', url: { js: 'process.env.MCP_URL' } }), undefined)
  assert.equal(suggestServerName(undefined), undefined)
})

test('suggestServerName avoids existing names and can keep the edited name free', () => {
  const draft = { transport: 'stdio', command: 'npx', args: ['-y', '@upstash/context7-mcp'] }
  assert.equal(suggestServerName(draft, { existingNames: ['firecrawl'] }), 'context7')
  assert.equal(suggestServerName(draft, { existingNames: ['context7'] }), 'context7-2')
  assert.equal(suggestServerName(draft, { existingNames: ['context7', 'context7-2'] }), 'context7-3')
  assert.equal(suggestServerName(draft, { existingNames: ['context7'], originalName: 'context7' }), 'context7')

  const shortened2 = `${'a'.repeat(30)}-2`
  const shortened3 = `${'a'.repeat(30)}-3`
  assert.equal(uniqueServerName('a'.repeat(40), ['a'.repeat(32)]), shortened2)
  assert.equal(uniqueServerName('a'.repeat(40), ['a'.repeat(32), shortened2]), shortened3)
})

test('__proto__ stays an own key through pairs, JSON import, and export', () => {
  const pairs = parsePairs('__proto__=proto\na=1')
  assert.deepEqual(Object.keys(pairs.value), ['__proto__', 'a'])
  assert.equal(Object.getPrototypeOf(pairs.value), Object.prototype)
  assert.equal(formatPairs(pairs.value), '__proto__=proto\na=1')

  const imported = parseServerJson(JSON.stringify({ mcpServers: {
    ['__proto__']: { command: 'npx', args: ['-y'], env: { ['__proto__']: 'proto-env', A: '1' } },
    remote: { type: 'http', url: 'https://example.invalid/mcp', headers: { ['__proto__']: 'proto-header' } },
  } }))
  assert.equal(imported.error, undefined)
  assert.deepEqual(imported.servers.map(entry => [entry.name, entry.errors]), [['__proto__', []], ['remote', []]])
  const [stdio, http] = imported.servers.map(entry => entry.draft)
  assert.deepEqual(stdio.env, { ['__proto__']: 'proto-env', A: '1' })
  assert.deepEqual(http.headers, { ['__proto__']: 'proto-header' })
  assert.equal(Object.getPrototypeOf(stdio.env), Object.prototype)
  assert.equal(Object.getPrototypeOf(http.headers), Object.prototype)

  const text = serverJsonText(imported.servers)
  const exported = JSON.parse(text)
  assert.deepEqual(Object.keys(exported.mcpServers), ['__proto__', 'remote'])
  assert.deepEqual(exported.mcpServers['__proto__'].env, { ['__proto__']: 'proto-env', A: '1' })
  assert.deepEqual(exported.mcpServers.remote.headers, { ['__proto__']: 'proto-header' })
  assert.deepEqual(parseServerJson(text).servers.map(entry => entry.draft), [stdio, http])
})

test('configEqual compares nested entries independent of key order', () => {
  assert.equal(configEqual({ a: 1, b: [2, { c: 3 }] }, { b: [2, { c: 3 }], a: 1 }), true)
  assert.equal(configEqual({ a: 1 }, { a: 2 }), false)
  assert.equal(configEqual([1, 2], [1, 2, 3]), false)
  assert.equal(configEqual('a', 'a'), true)
  assert.equal(configEqual('a', 'b'), false)
  assert.equal(configEqual({ __jsExpr: 'x' }, { __jsExpr: 'x' }), true)
})
