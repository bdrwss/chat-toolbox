import test from 'node:test'
import assert from 'node:assert/strict'
import remote from '../remote.js'
import { parseFindings } from '../src/host/review-findings.js'

const item = { severity: 'high', category: 'correctness', file: 'src/test.js', line: 1,
  title: 'Missing guard', evidence: 'token=hidden', impact: 'Crash', verification: 'Check missing input' }
const diff = 'diff --git a/src/test.js b/src/test.js\n+example'
const parse = findings => parseFindings(JSON.stringify({ text: 'Summary', findings }), diff)

test('structured results preserve a readable text fallback, empty findings and legacy results', () => {
  const result = parse([item])
  assert.match(result.text, /src\/test.js:1 Missing guard/)
  assert.doesNotMatch(JSON.stringify(result), /hidden/)
  assert.deepEqual(parse([]), { text: 'Summary', findings: [] })
  const codec = remote.methods['chatToolbox/codeReview'].result.create()
  for (const value of [{ text: 'legacy', changed: true }, { ...result, changed: true }]) assert.deepEqual(codec.parse(value), value)
  assert.throws(() => codec.parse({ ...result, changed: true, findings: [{ ...item, action: 'fix' }] }))
})

test('malformed or untrusted batches never yield actionable partial findings', () => {
  for (const raw of ['plain text', 'null', '{}', '```json\n{}\n```']) assert.equal(parseFindings(raw, diff), undefined)
  for (const change of [{ id: 'forged' }, { status: 'verified' }, { severity: 'other' }, { line: 0 },
    { file: '../test.js' }, { file: 'unrelated.js' }, { file: 'C:\\a.js' }, { title: ' ' }, { impact: 'a'.repeat(601) }]) {
    assert.equal(parse([item, { ...item, ...change }]), undefined)
  }
  assert.equal(parse(Array(13).fill(item)), undefined)
})
