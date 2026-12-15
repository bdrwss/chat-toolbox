# 会话工具箱 0.0.3 合成性能对照

**日期**：2026-12-15　**对象**：`dsh-chat-toolbox` 0.0.3（`main` `93538cc`，含 `b311066` 侧边栏账户图标/lane 重构）　**基线**：合并前的 `dsh-toolbox` 1.0.0 源码（`C:\Users\ASUS\Documents\FK-dsh-chat-toolbox`，即 [PERFORMANCE-01](PERFORMANCE-01.md) 的 Performance 01 候选）。

本文只做**同机合成负载 A/B**，不替代 [PERFORMANCE-01](PERFORMANCE-01.md) 的完整真实宿主研究；PERFORMANCE-01 的 DSH 0.2.2-rc.5 数据保持历史原样。0.0.3 在 DSH 0.3.0-rc.2 真实宿主上的端到端时延本轮**未重测**。

## 方法

- 从 `main`（`93538cc`，工作树干净）执行：

  ```powershell
  $env:E2E_BROWSER = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
  node e2e/sidebar-performance.mjs 'C:\Users\ASUS\Documents\FK-dsh-chat-toolbox'
  ```

- 脚本用本机 Chrome `159.0.8154.58` 无头 CDP，3 轮、每标签每轮 9 个样本（先预热 3 次），before/after 每轮交替顺序；`before` = FK 1.0.0 源码，`after` = 当前 0.0.3 源码。
- Node v26.13.1，Windows 10 x64；退出码 0，after 的查询次数硬断言全部通过。原始输出（含每个样本）见 [performance-0.0.3.samples.json](performance-0.0.3.samples.json)。
- 分位数取排序后第 `ceil(p × n)` 项（n = 27 样本/标签），单位毫秒。

## 结果（每个样本的耗时，ms）

| 负载（每次样本循环次数） | before p50 / p95 / max | after p50 / p95 / max |
| --- | --- | --- |
| `parseCSS` 样式表解析（10） | 7.1 / 9.4 / 9.5 | **5.8 / 7.5 / 7.7** |
| `toggleLayout` 展开/折叠（12） | 25.7 / 38.5 / 40.1 | **24.2 / 29 / 36.6** |
| `layout` 布局（20） | 0 / 0.1 / 0.1 | 0 / 0.1 / 0.1 |
| `menu` 菜单（20） | 0.1 / 0.2 / 0.2 | 0.1 / 0.2 / 0.2 |
| `catalog` 目录更新（20） | 3.4 / 4.7 / 4.9 | **3.2 / 3.7 / 4.1** |
| `stream` 正文流式更新（100） | 0.3 / 0.4 / 0.8 | 0.3 / 0.4 / 0.4 |
| `search` 搜索改字（12） | 0 / 0.1 / 0.1 | 0 / 0.1 / 0.1 |
| `recycle` 单行复用（12） | 0.1 / 0.2 / 0.2 | 0.1 / 0.1 / 0.1 |
| `searchCatalog` 目录搜索（8） | 6.1 / 10.4 / 11.8 | **5.8 / 7.2 / 7.3** |
| `switchView` 切换视图（10） | 4.6 / 6.3 / 7.3 | 4.4 / 6.7 / 8 |

**静态产物**：活动栏样式 `cssBytes` 68,330 → **62,276**（−6,054，约 −8.9%）；`:has(` 出现次数 376 → **350**；事件选择器长度 3,751 → **3,000**。几何 collapsed 46 / expanded 320 / inset 46 前后一致。

**after 的调用次数（最后一轮最后样本，硬断言通过）**：

| 负载 | list | spans | global | probes | writes |
| --- | ---: | ---: | ---: | ---: | ---: |
| parseCSS / toggleLayout / layout / catalog / stream / search | 0 | 0 | 0 | 0 | 0 |
| menu | 0 | 0 | 0 | 0 | 10 |
| recycle | 0 | 12 | 0 | 0 | 6 |
| searchCatalog | 0 | 0 | 0 | 0 | 4 |
| switchView | 10 | 0 | 0 | 0 | 240 |

**通知几何**（`node e2e/sidebar-notices.mjs --measure`，0.0.3 源码）：启用前 `width 280 / body 240 / height 146 / lines 2 / left 10 / right 290 / hit true`；启用后与稳定后 `width 280 / body 240 / height 146 / lines 2 / left 57 / right 337 / hit true`。与 1.0.0 的 `left 52 / right 332` 相比整体右移 5 px（侧栏图标列改动所致），宽度、正文宽度、行数与可点击性不变，无竖排/裁切。

## 解读

- 0.0.3 的侧边栏重构没有带来合成负载回归；样式解析与展开/折叠的 p50/p95 均下降，目录更新与目录搜索小幅下降，其余持平（差异在测量噪声范围内）。
- 查询次数保持既有门槛：布局/菜单/目录/流式/搜索均为 0 次整表查询，菜单写入 10 次、复用行 span 12 次、视图切换 10 次 list 查询与 240 次写入——与脚本的 after 断言一致。
- **局限**：这是无头 Chrome 中的合成控制器/观察器负载，不代表 DSH 0.3.0-rc.2 真实宿主的帧耗时；真实宿主再测（含 `E2E_TIMINGS=1` 的隔离 Web smoke 采样）仍是后续工作。
