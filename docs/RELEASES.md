# Release history

What shipped, when, and which artifact came with it. The procedural rules live in [AGENTS.md](../AGENTS.md); user-facing changes are described in [CHANGELOG.md](../CHANGELOG.md).

| Version | Date | Tag | Commit | Release artifact | Highlights |
| --- | --- | --- | --- | --- | --- |
| 3.0.0 | 2026-12-07 | `v3.0.0` | `48c2d47` | `local-chat-toolbox-3.0.0.tgz` (373 KiB) | `@local/prompt-enhancer` (PromptCraft) merged into one package: one Loader row, two Host services on the merged Remote contract, one client bundle and config form, two settings sections; zh/en/ja/ko metadata, lint + coverage and two-platform CI |
| 2.1.2 | 2026-11-30 | `v2.1.2` | `9a98395` | `local-chat-toolbox-2.1.2.tgz` (87 KiB) | `npm run release` one-command release, `AGENTS.md` + `CONTRIBUTING.md`, CI/Release badges, Windows quoting fix in the release script |
| 2.1.1 | 2026-11-30 | `v2.1.1` | `db0290d` | `local-chat-toolbox-2.1.1.tgz` (86 KiB) | Installation section (Git, local checkout, tarball), GitHub Actions CI and Release workflow, annotated-tag version check |
| 2.1.0 | 2026-11-30 | `v2.1.0` | `d690228` | — (no artifact; the Release workflow arrived in 2.1.1) | Rename from `@local/message-recall-pro` to `@local/chat-toolbox`, `sidebarActivityBar` toggle, snapshot state moved to `%USERPROFILE%\.dsh\chat-toolbox\` |

## How a release is produced

1. A `## X.Y.Z` section is added to `CHANGELOG.md` and committed.
2. `npm run release -- patch` (or `minor`, `major`, an explicit version) rebuilds the bundle, fails on build drift, runs `check` and the tests, verifies the CHANGELOG section, bumps `package.json`, commits `chore(release): vX.Y.Z`, creates the annotated tag, and pushes `main` plus the tag.
3. The pushed tag starts `.github/workflows/release.yml`, which re-verifies the tag against `package.json`, re-runs the checks, packs `local-chat-toolbox-X.Y.Z.tgz`, and publishes the GitHub Release with that tarball.

Published tags are never moved or re-pointed; a mistake ships as the next patch version.

## Verifying a published release

```powershell
gh release view v2.1.2                      # tag, title, asset name and size
gh release download v2.1.2 --pattern '*.tgz' --dir .
npm install .\local-chat-toolbox-2.1.2.tgz  # version, files, client.js inside node_modules/@local/chat-toolbox
git ls-remote --tags origin                 # tag objects on the remote
```

A healthy release has three matching facts: the tag name equals the `version` in `package.json`, the Release carries exactly one `.tgz`, and installing that tarball reports the same version.