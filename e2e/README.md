# 会话工具箱浏览器回归

在项目根目录执行以下命令。第一个参数必须是本机可信的 `dsh-chat-toolbox` npm 归档的**绝对路径**。省略分组时执行 `all`。

```text
node e2e/isolated.mjs <绝对路径.tgz> [smoke|hub|workspace|sidebar-icons|sidebar-footer|sidebar-notices|sidebar-performance|all]
```

## 准备和运行

- 使用 Node.js 22+、PATH 中的 `dsh` 0.3.0-rc.2 和 pnpm。Windows 使用 npm 生成的 `dsh.ps1`，Linux 使用 `dsh`。项目固定 pnpm 12.26.0。
- 使用现有的 Edge、Chrome 或 Chromium。自动查找失败时，将 `E2E_BROWSER` 指向浏览器可执行文件的绝对路径。
- 在项目中运行过 `pnpm install --frozen-lockfile` 即可提供 esbuild、React 和 React DOM。脚本用 Node 内置 WebSocket 驱动 Chromium DevTools，不下载浏览器。
- 归档需包含 `client.js`、`src/` 和插件清单。无需发布 npm 包、安装系统软件、登录 DSH 或提供模型密钥。安装归档时 pnpm 可能需要从公共源下载运行依赖。

Windows PowerShell 示例，按实际文件名修改路径。

```powershell
$package = (Resolve-Path -LiteralPath './artifacts/dsh-chat-toolbox-0.0.2.tgz').Path
node e2e/isolated.mjs $package all
```

Linux 示例，可单独运行真实界面冒烟。

```bash
node e2e/isolated.mjs "$PWD/artifacts/dsh-chat-toolbox-0.0.2.tgz" smoke
```

已有归档时无需重新构建。需要自行制作本地归档时，可先运行 `pnpm build`，创建 `artifacts/` 目录，再运行 `pnpm pack --pack-destination artifacts`。

## 分组和检查范围

| 分组 | 浏览器中的检查 |
| --- | --- |
| `smoke` | 真实 DSH Web。空稿不显示星光或规则角标。输入后验证两个提示、右下角 15 像素正方形角标、无箭头、独立点击区域和 Esc 关闭。验证底部只有「PromptCraft 设置」一项，点击行末或按 Tab、空格均能进入设置。核对档位、四行摘要和草稿保留。右键菜单可切换规则和配置提示词。检查详情展开、内置提示词只读和收起。清空草稿后两按钮消失。检查六个开关可编辑，活动栏关闭后样式释放，刷新后保持关闭，再开启时仅有一份样式，全程增强开关保持开启。 |
| `hub` | 模拟专家、技能与连接器数据，检查窄屏布局、焦点、Tooltip、表单校验、继承项的恢复入口、快捷键取消、工具开关即时保存、翻译卡片独立保存和强制颜色下的按钮文字。写入只记录在页面内存中。 |
| `workspace` | 在 300、320、360、420 像素下检查工作区按钮及间距、菜单和滚轮切换、行内改字、搜索行及整组离开 DOM 后改字再挂回、侧栏重建与卸载。 |
| `sidebar-icons` | 对比展开、折叠和过渡时的图标位置、大小、焦点、展开态和账户点击区域。通过浏览器鼠标输入检查账户、面板、状态按钮的悬停、按下、移出和禁用样式。 |
| `sidebar-footer` | 检查 46 像素侧栏中的底部按钮居中、4 像素间距、互不重叠及提示位置。 |
| `sidebar-notices` | 保留账户通知卡片、前后台状态和原生按钮。检查四档宽度、操作命中、键盘、隐藏、DS Bot 整支移除、多标记交接及原位移除类名、更新来源复用、正文流式刷新和卸载。 |
| `sidebar-performance` | 在模拟 Windows 框架中校验折叠几何、菜单与工作区查询次数、搜索行复用，以及中文化局部更新和原文恢复。 |
| `all` | 顺序执行以上七组。常规断言失败后继续下一组，最终返回失败状态。 |

其他六组使用归档中的组件和模拟宿主，不启动 DSH Web。只调试工作树中的模拟组件时，也可以直接运行 `node e2e/hub-dom.mjs`、`node e2e/workspace-dom.mjs`、`node e2e/sidebar-icon-stability.mjs` 或 `node e2e/sidebar-footer-spacing.mjs`。这些直接入口不加载归档，也不访问 DSH。

`pnpm run test:e2e <绝对路径.tgz>` 等价于 `smoke`。运行前设置 `E2E_TIMINGS=1` 可额外预热两次，再采集九组输入草稿到按钮启用、打开设置、展开详情的耗时。只输出毫秒数。

## 性能对照与回归

直接运行 `node e2e/sidebar-notices.mjs` 检查合成公告。仅测几何时，在旧版和新版各自的源码根目录运行同一份新版脚本 `node <新版源码绝对路径>/e2e/sidebar-notices.mjs --measure`。它从当前目录加载被测组件，输出插件启用前、启用后和两帧稳定后的数据。该参数仅供直接运行时对照，隔离包的 `all` 始终执行全套断言。在工程根运行 `node e2e/sidebar-performance.mjs` 检查当前源码，也可在命令末尾传入已离线安装依赖的可信旧源码根目录。仅直接入口接受基线目录。双版本在同一浏览器内轮换先后顺序，每项每轮预热 3 批、记录 9 批，共 3 轮。输出 JSON 中的 `cycles` 为每批操作数，`samples` 为每批毫秒数，`callsLastSample` 为本轮最后一批计数。它测量同步工作、观察器和手动排空的帧回调，折叠项强制读取布局。它不测屏幕实际帧率、网络或模型延时。

CI 通过 `all` 检查安装包的行为和次数。布局、菜单、未改归属的目录更新、连续输入及单行文本复用均不能查询整张列表。100 次主内容替换不探测侧栏锚点，12 次行内改字只查询 12 次文本片段。32 个中文化候选中，4 次正文更新不查询行头，4 次摘要更新只查询 4 个行头，均不全页扫描。耗时受机器和负载影响，仅用于对照。

## 隔离和故障定位

每次运行都会在 `.validation/e2e-*/` 新建用户目录、`DSH_HOME`、web profile、工作区与缓存。临时目录在 Windows 上位于该目录下；在 POSIX 上位于系统临时目录的 `dsh-e2e-*` 下，以保持路径较短——Chrome 的 Linux ProcessSingleton 把 socket 放在 `$TMPDIR` 下，路径超过 Unix socket 的 `sun_path` 上限（约 108 字节）时 Chrome 会直接 FATAL，GitHub 检出路径较深时曾因此失败。脚本通过 `dsh --profile web --dump-config` 初始化配置，使用 [profile-patch.yml](profile-patch.yml) 跳过首次启动界面，并指定独立工作区。随后调用 `dsh plugin --profile web add` 安装本地归档，禁用安装脚本。

仅 `smoke` 和 `all` 启动绑定到 `127.0.0.1` 随机端口的 `dsh web`。启动认证信息只在进程内存中传给私密浏览器上下文。脚本拒绝外部地址，不打印 DSH 原始输出、页面文本或异常详情，不保存截图，不发送聊天消息，不触发模型增强。已有草稿会导致检查失败。

正常退出、异常和可捕获的中断均会关闭本次启动的浏览器及服务进程树。隔离目录保留在本地，工作区的模拟几何测量写入本次目录下的 `artifacts/`。请勿分享整个运行目录。强制终止系统进程或断电时，退出钩子可能无法运行。

退出码 `0` 表示通过，`1` 表示初始化或回归失败，`64` 表示参数错误。排查时先查看最后一个阶段名，再单独重跑该组；设置 `E2E_DEBUG=1` 可在失败时输出底层错误与 Chrome stderr 尾部（可能含本机路径，请勿公开分享日志）。安装阶段检查 CLI 与 pnpm 是否可用、归档内容和依赖源连通性。浏览器阶段检查 `E2E_BROWSER`。无需复制认证信息或打开调试日志。

## CI

[独立 E2E 工作流](../.github/workflows/e2e.yml) 在面向 main 的 PR、main 推送和手动触发时使用 Ubuntu（`ubuntu-latest`，2026-12-15 实际为 ubuntu-26.04 镜像，自带 Chrome 158）、Node 22 及固定版本的 DSH。它构建本地归档，在运行器临时前缀中准备 CLI，随后执行 `all`。工作流与主 CI 分开，失败会显示在独立检查中。是否阻止合并取决于仓库的分支保护设置。工作流不发布包，不上传日志、截图或验证目录。2026-12-15 修复隔离临时目录后，GitHub E2E run `49425004165` 七组全部 PASS。
