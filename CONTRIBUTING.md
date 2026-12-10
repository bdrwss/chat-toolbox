# Contributing

Thanks for taking a look. This is a DeepSeek Harness (DSH) plugin package (`dsh-chat-toolbox`) built against the DSH `0.2.2-rc.5` line. It carries two feature halves — the conversation toolbox and **PromptCraft** prompt enhancement — in one Loader row.

## Requirements

- Node.js 22 or newer
- pnpm 12 (`corepack enable` or `npm i -g pnpm`) — `pnpm-lock.yaml` pins the esbuild version the committed bundle was built with, and CI installs with the same major
- npm works too, but then `package-lock.json` appears; it is ignored on purpose, and the release script expects the pnpm lockfile

## Setup

```powershell
git clone https://github.com/bdrwss/chat-toolbox.git
cd chat-toolbox
pnpm install --frozen-lockfile
pnpm run check
pnpm run lint
pnpm test
```

On Windows PowerShell use `npm.cmd`/`pnpm.cmd` when the execution policy blocks the `.ps1` shims.

## Before opening a pull request

1. **Rebuild the bundle** if you touched anything the client entry imports (`src/client.js`, `src/client/**`, `src/enhancer/client/**`, `remote.js`): `pnpm run build`. The rebuilt `client.js` must be part of the commit.
2. **Run the checks**: `pnpm run check`, `pnpm run lint`, and `pnpm test` (or `pnpm run coverage`, which runs the suite and enforces the line/branch floors). CI repeats all of it on Ubuntu and Windows plus a build-drift check, and it fails when the committed bundle no longer matches the sources.
3. **Add a CHANGELOG entry** under `## Unreleased` (or a new `## X.Y.Z` heading when you are cutting the release).
4. **Keep the diff focused**: no unrelated reformatting, no lockfile churn, no `node_modules/`, no runtime data (`file-snapshots.json`).

## Commit messages

Imperative mood with a scope prefix, matching the existing history:

```
feat: add per-message recall to the session header
fix(client): keep the toast alive while the pointer is over it
docs: explain the tarball install path
chore(release): v2.1.1
```

## Code expectations

- Tests use `node:test`. The toolbox suite lives in `tests/*.test.js`, the enhancement suite in `tests/enhancer/*.test.js`; add cases next to the module they cover.
- The merge has two structural invariants (both covered by `tests/merged-host.test.js`): one Typert contribution per package + face, and both Host services provided by the plugin's own fiber. Do not split either half into a second Loader row without redesigning the manifest and the Remote contract.
- The client bundle must stay free of host-only imports: only `react`, `react-dom` and `zod` may remain external (`tests/artifact.test.js` enforces this).
- Keep behavior documented in `README.md` in step with the code; the plugin detail documents live in `docs/DETAIL.md`, `docs/DETAIL.zh.md`, `docs/DETAIL.ja.md`, and `docs/DETAIL.ko.md`.

## Releases

Releases are maintainer-only and fully scripted. The rules, the exact commands, and the CI contracts are in [AGENTS.md](AGENTS.md). Do not bump `package.json` by hand and do not create release tags manually.

## Language

Code, comments, commit messages, and documentation are English. User-facing strings ship in the client dictionaries under `src/client/strings.js` and `src/enhancer/client/locale.js`; plugin-list metadata ships in `locale/zh.json`, `locale/en.json`, `locale/ja.json`, and `locale/ko.json`.

## Reporting a problem

Open an issue with the DSH version, the plugin version (see `package.json`), what you expected, and what happened. For recall problems, mention which tool wrote the file — the content of files edited in place is only tracked when DSH file tools made the change (files created during the message are removed from a workspace baseline regardless of the tool). For enhancement problems, include the active profile's provider and model (never the credential).
