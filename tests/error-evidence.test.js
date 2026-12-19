import assert from 'node:assert/strict'
import test from 'node:test'
import { errorEvidence } from '../src/host/error-evidence.js'

function pair(content, name = 'pwsh', isError = true, meta) {
  return [
    { type: 'tool/call', data: { callId: 'id', name, arguments: 'private-command' } },
    { type: 'tool/result', data: { message: { toolCallId: 'id', isError, content }, meta } },
  ]
}

test('summarizes failed tests, type errors, stack locations and lint rules without raw output', () => {
  const text = errorEvidence(pair([
    { type: 'reasoning', text: 'KeyError' },
    { type: 'text', text: [
      'not ok 1 - rejects duplicates', 'AssertionError: raw failure', 'Expected: 2', 'Actual: 3',
      'C:\\private\\src\\a.ts(12,3): error TS2322: raw details', 'at foo (/private/lib.js:2:7)',
      '4:9 error  unused  no-unused-vars', 'TypeError: raw failure', '[exit code: 1]',
    ].join('\n') },
  ], 'bash', false))
  for (const field of ['bash failed (exit 1)', 'rejects duplicates', 'AssertionError', 'Expected: 2', 'Actual: 3',
    'a.ts:12:3 TS2322', 'lib.js:2:7', 'Lint 4:9 no-unused-vars', 'TypeError']) assert.ok(text.includes(field), field)
  assert.doesNotMatch(text, /private|raw|KeyError/)
})

test('pairs only supported calls, ignores successful and superseded output, limits to latest three failures', () => {
  const events = [...pair('KeyError'), { type: 'turn/start', data: {} }, ...pair('ImportError'),
    { type: 'user/message', data: { source: { kind: 'user' } } }]
  assert.equal(errorEvidence(events), '')
  const file = pair('ENOENT missing', 'read')
  file[1].data.message = { ...file[1].data.message, toolCallId: undefined, source: { callId: 'id' } }
  assert.equal(errorEvidence([...events, ...pair('SyntaxError'), ...file, file[1], ...pair('EPERM', 'edit'),
    ...pair('ValueError', 'pwsh', false, { exitCode: 2 }), ...pair('RangeError', 'consult_advisor'),
    ...pair('KeyError', 'pwsh', false), { ...file[1], surfaceOp: 'replace' }]),
  'pwsh failed (exit 2)\nValueError\n\nedit failed\nEPERM\n\nread failed\nENOENT')
})

test('suppresses connection details, secrets, string assertions and oversized diagnostics', () => {
  const text = errorEvidence(pair(['TypeError: postgres://name:pass@example/db', 'FAIL password exposed',
    'Expected: "personal"', 'Authorization: Bearer example', 'secret.js:7', 'FAIL sk-1234567890',
    'x'.repeat(2000) + ' SyntaxError', 'at allowed.js:2:4'].join('\n')))
  assert.match(text, /allowed.js:2:4/)
  assert.doesNotMatch(text, /pass|example|secret|personal|1234567890|SyntaxError|TypeError/)
  assert.equal(errorEvidence(pair('-----BEGIN PRIVATE KEY-----\nTypeError')), 'pwsh failed')
  const rows = Array.from({ length: 30 }, (_, i) => `FAIL ${'测'.repeat(110)}${i}`).join('\n')
  const limited = errorEvidence([...pair(rows), ...pair(rows), ...pair(rows)])
  assert.ok(Buffer.byteLength(limited) <= 8192)
  assert.match(limited, /truncated/)
  assert.doesNotMatch(limited, /�/)
})
