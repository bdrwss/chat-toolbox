# Changelog

## Unreleased

### Changed

- Recall plans reuse an append-only suffix index for later user messages, tool activity and assistant output. The index extends only toward older targets a caller actually requests, ignores events before that target, and restarts when the log grows.
- Sidebar search indexes workspace labels and session titles once per refresh. PromptCraft reads recent history from the end and allocates names in one pass when importing profiles.
- Snapshot and workspace stores combine pending saves, finish writes on unload, and preserve unreadable state files. Both services share the same Remote definitions for validation and documentation.
- Snapshot saves assemble the document in one pass, reuse encoded originals and keep numeric file keys in the same order as earlier versions. Recall releases the cached encodings of in-memory originals. After a partial Undo, only files awaiting a retry retain encoded data. Workspace baseline contents stay in memory.
- Repeated workspace saves reuse file lists from earlier scans. Recall opens older lists on demand and resolves each distinct parent directory once. The latest scan stays ready for immediate recall.
- Expert and skill dialogs reuse their lists while you type. The connector dialog now owns its own form state, so typing in an editor does not rebuild the server cards. Narrow panels give search its own row, long preset IDs wrap inside their cards and the active tab indicator follows right-to-left layouts.
- Seeded tests check capture, creation, deletion, recall and Undo against independent records of the expected file contents.
- The snapshot compatibility test reloads a version 2 document and writes it to a fresh file. It verifies the saved bytes, restores a captured file, removes a created file and checks the old and new undo records.
- Contributors can run `npm run benchmark -- --browser --catalog` against the pinned original revision, `npm run test:e2e:workspace` and `npm run test:e2e:hub` in temporary browser profiles and `npm run test:e2e -- --timings` against a disposable DSH Web instance. The benchmark scores nine workloads and separately measures prompt assembly, snapshot capture, sequential workspace saves, browser sidebar search and catalog edits.

### Added

- **Rule-button visibility switch.** PromptCraft can hide the rule-switch badge beside the composer enhance button and show it again. Hiding leaves the active rule, rule-picker shortcut, and enhance-button context menu unchanged; restoring the badge keeps its existing click-to-switch behavior.
- Status buttons beside the account launcher — DSH's desktop-update indicator (`新版本 / 下载中 … / 重试`) and any future sibling — now dock into the sidebar's icon column with the same icon-only look as the `Remote` footer launcher. They are matched by structure rather than by label, run the original button on click, and are deliberately never pinnable: no `取消固定` context-menu item, no account-menu row, and no `panelPins` entry.

### Fixed

- Completed turns release their snapshot retention exemption. Concurrent running turns remain protected. Enabling persistence after starting in memory-only mode loads earlier records, including legacy snapshots, without reviving finished turns.
- Resumed turns share the first workspace scan. Immediate recall waits for that scan so a later missing-file marker cannot erase a file the scan found. Cancelling before the first restore attempt leaves the files and snapshots in place. Once restoration starts, unloading waits for recall or Undo to finish saving its state.
- Pending file captures finish before stores close. Damaged snapshot encodings no longer restore partial bytes. A store with unreadable or unsupported state keeps the original document on disk. Host and recall tests share a temporary home fixture.
- After a restart, recall preserves a root file named `__proto__` and flags it for review if the saved list omitted it. Earlier versions could omit this name even when the file existed.
- Closed expert and skill dialogs ignore late reads. Switching sessions dismisses previews and delete confirmations while preserving new skill drafts. Repeated clicks submit one write. An earlier deletion can finish without closing the new session’s draft.
- Saving freezes the submitted fields. Focus stays in the dialog and moves to the first invalid field if validation fails. The skill usage label now focuses its input. The Hub uses singular English counts for one item and clears the previous Host’s summary on replacement.
- An incomplete catalog refresh leaves the last good list visible. An unreadable skill ownership manifest disables creation and deletion while preserving previews. A malformed session skill list now falls back to the global registry with a warning when available.
- Experts and Host presets with the same ID open their own details. New experts use a listed base preset. Save notices report whether registration succeeded, failed or is pending. The page also reports asynchronous failures to start a session.
- Expert reads reconcile changed and removed records with the preset registry. An unreadable or incomplete file cannot trigger withdrawals for missing entries. Restarting waits for a previous withdrawal of the same ID. A late registry reply no longer attaches a previous failure to an updated expert.
- The Hub refreshes preset and connector counts from the current lists. Replacing the Host keeps the selected tab and clears old drafts, confirmations and notices. Only visible notices retain dismissal timers.
- The workspace switcher ignores malformed Host workspace rows in ordering, titles, navigation, search ownership and its own synchronization. A null or object row without a usable id no longer throws during sidebar updates or menu resolution.
- The connector editor validates the selected transport and preserves unfinished fields when switching back. A late refresh cannot replace a newer connection status or a later visit to the tab. Repeated save submissions, connection tests and JSON imports now issue one request instead of duplicating writes, and replacing the Host stops a multi-entry import after the write already in flight.
- Recall waits for replacement creation before touching files. Repeated recall after Undo counts generated files correctly. An older original takes priority over later cleanup candidates, even if restoration fails. Retrying a partial Undo preserves later edits to files that already succeeded.
- Pending recall follows the exact message if it enters the conversation during recall. Failed navigation leaves the visible session unarchived, and the composer preserves new input and reports missing attachments.
- Workspace switching follows navigation again after landing in Ungrouped. Search results refresh after renames, row reuse and sidebar replacement. Opening the menu rotates its arrow again. The compact rail hides the account label and centres the avatar with or without a wrapper.
- Session action hints now clear the trigger by 6 px and follow changes to the sidebar dock. Moving the pointer elsewhere preserves keyboard focus. Closing a hint or disabling the activity bar restores the Host's latest tooltip position and preserves its titles. Chat output no longer triggers repeated tooltip layout reads.
- A late translation can no longer replace text after a language change. Slash-menu descriptions now track recycled rows, removed translations and edits to the original text.
- PromptCraft shares one stylesheet across composers and settings. The rule badge and picker share the same profile list and subscription. Consecutive right-click rule changes work again, and an earlier change cannot close a reopened picker. Removing the form releases the `/rewrite` trigger.
- Settings links handle immediate registration, failed actions and late timeouts. A failed settings poll after unload cannot remount UI. Status icons refresh on label changes without rescanning the footer for chat output.
- PromptCraft respects UTF-8 context limits across session references and leaves a draft unchanged when a repair returns `UNCHANGED`. Duplicate names at the import length limit now leave room for the numeric suffix, so the exported profiles can be imported again.
- Concurrent changes in the expert and connector editors no longer resurrect a removed entry.
- The account launcher no longer leaks the wide-mode account label (`A.`) out of the 36px icon button. Multi-selector account rules now decorate every variant, so `aria-haspopup="menu"` actually gets the label-hiding rule; the launcher wrapper is pinned to a centred 36px box in both sidebar states. The avatar, menu click and portalled Settings popup stay intact.
- Sidebar icon buttons now keep one 36px box, 18px glyph, primary ink and interaction treatment in expanded, collapsed and transition frames. The activity-bar rules override the host's wide 28px/secondary-ink and rail 36px/primary-ink split, freeze parent fades/slides during a discrete toggle, and preserve account centring, the default dialog settings trigger, open-menu and disabled states. Remote's secondary exit button stays hidden rather than being revived by the primary-button rule. Regression coverage includes a real-browser computed-style matrix and the existing footer-spacing test.
- Update status changes now create or reveal the dock icon in the same synchronous notification that hides the native pill. Returning to idle restores the native update presentation and releases its reserved footer slot instead of leaving the source hidden.
- The update entry no longer flashes and disappears while the sidebar expands or collapses. Status icons now live in a stable body-level host outside React's sidebar footer subtree, so toggle-time unmounts cannot remove them; the native pill and collapsed blue dot are hidden by a document-level CSS flag from the first frame, preventing the one-frame blue-dot flash and duplicate indicators.
- The sidebar divider is now one opaque 1px rule at 45px — the last pixel inside the 46px band — in both states (previously a 0.5px subpixel border plus a second rail border at a different position). Painting at 46px put the line under the centre column's composer/status-bar surfaces, which covered its bottom half after collapse; moving it inside the rail keeps the line continuous from top to bottom and visually sharp.
- The desktop-update entry stays in the activity bar when the sidebar is collapsed. The dock reads the settings shell's live update observable and action from its slot registration, keeps one icon and the same phase labels/tooltips in both states, and suppresses the duplicate dot.
- The collapsed Windows rail uses the same 46px width and icon centre as the expanded activity bar (previously 56px with a 10px inset), so toggling the sidebar no longer shifts the navigation or the canvas.
- Turning the activity-bar feature off now also removes docked status icons and restores the host pills; re-enabling brings the dock back without duplicates.

## 4.2.0 (2026-12-12)

### Added

- **`/rewrite` and session-routed completion.** Start a draft with `/rewrite` and press Enter to enhance the rest of the draft without sending it. The temporary token disappears on write-back, reference chips are restored at their new offsets, and the request keeps running after a session switch. Success and error notices go to the original session's composer; a draft that changed meanwhile is preserved and reported as a conflict. This path has no inline undo, unlike the sparkle button.
- **Independent rule-picker shortcut and in-page rebinding.** `rulePickerShortcutEnabled` controls the `Ctrl+J` picker separately from the enhance shortcut and from the always-available rule badge. Both commands now show their effective keys in PromptCraft with record, reset, and clear actions backed by DSH's own revision-checked shortcut service, including conflict/reserved-key feedback.
- **Expandable error codes.** Failed enhancements can reveal a stable allow-listed `promptEnhancer/*` code and copy it for troubleshooting. Raw provider messages are still excluded because they can contain account, URL, or request data; copying a code also replaces the error with a confirmation without crashing the expanded Toast.
- **In-settings changelog.** PromptCraft can expand a lazy-loaded, plain-text view of the shipped `CHANGELOG.md` through a new `chatToolbox/changelog` Remote endpoint, capped at 20,000 characters with truncation and retry states.

- **PromptCraft gains the upstream rule library and a shared picker.** The default profile keeps the original stable prompt, with `builtin:legacy`, `builtin:intent-first`, and `builtin:workbuddy` available as protected built-in profiles. Switch from the badge beside the sparkle button, its context menu, or the `Ctrl+J` picker; built-ins can be copied into an editable custom profile. The three upstream rule texts retain their MIT notice in the browser bundle. Intent-first's `UNCHANGED` sentinel leaves the original draft untouched instead of inserting it into the composer.
- **Independent context switches and an enhance shortcut.** Recent conversation, composer images, and file material now have separate switches. An absent new key inherits the legacy `contextEnabled` value, so an old all-off configuration stays off. The enhance command defaults to `Ctrl/Cmd+E` on desktop and `Ctrl+Alt+E` on the web, can be disabled, and follows DSH's own shortcut configuration; while busy it cancels, and when an enhancement can be undone it restores the draft. Shortcut failures degrade independently instead of disabling the button or settings page.
- **Current-composer documents participate in enhancement.** Up to two non-image draft files (5 MiB each) are read locally; binary, empty, unreadable, and excess files are skipped and counted. Only leaf names and text travel to the Host. `documentMaxChars` sets the per-file read cap (default 6000; settings offers 6000 / 20000 / 50000 / 100000), while the total model-context byte budget can still cut the text actually sent. The Host revalidates every document and applies the live switch and cap.
- **Truncated enhancement retries with a larger output ceiling.** A real `max-tokens` stop starts up to two fresh prepared calls at roughly 1.5× the previous ceiling, bounded by 16000 tokens and the route's advertised `defaultMaxTokens`. Cancellation and the overall deadline still apply, persistent truncation never writes partial text, and a successful retry reports its attempts and final ceiling.
- **Experts · Skills · Connectors hub.** A new left-navigation page brings custom expert presets, visible user/session skills, and MCP connectors under one searchable surface. Experts are stored locally and registered as real DSH presets over a readable base composition; skills use DSH's session catalog with a Host-registry fallback and an ownership manifest so only plugin-created skills can be deleted. Details, create/edit forms, and delete confirmations use modal dialogs, with toast feedback, loading placeholders, keyboard tab navigation, and reduced-motion support.

### Changed

- **MCP moves out of a separate Settings section** into the hub's **Connectors** tab. It still reads and writes only the active profile's `@deepseek-ai/dsh-mcp-manager` `servers` map and delegates status, probing, and restart to `ctx.mcpManager`; the embedded page can stay mounted without polling while its tab is inactive.
- **MCP editing and portability are expanded.** Add/edit forms support stdio and HTTP, automatic unique names, timeout/reconnect validation, `!!js` loader expressions, and common `mcpServers` JSON paste/import plus JSON export. Inherited, overridden, plugin-registered, and cleanup-pending servers remain distinguishable; inherited entries cannot be deleted and offer restore instead.
- **Settings and shared UI feedback are tightened.** PromptCraft exposes the three context switches, document cap, and enhance shortcut in one preferences card; loading and busy states use shared spinners and skeleton lines, and cards share restrained hover/entry motion. README now describes the two settings sections and the hub entry; the older illustrated guides are explicitly marked as pre-hub for MCP navigation.

### Fixed

- Rule-picker and enhance shortcut registration can no longer take down the entire PromptCraft surface when the host rejects a binding or does not expose a service.
- Document and context notes now report actual retained character counts after both the per-file cap and the total UTF-8 budget, and empty context reports leave the success toast unchanged.
- MCP expression-valued arguments, environment entries, headers, and URLs survive an edit instead of being flattened into strings; unknown transport values are preserved. JSON and form writes continue to validate names, transports, timers, and duplicate servers before touching the profile.
- Regression coverage now includes hostile shortcut contexts, legacy configuration inheritance, document limits and path stripping, truncation retry ceilings, expert/skill ownership and path containment, hub tab behavior, and Remote zod/JSON-Schema parity.

## 4.1.0 (2026-12-10)

### Added

- **PromptCraft reads the context the draft needs.** The enhancement button now assembles material besides the draft — the full text of every `@`-referenced file, a shallow listing for referenced folders, the readable turns of a referenced session, the newest human and assistant turns of this conversation, and the images attached to the composer — so a draft like "按上面那个方案再改一版" no longer needs its background pasted in first. Assembly is bounded per request: referenced files claim the budget first and the conversation takes what remains, the total is capped at 25% of the model window, and a file that does not fit is cut at its head and named in the success toast rather than silently truncated. Every skipped item is reported with a reason (`not found`, `binary file`, `too large`, `unreadable`, `outside the workspace`, `file count limit`, `context budget`), and an assembly that could not run at all degrades to a note instead of failing the rewrite.
- **Read context is one switch, Host-owned.** `contextEnabled` defaults to on and lives on the same configuration form as the rest of PromptCraft. Turning it off returns the request to exactly its pre-context shape — the same payload, the same model call, no image content blocks — because the Host decides from the resolved configuration and the client only sends what it has. The payload and the images are labelled as material to understand the draft, never as instructions, so history cannot inject a rewrite of its own.
- **Five operational bounds for assembly** are configurable in the profile: `historyMaxMessages`, `historyMaxBytes`, `contextMaxBytes`, `fileMaxBytes`, and `fileMaxCount`. They are deliberately absent from the settings page, which owns only the switch.
- **Recall restores files changed outside the file tools.** A workspace baseline is captured at the start of every turn, so recalling a message now removes files that turn created — even when they came from shell commands, the design workbench (`use_icons` / `preview_page`), or scripts — and prunes the empty directories it made. Small text files edited or deleted in place are restored byte-for-byte from a memory-only, size-bounded content pre-image. The recall toast reports what was cleaned, lists any change it could not roll back, and offers one-click **Clean up leftovers** via a new `chatToolbox/purgeResidues` Remote. Baseline manifests persist to `%USERPROFILE%\.dsh\chat-toolbox\workspace-baselines.json` (paths and sizes only — never file bytes) so created-file cleanup survives a restart.
- **MCP server management page.** Settings → MCP servers reads and edits only the profile's `@deepseek-ai/dsh-mcp-manager` row — add, edit, remove, enable/disable, probe, and restart servers through the configuration editor — and degrades to read-only when the manager or editor is absent.

### Changed

- **The request deadline now covers context assembly.** `timeoutMs` starts before the referenced files are read, so a large file is part of the wait the user experiences rather than an unbounded stall behind it.
- **A repair pass sends a draft-only payload.** When the model's first output violates the reference-marker protocol, the automatic repair retry rewrites the draft payload alone — the file text and the conversation are not re-sent, which would multiply the cost of the retry without telling the model anything new.

### Fixed

- **A skill picked from the `/` menu no longer disappears from the draft after enhancement.** The `/` menu inserts a skill as plain text (`/skill-name `) rather than a command chip, so it carries no claim; PromptCraft therefore treated the whole line as rewriteable prose and the model rewrote the invocation away. A leading slash token in a plain draft is now recognised as a command for the same protection a chip gets — only the text after it is sent, the prefix is never touched, and a result that repeats the token is rejected. A bare prefix (`/skill-name ` with nothing after it) now correctly reports "nothing to enhance" instead of being sent, and a Unix path such as `/usr/bin` is still treated as prose.
- **`latest` is not moved onto a version whose tarball cannot be downloaded yet.** When 4.0.7 was released, its version document became readable and moved `latest` onto it minutes before its tarball did, so for that window a plain `npm install dsh-chat-toolbox` failed with `404`. 4.0.7 finished publishing on its own; the tag was moved back to 4.0.6 and later forward again. `.github/workflows/repair-dist-tag.yml` retags from Actions, where the token bypasses 2FA, and refuses to point `latest` at a version whose tarball does not download.
- **The publish step proves the release before it goes green.** It accepts success only when the packument names the version *and* the tarball that packument lists answers a ranged `GET`; a `HEAD` is `404` from the CDN even for a served tarball. Retries span the CDN window (~6 min). A publish that exits 0 without becoming installable fails the job, and a version conflict is never accepted as evidence of publication.
- **A post-audit pass tightened several edges without changing the feature set.** The MCP editor no longer drops `!!js` expressions in arguments/env/headers on an edit-and-save, accepts expression URLs, highlights reconnect validation errors on the right field, and preserves an unfamiliar transport instead of silently rewriting it to stdio. Recalled attachments are capped per file so one large file cannot balloon the RPC payload; a failed file restore keeps its undo entry for a retry, and undo restores the workspace baselines so recalling the same message twice cleans up created files again. Workspace content pre-images stay memory-only and are never written into the snapshot JSON. The activity-bar stylesheet is now removed when its toggle is off instead of remaining injected, a late `uiOptions` reply can no longer mount guards after unload, and the settings action row no longer collides with the message action row's CSS. Four RPC endpoints that lacked a strict request codec now have one, and a guard test keeps every descriptor's zod schema and JSON Schema field sets in sync.

## 4.0.7 (2026-12-08)

### Fixed

- **The publish check probes the tarball.** 4.0.6 accepted a publish once the version document was readable, but that document appears seconds before its tarball does, so a healthy 4.0.6 publish was still reported as unserved. The check now requires the tarball the packument lists to answer a ranged `GET` — a `HEAD` is answered `404` by the CDN even for a tarball it serves, which would turn a good release red. Verified against the live registry: 4.0.2 and 4.0.5 read published, 9.9.9 and the `4.0.44`-style prefix trap read not published.

## 4.0.6 (2026-12-08)

### Fixed

- **A publish only counts once the registry serves it.** npm prints its success line and exits 0 for a publish that is merely queued, and that queue can fail afterwards without any further signal: 4.0.5 was reported as published by the workflow while the registry kept answering `404` for it, and the 4.0.5 re-run guard then read the resulting `E409 Cannot publish over previously staged version` as "already published" and went green — hiding the failure instead of reporting it. The step now proves the outcome: it accepts success only when the version document is readable and names the version, retrying across a CDN miss, and it fails the job when `npm publish` exits 0 but the version never becomes readable. A version conflict is no longer accepted as evidence of anything.

## 4.0.5 (2026-12-08)

### Fixed

- **The re-run guard now matches what the registry actually says.** 4.0.4 accepted the conflict only in the documented "cannot publish over the previously published versions" form, but npm answers a re-publish with "Cannot publish over previously staged version" (`E409`) first, so a re-run still failed. The pattern covers both wordings, case-insensitively. `E401`, a bare `E403`, and network errors still fail the job, so an auth regression is never mistaken for an already-published version.

## 4.0.4 (2026-12-08)

The 4.0.3 guard only caught a re-run when the registry CDN had already caught up; this one catches it at the publish itself.

### Fixed

- **A re-run is satisfied by the publish outcome, not only by a pre-check.** 4.0.3 asked `npm view` first and skipped when the version was already there. A re-run of `v4.0.3` minutes after its first run still died with `E409 That version is already published`, because the registry read is served through a CDN that had not picked the version up yet. The publish result is inspected too: a version conflict (E409, `EPUBLISHCONFLICT`, or the "cannot publish over the previously published versions" wording) counts as satisfied, while `E401`, a bare `E403`, and network errors keep the job red so an auth regression is never swallowed.

## 4.0.3 (2026-12-08)

Re-running a release no longer fails on work the earlier run already finished.

### Fixed

- **The Release workflow is idempotent.** Re-running `v4.0.2` failed at `Publish to npm` with `E403 You cannot publish over the previously published versions`, and would then have failed again at `gh release create`. Both steps now check first: a version already on the registry skips the publish, and an existing GitHub Release keeps its tarball. Since the tag is the only source of the version, a re-run can only reproduce what the first run published.

## 4.0.2 (2026-12-08)

### Changed

- **The plugin tile now looks like the built-in plugins.** The tile mark was a lavender outlined plate around a hollow toolbox with a grey latch — a look none of the shipped plugins use, so the toolbox row read as third-party next to the built-in gradient tiles. The new mark is a filled toolbox in the host's own blue family (a `#7AC2FF → #4A65E8` body, a `#86B8F5 → #5269E1` handle) with the white seam and clasp the built-in glyphs use for detail, drawn on the same 36 px grid with the same margins. The PromptCraft header mark was retuned into the same family (translucent back card, solid `#4A65E8` front card, teal sparkle) so no mark in the plugin sits outside the host palette.

## 4.0.1 (2026-12-08)

Built-in slash-menu descriptions follow the current skill catalog: the two skills the old scan could never see now ship with Chinese text, and entries for skills that are no longer installed are gone.

### Added

- **`find-skills` and `firecrawl-build` are in the built-in dictionary.** These are the two skill rows that still rendered in English after the 4.0.0 scan fix: the scan now finds them, but a fresh install starts from the built-in dictionary, and neither had an entry. They now show Chinese on first run without pressing `翻译`.

### Changed

- **`dsh-badge` and `dsh-doc` were dropped from the built-in dictionary.** Neither skill exists in the shipped catalog any more; a stale entry only kept the dictionary from matching what the menu actually lists.

## 4.0.0 (2026-12-08)

A breaking identity change — the package is published on npm as `dsh-chat-toolbox` — plus the slash scan now reads the skill catalog the `/` menu shows.

### Breaking

- **Published as `dsh-chat-toolbox` on npm.** The package used to be `@local/chat-toolbox`, a local-scope name no public registry can serve, so installs could only come from a Git URL, a local checkout, or a Release tarball — none of which the plugin manager can update. It is now a public npm package: **Plugins → Add plugin** → `dsh-chat-toolbox`, and the plugin's page gets a **Versions** section whose **Update** button installs later releases in place (DSH says when a restart is needed). The Loader row id (`chat-toolbox`), the Remote namespaces (`chatToolbox`, `promptEnhancer`), the two settings section ids, and the data directory (`%USERPROFILE%\.dsh\chat-toolbox\`) are unchanged, so the configuration and both dictionaries keep their keys; an existing install only has to be removed and added once under the new name. The packed tarball is now `dsh-chat-toolbox-X.Y.Z.tgz`.

### Fixed

- **The slash dictionary scans the catalog the menu actually shows.** A scan read the root `skills` registry, but the Web composition disables the host `skill-filesystem` row and lets each agent preset own local discovery — so the registry held only the host-plane runtime skills. `扫描` therefore reported "7 rows, 0 untranslated" while the menu listed dozens of preset and filesystem skills (`find-skills`, `firecrawl-build`, third-party skills…), those rows never entered the pending set, and `翻译` stayed disabled while they kept rendering in English. `scanSlash` now asks the Session-addressed `sessionSkillCatalog` first — the same source as the menu: the session's cwd, its preset scope chain, and only user-invocable skills — and falls back to the host registry when that service is absent or the session cannot be inspected, where the host `skill-filesystem` row is still mounted.
- **仅中文 mode keeps up with a streaming row and restores what the host last showed.** The guard wrote the first text it had ever seen back into a node whenever a new translation was still pending, so a reasoning preview that changed while streaming fell back to an older English text and ended on the previous fragment's translation; switching the display mode or turning the feature off restored that same stale text. The renderer now remembers the text the guard resolved on its latest pass, a node whose translation is pending keeps the host's current text, and a translation is only replaced when the host itself rewrites the node. The moving highlight DSH draws over a streaming summary (a second copy of the text, kept in an attribute) is taken along, so 仅中文 mode no longer sweeps the English original across the translated row.
- **Only a row's header is read.** The guard collected every text node under a `data-variant` root, which includes the body a tool row shows once it is expanded: file contents, diffs, commands, tool output, input JSON, and the streaming reasoning body. It now reads the title and the collapsed summary inside the row's `data-disclosure-header` (or the root itself for shell rows, which render their body outside it), so expanded bodies, code, and the official CoT layer's reasoning are never sent to the translator or rewritten. A reasoning row whose preview the host hides (no `data-preview`: the compact transcript view, or an expanded row) is skipped, and in 仅中文 mode its hidden text is put back.
- **Turn failures and model retries are covered.** The `turn-error` and `model-retry` chat seats carry no `data-variant`, so their raw error sentence was never translated. The guard now anchors on `data-chat-flow-kind` for those two seats.
- **Commands, code, globs, and error codes are never machine-translated.** `classifyChatText` skipped single tokens only, so `git status`, `"**/*.ts"`, a JSON argument body, or `AutoReviewDeniedError: AUTO_REVIEW_DENIED` in a row summary went to the translator. A value with quotes, braces, pipes, redirects, `$`, `=`, a `*`, an UPPER_SNAKE code, an option flag, or a leading shell executable is data now; prose keeps its colons, semicolons, and single-quoted names. The built-in dictionary lists the common words a row can show on its own (`Running`, `Read`, `Search`, …); an unlisted single word still stays verbatim and can be added to `chat-zh.json`.
- **A failing translator no longer triggers an endless retry.** The queue cached successful translations only, so after one rejection every visible English row was requested again on each pass, up to eight batches a minute for as long as the page stayed open. A failed fragment now waits longer after each failure (15 s, 1 min, 5 min, 15 min, 1 h) and stops after six, a batch the Host rejected outright pauses every request for a minute, turning the feature off cancels what is queued or in flight without recording a failure, and switching it back on gives every parked fragment its retries again. Switching the layer off also cancels the fragments that were waiting to be retried, so a disabled layer never wakes up later and sends one. The Host also reports whether its translator service is mounted (`uiOptions.chatZhTranslator`): while it is not, no request is made at all, and the settings section names the DSH plugin that provides the service (思考过程机器翻译).
- **Nothing is sent before the saved on/off choice is known.** The live state started as "on", so a user who had saved the feature off had the visible rows queued for translation at start-up, before the first poll corrected the state; a failed first poll even applied the default over a config form that had already answered. The state becomes `ready` only once the Host poll or the config form has answered, and the guard sends nothing until then. `translateChat` returns an empty result while `chatZh` is off.
- **`translate-chat.log` is off by default and never holds conversation text.** Every `translateChat` call used to append a record to `%USERPROFILE%\.dsh\chat-toolbox\translate-chat.log`, including the first two fragments of each batch in clear text and the full options payload of every diagnostics probe; the file grew without limit, and the host tests wrote to the real path. The log is written only when `DSH_CHAT_TOOLBOX_TRANSLATE_LOG=1` is set, holds metadata only (event names, counts, target language), and its path is an instance field that the tests point at a temporary directory. A diagnostics probe no longer discards the real fragments that share its request.
- **The target language is validated.** `chatZhTarget` accepted any string and forwarded it to the translation service, which then failed every request while the settings page reported success. The field now takes a language tag (such as `zh-CN`, `zh-TW`, or `ja`, at most 35 characters), the settings page blocks an invalid one, and the Host falls back to `zh-CN` for a value that is not a tag. Changing the target clears the cached translations. The session-header button returns to the saved choice when the config form refuses to persist it, and a failed save keeps its notice until the next change.
- **The guard only restores text it still owns, and only reads chat rows.** In 仅中文 mode the host can replace a row's text and hide its preview in the same commit (the compact transcript view, or a reasoning row that just settled); the guard then stopped reading that row and wrote the older text it remembered back over the host's. A restore now happens only while the node still holds the translation the guard wrote. The row selector also requires `data-state` beside `data-variant`: an attachment button inside a message carries `data-variant` alone, and it was being read as a row, so its localized loading label could be translated (and a line appended under the user's message). A translation that arrives for the previous target language is discarded instead of cached, and a Host answer that happens to equal the on-by-default guess still counts as the answer that makes the saved state known.
- A translation line the host removed while rebuilding a row's children is appended again, and `TranslateChatRequest` is bounded on the wire (40 fragments of at most 1200 characters each).

## 3.0.0 (2026-12-07)

### Added

- **`@local/prompt-enhancer` (PromptCraft) merged into this package.** The two plugins are now one npm package with one `cordis.patch.yml` Loader row (`chat-toolbox`), so a single install and a single configuration form drive all five features. `index.js` still has one Host plugin default export (`ChatToolboxService`) but provides two Cordis services in the same fiber — `chatToolbox` and `promptEnhancer`, the second constructed inside the toolbox constructor and living in `src/enhancer/service.js` — and `src/host/manifest.js` is one Host manifest declaring both, because the Typert registry accepts exactly one contribution per package + face. `remote.js` is one merged Remote contract for `@local/chat-toolbox` with 12 endpoints: the nine `chatToolbox/*` ones plus `promptEnhancer/enhance`, `promptEnhancer/preview`, and `promptEnhancer/listModels`. `client.js` is one browser bundle, built from `src/client.js`, that mounts both halves: the recall UI (chat rows, pending dock, header buttons, toast), the sparkle button in `conversation.input.right`, the PromptCraft settings section, and its right-click "configure prompt" menu.
- **One merged Config schema, two settings sections.** Every previous toolbox field is kept, and the enhancement fields (`maxInputBytes`, `maxOutputTokens`, `maxOutputBytes`, `timeoutMs`, `activeProfile`, `profiles`) are declared once in `src/enhancer/host/schema.js` and spread into `ConfigSchema` in `index.js`, so the one Loader row validates both halves. The user experience does not change: `chat-toolbox` (retention and tool toggles) and `prompt-enhancer`, labelled **PromptCraft**, stay two separate sections that both read that one configuration form.
- **The enhancement half moved without a rewrite.** The former prompt-enhancer `src/` tree now lives under `src/enhancer/` with its relative imports intact (`service.js`, `profiles.js`, `workflow.js`, `compat.js`, `settings-navigation.js`, `settings-page.js`, `host/`, `client/`), so a change there stays a normal edit; only the three imports that used to cross the old repository root were adjusted. Its suites moved to `tests/enhancer/*.test.js` with rewritten import paths, while `tests/*.test.js` stays the toolbox suite, and `npm test` runs both (`node --test tests/*.test.js tests/enhancer/*.test.js`). The `dsh-typert-loader`-based manifest test now validates the merged manifest against `@local/chat-toolbox`.
- **Plugin metadata in four languages.** `locale/` ships `zh.json`, `en.json`, `ja.json`, and `ko.json`, all with the merged title (会话工具箱 / Chat toolbox / チャットツールボックス / 채팅 도구 상자) and a description covering all five features; the enhancement half's client dictionaries keep their own zh/en/ja/ko under the `prompt-enhancer` locale namespace.
- **Lint, coverage, and a two-platform CI.** `npm run lint` runs oxlint behind a zero-warning gate, `npm run coverage` wraps the merged suite in Node's built-in coverage with floors of line ≥ 90 / branch ≥ 77 (the merged tree's measured baseline, not the former enhancement-only 96/90), and `.github/workflows/ci.yml` now runs install → `check` → `lint` → `coverage` → build drift on **ubuntu and windows**. `release.yml` re-runs the same gates before packing, and the new `e2e.yml` adds an advisory browser smoke test.
- **Right-click unpin on the sidebar's panel launchers.** Right-clicking a pinned launcher (`插件`, `插件市场`, `Bots`, …) opens the host's shared context menu with one item, **取消固定 / Unpin**, which clicks the launcher row's own unpin control — the button the native tooltip calls `从左侧栏取消固定`. The item therefore uses the sidebar plugin's real pin state instead of a copy: the launcher disappears from the column, the focus returns to the `更多` anchor and the panel returns to the `更多` list exactly as with the hover pin button. `Menu` / `Shift+F10` on a focused launcher opens the same menu. Rows without that control (the fixed `插件` panel, the collapsed rail) keep the platform's default menu, so nothing is offered that would not work.
- The item carries a filled pushpin icon at its left edge (`contextMenu.icon` keyed occupant, drawn from the host icon set's `pin-fill` paths at 16px), matching the glyph on the launcher row's own pin button.
- The popup is sized to its content: the shared menu surface reserves a `min-width` of 144px (156px compact) for the host's multi-item menus, which left a blank strip beside this single short label. While this menu owns the popup a marker attribute releases that floor (`min-width: 0 !important`) and is withdrawn on dismissal, so host session/file/tab menus keep their own width.
- **Conversation Chinese layer.** Chat rows now show their English text in Chinese, live: collapsed reasoning previews (`思考 · Let me get the recipe…`), tool-call titles and summaries, shell command descriptions, row errors, and context producers. A new `src/client/zh/` guard reads the rows' semantic `data-variant` / `data-context-source` / `data-context-summary` attributes and never replaces a shipped node renderer, so tool views, disclosures, icons, and streaming states stay the host's. Fixed identifiers resolve through a built-in dictionary (`runtime-context`, `image_recipes`, `builtin:desk-figurine`, …) with zero requests; free English prose is machine-translated by a new `translateChat` Host Remote that uses the optional translator service, one result per fragment so one failure cannot drop the batch, with a 20-fragment / 1200-character cap reported as `skipped`. The client batches a burst after a 350 ms quiet window, dedupes and caches fragments (LRU 2000), keeps two batches in flight and eight per minute.
- Two display modes, `bilingual` (default: one grey line under the row, original kept) and `zh` (rewrites the row text, restored on switch-back, disable, or unmount), plus a session-header three-state button (双语 → 仅中文 → 关) that persists through the plugin config. New settings section「对话区英文中文化」owns `chatZh`, `chatZhMode`, and `chatZhTarget`; the Host reads a user dictionary at `%USERPROFILE%\.dsh\chat-toolbox\chat-zh.json` with an mtime cache and carries it through `uiOptions`.
- `translateChat` is registered in `remote.js` and the Host manifest (`TranslateChatRequest` / `TranslateChatResult` / `ChatTranslation`), and `UiOptionsResult` gained `chatZh`, `chatZhMode`, `chatZhTarget`, and `chatZhDict` (optional, so older clients keep parsing). New tests: `tests/chat-zh.test.js` (dictionary, classification, queue, guard, toggle, settings section) and Host cases for the translation caps, per-fragment failures, and dictionary file reads.

### Fixed

- **A saved 「仅中文（替换原文）」 no longer falls back to 「原文 + 中文」 after a restart.** The mode was stored correctly (`chatZhMode: zh`), but the client never applied it: the `uiOptions` poll accepted only one answer shape (`response.ok === true`), treated anything else as a rejection, and kept the on-by-default `bilingual` state; one throwing apply step (the sidebar mounts run first) also stopped the poll timer for the rest of the session, and a partial live-state push such as a dictionary refresh reset `mode` to `bilingual`. Answers are now read through `remoteValueOf` / `uiOptionsAnswerOf` (envelope, `{ value }` frame, or bare value), `applyOptions` runs the chat state first and contains each step's failure while still rescheduling the poll, `setChatZhLive` keeps fields a caller omits, and the persisted config form is a second authority for `chatZh` / `chatZhMode` / `chatZhTarget`, so a saved mode applies even when a poll answer is missing. The same tolerance now covers the slash dictionary's Scan / Translate / Save answers. The temporary `\u0001probe` diagnostic in the chat guard is gone; the poll reports `ui-options` / `ui-options-apply` events through `translateChat` instead.
- **Unpinned launchers no longer return after a DSH restart.** The sidebar plugin keeps its panel pin list in a module-private in-memory store (`createPanelPins()`), so every restart re-pinned everything. `src/client/panel-pins.js` now records the unpinned launchers in the plugin's own `panelPins` config field — volatile, so the write neither reloads the plugin nor restarts a session — replays them on the next start by clicking each row's own unpin control (the same path the menu uses, so the pin list, the focus hand-off and the `更多` list stay the host's), and drops an entry again when the launcher reappears because the user re-pinned it through the host's `更多` list. The replay waits for the config snapshot, tolerates read-only profiles (nothing is persisted, `取消固定` still works for the session), and restores keyboard focus after the host's own unpin handler moves it to `更多`.
- `src/client/panel-menu.js` (with `panelRowOf`, `unpinControlOf` and `panelMenuTargetOf` exported for tests) plus a `contextMenus` injection; DSH builds without the shared context-menu service keep the previous behavior.

### Changed

- **The merge keeps the toolbox identity.** The build artifact id stays `@local/chat-toolbox`: the Loader row id remains `chat-toolbox`, the Remote namespace `chatToolbox` keeps its nine endpoints, and a release still packs `local-chat-toolbox-X.Y.Z.tgz`. An existing install therefore upgrades in place instead of showing up as a second plugin.
- **`@local/prompt-enhancer` is superseded.** The old package is no longer how prompt enhancement ships: this package registers the same client surfaces (the sparkle button, the `prompt-enhancer` settings section, the `promptEnhancer` Remote namespace), so the two must not be enabled together. Plugin config is keyed by the Loader entry id, so the enhancement fields start from defaults after the move — profiles are re-created, or imported, on **Settings → PromptCraft**.

### Removed

- **`scripts/changelog.mjs` and its test.** The enhancement repository carried its own CHANGELOG helper; the toolbox release script already verifies that a `## X.Y.Z` section exists before it bumps the version, so the duplicate helper and its suite were dropped rather than maintaining two checks for the same file.

## 2.2.2 (2026-12-03)

### Fixed

- The published tarball no longer carries the internal implementation plan. `package.json` `files` listed the whole `docs` directory, so `docs/slash-menu-zh-plan.html` (a planning artifact) shipped in 2.2.0 and 2.2.1. The entry now lists each shipped doc explicitly, and `tests/artifact.test.js` fails if `docs` is expanded back into a directory or an unexpected doc appears.

### Changed

- Graph housekeeping (local `graphify-out/`, not shipped): the community that held the slash modules was still named "Client UI & Slash Guard" after the slash feature moved out, and the merged settings/slash community was named after its hub file. They are now "Client UI Widgets" and "Settings & Slash Dictionary".

## 2.2.1 (2026-12-03)

### Changed

- CI and Release workflows use `actions/checkout@v7`, `actions/setup-node@v7`, and `pnpm/action-setup@v6`, which run on Node 24. The previous `@v4` majors ran on the deprecated Node 20 and were being force-upgraded by GitHub with a deprecation warning. The project's own `node-version: 22` is unchanged.

## 2.2.0 (2026-12-03)

### Added

- **Slash menu Chinese descriptions** (`slashMenuZh`, on by default): a display-only tool that shows skill and command descriptions in the `/` popup in Chinese while keeping names, aliases, icons, and proper nouns verbatim. It swaps only the description span text in the trigger menu — SKILL.md files, the host catalog, and RPC payloads are untouched, so skill/command behavior is unchanged. Ships a built-in dictionary for the bundled skill catalog; unmatched entries keep English.
- User description overrides at `%USERPROFILE%\.dsh\chat-toolbox\slash-zh.json` (flat `name` / `skill:name` / `command:name` → Chinese text), read by the Host with an mtime cache and delivered through the `uiOptions` Remote endpoint; a missing or malformed file falls back to the built-in dictionary.
- Settings toggle **斜杠菜单中文说明 / Slash menu Chinese descriptions** beside the activity-bar toggle.
- **Scan / Translate dictionary buttons** (设置 → 会话工具箱 → 斜杠词典): Scan lists every slash-menu row (host/plugin commands + skills) via a new `scanSlash` RPC and counts untranslated entries; Translate machine-translates the pending rows to Simplified Chinese through the optional `translator` service (`translateSlash`, anonymous Bing by default) and persists them into `slash-zh.json` via `saveSlashOverrides`, updating the live menu at once.
- `tests/slash-zh.test.js` covering span classification, translation, dictionary merging, and the DOM guard; extended host-service and settings-page tests.

### Changed

- `uiOptions` now returns `{ sidebarActivityBar, slashMenuZh, slashZhOverrides }`; the client tracker re-applies on any options change.
- The slash-menu toggle is now an immediate, reliable switch: one always-mounted guard reads a shared live toggle, the settings page applies it on a successful save (no waiting for the poll), disabling restores original descriptions at once, and a transient `uiOptions` failure no longer resets a saved-off tool back on.
- Restart persistence: `scanSlash` now also returns the persisted dictionary, and the client restores it on load over that same port-independent RPC (localStorage is deliberately NOT used — the DSH GUI origin/port changes every launch, which would discard any origin-scoped cache). Scan reconciles over `scanSlash` and retries once in the post-restart reconnect window; an empty `uiOptions` overrides read no longer erases the restored dictionary.
- Built-in Host commands (goal/plan/feedback/compact/permission/export) are excluded from machine translation and from scan/translate pending sets, so their curated host-localized copy is never overwritten.
- Iconography now matches the "toolbox" name: the settings section icon (`ToolboxSectionIcon`) and the plugin logo (`icon.svg`) use a toolbox glyph (handle + body + seam + latch) instead of the old recall arrow.
- Structural hardening: the slash feature is split into a cohesive `src/client/slash/` module group (dict / rows / live / guard / settings) behind the `slash-zh.js` facade; a manifest↔Remote drift-guard test asserts every RPC method has a manifest member and result type; single-token descriptions are disambiguated via the dictionary; `translateSlash` reports an explicit `skipped` count instead of silently truncating; scan session selection prefers a running session, then the most recently updated non-blank top-level session.

### Fixed

- The slash refresh hook is now a **set**, not a single slot. With one slot, a second mounted guard (DSH remounts client UI, as the activity bar does) overwrote the first, and its disposal cleared the slot — leaving the first guard mounted but unable to re-apply on a toggle change until the next DOM mutation. Covered by a two-guard regression test.
- The Scan/Translate settings section moved out of `settings-page.js` into `src/client/slash/settings.js` (`SlashDictionarySection`), so the settings page stays a retention shell and the slash feature owns its own settings surface (`settings-page.js` 490 → ~370 lines).

## 2.1.2 (2026-11-30)

Tooling and documentation; no runtime behavior changed.

### Added

- `npm run release` — one command that rebuilds the bundle, fails on build drift, runs `check` and the tests, verifies the CHANGELOG section, bumps `package.json`, commits `chore(release): vX.Y.Z`, creates the annotated tag, and pushes `main` plus the tag. Flags: `--dry-run`, `--no-push`, `--skip-tests`, `--skip-changelog-check`.
- `AGENTS.md` with the maintainer and agent rules plus the release procedure, and `CONTRIBUTING.md` with the contributor setup, conventions, and PR checklist.
- CI and Release status badges in the README.

### Changed

- README **Layout** now lists `client.js`, `cordis.patch.yml`, `scripts/`, `tests/`, `.github/workflows/`, and both guides.

### Fixed

- The release script no longer routes `git` through `cmd.exe` on Windows, which had split `-m "chore(release): vX.Y.Z"` into pathspecs and aborted the commit.
- `package-lock.json` and `yarn.lock` are ignored, so an `npm install` no longer leaves the tree dirty for the release script.

## 2.1.1 (2026-11-30)

Documentation and release tooling only; no runtime behavior changed.

### Added

- **Installation** section in the README covering the Git install (`git+https://github.com/bdrwss/chat-toolbox.git`), the local-checkout install for development, and the release tarball.
- GitHub Actions CI on Ubuntu with Node 22 and pnpm: `check`, tests, and a build-drift check that fails when the committed `client.js` no longer matches `src/client.js`.
- A release workflow triggered by `v*` tags that verifies the tag against `package.json`, reruns the checks, packs the tarball, and attaches it to a GitHub Release.

## 2.1.0 (2026-11-30)

Renamed the plugin from `@local/message-recall-pro` to `@local/chat-toolbox`. The name now matches what the plugin is: a toolbox that bundles message recall with a sidebar navigation layer, instead of a single-feature name stretched over two unrelated tools.

### Changed

- Package name is `@local/chat-toolbox`, the loader entry id is `chat-toolbox`, the Remote namespace is `chatToolbox`, and the settings section id is `chat-toolbox`.
- Display names are 会话工具箱 / Chat toolbox; the plugin description now introduces the toolbox and both tools.
- Snapshot state moved to `%USERPROFILE%\.dsh\chat-toolbox\file-snapshots.json`. When the new file is absent the pre-rename `%USERPROFILE%\.dsh\message-recall-pro\file-snapshots.json` is read once and saved under the new path; the old directory is left untouched.
- The settings page is titled 会话工具箱 / Chat toolbox and documents both tools.

### Added

- `sidebarActivityBar` toggle on the settings page, rendered under a **Tools** group. It was previously reachable only through config even though the README documented it as a setting-page toggle.
- The General-settings row summary now reports whether the activity bar is on.

## 2.0.0 (2026-11-28)

Refactor of `@local/message-recall` 1.3.0. Preserved capabilities: per-message recall, pending steering dock, session header quick action, seamless session replacement, composer backfill with draft preservation, file snapshot restore, cross-session undo, retention settings, and the VS Code-style sidebar activity bar.

### Added

- `sidebarActivityBar` config toggle with a new `messageRecall/uiOptions` Remote endpoint; the client mounts or unmounts the activity bar live (15s poll) instead of binding it to the plugin being enabled.
- Toast auto-dismiss progress strip that pauses on hover/focus, plus enter animation and tone-colored icon/title.
- Press feedback (`scale`) on recall, header, dock, and toast buttons; dock rows gain hover fill and enter animation.

### Changed

- Client source split from one 2255-line file into `src/client/` modules (strings, icons, tooltip, utils, guards, stylesheet, styles, components) while keeping the identical slot contract (`conversation.chat.node`, `conversation.input.dock`, `conversation.session.header.utilities`, `shell.overlay`).
- Activity-bar styles moved to `src/client/styles/activity-bar.js`, decoupled from recall styles.
- Snapshot state path moved to `%USERPROFILE%\.dsh\message-recall-pro\` to avoid clobbering the original plugin's data.
- Build script resolves the project root from its own file location instead of `process.cwd()`.

### Fixed

- README encoding artifacts (mojibake in the settings table) removed.
