# 升级本机 DSH 到 0.3.0-rc.2 的说明（未在本会话执行升级）

`dsh-chat-toolbox@0.0.2` 的 `engines.dsh` 为 `0.3.0-rc.2`（精确适配），依赖 `@deepseek-ai/cordis@4.2.0` 与 `@deepseek-ai/dsh-*@0.3.0-rc.2`。旧宿主（0.2.2-rc.5）不应加载 0.0.2，可能因依赖或 API 不匹配而失败。

## 2026-12-15 只读核对到的本机状态

| 组件 | 位置 | 版本 | 结论 |
| --- | --- | --- | --- |
| 桌面应用 DeepSeek Harness | `%LOCALAPPDATA%\Programs\DeepSeek Harness\DeepSeek Harness.exe` 的 FileVersion | **0.3.0-rc.2** | 已是目标版本，无需升级 |
| 全局 npm CLI `@deepseek-ai/dsh` | `%APPDATA%\npm\node_modules\@deepseek-ai\dsh` | **0.2.2-rc.5** | 需升级 |
| Node.js | PATH | v26.13.1 | 满足 0.3.0-rc.2 的 `engines.node`（`^24.22.3 \|\| >=26.13.1`） |
| desktop profile 的 `dsh-chat-toolbox` | `%USERPROFILE%\.dsh\profiles\desktop\package.json` | `link:C:/Users/ASUS/Documents/MOREN/dsh-chat-toolbox` | 已指向本仓库（0.0.2），未改动 |
| `updtest` profile 的 `dsh-chat-toolbox` | `%USERPROFILE%\.dsh\profiles\updtest\package.json` | `4.0.1` | 历史测试配置，未改动 |

**结论：桌面端已是 0.3.0-rc.2，可直接加载 0.0.2（重启桌面后会读取本仓库的 link）；只有全局命令行 `dsh` 仍是 0.2.2-rc.5。** 升级全局 CLI 是为了让手动 `dsh` 命令、隔离 e2e 与桌面版本一致，不是在桌面使用 0.0.2 的必要前提。

## 升级路径（由您本人执行）

1. 备份（`~/.dsh` 含凭据，备份只放本机、不要提交或分享）：

   ```powershell
   Copy-Item -Recurse "$env:USERPROFILE\.dsh" "$env:USERPROFILE\.dsh.bak-0.2.2-rc.5"
   ```

2. 记录现状：`dsh --version`；`npm.cmd ls -g @deepseek-ai/dsh --depth=0`。
3. 升级全局 CLI（`@deepseek-ai/dsh@0.3.0-rc.2` 是当前 npm `latest`）：

   ```powershell
   npm.cmd install -g @deepseek-ai/dsh@0.3.0-rc.2
   ```

4. 验证：`dsh --version` 应输出 `0.3.0-rc.2`；`Get-Command dsh` 仍指向 `%APPDATA%\npm\dsh.ps1`。
5. 可选：用升级后的 CLI 在隔离环境验证插件：`pnpm install --frozen-lockfile`；`pnpm pack --pack-destination artifacts`；`node e2e/isolated.mjs <artifacts\dsh-chat-toolbox-0.0.2.tgz 的绝对路径> all`（只写 `.validation/` 与系统临时目录，不接触日常 profile）。
6. 回退：`npm.cmd install -g @deepseek-ai/dsh@0.2.2-rc.5`；如 CLI 改写了 profile 配置，用第 1 步备份恢复 `~/.dsh`。

## 影响与边界

- `npm install -g` 只替换 `%APPDATA%\npm` 下的全局 `@deepseek-ai/dsh` 及其依赖与命令 shim；**不会改动桌面应用**（桌面运行时自带于 `%LOCALAPPDATA%\Programs\DeepSeek Harness\resources`，已是 0.3.0-rc.2）。
- 升级后所有手动执行的 `dsh ...` 命令（如 `dsh web`、`dsh plugin ...`）都使用 0.3.0-rc.2；CLI 管理的 profile（desktop、web、headless、updtest）下次运行时可能更新自身锁文件或生成的配置，所以先备份 `~/.dsh`。
- 升级 CLI 不会自动更改各 profile 的插件依赖：`desktop` 仍 `link:` 到本仓库，`updtest` 仍引用 4.0.1。
- 0.0.2 仅适配 0.3.0-rc.2；不要在 0.2.2-rc.5 的 CLI 上安装或加载它。

## 本次没有做什么

本会话只做了只读检查（exe FileVersion、`npm ls -g`、profile `package.json` 的依赖名与版本）。没有运行任何 `npm install -g`、`dsh plugin` 或 `dsh` 升级命令，没有读写凭据文件，也没有修改 `%USERPROFILE%\.dsh` 的配置或数据。
