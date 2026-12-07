# @local/chat-toolbox

[![CI](https://github.com/bdrwss/chat-toolbox/actions/workflows/ci.yml/badge.svg)](https://github.com/bdrwss/chat-toolbox/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/bdrwss/chat-toolbox?label=release)](https://github.com/bdrwss/chat-toolbox/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/bdrwss/chat-toolbox/total?label=downloads)](https://github.com/bdrwss/chat-toolbox/releases)

Chat toolbox for DeepSeek Harness — one plugin that bundles four independently useful layers: **message recall** (with file restore and undo), an optional **VS Code-style sidebar activity bar**, optional **slash-menu Chinese descriptions**, and an optional **conversation Chinese layer** that shows the English text of chat rows in Chinese, live.

Formerly `@local/message-recall-pro`; see [Upgrading from `message-recall-pro`](#upgrading-from-message-recall-pro).

## Installation

Built for the DSH 0.2.2-rc.5 line. The `client.js` browser bundle is committed, so installing from Git needs no local build.

**From Git (recommended for sharing).** In DSH open **Plugins → Add plugin** and enter:

```
git+https://github.com/bdrwss/chat-toolbox.git
```

Append `#<commit-sha>` to pin an exact revision. Enable the plugin, then open a new session.

**From a local checkout (development).**

```powershell
git clone https://github.com/bdrwss/chat-toolbox.git
cd chat-toolbox
npm install
```

Then choose **Plugins → Add plugin** and select that directory. A local directory install links the checkout, so delete nothing afterwards, and rebuild with `npm run build` after changing `src/client/**`.

**From a release tarball.** Download `local-chat-toolbox-X.Y.Z.tgz` from [Releases](https://github.com/bdrwss/chat-toolbox/releases), then paste its URL or local path into **Plugins → Add plugin**.

## Using the plugin

![Where the two tools appear: sidebar activity bar, recall on a sent message, recall last message in the header, undo toast](docs/usage.png)

Annotated layout sketch (not a live capture; source: [docs/usage.svg](docs/usage.svg)): ① sidebar activity bar ② recall on a sent message ③ recall last message in the session header ④ undo toast.

- **Enable it** in the plugin list after installing and open a new session. If the recall buttons or the activity bar do not appear, restart DSH once — the client bundle is loaded at startup.
- **Recall a message**: the recall icon sits next to **Copy** on every user message; the session header offers **Recall last message**; pending steering messages get a compact bar above the composer. Recalling restores the files that message changed and archives the original session.
- **Undo** a recall from the overlay toast, until you send a new message.
- **Settings**: **Settings → Chat toolbox** controls both tools and the retention limits (`maxMessages`, `maxRedo`, `maxAgeDays`, `pruneOnLimit`, `pruneOnStartup`, `pruneIntervalMinutes`, `persist`).
- **Data location**: snapshots and undo state live outside the repository, at `%USERPROFILE%\.dsh\chat-toolbox\file-snapshots.json`. Turning `persist` off deletes that file.
- **Upgrade**: install the newer version the same way you installed the first one. The package name and loader id do not change, so it replaces the previous copy in place — never enable two copies at once.
- **Uninstall**: remove the plugin from the plugin list. The data file stays behind until you delete it manually.
- **Check the installed version**: the plugin's row in **Plugins** shows it, and `package.json` in the installed package directory is authoritative. What each version changed is in [CHANGELOG.md](CHANGELOG.md); when each release shipped, and the artifact it carried, is in [docs/RELEASES.md](docs/RELEASES.md).

## Tools

| Tool | Default | Summary |
| --- | --- | --- |
| **Message recall** | on | One-click recall of pending or sent user messages from the message action row, the pending-steering strip, or the session header, with file restore, composer backfill, and undo. |
| **Sidebar activity bar** | on | Turns the expanded left sidebar into a 46px VS Code-style icon column plus a collapsible panel, and stays visible when the sidebar collapses. |
| **Slash menu Chinese descriptions** | on | Shows skill and command descriptions in the `/` popup in Chinese; names, aliases, and proper nouns stay verbatim. Display-only — skill/command behavior is unchanged. |
| **Conversation Chinese layer** | on | Shows the English text of chat rows (reasoning previews, tool calls, shell commands, row errors, context producers) in Chinese, live. Display-only: it appends a bilingual line or rewrites the row text, and dictionary identifiers resolve with no request. |

## Message recall

- **Per-message recall**: Adds a native-styled recall button next to Copy on every user message and admitted steering message.
- **Pending steering dock**: Shows a compact recall bar above the composer whenever human steering messages are waiting in `inbox['next-step']`, allowing instant in-place removal without leaving the session.
- **Session header quick action**: Adds a **Recall last message** button to the right-aligned session header utilities.
- **Seamless replacement**: Recalling a sent message cancels any active turn, truncates the session right before the target message (or creates a clean blank session when recalling the first message), preserves sidebar order, pin state, and model selection, switches seamlessly, and archives the original session.
- **Safe composer backfill**: Automatically places the recalled message text back into the composer for quick editing. If the composer already contains an unsent draft, the draft is preserved and the toast offers a **Replace draft** button.
- **File restore on recall**: Before an agent's file tool writes, edits, or deletes a file, the plugin snapshots the file's original content and attributes it to the running user message. Recalling restores every file changed by it and all later recalled messages; Undo puts the files back to their pre-recall state. Only changes made through DeepSeek Harness file tools are tracked — shell commands are not.
- **One-click undo**: A cross-session toast in `shell.overlay` lets you restore the archived original session until you send a new message. The toast ships with a tone icon, an auto-dismiss progress strip that pauses on hover, and smooth enter transitions.

## Sidebar activity bar

- Replaces the expanded left sidebar with a 46px icon column and a collapsible panel, and keeps working when the sidebar collapses to its rail.
- Ships DOM guards for the host chrome it restyles: sidebar-collapse snap animation, wheel hand-off inside an overflowing pin list, accessible names mirrored into native `title` tooltips, and foot-action tooltips repositioned above their button.
- **Right-click unpin**: right-click a pinned launcher in the panel column (`插件`, `Bots`, …) and the native context menu offers a pushpin **取消固定 / Unpin** item. The item runs the host's own unpin control — the same action as the hover pin button's `从左侧栏取消固定` tooltip — so the pin list, the focus hand-off and the launcher's removal stay the host's. Launchers without that control (the fixed `插件` panel, or the collapsed rail) keep the platform's default menu. `Menu` key / `Shift+F10` on a focused launcher opens the same menu. The popup is sized to its single label: while this menu owns the shared popup it releases the host's 144px width floor, so no blank strip trails the icon and text, and host menus keep theirs.
- **Unpins survive a restart**: the host keeps its panel pin list in memory, so a restart used to bring every launcher back. The plugin records the launchers you unpin (whichever control you used) in its own `panelPins` config field — a volatile field, so saving it restarts nothing — and replays that choice through the host's unpin controls on the next start. Pinning a launcher again through the host's `更多` list drops its entry, so it stays where you put it.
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

- **What it covers**: the English text inside chat *rows* — the collapsed reasoning preview (`思考 · Let me get the recipe…`), tool-call titles and summaries (`工具调用 · image_recipes`), shell command descriptions (`运行命令 · Find images plugin config`), row errors (`Error: No image model is configured`), and context producers (`上下文注入 · runtime-context`). The assistant's answer prose and expanded reasoning bodies are left alone (the host's own CoT translation owns the latter).
- **Two sources, two costs**: fixed identifiers (`runtime-context`, `image_recipes`, `builtin:desk-figurine`, …) come from a built-in dictionary — instant, no request. Free English prose goes to the Host's optional translator service (anonymous Bing by default; no key, no Session writes) in small debounced batches, cached per fragment, at most two batches in flight and eight per minute.
- **Segments**: a row summary such as `玩法 · builtin:desk-figurine · 基于 1 张参考图` resolves its identifiers segment by segment, keeping the Chinese parts untouched.
- **Display modes**: `bilingual` (default) appends one grey line under the row and keeps the original; `zh` rewrites the row text and restores it the moment you switch back or turn the tool off. The session header carries a three-state button — 双语 → 仅中文 → 关 — that persists through the plugin config.
- **User dictionary**: add entries to `%USERPROFILE%\.dsh\chat-toolbox\chat-zh.json` (flat `identifier → Chinese` map). The Host reads it with an mtime cache; a missing or malformed file falls back to the built-in entries.
- **Display-only and best-effort**: rows are found through the semantic `data-variant` / `data-context-source` / `data-context-summary` attributes; if a future DSH build drops them the guard stays passive. Translation failures leave the row in its original language and log one console warning — the dictionary keeps working.
- Optional: turn it off on the plugin's settings page (`chatZh`) or with the header button.

## Settings

Open **Settings → Chat toolbox** (also linked from a row in General settings) to control both tools and how much restore data is kept. Values are stored in the DSH profile through the plugin config.

| Setting | Default | Range | Description |
| --- | --- | --- | --- |
| `sidebarActivityBar` | on | on/off | Show the VS Code-style sidebar activity bar. |
| `slashMenuZh` | on | on/off | Show skill and command descriptions in the `/` popup in Chinese (names stay verbatim). |
| `chatZh` | on | on/off | Show the English text of chat rows in Chinese, live. |
| `chatZhMode` | `bilingual` | `bilingual` / `zh` | Keep the original and append a Chinese line, or replace the row text. |
| `chatZhTarget` | `zh-CN` | language tag | Target language handed to the translator service. |
| `panelPins` | `[]` | launcher names | Internal: sidebar launchers you unpinned. Written by the plugin when you unpin and replayed on the next start; it has no field on the settings page. |
| `maxMessages` | 100 | 1–10000 | Number of most recent messages that keep file snapshots. |
| `maxRedo` | 20 | 1–1000 | Number of most recent recalls that keep undo data. |
| `maxAgeDays` | 0 | 0–3650 | Remove snapshots and undo data older than this many days; `0` disables age-based cleanup. The running message is never removed. |
| `pruneOnLimit` | on | — | Clean up whenever a new message starts and on every recall. When off, cleanup waits for startup or periodic passes. |
| `pruneOnStartup` | on | — | Clean up once when the plugin loads (DSH start or plugin reload). |
| `pruneIntervalMinutes` | 0 | 0–10080 | Periodic cleanup interval; `0` disables. |
| `persist` | on | — | Save restore data to disk. Turning it off deletes the state file and keeps data in memory only. |

Snapshots and undo data persist to `%USERPROFILE%\.dsh\chat-toolbox\file-snapshots.json`.

Invalid stored values fall back to their defaults individually.

## Layout

```
index.js                    Host service (recall / archive / undo / uiOptions RPC)
remote.js                   Typert Remote descriptors shared by Host and client
client.js                   esbuild bundle of src/client.js (committed; never edit by hand)
cordis.patch.yml            Loader patch that inserts the chat-toolbox plugin row
src/
  recall-plan.js            Pure session-log truncation planner
  file-snapshots.js         Per-message file snapshot store with persistence + rename migration
  retention-settings.js     Shared settings normalization
  client-workflow.js        Client orchestration (switch, backfill, undo)
  settings-page.js          Tool toggles + retention settings page
  client.js                 Client entry: slot registration & apply()
  client/
    strings.js              zh/en UI dictionaries
    icons.js                Inline SVG icon components
    tooltip.js              Portaled tooltip + icon-button wrapper
    utils.js                Clock, content extraction, DOM helpers
    guards.js               DOM guards for the activity bar
    slash-zh.js             Slash-menu Chinese descriptions facade (re-exports slash/)
    slash/                  Cohesive slash module group: dict / rows / live / guard / settings
    zh/                     Conversation Chinese layer: dict / classify / queue / render / guard / live / settings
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
  vendor/                   Vendored Typert Remote info helper
scripts/
  build.mjs                 esbuild bundle build
  release.mjs               One-command release: build, verify, test, bump, tag, push
tests/                      node:test suites (artifact, host service, client UI, workflow, snapshots)
.github/workflows/          ci.yml (checks + bundle drift) and release.yml (pack + GitHub Release)
docs/                       Plugin detail documents (DETAIL.md / DETAIL.zh.md), preview image, release history
AGENTS.md                   Maintainer and agent rules, release procedure
CONTRIBUTING.md             Contributor setup, conventions, and PR checklist
```

## Limitations

- DeepSeek Harness session logs are append-only, so recalling a sent message creates a truncated replacement session and archives the original session.
- Subagent sessions and read-only shared sessions do not expose recall actions.
- Per-message recall shadows the keyed `conversation.chat.node` (`user` / `steering`) renderer while delegating message body rendering to the `conversation.chat.user.content` factory. Because `SlotCore` prevents duplicate declaration of `conversation.chat.user.before`, optional source headers registered into that slot are omitted while this plugin is active.
- The activity bar restyles host DOM structurally (host styles are CSS modules). It is best-effort across platforms: on macOS the collapsed sidebar follows the host chrome; under 768px (drawer mode) the bar appears with the overlay drawer.
- The client learns about `sidebarActivityBar` toggles by polling the `uiOptions` RPC every 15 seconds, so toggling the setting applies within one poll cycle.
- The conversation Chinese layer is a best-effort display layer over the rows the chat renders (virtualized: only visible rows exist in the DOM). Machine translation needs the optional translator plugin; without it, dictionary identifiers still resolve and prose stays as written.
- Host tooltips for the foot actions (e.g. "Import DeepSeek chats") are repositioned above their button while hovered; the bubble itself still belongs to the host and disappears when the pointer leaves, exactly like any host tooltip.
- Slash-menu Chinese descriptions is a display-layer DOM swap (like the activity bar), best-effort across DSH upgrades; it only translates entries present in the built-in dictionary or the user override file, and never changes what the model or host sees.

## Upgrading from `message-recall-pro`

The package was renamed from `@local/message-recall-pro` to `@local/chat-toolbox`; the loader entry id is now `chat-toolbox` and the settings section moved with it.

- **Profile dependency**: replace the `link:` dependency and the `dsh.profile.bundles` entry with `@local/chat-toolbox`, then reinstall so `node_modules/@local/chat-toolbox` resolves to this checkout.
- **Restore data**: state now lives in `%USERPROFILE%\.dsh\chat-toolbox\file-snapshots.json`. When that file is absent, the plugin reads the old `%USERPROFILE%\.dsh\message-recall-pro\file-snapshots.json` once and saves it under the new path. The old directory is left untouched and can be deleted afterwards.
- **Config**: plugin config is keyed by the loader entry id, so a renamed entry starts from defaults. Re-apply any non-default retention values you had set.

## Development

Contributor setup, commit conventions, and the PR checklist are in [CONTRIBUTING.md](CONTRIBUTING.md); maintainer and agent rules, including the release procedure, are in [AGENTS.md](AGENTS.md).

```powershell
pnpm.cmd install
npm.cmd run build   # rebuild client.js from src/client.js
npm.cmd run check
npm.cmd test
```

On Windows PowerShell, use `npm.cmd` if the execution policy blocks `npm.ps1`.

**Before committing**, after changing anything under `src/client/**` (or any module it imports), run `npm.cmd run build` first: the committed `client.js` is the browser bundle and must match the sources, and `tests/artifact.test.js` fails when it is stale.

### Release

Add a `## X.Y.Z` section to `CHANGELOG.md` and commit it, then:

```powershell
npm.cmd run release -- patch    # or minor / major / an explicit x.y.z
```

The script rebuilds, fails when the committed `client.js` drifted from `src/client.js`, runs `check` and the tests, bumps `package.json`, commits `chore(release): vX.Y.Z`, creates the annotated tag, and pushes `main` plus the tag. Pushing the tag starts the Release workflow, which re-runs the checks, packs the tarball, and publishes the GitHub Release. Flags go after `--` (`npm run release -- patch --dry-run`): `--dry-run`, `--no-push`, `--skip-tests`, `--skip-changelog-check`.
