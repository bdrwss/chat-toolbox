![Illustration showing a sent user message being recalled into the composer with an undo toast](preview.svg)

## Conversation Chinese layer

The conversation area mixes Chinese chrome with English content: collapsed reasoning previews (`思考 · Let me get the recipe…`), tool-call titles and summaries (`工具调用 · image_recipes`), shell command descriptions (`运行命令 · Find images plugin config`), row errors (`Error: No image model is configured`), and context producers (`上下文注入 · runtime-context`).

The plugin shows that English in Chinese, live, without replacing any shipped chat renderer:

- **Dictionary first** — fixed identifiers (`runtime-context`, `image_recipes`, `builtin:desk-figurine`, …) resolve locally with no request; user entries live in `%USERPROFILE%\.dsh\chat-toolbox\chat-zh.json`.
- **Machine translation for prose** — the Host's optional translator service, called in debounced batches of at most 20 fragments, cached per fragment, two batches in flight and eight per minute. One failed fragment never drops the rest of the batch.
- **Bilingual by default** — one grey line under the row; `zh` mode replaces the row text and restores it on switch-back, disable, or unmount.
- **Header toggle** — 双语 → 仅中文 → 关, persisted through `chatZh` / `chatZhMode`.
- **Best-effort anchors** — rows are found through `data-variant`, `data-context-source`, and `data-context-summary`; if a future DSH build drops them the guard stays passive.