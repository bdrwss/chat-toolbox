# Release history

What shipped, when, and which artifact came with it. The procedural rules live in [AGENTS.md](../AGENTS.md); user-facing changes are described in [CHANGELOG.md](../CHANGELOG.md).

> **Unreleased:** `CHANGELOG.md` already has a `4.1.0` section (2026-12-10) for the workspace-baseline file restore, the PromptCraft context assembly, and the MCP servers page. It is not in this table because `package.json` is still `4.0.7` and there is no `v4.1.0` tag yet. Per the maintainer rules a release is only real once `scripts/release.mjs` bumps the version and the tag is pushed — until then 4.1.0 is a recorded change, not a published release.

| Version | Date | Tag | Commit | Release artifact | Highlights |
| --- | --- | --- | --- | --- | --- |
| 4.0.7 | 2026-12-08 | `v4.0.7` | `67d3fc5` | `dsh-chat-toolbox-4.0.7.tgz` · npm `dsh-chat-toolbox@4.0.7` | Publish step probes the tarball itself (a `HEAD` is `404` from the CDN even for a served artifact) |
| 4.0.6 | 2026-12-08 | `v4.0.6` | `e9b7b9a` | `dsh-chat-toolbox-4.0.6.tgz` · npm `dsh-chat-toolbox@4.0.6` | A publish only counts once the registry actually serves the version, not merely on `npm publish` exit 0 |
| 4.0.5 | 2026-12-08 | `v4.0.5` | `585d655` | `dsh-chat-toolbox-4.0.5.tgz` · npm `dsh-chat-toolbox@4.0.5` | Re-run guard accepts npm's `E409 … previously staged version` wording as an already-published release |
| 4.0.4 | 2026-12-08 | `v4.0.4` | `c537ac7` | `dsh-chat-toolbox-4.0.4.tgz` · npm `dsh-chat-toolbox@4.0.4` | (release-pipeline hardening; see CHANGELOG) |
| 4.0.3 | 2026-12-08 | `v4.0.3` | `015bb70` | `dsh-chat-toolbox-4.0.3.tgz` · npm `dsh-chat-toolbox@4.0.3` | Release workflow is idempotent: a re-run skips an already-published version and keeps the existing Release tarball |
| 4.0.2 | 2026-12-08 | `v4.0.2` | `0cc97ff` | `dsh-chat-toolbox-4.0.2.tgz` · npm `dsh-chat-toolbox@4.0.2` | Plugin tile and PromptCraft header mark retuned into the host's blue palette |
| 4.0.1 | 2026-12-08 | `v4.0.1` | `05ca9a7` | `dsh-chat-toolbox-4.0.1.tgz` (397 KiB) · npm `dsh-chat-toolbox@4.0.1` | Built-in slash dictionary ships `find-skills` and `firecrawl-build`; stale `dsh-badge` / `dsh-doc` entries dropped |
| 4.0.0 | 2026-12-08 | `v4.0.0` | `3bb15af` | `dsh-chat-toolbox-4.0.0.tgz` (396 KiB) · npm `dsh-chat-toolbox@4.0.0` | **Breaking**: published on npm as `dsh-chat-toolbox` (was `@local/chat-toolbox`), so the plugin page now offers Versions → Update; `scanSlash` reads the Session skill catalog the `/` menu uses; chat-zh streaming/row-header fixes |
| 3.0.0 | 2026-12-07 | `v3.0.0` | `48c2d47` | `local-chat-toolbox-3.0.0.tgz` (373 KiB) | `@local/prompt-enhancer` (PromptCraft) merged into one package: one Loader row, two Host services on the merged Remote contract, one client bundle and config form, two settings sections; zh/en/ja/ko metadata, lint + coverage and two-platform CI |
| 2.2.2 | 2026-12-03 | `v2.2.2` | `fba2ca5` | `local-chat-toolbox-2.2.2.tgz` | Published tarball no longer ships `docs/slash-menu-zh-plan.html`; local graph community names refreshed |
| 2.2.1 | 2026-12-03 | `v2.2.1` | `d98dc85` | `local-chat-toolbox-2.2.1.tgz` | CI and Release workflows move to `actions/checkout@v7`, `setup-node@v7`, `pnpm/action-setup@v6` (Node 24 runners) |
| 2.2.0 | 2026-12-03 | `v2.2.0` | `6fd7b7a` | `local-chat-toolbox-2.2.0.tgz` | Slash-menu Chinese descriptions (`slashMenuZh`) with a built-in dictionary and user overrides in `slash-zh.json` |
| 2.1.2 | 2026-11-30 | `v2.1.2` | `9a98395` | `local-chat-toolbox-2.1.2.tgz` (87 KiB) | `npm run release` one-command release, `AGENTS.md` + `CONTRIBUTING.md`, CI/Release badges, Windows quoting fix in the release script |
| 2.1.1 | 2026-11-30 | `v2.1.1` | `db0290d` | `local-chat-toolbox-2.1.1.tgz` (86 KiB) | Installation section (Git, local checkout, tarball), GitHub Actions CI and Release workflow, annotated-tag version check |
| 2.1.0 | 2026-11-30 | `v2.1.0` | `d690228` | — (no artifact; the Release workflow arrived in 2.1.1) | Rename from `@local/message-recall-pro` to `@local/chat-toolbox`, `sidebarActivityBar` toggle, snapshot state moved to `%USERPROFILE%\.dsh\chat-toolbox\` |

## How a release is produced

1. A `## X.Y.Z` section is added to `CHANGELOG.md` and committed.
2. `npm run release -- patch` (or `minor`, `major`, an explicit version) rebuilds the bundle, fails on build drift, runs `check` and the tests, verifies the CHANGELOG section, bumps `package.json`, commits `chore(release): vX.Y.Z`, creates the annotated tag, and pushes `main` plus the tag.
3. The pushed tag starts `.github/workflows/release.yml`, which re-verifies the tag against `package.json`, re-runs the checks, publishes `dsh-chat-toolbox@X.Y.Z` to npm (`npm publish --access public`, authenticated by the `NPM_TOKEN` repository secret; skipped with a warning when the secret is absent), packs `dsh-chat-toolbox-X.Y.Z.tgz`, and publishes the GitHub Release with that tarball.

Since 4.0.0 the npm publish is what users upgrade from: the plugin manager marks a registry install `update: 'registry'` and renders **Versions → Update** on its page. Tarball and Git installs get no Update button and are upgraded by installing the newer artifact again.

Published tags are never moved or re-pointed; a mistake ships as the next patch version.

## Verifying a published release

```powershell
gh release view v4.0.7                                  # tag, title, asset name and size
gh release download v4.0.7 --pattern '*.tgz' --dir .
npm view dsh-chat-toolbox dist-tags                     # latest must name the released version
npm view dsh-chat-toolbox@4.0.7 dist.shasum             # registry copy of the same artifact
npm install .\dsh-chat-toolbox-4.0.7.tgz               # version, files, client.js inside node_modules/dsh-chat-toolbox
git ls-remote --tags origin                             # tag objects on the remote
```

A healthy release has four matching facts: the tag name equals the `version` in `package.json`, npm's `latest` dist-tag names that version, the Release carries exactly one `.tgz`, and installing that tarball reports the same version. A CI publish that fails with `You cannot publish over the previously published versions` means the version is already on npm — the authentication worked, and the next release carries the change.