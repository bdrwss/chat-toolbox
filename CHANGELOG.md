# Changelog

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
