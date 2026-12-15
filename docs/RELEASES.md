# 版本线与发布记录

本文件记录 `dsh-chat-toolbox` 的正式版本线、Git 标签与 npm / GitHub Release 状态。已推送的标签不移动、不覆盖、不重打；发布失败的标签保留为历史记录，修复随新的补丁版本发布。

## 版本线

| 版本 | Git 标签（提交） | npm | GitHub Release | 状态 |
| --- | --- | --- | --- | --- |
| 0.0.1 | `v0.0.1`（`b9c5fa9`） | **未发布**（`dsh-chat-toolbox@0.0.1` 为 404，从未可安装） | 仅预发布说明，无资产 | 首个正式版本基线；标签已推送，但发布被 npm 拒绝，见下节 |
| 0.0.2 | `v0.0.2`（`bccac10`） | **已发布**：`dsh-chat-toolbox@0.0.2`，`latest` 与 `next` 均指向它 | `v0.0.2`（Latest），附 `dsh-chat-toolbox-0.0.2.tgz`（555,249 字节） | 首个在 npm 可安装的正式版本；运行时代码与 0.0.1 相同，仅补发布元数据与工作流 |

后续正式版本从 `0.0.2` 起用 `pnpm run release -- patch|minor|major` 递增（由 `scripts/release.mjs` 写版本、提交、打标签并推送）。

旧 4.x 版本（4.0.0–4.1.0）仍在 npm 上，仍可按精确版本安装；`latest` 已于 2026-12-15 按「正式版本号自 0.0.1 重新起算」的决定切到 0.0.2。4.2.0 仅为 V1 正式版发布前的体验版，从未发布，也没有标签。

## v0.0.1 为什么没有 npm 包

- 2026-12-15 首次发布：`v0.0.1` 标签由 `pnpm run release -- 0.0.1` 创建并推送，Release 工作流 run `49421346733` 的 tag 校验、安装、语法、lint、覆盖率、构建漂移与打包全部通过，但在 npm 发布步骤被拒。npm 上从未出现 0.0.1（`npm view dsh-chat-toolbox@0.0.1` 为 404，`latest` 当时仍是 4.1.0）。
- 根因（经诊断确认 `NPM_TOKEN` 有效，`npm whoami` 为 `shas001`）：
  1. `package.json` 当时缺少 `repository` 字段；`npm publish --provenance` 要求 `repository.url` 与出证仓库一致，否则 E422。
  2. npm 11 起，发布低于线上最高版本的版本时不能使用隐式 `latest` 标签（当时线上 `latest` 为 4.1.0）。
- 处理：按维护约定**不移动、不重打 `v0.0.1`**；修复随 `0.0.2` 发布——补齐 `repository`/`homepage`/`bugs`，发布工作流改为打印 npm 输出、先 `--tag next` 发布再用 `npm dist-tag add` 把 `latest` 指向新版本，并校验版本、integrity、tarball 地址与 HTTP 206。
- 现状：`v0.0.1` 只是版本线起点的历史标签，**不可安装**。GitHub Releases 中 `v0.0.1` 为一条预发布说明（https://github.com/bdrwss/chat-toolbox/releases/tag/v0.0.1 ，无安装包）；请安装 `dsh-chat-toolbox@0.0.2`。

## 核对命令

```powershell
npm.cmd view dsh-chat-toolbox dist-tags --json
npm.cmd view dsh-chat-toolbox@0.0.2 version dist.integrity
curl.exe -s -o NUL -w "%{http_code}`n" -r 0-0 https://registry.npmjs.org/dsh-chat-toolbox/-/dsh-chat-toolbox-0.0.2.tgz   # 期望 206
gh release view v0.0.2 --repo bdrwss/chat-toolbox --json assets --jq '.assets[].name'
```

2026-12-15 实测：`0.0.2` 可读，`latest`/`next` 均为 `0.0.2`，`dist.integrity` 为 `sha512-tyCqrvEPeQb9VoCAUpgA24ZC7gAGBTkkciZ2JPEZ1neDib3ZVYzMKazUePunFHivHh8RqTodbAmUIYibMFcT1g==`，带 SLSA provenance，范围请求返回 206；Release 工作流 run `49422074395` 成功。

## 发布凭证与 Trusted Publisher（OIDC）

**当前状态（2026-12-15 核查）：**

- `.github/workflows/release.yml` 的发布步骤用仓库 secret `NPM_TOKEN`（`shas001` 的 npm granular token，带 bypass 2FA）认证，`--provenance` 由 GitHub OIDC（`id-token: write`）生成 SLSA provenance。该 secret 于 2026-12-07 设置，曾用于发布 4.1.0（12-11）与 0.0.2（12-15）；按旧维护记录它是短期令牌，约 2027-01-06 前后到期（确切到期日以 npm 账户为准）。
- `dsh-chat-toolbox` 的 Trusted Publisher 配置状态**未能自动读取**：在 GitHub Actions 中用现有 `NPM_TOKEN` 执行 `npm trust list dsh-chat-toolbox --json` 返回 403 Forbidden（该 granular token 无权访问 trust 接口）；本机 npm 登录已失效（`npm whoami` 401，`~/.npmrc` 令牌为 12-08 写入）。需在 npmjs.com 以 `shas001` 登录查看。

**可行性结论：可行，但配置需要维护者本人操作，本次未切换。**

- Runner 上为 Node 24.22.3 / npm 11.19.1（`actions/setup-node` node-version 24），满足 Trusted Publishing 要求的 npm ≥ 11.5.1。
- 工作流已有 `permissions: id-token: write`，且 0.0.2 的 provenance 已通过 GitHub OIDC 成功生成，说明 OIDC 链路可用。
- 阻碍仅在配置权限：Trusted Publisher 只能在 npmjs.com 包设置里由有权限的维护者账户（2FA）配置，或用有权限的令牌运行 `npm trust github ...`；当前令牌对该接口 403。

**实施步骤（由维护者执行）：**

1. 在 npmjs.com 以 `shas001` 登录 → 包 `dsh-chat-toolbox` → Settings → Publishing access → Trusted Publisher → GitHub Actions：Repository owner `bdrwss`、Repository `chat-toolbox`、Workflow filename `release.yml`、Environment 留空（若启用 environment，须与工作流一致）、允许 publish。等价 CLI（已登录时）：`npm trust github dsh-chat-toolbox --file release.yml --repo bdrwss/chat-toolbox --allow-publish -y`，再用 `npm trust list dsh-chat-toolbox --json` 确认。
2. 修改 `.github/workflows/release.yml`：删除发布步骤的 `NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}` 及空值检查；保留 `id-token: write` 与 `actions/setup-node` 的 `registry-url`；`npm publish --access public --provenance` 会自动改用 OIDC。发布后的版本 / integrity / tarball 206 / latest 校验保持不变。
3. 用下一个版本（如 `pnpm run release -- patch` → 0.0.3）验证 OIDC 发布成功，确认 npm 版本、integrity、tarball 206 与 provenance 正常后，再执行 `gh secret delete NPM_TOKEN --repo bdrwss/chat-toolbox` 移除短期令牌。
4. 回退：若 OIDC 发布失败，可暂时恢复 token 认证；在 OIDC 发布被真实验证前不要删除 `NPM_TOKEN`。

**注意事项：**

- 0.0.2 的 `latest` 是从 4.1.0 主动切换下来的。后续版本（0.0.3+）高于当前 `latest`，用默认 `latest` 发布即可，不再需要 `--tag next` 技巧。
- 若将来仍需发布低于 `latest` 的版本，`npm dist-tag add` 能否用 OIDC 临时凭据执行尚未在本仓库验证；必要时改用维护者令牌，或按版本线提升版本号。
- npm 已宣布绕过 2FA 的令牌自 2027 年 1 月起不能用于直接发布；`NPM_TOKEN` 又约在 2027-01-06 到期。应在此前完成 Trusted Publisher 切换。
