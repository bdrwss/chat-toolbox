import assert from 'node:assert/strict'
import test from 'node:test'
import { createEnhancedSnapshot, createEnhancementRun, matchesEnhancementRun } from '../../src/enhancer/workflow.js'
import { createPromptDiff, mergePromptDiff } from '../../src/enhancer/client/composer/diff.js'

function input(draft, overrides) {
  return { draft, occurrences: [], draftRev: 3, phase: 'plain', ...overrides }
}

function changes(diff) {
  return diff.rows.flatMap((row, index) => row.changed ? [index] : [])
}

test('mixed choices preserve CRLF, indentation, unchanged anchors and trailing whitespace', () => {
  const run = createEnhancementRun(input('原始一\r\n\r\n同一句\r\n  原始二  \r\n'))
  const text = '改写一\r\n\r\n同一句\r\n  改写二  \r\n'
  const diff = createPromptDiff(run, text)
  const [first, second] = changes(diff)
  assert.equal(changes(diff).length, 2)
  assert.equal(mergePromptDiff(diff, new Map()), run.prompt)
  assert.equal(mergePromptDiff(diff, new Map([[first, true], [second, false]])), '改写一\r\n\r\n同一句\r\n  原始二  \r\n')
  assert.equal(mergePromptDiff(diff, new Map([[second, true]])), '原始一\r\n\r\n同一句\r\n  改写二  \r\n')
})

test('insertions and deletions are separate choices and never steal a neighboring separator', () => {
  const run = createEnhancementRun(input('keep\r\nremove\r\nend'))
  const diff = createPromptDiff(run, 'intro\r\nkeep\r\nend\r\nnew')
  const [intro, remove, last] = changes(diff)
  assert.equal(changes(diff).length, 3)
  assert.equal(mergePromptDiff(diff, new Map([[intro, true], [remove, true]])), 'intro\r\nkeep\r\nend')
  assert.equal(mergePromptDiff(diff, new Map([[remove, false], [last, true]])), 'keep\r\nremove\r\nend\r\nnew')
})

test('partial selections preserve claimed commands and ordered chips even across paragraphs', () => {
  const draft = '/goal 甲\n@one 原文\n@two 乙'
  const occurrences = ['@one', '@two'].map(clipboardText => ({
    source: 'file', ref: clipboardText, label: clipboardText, clipboardText, offset: draft.indexOf(clipboardText),
  }))
  const original = input(draft, { phase: 'claimed', claim: { name: 'goal', token: '/goal ' }, occurrences })
  const run = createEnhancementRun(original)
  const diff = createPromptDiff(run, '新甲\n{{DSH_REF_1}} 新文\n{{DSH_REF_2}} 新乙')
  const [first, second, third] = changes(diff)
  assert.deepEqual(diff.rows.filter(row => row.fixed).map(row => row.fixed), ['/goal ', '@one', '@two'])
  const merged = mergePromptDiff(diff, new Map([[first, true], [second, false], [third, true]]))
  const snapshot = createEnhancedSnapshot(run, merged)
  assert.equal(snapshot.text, '/goal 新甲\n@one 原文\n@two 新乙')
  for (const ref of snapshot.references) assert.equal(snapshot.text.slice(ref.offset, ref.offset + ref.length), ref.clipboardText)
  for (const broken of ['no chips', '/goal {{DSH_REF_1}} {{DSH_REF_2}} new', '{{DSH_REF_2}} swapped {{DSH_REF_1}}']) {
    assert.equal(createPromptDiff(run, broken), null)
  }
  assert.equal(matchesEnhancementRun(run, { ...original, occurrences: [{ ...occurrences[0], ref: 'other' }, occurrences[1]] }), false)
  assert.equal(matchesEnhancementRun(run, { ...original, attachmentIds: ['new-file'] }), false)
  assert.equal(matchesEnhancementRun(run, { ...original, claim: undefined }), false)
  assert.equal(createPromptDiff(createEnhancementRun(input('ordinary prose')), '/rewrite invented'), null)
})

test('accepting all changes or none exactly reproduces both drafts, including long and repeated lists', () => {
  const samples = ['a', 'b\na', 'a\nb', 'a\r\nb\r\n', 'a\nb\na', '\n\na', '😃\r\n a \n\nend', 'a\n'.repeat(501)]
  for (const original of samples) {
    for (const target of samples) {
      const diff = createPromptDiff(createEnhancementRun(input(original)), target)
      assert.ok(diff.rows.length <= 480)
      assert.equal(mergePromptDiff(diff, new Map()), original)
      assert.equal(mergePromptDiff(diff, new Map(changes(diff).map(index => [index, true]))), target)
    }
  }
})
