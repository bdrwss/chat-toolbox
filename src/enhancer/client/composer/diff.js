import { createEnhancedSnapshot } from '../../workflow.js'

// A long generated list must not turn into an unbounded quadratic comparison
// or thousands of focus targets. Group adjacent lines only for very long gaps.
const MAX_LINES = 240

function lines(text, groupSize) {
  if (!text) return []
  const parts = text.split(/(\r\n|\r|\n)/u)
  const result = []
  for (let i = 0; i < parts.length; i += groupSize * 2) {
    const end = i + groupSize * 2 - 1
    result.push({ text: parts.slice(i, end).join(''), before: parts[i - 1] ?? '', after: parts[end] ?? '' })
  }
  return result
}

/** Align unchanged lines, then pair replacements between successive anchors. */
function alignGap(before, after, rows) {
  const lineCount = text => (text.match(/\r\n|\r|\n/gu)?.length ?? 0) + 1
  const size = Math.ceil(Math.max(lineCount(before), lineCount(after)) / MAX_LINES)
  const left = lines(before, size)
  const right = lines(after, size)
  const table = Array.from({ length: left.length + 1 }, () => new Uint16Array(right.length + 1))
  for (let i = left.length - 1; i >= 0; i--) {
    for (let j = right.length - 1; j >= 0; j--) {
      table[i][j] = left[i].text === right[j].text
        ? 1 + table[i + 1][j + 1]
        : Math.max(table[i + 1][j], table[i][j + 1])
    }
  }
  let i = 0, j = 0
  const add = (original, enhanced) => {
    // Inserting a first or last paragraph also moves its line separator.
    // Carry that separator with the selected text instead of adding a blank row.
    const changed = original?.text !== enhanced?.text
      || Boolean(original?.before && enhanced?.before && original.before !== enhanced.before)
    rows.push({ original, enhanced, changed })
  }
  while (i < left.length || j < right.length) {
    let start = i, next = j
    while (i < left.length && j < right.length && left[i].text !== right[j].text) {
      if (table[i + 1][j] >= table[i][j + 1]) i++
      else j++
    }
    if (i === left.length || j === right.length) {
      i = left.length
      j = right.length
    }
    while (start < i || next < j) add(start < i ? left[start++] : undefined, next < j ? right[next++] : undefined)
    if (i < left.length && j < right.length) add(left[i++], right[j++])
  }
}

/** Every reference is an immutable anchor. Never expose marker syntax as draft text. */
export function createPromptDiff(run, text) {
  const target = createEnhancedSnapshot(run, text)
  if (target === null) return null
  const rows = []
  if (run.command) rows.push({ fixed: run.command.token, marker: '' })
  let left = run.argumentStart, right = run.argumentStart
  for (const [index, ref] of run.references.entries()) {
    const other = target.references[index]
    alignGap(run.original.text.slice(left, ref.offset), target.text.slice(right, other.offset), rows)
    rows.push({ fixed: ref.clipboardText, marker: ref.marker })
    left = ref.offset + ref.length
    right = other.offset + other.length
  }
  alignGap(run.original.text.slice(left), target.text.slice(right), rows)
  return { rows, text, run }
}

/** A choice is scoped to this review. Unreviewed or rejected changes keep the original. */
export function mergePromptDiff(diff, choices) {
  let text = ''
  let previous
  for (const [index, row] of diff.rows.entries()) {
    if (row.fixed !== undefined) {
      text += row.marker
      previous = undefined
      continue
    }
    const line = choices.get(index) === true ? row.enhanced : row.original
    if (line === undefined) continue
    if (previous) text += line.before || row.enhanced?.before || previous.after || '\n'
    text += line.text
    previous = line
  }
  return text
}
