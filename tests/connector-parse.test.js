import assert from 'node:assert/strict'
import test from 'node:test'
import { parseServers } from '../src/connectors/parse.js'

const url = 'https://example.org/mcp'
const parse = (value, names) => parseServers(JSON.stringify(value), names)

test('both wrappers, bare map and named server yield official drafts', () => {
  const server = { type: 'http', url, headers: { authorization: 'Bearer sample', 'X-Id': 'demo' } }
  const map = { api: server }
  for (const input of [{ mcpServers: map }, { servers: map }, map, { name: 'api', ...server }]) {
    assert.deepEqual(parse(input), [{ name: 'api', error: undefined, draft: {
      name: 'api', transport: 'streamable-http', url, headers: [{ key: 'X-Id', value: 'demo', secret: true }],
      auth: 'token', token: 'sample', clientId: '', scope: '', command: '', args: [], env: [], cwd: '',
    } }])
  }
})

test('local drafts preserve arguments, cwd, and secret environment values', () => {
  const args = ['-c', 'echo "{x}:"']
  const [row] = parse({ local: { command: 'demo', args, cwd: 'C:\\Test Folder', env: { DEMO: 'x' }, enabled: true } })
  assert.equal(row.error, undefined)
  assert.deepEqual(row.draft, {
    name: 'local', transport: 'stdio', url: '', headers: [], command: 'demo', args,
    env: [{ key: 'DEMO', value: 'x', secret: true }], cwd: 'C:\\Test Folder', auth: 'none', token: '', clientId: '', scope: '',
  })
})

test('credentials cannot collide within a batch or with earlier imports', () => {
  const entries = { 'Foo-bar': { url }, foo_BAR: { url }, Taken: { url }, ok: { url } }
  for (const existing of [['taken'], new Set(['taken'])]) {
    assert.deepEqual(parse(entries, existing).map(row => row.error), ['name-taken', 'name-taken', 'name-taken', undefined])
  }
  assert.equal(parse({ ok: { url } }, ['OK'])[0].draft, undefined)
})

test('malformed JSON, duplicate keys and unsupported outer shapes fail without input excerpts', () => {
  for (const input of [null, '', 'private', '[]', '{}', 'null', '{"servers":[]}', '{"servers":{},"a":{}}',
    '{"a":{"command":"demo"},"\\u0061":{}}', '{"a":{"env":{"k":"private","k":"duplicate"}}}']) {
    assert.throws(() => parseServers(input), { message: 'invalid-json' })
  }
})

test('invalid rows never expose values, activate disabled services or drop unsupported fields', () => {
  for (const [input, error] of [
    [{ type: 'sse', url }, 'unsupported'], [{ url, command: 'demo' }, 'unsupported'],
    [{ url, oauth: {} }, 'unsupported'], [{ url, disabled: true }, 'disabled'],
    [{ url, enabled: false }, 'disabled'], [{ url, type: 'http', transport: 'stdio' }, 'invalid-server'],
    [{ command: 'demo', args: [''] }, 'invalid-command'], [{ command: 'demo', cwd: 42 }, 'invalid-command'],
    [{ command: 'demo', env: { __jsExpr: 'private' } }, 'invalid-fields'],
    [{ url, headers: { a: 'private', A: 'other' } }, 'invalid-fields'],
    [{ url, headers: { Authorization: 'Bearer ' } }, 'invalid-fields'],
    [{ url, headers: { Foo: '${credential:PRIVATE}' } }, 'invalid-fields'],
    [{ url: 'https://user:private@example.org' }, 'invalid-url'], [{ url: 'file:///private' }, 'invalid-url'],
  ]) {
    const [bad, good] = parse({ bad: input, good: { url } })
    assert.deepEqual(bad, { name: 'bad', error, draft: undefined })
    assert.equal(good.draft.url, url)
  }
  assert.deepEqual(parse({ 'invalid name': { url } }), [{ name: '', error: 'name-invalid', draft: undefined }])
})
