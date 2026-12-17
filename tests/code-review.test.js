import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runCodeReview } from '../src/host/code-review.js'

async function git(dir, args) {
  const { execFile } = await import('node:child_process')
  const { promisify } = await import('node:util')
  await promisify(execFile)('git', ['init', '-q'], { cwd: dir })
  await promisify(execFile)('git', ['config', 'user.email', 't@e.x'], { cwd: dir })
  await promisify(execFile)('git', ['config', 'user.name', 'T'], { cwd: dir })
  await writeFile(join(dir, 'a.txt'), 'base\n')
  await promisify(execFile)('git', ['add', 'a.txt'], { cwd: dir })
  await promisify(execFile)('git', ['commit', '-qm', 'base'], { cwd: dir })
  if (args) for (const row of args) await promisify(execFile)('git', row, { cwd: dir })
}

function collect(chunks) {
  return (async () => { let raw = ''; for await (const c of chunks) if (c.type === 'text-delta') raw += c.text; return raw })()
}
function streamOf(text) {
  return (async function* () {
    yield { type: 'block-start', blockType: 'text', index: 0 }
    yield { type: 'text-delta', index: 0, text }
    yield { type: 'block-end', index: 0, block: { type: 'text', text } }
    yield { type: 'finish', reason: { kind: 'stop' } }
  })()
}
function makeService(cwd, { disabled = false, model = '' } = {}) {
  const calls = []
  return {
    calls,
    config: { reviewEnabled: !disabled, reviewModel: model },
    lifetime: { signal: new AbortController().signal },
    ctx: {
      agents: { get: () => ({ session: { header: { cwd } }, model: { current: () => ({ provider: 'deepseek', model: 'deepseek-chat' }) } }) },
      workspaceRegistry: { list: () => [] },
      agentDefaultModel: { currentSelection: () => undefined },
      llm: { prepareCall: async (options) => { calls.push(options); return { config: {}, stream: () => streamOf('Review: OK') } } },
    },
  }
}

test('codeReview reviews uncommitted changes read-only and returns the route', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'review-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await git(dir)
  await writeFile(join(dir, 'a.txt'), 'changed\n')
  const service = makeService(dir)
  const result = await runCodeReview(service, { sessionId: 's1' }, new AbortController().signal, collect)
  assert.equal(result.changed, true)
  assert.match(result.text, /Review: OK/)
  assert.equal(result.provider, 'deepseek')
  assert.equal(service.calls.length, 1)
})

test('codeReview returns no-changes without calling the model', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'review-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await git(dir)
  const service = makeService(dir)
  const result = await runCodeReview(service, { sessionId: 's1' }, new AbortController().signal, collect)
  assert.equal(result.changed, false)
  assert.match(result.text, /No uncommitted changes/)
  assert.equal(service.calls.length, 0)
})

test('codeReview honours the saved review model and refuses disabled/no-workspace', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'review-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await git(dir)
  await writeFile(join(dir, 'a.txt'), 'changed\n')
  const service = makeService(dir, { model: 'custom/reviewer' })
  const result = await runCodeReview(service, { sessionId: 's1' }, new AbortController().signal, collect)
  assert.equal(result.provider, 'custom')
  assert.equal(result.model, 'reviewer')
  const disabled = makeService(dir, { disabled: true })
  await assert.rejects(runCodeReview(disabled, { sessionId: 's1' }, new AbortController().signal, collect),
    error => error.code === 'chatToolbox/disabled')
  const noWs = makeService(undefined)
  await assert.rejects(runCodeReview(noWs, { sessionId: 's1' }, new AbortController().signal, collect),
    error => error.code === 'chatToolbox/no-workspace')
})
