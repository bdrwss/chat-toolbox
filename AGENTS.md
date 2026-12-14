# dsh-chat-toolbox 维护约定

1. 根 `client.js` 只由 `pnpm build` 生成。改浏览器输入后重建，运行 `tests/artifact.test.js` 验证内存产物逐字节一致。
2. `index.js` 与 `remote.js` 是手写 ESM。协议定义、严格校验、来源位置与测试一起更新。
3. 每个 package 和 face 仅贡献一份 Typert manifest。客户端只调用一次 `remote.$mount`。
4. `chatToolbox` 与 `promptEnhancer` 在同一 Host fiber 上注册并共享配置对象。不要用额外的 `ctx.plugin` 注册增强服务。客户端功能可独立创建和释放子 fiber。
5. 保持 `chat-toolbox` 这一行、单一 Config schema 与单个表单。按 tools、zh、retention、enhancer 字段白名单读写。保持 volatile 引用，拒绝跨域批量操作。`src/shared/mcp-draft.js` 供 MCP 管理器和编辑界面共同使用。六个功能目录之间不直接互引，由入口组合。
6. 不移动、覆盖或重打既有发行标签。
7. 仅由 `scripts/release.mjs` 写入下一版 `package.json` 版本，标签与版本须匹配。没有发布授权时不运行真实发布。
8. 发布前确认工作树干净、在 main 分支并通过安装、构建、语法、lint、测试、覆盖率和产物漂移检查。OIDC 发布后核对 npm 版本和安装包范围请求的 HTTP 206 响应。
9. 仅维护 `pnpm-lock.yaml`，使用固定 pnpm 和精确版本依赖。
10. 不重写 main 历史，不强推。
11. 禁止提交依赖目录、认证资料、环境文件、运行数据、测试工作区、`.validation` 和 `artifacts`。验证时使用隔离的 HOME、USERPROFILE、DSH_HOME 和临时目录。请勿记录认证链接、模型输入、密钥、未经处理的连接错误或用户配置。
12. `package.json`、`cordis.patch.yml`、`remote.js` 与 Host manifest、构建包装、产物断言共用 `dsh-chat-toolbox` 身份。变更发布身份按主版本变更管理。

新增界面优先使用 DSH 令牌与现有组件，覆盖悬停、按下、禁用、键盘焦点及 Esc。图标需有可访问名称和提示。改配置、快照或文件恢复逻辑时，务必加入权限、失败及重试测试。
