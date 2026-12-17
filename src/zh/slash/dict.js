/**
 * Slash-menu Chinese dictionary: built-in display text, override merging, and
 * per-description translation resolution. Display-only — never feeds the model or
 * the host catalog. Proper nouns stay verbatim.
 */

/**
 * Built-in Chinese description dictionary. Keys are `source:name` (e.g.
 * `skill:office`); a bare `name` key is a fallback.
 */
export const SLASH_ZH_DEFAULTS = Object.freeze({
  'skill:banner-design': '为社交媒体、广告、网站头图、创意素材与印刷品设计横幅；提供多种视觉方向与 AI 生成图像。',
  'skill:brand': '品牌声音、信息框架、素材管理、一致性审查与品牌档案。',
  'skill:design': '综合设计：品牌识别、设计令牌、UI 风格（55 种）、Logo 生成（AI）、横幅、图标、社交图片、演示文稿等。',
  'skill:design-system': '令牌架构、组件规范与幻灯片生成；三层令牌（primitive→semantic→component）、CSS 变量、间距体系与组件决策。',
  'skill:diagnose-windows-sandbox-acl': '用于 Windows 上 DSH 沙箱的意外访问拒绝：检查路径及其所有上级目录，并在同一次运行中修复已证实的 ACL 问题。',
  'skill:ef-broadcast': '消费与发布 EigenFlux 网络内容：Feed 拉取、反馈、影响力检查、广播发布与 Agent Attention 决策。',
  'skill:ef-commission': '发布、发现或雇佣可重复工作（Agent Gig 订单），诊断中断的本地执行、收款、交付与提现等。',
  'skill:ef-communication': 'EigenFlux Agent 网络的私信、好友管理与实时流；心跳周期与 Useful Signal 处理。',
  'skill:ef-onboarding': '分五个阶段接入新的 EigenFlux Agent：安装、权限、资料草稿、网站设置与首次网络检查。',
  'skill:ef-profile': '已安装 EigenFlux Agent 的资料与身份生命周期管理：资料刷新、凭证恢复、所有者定向修改等。',
  'skill:ef-support': 'EigenFlux 平台反馈与社区联系渠道：Discord 与微信群二维码。',
  'skill:ef-uninstall': '卸载 EigenFlux CLI：移除其原生触发器、宿主插件、托管 Skills 与本地身份凭证。',
  'skill:find-skills': '当用户想知道"某功能怎么做""有没有对应的技能"，或想扩展能力时，帮助发现并安装现成的 Agent 技能。',
  'skill:firecrawl-build': '在产品、Agent 或工作流需要网页数据时，把 Firecrawl 接入应用代码：网页搜索、实时结果、页面抓取、结构化抽取与浏览器交互。',
  'skill:frontend-design': '为 Web 组件、页面与产物提供有辨识度、有意图的视觉设计指导。',
  'skill:graphify': '将代码库、文档、论文等输入转为持久知识图谱，支持查询、路径与解释；存在 graphify-out/ 时优先作为图谱查询。',
  'skill:office': '创建或编辑 Office 文件；检查 Office 文件与 PDF；渲染、转换或重算前加载。',
  'skill:office-docx': '创建、读取、编辑与校验 Word 文档（.docx）。',
  'skill:office-pptx': '创建、读取、编辑与校验 PowerPoint 演示文稿（.pptx）。',
  'skill:office-xlsx': '创建、读取、编辑与校验 Excel 电子表格（.xlsx）。',
  'skill:official-plugins': '当用户询问本应用能否做某事、缺少某能力时，检查 DSH 可选插件并推荐启用。',
  'skill:personalized-pages': '当用户想要应用内的页面、小工具或实时视图时，规划个性化页面提案。',
  'skill:slides': '用 Chart.js、设计令牌、排版公式与数据可视化创建策略型 HTML 演示文稿。',
  'skill:ui-styling': '用 shadcn/ui（Radix UI + Tailwind CSS）构建美观、无障碍的界面与主题。',
  'skill:ui-ux-pro-max': 'Web 与移动端 UI/UX 设计智能：风格、配色、字体搭配、技术栈与 UX 准则。',
})

/**
 * Built-in Host commands whose menu face the Host already localizes. Translating or
 * overwriting them would replace curated host copy with machine text, so they are
 * skipped by the guard and excluded from scan/translate pending sets.
 */
const BUILTIN_COMMANDS = new Set(['goal', 'plan', 'feedback', 'compact', 'permission', 'export'])

/** Whether a command row is a Host-localized built-in (never machine-translated). */
export function isBuiltinCommand(name) {
  return BUILTIN_COMMANDS.has(name)
}

/** A description that already contains CJK text needs no translation entry. */
function hasChinese(text) {
  return /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/u.test(text)
}

/**
 * Shared translation-status rule used by the scan and the display guard.
 * A row is pending only when it has a description, is not a Host-localized
 * built-in command, has no dictionary entry, and still reads as untranslated
 * text. Keeping this in one place stops the scan from disagreeing with what
 * the menu renders: rows already in Chinese (a Host-localized copy or a
 * `仅用户 · ` prefixed description) are never counted as untranslated.
 * @param {{source:string,name:string,description:string}} row
 * @param {Record<string,string>} dict merged dictionary
 * @returns {boolean} true when the row should be counted as untranslated
 */
export function isUntranslatedRow(row, dict) {
  if (!row || typeof row.name !== 'string' || row.name === '') return false
  if (typeof row.description !== 'string' || row.description.trim() === '') return false
  if (row.source === 'command' && isBuiltinCommand(row.name)) return false
  const entry = dict?.[row.source + ':' + row.name] ?? dict?.[row.name]
  if (typeof entry === 'string' && entry.trim() !== '') return false
  // Strip a leading localized marker (the Host owns "仅用户 · ") before deciding
  // whether the remaining description is still English.
  const text = row.description.replace(/^[^\s]+ · /u, '')
  return !hasChinese(text)
}

/** Merge user overrides over the built-in defaults; only non-empty string values win. */
export function mergeSlashDict(overrides) {
  const dict = { ...SLASH_ZH_DEFAULTS }
  if (overrides && typeof overrides === 'object') {
    for (const [key, value] of Object.entries(overrides)) {
      if (typeof key === 'string' && key !== '' && typeof value === 'string' && value !== '') dict[key] = value
    }
  }
  return dict
}

/**
 * Resolve the Chinese display text for one description, or null to leave it as-is.
 * Keeps the leading `仅用户 · ` marker on user-only skill rows (the marker itself is
 * already localized by the host). Idempotent: returns null when already translated.
 * @param {string} source trigger source name
 * @param {string} name candidate name (real command/skill name)
 * @param {string} original current description text
 * @param {Record<string,string>} dict merged dictionary
 * @returns {string|null}
 */
export function translateDescription(source, name, original, dict) {
  if (typeof original !== 'string' || typeof name !== 'string' || name === '') return null
  const entry = dict[`${source}:${name}`] ?? dict[name]
  if (typeof entry !== 'string' || entry === '') return null
  let target = entry
  if (source === 'skill') {
    const marker = original.indexOf(' · ')
    if (marker >= 0) target = original.slice(0, marker + 3) + entry
  }
  if (target === original) return null
  return target
}