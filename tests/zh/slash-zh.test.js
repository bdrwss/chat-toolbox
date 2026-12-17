import test from 'node:test'
import assert from 'node:assert/strict'
import {
  SLASH_ZH_DEFAULTS,
  classifySpans,
  translateDescription,
  mergeSlashDict,
  mountSlashZhGuard,
  getSlashLive,
  setSlashLive,
  isBuiltinCommand,
  isUntranslatedRow,
} from '../../src/client.js'

const span = (text, extra = {}) => ({ text, hasSvg: false, hasKbd: false, ...extra })

test('isUntranslatedRow flags the /timeline row before translation and clears it after', () => {
  const row = { source: 'command', name: 'timeline', description: 'Open Timeline or import a task-tree checkpoint' }
  assert.equal(isUntranslatedRow(row, {}), true, 'English /timeline counts as untranslated')
  assert.equal(isUntranslatedRow(row, { 'command:timeline': '打开时间线或导入任务树检查点' }), false,
    'a saved command:timeline entry removes it from the untranslated count')
  assert.equal(isUntranslatedRow(row, { timeline: '打开时间线' }), false, 'bare-name fallback also clears it')
})

test('isUntranslatedRow ignores localized, built-in, empty and non-ASCII rows', () => {
  assert.equal(isUntranslatedRow({ source: 'command', name: 'compact', description: 'Summarize' }, {}), false,
    'Host-localized built-in command is never pending')
  assert.equal(isUntranslatedRow({ source: 'skill', name: 'x', description: '创建文档' }, {}), false,
    'already-Chinese description is not pending')
  assert.equal(isUntranslatedRow({ source: 'skill', name: 'y', description: '仅用户 · 创建文档' }, {}), false,
    'localized marker plus Chinese body is not pending')
  assert.equal(isUntranslatedRow({ source: 'command', name: 'z', description: '' }, {}), false,
    'empty description has nothing to translate')
  assert.equal(isUntranslatedRow({ source: 'command', name: 'mycmd', description: 'Does something useful.' }, {}), true,
    'a normal English command stays pending')
})
test('classifySpans reads skill rows as [name, description]', () => {
  assert.deepEqual(
    classifySpans([span('office'), span('Create or edit Office files.')], 'skill'),
    { name: 'office', descriptionIndex: 1 },
  )
})

test('classifySpans skips icon and drill-trailing spans', () => {
  assert.deepEqual(
    classifySpans([span('', { hasSvg: true }), span('office'), span('Create or edit Office files.')], 'skill'),
    { name: 'office', descriptionIndex: 1 },
  )
  assert.deepEqual(
    classifySpans([span('compact'), span('Summarize the conversation.'), span('Tab', { hasKbd: true })], 'command'),
    { name: 'compact', descriptionIndex: 1 },
  )
})

test('classifySpans uses the alias as the lookup name on labeled command rows', () => {
  assert.deepEqual(
    classifySpans([span('压缩上下文'), span('compact'), span('Summarize the conversation.')], 'command'),
    { name: 'compact', descriptionIndex: 2 },
  )
})

test('classifySpans protects contributions that have a label but no description', () => {
  // CJK label + bare-token alias: nothing to translate.
  assert.deepEqual(
    classifySpans([span('文件'), span('file')], 'command'),
    { name: 'file', descriptionIndex: -1 },
  )
  // Single-word English label + bare-token alias: still an alias, not a description.
  assert.deepEqual(
    classifySpans([span('Files'), span('file')], 'command'),
    { name: 'file', descriptionIndex: -1 },
  )
})

test('classifySpans reads unlabeled command rows as [name, description]', () => {
  assert.deepEqual(
    classifySpans([span('mycmd'), span('Does something useful.')], 'command'),
    { name: 'mycmd', descriptionIndex: 1 },
  )
})

test('classifySpans uses the dictionary to disambiguate single-token descriptions', () => {
  const spans = [span('mycmd'), span('Experimental')]
  // Without a dictionary the token-like second span is treated as an alias (safe).
  assert.deepEqual(classifySpans(spans, 'command'), { name: 'Experimental', descriptionIndex: -1 })
  // With the first span a known name, the row is [name, description] even if the
  // description is a single token.
  assert.deepEqual(
    classifySpans(spans, 'command', { 'command:mycmd': '实验性' }),
    { name: 'mycmd', descriptionIndex: 1 },
  )
})

test('classifySpans handles name-only rows, empty rows, and the case-insensitive alias guard', () => {
  assert.deepEqual(classifySpans([span('office')], 'skill'), { name: 'office', descriptionIndex: -1 })
  assert.equal(classifySpans([], 'skill'), null)
  assert.deepEqual(
    classifySpans([span('office'), span('Office')], 'skill'),
    { name: 'office', descriptionIndex: -1 },
  )
})

test('translateDescription resolves source:name first and bare name as fallback', () => {
  const dict = { 'skill:office': '源优先', office: '裸名兜底' }
  assert.equal(translateDescription('skill', 'office', 'Create or edit Office files.', dict), '源优先')
  assert.equal(translateDescription('skill', 'office', 'Create or edit Office files.', { office: '裸名兜底' }), '裸名兜底')
})

test('translateDescription keeps the user-only marker prefix on skill rows', () => {
  const dict = { 'skill:dsh-doc': '需要 DSH 本身的事实时使用。' }
  assert.equal(
    translateDescription('skill', 'dsh-doc', '仅用户 · Use when a task needs facts about DSH.', dict),
    '仅用户 · 需要 DSH 本身的事实时使用。',
  )
  // Command rows never carry the marker; the entry replaces the whole text.
  assert.equal(
    translateDescription('command', 'x', 'a · b', { 'command:x': '中文' }),
    '中文',
  )
})

test('translateDescription falls back to null on misses and stays idempotent', () => {
  const dict = { 'skill:office': '创建或编辑 Office 文件。' }
  assert.equal(translateDescription('skill', 'unknown', 'Some description.', dict), null)
  assert.equal(translateDescription('skill', 'office', 'Some description.', {}), null)
  assert.equal(translateDescription('skill', 'office', '创建或编辑 Office 文件。', dict), null)
  assert.equal(translateDescription('skill', 'office', 'Some description.', { 'skill:office': '' }), null)
  assert.equal(translateDescription('skill', 'office', 'Some description.', { 'skill:office': 42 }), null)
  assert.equal(translateDescription('skill', '', 'Some description.', dict), null)
})

test('mergeSlashDict layers string overrides over the defaults without mutating them', () => {
  const merged = mergeSlashDict({ 'skill:office': '自定义', 'command:x': 'X 说明', bad: 42, '': 'empty key', empty: '' })
  assert.equal(merged['skill:office'], '自定义')
  assert.equal(merged['command:x'], 'X 说明')
  assert.equal(merged.bad, undefined)
  assert.equal(merged[''], undefined)
  assert.equal(merged.empty, undefined)
  assert.equal(merged['skill:find-skills'], SLASH_ZH_DEFAULTS['skill:find-skills'])
  assert.equal(SLASH_ZH_DEFAULTS['skill:office'], '创建或编辑 Office 文件；检查 Office 文件与 PDF；渲染、转换或重算前加载。')
  assert.deepEqual(mergeSlashDict(null), { ...SLASH_ZH_DEFAULTS })
})

test('the built-in dictionary covers the shipped skill catalog with Chinese display text', () => {
  const entries = Object.entries(SLASH_ZH_DEFAULTS)
  assert.ok(entries.length >= 25)
  // Skills the scan used to miss now ship with display text, so they never render English.
  for (const name of ['find-skills', 'firecrawl-build']) {
    assert.equal(typeof SLASH_ZH_DEFAULTS[`skill:${name}`], 'string', `${name} needs a built-in entry`)
  }
  for (const [key, value] of entries) {
    assert.ok(key.startsWith('skill:'), `unexpected key ${key}`)
    assert.equal(typeof value, 'string')
    assert.ok(value.length > 0)
    assert.ok(/[\u4e00-\u9fff]/.test(value), `entry ${key} should be Chinese`)
  }
})

/* ------------------------------------------------------------------ */
/* DOM guard tests with the same fake document/MutationObserver style */
/* as tests/client-ui.test.js.                                        */
/* ------------------------------------------------------------------ */

function fakeSpan(text, { svg = false, kbd = false } = {}) {
  const el = {
    tagName: 'SPAN',
    nodeType: 1,
    isConnected: true,
    writes: 0,
    menu: null,
    querySelector(sel) { return (sel === 'svg' && svg) || (sel === 'kbd' && kbd) ? {} : null },
    closest(sel) { return sel === '[data-trigger-menu]' ? el.menu : null },
  }
  let value = text
  Object.defineProperty(el, 'textContent', {
    get() { return value },
    set(next) { value = next; el.writes += 1 },
  })
  return el
}

function fakeRow(id, spans) { return { id, children: spans } }

function fakeMenu(rows) {
  const menu = { querySelectorAll(sel) { return sel === 'button[role="option"]' ? rows : [] } }
  for (const row of rows) for (const child of row.children) child.menu = menu
  return menu
}

function installDom(menus) {
  const prevDocument = globalThis.document
  const prevObserver = globalThis.MutationObserver
  let callback = null
  let observeArgs = null
  let disconnected = false
  globalThis.document = {
    body: { querySelectorAll(sel) { return sel === '[data-trigger-menu]' ? menus : [] } },
  }
  globalThis.MutationObserver = class {
    constructor(cb) { callback = cb }
    observe(target, config) { observeArgs = { target, config } }
    disconnect() { disconnected = true }
  }
  return {
    fire(records) { callback(records) },
    get observeArgs() { return observeArgs },
    get disconnected() { return disconnected },
    restore() {
      if (prevDocument === undefined) delete globalThis.document
      else globalThis.document = prevDocument
      if (prevObserver === undefined) delete globalThis.MutationObserver
      else globalThis.MutationObserver = prevObserver
    },
  }
}

const tick = () => new Promise(resolve => setTimeout(resolve, 5))

test('mountSlashZhGuard swaps skill descriptions, keeps names, and restores on dispose', async () => {
  const original = 'Create or edit Office files; inspect Office files and PDFs.'
  const name = fakeSpan('office')
  const desc = fakeSpan(original)
  const menu = fakeMenu([fakeRow('dsh-slash-option-skill-0', [name, desc])])
  const dom = installDom([menu])
  try {
    const dispose = mountSlashZhGuard(() => ({ enabled: true, dict: mergeSlashDict({}) }))
    assert.equal(desc.textContent, SLASH_ZH_DEFAULTS['skill:office'])
    assert.equal(name.textContent, 'office', 'the name span is never touched')
    assert.equal(desc.writes, 1)
    assert.deepEqual(dom.observeArgs.config, { childList: true, subtree: true, characterData: true })

    // Idempotent: another observer pass writes nothing.
    dom.fire([{ target: desc, addedNodes: [] }])
    await tick()
    assert.equal(desc.writes, 1)

    // A host re-render resets the text (characterData record targets a text node);
    // the guard re-applies the translation.
    desc.textContent = original
    dom.fire([{ target: { nodeType: 3, parentElement: desc }, addedNodes: [] }])
    await tick()
    assert.equal(desc.textContent, SLASH_ZH_DEFAULTS['skill:office'])

    dispose()
    assert.equal(dom.disconnected, true)
    assert.equal(desc.textContent, original, 'dispose restores the original text')
  } finally {
    dom.restore()
  }
})

test('mountSlashZhGuard handles command rows, aliases, user-only markers, and other sources', () => {
  const label = fakeSpan('我的命令')
  const alias = fakeSpan('mycmd')
  const commandDesc = fakeSpan('Does something useful.')
  const commandRow = fakeRow('dsh-slash-option-command-0', [label, alias, commandDesc])

  const contributionLabel = fakeSpan('文件')
  const contributionAlias = fakeSpan('file')
  const contributionRow = fakeRow('dsh-slash-option-command-1', [contributionLabel, contributionAlias])

  const skillName = fakeSpan('find-skills')
  const skillDesc = fakeSpan('仅用户 · Helps users discover and install agent skills')
  const skillRow = fakeRow('dsh-slash-option-skill-0', [skillName, skillDesc])

  const fileName = fakeSpan('src')
  const fileDesc = fakeSpan('A directory.')
  const fileRow = fakeRow('dsh-slash-option-file-0', [fileName, fileDesc])

  const menu = fakeMenu([commandRow, contributionRow, skillRow, fileRow])
  const dom = installDom([menu])
  try {
    const dict = mergeSlashDict({ 'command:mycmd': '做点有用的事。' })
    const dispose = mountSlashZhGuard(() => ({ enabled: true, dict }))
    assert.equal(commandDesc.textContent, '做点有用的事。')
    assert.equal(alias.textContent, 'mycmd', 'the alias stays verbatim')
    assert.equal(label.textContent, '我的命令', 'the localized label stays untouched')
    assert.equal(contributionAlias.textContent, 'file', 'an alias without description is never touched')
    assert.equal(contributionLabel.textContent, '文件')
    assert.equal(skillDesc.textContent, `仅用户 · ${SLASH_ZH_DEFAULTS['skill:find-skills']}`)
    assert.equal(fileDesc.textContent, 'A directory.', '@ reference sources are out of scope')
    dispose()
    assert.equal(commandDesc.textContent, 'Does something useful.')
    assert.equal(skillDesc.textContent, '仅用户 · Helps users discover and install agent skills')
  } finally {
    dom.restore()
  }
})

test('the shared live toggle flips a mounted guard immediately (off restores, on re-applies)', () => {
  const original = 'Create or edit Office files; inspect Office files and PDFs.'
  const desc = fakeSpan(original)
  const menu = fakeMenu([fakeRow('dsh-slash-option-skill-0', [fakeSpan('office'), desc])])
  const dom = installDom([menu])
  try {
    setSlashLive(true, mergeSlashDict({}))
    const dispose = mountSlashZhGuard() // default getState = shared live toggle
    assert.equal(desc.textContent, SLASH_ZH_DEFAULTS['skill:office'])

    setSlashLive(false) // off: restore at once, no mutation needed
    assert.equal(desc.textContent, original)
    assert.equal(getSlashLive().enabled, false)

    setSlashLive(true) // on: re-apply at once
    assert.equal(desc.textContent, SLASH_ZH_DEFAULTS['skill:office'])

    dispose()
    assert.equal(desc.textContent, original)
  } finally {
    setSlashLive(true, mergeSlashDict({}))
    dom.restore()
  }
})

test('slash observer ignores streaming text but finds a menu mounted in a new subtree', async () => {
  const desc = fakeSpan('Description')
  const menus = []
  const dom = installDom(menus)
  const dispose = mountSlashZhGuard(() => ({ enabled: true, dict: { skill: '译文' } }))
  try {
    const chat = { nodeType: 1, querySelector: () => assert.fail('unexpected descendant search') }
    dom.fire([{ target: { nodeType: 3, parentElement: chat } }])
    menus.push(fakeMenu([fakeRow('dsh-slash-option-skill-0', [fakeSpan('skill'), desc])]))
    const wrapper = { nodeType: 1, querySelector: () => menus[0] }
    dom.fire([{ target: chat, addedNodes: [wrapper] }])
    await tick()
    assert.equal(desc.textContent, '译文')
    menus.length = 0
    dom.fire([{ target: chat, removedNodes: [{ nodeType: 1, matches: () => true }] }])
    await tick()
    assert.equal(desc.textContent, 'Description')
  } finally { dispose(); dom.restore() }
})

test('slash updates follow recycled rows, removed entries and newer Host text', () => {
  const name = fakeSpan('first'), desc = fakeSpan('Original')
  const dom = installDom([fakeMenu([fakeRow('dsh-slash-option-skill-0', [name, desc])])])
  const dict = { first: '第一项', second: '第二项' }
  setSlashLive(true, dict)
  const dispose = mountSlashZhGuard()
  try {
    assert.equal(desc.textContent, '第一项')
    name.textContent = 'second'
    desc.textContent = 'New description'
    setSlashLive(true, dict)
    assert.equal(desc.textContent, '第二项')
    setSlashLive(true, {})
    assert.equal(desc.textContent, 'New description')
    setSlashLive(true, dict)
    desc.textContent = 'Host just changed this'
    setSlashLive(false)
    assert.equal(desc.textContent, 'Host just changed this')
    setSlashLive(true)
    dispose()
    assert.equal(desc.textContent, 'Host just changed this')
  } finally { dispose(); dom.restore(); setSlashLive(true, mergeSlashDict({})) }
})

test('a middle dot inside a slash translation stays intact across refreshes', () => {
  const desc = fakeSpan('Original')
  const dom = installDom([fakeMenu([fakeRow('dsh-slash-option-skill-0', [fakeSpan('custom'), desc])])])
  setSlashLive(true, { custom: '工作 · 总结' })
  const dispose = mountSlashZhGuard()
  try {
    setSlashLive(true)
    assert.equal(desc.textContent, '工作 · 总结')
    assert.equal(desc.writes, 1)
  } finally { dispose(); dom.restore(); setSlashLive(true, mergeSlashDict({})) }
})

test('built-in command rows keep their host-localized copy and are flagged as built-in', () => {
  assert.equal(isBuiltinCommand('compact'), true)
  assert.equal(isBuiltinCommand('bots'), false)
  const hostCopy = '压缩以上对话内容'
  const desc = fakeSpan(hostCopy)
  const menu = fakeMenu([fakeRow('dsh-slash-option-command-0', [fakeSpan('压缩'), fakeSpan('compact'), desc])])
  const dom = installDom([menu])
  try {
    setSlashLive(true, mergeSlashDict({ 'command:compact': '机器译文' }))
    const dispose = mountSlashZhGuard()
    assert.equal(desc.textContent, hostCopy, 'built-in host copy is never overwritten by MT')
    dispose()
  } finally {
    dom.restore()
    setSlashLive(true, mergeSlashDict({}))
  }
})

test('two mounted guards both stay live: disposing one keeps the other refreshing', () => {
  const original = 'Create or edit Office files; inspect Office files and PDFs.'
  // Two independent menus, one per guard, so each guard owns its own rows.
  const descA = fakeSpan(original)
  const descB = fakeSpan(original)
  const rowsA = [fakeRow('dsh-slash-option-skill-0', [fakeSpan('office'), descA])]
  const rowsB = [fakeRow('dsh-slash-option-skill-0', [fakeSpan('office'), descB])]
  const menuA = fakeMenu(rowsA)
  const menuB = fakeMenu(rowsB)

  const prevDocument = globalThis.document
  const prevObserver = globalThis.MutationObserver
  const menus = [menuA, menuB]
  globalThis.document = {
    body: { querySelectorAll(sel) { return sel === '[data-trigger-menu]' ? menus.slice(0, active) : [] } },
  }
  globalThis.MutationObserver = class {
    observe() {}
    disconnect() {}
  }
  let active = 1
  try {
    setSlashLive(true, mergeSlashDict({}))
    const disposeA = mountSlashZhGuard() // guard A: only menu A exists
    assert.equal(descA.textContent, SLASH_ZH_DEFAULTS['skill:office'])

    active = 2
    const disposeB = mountSlashZhGuard() // guard B: both menus now exist
    assert.equal(descB.textContent, SLASH_ZH_DEFAULTS['skill:office'])

    // Dispose B: A must keep working. With a single-slot hook, B's dispose would
    // clear the slot and A would silently stop re-applying on toggle changes.
    disposeB()
    descA.textContent = original
    setSlashLive(false)
    setSlashLive(true)
    assert.equal(descA.textContent, SLASH_ZH_DEFAULTS['skill:office'], 'guard A still refreshes after B disposed')

    disposeA()
    assert.equal(descA.textContent, original)
  } finally {
    if (prevDocument === undefined) delete globalThis.document
    else globalThis.document = prevDocument
    if (prevObserver === undefined) delete globalThis.MutationObserver
    else globalThis.MutationObserver = prevObserver
    setSlashLive(true, mergeSlashDict({}))
  }
})

test('mountSlashZhGuard writes nothing while disabled and is a no-op without a DOM', () => {
  const desc = fakeSpan('Create or edit Office files.')
  const menu = fakeMenu([fakeRow('dsh-slash-option-skill-0', [fakeSpan('office'), desc])])
  const dom = installDom([menu])
  try {
    const dispose = mountSlashZhGuard(() => ({ enabled: false, dict: mergeSlashDict({}) }))
    assert.equal(desc.writes, 0)
    dispose()
  } finally {
    dom.restore()
  }

  const prevDocument = globalThis.document
  delete globalThis.document
  try {
    const dispose = mountSlashZhGuard(() => ({ enabled: true, dict: {} }))
    assert.equal(typeof dispose, 'function')
    dispose()
  } finally {
    if (prevDocument !== undefined) globalThis.document = prevDocument
  }
})