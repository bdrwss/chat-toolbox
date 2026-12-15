# 变更记录

## 0.0.2 (2026-12-15)

首个在 npm 可安装的正式版本，运行时代码与 0.0.1 相同。`v0.0.1` 标签已创建并推送，但其发布被 npm 拒绝：包清单缺少 `repository` 字段导致 `--provenance` 校验失败，且 npm 11 不允许低于线上 `latest`（4.1.0）的版本使用隐式 `latest` 标签。按仓库约定不移动、不重打 `v0.0.1`，修复随本版发布。版本线、标签与发布凭证的完整记录见 [docs/RELEASES.md](docs/RELEASES.md)。

### Fixed

- `package.json` 补齐 `repository`、`homepage`、`bugs`，满足 npm provenance 对 `repository.url` 与 GitHub 仓库一致的要求。
- 发布工作流打印 npm 发布输出；先以 `--tag next` 发布，再用 `npm dist-tag add` 将 `latest` 指向新版本，随后校验版本、完整性、tarball 地址与 HTTP 206。

## 0.0.1 (2026-12-15)

首个正式版本：将 `FK-dsh-chat-toolbox` 重构项目（合并前本地交付名 `dsh-toolbox@1.0.0`）合并入当前插件项目，正式版本号设为 0.0.1，后续在此基础上递增。由于 npm 上 `dsh-toolbox` 已被他人占用，恢复项目原本的发布身份 `dsh-chat-toolbox`（旧仓库 `bdrwss/chat-toolbox` 的 npm 包，维护者 shas001）；Loader 行 ID 仍为 `chat-toolbox`。此前保留的 4.2.0 开发状态仅为 V1 正式版发布前的体验版，不作为正式版本。该版本对应的 `v0.0.1` 标签已推送但从未发布到 npm，不可安装；首个可安装版本为 `0.0.2`。

- 保留会话撤回、文件恢复与撤销，增加按权限读取的版本时间线。打开历史会话不会还原工作区。
- PromptCraft 的按钮、快捷键和 `/rewrite` 共用分段审阅。保留草稿版本和引用顺序校验，支持部分采纳、撤销和取消。
- 为 MCP 连接器增加健康信息、手动测试计时、脱敏错误和调用次数。首次固化继承值和删除配置需要确认。
- 为六项工具提供独立开关。单个设置表单分为 tools、zh、retention、enhancer 四域，读取旧平面键，首次编辑按域保存。活动栏对 DS Bot 布局让位。
- 界面沿用 DSH 颜色令牌，补齐系统颜色回退、图标提示、键盘操作和兼容性自检。运行时词典与插件管理器元数据拆分。
- 移除旧版 message-recall-pro 目录迁移、contextEnabled 旧配置回退、内嵌变更记录页面及其远程接口。旧 4.x 自有数据目录和 Loader 行 ID 保持不变。
