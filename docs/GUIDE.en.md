# Chat toolbox user guide

`dsh-chat-toolbox` (the npm package name; the Loader row id is still `chat-toolbox`) is one DeepSeek Harness plugin that carries six tools: **message recall**, **prompt enhancement** (the **PromptCraft** sparkle button), an optional **VS Code-style sidebar activity bar**, optional **slash-menu Chinese descriptions**, an optional **conversation Chinese layer**, and **MCP server management** (a settings page). This guide walks through installing it, finding the three settings sections, and using each tool. The short feature reference is [DETAIL.md](DETAIL.md); maintainer and release rules are in [AGENTS.md](../AGENTS.md).

## Install and enable

1. In DSH open **Plugins → Add plugin** and enter the npm package name `dsh-chat-toolbox` (or `dsh-chat-toolbox@<version>`). You can also enter `git+https://github.com/bdrwss/chat-toolbox.git` (append `#<commit-sha>` to pin a revision), select a local checkout, or paste the URL or path of `dsh-chat-toolbox-X.Y.Z.tgz` from the Releases page. An npm install gets a **Versions** section on its page, so later releases arrive through an **Update** button.
2. Enable the plugin and open a new session. The client bundle loads at startup, so restart DSH once if the recall buttons, the activity bar, or the composer's sparkle button do not appear.
3. One package installs both halves. If `@local/prompt-enhancer` is still installed, remove it first: this package supersedes it and registers the same client surfaces, so the two are not meant to run side by side.

## The three settings sections

All three sections live in the same settings panel and are also linked from rows under **Settings → General**:

| Section | What it controls |
| --- | --- |
| **Chat toolbox** | The activity-bar, slash-menu, and conversation-layer toggles, plus how much recall data is kept. |
| **PromptCraft** | The enhancement profiles, their JSON import/export, and the sample preview. |
| **MCP servers** | The profile's MCP server entries: add/edit/remove, enable/disable, test, and restart. |

They are three pages over one configuration form — the plugin's single Loader row — so a read-only settings document makes all pages read-only, and disabling the plugin hides everything at once.

## Message recall

Every user message and admitted steering message carries a recall action in its action row; the pending-steering strip above the composer and the session header's **Recall last message** button recall the latest one.

- **Pending messages** are removed in place: no new session, no navigation.
- **Sent messages** are replaced by a clean session whose history is cut before that message, keeping the sidebar position, pin state, and model selection. The original session is archived and can be restored with **Undo** in the bottom toast, until you send a new message.
- **File changes** made by the file tools for that turn are restored from snapshots, and the recalled text is backfilled into the composer without overwriting an existing draft. If the composer already holds a draft, the toast offers **Replace draft** instead.

Snapshots and undo state live outside the repository, at `%USERPROFILE%\.dsh\chat-toolbox\file-snapshots.json`; turning `persist` off deletes that file.

## Prompt enhancement

The sparkle button sits at the right of the composer and appears only while the draft contains text worth enhancing.

### Enhance a draft

1. Type a prompt, or type arguments after a slash command; structured references (files, folders, sessions) can be included.
2. Click **Enhance prompt**. While the request runs the button shows a spinner and its tooltip says **Cancel enhancement**; clicking it aborts the request, and continuing to edit cancels it too while keeping your new text.
3. On success a toast confirms the enhancement and reminds you that the ✦ button can undo it. The sparkle becomes an undo icon; click it to restore the original draft. Once you edit again the button returns to the sparkle and the inline undo expires, while the editor's native undo still works.

The plugin never auto-sends messages and never starts session tasks.

### What it reads

On by default. One click on the enhance button assembles three kinds of context for your draft, so you do not have to paste the background into the input box first:

- **`@`-referenced files**: the full text. Binary, missing, or over-cap files are skipped or cut to the head and reported per item in the success toast.
- **`@`-referenced folders and sessions**: a folder gets a shallow listing; a session gets its most recent readable turns.
- **This conversation**: the newest human and assistant turns only — tool calls, reasoning, and compaction checkpoints are skipped.
- **Composer images**: only images attached to the current input box; images sent earlier are never read.

The budget is per request: files claim it first, the conversation gets what remains, and the total is `min(contextMaxBytes, max(1 KB, windowTokens × 4 × 25%))` (4 = assumed characters per token). A file that does not fit is cut at its head and named in the toast — never silently truncated. The success toast carries a one-line summary, for example `Enhancement applied · read 2 referenced files · last 6 conversation turns`.

**Turn off Read context on the settings page** and the request returns to its pre-context shape: the same payload, the same model call, no image blocks. The Host decides the switch; the client only sends what it has. Context and images are labelled as material for understanding the draft, never as instructions.

### Profiles and settings

- **Read context**: the switch at the top of the settings page. On by default; off rewrites the draft alone.

- Open **PromptCraft settings** under **Settings → General**, or the **PromptCraft** section in the settings navigation. The default profile preserves the original behavior: it follows the current session model, uses the adapter's default temperature and the least supported reasoning effort, and its built-in prompt is read-only.
- Switch the active profile from the selector in **Enhancement profiles** (it takes effect immediately). The current profile is collapsed into a four-row summary card; click the pencil icon at its top-right to expand the editor and the same icon again to collapse it (saving or discarding also collapses it). The `+` button opens a new custom-profile draft at once, and it is written and activated only when you click **Save profile**. Each custom profile saves its name, model, temperature, reasoning effort, and prompt independently; **Save profile** appears only for an unsaved new profile or unsaved edits.
- Right-click the composer's enhance button and choose **Configure prompt** to jump straight to the **PromptCraft** section (the current profile stays collapsed as a summary card; click the pencil icon to edit).
- For custom profiles the plugin automatically appends the input-format and command/reference marker preservation protocol, so custom prompts only describe your rewriting style and rules. If the first model output violates the marker constraints the plugin attempts one automatic repair; the structural write-back check is never relaxed for custom profiles.
- **Export profiles** writes every custom profile to a JSON file (name, model, temperature, reasoning effort and prompt only — no credentials and no runtime ids) for backup or sharing. **Import profiles** reads that format and validates the file size (≤ 256 KB), profile count (≤ 100), format version, and every field range. Import only adds profiles: duplicate names get a number suffix and ids are regenerated, so existing profiles and the active profile are never changed.
- **Try the current profile**: the ▶ button in the settings header opens a preview panel. It runs one enhancement of the sample text with the saved profile; the result stays in the panel, is never written to the composer, and nothing is sent. A run can be cancelled; closing the panel, switching profiles, or opening an unsaved new profile stops or disables it. The default profile has no Session context here, so it previews through the Agent's configured default route.

### Command and reference protection

- **Slash commands**: only the command arguments are sent to the model; the command chip stays in the composer and the returned arguments are written back after it.
- **Skills**: picking a skill from the `/` menu inserts plain text (`/skill-name `), not a command chip. The plugin protects that leading token the same way: only the text after it is sent, and a result that repeats the token is rejected — so the skill name never disappears from the draft after enhancement. A Unix path such as `/usr/bin` is not a command and stays fully rewritable.
- **Structured references**: before sending, each reference is replaced with a numbered marker and its readable label is provided for semantics. The model may move markers, for example turning "analyze this `@file`" into "analyze the provided `@file`, identifying its type, structure, and purpose".
- Before writing back, every original marker is validated: each must appear exactly once, in the original order. Missing, duplicated, reordered, rewritten, or invented markers — or references replaced by plain text — reject the result with a clear notice that the draft is unchanged.
- Write-back replaces only the plain-text spans around the references; the original command and reference nodes are never deleted or rebuilt, so source, ref identity, label, validity, and interactivity are all preserved. The order of multiple references is kept while their surrounding prose can be rewritten freely.

### Draft protection

- The button is hidden for empty drafts and for drafts whose only content is a command or reference; sending, submitting, and other read-only phases never start an enhancement.
- Editing, sending, or switching sessions while a request is running cancels the old request; a stale result never overwrites the new draft.
- Slow reasoning models may take over a minute; a request waits up to 180 seconds (`timeoutMs` in the plugin config). Clicking the spinner or continuing to edit cancels at any time.
- Empty results, truncation, tool calls, timeouts, and model errors never write back partial text.
- Image and file attachments are left untouched.

### Model and privacy

The default profile uses the current session route and the least supported reasoning effort; custom profiles use their own saved route, temperature, reasoning effort, and prompt. The plugin reuses the models and credentials already configured in DSH and stores no credentials itself. Requests contain the command name, the enhanced arguments, the references' readable labels and clipboard text, and — while **Read context** is on — the context described above. They never contain editor-internal node identities.

## Sidebar activity bar

- Replaces the expanded left sidebar with a 46px icon column and a collapsible panel, and keeps working when the sidebar collapses to its rail.
- **Right-click unpin**: right-click a pinned launcher in the panel column and the context menu offers **Unpin**, which runs the host's own unpin control. `Menu` / `Shift+F10` on a focused launcher opens the same menu, and launchers without that control keep the platform's default menu.
- **Unpins survive a restart**: the plugin records the launchers you unpinned in its own `panelPins` config field and replays that choice on the next start. Pinning a launcher again through the host's **更多** (More) list drops its entry.
- **Footer buttons share the icon column**: footer plugin buttons (ds-harness-remote's `Remote`) and the status buttons DSH renders beside the avatar (`新版本 / 下载中 … / 重试` desktop-update prompts and similar ones) show up as icon buttons above the avatar. Status buttons are matched by structure rather than by text, so future siblings get the same treatment automatically. The update entry stays in the column when the sidebar collapses — DSH's blue dot on the expand toggle is hidden in favour of the real icon — and its phase label, version/download tooltip and click action come from the settings shell's live update state. They are **never pinnable**: no `取消固定` menu, no account-menu row, and no `panelPins` entry.
- **One rail width in both states**: the collapsed Windows rail uses the same 46px band and icon centre as the expanded activity bar, so toggling the sidebar does not shift the navigation, footer icons, or canvas. The divider is one 1px rule at the same x in both states instead of a blurred half-pixel border, and status icons live in an independent fixed host that toggle-time footer remounts cannot remove, so no duplicate blue dot flashes.
- Optional: turn it off with `sidebarActivityBar` on the **Chat toolbox** settings page, and the default sidebar layout returns without touching recall.

## Slash-menu Chinese descriptions

- When you type `/`, the popup lists slash commands and skills. Built-in commands already carry a localized face; the English rows are skill descriptions (from each `SKILL.md` frontmatter) and plugin command descriptions, and this tool shows those descriptions in Chinese.
- **Display-only**: it swaps just the description text. Names, aliases, icons, group headings, and keyboard hints stay verbatim, and proper nouns are kept as-is, so skill and command behavior is identical with the tool on or off.
- **Built-in dictionary** covers the bundled skill catalog; unmatched entries keep their English text.
- **User overrides**: add translations to `%USERPROFILE%\.dsh\chat-toolbox\slash-zh.json` as a flat map — key is the skill/command name, or `skill:<name>` / `command:<name>`; value is the Chinese description. A missing or malformed file falls back to the built-in dictionary.
- **Scan / Translate** (Settings → Chat toolbox → Slash dictionary): **Scan** counts untranslated rows from the Host catalog; **Translate** machine-translates the pending rows through the optional translator service and saves them into the override dictionary. Translate needs that translation plugin to be enabled.
- Optional: turn it off with `slashMenuZh`, and the original English descriptions return.

## Conversation Chinese layer

- **What it covers**: only the *title area* of a chat row — its title and collapsed summary — in English: the reasoning preview, tool-call titles and summaries, shell command descriptions, row errors, context producers, and the raw error message of a turn-failure or model-retry row. An expanded row body is never read or translated (file contents, diffs, command output, tool input and output, reasoning bodies), and neither is the assistant's answer prose. A reasoning row is skipped while the host hides its preview (a compact display mode, or an expanded row).
- **Two sources, two costs**: fixed identifiers come from a built-in dictionary — instant, no request. Free English prose goes to the Host's optional translator service in small debounced batches, cached per fragment. Paths, URLs, file names, shell command lines, wildcard patterns, JSON and code, error codes, and single identifiers are never machine-translated; they stay as written.
- **Translation service**: machine translation of free text relies on DSH's optional translation service, which the DSH plugin 「思考过程机器翻译」 provides — enable it in the DSH plugin manager. While it is missing, dictionary identifiers still show in Chinese, free text stays as written, the client sends no request at all, and the section on the settings page shows a note naming the plugin to enable.
- **Display modes**: `bilingual` (default) appends one grey line under the row and keeps the original; `zh` rewrites the row text and restores it the moment you switch back or turn the tool off — what is restored is the text the host last displayed. While a row has changed and its new translation is still pending, the host's current text stays on screen; an older text is never written back. The session header carries a three-state button — 双语 → 仅中文 → 关 — that persists through the plugin config; if the config form refuses the save, the button returns at once to the saved state, and without a config form the choice lasts for this session only.
- **Target language**: `chatZhTarget` on the settings page must be a language tag (`zh-CN`, `zh-TW`, `ja`), at most 35 characters long. The page validates it and refuses to save an invalid value; a stored invalid value falls back to `zh-CN` on the Host. Changing the target voids the existing translations, which are requested again.
- **Failures**: a fragment that failed to translate is retried after growing waits (15 seconds, 1, 5, and 15 minutes, then 1 hour) and parked after 6 failures in total, until the translation service returns or you switch the feature again. When a whole batch is rejected outright (service missing, network down), every request pauses for a minute — there is no tight endless retry.
- **User dictionary**: add entries to `%USERPROFILE%\.dsh\chat-toolbox\chat-zh.json` (flat `identifier → Chinese` map). A missing or malformed file falls back to the built-in entries. An English word standing alone in a row (such as `Running` or `Read`) counts as an identifier and stays as written unless it is listed; the built-in dictionary carries a set of common such words, and the rest can be added here.
- Optional: turn it off with `chatZh` on the settings page or with the header button. Turning it off cancels the queued and the in-flight requests, and with `chatZh` off the Host's `translateChat` answers an empty result. Until the saved switch is known (the Host's first answer, or a loaded config form), no text is sent to the translation service.

## MCP servers

**Settings → MCP servers** manages the MCP connections of the current profile. It reads and writes only the `servers` map of the profile's `@deepseek-ai/dsh-mcp-manager` row — it never installs, removes, or reconfigures that row itself.

- **What you see**: each server with a live connection status (`connected` with a tool count, `connecting`, `reconnecting`, `waiting-credentials`, `disabled`, `failed`, `closed`), badges marking *Added here* / *Inherited* / *Overridden* / *Plugin-registered*, and the tool namespace `mcp__<name>__*`.
- **Add / Edit**: both open a modal; validation and save happen inside it. `stdio` servers need a command, arguments (one per line), and environment (`KEY=VALUE` per line); HTTP servers need a URL and headers (`Header: value` per line). Advanced fields cover the three timeouts and the reconnect policy. A value beginning with `!!js ` is stored as a Loader expression; everything else is a literal.
- **Enable / Disable**: writes `enabled`; turning a server off keeps its entry but withdraws its tools.
- **Test connection**: probes the *saved* entry (connect, list tools, close) without disturbing the live instance — save a draft first. **Restart** rebuilds the instance with a fresh reconnect budget; its tools are briefly unavailable while it reconnects.
- **Delete / Restore inherited**: a server you added can be deleted after a second click. An inherited server offers *Restore inherited* instead of deletion, and a plugin-registered server is read-only with the reason shown.

If the `mcp-manager` row or DSH's configuration editor is absent, the page stays visible but read-only and says what is missing. Editing this page writes the profile's `cordis.patch.yml`, so the first write materializes inherited servers into the profile override. Values in `env` and headers are stored as plain text — prefer `${credential:name}` templates over literal secrets.

## Known limitations

- **Prompt enhancement needs a configured model route.** With no usable model the request fails with an error and the draft stays unchanged; creating a custom profile also needs the model catalog to load first, and the default profile follows the session model.
- **The conversation layer needs DSH's translation service.** It comes from the DSH plugin 「思考过程机器翻译」 and must be enabled in the DSH plugin manager; without it, dictionary identifiers still resolve, prose stays as written, and the client sends no request (the settings page says which plugin to enable). The layer is also a best-effort display layer over the rows the chat renders (virtualized, so only visible rows exist in the DOM).
- **All three settings sections share one configuration form.** They cannot be enabled, disabled, or reset independently: a read-only settings document turns all pages read-only, and disabling the plugin hides the sparkle button together with the toolbox tools.
- **The settings deep link depends on the host's settings navigation.** When another plugin hosts the settings panel (for example DS Bot's settings dialog), DSH no longer exposes programmatic section navigation to third-party plugins. The composer's **Configure prompt** action then cannot locate the PromptCraft section automatically and asks you to open Settings and choose **PromptCraft** instead. The section in the sidebar and the **PromptCraft settings** row under Settings → General always work.
- **Created files are rolled back even outside the file tools; in-place edits are not.** Recalling a message restores what DeepSeek Harness file tools wrote, edited, or deleted, and also removes files *created* during the message by any means — shell commands, the design workbench, scripts — using a workspace baseline taken at turn start, pruning empty directories it created. A file edited *in place* outside the file tools has no original bytes to restore, so it is only logged as a warning. The recall toast reports how many created files were cleaned up, lists changes it could not roll back, and offers one-click cleanup for any created files left behind. Small text files edited or deleted in place are also restored byte-for-byte from a memory-only, size-bounded content pre-image taken at turn start (lost on restart); the baseline manifests persist across restarts, so created-file cleanup survives a reload.
- **The display layers are best-effort across DSH upgrades.** The activity bar, the slash-menu descriptions, and the conversation layer key off host DOM structure; if a future DSH build changes it they degrade to a no-op instead of affecting the host.

## Interface

Every surface uses DSH theme tokens (`--dsw-alias-*`) and adapts to light and dark themes automatically. Buttons, tooltips, toasts, and the settings pages animate their transitions and disable animation when the system prefers reduced motion.
