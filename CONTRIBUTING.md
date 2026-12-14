# 开发和提交

使用 Node.js 22 以上和 `pnpm@12.26.0`。在工程根目录执行 `pnpm install --frozen-lockfile`。唯一锁文件是 `pnpm-lock.yaml`。生产和开发依赖均精确锁定。

先运行改动域的 `node --test` 子集，再按顺序运行 `pnpm build`、`pnpm check`、`pnpm lint`、`pnpm test`、`pnpm coverage`。CI 另用 `git diff --exit-code -- client.js` 检查生成物。测试用隔离用户目录和模拟服务。需要真实 DSH 时按 [浏览器回归说明](e2e/README.md) 使用临时 profile 和本地归档。

## 修改入口

- Host 从 `index.js` 组合服务。协议定义在 `remote.js`。修改方法签名或位置后核对服务、参数、返回值、行号和协议测试。
- Web 从 `src/client.js` 挂载。更新界面后重建根 `client.js`，不手改。保持子作用域的装卸可重复，关闭功能时释放槽位、快捷键、观察器和计时器。
- 配置改动同步 `src/config/domains.js`、各域 schema 和表单测试。新增语言键同时更新相应语言文件，新增主题变量登记于 `src/styles/theme.js` 并给出本地回退。
- 仅在已获发布授权、Git 记录完整、远端和 npm Trusted Publisher 已就绪时处理发布。发布前检查 `AGENTS.md`、`NOTICE.md` 和 `CHANGELOG.md`。本地验证无需真实凭据，也不需要运行发布脚本。
