# dsh-chat-toolbox

[![CI](https://github.com/bdrwss/chat-toolbox/actions/workflows/ci.yml/badge.svg)](https://github.com/bdrwss/chat-toolbox/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/bdrwss/chat-toolbox?label=release)](https://github.com/bdrwss/chat-toolbox/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/bdrwss/chat-toolbox/total?label=downloads)](https://github.com/bdrwss/chat-toolbox/releases)

Chat toolbox for DeepSeek Harness — one plugin for **message recall** (with file restore and undo), **prompt enhancement** (the **PromptCraft** sparkle button in the composer, with rules, custom model/prompt profiles, and context controls), an optional **VS Code-style sidebar activity bar**, optional **slash-menu Chinese descriptions**, an optional **conversation Chinese layer** that shows English chat text in Chinese live, and a **workspace hub** for experts, skills, and MCP connectors. The runtime tools can be used independently; the hub and MCP surfaces degrade when their Host services are absent.

The former `@local/chat-toolbox` carried recall, the activity bar, and the two Chinese layers; the former `@local/prompt-enhancer` (UI name **PromptCraft**) carried prompt enhancement. They are now one npm package — `dsh-chat-toolbox` — with one Loader row, so installing this plugin gives you all of them and there is no second package to enable. MCP management edits the profile's `@deepseek-ai/dsh-mcp-manager` row; experts and skills use their respective DSH registries and user directories.

A task-oriented walkthrough — installation, the **Chat toolbox** and **PromptCraft** settings, the **Experts · Skills · Connectors** hub, and every feature — is in [docs/GUIDE.en.md](docs/GUIDE.en.md) (English) and [docs/GUIDE.md](docs/GUIDE.md) (中文). Note: the detailed guides predate the hub move and still show MCP under Settings; the current entry is **Experts · Skills · Connectors → Connectors**.

Formerly `@local/message-recall-pro` and then the local-scope `@local/chat-toolbox`; see [Upgrading from `message-recall-pro`](#upgrading-from-message-recall-pro) and [Upgrading from `@local/chat-toolbox`](#upgrading-from-localchat-toolbox). Coming from the standalone enhancement plugin? See [Upgrading from `@local/prompt-enhancer`](#upgrading-from-localprompt-enhancer).

## Installation

Built for the DSH 0.2.2-rc.5 line. One package installs everything — the Host plugin, the merged Remote contract, both settings sections, and the committed `client.js` browser bundle, so installing needs no local build. If you previously installed `@local/prompt-enhancer`, remove that entry first: this package supersedes it (see [Upgrading from `@local/prompt-enhancer`](#upgrading-from-localprompt-enhancer)).

**From npm (recommended).** In DSH open **Plugins → Add plugin** and enter the package name:

```
dsh-chat-toolbox
```

The plugin's page then carries a **Versions** section: once a newer release is published, an **Update** button installs it in place and tells you when a restart is needed. Append `@<version>` to install an exact version.

**From Git.** In DSH open **Plugins → Add plugin** and enter:

```
git+https://github.com/bdrwss/chat-toolbox.git
```

Append `#<commit-sha>` to pin an exact revision. Git installs update from the plugin market's **Discover** tab rather than the page's Versions section. Enable the plugin, then open a new session.

**From a local checkout (development).**

```powershell
git clone https://github.com/bdrwss/chat-toolbox.git
cd chat-toolbox
npm install
```

Then choose **Plugins → Add plugin** and select that directory. A local directory install links the checkout, so delete nothing afterwards, and rebuild with `npm run build` after changing anything under `src/`.

**From a release tarball.** Download `dsh-chat-toolbox-X.Y.Z.tgz` from [Releases](https://github.com/bdrwss/chat-toolbox/releases), then paste its URL or local path into **Plugins → Add plugin**. Tarball installs show no Versions section; upgrade by installing the newer tarball the same way.

## Using the plugin

![Where the toolbox tools appear: sidebar activity bar, recall on a sent message, recall last message in the header, undo toast](docs/usage.png)

Annotated layout sketch (not a live capture; source: [docs/usage.svg](docs/usage.svg)): ① sidebar activity bar ② recall on a sent message ③ recall last message in the session header ④ undo toast. It draws the toolbox surfaces only — the composer's sparkle button and the PromptCraft settings page are not in it.

- **Enable it** in the plugin list after installing and open a new session. If the recall buttons, the activity bar, or the composer's sparkle button do not appear, restart DSH once — the client bundle is loaded at startup.
- **Recall a message**: the recall icon sits next to **Copy** on every user message; the session header offers **Recall last message**; pending steering messages get a compact bar above the composer. Recalling restores the files that message changed and archives the original session.
- **Enhance a prompt**: with text in the composer, click the sparkle button at its right. The rewritten draft replaces what you typed, the button turns into an undo icon, and right-clicking it opens **Configure prompt**.
- **Undo** a recall from the overlay toast, until you send a new message. A prompt enhancement has its own inline undo on the sparkle button.
- **Settings and workspace hub**: **Settings → Chat toolbox** owns the toolbox tools and retention limits (`maxMessages`, `maxRedo`, `maxAgeDays`, `pruneOnLimit`, `pruneOnStartup`, `pruneIntervalMinutes`, `persist`), and **Settings → PromptCraft** owns enhancement profiles and context controls. The left-navigation **Experts · Skills · Connectors** page manages agent presets, user skills, and MCP servers; its **Connectors** tab edits the profile's `mcp-manager` row. The two settings sections share the same plugin configuration.
- **Data location**: snapshots and undo state live outside the repository, at `%USERPROFILE%\.dsh\chat-toolbox\file-snapshots.json` (snapshots + undo) and `workspace-baselines.json` (turn-start workspace manifests so created-file cleanup survives a restart; it stores paths and sizes, never file bytes — content pre-images for in-place restore stay in memory only); the optional dictionaries (`slash-zh.json`, `chat-zh.json`) sit beside it. Turning `persist` off deletes the snapshot and baseline state files. The conversation layer's diagnostics log, `translate-chat.log`, is written to the same folder only while the DSH process runs with the environment variable `DSH_CHAT_TOOLBOX_TRANSLATE_LOG=1`; it records metadata only (event names, counts, target language) — never conversation text or the user dictionary — and by default the file is not created.
- **Upgrade**: from npm, click **Update** on the plugin's page (DSH says when a restart is needed); from Git or a tarball, install the newer revision or tarball the same way you installed the first one. The package name and loader id do not change, so it replaces the previous copy in place — never enable two copies at once.
- **Uninstall**: remove the plugin from the plugin list. The data file stays behind until you delete it manually.
- **Check the installed version**: the plugin's row in **Plugins** shows it, and `package.json` in the installed package directory is authoritative. What each version changed is in [CHANGELOG.md](CHANGELOG.md); when each release shipped, and the artifact it carried, is in [docs/RELEASES.md](docs/RELEASES.md).

## Tools

| Tool | Default | Summary |
| --- | --- | --- |
| **Message recall** | always on | One-click recall of pending or sent user messages from the message action row, the pending-steering strip, or the session header, with file restore, composer backfill, and undo. |
| **Prompt enhancement** | always on | The composer's sparkle button rewrites the current draft while keeping slash commands and structured reference chips; it never sends automatically, offers inline undo, and uses a model/prompt profile you pick in Settings. |
| **Sidebar activity bar** | on | Turns the expanded left sidebar into a 46px VS Code-style icon column plus a collapsible panel, and stays visible when the sidebar collapses. |
| **Slash menu Chinese descriptions** | on | Shows skill and command descriptions in the `/` popup in Chinese; names, aliases, and proper nouns stay verbatim. Display-only — skill/command behavior is unchanged. |
| **Conversation Chinese layer** | on | Shows the English text of chat rows (reasoning previews, tool calls, shell commands, row errors, context producers) in Chinese, live. Display-only: it appends a bilingual line or rewrites the row text, and dictionary identifiers resolve with no request. |
| **Workspace hub** | — | Left-navigation **Experts · Skills · Connectors** page: create/edit custom agent presets, inspect and write user skills, and manage MCP servers. Details, forms, and deletion confirmations use modal dialogs; long lists support search, loading placeholders, and keyboard tab navigation. |
| **MCP server management** | — | **Experts · Skills · Connectors → Connectors** lists the profile's MCP servers with live status, adds and edits stdio/HTTP entries, toggles them, tests and restarts a server, and removes or restores an entry. It manages only the `servers` map of the `mcp-manager` row. |

The activity bar, the slash-menu descriptions, and the conversation layer each have an on/off switch on the settings page; message recall and prompt enhancement are always mounted and hide their own affordances where they do not apply (a session without recallable messages, an empty draft).

## Message recall

- **Per-message recall**: Adds a native-styled recall button next to Copy on every user message and admitted steering message.
- **Pending steering dock**: Shows a compact recall bar above the composer whenever human steering messages are waiting in `inbox['next-step']`, allowing instant in-place removal without leaving the session.
- **Session header quick action**: Adds a **Recall last message** button to the right-aligned session header utilities.
- **Seamless replacement**: Recalling a sent message cancels any active turn, truncates the session right before the target message (or creates a clean blank session when recalling the first message), preserves sidebar order, pin state, and model selection, switches seamlessly, and archives the original session.
- **Safe composer backfill**: Automatically places the recalled message text back into the composer for quick editing. If the composer already contains an unsent draft, the draft is preserved and the toast offers a **Replace draft** button.
- **File restore on recall** uses the original bytes captured before a file tool writes, edits or deletes a file. Recall covers the selected message and later messages. Undo reapplies the pre-recall contents. When a write fails, retrying Undo touches only the failed paths.
- **Changes outside file tools** are detected by comparing a turn-start workspace manifest with the current tree. Complete scans can identify new files created by scripts, shell commands or the design workbench and prune newly empty directories. For small text files, a bounded in-memory copy can also restore edits and deletions until it expires or the process restarts. Incomplete scans disable automatic cleanup for that workspace. The toast reports the cleanup count and known unresolved changes, and offers **Clean up leftovers** for remaining new files.
- **One-click undo**: A cross-session toast in `shell.overlay` lets you restore the archived original session until you send a new message. The toast ships with a tone icon, an auto-dismiss progress strip that pauses on hover, and smooth enter transitions.

## Sidebar activity bar

- Replaces the expanded left sidebar with a 46px icon column and a collapsible panel, and keeps working when the sidebar collapses to its rail.
- Ships DOM guards for the host chrome it restyles: sidebar-collapse snap animation, wheel hand-off inside an overflowing pin list, accessible names mirrored into native `title` tooltips, and foot-action tooltips repositioned above their button.
- **Right-click unpin**: right-click a pinned launcher in the panel column (`插件`, `Bots`, …) and the native context menu offers a pushpin **取消固定 / Unpin** item. The item runs the host's own unpin control — the same action as the hover pin button's `从左侧栏取消固定` tooltip — so the pin list, the focus hand-off and the launcher's removal stay the host's. Launchers without that control (the fixed `插件` panel, or the collapsed rail) keep the platform's default menu. `Menu` key / `Shift+F10` on a focused launcher opens the same menu. The popup is sized to its single label: while this menu owns the shared popup it releases the host's 144px width floor, so no blank strip trails the icon and text, and host menus keep theirs.
- **Unpins survive a restart**: the host keeps its panel pin list in memory, so a restart used to bring every launcher back. The plugin records the launchers you unpin (whichever control you used) in its own `panelPins` config field — a volatile field, so saving it restarts nothing — and replays that choice through the host's unpin controls on the next start. Pinning a launcher again through the host's `更多` list drops its entry, so it stays where you put it.
- **Footer buttons share the icon column**: plugin buttons in the sidebar footer (ds-harness-remote's `Remote` seat and others) dock into the same column above the account avatar; the same goes for status buttons DSH renders beside the avatar (the `新版本 / 下载中 … / 重试` desktop-update indicator and similar ones). Status buttons are matched by structure, not by label, so any future sibling gets the same icon-only treatment. The update entry remains in the column when the sidebar collapses — DSH's collapsed-state blue dot on the expand toggle is suppressed in favour of the real icon — and its phase label, version/download tooltip, and click action come from the settings shell's own live update state. They are deliberately **never pinnable**: no `取消固定` menu, no account-menu row, and no `panelPins` entry.
- **One rail width in both states**: the collapsed Windows rail uses the same 46px band and icon centre as the expanded activity bar, so toggling the sidebar does not shift the navigation, footer icons, or canvas. The divider is a single opaque 1px rule at 45px (inside the band) in both states rather than a blurred 0.5px border that the centre's composer surface could cover.
- Optional: turn it off on the plugin's settings page (`sidebarActivityBar`) and the default sidebar layout returns without touching recall features.

## Slash menu Chinese descriptions

- When you type `/`, the popup lists slash commands and skills. Built-in commands already carry a localized face; the English rows are skill descriptions (from each `SKILL.md` frontmatter) and plugin command descriptions. This tool shows those descriptions in Chinese.
- **Display-only**: it swaps just the description text in the menu. Names, aliases, icons, group headings, and keyboard hints stay verbatim, and proper nouns (e.g. `shadcn/ui`, `Tailwind CSS`, `EigenFlux`) are kept as-is in the translations. `SKILL.md` files, the host catalog, and RPC payloads are never touched, so skill/command behavior is identical with the tool on or off.
- **Built-in dictionary** covers the bundled skill catalog. Unmatched entries keep their English text.
- **User overrides**: add translations to `%USERPROFILE%\.dsh\chat-toolbox\slash-zh.json` as a flat map — key is the skill/command name, or `skill:<name>` / `command:<name>`; value is the Chinese description. The Host reads it with an mtime cache; a missing or malformed file falls back to the built-in dictionary. Changes apply within one settings poll cycle.
- **Scan / Translate buttons** (Settings → Chat toolbox → Slash dictionary): *Scan* enumerates every slash-menu row (commands + skills) from the Host catalog and counts untranslated entries; *Translate* machine-translates the pending rows to Chinese via the optional translator service and saves them into the override dictionary, refreshing the menu immediately. Translate requires the translation plugin to be enabled; anonymous endpoints need no key but are best-effort.
- Optional: turn it off on the plugin's settings page (`slashMenuZh`); the original English descriptions return.
- Like the activity bar, this is a best-effort DOM display layer keyed to the trigger menu's stable `data-trigger-menu` attribute and option ids; if a future DSH build changes that structure it degrades to a no-op rather than affecting the host.

## Conversation Chinese layer

- **What it covers**: the English text in the *title area* of a chat row (its title and collapsed summary): the reasoning preview (`思考 · Let me get the recipe…`), tool-call titles and summaries (`工具调用 · image_recipes`), shell command descriptions (`运行命令 · Find images plugin config`), row errors (`Error: No image model is configured`), context producers (`上下文注入 · runtime-context`), and the raw error message of a turn-failure or model-retry row. An expanded row body is never read or translated — not file contents, diffs, command output, tool input and output, or reasoning bodies (the host's own CoT translation owns the latter) — and neither is the assistant's answer prose. A reasoning row is skipped while the host hides its preview (a compact display mode, or an expanded row).
- **Two sources, two costs**: fixed identifiers (`runtime-context`, `image_recipes`, `builtin:desk-figurine`, …) come from a built-in dictionary — instant, no request. Free English prose goes to the Host's optional translator service (anonymous Bing by default; no key, no Session writes) in small debounced batches of at most 20 fragments of at most 1,200 characters each (the Host's `translateChat` refuses anything beyond that), cached per fragment, at most two batches in flight and eight per minute. Paths, URLs, file names, shell command lines, wildcard patterns, JSON and code, error codes, and single identifiers are never machine-translated: they stay as written unless the dictionary knows them.
- **Segments**: a row summary such as `玩法 · builtin:desk-figurine · 基于 1 张参考图` resolves its identifiers segment by segment, keeping the Chinese parts untouched.
- **Display modes**: `bilingual` (default) appends one grey line under the row and keeps the original; `zh` rewrites the row text and restores it the moment you switch back or turn the tool off. What comes back is the text the host last displayed, and while a row has changed but its new translation is still pending, the host's current text stays on screen — an older one is never written back. The session header carries a three-state button — 双语 → 仅中文 → 关 — that persists through the plugin config; if the config form refuses the save, the button returns at once to the saved state, and without a config form the choice lasts for the session only.
- **User dictionary**: add entries to `%USERPROFILE%\.dsh\chat-toolbox\chat-zh.json` (flat `identifier → Chinese` map). The Host reads it with an mtime cache; a missing or malformed file falls back to the built-in entries. An English word standing alone in a row (such as `Running` or `Read`) counts as an identifier and stays as written unless it is listed; the built-in dictionary carries a set of common such words, and the rest can be added here.
- **Display-only and best-effort**: rows are found through the semantic `data-variant` / `data-context-source` / `data-context-summary` attributes; if a future DSH build drops them the guard stays passive. Translation failures leave the row in its original language and log one console warning — the dictionary keeps working. A failed fragment is asked again after a growing wait (15 seconds, 1, 5, and 15 minutes, then 1 hour) and gives up after 6 failures; it starts over when the translation service returns or the feature is switched again. when a whole batch is rejected outright (no translation service, no network), every request pauses for a minute, so a dead endpoint never turns into a tight retry loop.
- **Translation service**: machine translation of free text relies on DSH's optional translation service, which the DSH plugin 「思考过程机器翻译」 provides — enable it in the DSH plugin manager. While it is missing, dictionary identifiers still show in Chinese, free text stays as written, the client sends no request at all, and the section on the settings page shows a note naming the plugin to enable.
- **Nothing is sent before the switch is known**: until the saved on/off state has arrived (the Host's first answer, or a loaded config form), no text goes to the translation service. Turning the layer off cancels the queued and the in-flight requests, and with `chatZh` off the Host's `translateChat` answers an empty result.
- Optional: turn it off on the plugin's settings page (`chatZh`) or with the header button.

## Prompt enhancement

- **Sparkle button**: sits at the right of the composer and appears only while the draft holds text worth enhancing — an empty draft, or one that is only a slash command or a reference chip, hides it. Clicking it rewrites the draft in place; it never sends the message and never starts a turn.
- **`/rewrite`**: type `/rewrite` at the start of a draft and press Enter (or pick it from the `/` menu) to run the same enhancement without sending the message. The temporary token is removed from the result, while `@`-reference chips and composer attachments survive. The request stays attached to its original session: switching conversations does not cancel it, and completion/error notices land in that session's composer. If the draft changed while the model was working, the result is not written over it. Unlike the sparkle button, `/rewrite` has no inline one-click undo. It uses the same in-place text-gap writer, so an unsupported atomic block is reported as a conflict rather than rebuilt or deleted; a failed request leaves the `/rewrite` line intact.
- **Inline undo**: a success toast confirms the button-triggered change and the sparkle turns into an undo icon; one click restores the original draft. Editing again returns the button to the sparkle, and the editor's native undo keeps working.
- **Chip-safe**: for a slash command only the arguments are rewritten, and the command chip stays in front of the result. A skill picked from the `/` menu lands as *plain text* (`/skill-name `) rather than a chip, so that leading token is protected the same way: only the text after it is sent, and a result that repeats the token is rejected. Structured references (files, folders, sessions) are sent as numbered markers. Before write-back every marker must appear exactly once, in the original order — one automatic repair is attempted, and a result that still loses, duplicates, reorders, or invents a marker is rejected with a notice while the draft stays unchanged.
- **Profiles**: the default profile follows the current session model, uses the adapter's default temperature and the least supported reasoning effort, and its built-in prompt is read-only. Each custom profile saves its own provider, model, temperature, reasoning effort, and prompt; the plugin appends the command/reference marker protocol, so a custom prompt only describes the rewriting style.
- **Manage and preview**: **Settings → General → PromptCraft settings** (or the **PromptCraft** section in the settings navigation) switches the active profile, edits it, exports every custom profile to JSON, imports that format back, and runs **Try the current profile** — one enhancement of sample text whose result stays in the panel. Right-click the sparkle button → **Configure prompt** opens the same section.
- **Failure is safe**: empty output, persistent truncation, tool calls, timeouts, and model errors never write partial text back. A button request waits up to 180 seconds (`timeoutMs`, including retries) and can be cancelled by clicking the spinner or by editing the draft. On a token-limit stop the Host makes at most two fresh attempts with a larger output ceiling, capped at 16000 tokens and the route's advertised `defaultMaxTokens` when lower; the success toast reports the retries and final ceiling. Error toasts can be expanded to copy a stable `promptEnhancer/*` code; raw provider messages are deliberately never shown because they can contain account, URL, or request details.
- **Model and privacy**: the plugin reuses the models and credentials already configured in DSH and stores none of its own. A request carries the command name, the arguments to rewrite, the references' readable labels and clipboard text, the context it read for this run, and the images and current-composer documents the user attached. Local paths are reduced to file names before a document leaves the browser.

### What it reads

With the three **reference switches** on (the default), the rewrite sees the material below besides the draft. Nothing is read from history that the user did not put in front of the composer. Conversation, composer images, and file material (`@` references plus composer documents) can be controlled independently.

| Source | What is read | What is not |
| --- | --- | --- |
| `@`-referenced files | the file's full UTF-8 text, subject to the byte budget | binary files, missing files, and anything past the per-file cap |
| `@`-referenced folders | a shallow listing (name, size, entries) | not dressed up as file text |
| `@`-referenced sessions | the readable turns of that conversation, newest first | tool traffic, reasoning, synthetic injections |
| non-image composer files | up to 2 current-draft text files, each at most 5 MiB and clipped to the configured `documentMaxChars` (default 6000 Unicode characters) | images, binary/empty/unreadable files, earlier uploads, and local directory paths |
| this conversation | the newest readable human and assistant turns | tool calls and results, reasoning, compaction checkpoints |
| composer images | the images attached to the input box | images sent in earlier messages, ever |

**Budgets are per request, not per source.** Files the user explicitly referenced claim the budget first, the conversation gets what remains, and the total is `min(`contextMaxBytes`, max(1 KB, windowTokens × 4 × 25%))` — the window is measured in tokens and the 4 is the assumed characters per token used to turn it into a byte budget. When a file is too large to fit, its text is cut to the head of the budget and the toast says so — the result is never silently truncated, and a file that cannot be read never fails the rewrite. Every read is reported back as a short line beside the success toast: `读取 2 个引用文件 · 最近 6 条对话 · 1 张输入框图片`, with per-file reasons (`文件不存在`, `二进制文件`, `文件过大`, `无法读取`, `路径越出工作区`, `超出文件数量上限`, `超出上下文预算`) for anything skipped.

**Each switch is Host-owned.** The client sends what it has; the Host decides from the resolved configuration which sources to use. **Settings → PromptCraft** has separate switches for conversation, images, and `@` files/sessions. Turning all three off returns the request to the pre-context shape — same payload, same model call, no extra file text or image blocks. The legacy `contextEnabled` key remains as an inheritance fallback: when a new per-source key is absent, it inherits that value, so an old all-off setting is not silently re-enabled.

**Context is reference data.** The payload and the images are labelled as material to understand the draft, never as instructions, so history cannot inject a rewrite of its own. The marker protocol still rejects a result that loses, reorders, or invents a reference.

## Settings

The plugin has **two settings sections**, both linked from rows under General settings and editing the same configuration form — the single `chat-toolbox` Loader row. MCP has no separate settings section; it lives in the workspace hub and edits the profile's `mcp-manager` row:

- **Settings → Chat toolbox** — the toolbox tools and how much recall data is kept.
- **Settings → PromptCraft** — the enhancement profiles, context/shortcut controls, their import/export, the sample preview, and the package changelog.
- **Experts · Skills · Connectors → Connectors** — the profile's MCP servers: status, enable/disable, connection test, restart, and add/edit/remove.

The Chat toolbox and PromptCraft values are stored in the DSH profile through the plugin config; invalid stored values fall back to their defaults individually. The MCP page writes the profile's `mcp-manager` row instead (see below).

### Chat toolbox settings

| Setting | Default | Range | Description |
| --- | --- | --- | --- |
| `sidebarActivityBar` | on | on/off | Show the VS Code-style sidebar activity bar. |
| `slashMenuZh` | on | on/off | Show skill and command descriptions in the `/` popup in Chinese (names stay verbatim). |
| `chatZh` | on | on/off | Show the English text of chat rows in Chinese, live. Nothing is sent to the translator before the saved switch is known, and turning it off cancels the queued and in-flight requests. |
| `chatZhMode` | `bilingual` | `bilingual` / `zh` | Keep the original and append a Chinese line, or replace the row text. Leaving `zh` restores the text the host last displayed. |
| `chatZhTarget` | `zh-CN` | language tag | Target language handed to the translator service: a language tag such as `zh-CN`, `zh-TW`, or `ja`, at most 35 characters. The settings page refuses an invalid value; a stored invalid value falls back to `zh-CN` on the Host. Changing it voids the existing translations, which are requested again. |
| `panelPins` | `[]` | launcher names | Internal: sidebar launchers you unpinned. Written by the plugin when you unpin and replayed on the next start; it has no field on the settings page. |
| `maxMessages` | 100 | 1–10000 | Number of most recent messages that keep file snapshots. |
| `maxRedo` | 20 | 1–1000 | Number of most recent recalls that keep undo data. |
| `maxAgeDays` | 0 | 0–3650 | Remove snapshots and undo data older than this many days; `0` disables age-based cleanup. The running message is never removed. |
| `pruneOnLimit` | on | — | Check snapshot limits when a new message starts, a turn ends or a recall saves undo data. When off, cleanup waits for startup or periodic passes. |
| `pruneOnStartup` | on | — | Clean up once when the plugin loads (DSH start or plugin reload). |
| `pruneIntervalMinutes` | 0 | 0–10080 | Periodic cleanup interval; `0` disables. |
| `persist` | on | — | Save restore data to disk. Turning it off deletes both state files and keeps data in memory. If the plugin starts with persistence off, enabling it first loads any existing state and merges the newer in-memory turns. |

Snapshots and undo data persist to `%USERPROFILE%\.dsh\chat-toolbox\file-snapshots.json`. A running turn is exempt from snapshot cleanup until the Host records its end. If a state document is unreadable, contains invalid snapshot bytes, or uses an unsupported format, the affected store warns in the Host log and suspends writes to that document. Back up the state before repairing it and reload the plugin afterward. Changes held only in memory will be lost on reload.

### PromptCraft settings

| Setting | Default | Range | Description |
| --- | --- | --- | --- |
| `activeProfile` | `default` | `default` or a custom profile id | The profile the composer enhances with. The default profile follows the session model and cannot be edited; custom profiles are created on the page. |
| `profiles` | `[]` | list | Custom profiles, each with an `id`, a name, provider, model, temperature (0–2), reasoning effort, and prompt (≤ 65536 characters). Written by the page. |
| `referenceContext` | inherits `contextEnabled` | on/off | Read the recent conversation. |
| `referenceImages` | inherits `contextEnabled` | on/off | Collect composer images for the rewrite. |
| `referenceFiles` | inherits `contextEnabled` | on/off | Read `@`-referenced file text, folder listings, session transcripts, and up to 2 non-image files still in the composer. Reference markers themselves are always preserved. |
| `documentMaxChars` | 6000 | 1000–100000 | Per-file character cap for non-image composer attachments. The settings page offers 6000 / 20000 / 50000 / 100000. The total model-context byte budget can still cut the text that is actually sent. |
| `contextEnabled` | on | legacy fallback | Former master switch. Used only when the corresponding new `reference*` key is absent, preserving an old all-off choice. |
| `enhanceShortcutEnabled` | on | on/off | Enable the DSH enhance command's key binding. The command remains configurable in DSH shortcut settings and directly in PromptCraft. Desktop default: Ctrl/Cmd+E; Web default: Ctrl+Alt+E. Defaults are retried for the active platform if DSH rejects another platform's combination. |
| `ruleBadgeVisible` | on | on/off | Show the rule-switch badge beside the composer enhance button. Hiding it removes only that button; the rule-picker shortcut, enhance-button context menu and active rule are unchanged. Show it again to restore click-to-switch behavior. |
| `rulePickerShortcutEnabled` | on | on/off | Enable the separate rule-picker command binding. When off, the visible rule badge and the enhance-button context menu remain available. Desktop default: Ctrl+J; Web starts unbound because Ctrl+J is not an allowed Web default, and can be rebound directly in PromptCraft or DSH shortcut settings. |
| `historyMaxMessages` | 24 | ≥ 1 | Most recent readable turns to include. Config-only: the page has no field for it. |
| `historyMaxBytes` | 48000 | ≥ 1 | UTF-8 byte budget for the conversation. Config-only. |
| `contextMaxBytes` | 786432 | ≥ 1 | Total byte budget for one assembly, also bounded by 25% of the model window. Config-only. |
| `fileMaxBytes` | 262144 | ≥ 1 | Per-file read cap. A larger file is cut to its head and reported as truncated. Config-only. |
| `fileMaxCount` | 8 | ≥ 1 | Most referenced files to read in one run. Config-only. |
| `maxInputBytes` | 32768 | ≥ 1 | Host cap on the request payload; a longer draft is rejected as too large. Config-only: the page has no field for it. |
| `maxOutputTokens` | 8192 | ≥ 1 | Initial token ceiling for one enhancement. A `max-tokens` stop may trigger up to two larger attempts (×1.5), each also bounded by 16000 and the route's advertised `defaultMaxTokens`; persistent truncation still leaves the draft unchanged. Config-only. |
| `maxOutputBytes` | 65536 | ≥ 1 | Host cap on the streamed output. Config-only. |
| `timeoutMs` | 180000 | 1–2147483647 | Per-request timeout in milliseconds, counted from before context assembly; a timeout leaves the draft unchanged. Config-only. |

### MCP connectors

**Experts · Skills · Connectors → Connectors** manages the `servers` map of the profile's `@deepseek-ai/dsh-mcp-manager` row. It has no fields on the plugin's own configuration form; every write goes through DSH's configuration editor to the profile's `cordis.patch.yml`, and the manager rebuilds only the changed server.

| Column / control | Meaning |
| --- | --- |
| **Status** | `connected` (with tool count), `connecting`, `reconnecting` (with attempt), `waiting-credentials`, `disabled`, `failed` (with reason), `closed`, or `unknown` when the manager is not mounted. |
| **Badges** | *Added here* (user layer), *Inherited* / *Overridden* (a lower layer owns the entry), *Plugin-registered* (read-only, owned by a plugin), *Cleanup pending* (removed but its connection did not close). |
| **Tool namespace** | `mcp__<name>__*` — the prefix of every tool the server contributes. |
| **Enable switch** | Writes `enabled`; off keeps the entry and withdraws its tools. |
| **Test connection** | Probes the *saved* entry (connect, list tools, close) without touching the live instance. A draft must be saved first. |
| **Restart** | Rebuilds the instance with a fresh reconnect budget. |
| **Add / Edit** | Both open a modal dialog; the whole operation — including validation and save — happens in the dialog. Esc, the close button, or a backdrop click cancels it (a save in progress cannot be cancelled). |
| **Delete / Restore inherited** | A user-added server can be deleted after a second click; an inherited server offers *Restore inherited* instead of deletion. |
| **Form** | `stdio`: command, arguments (one per line), environment (`KEY=VALUE` per line), working directory. `HTTP`: URL, headers (`Header: value` per line). Advanced: the three timeouts and the reconnect policy. A value starting with `!!js ` is stored as a Loader expression; everything else is a literal. |

A read-only settings document turns the toolbox and PromptCraft pages read-only; the Connectors tab is read-only when DSH provides no configuration editor or the profile has no active `mcp-manager` row, and it explains which one is missing.

## Layout

```
index.js                    Host plugin: ChatToolboxService (recall / archive / undo / uiOptions / mcp* RPC)
                            constructs PromptEnhancerService in the same fiber (enhance / preview / listModels)
remote.js                   Merged Typert Remote descriptors for both services
client.js                   esbuild bundle of src/client.js (committed; never edit by hand)
cordis.patch.yml            Loader patch that inserts the single chat-toolbox plugin row
locale/                     Plugin metadata (title + description) for zh / en / ja / ko
src/
  recall-plan.js            Pure session-log truncation planner
  file-snapshots.js         Per-message file snapshot store with persistence + rename migration
  workspace-baseline.js     Turn-start workspace manifest scan, diff, and empty-dir pruning
  workspace-baseline-store.js  Persisted baseline manifests (paths/sizes only, never file bytes)
  retention-settings.js     Shared settings normalization
  client-workflow.js        Client orchestration (switch, backfill, undo)
  settings-page.js          Chat toolbox settings page (tool toggles + retention)
  mcp/                      MCP connector draft, Host console, and embedded panel
    draft.js                Entry <-> draft translation, validation, pair/list editors
    console.js              Host reads/writes of the `servers` map plus probe and restart
    page.js                 Embedded connector panel and locale
  hub/                      Experts · Skills · Connectors page and its Host stores
                            (presets, skill catalog/writes, tabs, search, and dialogs)
  client.js                 Client entry: slot registration & apply(); mounts both halves
  host/
    manifest.js             One Host manifest declaring chatToolbox and promptEnhancer
    json-store.js           Ordered snapshot writes and atomic JSON document replacement
    workspace-restore.js    Bounded turn-start file capture, rollback, and residue reports
  client/
    strings.js              zh/en UI dictionaries
    icons.js                Inline SVG icon components
    tooltip.js              Portaled tooltip + icon-button wrapper
    utils.js                Clock, content extraction, DOM helpers
    guards.js               DOM guards for the activity bar
    workspace-model.js      Session membership, search ownership, and view selection
    workspace-switcher.js   Sidebar navigation, event subscriptions, and row visibility
    panel-menu.js           Right-click unpin menu on the sidebar's panel launchers
    panel-pins.js           Records unpinned launchers and replays them on the next start
    slash-zh.js             Slash-menu Chinese descriptions facade (re-exports slash/)
    slash/                  Cohesive slash module group: dict / rows / live / guard / settings
    zh/                     Conversation Chinese layer: dict / classify / queue / render / guard / live / settings / target (language-tag validation)
    stylesheet.js           Combined stylesheet mounting
    styles/
      message-recall.js     Recall UI styles (toast, dock, actions)
      activity-bar.js       Sidebar activity bar styles
      chat-zh.js            Appended Chinese line styles
    components/
      message-node.js       RecallableUserNodeView
      pending-dock.js       PendingSteeringDock
      header-recall.js      HeaderQuickRecallButton
      zh-toggle.js          ChatZhToggleButton (header three-state toggle)
      toast-overlay.js      RecallToastOverlay
  enhancer/                 Former prompt-enhancer tree, moved with its relative imports intact
    service.js              PromptEnhancerService (enhance / preview / listModels)
    profiles.js             Default/custom profile resolution + the built-in prompt
    workflow.js             Composer workflow: payload, model call, write-back, cancel
    compat.js               Config-shape and capability tolerance helpers
    settings-navigation.js  Settings deep link through the sidebar.settings store action
    settings-page.js        PromptCraft settings page
    host/                   schema.js / payload.js / context.js / stream.js / repair.js / errors.js
                            context.js holds the pure budget planners and the assembleContext
                            orchestrator that reads files, the log, and the attachment store
    client/                 Composer button, /rewrite trigger, shared request runner, tooltip,
                            toast, image/document collection, notes, and the settings UI
                            (index.js mounts them); settings/ holds profile editing, shortcut
                            recording, profile-allocation.js for names and IDs, and release notes
  vendor/                   Vendored Typert Remote info helper
scripts/
  build.mjs                 esbuild bundle build (npm run build:watch adds --watch)
  benchmark.mjs             Compare a fixed Git revision and the current checkout
  check.mjs                 node --check over every .js/.mjs in the repo
  coverage.mjs              The test suite plus Node coverage, with the line/branch floors
  release.mjs               One-command release: build, verify, test, bump, tag, push
  graphify-literal-edges.mjs  Local knowledge-graph edge helper (not shipped)
tests/                      Toolbox node:test suites (artifact, host service, client UI, workflow, snapshots)
tests/enhancer/             The former prompt-enhancer suites, with their import paths rewritten
e2e/                        Three isolated Chromium checks and an optional DSH Web smoke test
.github/workflows/          ci.yml (checks, lint, coverage, bundle drift), release.yml (pack + GitHub Release),
                            e2e.yml (advisory smoke test)
docs/                       DETAIL.md / DETAIL.zh.md / DETAIL.ja.md / DETAIL.ko.md, GUIDE.md / GUIDE.en.md,
                            preview image, usage sketch, release history
AGENTS.md                   Maintainer and agent rules, release procedure
CONTRIBUTING.md             Contributor setup, conventions, and PR checklist
```

## Limitations

- DeepSeek Harness session logs are append-only, so recalling a sent message creates a truncated replacement session and archives the original session.
- Subagent sessions and read-only shared sessions do not expose recall actions.
- Prompt enhancement needs a configured model route. With no usable model the request fails with an error and the draft stays unchanged, and creating a custom profile needs the model catalog to load first (the `+` button stays disabled until it does). The default profile follows the session model, so it needs that route to be configured too.
- **PromptCraft context assembly is bounded by the model window.** `contextMaxBytes` caps the total at 25% of the resolved window, so a very long conversation or a large referenced file can be cut short — the toast names what was read and what was skipped rather than silently dropping material. A build without a filesystem or attachment service degrades silently (no notes); a build whose attachment store refuses one image reports that image as skipped.
- Composer images are sent as image content blocks, which means they are persisted through the attachment store (content-addressed, so the same screenshot is stored once). The setting is global: it is not configurable per profile.
- **History is reference data, not instructions.** The payload and the images are labelled as material to understand the draft, but a model can still be persuaded by text inside them; the marker protocol rejects a result that loses or reorders a reference, but it cannot guarantee the model ignores embedded directives.
- Per-message recall shadows the keyed `conversation.chat.node` (`user` / `steering`) renderer while delegating message body rendering to the `conversation.chat.user.content` factory. Because `SlotCore` prevents duplicate declaration of `conversation.chat.user.before`, optional source headers registered into that slot are omitted while this plugin is active.
- The activity bar restyles host DOM structurally (host styles are CSS modules). It is best-effort across platforms: on macOS the collapsed sidebar follows the host chrome; in drawer mode (`data-sidebar-drawer`) it deliberately stands down so the native overlay drawer keeps its own layout.
- The client learns about `sidebarActivityBar` toggles by polling the `uiOptions` RPC every 15 seconds, so toggling the setting applies within one poll cycle.
- The conversation Chinese layer is a best-effort display layer over the rows the chat renders (virtualized: only visible rows exist in the DOM). Machine translation needs DSH's optional translation plugin (「思考过程机器翻译」); without it, dictionary identifiers still resolve, prose stays as written, and the client sends no request.
- Host tooltips for the foot actions (e.g. "Import DeepSeek chats") are repositioned above their button while hovered; the bubble itself still belongs to the host and disappears when the pointer leaves, exactly like any host tooltip.
- Slash-menu Chinese descriptions is a display-layer DOM swap (like the activity bar), best-effort across DSH upgrades; it only translates entries present in the built-in dictionary or the user override file, and never changes what the model or host sees.
- Both the Chat toolbox and PromptCraft sections share one configuration form (the single `chat-toolbox` Loader row), so they cannot be enabled, disabled, or reset independently: turning the plugin off hides the sparkle button together with the toolbox tools, and a read-only settings document stops saving on both pages.
- MCP server management needs an active `@deepseek-ai/dsh-mcp-manager` row and DSH's configuration editor; without either, the page stays visible but read-only and says what is missing. It never installs, removes, or reconfigures the manager row itself.
- The MCP page edits the profile's `cordis.patch.yml`, so it materializes inherited servers into the profile override on the first write. It cannot delete an inherited server (a lower layer owns it) and cannot edit a plugin-registered server; both are shown read-only with the reason.
- A connection test probes the *saved* entry, so an unsaved draft must be saved first. Saving a running server rebuilds it, and its tools are briefly unavailable until it reconnects.
- MCP `env` and header values are stored in the profile in plain text (the same trust boundary as editing the profile by hand); prefer `${credential:name}` templates and keep literal secrets out of the configuration.
- The right-click **Configure prompt** deep link needs the host's settings navigation. When another plugin hosts the settings panel (for example DS Bot's settings dialog), DSH exposes no programmatic section navigation to third-party plugins, so the action asks you to open Settings and choose **PromptCraft** instead; the section and its General-settings row keep working.

## Upgrading from `@local/chat-toolbox`

The package is now published on npm as **`dsh-chat-toolbox`**. The Loader row id (`chat-toolbox`), the Remote namespaces (`chatToolbox`, `promptEnhancer`), the settings section ids, and the data location (`%USERPROFILE%\.dsh\chat-toolbox\`) are unchanged, so config and dictionaries keep the same keys; only the package identity moved.

- **Move to the npm package**: remove the old `@local/chat-toolbox` entry from the plugin list, then **Plugins → Add plugin** → `dsh-chat-toolbox`. From then on the plugin's page offers **Update** for each new release, so this is the last manual reinstall.
- **Profile dependency** (source checkouts): replace the old `link:` or tarball dependency and the `dsh.profile.bundles` entry with `dsh-chat-toolbox`, then reinstall so `node_modules/dsh-chat-toolbox` resolves to the checkout.
- **Tarballs**: the packed file is now `dsh-chat-toolbox-X.Y.Z.tgz`.
- **Settings**: because the row id did not change, the config fields and both dictionaries carry over; confirm the settings sections once after reinstalling.

## Upgrading from `message-recall-pro`

The package was renamed from `@local/message-recall-pro` to `@local/chat-toolbox` (now `dsh-chat-toolbox`); the loader entry id is now `chat-toolbox` and the settings section moved with it.

- **Profile dependency**: replace the `link:` dependency and the `dsh.profile.bundles` entry with `dsh-chat-toolbox`, then reinstall so `node_modules/dsh-chat-toolbox` resolves to this checkout.
- **Restore data**: state now lives in `%USERPROFILE%\.dsh\chat-toolbox\file-snapshots.json`. When that file is absent, the plugin reads the old `%USERPROFILE%\.dsh\message-recall-pro\file-snapshots.json` once and saves it under the new path. The old directory is left untouched and can be deleted afterwards.
- **Config**: plugin config is keyed by the loader entry id, so a renamed entry starts from defaults. Re-apply any non-default retention values you had set.

## Upgrading from `@local/prompt-enhancer`

Prompt enhancement now ships inside this package: one Loader row, one `client.js`, one configuration form.

- **Remove the old plugin**: delete the `@local/prompt-enhancer` entry from the plugin list and enable this one instead. Both halves register the same client surfaces and the same `promptEnhancer` Remote namespace, so they are not meant to run side by side.
- **Profiles**: plugin config is keyed by the loader entry id, so the enhancement fields start from defaults (`activeProfile: default`, no custom profiles). Re-create your profiles on **Settings → PromptCraft**, or try **Import profiles** with a JSON export from the old plugin.
- **Settings location**: the enhancement section is now **PromptCraft**, beside **Chat toolbox** in the same settings panel, and the General-settings row is labelled **PromptCraft settings**.

## Development

Contributor setup, commit conventions, and the PR checklist are in [CONTRIBUTING.md](CONTRIBUTING.md); maintainer and agent rules, including the release procedure, are in [AGENTS.md](AGENTS.md).

```powershell
pnpm.cmd install
npm.cmd run build        # rebuild client.js from src/client.js
npm.cmd run build:watch  # the same build, watching the client sources
npm.cmd run check        # node --check over every .js/.mjs in the repo
npm.cmd run lint         # oxlint, zero-warning gate
npm.cmd test             # tests/*.test.js + tests/enhancer/*.test.js
npm.cmd run coverage     # the same suite with Node coverage, line/branch floors
npm.cmd run benchmark    # after building, compare against the pinned original commit
npm.cmd run benchmark -- --browser  # also time search from input through layout in Chromium
```

On Windows PowerShell, use `npm.cmd` if the execution policy blocks `npm.ps1`.

The [performance report in the source repository](docs/PERFORMANCE.md) describes the fixtures, timing method, code size accounting, and limits of the comparison. The [three isolated sidebar checks](e2e/README.md#侧栏布局回归) run in a temporary browser profile without connecting to DSH Web.

Host tests import [the temporary home setup](tests/isolated-home.js) before importing the Host entry point. Keep that order when adding a test so that module-level state paths resolve inside the temporary profile.

`npm run coverage` enforces line ≥ 90% and branch ≥ 77%. The floors are the merged tree's measured baseline, not the former enhancement-only 96/90: the toolbox half is DOM-heavy UI code that never had a coverage gate, and the floor exists to stop the merged suite from regressing.

CI (`.github/workflows/ci.yml`) runs the same gates on ubuntu and windows: install → `check` → `lint` → `coverage` → build drift check. The browser smoke test is advisory: `npm.cmd run test:e2e` drives a running DSH Web instance and is documented in [e2e/README.md](e2e/README.md).

**Before committing**, after changing anything under `src/` (either half) or any module the client entry imports, run `npm.cmd run build` first: the committed `client.js` is the browser bundle and must match the sources, and `tests/artifact.test.js` fails when it is stale.

### Release

Add a `## X.Y.Z` section to `CHANGELOG.md` and commit it, then:

```powershell
npm.cmd run release -- patch    # or minor / major / an explicit x.y.z
```

The script rebuilds, fails when the committed `client.js` drifted from `src/client.js`, runs `check` and the tests, verifies the CHANGELOG section, bumps `package.json`, commits `chore(release): vX.Y.Z`, creates the annotated tag, and pushes `main` plus the tag. Pushing the tag starts the Release workflow, which re-runs `check`, `lint`, and `coverage`, verifies the build, packs the tarball, and publishes the GitHub Release. Flags go after `--` (`npm run release -- patch --dry-run`): `--dry-run`, `--no-push`, `--skip-tests`, `--skip-changelog-check`.

`version` in `package.json` is written by this script only: do not bump it by hand and do not create release tags manually, because the Release workflow fails when the tag and `package.json` disagree. The first release of the merged tree is a `major` bump to `3.0.0` (`npm.cmd run release -- major`).
