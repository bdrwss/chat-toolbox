# Changelog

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
