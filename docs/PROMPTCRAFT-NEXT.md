# PromptCraft 下一步提案：多次撤销与增强历史

状态：**提案（未实现）**，待评审。目标版本：0.0.4（0.0.3 发布之后）。

## 背景与问题

- 现在每个 composer 只有一个 undo 槽：`src/enhancer/client/composer/rewrite.js` 的 `undo` 只记住最近一次增强的原稿与结果，`button.js` 里按钮在「增强 → 撤销 → 增强」之间切换。
- 用户连续用不同档位改写同一段文字时（例如先 `legacy`、再 `workbuddy`），只能撤销最近一次；想回到第一次增强前或对比中间结果只能手工复制。
- 撤销受 `canUndoEnhancement(undo, input, sessionId, …)` 校验：草稿、草稿版本、引用出现位置等任一变化都会让撤销失效——这是正确的安全边界，多次撤销必须沿用同一原则。

## 目标（0.0.4）

1. 每个 composer 会话保留**有界的增强历史栈**（默认最多 5 步），只在内存中。
2. 撤销按钮支持**连续撤销**：每次撤销把草稿恢复到该步增强前的原文；只要当前草稿仍等于该步增强的结果、会话与引用校验通过。
3. 提供**增强历史菜单**（键盘可访问）：列出每一步的时间、档位名与结果摘要（前 40 字符），可跳回某一步的结果或增强前原文。
4. 草稿被手动修改、引用顺序变化或会话切换后，失效的条目自动清除；沿用现有冲突保护语义。
5. **不新增 Host 持久化、不新增 Remote 协议、不上传历史**；不改变首步撤销的现有按钮行为。

## 非目标

- 不持久化到磁盘/跨重启，不同步到其他设备，不记录模型原始响应。
- 不做多分支 diff 合并、不做逐段历史；分段审阅（`change-review.js`）维持现状。
- 不改 Host 端 API 与配置 schema。

## 用户交互

- 增强成功写回后按钮变为 Undo（现状）。在 Undo 按钮上**右键**或点击旁边的小箭头打开「增强历史」菜单（复用现有右键菜单/规则选择器的菜单基建，避免新增浮层体系）。
- 菜单示例（最新在上）：

  | 项 | 说明 |
  | --- | --- |
  | `当前 · workbuddy · 14:02` | 禁用态，仅标注当前位置 |
  | `撤销到增强前 · 14:02` | 等价于当前 Undo 按钮（首步行为不变） |
  | `legacy 改写结果 · 13:58` | 跳回该步增强后的文本（若当前草稿已不匹配则禁用） |
  | `回到最初原稿 · 13:58` | 跳回该步增强前的原文 |

- 键盘：上下键移动、Enter 应用、Esc 关闭并把焦点还给触发按钮；窄面板（≤320 px）下菜单不溢出、长档位名可换行。
- 星光按钮、快捷键与 `/rewrite` 共享同一会话栈；`/rewrite` 的条目同样可撤销（是否给 `/rewrite` 增加内联撤销按钮待定，见待决问题）。

## 数据模型（客户端内存）

```text
EnhancementStep = {
  id, at,                 // 递增 id；Date.now()
  profileId, profileName, // 供菜单显示档位
  original,               // 增强前快照：draft、draftRev、引用出现位置等（复用现有 undo 快照结构）
  enhanced,               // 增强后快照：draft、draftRev、引用出现位置等
}
history: EnhancementStep[] // 每会话一个，有界 5；最新在末尾
```

- 仅在 `finish(run, { undo })` 成功写回后 push。
- 连续撤销：撤销第 N 步后草稿变回 `step[N].original`，此时第 N−1 步的校验应能对上 `step[N−1].enhanced`；实现上把每一步的 `enhanced` 快照与下一步的 `original` 建立链接，校验失败即停止并清空更早条目。
- 手动编辑草稿导致当前值与最新 `enhanced` 不匹配时，清空整个历史栈并沿用现有冲突提示（不保留"半失效"条目）。
- 会话切换、composer 卸载、控制器 dispose 时清空；`/rewrite` 的会话路由结果写回原会话时使用原会话的栈。

## 隐私与资源边界

- 历史仅存内存，不写 `localStorage`、不写 Remote、不进日志；菜单只显示截断摘要（前 40 字符、换行压平）。
- 最多 5 步 × 两步快照的字符串引用；草稿本身上限沿用现有 composer/增强输入限制，不额外复制整段大文本超过必要份数。

## 实现位置（预估）

- `src/enhancer/client/composer/rewrite.js`：单槽 `undo` → 有界栈；新增 `history(id)`、`restore(id, stepId)`，`undo(id)` 改为弹栈一步。
- `src/enhancer/workflow.js`：`canUndoEnhancement` 扩展为可校验任意一步（或新增 `canRestoreStep(step, input, sessionId)`），保持纯函数可单测。
- `src/enhancer/client/composer/button.js`：Undo 按钮的小箭头与历史菜单；`src/enhancer/client/styles.js` 菜单样式；`icons.js` 如需新增箭头图标。
- `src/enhancer/client/locale.js`：en / zh / ja / ko 四语新 key（`historyTitle`、`historyCurrent`、`historyUndoTo`、`historyStep`、`historyOriginal`、`historyCleared` 等），并同步语言键测试。
- 测试：`tests/enhancer/rewrite.test.js`（栈上限、链式校验、手动编辑清空、会话隔离）、`tests/enhancer/composer-ui.test.js`（菜单渲染、键盘、Esc、焦点）、`tests/enhancer/workflow.test.js`（校验 helper）；`e2e/smoke.mjs` 用固定响应拦截做一次真实 Web 连续两次增强后的二次撤销检查（不调用真实模型）。

## 验收标准

- 连续两次增强后：Undo → 回到第一次增强结果；再 Undo → 回到最初原稿；第三次 Undo 禁用。
- 中途手改草稿后历史条目全部失效、Undo 不可用并给出既有冲突提示。
- 切换会话不串栈；卸载后无残留订阅/计时器（沿用现有生命周期测试方式）。
- 历史菜单可鼠标与键盘操作、Esc 关闭、焦点归还；320 px 窄面板不溢出；高对比度下可读。
- `pnpm check`、`pnpm lint`、`pnpm test`、`pnpm coverage`（行 ≥ 90%、分支 ≥ 77%）通过；隔离 e2e 7/7；GitHub CI 与 advisory E2E 绿。
- 版本按 `pnpm run release -- patch` 发 0.0.4（需先等 0.0.3 发布；`client.js` 由构建生成）。

## 里程碑（预估 2.5 天）

1. 评审本提案（重点：菜单形态、`/rewrite` 是否进栈、失效策略）。
2. 控制器历史栈 + `workflow` 校验 helper + 单测（约 1 天）。
3. 菜单 UI、i18n 四语、样式与可访问性（约 1 天）。
4. e2e 回归、隔离验证、CHANGELOG 与 0.0.4 发布（约 0.5 天）。

## 风险与待决问题

- **与单槽行为的兼容**：首步 Undo 必须保持现有按钮语义与提示不变；历史栈是增量能力。
- **引用 chip**：多次改写间 `occurrences` 可能变化；若某步的引用校验失败，该步及更早条目不可恢复（需要明确提示文案）。
- **`/rewrite`**：建议进入同一栈；是否给 `/rewrite` 增加内联撤销按钮需要产品确认（历史记录里它当前没有内联撤销）。
- **文案与无障碍**：新菜单的 aria 名称、当前项标注、Esc 焦点归还是验收重点。
- **范围控制**：若时间不足，可先交付"连续撤销按钮"（不带菜单），把历史菜单拆到 0.0.5。
