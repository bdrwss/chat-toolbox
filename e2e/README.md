# 会话工具箱浏览器回归

在项目根目录执行以下命令。第一个参数必须是本机可信的 `dsh-chat-toolbox` npm 归档的**绝对路径**。省略分组时执行 `all`。

```text
node e2e/isolated.mjs <绝对路径.tgz> [smoke|advisor-review|hub|workspace|sidebar-icons|sidebar-footer|sidebar-notices|sidebar-performance|touch-ime-scale|all]
```

## 第八阶段新增检查

> 设备说明：当前没有实体触控设备。`touch-ime-scale` 仅验证浏览器触摸事件和布局边界，触控硬件专属功能留待取得设备后开发。

- `smoke` 在真实 DSH Web 中切换侧边栏，等待设置保存后重载并验证。设置 `E2E_TIMINGS=1` 后，每项交互先预热两轮，再记录九轮耗时。
- `advisor-review` 使用本地模拟服务。检查多模态二级页开关、返回键、选择器关闭回焦、主模型与顾问配置隔离、编程工具和窄屏发送按钮。只输出控件几何和断言，不输出对话。
- `hub` 补充分类搜索、快捷键、保存失败重试、长模型名、计时期间输入选区、减少动态效果和触控。使用设备比例和等效 CSS 视口模拟桌面缩放。
- `touch-ime-scale` 使用 CDP 触摸输入、`Input.imeSetComposition` 中文组合输入和 1 至 3 倍设备比例检查开关弹窗。
- `node e2e/effort-dom.mjs` 单独检查推理滑块的拖动、键盘、保存和失败回滚。

## 准备和运行

- 使用 Node.js 22+、PATH 中的 `dsh` 0.3.0-rc.2 和 pnpm。Windows 使用 npm 生成的 `dsh.ps1`，Linux 使用 `dsh`。项目固定 pnpm 12.26.0。
- 使用现有的 Edge、Chrome 或 Chromium。自动查找失败时，将 `E2E_BROWSER` 指向浏览器可执行文件的绝对路径。
- 在项目中运行过 `pnpm install --frozen-lockfile` 即可提供 esbuild、React 和 React DOM。脚本用 Node 内置 WebSocket 驱动 Chromium DevTools，不下载浏览器。
- 归档需包含 `client.js`、`src/` 和插件清单。无需发布 npm 包、安装系统软件、登录 DSH 或提供模型密钥。安装归档时 pnpm 可能需要从公共源下载运行依赖。

Windows PowerShell 示例，按实际文件名修改路径。

```powershell
$version = (Get-Content -Raw -Encoding UTF8 -LiteralPath './package.json' | ConvertFrom-Json).version
$package = (Resolve-Path -LiteralPath "./artifacts/dsh-chat-toolbox-$version.tgz").Path
node e2e/isolated.mjs $package all
```

Linux 示例，可单独运行真实界面冒烟。

```bash
version=$(node -p "require('./package.json').version")
node e2e/isolated.mjs "$PWD/artifacts/dsh-chat-toolbox-$version.tgz" smoke
```

已有归档时无需重新构建。需要自行制作本地归档时，可先运行 `pnpm build`，创建 `artifacts/` 目录，再运行 `pnpm pack --pack-destination artifacts`。

## 分组和检查范围

| 分组 | 浏览器中的检查 |
| --- | --- |
| `smoke` | 真实 DSH Web。空稿不显示星光或规则角标。输入后验证两个提示、右下角 15 像素正方形角标、无箭头、独立点击区域和 Esc 关闭。验证底部只有「PromptCraft 设置」一项，点击行末或按 Tab、空格均能进入设置。核对档位、四行摘要和草稿保留。右键菜单可切换规则和配置提示词。检查详情展开、内置提示词只读和收起。清空草稿后两按钮消失。打开「开关设置」，核对全部开关存在、六项可编辑、Esc 后焦点回到入口。活动栏关闭后样式释放，刷新后保持关闭，再开启时仅有一份样式，全程增强开关保持开启。 |
| `advisor-review` | 真实 DSH Web 连接本机模拟模型。检查顾问路由、手动咨询、回传、历史卡片、验收清单、编程记录预览和清除，以及临时 Git 工作区的问题核实。 |
| `hub` | 使用模拟专家和技能数据。真实下载专家 JSON 并回读，检查导入预览、取消、跳过冲突、确认覆盖和失败重试。检查窄屏布局、焦点、提示、表单校验、快捷键取消、工具开关即时保存、翻译卡片独立保存和强制颜色下的按钮文字。模拟设置写入只保留在页面内存中。 |
| `workspace` | 在 300、320、360、420 像素下检查工作区按钮及间距、菜单和滚轮切换、行内改字、搜索行及整组离开 DOM 后改字再挂回、侧栏重建与卸载。 |
| `sidebar-icons` | 对比展开、折叠和过渡时的图标位置、大小、焦点、展开态和账户点击区域。通过浏览器鼠标输入检查账户、面板、状态按钮的悬停、按下、移出和禁用样式。 |
| `sidebar-footer` | 检查 46 像素侧栏中的底部按钮居中、4 像素间距、互不重叠及提示位置。 |
| `sidebar-notices` | 保留账户通知卡片、前后台状态和原生按钮。检查四档宽度、操作命中、键盘、隐藏、DS Bot 整支移除、多标记交接及原位移除类名、更新来源复用、正文流式刷新和卸载。 |
| `sidebar-performance` | 在模拟 Windows 框架中校验折叠几何、菜单与工作区查询次数、搜索行复用，以及中文化局部更新和原文恢复。 |
| `touch-ime-scale` | 触摸打开和收起开关弹窗，验证中文组合输入取消与提交，检查固定 CSS 宽度和浏览器缩放等效视口下的边界。 |
| `all` | 顺序执行以上九组。常规断言失败后继续下一组，最终返回失败状态。 |

其他六组使用归档中的组件和模拟宿主，不启动 DSH Web。只调试工作树中的模拟组件时，也可以直接运行 `node e2e/hub-dom.mjs`、`node e2e/workspace-dom.mjs`、`node e2e/sidebar-icon-stability.mjs` 或 `node e2e/sidebar-footer-spacing.mjs`。这些直接入口不加载归档，也不访问 DSH。

`pnpm run test:e2e <绝对路径.tgz>` 等价于 `smoke`。运行前设置 `E2E_TIMINGS=1` 可额外预热两次，再采集九组输入草稿到按钮启用、打开设置、展开详情的耗时。只输出毫秒数。

## 性能对照与回归

直接运行 `node e2e/sidebar-notices.mjs` 检查合成公告。仅测几何时，在旧版和新版各自的源码根目录运行同一份新版脚本 `node <新版源码绝对路径>/e2e/sidebar-notices.mjs --measure`。它从当前目录加载被测组件，输出插件启用前、启用后和两帧稳定后的数据。该参数仅供直接运行时对照，隔离包的 `all` 始终执行全套断言。在工程根运行 `node e2e/sidebar-performance.mjs` 检查当前源码，也可在命令末尾传入已离线安装依赖的可信旧源码根目录。仅直接入口接受基线目录。双版本在同一浏览器内轮换先后顺序，每项每轮预热 3 批、记录 9 批，共 3 轮。输出 JSON 中的 `cycles` 为每批操作数，`samples` 为每批毫秒数，`callsLastSample` 为本轮最后一批计数。它测量同步工作、观察器和手动排空的帧回调，折叠项强制读取布局。它不测屏幕实际帧率、网络或模型延时。

CI 通过 `all` 检查安装包的行为和次数。布局、菜单、未改归属的目录更新、连续输入及单行文本复用均不能查询整张列表。100 次主内容替换不探测侧栏锚点，12 次行内改字只查询 12 次文本片段。32 个中文化候选中，4 次正文更新不查询行头，4 次摘要更新只查询 4 个行头，均不全页扫描。耗时受机器和负载影响，仅用于对照。

## 隔离和故障定位

每次运行都会在 `.validation/e2e-*/` 新建用户目录、`DSH_HOME`、web profile、工作区与缓存。各平台均在系统临时目录下新建独立的 `dsh-e2e-*` 目录，供临时文件和浏览器使用。请保留系统默认的临时目录位置。将临时目录设在深层项目路径下时，Windows 浏览器可能取消文件下载，Linux 浏览器可能因套接字路径过长而无法启动。

脚本通过 `dsh --profile web --dump-config` 初始化配置，使用 [profile-patch.yml](profile-patch.yml) 跳过首次启动界面，并指定独立工作区。随后调用 `dsh plugin --profile web add` 安装本地归档，禁用安装脚本。

`smoke` 和 `advisor-review` 各自启动绑定到 `127.0.0.1` 随机端口的 `dsh web`，`all` 包含这两组。启动认证信息只在进程内存中传给私密浏览器上下文。默认不打印 DSH 原始输出、页面文本或异常详情，不保存截图。`smoke` 不发送聊天消息，已有草稿会导致检查失败。`advisor-review` 仅在隔离会话中向本机模拟服务发送合成样例。

单独验证宿主事件时，运行 `node e2e/advisor-loop.mjs <DSH 依赖目录>`。脚本使用真实会话循环、模拟模型和模拟命令输出，检查转入后台的测试保持未验证、前台重试后更新为已验证。它不会执行模型提供的命令。

正常退出、异常和可捕获的中断均会关闭本次启动的浏览器及服务进程树。隔离目录保留在本地，工作区的模拟几何测量写入本次目录下的 `artifacts/`。请勿分享整个运行目录。强制终止系统进程或断电时，退出钩子可能无法运行。

退出码 `0` 表示通过，`1` 表示初始化或回归失败，`64` 表示参数错误。排查时先查看最后一个阶段名，再单独重跑该组；设置 `E2E_DEBUG=1` 可在失败时输出底层错误与 Chrome stderr 尾部（可能含本机路径，请勿公开分享日志）。安装阶段检查 CLI 与 pnpm 是否可用、归档内容和依赖源连通性。浏览器阶段检查 `E2E_BROWSER`。无需复制认证信息或打开调试日志。

## CI

[独立 E2E 工作流](../.github/workflows/e2e.yml) 在面向 main 的 PR、main 推送和手动触发时使用 Ubuntu（`ubuntu-latest`，2026-12-15 实际为 ubuntu-26.04 镜像，自带 Chrome 158）、Node 22 及固定版本的 DSH。它构建本地归档，在运行器临时前缀中准备 CLI，随后执行 `all`。工作流与主 CI 分开，失败会显示在独立检查中。是否阻止合并取决于仓库的分支保护设置。工作流不发布包，不上传日志、截图或验证目录。2026-12-15 修复隔离临时目录后，GitHub E2E run `49425004165` 七组全部 PASS。
