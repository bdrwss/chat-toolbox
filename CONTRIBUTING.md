# Contributing

Thanks for taking a look. This is a DeepSeek Harness (DSH) plugin package (`@local/chat-toolbox`) built against the DSH `0.2.2-rc.5` line.

## Requirements

- Node.js 22 or newer
- pnpm 10 (`corepack enable` or `npm i -g pnpm`) — `pnpm-lock.yaml` pins the esbuild version the committed bundle was built with
- npm works too, but then `package-lock.json` appears; it is ignored on purpose, and the release script expects the pnpm lockfile

## Setup

```powershell
git clone https://github.com/bdrwss/chat-toolbox.git
cd chat-toolbox
pnpm install --frozen-lockfile
pnpm run check
pnpm test
```

On Windows PowerShell use `npm.cmd`/`pnpm.cmd` when the execution policy blocks the `.ps1` shims.

## Before opening a pull request

1. **Rebuild the bundle** if you touched `src/client/**` (or any module it imports): `pnpm run build`. The rebuilt `client.js` must be part of the commit.
2. **Run the checks**: `pnpm run check` and `pnpm test`. CI repeats both plus a build-drift check, and it fails when the committed bundle no longer matches the sources.
3. **Add a CHANGELOG entry** under a new `## X.Y.Z` heading when your change is user-visible.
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

- Tests use `node:test`; add cases next to the module they cover (`tests/*.test.js`).
- The client bundle must stay free of host-only imports: only `react`, `react-dom` and `zod` may remain external (`tests/artifact.test.js` enforces this).
- Keep behavior documented in `README.md` in step with the code; the plugin detail document lives in `docs/DETAIL.md` / `docs/DETAIL.zh.md`.

## Releases

Releases are maintainer-only and fully scripted. The rules, the exact commands, and the CI contracts are in [AGENTS.md](AGENTS.md). Do not bump `package.json` by hand and do not create release tags manually.

## Language

Code, comments, commit messages, and documentation are English. User-facing strings ship in `locale/zh.json` and `locale/en.json`.

## Reporting a problem

Open an issue with the DSH version, the plugin version (see `package.json`), what you expected, and what happened. For recall problems, mention which tool wrote the file — only changes made through DSH file tools are tracked.