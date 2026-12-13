# 会话工具箱 E2E（浏览器冒烟测试）

`e2e/smoke.mjs` 把此前“项目外的临时 Playwright 验证”沉淀成仓库内可重复运行的用例：在真实 Chromium 中加载一个正在运行的 DeepSeek Harness Web UI，验证合并后的插件 `dsh-chat-toolbox`（会话工具箱）里 PromptCraft 一侧的输入区按钮与设置深链。

冒烟测试驱动的是本仓库同一个包里的 PromptCraft 界面——星光按钮、右键「配置提示词」菜单与 `prompt-enhancer` 设置分区。消息撤回、斜杠菜单中文说明与对话区中文化由 `tests/` 下的单元测试覆盖，不在浏览器用例里。侧栏另有三个无需 DSH 实例的隔离测试，见下文「侧栏布局回归」。

## 覆盖范围

| 步骤 | 断言 |
|---|---|
| 空草稿 | 星光按钮不出现 |
| 输入草稿 | 按钮出现且带本地化 `aria-label` |
| 悬浮 | 约 400ms 后出现 `role="tooltip"` 提示 |
| 右键按钮 | 菜单出现「配置提示词」/「Configure prompt」 |
| 点击菜单 | 设置面板打开并停在 PromptCraft 分区 |
| 设置页 | 档位下拉、四行摘要卡、铅笔按钮初始为收起 |
| 铅笔按钮 | 点击展开编辑器（`aria-expanded=true`），再次点击收起 |
| Esc | 设置面板关闭 |
| 清理 | 清空草稿后按钮消失 |

不覆盖：真实模型调用（增强请求）、档位增删改的持久化、DS Bot 等外来设置壳下的深链降级（该路径由 [tests/enhancer/compat.test.js](../tests/enhancer/compat.test.js)、[tests/enhancer/profiles.test.js](../tests/enhancer/profiles.test.js) 的单元测试覆盖）。

## 为什么没有第三方依赖

脚本直接使用 Node 22+ 内置的 `WebSocket` 连接浏览器 DevTools 协议：`Runtime.evaluate` 驱动 DOM、`Input.*` 输入真实文本、`Page.captureScreenshot` 在失败时留档。这样不需要 playwright/puppeteer，也不会给 CI 增加浏览器下载。

## 前置条件

- Node.js 22 或更高。
- 一个 Chromium 内核浏览器：Windows 的 Edge/Chrome、Linux 的 chromium/google-chrome、macOS 的 Chrome/Edge。找不到时用 `E2E_BROWSER=/path/to/browser` 指定。
- 一个**独立**的 DSH Web 实例（不要用日常 profile，测试会输入草稿并清空；虽然不会发送消息或写设置）。

## 准备独立实例

在单独的测试终端中，先将 `HOME` 和 `USERPROFILE` 指向同一个新建的临时目录，将 `DSH_HOME` 指向其中的 `.dsh` 子目录。Windows 下也将 `APPDATA`、`LOCALAPPDATA`、`TEMP`、`TMP` 指向这个临时目录中的独立子目录。安装插件和启动 DSH 要使用这套环境，以免读写日常配置。两版对照时，每次启动都用新的临时目录和空工作区。

```bash
# 1. 把本仓库装进 web profile（首次执行；需要 pnpm 在 PATH 中）
dsh plugin --profile web add /path/to/dsh-chat-toolbox

# 2. 启动 Web UI，终端会打印带 token 的地址
dsh web --no-open --port 0
#   dsh web: http://127.0.0.1:64752/?token=...
```

> 如果提示找不到 `pnpm`：DSH Desktop 自带 pnpm，位于
> `~/.dsh/dsh-runtimes/dsh-primary-runtime/dependencies/pnpm/bin/pnpm.mjs`，
> 可用 DSH 的 node 执行它，或把 pnpm 加入 PATH 后重试。

## 运行

```bash
node e2e/smoke.mjs "http://127.0.0.1:64752/?token=..."
# 或
E2E_DSH_URL="http://127.0.0.1:64752/?token=..." npm run test:e2e
```

参数与环境变量：

| 名称 | 作用 |
|---|---|
| `--headed` | 显示浏览器窗口，便于观察 |
| `--timings` | 冒烟检查通过后预热两次，再采集九组输入草稿、打开设置和展开编辑器的浏览器耗时，单位为毫秒 |
| `--keep-screenshot` | 通过时也保存一张截图到 `e2e/artifacts/` |
| `--url <url>` | 与位置参数等价 |
| `E2E_DSH_URL` | 初始 URL，位置参数优先 |
| `E2E_BROWSER` | 浏览器可执行文件路径 |
| `E2E_ALLOW_DIRTY=1` | 输入框已有草稿时先清空，而不是直接失败 |

在独立实例上执行 `npm run test:e2e -- --timings` 可采集[性能对照报告](../docs/PERFORMANCE.md)中的三项真实界面耗时。先确认输入框为空且光标已就绪，计时期间只输入一次，丢失输入会直接报错。计时从 `beforeinput` 或 `click` 事件开始，到目标元素首次具备非零布局高度为止。九组原始数据按操作输出为 JSON。关闭设置、清空草稿和浏览器驱动的等待时间均在计时区间之外。

退出码为 `0` 表示通过，`1` 表示断言失败，`64` 表示缺少 URL。失败时自动在 `e2e/artifacts/` 保存截图（该目录已被 `.gitignore` 忽略）。

## 常见问题

- **401 / “authentication required”**：URL 必须带 `?token=`，直接访问裸端口会被拒绝。
- **提示输入框已有草稿**：换独立实例，或临时用 `E2E_ALLOW_DIRTY=1`。
- **深链一步超时**：确认当前 profile 没有其他插件接管设置面板；DS Bot 一类插件会占用 `sidebar.settings`，此时右键深链按设计降级为“请手动打开设置”（单元测试覆盖该行为）。
- **找不到星光按钮**：确认装的是本仓库（`dsh-chat-toolbox`）而不是旧的 `@local/prompt-enhancer`，插件已启用，并且草稿里确实有可增强文字。
- **找不到浏览器**：设置 `E2E_BROWSER`；Linux CI 镜像通常已带 `google-chrome`。

## 专家和技能管理页回归

`npm run test:e2e:hub` 启动临时 Chromium 实例，加载仓库中的管理页组件和模拟数据。无需 DSH 地址或账号，也不会保存技能文件。

脚本在 320 像素宽的窗口中检查长预设标识和搜索框。内置预设与自定义专家使用相同标识时，分别打开两张卡片应看到宿主配置和专家提示词。默认预设指向自定义专家时，新建表单应选中列表中的第一个宿主预设。每次按 Escape 关闭弹窗，焦点都应回到原按钮。

脚本将窗口缩至 280 像素检查文件路径提示能否换行，随后点击“适用时机（可选）”对应的英文标签并输入中英文混合文本。模拟保存期间按 Escape，弹窗应保持打开。模拟名称校验失败后，焦点应移到名称输入框。再次按 Escape，焦点应回到添加按钮，页面恢复滚动。

## 侧栏布局回归

这三个脚本使用内置 CDP 驱动临时 Chromium，加载仓库中的工作区切换逻辑或活动栏样式，配合模拟的宿主侧栏结构。不连接日常 profile，无需登录和网络。

```bash
npm run test:e2e:workspace
npm run test:e2e:sidebar-icons
npm run test:e2e:sidebar-footer
```

- `workspace-dom.mjs` 在 300、320、360、420px 四种宽度下测量五个按钮及其间距，验证菜单箭头、切换提示、滚轮切换、搜索结果原地改名、会话行复用、侧栏重建、相邻面板隔离、空工作区及卸载清理。
- `sidebar-icon-stability.mjs` 在展开、收起、过渡中间帧及 snap 标记释放后，测量切换、新建会话、面板导航、Remote、账户和状态按钮的矩形、内边距、边框、颜色、透明度、变换、flex 与 SVG 尺寸。另检查没有 Windows 标题栏时账户文字是否隐藏，以及「取消固定」辅助按钮是否仍只在悬停时出现。
- `sidebar-footer-spacing.mjs` 检查 Remote、更新状态和账户按钮是否都在 46px 栏中居中，纵向间距是否均为 4px，按钮之间是否重叠。

这些检查覆盖模拟侧栏的交互、计算样式与几何尺寸。真实宿主的加载、登录和设置深链需要单独验证。

## CI

[`.github/workflows/e2e.yml`](../.github/workflows/e2e.yml) 在 **PR、main 推送、每日定时（02:00 Asia/Shanghai）与手动触发**时执行本测试：安装固定版本的 DSH CLI（`--ignore-scripts`，不依赖终端/原生模块）、在 `$RUNNER_TEMP` 下用隔离的 `DSH_HOME` 建 web profile、写入 [profile-patch.yml](profile-patch.yml)（跳过首次运行的账号登录与预览提示）、启动 `dsh web`、解析带 token 的 URL，然后运行 `node e2e/smoke.mjs`；失败时上传 `e2e/artifacts` 截图。

该 job 目前是 **advisory**：它不属于 CI 的 required checks，红灯不会阻断合并。稳定观察一段时间后，可把 `smoke` job 加入分支保护的 required status checks。`npm run check` 会校验 `e2e/` 下脚本的语法；侧栏布局回归目前可按上面的命令本地运行。
