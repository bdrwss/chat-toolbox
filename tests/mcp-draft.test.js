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
  normalizeEntry,
  normalizeStatus,
  normalizeTransport,
  parseExpressionText,
  parseList,
  parsePairs,
  serializeEntry,
  validateDraft,
} from '../src/mcp/draft.js'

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

test('configEqual compares nested entries independent of key order', () => {
  assert.equal(configEqual({ a: 1, b: [2, { c: 3 }] }, { b: [2, { c: 3 }], a: 1 }), true)
  assert.equal(configEqual({ a: 1 }, { a: 2 }), false)
  assert.equal(configEqual([1, 2], [1, 2, 3]), false)
  assert.equal(configEqual('a', 'a'), true)
  assert.equal(configEqual('a', 'b'), false)
  assert.equal(configEqual({ __jsExpr: 'x' }, { __jsExpr: 'x' }), true)
})
