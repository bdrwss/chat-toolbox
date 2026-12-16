# 会话工具箱 · dsh-chat-toolbox

这个 DeepSeek Harness 插件把五项可独立开关的功能放在同一行 Loader 配置里。包名为 `dsh-chat-toolbox`，配置行 ID 沿用 `chat-toolbox`。正式版本为 0.0.2，仅适配 DSH 0.3.0-rc.2。安装前请同时核对桌面版本和 `dsh --version`，旧版同名安装包可能带有不兼容的依赖。

## 从哪里开始

在 **设置 → 通用 → 会话工具箱 → 工具** 管理开关和翻译方式。各项默认开启，切换时自动保存，关闭功能会保留它的配置。数据保留、清理时机和对话翻译的保存与恢复默认只作用于各自的设置。模型档位在 **设置 → 通用 → PromptCraft** 管理。

| 入口 | 操作 | 需要留意 |
| --- | --- | --- |
| 消息操作栏、输入框上方、会话标题栏 | 撤回待发送或已发送消息，查看版本分支和用户消息摘要 | 已发送消息的撤回可改动工作区文件。时间线只重新打开会话 |
| 左侧活动栏 | 通过 46 px 图标栏切换工作区、固定面板、打开更多操作 | DS Bot 使用自己的侧栏时暂停布局增强 |
| 会话标题栏和 / 菜单 | 切换双语、仅中文、关闭，维护本地词典 | 仅词典模式不调用翻译服务。宿主翻译可能将文本发给配置的提供方 |
| 输入框星光按钮、增强快捷键、`/rewrite` | 并排审阅原稿和增强稿，逐段选择或全部采纳 | 仅在采纳后写回，保留未选原段，可撤销，不自动发送 |
| 插件页的“专家”和“技能”分段 | 管理专家预设、浏览技能、创建用户技能 | 只允许删除由本插件创建且仍满足归属检查的技能 |

在 **插件 → 专家 → 我的专家** 点击 **导出全部**，下载包含全部自定义专家及完整提示词的 `experts.json`，搜索条件不影响备份。文件为明文，请妥善保管。点击 **导入** 选择备份，展开条目核对提示词，再点击 **确认导入**。同 ID 默认跳过，勾选覆盖才会替换。缺少基础预设时请先在目标环境配置对应预设。写入中断后已保存的专家会保留，可在弹窗内重试剩余项。

在 **插件 → 连接器 → 添加 MCP 服务器** 的连接方式分段中选择 **从 JSON 导入**，粘贴 MCP 服务器配置后可批量预览。若某个字段无法映射到官方配置，工具箱会拒绝该条目。导入本地命令前，请核对命令和参数并确认允许执行。工具箱通过官方保存接口写入配置，之后可在官方连接器中管理这些服务器。

输入可改写的文字后，星光按钮才会出现。单击星光右下角的方形徽标即可切换规则，清空文字后两者一起隐藏。关闭徽标显示后，仍可右键单击星光切换规则。

图标按钮支持悬停和键盘焦点提示。弹窗可按 Esc 关闭。Web 默认增强键为 Ctrl+Alt+E，桌面端为 Ctrl/Cmd+E，桌面规则切换为 Ctrl+J。实际可用组合以 DSH 的快捷键设置为准。工具箱主体提供中英界面，PromptCraft 和插件管理器详情另有日语和韩语。

## GPT-6.3 Astra 的 Persistent 档位

在会话输入框的模型菜单中选择 **GPT-6.3 Astra → Persistent**。从第一步有效请求开始，输入框下方显示用时和剩余预算，展开可查看本地截止日期、时区、刷新次数和刷新条件。窄屏收起时优先显示剩余时间。模型档位和 PromptCraft 增强配置互相独立。

若要连续多轮工作，在支持 Goal 的主会话里输入 `/goal` 加上目标和停止条件。例如可用下面的短任务验证时钟和自动续跑。

```text
/goal 用 clock_curr_time 记录 UTC。第一轮用 clock_sleep 等 5 秒再读钟，保留目标；下一轮核对两次时间和实际等待结果，报告差值后完成目标。总共最多两轮，不改文件。
```

- **看进度**　输入 `/goal` 查看目标、轮数和激活状态。普通提问也有时间预算。持续多轮需要正在生效的 Goal，直接下达长期请求时模型会收到创建或沿用 Goal 的指引。模型是否调用工具由它判断。
- **暂停与恢复**　用目标栏的「暂停目标」「恢复目标」或 `/goal pause`、`/goal resume`。暂停、受阻、错误、中断或完成时计时读数冻结。恢复后以原起点计算墙钟时间，包含暂停时段。恢复会话不自动授权 Goal 续跑。若被手动暂停，请由用户操作恢复。
- **退出**　切换推理档位或模型会撤下时钟工具和计时，后续请求撤销先前的专用指令。已提交的请求保留自己的档位和历史。若还要停止目标，请单独暂停 Goal。`/goal clear` 清除当前目标。

### 与 Codex 的对应关系

| 机制 | 本插件在 Harness 0.3.0-rc.2 中的行为 |
| --- | --- |
| 触发与指令 | 匹配 Astra 模型名和精确的 `persistent` 档位，排除子代理。固定采用 [Codex 0.177.4 模型目录](https://github.com/openai/codex/blob/rust-v0.177.4/codex-rs/models-manager/models.json) 的两段公开配置，已对照本机同版本缓存。仅适配可用工具、沟通方式与 Goal 指引。运行时不读 Codex 账户、缓存或偏好。 |
| 预算与截止 | 普通任务以根轮次开始秒为起点。首个截止时间为起点加 86,400 秒。模型收到 UTC 时间。每个独立任务重新起算，同一 Goal 的多个 Harness 轮次共用窗口。预算是模型的工作指引，到点不会强杀任务。 |
| [刷新](https://github.com/openai/codex/blob/rust-v0.177.4/codex-rs/core/src/session/time_reminder.rs) | 距起点或最近刷新满 43,200 秒后，在下一次被接纳的推理步骤上将截止时间改为采样时刻加 24 小时。休眠数天也只刷新一次，累计用时不清零。看界面、读钟、睡眠、已撤回的输入均不单独续期。相同请求的传输重试沿用原采样。 |
| 读钟与[等待](https://github.com/openai/codex/blob/rust-v0.177.4/codex-rs/core/src/tools/handlers/sleep.rs) | `clock_curr_time({})` 返回 UTC。`clock_sleep({"duration_ms":5000})` 接受 1 至 43,200,000 的整数毫秒，返回实测时长和完成或提前唤醒原因。已排队或新到的本代理输入会唤醒等待，停止和卸载会取消等待。使用 Harness 的扁平工具名、宿主系统时钟和现有权限策略。没有外接时钟或跨进程定时唤醒。 |
| 自动续跑 | 由 Harness 原有 Goal 驱动调度，遵守轮次上限、权限、暂停、用户取消与受阻规则。预算刷新不增加轮次，也不启动后台计划。若预设限制了工具，选择档位不会解除限制。 |
| 恢复 | 从会话事件重建起点、刷新锚点、次数和任务状态。上下文压缩后由宿主重建专用提示。异常中断或宿主退出后，可在恢复的会话继续使用预算。已取消的等待不会自动重放。分支会话独立计时。 |
| 指令更新和界面 | [原生增量指令](https://github.com/openai/codex/blob/rust-v0.177.4/codex-rs/core/src/context/world_state/persistent_mode.rs) 对应 Harness 的三个系统段和按请求追加的时间提醒。具体消息角色、替换通知与历史由适配器管理。状态栏每秒在本地刷新，手动调整系统时间或客户端和宿主时钟不一致会影响读数。 |

插件沿用现有 Pi 档位映射和发送前校验。仅对已支持的自定义网关扩展档位，Responses 使用 `reasoning.effort`，Chat Completions 使用 `reasoning_effort`。若模型菜单未提供该档位，请先核对插件加载状态、模型标识和网关能力。不需要改 Magpie。

源码验证可运行 `node --test tests/astra-persistent.test.js tests/persistent-status.test.js`。准备包含 `@deepseek-ai/dsh` 及同版本配套模块的独立 0.3.0-rc.2 目录后，在源码根目录运行 `node e2e/astra-persistent.mjs <独立目录>` 和 `node e2e/astra-wire.mjs <独立目录>`。前者使用真实 AgentLoop、工具、Goal、压缩与 JSONL 存储，模型回答和摘要文本由本地测试替身提供。后者验证两种协议的请求字段。均不需要真实账号。

## 本地试用

优先用源码包中的隔离脚本检查安装包。已有同 ID 的旧工具箱时，请使用独立配置测试，避免在同一 profile 中同时启用两版。以下 PowerShell 命令在解压后的工程根目录运行。需要 Node.js 22 以上、pnpm 12.26.0、DSH CLI 及 Edge 或 Chromium。

```powershell
pnpm install --frozen-lockfile
if ($LASTEXITCODE -ne 0) { throw '依赖安装失败' }
pnpm build
if ($LASTEXITCODE -ne 0) { throw '构建失败' }
pnpm pack --pack-destination artifacts
if ($LASTEXITCODE -ne 0) { throw '打包失败' }
$version = node -p "require('./package.json').version"
$package = (Resolve-Path -LiteralPath "artifacts/dsh-chat-toolbox-$version.tgz").Path
node e2e/isolated.mjs $package all
```

独立脚本将 DSH 用户目录、插件、工作区和测试结果放在工程的 `.validation/`。安装依赖可能访问公共包源。已准备好自己的独立 web profile 时，也可执行 `dsh plugin --profile web add $package --ignore-scripts`，然后重启该 profile。该命令会修改所选 profile，先确认当前 `DSH_HOME` 和配置备份。详见源码中的《本地安装与加载验证》。

## 数据和边界

- 默认数据路径是 `~/.dsh/chat-toolbox/`。指定 `DSH_HOME` 后使用其 `chat-toolbox/` 子目录。时间线索引最多保留 256 条父子关系，不复制消息正文。预览按权限读取原会话。快照可能包含文件原文，应按工作区资料保护。
- 待发送消息原地移除。撤回已发送消息会创建截断后的会话并归档原会话，可能还原快照和清理本轮新建文件。非文件工具的原地改动只在内存中有可用原文时恢复。请先备份重要文件，避免撤回与外部编辑同时发生。
- 增强需要可用的模型。最近对话、输入框图片以及引用文件与会话默认参与增强，可在 PromptCraft 中分别关闭。发送到模型的参考内容受大小和数量限制。请先检查模型和参考范围。

## 工程检查

`pnpm check` 逐文件检查语法，`pnpm lint` 将警告视为错误，`pnpm test` 包括内存重建与 `client.js` 逐字节比较。`pnpm coverage` 重跑测试并要求行覆盖率至少 90%、分支至少 77%。构建只从 `src/client.js` 生成浏览器文件。`index.js` 和 `remote.js` 是手写入口。

版本线、`v0.0.1` 标签与 npm 发布状态、发布凭证（Trusted Publisher/OIDC）说明见 [docs/RELEASES.md](docs/RELEASES.md)。把全局 `dsh` 从 0.2.2-rc.5 升级到 0.3.0-rc.2 的路径与影响见 [docs/DSH-0.3.0-rc.2-升级说明.md](docs/DSH-0.3.0-rc.2-升级说明.md)。

[中文详情](docs/DETAIL.zh.md) · [English](docs/DETAIL.md) · [日本語](docs/DETAIL.ja.md) · [한국어](docs/DETAIL.ko.md) · [第三方许可](NOTICE.md)
