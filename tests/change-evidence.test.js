import test from 'node:test'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { runAdvisorReview } from '../src/host/advisor.js'
import { advisorEvidence } from '../src/host/advisor-evidence.js'
import { sourceEvidence } from '../src/host/source-evidence.js'
import { mkdir, mkdtemp, link, rm, symlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { readDiff, boundedEvidence } from '../src/host/change-evidence.js'

async function fixture(t) {
  const dir = await mkdtemp(join(tmpdir(), 'evidence-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const git = (...args) => promisify(execFile)('git', args, { cwd: dir })
  await git('init', '-q')
  return { dir, git }
}

test('unborn branch, workspace scope, tracked edits and optional names', async t => {
  const { dir, git } = await fixture(t)
  const cwd = join(dir, 'child')
  await mkdir(cwd)
  const read = options => readDiff(cwd, t.signal, options)
  assert.equal(await read(), '')
  await writeFile(join(dir, 'outside.txt'), 'outside')
  await writeFile(join(cwd, 'a.txt'), 'staged')
  await git('add', '.')
  await writeFile(join(cwd, 'a.txt'), 'unstaged')
  await writeFile(join(cwd, 'b.txt'), 'never-read')
  const changes = await read()
  assert.match(changes, /\+staged/)
  assert.match(changes, /\+unstaged/)
  assert.match(changes, /b\.txt/)
  assert.doesNotMatch(changes, /outside|never-read/)
  await git('-c', 'user.name=Test', '-c', 'user.email=test@example.org', 'commit', '-qm', 'base')
  await writeFile(join(dir, 'outside.txt'), 'forbidden')
  const tracked = await read({ names: false })
  assert.match(tracked, /\+unstaged/)
  assert.doesNotMatch(tracked, /outside|forbidden|b\.txt/)
})

test('advisor scopes patches to selected files and gates new files independently', async t => {
  const { dir, git } = await fixture(t)
  await writeFile(join(dir, 'one.js'), 'run()\nconst password = "hidden"\nconst url = "postgres://user:hidden@localhost/db"')
  await writeFile(join(dir, 'other.js'), 'unrelated()')
  await git('add', '.')
  await writeFile(join(dir, 'new.js'), 'newCode()')
  await writeFile(join(dir, '.gitignore'), 'skip.js\n')
  await writeFile(join(dir, 'skip.js'), 'ignored()')
  const read = flags => sourceEvidence(dir, ['one.js', 'new.js', 'skip.js'], t.signal, flags)
  const patch = await read({ diff: true })
  assert.match(patch.diff, /run\(\)/)
  assert.equal(patch.source, '')
  assert.doesNotMatch(patch.diff, /hidden|unrelated|newCode|ignored/)
  const tracked = await read({ source: true })
  assert.match(tracked.source, /run\(\)/)
  assert.doesNotMatch(tracked.source, /hidden|newCode|ignored/)
  const fresh = await read({ untracked: true })
  assert.match(fresh.source, /newCode/)
  assert.doesNotMatch(fresh.source, /run\(|ignored/)
  assert.equal(fresh.diff, '')
  const access = (path, isError = false) => [
    { type: 'tool/call', data: { name: 'edit', callId: path, arguments: { file_path: join(dir, path) } } },
    { type: 'tool/result', data: { message: { toolCallId: path, isError } } },
  ]
  const events = [...access('other.js'), { type: 'turn/start', data: {} }, ...access('other.js', true), ...access('one.js')]
  const selected = await advisorEvidence(events, [], 'changes', { diff: true, source: true }, () => dir, t.signal)
  assert.equal(selected.length, 1)
  assert.match(selected[0], /run\(\)/)
  assert.doesNotMatch(selected[0], /unrelated|hidden/)
  const agent = { session: { id: 's', header: { cwd: dir }, readEvents: async () => events } }
  const service = {
    config: { advisorModel: 'local/test', advisorDiffEnabled: true, advisorSourceEnabled: true },
    assertSessionAccess: id => assert.equal(id, 's'),
    ctx: { agents: { get: () => agent }, llm: { prepareCall: async () => ({ stream: input => input.messages[0].content[0].text }) } },
  }
  events.at(-2).data.arguments = JSON.stringify(events.at(-2).data.arguments)
  const ask = collect => runAdvisorReview(service, { sessionId: 's', question: 'review' }, t.signal, collect)
  await ask(body => {
    assert.match(body, /run\(\)/)
    assert.match(body, /Workspace changes/)
    assert.match(body, /Workspace excerpts/)
    assert.doesNotMatch(body, /hidden|unrelated|newCode|ignored|file_path/)
    return 'ok'
  })
  service.ctx.llm.prepareCall = async () => {
    agent.session.header.cwd = join(dir, 'other')
    return { stream: () => assert.fail('workspace changed') }
  }
  await assert.rejects(ask(() => 'ok'), { code: 'chatToolbox/cancelled' })
})

test('advisor rejects traversal, sensitive files, binary, links and oversized sources', async t => {
  const { dir } = await fixture(t)
  await mkdir(join(dir, 'config'))
  await writeFile(join(dir, 'config', 'a.js'), 'private')
  await symlink(join(dir, 'config'), join(dir, 'alias'), 'junction')
  await link(join(dir, 'config', 'a.js'), join(dir, 'hard.js'))
  await writeFile(join(dir, 'data.js'), 'bad\0data')
  await writeFile(join(dir, 'large.js'), 'x'.repeat(262145))
  await writeFile(join(dir, 'key.js'), '-----BEGIN PRIVATE KEY-----')
  const paths = ['../x.js', 'config/a.js', '.env.js', 'alias/a.js', 'hard.js', 'data.js', 'large.js', 'key.js', 'a.js:alt.js']
  const result = await sourceEvidence(dir, paths, t.signal, { untracked: true })
  assert.deepEqual(result, { source: '', diff: '', omitted: paths.length })
  assert.equal((await sourceEvidence('missing', paths, t.signal, {})).omitted, 0)
})

test('multi-line credentials are omitted and at most six distinct files are shared', async t => {
  const { dir } = await fixture(t)
  const paths = Array.from({ length: 7 }, (_, i) => `${i}.js`)
  for (const path of paths) await writeFile(join(dir, path), path === '0.js' ? 'const accessToken =\n `hidden`' : 'call()')
  const result = await sourceEvidence(dir, ['0.js', ...paths], t.signal, { untracked: true })
  assert.equal(result.omitted, 2)
  assert.match(result.source, /5\.js/)
  assert.doesNotMatch(result.source, /hidden|6\.js/)
})

test('large UTF-8 evidence is bounded and explicitly truncated', async t => {
  const { dir, git } = await fixture(t)
  await writeFile(join(dir, 'a.txt'), '测试'.repeat(50000))
  await git('add', '.')
  const text = await readDiff(dir, t.signal)
  assert.match(text, /测试/)
  assert.match(text, /\[Evidence truncated\]$/)
  assert.doesNotMatch(text, /�/)
  assert.ok(Buffer.byteLength(text) <= 65536)
  assert.equal(boundedEvidence(text, 5), '')
})

test('abort and git failures do not expose command output', async t => {
  const { dir } = await fixture(t)
  await assert.rejects(readDiff(dir, AbortSignal.abort()), { name: 'AbortError' })
  await assert.rejects(readDiff(join(dir, 'missing'), t.signal), { code: 'chatToolbox/git-failed', message: 'Could not read the local git diff' })
})
