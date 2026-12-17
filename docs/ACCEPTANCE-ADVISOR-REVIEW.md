# 顾问协作与代码审查验收

## 环境与验证范围

使用 DSH 0.3.0-rc.2、Node.js 26、pnpm 12 和独立的测试目录。浏览器用 Edge 打开实际 DSH Web 页面，安装本地打包的插件。主模型和顾问使用不同的本机测试模型，回复可重复。验收覆盖路由、会话事件、设置、历史回放和反馈流转。第三方模型的推理质量、配额和账单，以及已有桌面会话是否已加载新代码，均不在这次验证范围内。

## 操作与预期

1. 在会话模型菜单选择 **顾问模型**，再打开菜单确认勾选项。主模型保持不变。未选主模型时，DSH 可能直接显示主模型列表，可从 **设置 → 通用 → 会话工具箱 → 工具** 选择顾问。
2. 输入 `/`，选择 `advisor`，补充问题后回车。展开输入框上方的卡片查看回复，按 Esc 收起。默认不唤醒主模型。成功后只清除未改动的原问题。失败、取消或修改过的草稿会保留。
3. 在 **工具 → 开关设置** 中启用 **将手动建议交给主模型**，再咨询一次。检查主模型能否收到意见并给出判断。手动调用不消耗自动额度，单独由手动建议唤醒的一轮不会自动咨询。
4. 指定顾问并开启 **附带当前会话进展**，单独启用 **智能咨询**。连续两次工具失败、两次成功编辑、复杂任务或较长流程可触发咨询，主模型也可在重要决策前主动提问。简单问题不要求复核。
5. 启用 **强制复核**。默认两次自动额度可分别检查方案和交付。上限为 1 时仅检查交付，直接作答且没有单独方案时也只检查交付。打开两个自动开关时共享 1 至 5 次的每轮额度，最后一次留给交付。失败与超时也占用额度。
6. 展开会话中的卡片核对模型、触发原因、意见、耗时和主模型给出的决定与理由。主模型可采纳、部分采纳或不采纳。若未明确回报，结束后显示“未评估”。DSH 在结束回调前可能已经展示初稿，修正版随后追加。

## 三层验证均已通过

| 层次 | 运行对象 | 已核对的结果 |
| --- | --- | --- |
| 宿主调用 | `e2e/advisor-review.mjs` | 真实 Cordis 和模型调用管线读取已保存的顾问路由，附带宿主会话的可见消息，忽略客户端伪造的历史。独立的 `/review` 仅读取 Git 改动，未暂存或改写文件。无差异时不会调用模型。共两次模型请求。 |
| 会话循环 | `e2e/advisor-loop.mjs` | 真实 AgentLoop、工具、Timeline、会话投影和 JSONL。验证方案复核、部分采纳、交付复核、采纳和修正处于同一轮。手动回传可唤醒空闲主模型并得到不采纳理由。另验连续失败、普通问答、三项计划、任务进度、用户插话中断、重开历史及卸载。 |
| 安装包与浏览器 | `e2e/isolated.mjs`、`e2e/advisor-review-dom.mjs`、`e2e/lib/advisor-provider.mjs` | 从本地打包文件安装插件，验证顾问与主模型独立、菜单候选及插入、手动回答、键盘和关闭、直接继续下一条消息、自动复核、主模型判断和修正。手动、交付、初稿、评估、修正版各一次，意外调用为零。 |

顾问使用 `inputTriggers.registerSource` 提供异步候选，并由输入框替换首个命令词。验收曾发现更早注册的 `/rewrite` 返回同步候选会中断同一菜单的异步处理，现已修复。DSH 未选主模型时可能绕过扩展菜单，这与命令候选是两个独立问题。

## 隐私与失败处理

- 手动提问由客户端只提交会话编号和问题。宿主核对会话权限和身份。默认整理最初和最新需求、近期可见回复、当前目标、待办、选中的时间线任务树、工具名和成败，最多 48 KiB。关闭上下文后不读取历史和时间线，自动咨询暂停。
- 不附加私有推理、附件、工具参数、工具输出原文、其他任务树、讨论或报告。常见凭据格式会遮盖，仍应避免在可见对话中提供秘密。顾问无工具权限。自动意见和主动回传的手动意见会进入会话，隐藏卡片不会撤回已投递的内容。
- 手动答案默认只在当前客户端临时保留，最多 32 个会话、每个 6 条。会话投影展示最近 24 条已投递意见。主模型收到顾问意见后需独立判断，顾问的文字不提供操作授权。
- 每次请求最长等待 5 分钟。同一次复核不会因并发请求重复发起。强制复核遇到正在进行的手动咨询时等它结束，再检查当前轮次、配置和取消状态。用户插话或会话失效时丢弃过期意见。真实服务商仍可能对已经发出的请求计费。

## 本次回归结果

- 1,004 项测试通过，无失败或跳过。行覆盖率 94.77%，分支覆盖率 86.03%，函数覆盖率 89.76%。
- 262 个文件通过语法检查，lint 无错误或警告。单独执行的 5 项产物测试均通过，浏览器文件与内存构建逐字节一致。
- 检查了本地包中的 177 个条目，包含顾问宿主代码、配置、浏览器文件及四种语言的插件详情。未包含测试目录、运行数据或开发依赖目录。

## 复现验证

在工程根目录执行。`$runtime` 指向已安装完整 DSH 0.3.0-rc.2 依赖的隔离目录。浏览器验收需要 Chromium 系浏览器，安装本地包时可能访问公共依赖源。

```powershell
$runtime = (Resolve-Path '.validation/astra-research/harness').Path
$base = Join-Path (Get-Location).Path ('.validation/advisor-check-' + [guid]::NewGuid())
'home','dsh','tmp','pack' | ForEach-Object { New-Item -ItemType Directory -Path (Join-Path $base $_) -Force | Out-Null }
$env:HOME = $env:USERPROFILE = "$base/home"
$env:DSH_HOME = "$base/dsh"
$env:TEMP = $env:TMP = $env:TMPDIR = "$base/tmp"
$env:PATH = "$runtime/node_modules/.bin;" + $env:PATH
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
pnpm build
node scripts/check.mjs
pnpm lint
pnpm test
node scripts/coverage.mjs
node --test tests/artifact.test.js
node e2e/advisor-review.mjs $runtime
node e2e/advisor-loop.mjs $runtime
pnpm pack --pack-destination "$base/pack"
$version = node -p "require('./package.json').version"
node e2e/isolated.mjs "$base/pack/dsh-chat-toolbox-$version.tgz" advisor-review
```

## 参考

参考 [MiniMax Code 顾问说明](https://code.minimax.cn/docs/code/agents/advisor) 和[顾问工具、上下文与复核实现](https://github.com/MiniMax-AI/minimax-code/tree/787f87af8420e55fb7f3c51e254db696e6eb3ab2/packages/local-runtime-v2/src/application/session) 中的独立只读意见、历史截取、主动请教与交付检查。此插件使用 DSH 的会话事件和工具结果记录采纳情况，按触发条件和共享次数上限控制自动调用。
