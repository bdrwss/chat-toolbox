import test from 'node:test'
import assert from 'node:assert/strict'
import { act, buttonByText, buttons, change, click, dialogs, flush, h, pageText, mockRemote, renderPage, textOf, translator, withClipboard } from '../fixtures/hub-ui.js'
import { SKILL_FIELD_LIMITS, SkillsTab } from '../../src/hub/skills-tab.js'
import { SKILL_LIMITS } from '../../src/hub/skills.js'
import { hubZh } from '../../src/hub/locale.js'

const SKILL = {
  name: 'meeting-notes',
  description: '整理会议纪要',
  path: '/home/user/.dsh/skills/meeting-notes/SKILL.md',
  modelInvocable: true,
  managed: true,
}

const OVERVIEW = {
  root: '/home/user/.dsh/skills',
  source: 'session',
  sessionScoped: true,
  skills: [
    SKILL,
    { name: 'dsh-doc', description: 'DSH 文档', path: '/preset/dsh-doc/SKILL.md', modelInvocable: true, managed: false },
  ],
}

function createRemote({ overview = OVERVIEW, read, save, remove } = {}) {
  return mockRemote({
    skillsOverview: ['overview', overview],
    skillsRead: ['read', read ?? { ...SKILL, content: '# 正文', truncated: false }],
    skillsSave: ['save', save ?? (request => ({ name: request.skill.name, path: '/tmp/SKILL.md', managed: true }))],
    skillsRemove: ['remove', remove ?? { removed: true, directoryRemoved: true }],
  })
}

const mount = (remote, sessionId = 'session-1') => renderPage(SkillsTab, hubZh, { remote, sessionId })

test('the session id is sent with the overview request and scope copy is session-specific', async () => {
  const remote = createRemote()
  const tree = await mount(remote)
  assert.deepEqual(remote.calls[0].request, { sessionId: 'session-1' })
  assert.ok(pageText(tree).includes(hubZh.hubSkillsScopeSession))
  assert.ok(pageText(tree).includes('meeting-notes'))
  assert.ok(pageText(tree).includes('dsh-doc'))
  assert.ok(pageText(tree).includes(hubZh.hubSkillManaged))
})

test('changing the current session reloads with the new scope', async () => {
  const remote = createRemote()
  let tree = await mount(remote, 'session-1')
  await act(async () => {
    tree.update(h(SkillsTab, { remote, t: translator(hubZh), sessionId: 'session-2' }))
  })
  await flush()
  const overviewCalls = remote.calls.filter(call => call.op === 'overview')
  assert.deepEqual(overviewCalls.at(-1).request, { sessionId: 'session-2' })
})

test('a late catalog cannot replace a different session or its loading state', async () => {
  let finish
  const remote = createRemote()
  remote.skillsOverview = ({ sessionId }) => sessionId === 'first' ? new Promise(resolve => { finish = resolve }) : OVERVIEW
  const tree = await mount(remote, 'first')
  await act(async () => { tree.update(h(SkillsTab, { remote, t: translator(hubZh), sessionId: 'next' })) })
  assert.ok(pageText(tree).includes(SKILL.name))
  await act(async () => { finish({ ...OVERVIEW, skills: [] }) })
  assert.ok(pageText(tree).includes(SKILL.name))
})

test('leaving a session closes its pending skill preview and ignores late content', async () => {
  let finish
  const remote = createRemote()
  remote.skillsRead = () => new Promise(resolve => { finish = resolve })
  const tree = await mount(remote)
  await click(buttonByText(tree, hubZh.hubSkillDetail))
  await act(async () => { tree.update(h(SkillsTab, { remote, t: translator(hubZh), sessionId: 'other' })) })
  await act(async () => { finish({ ...SKILL, content: 'previous session' }) })
  assert.equal(dialogs(tree).length, 0)
  assert.equal(pageText(tree).includes('previous session'), false)
})

test('without a session the request is empty and the registry scope is explained', async () => {
  const remote = createRemote({ overview: { ...OVERVIEW, source: 'registry', sessionScoped: false } })
  const tree = await mount(remote, null)
  assert.deepEqual(remote.calls[0].request, {})
  assert.ok(pageText(tree).includes(hubZh.hubSkillsScopeRegistry))
  await act(async () => { tree.update(h(SkillsTab, { remote, t: translator(hubZh), sessionId: NaN })) })
  assert.ok(pageText(tree).includes(SKILL.name))
  assert.equal(remote.calls.length, 1)
})

test('search filters by name and description', async () => {
  const tree = await mount(createRemote())
  const search = tree.root.find(node => node.props.type === 'search')
  await act(async () => { search.props.onChange({ target: { value: 'dsh' } }) })
  await flush()
  const text = pageText(tree)
  assert.ok(text.includes('dsh-doc'))
  assert.ok(!text.includes('meeting-notes'))
})

test('details request includes the session scope and open a dialog with the body', async () => {
  const remote = createRemote()
  const tree = await mount(remote)
  const detailButtons = buttons(tree).filter(node => textOf(node.props.children) === hubZh.hubSkillDetail)
  await click(detailButtons[0])
  assert.deepEqual(remote.calls.find(call => call.op === 'read').request, {
    name: 'meeting-notes', sessionId: 'session-1',
  })
  assert.equal(dialogs(tree).length, 1)
  assert.ok(pageText(tree).includes('# 正文'))
  await click(buttonByText(tree, hubZh.hubSkillClose))
  assert.equal(dialogs(tree).length, 0)
})

test('rebinding labels while a skill preview loads does not reread the file', async () => {
  let count = 0
  const remote = createRemote()
  remote.skillsRead = () => { count++; return new Promise(() => {}) }
  const tree = await mount(remote)
  await click(buttonByText(tree, hubZh.hubSkillDetail))
  await act(async () => { tree.update(h(SkillsTab, { remote, t: translator(hubZh), sessionId: 'session-1' })) })
  assert.equal(count, 1)
})

test('a delete confirmation cannot follow the skill name into another session', async () => {
  const remote = createRemote()
  const tree = await mount(remote)
  await click(buttonByText(tree, hubZh.hubSkillRemove))
  const confirm = buttonByText(tree, hubZh.hubSkillRemoveConfirm).props.onClick
  await act(async () => { tree.update(h(SkillsTab, { remote, t: translator(hubZh), sessionId: 'different' })) })
  assert.equal(dialogs(tree).length, 0)
  await act(async () => { confirm() })
  assert.equal(remote.calls.some(call => call.op === 'remove'), false)
})

for (const ok of [true, false]) test(`a previous session's ${ok ? 'completed' : 'failed'} deletion leaves the new draft intact`, async () => {
  const remote = createRemote()
  let finish
  remote.skillsRemove = () => new Promise(resolve => { finish = resolve })
  const tree = await mount(remote)
  await click(buttonByText(tree, hubZh.hubSkillRemove))
  await click(buttonByText(tree, hubZh.hubSkillRemoveConfirm))
  await act(async () => { tree.update(h(SkillsTab, { remote, t: translator(hubZh), sessionId: 'next' })) })
  await click(buttonByText(tree, hubZh.hubSkillNew))
  assert.equal(dialogs(tree).length, 1)
  await change(tree, 'dsh-ct-hub-skill-name', 'second')
  await act(async () => { finish({ ok, error: { message: 'delete failed' } }) })
  assert.equal(tree.root.findByProps({ id: 'dsh-ct-hub-skill-name' }).props.value, 'second')
  assert.ok(pageText(tree).includes(ok ? hubZh.hubSkillRemoved : 'delete failed'))
  assert.deepEqual(remote.calls.map(call => call.request.sessionId), ok ? ['session-1', 'next', 'next'] : ['session-1', 'next'])
})

test('a remote-only skill explains that no file can be previewed', async () => {
  const tree = await mount(createRemote({ read: { ...SKILL, path: undefined, content: undefined } }))
  await click(buttonByText(tree, hubZh.hubSkillDetail))
  assert.ok(pageText(tree).includes(hubZh.hubSkillNoFile))
})

test('adding a skill sends all fields and refreshes the list', async () => {
  const remote = createRemote()
  const tree = await mount(remote)
  await click(buttonByText(tree, hubZh.hubSkillNew))
  await change(tree, 'dsh-ct-hub-skill-name', 'release-notes')
  await change(tree, 'dsh-ct-hub-skill-description', '写发布说明')
  await change(tree, 'dsh-ct-hub-skill-when-to-use', '发布版本时')
  await change(tree, 'dsh-ct-hub-skill-body', '# 发布说明\n列出新增与修复。')
  await click(buttonByText(tree, hubZh.hubSkillSave))

  const saved = remote.calls.find(call => call.op === 'save')
  assert.deepEqual(saved.request.skill, {
    name: 'release-notes',
    description: '写发布说明',
    whenToUse: '发布版本时',
    body: '# 发布说明\n列出新增与修复。',
    userInvocable: true,
    modelInvocable: true,
  })
  assert.equal(remote.calls.filter(call => call.op === 'overview').length, 2)
  assert.ok(pageText(tree).includes(hubZh.hubSkillSaved))
})

test('a pending save follows the active catalog and keeps its original payload', async () => {
  const remote = createRemote()
  const writes = []
  let finish
  remote.skillsSave = request => new Promise(resolve => { writes.push(request); finish = resolve })
  const tree = await mount(remote)
  await click(buttonByText(tree, hubZh.hubSkillNew))
  for (const label of tree.root.findAllByType('label')) {
    if (label.props.htmlFor) assert.ok(tree.root.findByProps({ id: label.props.htmlFor }))
  }
  await change(tree, 'dsh-ct-hub-skill-name', 'new-skill')
  const submit = buttonByText(tree, hubZh.hubSkillSave).props.onClick
  await act(async () => { submit(); submit() })
  for (const field of dialogs(tree)[0].findAll(node => ['input', 'textarea'].includes(node.type))) {
    assert.equal(field.props.disabled, true, 'saved values cannot diverge from the form while a write is pending')
  }
  await act(async () => { tree.update(h(SkillsTab, { remote, t: translator(hubZh), sessionId: 'latest' })) })
  assert.equal(writes.length, 1)
  assert.equal(writes[0].skill.name, 'new-skill')
  assert.equal(dialogs(tree).length, 1)
  await act(async () => { finish({ ok: true }) })
  assert.equal(dialogs(tree).length, 0)
  assert.deepEqual(remote.calls.map(call => call.request.sessionId), ['session-1', 'latest', 'latest'])
})

test('batched field changes and a validation retry preserve the full draft', async () => {
  const remote = createRemote()
  const writes = []
  remote.skillsSave = ({ skill }) => {
    writes.push(skill)
    return writes.length === 1 ? { ok: false, error: { details: { errors: { name: 'required' } } } } : { ok: true }
  }
  const tree = await mount(remote)
  await click(buttonByText(tree, hubZh.hubSkillNew))
  const [user, model] = tree.root.findAllByProps({ type: 'checkbox' })
  await act(async () => {
    user.props.onChange({ target: { checked: false } })
    model.props.onChange({ target: { checked: false } })
  })
  await click(buttonByText(tree, hubZh.hubSkillSave))
  assert.ok(pageText(tree).includes(hubZh.hubSkillErrorNameRequired))
  const invalid = tree.root.findByProps({ 'aria-invalid': true })
  assert.equal(invalid.props.id, 'dsh-ct-hub-skill-name')
  assert.equal(tree.root.findByProps({ id: invalid.props['aria-describedby'] }).props.children, hubZh.hubSkillErrorNameRequired)
  await change(tree, 'dsh-ct-hub-skill-name', 'updated')
  await click(buttonByText(tree, hubZh.hubSkillSave))
  assert.deepEqual(writes.map(skill => [skill.name, skill.userInvocable, skill.modelInvocable]), [['', false, false], ['updated', false, false]])
  assert.equal(dialogs(tree).length, 0)
})

test('validation errors from the Host appear beside their fields', async () => {
  const error = new Error('invalid')
  error.code = 'chatToolbox/skill-invalid'
  error.details = { errors: { name: 'pattern', body: 'required' } }
  const tree = await mount(createRemote({ save: error }))
  await click(buttonByText(tree, hubZh.hubSkillNew))
  await click(buttonByText(tree, hubZh.hubSkillSave))
  const text = pageText(tree)
  assert.ok(text.includes(hubZh.hubSkillErrorNamePattern))
  assert.ok(text.includes(hubZh.hubSkillErrorBodyRequired))
})

test('only managed skills offer deletion, and deletion asks in a cancellable dialog', async () => {
  const remote = createRemote()
  const tree = await mount(remote)
  const removeButtons = buttons(tree).filter(node => textOf(node.props.children) === hubZh.hubSkillRemove)
  assert.equal(removeButtons.length, 1, 'only meeting-notes is managed')
  await click(removeButtons[0])
  assert.equal(remote.calls.filter(call => call.op === 'remove').length, 0)
  assert.ok(pageText(tree).includes(hubZh.hubSkillRemoveTitle.replace('{name}', 'meeting-notes')))

  await click(buttonByText(tree, hubZh.hubSkillCancel))
  assert.equal(dialogs(tree).length, 0)
  assert.equal(remote.calls.filter(call => call.op === 'remove').length, 0)

  await click(buttonByText(tree, hubZh.hubSkillRemove))
  await click(buttonByText(tree, hubZh.hubSkillRemoveConfirm))
  assert.deepEqual(remote.calls.find(call => call.op === 'remove').request, { name: 'meeting-notes' })
  assert.ok(pageText(tree).includes(hubZh.hubSkillRemoved))
  assert.equal(dialogs(tree).length, 0)
})

test('session-catalog fallback and manifest warnings are visible', async () => {
  const tree = await mount(createRemote({
    overview: {
      ...OVERVIEW,
      warning: 'session-catalog-failed',
      manifestWarning: 'manifest-invalid',
    },
  }))
  const text = pageText(tree)
  assert.ok(text.includes(hubZh.hubSkillsSessionFallback))
  assert.ok(text.includes(hubZh.hubSkillManifestWarning))
  assert.equal(buttonByText(tree, hubZh.hubSkillRemove)?.props.disabled, true)
  assert.equal(buttonByText(tree, hubZh.hubSkillNew)?.props.disabled, true)
  await click(buttonByText(tree, hubZh.hubSkillDetail))
  assert.ok(pageText(tree).includes('# 正文'))
})

test('a failed overview shows the error', async () => {
  const remote = createRemote({ overview: OVERVIEW })
  remote.skillsOverview = async () => ({ ok: false, error: { message: 'host unavailable' } })
  const tree = await mount(remote)
  const text = pageText(tree)
  assert.ok(text.includes(hubZh.hubSkillLoadFailed))
  assert.ok(text.includes('host unavailable'))
})

test('the form counts characters against the limits the Host enforces', async () => {
  assert.deepEqual(SKILL_FIELD_LIMITS, {
    name: SKILL_LIMITS.name,
    description: SKILL_LIMITS.description,
    whenToUse: SKILL_LIMITS.whenToUse,
    body: SKILL_LIMITS.body,
  })
  const tree = await mount(createRemote())
  await click(buttonByText(tree, hubZh.hubSkillNew))
  const text = pageText(tree)
  assert.ok(text.includes('0 / 64') && text.includes('0 / 1024') && text.includes('0 / 100000'))
  await change(tree, 'dsh-ct-hub-skill-name', 'release-notes')
  assert.ok(pageText(tree).includes('13 / 64'))
  await change(tree, 'dsh-ct-hub-skill-body', 'x'.repeat(100001))
  assert.equal(tree.root.findAll(node => typeof node.props.className === 'string'
    && node.props.className.includes('dsh-ct-hub-count-over')).length, 1)
})

test('the detail dialog shows the full description, the badges, and the when-to-use note', async () => {
  const tree = await mount(createRemote({ read: { ...SKILL, whenToUse: '开会之后', content: '# 正文' } }))
  await click(buttonByText(tree, hubZh.hubSkillDetail))
  const text = pageText(tree)
  assert.ok(text.includes(SKILL.description))
  assert.ok(text.includes(hubZh.hubSkillManaged))
  assert.ok(text.includes(hubZh.hubSkillWhenToUseLabel))
  assert.ok(text.includes('开会之后'))
})

test('the detail dialog copies the file it shows', async () => {
  await withClipboard(async written => {
    const tree = await mount(createRemote())
    await click(buttonByText(tree, hubZh.hubSkillDetail))
    await click(buttonByText(tree, hubZh.hubCopy))
    assert.deepEqual(written, ['# 正文'])
    assert.ok(pageText(tree).includes(hubZh.hubCopied))
  })
})

test('a search with no match can be cleared', async () => {
  const tree = await mount(createRemote())
  const search = tree.root.find(node => node.props.type === 'search')
  await act(async () => { search.props.onChange({ target: { value: 'zzz' } }) })
  await flush()
  assert.ok(pageText(tree).includes(hubZh.hubSkillNoMatch))
  await click(buttonByText(tree, hubZh.hubSearchClear))
  assert.ok(pageText(tree).includes('meeting-notes'))
})

test('the first read shows placeholders until the catalog arrives', async () => {
  const remote = createRemote()
  remote.skillsOverview = () => new Promise(() => {})
  const tree = await mount(remote)
  const text = pageText(tree)
  assert.ok(text.includes(hubZh.hubLoading))
  assert.ok(text.includes(hubZh.hubRefreshing))
  assert.equal(tree.root.findAll(node => typeof node.props.className === 'string'
    && node.props.className.split(' ').includes('dsh-ct-skeleton')).length, 6)
})

test('skill scopes combine with search and keep project identity in previews', async () => {
  const project = { name: 'meeting-project', project: '/repo', path: '/repo/.agents/skills/notes.md' }
  const remote = createRemote({ overview: { ...OVERVIEW, skills: [...OVERVIEW.skills, project] }, read: project })
  const tree = await mount(remote)
  const names = () => tree.root.findAllByType('h4').map(textOf)
  assert.equal(names().length, 3)
  const search = tree.root.find(node => node.props.type === 'search')
  await act(async () => { search.props.onChange({ target: { value: 'meeting' } }) })
  await click(buttonByText(tree, hubZh.hubSkillScopeGlobal))
  assert.deepEqual(names(), [SKILL.name])
  await click(buttonByText(tree, hubZh.hubSkillScopeAll))
  assert.equal(names().length, 2)
  await click(buttonByText(tree, hubZh.hubSkillScopeProject))
  assert.deepEqual(names(), [project.name])
  assert.equal(remote.calls.length, 1)
  await click(buttonByText(tree, hubZh.hubSkillDetail))
  assert.equal(remote.calls.at(-1).request.project, '/repo')
})
