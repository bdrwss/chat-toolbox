# Agent and maintainer guide

This repository is a DeepSeek Harness (DSH) plugin package — published on npm as `dsh-chat-toolbox` (the Loader row id stays `chat-toolbox`), built against the DSH `0.2.2-rc.5` line. It carries two feature halves that used to ship as two plugins (`chat-toolbox` and `prompt-enhancer`, UI name **PromptCraft**) in one Loader row. `README.md` describes what the plugin does and how to install it; this file describes how to change it safely.

## Hard rules

1. **`client.js` is generated.** Never edit it by hand. After changing anything under `src/` (both halves) or any module the client entry imports, run `npm run build` and commit the rebuilt bundle. `tests/artifact.test.js` rebuilds the bundle in memory and fails on any byte difference.
2. **`index.js` and `remote.js` are hand-written** ESM entry points (Host plugin and merged Typert Remote descriptors). They are not build output.
3. **One Typert contribution per package + face.** `src/host/manifest.js` must stay a single manifest that declares both services (`chatToolbox`, `promptEnhancer`); `ctx.typert.register()` rejects a second contribution for `dsh-chat-toolbox#host`. The same rule applies on the client: `src/client.js` mounts one merged Remote info, so both namespaces come from one `$mount`.
4. **Both services are provided by one fiber.** `index.js` constructs `PromptEnhancerService` with the same Context, which registers `promptEnhancer` beside `chatToolbox` so the Gateway resolves both. Do not mount the enhancement service with `ctx.plugin()` from `apply()`: a child fiber would hide the service from the root-context Gateway.
5. **One Config schema.** The Loader row is `chat-toolbox`, so there is one configuration form. Enhancement fields are declared once in `src/enhancer/host/schema.js` (`configFields`) and spread into `ConfigSchema` in `index.js`; both services receive the same resolved object, which keeps volatile fields live for both halves.
6. **Never move, retag, or force-push a published tag.** Fixes ship as a new version. `v2.1.0`, `v2.1.1`, and the `2.2.x` line are already public.
7. **Only `scripts/release.mjs` writes `version` in `package.json`.** Do not bump it by hand and do not create release tags manually: the Release workflow fails when the tag and `package.json` disagree.
8. **Keep the tree clean before releasing.** The release script refuses to run with uncommitted changes.
9. **`pnpm-lock.yaml` is the only lockfile.** `package-lock.json` and `yarn.lock` are ignored; do not commit them.
10. **No history rewrites on `main`**: no `git push --force`, no rebase of pushed commits.
11. **Never commit** `node_modules/`, `.env*`, credentials, keys, or `file-snapshots.json` runtime data.
12. **The published identity is `dsh-chat-toolbox`.** `package.json`'s `name` is the single source: the bundle row `name` in `cordis.patch.yml`, the Typert package id (`src/host/manifest.js`, `remote.js`), the `client.js` module-loader id (`scripts/build.mjs`), and the artifact test must all agree with it. Renaming the package again is a breaking change for installs and needs a `major` bump.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run build` | Rebuild `client.js` from `src/client.js` with esbuild |
| `npm run build:watch` | Same build, watching the client sources |
| `npm run check` | `node --check` over every `.js`/`.mjs` in the repo (`scripts/check.mjs`) |
| `npm run lint` | oxlint with a zero-warning gate (`.oxlintrc.json`) |
| `npm test` | Full suite (`node --test tests/*.test.js tests/enhancer/*.test.js`) |
| `npm run coverage` | Tests + Node coverage, floors line ≥ 90 / branch ≥ 77 |
| `npm run test:e2e` | Advisory browser smoke test (needs a running DSH Web instance) |
| `npm run test:e2e:perf` | Navigation baseline and wheel/navigation gate (isolated Chromium, no DSH) |
| `npm run release -- <bump>` | Release: build, verify, test, bump, commit, tag, push |
| `npm run release -- <bump> --dry-run` | Print the plan, change nothing |

On Windows PowerShell use `npm.cmd` when the execution policy blocks `npm.ps1`. For releases use `pnpm install --frozen-lockfile` rather than `npm install`: the lockfile pins the esbuild version the committed bundle was built with. CI pins pnpm 12 because that is the release that produced the committed lockfile.

## Before every commit

```powershell
npm.cmd run check
npm.cmd run lint
npm.cmd test
```

Then confirm the tree contains only intended changes (`git status`). If you touched anything the client entry imports, `client.js` must be in the commit and `npm test` must pass, which proves it matches the sources.

## Release

1. **Add the CHANGELOG section first** and commit it — the script verifies it exists:

   ```markdown
   ## 3.0.0 (2026-12-07)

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

4. **What the tag triggers**: `.github/workflows/release.yml` re-checks the tag against `package.json`, re-runs `check`, lint, coverage and the build drift check, publishes the package to npm, packs `dsh-chat-toolbox-X.Y.Z.tgz`, and publishes the GitHub Release with that tarball attached.

Only the tag step publishes anything users install: npm through the `NPM_TOKEN` repository secret (without it the workflow skips the npm step with a warning), and the tarball through the GitHub Release. A push to `main` alone publishes nothing. The merge of the two former plugins is a breaking identity change for the enhancement half, so the first release of the merged tree should be a `major` bump.

5. **A green workflow is not proof of publication — check the registry.** `npm publish` prints its success line and exits 0 for a publish it has only **queued**; that queue can fail afterwards with no further signal, and the version document can then be readable while its tarball still `404`s. Publishing is complete only when both hold:

   ```powershell
   npm.cmd view dsh-chat-toolbox@X.Y.Z version   # must print X.Y.Z
   curl.exe -s -o NUL -w "%{http_code}\n" -r 0-0 https://registry.npmjs.org/dsh-chat-toolbox/-/dsh-chat-toolbox-X.Y.Z.tgz   # must print 206
   ```

   The workflow now enforces exactly this before going green and fails when a publish exits 0 but never becomes installable. Keep the same discipline by hand: after a release, verify the two lines above, and never conclude "published" or "failed" from a single early read — the registry is served through a CDN that lags by seconds to minutes, so **re-read after a delay** before acting. Do not use `HEAD` for that probe; the CDN answers `404` to `HEAD` even for a tarball it serves fine.

6. **If `latest` points at a version whose tarball is missing**, users cannot install the package at all. Fix it through `.github/workflows/repair-dist-tag.yml` (`gh workflow run repair-dist-tag.yml -f version=X.Y.Z`) rather than locally: a local `npm dist-tag` needs an interactive OTP, while the Actions token bypasses 2FA. The workflow refuses to retag onto a version whose tarball does not download. Never delete or rewrite the bad tag — record it in the CHANGELOG and move `latest` forward.

### npm publishing credentials

- `NPM_TOKEN` is a **Granular Access Token** owned by the npm account `shas001` (the package's sole maintainer). It must have **Bypass two-factor authentication**, **Read and write (publish and stage)** on **All packages** — without Bypass 2FA npm answers 403, and a token scoped to "no packages" fails the same way.
- It is a short-lived credential (30-day default, 90 days maximum). When it expires, `Publish to npm` fails and the fix is: generate a new token, then `gh secret set NPM_TOKEN --repo bdrwss/chat-toolbox`. Renew it on a calendar, not after a failed release.
- **Deadline for the token model**: npm has announced that tokens which bypass 2FA stop being usable for direct publishing in **January 2027**. From then on the publish step must move to **Trusted Publishing (OIDC)** — `id-token: write` permission, `npm publish --provenance`, and the repository registered as a trusted publisher on npmjs.com — and `NPM_TOKEN` should be deleted.
- A `403 ... You cannot publish over the previously published versions: X.Y.Z` (or `409 ... Cannot publish over previously staged version`) means the version is taken: nothing is broken, ship the next patch. Neither wording proves the version is installable — see rule 5 above before declaring the release done.

## Sidebar styling contract

The activity bar styles the host's own sidebar, whose class names are generated
at build time, so its selectors are structural. That structure is expressed as
**attributes maintained by `src/client/sidebar-markers.js`**, not as `:has()` in
the stylesheet: a `:has()` in ancestor position puts a subtree query in the
ancestor chain of hundreds of selectors, and the cost is paid on every mutation
even when no rule matches. Measured in an isolated page it cost 2.8x the flat
form for identical declarations, and the shipped 4.1.0 sheet spent 73% of its
style recalc there (`e2e/nav-performance.mjs`).

- One attribute per anchor (`MARKS`) replaces one class-level `:has()`; repeat
  `[data-ctb-sb]` where the old selector carried two class-level parts, so
  specificity against host CSS modules is unchanged.
- Only the account launcher wrapper still uses `:has()`; `tests/client-ui.test.js`
  fails on any other occurrence.
- Mark every matching sibling, not the first: `:has()` matched all of them.
- The marker pass ignores conversation mutations, so streaming chat output never
  re-runs it. Do not add a per-mutation DOM query here.

## What CI enforces

| Workflow | Trigger | Checks |
| --- | --- | --- |
| `.github/workflows/ci.yml` | push to `main`, PRs, manual | ubuntu + windows: `pnpm install --frozen-lockfile` → `check` → `lint` → `coverage` → `build` + `git diff --exit-code -- client.js` |
| `.github/workflows/release.yml` | `v*` tags, manual | tag vs `package.json` → install → `check` → `lint` → `coverage` → drift check → `npm publish` (when `NPM_TOKEN` is set) **verified against the registry** (packument names the version **and** its tarball downloads) → `pnpm pack` → GitHub Release (each step is idempotent, so re-running a tag is safe) |
| `.github/workflows/repair-dist-tag.yml` | manual | points `latest` at a version given as an input, after proving that version's tarball downloads; for recovering a `latest` that points at a half-published release |
| `.github/workflows/e2e.yml` | PRs, `main`, nightly, manual | advisory browser smoke test against a fresh DSH web profile; not a required check |

A red CI run blocks a release: fix the cause rather than skipping the check. The coverage floors are the merged tree's measured baseline, not the former enhancement-only 96/90 — the toolbox half is DOM-heavy UI code that never had a coverage gate, and the floor exists to stop the merged suite from regressing.

## Where things live

`README.md` → **Layout** lists every module. Pointers that matter most when editing:

- Host plugin and merged config: `index.js`
- Merged RPC contract: `remote.js`; merged Host manifest: `src/host/manifest.js`
- Toolbox host behavior: `src/recall-plan.js`, `src/file-snapshots.js`, `src/retention-settings.js`
- Enhancement host behavior: `src/enhancer/service.js`, `src/enhancer/profiles.js`, `src/enhancer/workflow.js`, `src/enhancer/host/**`
- Client entry and toolbox UI: `src/client.js`, `src/client-workflow.js`, `src/client/**`
- Enhancement UI: `src/enhancer/client/**` (mounted by `mountEnhancerSurfaces` in `src/enhancer/client/index.js`)
- The two settings pages live in `src/settings-page.js` (toolbox) and `src/enhancer/client/settings/page.js` (PromptCraft).
- `src/hub/page.js` registers the experts, skills and connectors hub. `src/mcp/page.js` renders its Connectors tab, `src/mcp/draft.js` converts and validates drafts, and `src/mcp/console.js` handles Host reads, writes, probes and restarts.
- Shared Typert helper: `src/vendor/typert-remote-info.js`

The MCP page is scoped to the profile's `@deepseek-ai/dsh-mcp-manager` row: it reads and writes only that row's `servers` map (through `ctx.configEditor`) and delegates connection status, probe, and restart to `ctx.mcpManager`. Both services are optional (`ctx.get`, not `static inject`), the page degrades to read-only without them, and no other plugin's configuration is touched. `src/mcp/draft.js` is shared by both halves, so a field or validation change lands in one place.

The `src/enhancer/**` tree keeps the former plugin's internal layout on purpose: every relative import inside it resolved the same way before the merge, so a change there is a normal edit rather than a path rewrite. Only three imports crossed the old repository root and were adjusted (`src/enhancer/service.js`, `src/enhancer/host/schema.js`, and the client entry that now lives in `src/enhancer/client/index.js`).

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

Git hooks are optional local setup: `graphify hook install` writes the
`post-commit`, `post-checkout`, `post-merge` and `post-rewrite` hooks into
`.git/hooks` and a `merge.graphify` driver into `.git/config`, both untracked. The
hooks rebuild code in the background after a commit, so a commit that edits only
code needs no manual step — but a commit that edits docs leaves the doc-side nodes
stale, so run `graphify update .` and then `npm run graphify:edges:apply`. The
installer also appends `graphify-out/graph.json merge=graphify` to
`.gitattributes`; while `graphify-out/` stays git-ignored that line can never
fire, so revert it rather than commit it (`git checkout -- .gitattributes`). The
hooks never rebuild a doc, so they do not replace the manual update above.

Keep `.graphifyignore` (no UTF-8 BOM!) excluding `graphify-out/`, `.trae/` and
`Microsoft/`: hook rebuilds use `gitignore=False`, so a `.gitignore`-only
exclusion is ignored and gets re-ingested through the fail-closed keep path.
A BOM on line 1 silently defeats the first pattern, so write that file with a
BOM-free encoder. `graphify-out/.graphify_build.json` also carries
`{"code_only": true}` so hook rebuilds skip the Markdown AST quick-scan that
re-mints self-referential nodes from `graphify-out/memory/*.md`; keep that key
set even though the file is gitignored.

To restore community names after a re-cluster, use a **non-reasoning** Ollama
model: `graphify label . --missing-only --backend=ollama --model=qwen2.5:7b`.
The qwen3 reasoning models return an empty `content` for the JSON label prompt
and silently fail every batch; qwen2.5 emits clean JSON. The ollama backend
needs the `openai` package in the tool env (`uv pip install --python <tool-python>
openai`). Hub-style names (`Ae`, `Le`, `FakeElement`, …) on `client.js` are
minified bundle/test symbols: they are honest labels and are left as-is.

## Runtime data

Snapshot and undo state lives outside the repository, at `%USERPROFILE%\.dsh\chat-toolbox\file-snapshots.json`. The turn-start workspace baselines live beside it at `%USERPROFILE%\.dsh\chat-toolbox\workspace-baselines.json` (manifests only — paths and sizes, never file bytes; content pre-images for in-place restore are memory-only). The user dictionaries are beside it (`slash-zh.json`, `chat-zh.json`). Never commit any of them, and never point tests at that path — tests use temporary directories.

## Verifying a change by hand

```powershell
npm.cmd run build
npm.cmd run check
npm.cmd run lint
npm.cmd test
```

For UI changes, install the working copy into a DSH profile (Plugins → Add plugin, choosing this directory), enable it, and open a new session. A local directory install links this checkout, so the running plugin reads your edits after a rebuild and a DSH restart. The Plugins list shows one row (`Chat toolbox`). Settings shows `Chat toolbox` and `PromptCraft`. Open `Experts · Skills · Connectors` in the sidebar to check the `Connectors` tab. The [project verification skill](.agents/skills/toolbox-check/SKILL.md) lists isolated checks by area.
