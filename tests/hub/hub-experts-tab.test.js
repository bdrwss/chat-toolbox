import test from 'node:test'
import assert from 'node:assert/strict'
import { act, buttonByText, buttons, change as type, click, dialogs, envelope, flush, pageText, mockRemote, renderPage, textOf as textOfNode, withClipboard } from '../fixtures/hub-ui.js'
import { EXPERT_FIELD_LIMITS, ExpertsTab } from '../../src/hub/experts-tab.js'
import { EXPERT_LIMITS } from '../../src/hub/experts.js'
import { hubZh } from '../../src/hub/locale.js'

function failure(message, code = 'chatToolbox/expert-failed', details = {}) {
  return { ok: false, error: { code, message, details } }
}

const EXPERT = {
  id: 'legal-reviewer',
  name: '法律审阅',
  description: '审阅合同',
  base: 'standard',
  promptLength: 9,
  presetId: 'chat-toolbox-expert-legal-reviewer',
  status: 'registered',
}

const OVERVIEW = {
  available: true,
  defaultId: 'standard',
  presets: [
    { id: 'standard', order: 1, isDefault: true },
    { id: 'cordis', isDefault: false },
  ],
  experts: [EXPERT],
}

function createRemote({ overview = OVERVIEW, read, save, remove } = {}) {
  return mockRemote({
    expertsOverview: ['overview', overview],
    expertsRead: ['read', read ?? (request => ({ kind: 'preset', id: request.id, content: '- id: persona' }))],
    expertsSave: ['save', save ?? { expert: EXPERT }],
    expertsRemove: ['remove', remove ?? { removed: true }],
  })
}

const mount = (remote, startSession) => renderPage(ExpertsTab, hubZh, { remote, startSession })

test('the tab lists my experts and the host presets', async () => {
  const tree = await mount(createRemote())
  const text = pageText(tree)
  assert.ok(text.includes(hubZh.hubExpertsMine))
  assert.ok(text.includes(hubZh.hubExpertsHost))
  assert.ok(text.includes('法律审阅'))
  assert.ok(text.includes('chat-toolbox-expert-legal-reviewer'))
  assert.ok(text.includes(hubZh.hubPresetStandardName))
  assert.ok(text.includes(hubZh.hubPresetStandardDescription))
  assert.ok(text.includes(hubZh.hubPresetCordisName))
  assert.ok(text.includes(hubZh.hubPresetCordisDescription))
  assert.ok(!text.includes('Standard'))
  assert.ok(!text.includes('Cordis'))
  assert.ok(text.includes(hubZh.hubExpertsStatusRegistered))
  assert.ok(text.includes(hubZh.hubExpertsDefault))
})

test('the search box matches localized preset names and descriptions', async () => {
  const tree = await mount(createRemote())
  const search = tree.root.find(node => node.props.type === 'search')
  await act(async () => { search.props.onChange({ target: { value: '创造模式' } }) })
  await flush()
  let text = pageText(tree)
  assert.ok(text.includes(hubZh.hubPresetCordisName))
  assert.ok(!text.includes('法律审阅'))
  assert.ok(!text.includes(hubZh.hubPresetStandardName))

  await act(async () => { search.props.onChange({ target: { value: '用对话定制 DSH' } }) })
  await flush()
  text = pageText(tree)
  assert.ok(text.includes(hubZh.hubPresetCordisName))
  assert.ok(!text.includes(hubZh.hubPresetStandardName))
})

test('a named declaration keeps its own metadata instead of built-in translations', async () => {
  const tree = await mount(createRemote({
    overview: {
      available: true,
      presets: [{ id: 'design', name: '设计模式', description: '标准工具加设计工作台', isDefault: false }],
      experts: [],
    },
  }))
  const text = pageText(tree)
  assert.ok(text.includes('设计模式'))
  assert.ok(text.includes('标准工具加设计工作台'))
  assert.ok(!text.includes(hubZh.hubPresetStandardDescription))
})

test('the base-preset select uses the same localized names', async () => {
  const tree = await mount(createRemote())
  await click(buttonByText(tree, hubZh.hubExpertsNew))
  const select = tree.root.find(node => node.props.id === 'dsh-ct-hub-expert-base')
  const labels = select.findAll(node => node.type === 'option').map(node => textOfNode(node.props.children))
  assert.ok(labels.includes(`${hubZh.hubPresetStandardName}（standard）`))
  assert.ok(labels.includes(`${hubZh.hubPresetCordisName}（cordis）`))
})

test('new experts select a listed base even when the default is a plugin expert', async () => {
  const remote = createRemote({ overview: { ...OVERVIEW, defaultId: EXPERT.presetId } })
  const tree = await mount(remote)
  await click(buttonByText(tree, hubZh.hubExpertsNew))
  assert.equal(tree.root.findByType('select').props.value, 'standard')
  await click(buttonByText(tree, hubZh.hubExpertsSave))
  assert.equal(remote.calls.find(call => call.op === 'save').request.expert.base, 'standard')
})

test('使用 starts a session with the registered preset id', async () => {
  const started = []
  const tree = await mount(createRemote(), presetId => { started.push(presetId) })
  const useButtons = buttons(tree).filter(node => textOfNode(node.props.children) === hubZh.hubExpertsUse)
  assert.equal(useButtons.length, 3)
  await click(useButtons[0])
  await click(useButtons[1])
  assert.deepEqual(started, ['chat-toolbox-expert-legal-reviewer', 'standard'])
})

test('使用 is disabled for an unregistered expert and a broken preset', async () => {
  const tree = await mount(createRemote({
    overview: {
      available: true,
      presets: [{ id: 'standard', broken: 'persona: activation failed', isDefault: true }],
      experts: [{ ...EXPERT, status: 'unregistered', detail: 'base-missing' }],
    },
  }))
  const useButtons = buttons(tree).filter(node => textOfNode(node.props.children) === hubZh.hubExpertsUse)
  assert.deepEqual(useButtons.map(node => node.props.disabled), [true, true])
  assert.ok(pageText(tree).includes('base-missing'))
})

test('详情 opens a dialog with the YAML a host preset composes', async () => {
  const remote = createRemote({ read: { kind: 'preset', id: 'standard', content: '- id: persona\n  name: persona' } })
  const tree = await mount(remote)
  const detailButtons = buttons(tree).filter(node => textOfNode(node.props.children) === hubZh.hubExpertsDetail)
  await click(detailButtons[1])
  assert.deepEqual(remote.calls.at(-1), { op: 'read', request: { id: 'standard' }, signal: undefined })
  assert.equal(dialogs(tree).length, 1)
  assert.ok(pageText(tree).includes('name: persona'))
  assert.ok(pageText(tree).includes(hubZh.hubPresetStandardDescription))
  await click(buttonByText(tree, hubZh.hubExpertsClose))
  assert.equal(dialogs(tree).length, 0)
})

test('matching ids still open the selected card even when search hides the other one', async () => {
  const item = { ...EXPERT, id: 'standard', presetId: 'chat-toolbox-expert-standard' }
  const remote = createRemote({ overview: { ...OVERVIEW, experts: [item] }, read: ({ kind }) => kind === 'preset'
    ? { kind, id: 'standard', content: 'host yaml' }
    : { ...item, kind: 'expert', prompt: 'my prompt' } })
  const tree = await mount(remote)
  const search = tree.root.findByProps({ type: 'search' })
  for (const [value, expected] of [[hubZh.hubPresetStandardName, 'host yaml'], [item.name, 'my prompt']]) {
    await act(async () => { search.props.onChange({ target: { value } }) })
    await click(buttonByText(tree, hubZh.hubExpertsDetail))
    assert.equal(tree.root.findByType('pre').children[0], expected)
    await click(buttonByText(tree, hubZh.hubExpertsClose))
  }
})

test('a stale expert edit cannot turn another document into a new expert', async () => {
  const tree = await mount(createRemote({ read: { kind: 'preset', id: EXPERT.id, content: 'unrelated' } }))
  await click(buttonByText(tree, hubZh.hubExpertsEdit))
  assert.equal(dialogs(tree).length, 0)
  assert.ok(pageText(tree).includes(hubZh.hubExpertsLoadFailed))
})

test('详情 opens a dialog with an expert prompt', async () => {
  const remote = createRemote({ read: request => ({ kind: 'expert', id: request.id, name: '法律审阅', base: 'standard', prompt: '你是法律审阅专家。', presetId: EXPERT.presetId, status: 'registered' }) })
  const tree = await mount(remote)
  const detailButtons = buttons(tree).filter(node => textOfNode(node.props.children) === hubZh.hubExpertsDetail)
  await click(detailButtons[0])
  assert.equal(dialogs(tree).length, 1)
  assert.ok(pageText(tree).includes('你是法律审阅专家。'))
})

test('a failing edit read reports the problem and opens no dialog', async () => {
  const tree = await mount(createRemote({ read: new Error('host is restarting') }))
  await click(buttonByText(tree, hubZh.hubExpertsEdit))
  assert.equal(dialogs(tree).length, 0)
  assert.ok(pageText(tree).includes(`${hubZh.hubExpertsLoadFailed}: host is restarting`))
})

test('a new expert is sent with every field and re-read afterwards', async () => {
  const remote = createRemote()
  const tree = await mount(remote)
  await click(buttonByText(tree, hubZh.hubExpertsNew))
  assert.equal(dialogs(tree).length, 1)
  await type(tree, 'dsh-ct-hub-expert-id', 'copy-editor')
  await type(tree, 'dsh-ct-hub-expert-name', '文案编辑')
  await type(tree, 'dsh-ct-hub-expert-description', '改写文案')
  await type(tree, 'dsh-ct-hub-expert-base', 'standard')
  await type(tree, 'dsh-ct-hub-expert-prompt', '你是文案编辑。')
  await click(buttonByText(tree, hubZh.hubExpertsSave))

  const saved = remote.calls.find(call => call.op === 'save')
  assert.deepEqual(saved.request, {
    expert: { id: 'copy-editor', name: '文案编辑', description: '改写文案', base: 'standard', prompt: '你是文案编辑。' },
  })
  assert.equal(remote.calls.filter(call => call.op === 'overview').length, 2)
  assert.ok(pageText(tree).includes(hubZh.hubExpertsSaved))
})

for (const [status, label] of [['broken', 'Broken'], ['unregistered', 'Unregistered'], ['pending', 'Pending']]) {
  test(`a saved ${status} expert shows its actual registration status`, async () => {
    const remote = createRemote({ save: { expert: { ...EXPERT, status } } })
    const tree = await mount(remote)
    await click(buttonByText(tree, hubZh.hubExpertsNew))
    await click(buttonByText(tree, hubZh.hubExpertsSave))
    const toast = tree.root.findByProps({ className: 'dsh-ct-toast-text' })
    assert.ok(textOfNode(toast).includes(hubZh[`hubExpertsStatus${label}`]))
    assert.ok(!textOfNode(toast).includes(hubZh.hubExpertsSaved))
    assert.equal(dialogs(tree).length, 0)
  })
}

for (const label of [hubZh.hubExpertsDetail, hubZh.hubExpertsEdit]) test(`a closed ${label} read cannot replace a new draft`, async () => {
  let finish
  const remote = createRemote()
  remote.expertsRead = () => new Promise(resolve => { finish = resolve })
  const tree = await mount(remote)
  await click(buttonByText(tree, label))
  await click(buttons(tree).find(node => node.props['aria-label'] === hubZh.hubCloseDialog))
  await click(buttonByText(tree, hubZh.hubExpertsNew))
  await type(tree, 'dsh-ct-hub-expert-name', 'draft')
  await act(async () => { finish(envelope({ ...EXPERT, prompt: 'late content', kind: 'expert' })) })
  assert.equal(dialogs(tree).length, 1)
  assert.equal(tree.root.findByProps({ id: 'dsh-ct-hub-expert-name' }).props.value, 'draft')
})

for (const [op, open, submit] of [
  ['save', hubZh.hubExpertsNew, hubZh.hubExpertsSave],
  ['remove', hubZh.hubExpertsRemove, hubZh.hubExpertsRemoveConfirm],
]) test(`two clicks before the next render send one expert ${op}`, async () => {
  const remote = createRemote()
  const tree = await mount(remote)
  await click(buttonByText(tree, open))
  const { onClick } = buttonByText(tree, submit).props
  await act(async () => { onClick(); onClick() })
  assert.equal(remote.calls.filter(call => call.op === op).length, 1)
})

test('a cancelled confirmation stays invalid when the same expert is selected again', async () => {
  const remote = createRemote()
  const tree = await mount(remote)
  await click(buttonByText(tree, hubZh.hubExpertsRemove))
  const confirm = buttonByText(tree, hubZh.hubExpertsRemoveConfirm).props.onClick
  await click(buttonByText(tree, hubZh.hubExpertsCancel))
  await click(buttonByText(tree, hubZh.hubExpertsRemove))
  await act(async () => { confirm() })
  assert.equal(remote.calls.some(call => call.op === 'remove'), false)
  assert.equal(dialogs(tree).length, 1)
})

test('the identifier cannot change while editing an existing expert', async () => {
  const remote = createRemote({
    read: { kind: 'expert', id: 'legal-reviewer', name: '法律审阅', base: 'standard', prompt: '你是法律审阅专家。', presetId: EXPERT.presetId, status: 'registered' },
  })
  const tree = await mount(remote)
  await click(buttonByText(tree, hubZh.hubExpertsEdit))
  const idInput = tree.root.find(node => node.props.id === 'dsh-ct-hub-expert-id')
  assert.equal(idInput.props.disabled, true)
  assert.equal(idInput.props.value, 'legal-reviewer')
})

test('per-field errors from the Host appear under the fields', async () => {
  const invalid = new Error('The expert is not valid')
  invalid.code = 'chatToolbox/expert-invalid'
  invalid.details = { errors: { id: 'pattern', prompt: 'required' } }
  const tree = await mount(createRemote({ save: invalid }))
  await click(buttonByText(tree, hubZh.hubExpertsNew))
  await click(buttonByText(tree, hubZh.hubExpertsSave))
  const text = pageText(tree)
  assert.ok(text.includes(hubZh.hubExpertErrorIdPattern))
  assert.ok(text.includes(hubZh.hubExpertErrorPromptRequired))
})

test('an unknown base preset is reported in the form', async () => {
  const unknown = new Error('Unknown base preset: nope')
  unknown.code = 'chatToolbox/expert-base-unknown'
  const tree = await mount(createRemote({ save: unknown }))
  await click(buttonByText(tree, hubZh.hubExpertsNew))
  await click(buttonByText(tree, hubZh.hubExpertsSave))
  assert.ok(pageText(tree).includes(hubZh.hubExpertErrorBaseUnknown))
})

test('删除 asks in a dialog that can be cancelled before it removes anything', async () => {
  const remote = createRemote()
  const tree = await mount(remote)
  await click(buttonByText(tree, hubZh.hubExpertsRemove))
  assert.equal(remote.calls.filter(call => call.op === 'remove').length, 0)
  assert.ok(pageText(tree).includes(hubZh.hubExpertsRemoveTitle.replace('{name}', '法律审阅')))
  assert.ok(pageText(tree).includes(hubZh.hubExpertsRemoveMessage))

  await click(buttonByText(tree, hubZh.hubExpertsCancel))
  assert.equal(dialogs(tree).length, 0)
  assert.equal(remote.calls.filter(call => call.op === 'remove').length, 0)

  await click(buttonByText(tree, hubZh.hubExpertsRemove))
  await click(buttonByText(tree, hubZh.hubExpertsRemoveConfirm))
  assert.deepEqual(remote.calls.find(call => call.op === 'remove').request, { id: 'legal-reviewer' })
  assert.ok(pageText(tree).includes(hubZh.hubExpertsRemoved))
  assert.equal(dialogs(tree).length, 0)
})

test('a failing removal keeps the confirmation open and says why', async () => {
  const remote = createRemote()
  remote.expertsRemove = async () => failure('preset is in use')
  const tree = await mount(remote)
  await click(buttonByText(tree, hubZh.hubExpertsRemove))
  await click(buttonByText(tree, hubZh.hubExpertsRemoveConfirm))
  assert.equal(dialogs(tree).length, 1)
  assert.ok(pageText(tree).includes(`${hubZh.hubExpertsRemoveFailed}: preset is in use`))
})

test('a failing overview shows the error and no lists', async () => {
  const remote = createRemote()
  remote.expertsOverview = async () => { throw new Error('host is restarting') }
  const tree = await mount(remote)
  const text = pageText(tree)
  assert.ok(text.includes(hubZh.hubExpertsLoadFailed))
  assert.ok(text.includes('host is restarting'))
  assert.ok(!text.includes('法律审阅'))
})

test('an incomplete refresh leaves the last good catalog usable and a later refresh clears the error', async () => {
  const remote = createRemote()
  const tree = await mount(remote)
  const load = remote.expertsOverview
  for (const experts of [null, Array(1), [{ id: '' }]]) {
    remote.expertsOverview = async () => envelope({ ...OVERVIEW, experts })
    await click(buttonByText(tree, hubZh.hubRefresh))
    assert.ok(pageText(tree).includes(hubZh.hubExpertsLoadFailed))
    assert.ok(pageText(tree).includes(EXPERT.name))
  }
  remote.expertsOverview = load
  await click(buttonByText(tree, hubZh.hubRefresh))
  assert.ok(!pageText(tree).includes(hubZh.hubExpertsLoadFailed))
})

test('a profile without the preset registry explains that experts cannot be created', async () => {
  const tree = await mount(createRemote({
    overview: { available: false, reason: 'presets-missing', presets: [], experts: [{ ...EXPERT, status: 'unregistered' }] },
  }))
  assert.ok(pageText(tree).includes(hubZh.hubExpertsUnavailable))
  assert.equal(buttonByText(tree, hubZh.hubExpertsNew).props.disabled, true)
})

test('without a session starter 使用 reports the problem', async () => {
  const tree = await mount(createRemote(), undefined)
  const useButtons = buttons(tree).filter(node => textOfNode(node.props.children) === hubZh.hubExpertsUse)
  await click(useButtons[0])
  assert.ok(pageText(tree).includes(hubZh.hubExpertsStartFailed))
})

test('an empty list offers the same action as the toolbar', async () => {
  const tree = await mount(createRemote({ overview: { ...OVERVIEW, experts: [] } }))
  const newButtons = buttons(tree).filter(node => textOfNode(node.props.children) === hubZh.hubExpertsNew)
  assert.equal(newButtons.length, 2)
  await click(newButtons[1])
  assert.equal(dialogs(tree).length, 1)
})

test('the form counts characters against the limits the Host enforces', async () => {
  assert.deepEqual(EXPERT_FIELD_LIMITS, EXPERT_LIMITS)
  const tree = await mount(createRemote())
  await click(buttonByText(tree, hubZh.hubExpertsNew))
  const text = pageText(tree)
  assert.ok(text.includes('0 / 48') && text.includes('0 / 60') && text.includes('0 / 200') && text.includes('0 / 8000'))
  assert.equal(text.includes('undefined'), false, 'the base select has no limit to count')
  await type(tree, 'dsh-ct-hub-expert-name', '文案编辑')
  assert.ok(pageText(tree).includes('4 / 60'))
  await type(tree, 'dsh-ct-hub-expert-name', 'x'.repeat(61))
  assert.equal(tree.root.findAll(node => typeof node.props.className === 'string'
    && node.props.className.includes('dsh-ct-hub-count-over')).length, 1)
})

test('详情 shows what an expert builds on and how long its prompt is', async () => {
  const remote = createRemote({ read: request => ({ kind: 'expert', id: request.id, name: '法律审阅', base: 'standard', prompt: '你是法律审阅专家。', presetId: EXPERT.presetId, status: 'registered' }) })
  const tree = await mount(remote)
  const detailButtons = buttons(tree).filter(node => textOfNode(node.props.children) === hubZh.hubExpertsDetail)
  await click(detailButtons[0])
  const text = pageText(tree)
  assert.ok(text.includes(`${hubZh.hubExpertsBase}: ${hubZh.hubPresetStandardName}`))
  assert.ok(text.includes(hubZh.hubExpertsStatusRegistered))
  assert.ok(text.includes(hubZh.hubExpertsPromptLength.replace('{count}', '9')))
})

test('the detail dialog copies the document it shows', async () => {
  await withClipboard(async written => {
    const remote = createRemote({ read: { kind: 'preset', id: 'standard', content: '- id: persona' } })
    const tree = await mount(remote)
    const detailButtons = buttons(tree).filter(node => textOfNode(node.props.children) === hubZh.hubExpertsDetail)
    await click(detailButtons[1])
    await click(buttonByText(tree, hubZh.hubCopy))
    assert.deepEqual(written, ['- id: persona'])
    assert.ok(pageText(tree).includes(hubZh.hubCopied))
  })
})

test('a search with no match says so and can be cleared', async () => {
  const tree = await mount(createRemote())
  const search = tree.root.find(node => node.props.type === 'search')
  await act(async () => { search.props.onChange({ target: { value: 'zzz' } }) })
  await flush()
  const text = pageText(tree)
  assert.ok(text.includes(hubZh.hubExpertsNoMatch))
  assert.equal(text.includes(hubZh.hubExpertsEmptyMine), false)
  await click(buttonByText(tree, hubZh.hubSearchClear))
  assert.ok(pageText(tree).includes('法律审阅'))
})

test('the first read shows placeholders until the list arrives', async () => {
  const remote = createRemote()
  remote.expertsOverview = () => new Promise(() => {})
  const tree = await mount(remote)
  const text = pageText(tree)
  assert.ok(text.includes(hubZh.hubLoading))
  assert.ok(text.includes(hubZh.hubRefreshing))
  assert.equal(tree.root.findAll(node => typeof node.props.className === 'string'
    && node.props.className.split(' ').includes('dsh-ct-skeleton')).length, 6)
})
