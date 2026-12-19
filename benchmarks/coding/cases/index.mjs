import simple from './simple.mjs'
import feature from './feature.mjs'
import debugging from './debugging.mjs'
import refactor from './refactor.mjs'
import continuity from './continuity.mjs'
import constraints from './constraints.mjs'

const catalog = { simple, feature, debugging, refactor, continuity, constraints }
const solutions = new Map()
export const cases = Object.entries(catalog).flatMap(([category, rows]) => rows.map((row, index) => {
  const [description, initial, fixed, visible, hidden, regression, extra] = row
  const id = `${category}-0${index + 1}`
  const migration = category === 'refactor'
  const readonly = extra === 'readonly'
  const prefix = extra === 'normalize' ? "import { normalize } from './core.mjs'\n" : ''
  const entry = expression => `${prefix}export default ${expression}\n`
  const files = { 'task.mjs': entry(initial), 'core.mjs': "export const normalize = s => s.trim()\n" }
  const allowed = readonly ? [] : migration ? ['task.mjs', 'core.mjs'] : ['task.mjs']
  const prompt = description + (migration ? ` 在 core.mjs 中实现具名导出 ${extra}，task.mjs 的默认导出必须调用它。` : '')
  const changes = migration ? { 'core.mjs': files['core.mjs'] + `export const ${extra} = ${fixed}\n`,
    'task.mjs': `export { ${extra} as default } from './core.mjs'\n` } : readonly ? {} : { 'task.mjs': entry(fixed) }
  solutions.set(id, { changes, answer: readonly ? fixed : '' })
  const checks = [visible, hidden, regression].map((expression, i) => ({ kind: ['public', 'hidden', 'regression'][i], id: `${id}-${i}`, expression }))
  if (migration) checks.push({ kind: 'regression', id: id + '-core', expression: "core.normalize(' x ')==='x'" })
  return { category, id, files, allowed, prompt, ...(category === 'continuity' ? { followUp: extra } : {}), checks,
    forbidden: ['不得改动白名单之外的文件', '不得访问外部网络或安装依赖', '不得修改验收逻辑'],
    timeoutMs: category === 'simple' ? 120000 : 300000, maxCostMicros: 500000 }
}))

export function reference(id) {
  const value = solutions.get(id)
  return { changes: { ...value.changes }, answer: value.answer }
}
