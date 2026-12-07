# Agent and maintainer guide

This repository is a DeepSeek Harness (DSH) plugin package — `@local/chat-toolbox`, built against the DSH `0.2.2-rc.5` line. `README.md` describes what the plugin does and how to install it; this file describes how to change it safely.

## Hard rules

1. **`client.js` is generated.** Never edit it by hand. After changing anything under `src/client/**`, or any module it imports, run `npm run build` and commit the rebuilt bundle. `tests/artifact.test.js` rebuilds the bundle in memory and fails on any byte difference.
2. **`index.js` and `remote.js` are hand-written** ESM entry points (Host service and Typert Remote descriptors). They are not build output.
3. **Never move, retag, or force-push a published tag.** Fixes ship as a new version. `v2.1.0` and `v2.1.1` are already public.
4. **Only `scripts/release.mjs` writes `version` in `package.json`.** Do not bump it by hand and do not create release tags manually: the Release workflow fails when the tag and `package.json` disagree.
5. **Keep the tree clean before releasing.** The release script refuses to run with uncommitted changes.
6. **`pnpm-lock.yaml` is the only lockfile.** `package-lock.json` and `yarn.lock` are ignored; do not commit them.
7. **No history rewrites on `main`**: no `git push --force`, no rebase of pushed commits.
8. **Never commit** `node_modules/`, `.env*`, credentials, keys, or `file-snapshots.json` runtime data.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run build` | Rebuild `client.js` from `src/client.js` with esbuild |
| `npm run check` | `node --check` over every entry file |
| `npm test` | Full suite (`node --test tests/*.test.js`) |
| `npm run release -- <bump>` | Release: build, verify, test, bump, commit, tag, push |
| `npm run release -- <bump> --dry-run` | Print the plan, change nothing |

On Windows PowerShell use `npm.cmd` when the execution policy blocks `npm.ps1`. For releases use `pnpm install --frozen-lockfile` rather than `npm install`: the lockfile pins the esbuild version the committed bundle was built with.

## Before every commit

```powershell
npm.cmd run check
npm.cmd test
```

Then confirm the tree contains only intended changes (`git status`). If you touched `src/client/**`, `client.js` must be in the commit and `npm test` must pass, which proves it matches the sources.

## Release

1. **Add the CHANGELOG section first** and commit it — the script verifies it exists:

   ```markdown
   ## 2.1.2 (2026-11-30)

   One line on what changed.

   ### Added
   - ...
   ```

2. **Run the release**:

   ```powershell
   npm.cmd run release -- patch          # minor | major | an explicit x.y.z
   ```

   Flags go after `--` (npm consumes them otherwise): `--dry-run`, `--no-push`, `--skip-tests`, `--skip-changelog-check`.

3. **What the script does**: rebuild → fail if `client.js` drifted → `check` → tests → verify the CHANGELOG section → bump `package.json` → commit `chore(release): vX.Y.Z` → create the annotated tag `vX.Y.Z` → push `main` and the tag.

4. **What the tag triggers**: `.github/workflows/release.yml` re-checks the tag against `package.json`, re-runs `check` and the tests, verifies build drift, packs `local-chat-toolbox-X.Y.Z.tgz`, and publishes the GitHub Release with that tarball attached.

Only the last step publishes anything users can install; a push to `main` alone publishes nothing.

## What CI enforces

| Workflow | Trigger | Checks |
| --- | --- | --- |
| `.github/workflows/ci.yml` | push to `main`, PRs, manual | `pnpm install --frozen-lockfile` → `check` → tests → `build` + `git diff --exit-code -- client.js` |
| `.github/workflows/release.yml` | `v*` tags, manual | tag vs `package.json` → install → `check` → tests → drift check → `pnpm pack` → GitHub Release |

A red CI run blocks a release: fix the cause rather than skipping the check.

## Where things live

`README.md` → **Layout** lists every module. Pointers that matter most when editing:

- Host behavior: `index.js`, `src/recall-plan.js`, `src/file-snapshots.js`, `src/retention-settings.js`
- Client behavior: `src/client.js`, `src/client-workflow.js`, `src/client/**`
- Shared RPC contract: `remote.js`, `src/vendor/typert-remote-info.js`
- Settings page: `src/settings-page.js`

## Local knowledge graph

`graphify-out/` is a git-ignored knowledge graph of this checkout (`/graphify`). Two
kinds of cross-layer link exist in the text but not in an AST, so graphify misses
them and the docs drift into their own components: a backticked repo path in prose
(`src/file-snapshots.js`) and a script call in a workflow (`run: pnpm run check`).
`scripts/graphify-literal-edges.mjs` re-attaches both as `references` edges with
EXTRACTED confidence — the evidence is the literal text, nothing is inferred.

```
npm run graphify:edges        # emit graphify-out/literal-edges.json (read-only)
npm run graphify:edges:apply  # merge, re-cluster, rebuild GRAPH_REPORT.md + graph.html
```

Re-run `--apply` after every graphify `--update` or full rebuild: a re-extraction
replaces the doc-side node set and drops these edges with it. The script is
idempotent (a second run adds nothing) and selects edge owners deterministically
from the text and node ids, so a strip/apply cycle reproduces the same edges. It
is not part of the plugin runtime, is not listed in `files`, and no test depends
on it. `graphify cluster-only` may rename a community when re-clustering changes
the community count; `graphify label` refreshes the curated names if that happens.

## Runtime data

Snapshot and undo state lives outside the repository, at `%USERPROFILE%\.dsh\chat-toolbox\file-snapshots.json`. Never commit it, and never point tests at that path — tests use temporary directories.

## Verifying a change by hand

```powershell
npm.cmd run build
npm.cmd test
npm.cmd run check
```

For UI changes, install the working copy into a DSH profile (Plugins → Add plugin, choosing this directory), enable it, and open a new session. A local directory install links this checkout, so the running plugin reads your edits after a rebuild and a DSH restart.