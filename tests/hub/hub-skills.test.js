import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { scratch } from '../isolated-home.js'
import {
  isPathInside,
  renderSkillMarkdown,
  validateSkill,
  createSkillStore,
} from '../../src/hub/skills.js'

const VALID = {
  name: 'meeting-notes',
  description: '整理会议纪要：包含：结论、行动项',
  whenToUse: '用户提到“纪要”时',
  body: '# 会议纪要\n\n先列结论，再列行动项。',
  userInvocable: true,
  modelInvocable: true,
}

function sessionCatalog(skills, { fail = false } = {}) {
  const calls = []
  return {
    calls,
    async list(request, signal) {
      calls.push({ request, signal })
      if (fail) throw new Error('session unavailable')
      return { skills }
    },
  }
}

function registry(skills, { fail = false } = {}) {
  const calls = []
  return {
    calls,
    async list(options) {
      calls.push(options)
      if (fail) throw new Error('registry unavailable')
      return skills
    },
  }
}

async function fixture(options = {}) {
  const dir = await scratch('skills-')
  const root = join(dir, 'skills')
  const stateFile = join(dir, 'plugin-state', 'created-skills.json')
  const store = createSkillStore({
    root,
    stateFile,
    sessionCatalog: () => options.sessionCatalog,
    registry: () => options.registry,
    workspaces: options.workspaces,
  })
  return { store, dir, root, stateFile }
}

const discovered = (overrides = {}) => ({
  name: 'meeting-notes',
  description: '整理会议纪要',
  path: '/home/user/.dsh/skills/meeting-notes/SKILL.md',
  modelInvocable: true,
  ...overrides,
})

test('validation accepts a complete skill and trims text', () => {
  const result = validateSkill({ ...VALID, name: ' meeting-notes ', description: ' 说明 ' })
  assert.equal(result.ok, true)
  assert.equal(result.skill.name, 'meeting-notes')
  assert.equal(result.skill.description, '说明')
})

test('validation reports every invalid field', () => {
  const result = validateSkill({
    name: '../escape',
    description: '',
    whenToUse: 'x'.repeat(1025),
    body: '',
  })
  assert.equal(result.ok, false)
  assert.deepEqual(result.errors, {
    name: 'pattern',
    description: 'required',
    whenToUse: 'too-long',
    body: 'required',
  })
})

test('rendered frontmatter quotes descriptions so colons and quotes stay scalar', () => {
  const markdown = renderSkillMarkdown(validateSkill(VALID).skill)
  assert.match(markdown, /^---\nname: meeting-notes\ndescription: "整理会议纪要：包含：结论、行动项"\n/)
  assert.match(markdown, /whenToUse: "用户提到“纪要”时"/)
  assert.match(markdown, /---\n\n# 会议纪要/)
  assert.doesNotMatch(markdown, /disable-model-invocation|user-invocable/)
})

test('invocation opt-outs become the exact DSH frontmatter keys', () => {
  const markdown = renderSkillMarkdown(validateSkill({
    ...VALID, userInvocable: false, modelInvocable: false, whenToUse: '',
  }).skill)
  assert.match(markdown, /disable-model-invocation: true/)
  assert.match(markdown, /user-invocable: false/)
})

test('path containment is segment-aware', () => {
  assert.equal(isPathInside('/root/skills', '/root/skills/a/SKILL.md'), true)
  assert.equal(isPathInside('/root/skills', '/root/skills'), true)
  assert.equal(isPathInside('/root/skills', '/root/skills-other/a'), false)
  assert.equal(isPathInside('/root/skills', '/root/skills/../outside'), false)
})

test('overview prefers the session catalog and marks a managed path', async () => {
  const catalogSkills = []
  const catalog = sessionCatalog(catalogSkills)
  const { store, root } = await fixture({
    sessionCatalog: catalog,
    registry: registry([discovered({ name: 'registry-only' })]),
  })
  await store.save(VALID)
  const file = join(root, VALID.name, 'SKILL.md')
  catalogSkills.push(discovered({ path: file }))
  const overview = await store.overview({ sessionId: 'session-1' })
  assert.equal(overview.source, 'session')
  assert.equal(overview.sessionScoped, true)
  assert.equal(overview.skills[0].managed, true)
  assert.deepEqual(catalog.calls[0].request, { sessionId: 'session-1' })
})

test('overview creates the user root before discovery so its watcher can attach', async () => {
  let existedAtList = false
  let root
  const reg = {
    async list() {
      existedAtList = (await stat(root)).isDirectory()
      return []
    },
  }
  const context = await fixture({ registry: reg })
  root = context.root
  await context.store.overview({})
  assert.equal(existedAtList, true, 'the root exists by the time discovery lists skills')
})

test('an owned skill missing from the Host cache is still listed and readable', async () => {
  const { store } = await fixture({ registry: registry([]) })
  const saved = await store.save(VALID)
  const overview = await store.overview({})
  const skill = overview.skills.find(item => item.name === VALID.name)
  assert.equal(skill.managed, true)
  assert.equal(skill.pendingDiscovery, true)
  assert.equal(skill.path, saved.path)

  const detail = await store.read({ name: VALID.name })
  assert.equal(detail.pendingDiscovery, true)
  assert.match(detail.content, /# 会议纪要/)
})

test('overview without a session filters registry rows the user cannot invoke', async () => {
  const reg = registry([
    discovered({ name: 'visible', invocation: { userInvocable: true, modelInvocable: true } }),
    discovered({ name: 'hidden', invocation: { userInvocable: false, modelInvocable: true } }),
    discovered({ name: 'flat', invocation: { userInvocable: true, modelInvocable: false } }),
  ])
  const { store } = await fixture({ registry: reg })
  const overview = await store.overview({})
  assert.equal(overview.source, 'registry')
  assert.equal(overview.sessionScoped, false)
  assert.deepEqual(overview.skills.map(skill => skill.name), ['flat', 'visible'])
})

test('a failed session catalog falls back to the registry with a warning', async () => {
  const { store } = await fixture({
    sessionCatalog: sessionCatalog([], { fail: true }),
    registry: registry([discovered({ name: 'fallback' })]),
  })
  const overview = await store.overview({ sessionId: 's-1' })
  assert.equal(overview.source, 'registry')
  assert.equal(overview.warning, 'session-catalog-failed')
  assert.match(overview.detail, /session unavailable/)
  assert.equal(overview.skills[0].name, 'fallback')
})

test('a malformed session result falls back to usable registry entries', async () => {
  const { store } = await fixture({ sessionCatalog: sessionCatalog(null), registry: registry([null, { name: '' }, discovered()]) })
  const view = await store.overview({ sessionId: 's-1' })
  assert.equal(view.warning, 'session-catalog-failed')
  assert.deepEqual(view.skills.map(skill => skill.name), [VALID.name])
})

test('both discovery sources failing is an error, not an empty catalog', async () => {
  const { store } = await fixture({
    sessionCatalog: sessionCatalog([], { fail: true }),
    registry: registry([], { fail: true }),
  })
  await assert.rejects(() => store.overview({ sessionId: 's-1' }), error => error.code === 'skill-list-failed')
})

test('no discovery service yields an explicit empty source', async () => {
  const { store } = await fixture()
  const overview = await store.overview({})
  assert.equal(overview.source, 'none')
  assert.deepEqual(overview.skills, [])
})

test('save writes SKILL.md and the ownership manifest; reading returns the body', async () => {
  const { store, root, stateFile } = await fixture()
  const saved = await store.save(VALID)
  const file = join(root, VALID.name, 'SKILL.md')
  assert.equal(saved.path, file)
  assert.equal(saved.managed, true)
  const markdown = await readFile(file, 'utf8')
  assert.match(markdown, /^name: meeting-notes$/m)
  assert.match(markdown, /# 会议纪要/)
  const manifest = JSON.parse(await readFile(stateFile, 'utf8'))
  assert.equal(manifest.skills[VALID.name].path, file)
  assert.match(manifest.skills[VALID.name].sha256, /^[a-f0-9]{64}$/)

  const local = createSkillStore({
    root,
    stateFile,
    sessionCatalog: () => sessionCatalog([discovered({ path: file })]),
  })
  const detail = await local.read({ name: VALID.name, sessionId: 's-1' })
  assert.equal(detail.managed, true)
  assert.match(detail.content, /# 会议纪要/)
  assert.equal(detail.truncated, false)
})

test('managed skills support ordinary names inherited by Object and bounded UTF-8 previews', async () => {
  const { store } = await fixture()
  const name = 'constructor'
  const saved = await store.save({ ...VALID, name })
  await writeFile(saved.path, '汉'.repeat(100_000))
  const detail = await store.read({ name })
  assert.equal(detail.truncated, true)
  assert.equal(detail.content, '汉'.repeat(Math.floor(256 * 1024 / 3)))
  const controller = new AbortController()
  controller.abort()
  await assert.rejects(store.read({ name }, controller.signal), { name: 'AbortError' })
  await store.remove({ name })
})

test('missing or malformed ownership maps block writes without losing existing data', async () => {
  const { store, stateFile } = await fixture()
  await mkdir(join(stateFile, '..'), { recursive: true })
  for (const raw of ['{"unrelated":1}', '{"skills":[]}', '{"skills":null}']) {
    await writeFile(stateFile, raw)
    assert.equal((await store.overview()).manifestWarning, 'manifest-invalid')
    await assert.rejects(store.save(VALID), { code: 'skill-manifest-invalid' })
    assert.equal(await readFile(stateFile, 'utf8'), raw)
  }
})

test('save refuses to overwrite an existing unowned skill directory', async () => {
  const { store, root } = await fixture()
  const directory = join(root, VALID.name)
  await mkdir(directory, { recursive: true })
  await writeFile(join(directory, 'SKILL.md'), 'user-owned', 'utf8')
  await assert.rejects(() => store.save(VALID), error => error.code === 'skill-exists')
  assert.equal(await readFile(join(directory, 'SKILL.md'), 'utf8'), 'user-owned')
})

test('save refuses a duplicate managed name without touching the file', async () => {
  const { store, root } = await fixture()
  await store.save(VALID)
  const file = join(root, VALID.name, 'SKILL.md')
  const before = await readFile(file, 'utf8')
  await assert.rejects(() => store.save({ ...VALID, body: 'replacement' }), error => error.code === 'skill-exists')
  assert.equal(await readFile(file, 'utf8'), before)
})

test('a malformed ownership manifest blocks writes and deletes but not listing', async () => {
  const { store, stateFile } = await fixture()
  await mkdir(join(stateFile, '..'), { recursive: true })
  await writeFile(stateFile, '{not json', 'utf8')
  const overview = await store.overview({})
  assert.equal(overview.manifestWarning, 'manifest-invalid')
  await assert.rejects(() => store.save(VALID), error => error.code === 'skill-manifest-invalid')
  await assert.rejects(() => store.remove({ name: VALID.name }), error => error.code === 'skill-manifest-invalid')
})

test('remove deletes only a managed skill and its empty directory', async () => {
  const { store, root, stateFile } = await fixture()
  await store.save(VALID)
  const result = await store.remove({ name: VALID.name })
  assert.deepEqual(result, { removed: true, directoryRemoved: true })
  await assert.rejects(() => stat(join(root, VALID.name)), { code: 'ENOENT' })
  const manifest = JSON.parse(await readFile(stateFile, 'utf8'))
  assert.deepEqual(manifest.skills, {})
})

test('remove keeps a directory that still contains resources', async () => {
  const { store, root } = await fixture()
  await store.save(VALID)
  await writeFile(join(root, VALID.name, 'reference.md'), 'keep me', 'utf8')
  const result = await store.remove({ name: VALID.name })
  assert.equal(result.directoryRemoved, false)
  assert.equal(await readFile(join(root, VALID.name, 'reference.md'), 'utf8'), 'keep me')
})

test('remove refuses an unmanaged skill even when it exists in the user root', async () => {
  const { store, root } = await fixture()
  const directory = join(root, 'hand-written')
  await mkdir(directory, { recursive: true })
  await writeFile(join(directory, 'SKILL.md'), '---\nname: hand-written\ndescription: x\n---\nbody', 'utf8')
  await assert.rejects(() => store.remove({ name: 'hand-written' }), error => error.code === 'skill-not-managed')
  assert.ok(await stat(join(directory, 'SKILL.md')))
})

test('remove refuses a manifest whose record points outside the skill root', async () => {
  const { store, stateFile, dir } = await fixture()
  const outside = join(dir, 'outside.md')
  await writeFile(outside, 'do not delete', 'utf8')
  await mkdir(join(stateFile, '..'), { recursive: true })
  await writeFile(stateFile, JSON.stringify({
    skills: { 'evil-skill': { path: outside } },
  }), 'utf8')
  await assert.rejects(() => store.remove({ name: 'evil-skill' }), error => error.code === 'skill-manifest-invalid')
  assert.equal(await readFile(outside, 'utf8'), 'do not delete')
})

test('an aborted discovery call rejects instead of falling back', async () => {
  const controller = new AbortController()
  controller.abort()
  const { store } = await fixture({
    sessionCatalog: sessionCatalog([], { fail: true }),
    registry: registry([]),
  })
  await assert.rejects(() => store.overview({ sessionId: 's-1' }, controller.signal))
})

test('loaded projects preserve same-name skills, refuse stale previews and retry failed roots', async () => {
  const roots = []
  let failed = true
  const { store, dir } = await fixture({
    workspaces: () => roots.map(path => ({ path })),
    registry: { async list({ cwd }) {
      if (!cwd) return [discovered({ source: 'user-dsh' })]
      if (failed && cwd === roots[1]) throw new Error('offline')
      return [discovered({ path: join(cwd, 'SKILL.md'), source: 'project-agents' }),
        discovered({ name: 'outside', path: join(dir, 'SKILL.md'), source: 'project-dsh' })]
    } },
  })
  for (const name of ['one', 'two']) {
    const root = join(dir, name)
    roots.push(root)
    await mkdir(root)
    await writeFile(join(root, 'SKILL.md'), name)
  }
  const first = await store.overview()
  assert.equal(first.projectsIncomplete, true)
  assert.equal(first.skills.length, 2)
  failed = false
  assert.deepEqual((await store.overview()).skills.map(row => row.project), [undefined, ...roots])
  const request = { name: VALID.name, project: roots[1] }
  assert.equal((await store.read(request)).content, 'two')
  roots.pop()
  await assert.rejects(store.read(request), { code: 'skill-not-found' })
})
