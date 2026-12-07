![展示已发送用户消息被一键撤回并回填至输入框、附带撤销提示条的示意图](preview.svg)

## 对话区英文中文化

对话区域常常是「中文界面 + 英文内容」：思考折叠预览（`思考 · Let me get the recipe…`）、工具调用标题与摘要（`工具调用 · image_recipes`）、运行命令说明（`运行命令 · Find images plugin config`）、行内报错（`Error: No image model is configured`）、上下文来源（`上下文注入 · runtime-context`）。

插件把这些英文实时显示为中文，且不替换任何官方聊天渲染器：

- **词典优先**：固定标识符（`runtime-context`、`image_recipes`、`builtin:desk-figurine` 等）本地解析，零请求；用户词条放在 `%USERPROFILE%\.dsh\chat-toolbox\chat-zh.json`。
- **自由文本机翻**：调用 Host 的可选翻译服务，按 350ms 静默窗口批量提交，单批最多 20 条，逐条缓存；并发 2 批、每分钟 8 批。单条失败不会拖垮整批。
- **默认双语**：在行下追加一行灰色译文；`zh` 模式直接替换行文本，切回、关闭或卸载时逐条还原。
- **会话头三态按钮**：双语 → 仅中文 → 关，通过 `chatZh` / `chatZhMode` 持久化。
- **尽力而为的锚点**：只认 `data-variant`、`data-context-source`、`data-context-summary` 语义属性；未来 DSH 若改动结构，守则保持静默待命。