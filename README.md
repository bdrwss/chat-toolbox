# 会话工具箱 · dsh-chat-toolbox

这个 DeepSeek Harness 插件把六项可独立开关的功能放在同一行 Loader 配置里。包名为 `dsh-chat-toolbox`，配置行 ID 沿用 `chat-toolbox`。正式版本为 0.0.2，仅适配 DSH 0.3.0-rc.2。安装前请同时核对桌面版本和 `dsh --version`，旧版同名安装包可能带有不兼容的依赖。

## 从哪里开始

在 **设置 → 通用 → 会话工具箱 → 工具** 管理开关和翻译方式。各项默认开启，切换时自动保存，关闭功能会保留它的配置。数据保留、清理时机和对话翻译的保存与恢复默认只作用于各自的设置。模型档位在 **设置 → 通用 → PromptCraft** 管理。

| 入口 | 操作 | 需要留意 |
| --- | --- | --- |
| 消息操作栏、输入框上方、会话标题栏 | 撤回待发送或已发送消息，查看版本分支和用户消息摘要 | 已发送消息的撤回可改动工作区文件。时间线只重新打开会话 |
| 左侧活动栏 | 通过 46 px 图标栏切换工作区、固定面板、打开更多操作 | DS Bot 使用自己的侧栏时暂停布局增强 |
| 会话标题栏和 / 菜单 | 切换双语、仅中文、关闭，维护本地词典 | 仅词典模式不调用翻译服务。宿主翻译可能将文本发给配置的提供方 |
| 输入框星光按钮、增强快捷键、`/rewrite` | 并排审阅原稿和增强稿，逐段选择或全部采纳 | 仅在采纳后写回，保留未选原段，可撤销，不自动发送 |
| 左侧专家与技能面板 | 管理专家预设、浏览技能、创建用户技能 | 只允许删除由本插件创建且仍满足归属检查的技能 |
| 同一面板的连接器页 | 查看健康状态、手动测试、编辑 MCP 配置 | 只读刷新不触发测试。调用次数缺失时显示宿主未提供 |

输入可改写的文字后，星光按钮才会出现。单击星光右下角的方形徽标即可切换规则，清空文字后两者一起隐藏。关闭徽标显示后，仍可右键单击星光切换规则。

图标按钮支持悬停和键盘焦点提示。弹窗可按 Esc 关闭。Web 默认增强键为 Ctrl+Alt+E，桌面端为 Ctrl/Cmd+E，桌面规则切换为 Ctrl+J。实际可用组合以 DSH 的快捷键设置为准。工具箱主体提供中英界面，PromptCraft 和插件管理器详情另有日语和韩语。

## 本地试用

优先用源码包中的隔离脚本检查安装包。已有同 ID 的旧工具箱时，请使用独立配置测试，避免在同一 profile 中同时启用两版。以下 PowerShell 命令在解压后的工程根目录运行。需要 Node.js 22 以上、pnpm 12.26.0、DSH CLI 及 Edge 或 Chromium。

```powershell
pnpm install --frozen-lockfile
if ($LASTEXITCODE -ne 0) { throw '依赖安装失败' }
pnpm build
if ($LASTEXITCODE -ne 0) { throw '构建失败' }
pnpm pack --pack-destination artifacts
if ($LASTEXITCODE -ne 0) { throw '打包失败' }
$package = (Resolve-Path -LiteralPath 'artifacts/dsh-chat-toolbox-0.0.2.tgz').Path
node e2e/isolated.mjs $package all
```

独立脚本将 DSH 用户目录、插件、工作区和测试结果放在工程的 `.validation/`。安装依赖可能访问公共包源。已准备好自己的独立 web profile 时，也可执行 `dsh plugin --profile web add $package --ignore-scripts`，然后重启该 profile。该命令会修改所选 profile，先确认当前 `DSH_HOME` 和配置备份。详见源码中的《本地安装与加载验证》。

## 数据和边界

- 默认数据路径是 `~/.dsh/chat-toolbox/`。指定 `DSH_HOME` 后使用其 `chat-toolbox/` 子目录。时间线索引最多保留 256 条父子关系，不复制消息正文。预览按权限读取原会话。快照可能包含文件原文，应按工作区资料保护。
- 待发送消息原地移除。撤回已发送消息会创建截断后的会话并归档原会话，可能还原快照和清理本轮新建文件。非文件工具的原地改动只在内存中有可用原文时恢复。请先备份重要文件，避免撤回与外部编辑同时发生。
- 增强需要可用的模型。最近对话、输入框图片以及引用文件与会话默认参与增强，可在 PromptCraft 中分别关闭。发送到模型的参考内容受大小和数量限制。请先检查模型和参考范围。
- MCP 编辑仅针对当前 profile 的管理器 `servers` 映射。首次固化继承配置及删除需要确认。界面遮蔽敏感值，直接填入的值仍可能明文保存在 profile。优先使用宿主的凭据引用。不要把配置导出或验证目录发给他人。

## 工程检查

`pnpm check` 逐文件检查语法，`pnpm lint` 将警告视为错误，`pnpm test` 包括内存重建与 `client.js` 逐字节比较。`pnpm coverage` 重跑测试并要求行覆盖率至少 90%、分支至少 77%。构建只从 `src/client.js` 生成浏览器文件。`index.js` 和 `remote.js` 是手写入口。

版本线、`v0.0.1` 标签与 npm 发布状态、发布凭证（Trusted Publisher/OIDC）说明见 [docs/RELEASES.md](docs/RELEASES.md)。把全局 `dsh` 从 0.2.2-rc.5 升级到 0.3.0-rc.2 的路径与影响见 [docs/DSH-0.3.0-rc.2-升级说明.md](docs/DSH-0.3.0-rc.2-升级说明.md)。

[中文详情](docs/DETAIL.zh.md) · [English](docs/DETAIL.md) · [日本語](docs/DETAIL.ja.md) · [한국어](docs/DETAIL.ko.md) · [第三方许可](NOTICE.md)
