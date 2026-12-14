# DeepSeek Harness 会话工具箱 · Performance 01

**本地修订 · dsh-toolbox@1.0.0 · 2026-12-15 · DSH 0.2.2-rc.5**

> 合并说明：本文是合并前 `dsh-toolbox@1.0.0` 在 DSH 0.2.2-rc.5 上的性能对照记录。合并后的正式版 `0.0.1` 已将依赖与适配宿主升级到 DSH 0.3.0-rc.2（见 [package.json](../package.json) 与 [README](../README.md)）；本文的耗时、安装包大小与哈希未在新宿主上复测，仅作历史证据。

在 360 px 展开侧栏中，同一张双操作通知从 40 px 恢复到 280 px，正文从 20 行恢复为 2 行，错误提取的 3 个按钮全部消失。关闭、查看详情和更多操作仍交给原生卡片处理。新版已安装到日常桌面，重开后检测到可响应窗口。下图取自本机 Edge 中的合成页面，未目视确认已登录桌面的线上公告。

| 观察项 | UI03 | Performance 01 | 解读 |
| --- | ---: | ---: | --- |
| 12 次展开和折叠，P50 | 50.1 ms | 27.5 ms | 下降 45.1%，含强制布局读取 |
| 10 次样式表解析，P50 | 13.6 ms | 7.2 ms | 下降 47.1% |
| 单行改字 12 次的文本片段查询 | 1,440 | 12 | 每次只读受影响行 |
| 真实 Web 打开设置，P50 | 22.5 ms | 22.0 ms | 下降 0.5 ms |
| 真实 Web 打开设置，P95 | 26.9 ms | 29.8 ms | 上升 2.9 ms，输入 P95 也上升 2.8 ms |
| 安装包 | 548,514 B | 554,679 B | 增加 6,165 B，约 1.1% |

[查看原始计时、操作计数与通知几何数据](PERFORMANCE-01.samples.json) · [打开原尺寸对照图](PERFORMANCE-01-notices.png)

本次沿用 UI03 交互和包版本，按 P0 通知保护、P1 局部更新、P2 回归与交付归类。此前完整性能方案原文未能核实，以下列出本次实际执行的范围、工程既有门槛和本次新增的回归断言，不对缺失的条款作达标推断。旧版安装说明和验收记录中的包哈希、分组数量及空稿行为只适用于各自的历史构建。

## P0　通知为什么被挤成竖排

UI03 把设置区首行的整个后代树当成状态按钮来源。只要一个按钮有可访问名称，且没被菜单、对话框等少数条件排除，就可能被复制到图标栏并隐藏原件。公告正文的 `role=status` 与关闭、操作按钮可以是兄弟节点，单查正文的角色会漏掉这些按钮。另有一条更新入口回退逻辑把普通的 `aria-disabled` 属性当作身份特征。

样式侧也把包含账户菜单的盒子当作窄图标位。通知外框依赖这个盒子的宽度，40 px 卡片扣掉左右各 20 px 内边距，正文可用宽度降到 0。按钮误提取与文字竖排来自两处独立判断，必须同时修复。

![360 px 展开侧栏中，旧版通知竖排，新版通知恢复横向布局](PERFORMANCE-01-notices.png)

### 双向保护

1. **先确认所有权。** 识别 `settings.launcher.notifications` 插槽、前后台卡片、状态、告警和弹出层，保留完整原生子树。关闭与操作按钮无需位于正文内部。正常主按钮内用于播报的徽标不会改变主按钮身份。如果同一底部容器另含独立告警，保留整个容器。
2. **再确认来源。** 只检查 `sidebar.settings` 首行的直接按钮。核对可访问名称、隐藏图形及文字标签结构，支持更新错误圆点，排除弹出、按压、展开、隐藏、不可交互和其他角色。单独出现 `aria-disabled` 不会触发隐藏。代理点击时再次核对归属、连接和禁用状态。候选不满足约定时保留宿主处理。
3. **分开通知与图标的宽度。** 保留 46 px 活动栏、36 px 图标按钮及底部 4 px 间距。只在通知插槽有内容时启用行内尺寸容器。正式通知外框从实测 x=52 px 处展开，最大 280 px。浏览器根据可用宽度排版，无脚本轮询测宽。通知的顺序、显隐、焦点和处理器归宿主管理。
4. **防止样式影响其他页面。** 活动栏规则共享一个 DS Bot 保护条件。按钮先匹配类型和交互状态，再解析结构列表。账户图标限定触发路径。未按公告文案、屏幕坐标、CSS Modules 哈希或用户截图内容识别控件。图标位置只决定布局。

关键实现可查 `src/shared/dom-probes.js:10`、`src/sidebar/sidebar-entry.js:78`、`src/sidebar/sidebar-entry.js:262`、`src/sidebar/sidebar-entry.js:291`、`src/sidebar/sidebar-entry.js:678`、`src/sidebar/sidebar-entry.js:1046` 和 `src/styles/activity-bar.js:128`、`src/styles/activity-bar.js:428`、`src/styles/activity-bar.js:1014`。宿主对照了同版本的 AccountMenu、AccountNotifications、SettingsRoot、DesktopUpdateIndicator 和 SidebarRoot。

### 相同页面、相同按钮、相同公告

| 360 px 展开栏 | 原生，工具箱样式关闭 | UI03 启用 | Performance 01 启用 |
| --- | ---: | ---: | ---: |
| 卡片宽 × 高（px） | 280 × 146 | 40 × 598 | 280 × 146 |
| 正文宽度（px） | 240 | 0 | 240 |
| 正文行数 | 2 | 20 | 2 |
| 关闭按钮宽度（px） | 18 | 0 | 18 |
| 关闭中心命中 | 是 | 否 | 是 |
| 两个操作按钮宽度（px） | 83 / 73 | 0 / 36 | 83 / 73 |
| 错误代理图标数 | 0 | 3 | 0 |

| 侧栏宽 | 卡片宽 | 正文宽 | 行数 | 左边界 | 右边界 | 关闭宽 | 关闭中心 | 误提取 |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- | ---: |
| 300 | 236 | 196 | 2 | 52 | 288 | 18 | 命中 | 0 |
| 320 | 256 | 216 | 2 | 52 | 308 | 18 | 命中 | 0 |
| 360 | 280 | 240 | 2 | 52 | 332 | 18 | 命中 | 0 |
| 420 | 280 | 240 | 2 | 52 | 332 | 18 | 命中 | 0 |

表中距离均为 CSS 像素。启用当帧与等待字体和两次绘制回调后的几何一致。带或不带启动器外层包装均通过。后台卡片保留不可点击、移出 Tab 顺序和辅助技术隐藏状态。Enter、空格触发原生操作，关闭、主操作、更多、账户、普通设置和更新各计 1 次。禁用和移入通知后旧代理没有追加触发。卸载时仍是原来的按钮，焦点保留，几何恢复到原生值。120 次同时改动公告和主区文本时，监测到的 body.querySelectorAll 调用为 0。

## P1　把刷新限定在实际变化处

| 范围 | 更新策略 | 保留的行为 |
| --- | --- | --- |
| 工作区 | 按订阅来源合并帧内通知。成员归属和搜索索引按相关变更失效，取消全量快照序列化 | 同一对象原地改名、移动成员、主会话变化、归档和删除、未分组、外部导航与 15 秒等待保护 |
| 搜索 | 缓存每行文本，重读变更行。摘下再挂回时复查返回分支中的已缓存行 | 单行或整组复用、键值变化、歧义归属和标题变化 |
| 侧栏 | 只在值改变时写入标题和属性。固定面板跟随导航及其直接祖先变化。账户菜单按需监听 | 重建、移动后替换、固定与取消固定、Tooltip、滚轮、焦点和卸载 |
| DS Bot | 记录让活动栏暂停的标记，只监听当前标记的类名变化，切换和卸载时释放 | 整支移除、多个标记交接、原位去除类名，最后一个标记离开后恢复 |
| 中文化 | 按候选、文本归属和行维护索引。异步结果只唤醒仍在等待该片段的行 | 嵌套与双语顺序、词典原地修改、迟到回包、禁用时不遍历、恢复宿主最新原文 |

首次挂载、重新启用或结构重建仍需发现相关节点。主会话切换会改变当前视图，必须核对已挂载行。`src/sidebar/workspace-switcher.js:502`、`src/sidebar/workspace-switcher.js:556`、`src/sidebar/workspace-switcher.js:690`，`src/sidebar/panel-pins.js:116`，`src/sidebar/sidebar-entry.js:911`、`src/sidebar/sidebar-entry.js:950` 以及 `src/zh/chat/guard.js:273` 给出了具体的失效和恢复路径。

### 合成宿主 · 540 批计时

Windows 10 19045 x64，Intel Core i5-12400F，12 个逻辑处理器，16 GiB 内存。Node 26.13.1，pnpm 12.26.0，Edge 159.0.4402.55 无头模式，关闭 GPU，隔离浏览器上下文。基线是上次交付的 PromptCraft UI03。旧源码 254 个文件逐一比对旧 ZIP。两个版本均使用同一份新版测试脚本。

在 1280 × 820 视口中建立 120 个工作区和 2,400 个会话，挂载 30 组、600 个带键会话行和 120 个无键搜索结果。每项每版按旧新、新旧、旧新交替执行。每轮预热 3 批后记录 9 批，每版每项共 27 批。统计量取排序后第 14 个和第 26 个观测值。下表每个耗时都是整批毫秒数。

| 操作 | 次/批 | 旧 P50 | 新 P50 | 旧 P95 | 新 P95 | 旧最大 | 新最大 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 解析样式表 | 10 | 13.6 | 7.2 | 17.3 | 13.3 | 21.9 | 14.0 |
| 展开和折叠并读布局 | 12 | 50.1 | 27.5 | 66.2 | 37.4 | 74.9 | 42.9 |
| 同宽布局通知 | 20 | 6.3 | 0.0 | 8.1 | 0.1 | 8.2 | 0.1 |
| 打开和关闭工作区菜单 | 20 | 11.0 | 0.1 | 14.1 | 0.2 | 15.9 | 0.2 |
| 原地修改会话更新时间 | 20 | 6.3 | 3.1 | 7.3 | 4.8 | 7.5 | 4.9 |
| 替换主内容子元素 | 100 | 0.4 | 0.3 | 0.5 | 0.3 | 0.6 | 0.5 |
| 连续输入，结果 DOM 保持不变 | 12 | 14.5 | 0.0 | 22.8 | 0.1 | 23.3 | 0.1 |
| 单个搜索结果原地改字 | 12 | 14.2 | 0.1 | 16.9 | 0.2 | 17.8 | 0.2 |
| 搜索中原地修改会话标题 | 8 | 9.3 | 5.6 | 12.3 | 6.7 | 13.7 | 8.2 |
| 在两组主会话之间切换 | 10 | 5.7 | 4.4 | 6.9 | 6.6 | 7.0 | 7.0 |

页面时钟测量控制器同步工作、观察器及手动排空的帧回调。展开折叠强制读取布局，其余项目不等实际屏幕刷新。表中 0.0 或 0.1 ms 受计时精度限制，不能据此计算精确倍数。搜索输入项只变更查询值，结果行变化由下面两项分别覆盖。数据不表示真实屏幕帧率或模型耗时。

### 实际调用次数

以下计数来自各轮最后一批，三轮一致。列表和全局查询统计指定对象的 querySelectorAll，文本统计对 span 的查询，锚点统计指定选择器的 querySelector，写入统计工具箱标记、ARIA 和提示的 setAttribute。这些计数不涵盖浏览器的所有内部操作。

| 操作 | 旧 → 新 | 观察项 |
| --- | --- | --- |
| 菜单 20 次 | 20 → 0，20 → 0，170 → 10 | 列表查询、全局查询、属性写入 |
| 连续输入 12 次 | 24 → 0，1,440 → 0，96 → 0 | 列表查询、文本查询、属性写入 |
| 单行复用 12 次 | 24 → 0，1,440 → 12，102 → 6 | 列表查询、文本查询、属性写入 |
| 搜索中改标题 8 次 | 16 → 0，960 → 0，68 → 4 | 列表查询、文本查询、属性写入 |
| 主区替换 100 次 | 200 → 0 | 侧栏锚点探测 |
| 主视图切换 10 次 | 10 → 10，10 → 0，290 → 240 | 列表查询、全局查询、属性写入 |
| 32 个中文化候选，正文变化 4 次 | 4 → 0，128 → 0 | 全页查询、行头查询 |
| 同一批候选，摘要变化 4 次 | 4 → 0，128 → 4 | 全页查询、行头查询 |

中文化使用本地词典和真实 MutationObserver，关闭翻译服务，单独计数并验证原文恢复。活动栏展开后的 UTF-8 CSS 从 111,203 B 降至 68,330 B，`:has(` 出现次数从 824 降到 376，事件选择器从 5,467 缩至 3,751 字符。生成的客户端总大小从 582,134 B 增至 589,054 B，增加 6,920 B，约 1.2%。CSS 文本收缩与客户端整体体积是不同指标。

## 真实 DSH Web · 324 次交互计时

通过官方 CLI 为每个本地包创建独立 Web 配置和浏览器上下文，视口 1280 × 850。每个配置先执行真实界面回归，再预热 2 轮，记录 9 轮。使用页面 performance.now()，从 beforeinput 或 click 到 MutationObserver 首次读到目标布局高度大于零。驱动等待不计入。计时不覆盖系统合成、显示器呈现、网络和模型推理。

前三轮顺序为旧新、新旧、旧新。第三轮新版出现连续慢样本，另做三轮新旧、旧新、新旧。后六个配置启动前均记录到日常桌面进程数为 0。两批均保留，无剔除、无替换。12 个独立配置，每版每项 54 次。表中 P50 和 P95 采用最近秩法，取排序后第 27 和第 52 个观测值。数值单位为毫秒。

| 动作 | 旧 P50 | 新 P50 | 旧 P95 | 新 P95 | 旧最大 | 新最大 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 输入至星光按钮可见 | 16.5 | 16.3 | 21.8 | 24.6 | 22.8 | 26.3 |
| 点击配置至设置可见 | 22.5 | 22.0 | 26.9 | 29.8 | 28.2 | 40.0 |
| 点击展开至详情可见 | 10.0 | 9.6 | 12.7 | 12.4 | 13.8 | 17.6 |

**典型交互的差异很小，慢样本仍需关注。** 三项 P50 分别下降 0.2、0.5、0.4 ms。输入与打开设置的 P95 分别上升 2.8 和 2.9 ms，两个批次均出现同方向变化。详情 P95 下降 0.3 ms，但最大值升至 17.6 ms。固定机器上的样本数量有限，进程间负载不同，无法把每次波动归因于某一条规则。后续重点观察输入和打开设置的长尾。

| 轮次 | 动作 | 旧 P50 | 新 P50 | 旧 P95 | 新 P95 |
| --- | --- | ---: | ---: | ---: | ---: |
| 1–3 | 输入至星光按钮可见 | 16.1 | 16.3 | 17.0 | 26.2 |
| 1–3 | 点击配置至设置可见 | 22.0 | 21.5 | 24.7 | 35.3 |
| 1–3 | 点击展开至详情可见 | 9.7 | 9.6 | 13.1 | 15.7 |
| 4–6 | 输入至星光按钮可见 | 16.8 | 16.6 | 21.9 | 24.1 |
| 4–6 | 点击配置至设置可见 | 23.5 | 22.4 | 27.5 | 29.6 |
| 4–6 | 点击展开至详情可见 | 10.5 | 9.7 | 12.6 | 11.4 |

开发中间版本 266ec3d6 的三项中位数曾比同期基线慢 1.3、1.2、0.8 ms。在同一隔离页面保持 JS 不变，单独替换样式，发现嵌套交互状态的匹配顺序会影响时延。最终保留悬停、按下、展开、焦点和禁用规则，先匹配 button 及其状态，再用 `:is(&)` 检查完整结构。上表只计最终包与 UI03 的独立实测。诊断性删减样式和中间版本未混入。

## P2　回归与预防

### 工程检查

| 检查 | 结果 |
| --- | --- |
| 离线冻结安装、连续两次构建 | 通过，生成的 client.js 逐字节一致 |
| 语法、lint、独立产物测试 | 218 个 JS 文件通过语法检查，oxlint 无警告，5/5 项产物测试通过，含内存重新构建比对 |
| 全量测试 | 989/989 通过，失败、取消、跳过、待办均为 0，20,436.4287 ms |
| 覆盖率复跑 | 989/989 通过，20,516.8961 ms，行 96.15%，分支 86.12%，函数 91.99%。工程门槛为行 ≥ 90%、分支 ≥ 77% |
| 本地安装包 | 155 个常规文件，其中 137 个位于 src。与工程逐项核对，pnpm 仅在包清单中省略 packageManager |
| 兼容性 | index.js、remote.js、锁文件与 UI03 一致。单个包和表单、chat-toolbox 加载行、四域配置及六个功能开关保持不变 |

### 七组浏览器检查

| 分组 | 运行环境 | 已通过的关键行为 |
| --- | --- | --- |
| smoke | 真实 DSH Web | 空稿隐藏，输入出现星光和角标，切换规则不扩大按钮，整行设置、右键配置、Tab、空格、Esc、详情只读与草稿保护。六个开关可用，关闭活动栏后刷新仍关闭，重新启用只有一份样式 |
| hub | 模拟宿主 | 专家、技能、连接器、窄屏、键盘、提示、校验与独立配置保存 |
| workspace | 模拟宿主 | 四档宽度、菜单、滚轮、行内改字、单行与整组重插、侧栏替换及卸载 |
| sidebar-icons | 模拟宿主 | 七个控件、八个展开折叠及过渡时刻。浏览器鼠标输入验证账户、面板和状态图标悬停、按下、移出与禁用。另检验键盘焦点、展开态、账户命中和次要操作 |
| sidebar-footer | 模拟宿主 | 46 px 活动栏、图标居中、无重叠，Remote 到更新、更新到账户的间距均为 4 px |
| sidebar-notices | 模拟宿主 | 四档通知宽度、前后台、点击与键盘、节点复用、流式变更、DS Bot 交接和卸载恢复 |
| sidebar-performance | 模拟宿主 | 工作区查询、写入、锚点探测、局部中文化、恢复和布局约束 |

UI03 的 30 × 30 px 主按钮、15 × 15 px 角标、右伸 3 px 和底伸 4 px 保留。规则弹窗底部只显示整行「PromptCraft 设置」，右键保留「配置提示词」。纯空白、仅命令或引用时隐藏控件，有正文才显示。空白与引用组合、导航失败和重试等分支由组件测试覆盖，界面操作另由 Web 冒烟测试覆盖。

**长期防回归。** 本次将通知与性能分组接入 `e2e/isolated.mjs` 的 `all`。现有 `.github/workflows/e2e.yml` 已调用该入口，属于独立提示性检查。本地已运行七组，未触发远端 CI。耗时用于跟踪，稳定的操作次数用于自动断言。关键门槛包括菜单全局查询为 0，搜索单行改字 12 次只查询 12 次文本，主区替换 100 次不探测侧栏锚点，4 次摘要变更只查 4 个行头。具体命令见 `e2e/README.md`。

| 发现的边界 | 修复及长期回归位置 |
| --- | --- |
| 通知动作与状态控件结构相同，按钮内也可能带状态徽标 | `tests/sidebar/sidebar-entry.test.js:559` 与 `tests/sidebar/sidebar-entry.test.js:600` 校验两个方向，禁止首行递归搜按钮 |
| 搜索结果摘下、改字后再挂回可能保留旧归属 | `e2e/workspace-dom.mjs:182` 覆盖单行和整组，复查归属和可见性 |
| 导航移入新滚动容器后替换，旧监听可能失效 | `tests/client-ui.test.js:1739` 覆盖导航和整列迁移，检查监听跟随新祖先 |
| DS Bot 主区域整支移除或仍有第二个标记 | `e2e/sidebar-notices.mjs` 检查先暂停、最后一个标记移除后才恢复 |
| 原位去除 .bt-leftcol 类名后持续暂停 | `tests/sidebar/sidebar-entry.test.js:721` 及通知浏览器组覆盖局部监听切换和释放，未给整个 body 添加 class 监听 |
| 状态规则被删或只剩脚本事件 | `tests/client-ui.test.js:821` 检查规则结构，`e2e/sidebar-icon-stability.mjs:316` 使用浏览器指针命中并读取实际样式 |
| 中文化误读正文、改写过期或禁用后继续遍历 | `tests/zh/chat-zh.test.js:853` 起覆盖增量刷新、嵌套归属、晚到配置和移除复用 |

### 日常桌面更新记录

用户正常退出后，两次核对桌面进程数为 0。确认 UI03 安装摘要与本地依赖指向，使用当前 Windows 用户的 DPAPI 对 5 个配置或依赖文件及 3 个现有工具箱数据文件做本地加密备份。解密比对 8/8 一致，安装前再次复查。密文只保留在工程的私有验证目录，不随本次归档分发。

官方 Electron 管理器以 `--ignore-scripts` 安装已测包，退出码 0。启动前确认 155/155 项安装内容与包内字节相同。依赖清单只变更 dsh-toolbox 的本地文件引用，工作区设置、配置补丁及 3 份工具箱数据与备份一致。安装产生的锁文件及宿主生成的 cordis.yml 不在这 5 项不变性断言内。原版 dsh-chat-toolbox@4.1.0 仍链接原目录并停用。用同版本官方读取和组合逻辑得到唯一启用行，ID 为 chat-toolbox，来源为 dsh-toolbox。

已正常重开桌面版。检查时有 5 个进程、1 个可响应主窗口、1 个渲染进程，客户端摘要与交付包一致。以上分别验证磁盘安装、加载配置和窗口响应。未操作已登录 GUI，没有目视核验线上账户实际下发的公告。没有向真实聊天发送消息、调用模型、主动连接外部 MCP、发布 npm 包、提交或推送 Git。

**保留安装路径。** 日常配置持久引用 `artifacts/performance-01/dsh-toolbox-1.0.0.tgz`，请保留原位。若需回退，先正常退出桌面，使用同一官方桌面管理器重新选择此前单独保留的 `artifacts/promptcraft-ui-03/dsh-toolbox-1.0.0.tgz`。核对只启用新版包名一次、原版保持停用，再重开。回退到 UI03 会重新带回这里复现的通知问题。不要覆盖或移动任一归档。

## 复现实测

### 构建身份

| 文件 | SHA-256 |
| --- | --- |
| UI03 源码 ZIP | `cfbdb2232ba6eea67436bca4dcc45be71107703e1ebb8f70047cff46aadda037` |
| UI03 客户端 | `06a75019889610e048aca66614f52221468cd93a0b6a3bac218d32ca838f0390` |
| UI03 安装包 | `bdbd7f162c2cb11b4816fadf6092c1f2a2306e5f53867618d7685bcedadef1be` |
| Performance 01 客户端 | `f4737e6308b7cc4724ed857050a0975ebfc4b249edd6627b7c05b00a2ec36018` |
| Performance 01 安装包 | `a01763d5bd139bd16aad9a41a65deb91dac48cc4d6ec3412c0b78a5db199f48d` |

源码 ZIP 附带本报告、截图、原始样本、锁文件和测试。安装包和历史基线另存。源码 ZIP 的校验值与独立重建记录见交付目录中的 `SHA256SUMS.txt`。只需核对本次统计时，直接使用下方的原始数据复算命令。重新采集旧新对照还需要旧版源码和安装包。

### 工程与双版本采集

以下使用 Windows PowerShell 5.1。以新版解压后的工程根为当前目录。准备同版本 Node、pnpm、DSH 和 Edge，依赖缓存齐全时可离线冻结安装。浏览器组从本地包新建隔离 Web 配置，其运行依赖可能需要公共包源。单独解压的旧版根目录应含 package.json 和 client.js。下例沿用本机的项目相对目录，重现时按实际位置调整前三个路径。使用全新构建目录，保留已有归档。

```powershell
$ErrorActionPreference = 'Stop'
$oldRoot = (Resolve-Path -LiteralPath '.validation/source-promptcraft-ui-03-check/FK-dsh-chat-toolbox').Path
$oldPkg = (Resolve-Path -LiteralPath 'artifacts/promptcraft-ui-03/dsh-toolbox-1.0.0.tgz').Path
$newPkg = (Resolve-Path -LiteralPath 'artifacts/performance-01/dsh-toolbox-1.0.0.tgz').Path
$env:TEMP = $env:TMP = (New-Item -ItemType Directory -Force -Path '.validation/test-tmp').FullName
$expected = Get-Content -LiteralPath 'docs/PERFORMANCE-01.samples.json' -Raw -Encoding UTF8 | ConvertFrom-Json
if ((Get-FileHash -LiteralPath $oldPkg).Hash -ne $expected.baseline.packageSHA256) { throw 'UI03 package mismatch' }
if ((Get-FileHash -LiteralPath $newPkg).Hash -ne $expected.candidate.packageSHA256) { throw 'Performance 01 package mismatch' }
if ((Get-FileHash -LiteralPath (Join-Path $oldRoot 'client.js')).Hash -ne $expected.baseline.clientSHA256) { throw 'UI03 client mismatch' }
foreach ($dir in @($oldRoot, (Get-Location).Path)) {
    Push-Location -LiteralPath $dir
    try {
        pnpm install --frozen-lockfile --offline
        if ($LASTEXITCODE -ne 0) { throw 'Offline install failed' }
    } finally { Pop-Location }
}
foreach ($step in @('build','build','check','lint','test','coverage')) {
    pnpm run $step
    if ($LASTEXITCODE -ne 0) { throw $step }
    if ((Get-FileHash -LiteralPath 'client.js').Hash -ne $expected.candidate.clientSHA256) { throw 'Client drift' }
}
node --test tests/artifact.test.js
if ($LASTEXITCODE -ne 0) { throw 'Artifact regression' }
$measure = (Resolve-Path -LiteralPath 'e2e/sidebar-notices.mjs').Path
foreach ($dir in @($oldRoot, (Get-Location).Path)) {
    Push-Location -LiteralPath $dir
    try {
        node $measure --measure
        if ($LASTEXITCODE -ne 0) { throw 'Notice geometry' }
    } finally { Pop-Location }
}
node e2e/sidebar-performance.mjs $oldRoot
if ($LASTEXITCODE -ne 0) { throw 'Synthetic A/B' }
$env:E2E_TIMINGS = '1'
$i = 0
foreach ($label in $expected.method.web.order) {
    $i++
    $file = if ($label -eq 'before') { $oldPkg } else { $newPkg }
    $mode = if ($i -eq 2) { 'all' } else { 'smoke' }
    node e2e/isolated.mjs $file $mode
    if ($LASTEXITCODE -ne 0) { throw ('Web profile ' + $i) }
}
```

复测时不要同时构建其他项目。原实测分别在 03:52:14 和 03:55:43（UTC+8）开始两批采样，后半段在日常桌面已退出时进行。输出中 `Notice geometry` 给出几何，`PromptCraft samples in ms` 给出每个配置的原始计时。浏览器隔离目录仅用于本机诊断，勿打包分享。

### 直接从样本复算

在源码根目录运行以下 PowerShell 片段。取排序后第 ceil(p × n) 项，按 1 起算。两种场景分别比较原始样本和统计表，任何一项不一致都会报错。

```powershell
$check = @'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const data = JSON.parse(readFileSync('docs/PERFORMANCE-01.samples.json', 'utf8'))
for (const type of ['synthetic', 'web']) {
  const rows = type === 'web' ? data.web : data.synthetic.runs
  const table = data[type + 'Stats']
  for (const [key, stats] of Object.entries(table)) {
    for (const label of ['before', 'after']) {
      const values = rows.filter(r => r.label === label).flatMap(r =>
        type === 'web' ? r.samples[key] : r.measurements[key].samples).sort((a,b) => a-b)
      assert.equal(values.length, type === 'web' ? 54 : 27)
      const rank = p => +values[Math.ceil(p * values.length) - 1].toFixed(3)
      assert.deepEqual([rank(.50), rank(.95), rank(1)], [stats[label].p50, stats[label].p95, stats[label].max])
      console.log(type, key, label, values.length, rank(.50), rank(.95), rank(1))
    }
  }
}
'@
node --input-type=module -e $check
if ($LASTEXITCODE -ne 0) { throw 'Sample summary mismatch' }
```
