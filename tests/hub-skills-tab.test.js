import test from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import renderer from 'react-test-renderer'
import { SKILL_FIELD_LIMITS, SkillsTab } from '../src/hub/skills-tab.js'
import { SKILL_LIMITS } from '../src/hub/skills.js'
import { hubZh } from '../src/hub/locale.js'

const { act } = renderer
const h = React.createElement

function translator(dict) {
  return (key, params = {}) => {
    let text = dict[key] ?? key
    for (const [name, value] of Object.entries(params)) text = text.replaceAll(`{${name}}`, String(value))
    return text
  }
}

function textOf(node) {
  if (node === null || node === undefined) return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join(' ')
  if (Array.isArray(node.children)) return textOf(node.children)
  return ''
}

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
  const calls = []
  return {
    calls,
    async skillsOverview(request, signal) {
      calls.push({ op: 'overview', request, signal })
      return { ok: true, value: typeof overview === 'function' ? overview() : overview }
    },
    async skillsRead(request, signal) {
      calls.push({ op: 'read', request, signal })
      return {
        ok: true,
        value: typeof read === 'function' ? read(request) : read ?? { ...SKILL, content: '# 正文', truncated: false },
      }
    },
    async skillsSave(request, signal) {
      calls.push({ op: 'save', request, signal })
      if (save instanceof Error) {
        return { ok: false, error: { code: save.code, message: save.message, details: save.details } }
      }
      return { ok: true, value: save ?? { name: request.skill.name, path: '/tmp/SKILL.md', managed: true } }
    },
    async skillsRemove(request, signal) {
      calls.push({ op: 'remove', request, signal })
      return { ok: true, value: remove ?? { removed: true, directoryRemoved: true } }
    },
  }
}

async function flush() {
  await act(async () => { await Promise.resolve() })
}

async function mount(remote, sessionId = 'session-1') {
  let tree
  await act(async () => {
    tree = renderer.create(h(SkillsTab, { remote, t: translator(hubZh), sessionId }))
  })
  await flush()
  return tree
}

function pageText(tree) {
  return textOf(tree.toJSON())
}

function buttons(tree) {
  return tree.root.findAll(node => node.type === 'button')
}

function buttonByText(tree, label) {
  return buttons(tree).find(node => textOf(node.props.children) === label)
}

function dialogs(tree) {
  return tree.root.findAll(node => node.props.role === 'dialog')
}

async function click(node) {
  await act(async () => { node.props.onClick() })
  await flush()
}

async function change(tree, id, value) {
  const input = tree.root.find(node => node.props.id === id)
  await act(async () => { input.props.onChange({ target: { value, checked: value } }) })
  await flush()
}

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

test('without a session the request is empty and the registry scope is explained', async () => {
  const remote = createRemote({ overview: { ...OVERVIEW, source: 'registry', sessionScoped: false } })
  const tree = await mount(remote, null)
  assert.deepEqual(remote.calls[0].request, {})
  assert.ok(pageText(tree).includes(hubZh.hubSkillsScopeRegistry))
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
  const written = []
  const original = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  Object.defineProperty(globalThis, 'navigator', {
    value: { clipboard: { writeText: async text => { written.push(text) } } },
    configurable: true,
    writable: true,
  })
  try {
    const tree = await mount(createRemote())
    await click(buttonByText(tree, hubZh.hubSkillDetail))
    await click(buttonByText(tree, hubZh.hubCopy))
    assert.deepEqual(written, ['# 正文'])
    assert.ok(pageText(tree).includes(hubZh.hubCopied))
  } finally {
    if (original === undefined) delete globalThis.navigator
    else Object.defineProperty(globalThis, 'navigator', original)
  }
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
