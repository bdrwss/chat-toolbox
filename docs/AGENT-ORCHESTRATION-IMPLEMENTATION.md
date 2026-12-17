# Agent 编排与自治：复核评估与实现记录（第二轮）

> 本轮在上一轮基础上重新核对了当前插件与 DSH 宿主实际代码，纠正了分类，并补齐可在插件内实现的部分。
> 基线：MM `787f87a` / DSH `d87fa15`（0.3.0-rc.3）；当前插件 dsh-chat-toolbox，面向 DSH 0.3.0-rc.2。
> 后续已在隔离的 DSH 0.3.0-rc.2 运行时和 Web 页面验证顾问及审查入口。模型响应来自本机测试替身。详见[验收记录](ACCEPTANCE-ADVISOR-REVIEW.md)。

## 一、逐项复核与处理结果

| 功能 | 复核后的实际状态 | 分类 | 处理结果 |
|---|---|---|---|
| Subagents | DSH 核心 dsh-subagent + ui-subagent/ui-agent-team；插件已有模型菜单 Agent Team 开关 | 已具备（宿主侧） | 无需重复实现 |
| `/btw` 旁路问答 | DSH 有官方实验插件 `/side`（client-ui-sidechat，fork 语义完整，含只读 system-prompt section），默认 profile 不装 | **已具备（官方插件）** | 不重复实现；如需启用，走 `dsh plugin --profile web add @deepseek-ai/dsh-client-ui-sidechat` |
| Plan Mode | DSH 核心 dsh-plan-mode + ui-plan 已完整具备 | 已具备（宿主侧） | 无需重复实现 |
| `/review` 代码审查 | DSH 无 git-diff 审查；上一轮误将其列为完全不可实现 | **可部分实现** | **本轮已实现**：只读 git diff + LLM 一次性评审，独立开关 `reviewEnabled` + 可选 `reviewModel` |
| `/goal` Token 预算自治 | DSH 有完整 goal 包族；`ctx.goals.get(agent)` 暴露 roundsStarted/maxGoalRounds/phase/activation；插件 astra-persistent 已消费 Goal 事件做计时展示 | 展示已具备 / 强制预算不可插件实现 | 展示层无需重复实现；强制预算见第三节方案 |
| `/advisor` 第二模型评审 | 插件提供独立模型路由 | 已实现 | 手动咨询、智能咨询、强制复核、会话记录和主模型反馈均已在隔离环境验证 |
| Bunny 协调器 | DSH 与本插件均无；需 SQLite 账本、多工作线、记忆系统、/space、/library | 需新增（宿主级） | 无法仅靠当前插件实现，见第三节方案 |

## 二、本轮实际完成：/review 只读代码审查

### 实现
- Host RPC：`codeReview`（remote.js 定义、index.js 服务方法），逻辑在 `src/host/code-review.js`。
- Client：`/review` 命令与控制器 `src/review/client.js`，在 `src/client.js` 以独立 feature scope 挂载。
- 配置：`reviewEnabled`（独立开关）、`reviewModel`（可选评审模型路由，留空跟随会话模型），接入 schema、domains 白名单、uiOptions 协议、设置页 UI 与中英文 locale。
- Host manifest：声明 `CodeReviewRequest`/`CodeReviewResult`。

### 工作方式与安全边界
1. 输入框输入 `/review [焦点说明]` 回车；slash 菜单出现 `/review` 候选。
2. 客户端通过 `chatToolbox.codeReview` RPC 请求；Host 在会话工作区执行固定参数的 `git diff HEAD --`（无 shell、无用户可控 flag、只读、15s 超时），并列出未跟踪文件名（不读内容）。
3. diff 截断在 64 KiB；通过 `ctx.llm.prepareCall` 一次性发给模型（评审模型或会话模型），输出上限 48 KiB；**不 stage、不 commit、不写文件、不写会话消息**。
4. 结果以通知展示；无改动时返回“无未提交改动”；迟到/其他会话结果丢弃；开关关闭时 RPC 拒绝、slash 触发被 dispose。

### 与 MM 完整 `/review` 的差距
- MM 的 `mcode exec review` 是宿主级子命令，审查已暂存/未暂存/未跟踪内容并产出**结构化、经校验的 review 结果**；本实现是 Web 会话内的一次性文本评审，不产出结构化结果、不提供 headless 子命令。
- 未跟踪文件只列名字、不读内容；diff 有 64 KiB 截断；这些是为安全与体积做的有意约束。

## 三、无法仅靠当前插件实现的功能：可落地方案

### 3.1 `/goal` 强制 Token/时间预算（DSH 需改宿主）
- **限制与缺失接口**：DSH `dsh-goal` 只承认 `maxGoalRounds`（默认 256）与 `roundsStarted`，没有 tokenBudget/budget_limited/`budget_limited` 终态；预算的**强制执行**发生在 `goal-round-driver` 与 AgentLoop 的续跑判定里，插件无法通过只读投影改写。当前插件的 `persistent-budget.js` 只能**展示**时间窗口，不能阻断续跑。
- **需要修改的模块**：① `packages/goal/goal`：GoalSnapshot 增加 tokenBudget/requestLimit/activeSecondsLimit 字段与 `budget_limited` phase；② `packages/goal/goal-round-driver`：续跑前比较累计 token/时长，超限转 budget_limited 并停止自动续跑；③ `packages/agent-loop`：在 step 结束累计 usage 并写入 goal 事件；④ `packages/client/ui-goal`：展示预算与刷新。
- **关键步骤**：扩展 goal 投影 v6→v7（含迁移/回归测试）→ 在模型调用结果处累计 token → 驱动侧硬闸 → UI 展示。
- **是否需要改 DSH**：是，必须改宿主 goal 域；插件最多做旁路提示，不构成等价实现。

### 3.2 Bunny 协调器（建议独立宿主插件）
- **限制与缺失接口**：需要 SQLite 工作状态账本、分段压缩、多工作线（/space）、后台委派任务、交付物面板（/library）与长程主对话；当前插件是单一 Loader 行的 UI/工具增强，不适合承载独立子系统。
- **需要新增的能力**：① 状态账本服务（SQLite，独立 DSH_HOME 子目录）；② 工作线会话编排（复用 ctx.agents.create/fork + workspaceRegistry）；③ 后台任务调度与限额；④ 交付物索引与浏览面板（client slots）。
- **关键步骤**：先做只读的“工作线索引/交付物浏览”MVP → 再加账本与后台委派 → 最后接长程主对话；每步独立开关与权限/失败/重试测试。
- **是否需要改 DSH**：优先以独立插件 + 官方 ctx API 实现；只有需要新的 session 事件类型或调度钩子时才改宿主。

## 四、验证结果
- node scripts/check.mjs：语法检查通过。
- npx oxlint --deny-warnings：通过，0 警告。
- node --test tests/**/*.test.js：全量通过（新增 code-review 与 code-review-client 测试）。
- node scripts/coverage.mjs：行/分支覆盖率均高于 90%/77% 门槛。
- node scripts/build.mjs 重建 client.js，artifact.test.js 产物逐字节一致。
- 隔离 DSH 的工具循环、时间线、模型路由、浏览器菜单、顾问卡片和主模型复核续答均已通过。测试使用本机模型替身。

## 五、尚未解决
1. Goal 强制预算、Bunny：需宿主改动或独立插件，见第三节。
2. `/review` 为文本评审，不等价于 MM 的结构化 review 子命令。
3. `/review` 仍由用户手动触发。`/advisor` 已支持智能咨询和强制复核，共用每轮自动额度。DSH 在结束回调前可能已展示初稿，后续修正会追加显示。
4. 主模型是否采纳由它自行判断。若没有显式回报，记录在本轮结束后显示“未评估”。真实模型的回答质量和计费需按所选提供商确认。
