# Chat toolbox performance and regression checks

> This report and its [raw samples](benchmark-results.json) cover the performance snapshot `55838d20b` before the settings and Hub redesign. References to the current or final build below mean that snapshot. The [follow-up report](REFACTOR-NOTES.zh.md) records the UI build, its new source fingerprint, size and browser checks separately.

Across nine fixed workloads, the median of three equal-weight geometric means was **109.80×** against the original and **2.32×** against the handoff. Summing the nine median times within each run gives **53.06×** and **1.11×** respectively. Substituting first queries for middle recall and history selection, while keeping latest recall warm, gives **26.31×** against the original. Independent archive runs had a median of **104.86×** and a low of **103.01×**.

These measurements do not establish a 100× speedup for the whole plugin. Synthetic sidebar search took 164.7 → 17.2 ms in Edge. For the three [DSH Web interactions](#dsh-web-interactions) the largest absolute change in median latency was 1.50 ms.

Handwritten runtime code shrank by 12.62% in lines and 8.30% in bytes. All JavaScript, including tests, build tools, browser checks and the generated bundle, shrank by **1.49% in lines and 1.41% in bytes**. The 90% reduction target remains unmet.

## Reproduce the comparison

The original reference is `5c2ec8d8c91e05b085642f32865af607f7eeaea9`. The starting point for this round was `f019584c0d853d688e6315f72915a08e9cd3cf0a`. Start at the repository root with both commits available locally, dependencies installed from the lockfile, Git and `tar` on the path, and a Chromium browser for the optional layout check. This round used Windows x64, Node v26.13.1, Edge 159.0.4402.55 and DSH 0.2.2-rc.5 on an Intel Core i5-12400F.

```powershell
npm.cmd run build
if ($LASTEXITCODE) { throw 'Build failed' }
$reports = New-Item -ItemType Directory -Path (Join-Path $env:TEMP ([guid]::NewGuid().ToString('N')))
foreach ($run in 1..3) {
  $result = node scripts/benchmark.mjs --logs --browser --catalog
  if ($LASTEXITCODE) { throw "Benchmark $run failed" }
  $result | Set-Content -Encoding utf8 (Join-Path $reports.FullName "run-$run.json")
  ($result | ConvertFrom-Json).geometricMean
}
```

The [runner](../scripts/benchmark.mjs) extracts a trusted local Git revision into a fresh temporary directory under the checkout's dependency directory. Both implementations load the same dependencies and use the same inputs. It compares return values before timing and checks the final result of every timed batch. It removes its private directory on exit. No DSH profile or model access is required. Omit `--browser` for Node alone. A positional argument selects a different local Git commit. With a clean, rebuilt checkout, `node scripts/benchmark.mjs HEAD --browser` compares two copies of the same code to check measurement noise.

The scored workloads are in `results`. Additional measurements appear separately under `supplemental`, `snapshotCapture`, `manifestSaves`, `browser`, `catalog` and `logPlans`. Each `samplesMs` pair contains the reference measurements followed by the checkout measurements. Run three separate times on an otherwise idle machine. Keep the build and dependency versions fixed. To compare with the handoff directly, use `node scripts/benchmark.mjs f019584 --logs`.

The [retained measurements](benchmark-results.json) include both Git commits and trees, archive SHA-256 digests, individual Git blob IDs, file counts and raw samples. Within each workload, `samplesMs` is indexed by run, side (reference first) and sample. `handoffRuns` and `checkoutRuns` both compare to the original. `incrementalRuns` compares directly to the handoff. Its own earlier benchmark predates `--logs`. The `web` section stores interaction samples. `priorMeasurements` retains earlier measurements, including the preceding verified checkout with its audit, and `audit` lists historical test failures and current checks. The current and preceding builds have identical client bytes. The source inventory distinguishes their Host, tests and tools.

### Run with source archives only

In a clean copy of the reproduction package, install the locked dependencies in the verified source directory, then run these commands from that directory with `tar` on the path. No Git history is needed for this mode. Run only trusted archives, since the runner imports their implementation.

```powershell
node scripts/benchmark.mjs --archive=../original.tar --logs --browser --catalog
node scripts/benchmark.mjs --archive=../handoff.tar --logs
```

The runner identifies the loaded bytes by SHA-256 in `base`. Compare that digest to `audit.archiveSha256`. The [directory walker](../scripts/source-files.mjs) counts the unpacked JavaScript on both sides, skipping dependency, build-output, artifact, graph and Git directories. A clean package avoids local ignored files changing that count. The fixed and supplemental workload tables use Git-mode runs. For a separate source fingerprint, sort the relative JavaScript paths by code unit, use forward slashes, and pair each path with the lowercase SHA-256 of its UTF-8 content after CRLF to LF normalization. Hash the UTF-8 encoding of `JSON.stringify` applied to the array of pairs. For this build the digest is `55838d20b0d2dd40dd6f7d7626a16e665fa103dff78b956ecfdd374e8ca1933c`.

### Verification outside the repository

An independent copy outside Git matched the JavaScript inventory and passed 916 tests. Applying the patch to the handoff recreated all 225 project files after line-ending normalization. This patched copy also passed 916 tests. The timed comparisons reused the project’s installed dependencies.

A separate clean installation started with an empty dependency directory. The first offline attempt had no package metadata and failed. With both the local metadata cache and the read-only package store available, pnpm 12.26.0 verified the lockfile and copied 30 packages with zero downloads. The options were `--offline --frozen-store --frozen-lockfile --ignore-scripts --package-import-method=copy`, with the cache and store directories supplied separately. All 189 JavaScript files matched byte for byte after building. Syntax checks, zero-warning lint and 916 tests passed. Coverage was 94.61% for lines, 84.42% for branches and 91.34% for functions. Online retrieval was not tested.

Every measured run below used a new process. Each round compared the independent copy with the original archive and then with the handoff archive. `archiveVerification` stores the six runs separately from the Git-mode samples. The two documentation files were updated after the measurements to include these results. All 189 JavaScript files are byte-identical to those tested.

| Reference archive | Run 1 | Run 2 | Run 3 | Median |
| --- | ---: | ---: | ---: | ---: |
| Original | 103.01× | 105.33× | 104.86× | **104.86×** |
| Handoff | 2.30× | 2.28× | 2.32× | **2.30×** |

The preceding build (source prefix `c4098569e`) measured 99.52×, 106.07× and 105.08× against the original outside Git. Its samples are in the last entry of `priorMeasurements`. Run-to-run variation precludes a guaranteed 100× lower bound.

## Fixed workloads

| One operation | Reference (ms) | Checkout (ms) | Median speedup | Range |
| --- | ---: | ---: | ---: | ---: |
| Resolve eight search rows among 1,000 sessions | 180.04 | 0.11058 | 1,628.09× | 1,591.23–1,655.64× |
| Reconcile a view with 1,000 sessions | 0.14979 | 0.10163 | 1.47× | 1.46–1.49× |
| Plan recall of the latest message in 30,000 events | 0.11800 | 0.00012655 | 932.47× | 764.90–1,185.21× |
| Plan recall halfway through the same log | 0.12385 | 0.00012105 | 1,023.18× | 1,008.99–1,054.08× |
| Select history and count omitted messages | 2.2341 | 0.00035045 | 6,374.92× | 4,860.39–6,768.58× |
| Merge 100 duplicate profile names | 33.606 | 0.026756 | 1,256.01× | 1,214.55–1,256.46× |
| Import 100 MCP entries | 0.15353 | 0.069794 | 2.20× | 2.00–2.37× |
| Scan 256 files | 10.387 | 2.1853 | 4.75× | 4.26–4.94× |
| Persist 20 workspace manifests and read back | 29.338 | 2.2939 | 12.79× | 12.51–13.35× |

The handoff measured 44.80×, 44.96×, 43.98× against the original, with a median of 44.80× here. Its earlier recorded median was 47.15×. The three runs of the current build measured **109.80×, 110.12×, 108.26×**. Earlier builds with 905 tests, 915 tests and 916 tests before the budget change had medians of 106.41×, 108.47× and 103.37×. Each set is stored separately. Differences between runs cannot be attributed to any one change.

Excluding the three log cases gives a median of **27.12×** across the six remaining workloads. Replacing the warm ratios for middle recall and history with their first-query ratios gives 26.35×, 26.31×, 24.91×, with latest recall still warm. These sensitivity checks sit outside the fixed score. Forking, restoring files and navigating take additional time.

The geometric mean gives the same weight to each ratio, even for sub-microsecond operations. To estimate a mix that runs each case once, sum the nine median times in each run before dividing. The ratios are 53.06×, 52.95×, 53.87×, with a median of **53.06×** against the original and **1.11×** against the handoff. These isolated timings omit interactions between tasks and may differ from actual user frequencies.

[Recall planning](../src/recall-plan.js) keeps one count and two flags per live log for the most recent target. A repeat query with the same target needs only new events. Changing targets or shortening the array starts another scan at the requested message. This removes the previous three sparse arrays and the need to rebuild them on every append. The [recall tests](../tests/recall-plan.test.js) include interrupted scans, truncation, target changes and appends.

[History selection](../src/enhancer/host/context.js) retains at most one result per log for budgets up to 24 messages and 48,000 bytes. A hit requires the same log, length, final event, budgets and omitted-count policy. Returned message objects are independent copies. When events are appended or the selection limits change, the public planner can reuse an exact count up to the previous tail while selecting the latest turns again. Current-chat and referenced-session requests stop as soon as they have the text and omission information they need. The [history tests](../tests/enhancer/context.test.js) cover those modes separately.

Both optimizations rely on DSH’s append-only event log. In-place edits to old rows fall outside that contract. A restart or a new array pays the first-query cost again. The scored timings reuse the same array after warm-up. The `--logs` option times the first query and a one-turn append separately. Each sample uses 16 separate arrays over the same event objects. Array creation, priming and appending six events happen outside the timed interval. The driver checks every result against the reference. These are cold in-memory selections, excluding loading and parsing the session from disk.

Each run has two warm-up rounds and nine measured rounds. The reference and checkout alternate which goes first. Each scored sample runs calls for at least 15 ms, awaits asynchronous calls and divides elapsed time by the number of calls. For each workload, divide the reference median by the checkout median. The suite score is the unweighted geometric mean of the nine ratios. The table uses the run with the middle ratio **for each row**, so the two times on a row are paired. Ranges show minimum and maximum ratios across the three runs. Compute each suite score before taking its median. Taking a mean of the displayed rows would use a different mix of runs.

The search fixture uses 20 workspaces, 1,000 sessions and eight results. The new path builds its index inside the timed call. Reconciliation starts without a previous selection. The conversation contains 5,000 turns of six events each, including mixed ASCII, CJK and emoji text. The public history call returns the exact omitted count with limits of 24 messages and 48,000 bytes. The import workloads merge 100 copies of the same name into 100 existing profiles and parse 100 standard-input/output MCP server entries. The scan uses 256 small real files on a warm filesystem. Persistence adds 20 manifests in a burst to a fresh store, waits for the last write, reads it back and checks all 20 entries. These results apply to a burst. Sequential saves separated by user actions have less opportunity for coalescing.

## Supplemental measurements

| Outside the suite score | Reference (ms) | Checkout (ms) | Median speedup | Range |
| --- | ---: | ---: | ---: | ---: |
| First middle recall, 30,000 events | 0.14024 | 0.091269 | 1.54× | 1.44–2.13× |
| Middle recall after one appended turn | 0.12186 | 0.00056875 | 214.25× | 175.14–242.84× |
| First history selection with exact count | 2.3416 | 0.27869 | 8.40× | 8.26–8.42× |
| History selection after one appended turn | 2.0202 | 0.0054313 | 371.95× | 333.44–379.31× |
| Assemble prompt context from 30,000 events | 2.1273 | 0.0025653 | 829.24× | 784.35–836.17× |
| Sidebar input to layout with 1,000 sessions | 164.70 | 17.200 | 9.58× | 9.53–9.61× |
| Capture forty snapshot files in one message | 57.612 | 33.212 | 1.73× | 1.67–1.78× |
| Save eight manifests of 2,000 files in sequence and read back | 32.113 | 16.532 | 1.94× | 1.76–2.07× |
| Edit a name 12 times with 10 experts | 3.2018 | 0.70380 | 4.55× | 4.42–4.60× |
| Edit a name 12 times with 300 experts | 83.728 | 0.71490 | 117.12× | 116.43–130.82× |
| Edit a name 12 times with 10 skills | 1.8409 | 0.55120 | 3.34× | 3.21–3.42× |
| Edit a name 12 times with 300 skills | 55.567 | 0.70470 | 78.85× | 55.72–90.30× |

The context case uses an in-memory session query over the same conversation. The current conversation only needs a bounded suffix. Including this path in the nine-case score would count the same history workload twice. The browser case loads both switchers in one browser against a synthetic 320 px sidebar. It times input dispatch, the scheduled frame, DOM updates and a layout read. The assertion requires exactly one visible result, `Session 903`. Browser launch, bundling, setup, protocol calls and rendering by the DSH shell are outside that measurement.

### History limits on an unchanged log

Changing either limit previously forced another full scan to count readable messages. The [planner](../src/enhancer/host/context.js) now reuses that count when the log and its last event are unchanged. It still selects and copies the requested turns. It also computes the stopping count once before scanning skipped events. A regression check that throws on access to a previously counted prefix failed before this change and now passes.

| Query | Handoff (ms) | Before change (ms) | Current (ms) | Before / current | Range |
| --- | ---: | ---: | ---: | ---: | ---: |
| First query | 0.26891 | 0.24854 | 0.21990 | 1.13× | 1.09–1.14× |
| 24 → 4 messages | 0.25754 | 0.24859 | 0.0019875 | 125.08× | 97.44–130.40× |
| 48,000 → 384 bytes | 0.26349 | 0.25327 | 0.0036250 | 69.87× | 53.14–75.14× |

The reproduction package's budget probe uses the same 30,000-event fixture and 16 independent arrays per sample. Each change starts with a primed array. The time to prime it is excluded. The byte limit changes with the message limit held at four. Columns use the run with the middle before/current ratio. Each of three new processes rotates the implementation order over two warm-ups and 19 measured samples. This probe measures the public exact-count planner and has no weight in the fixed score. See `budgetProbe` for the samples.

Each process also compares 500 seeded logs at 24 successive selections with the uncached handoff implementation. The same 12,000 cases cover mixed content, empty turns, changes to the limits, appends, tail replacements and truncation. Both implementations matched every result, including selected text, truncation flags, bytes and omitted counts.

The snapshot case captures forty files of 12 or 13 KiB into one message and waits for the whole state document to be saved after each capture. The reference re-encoded every earlier pre-image on each save. The checkout assembles the whole document in a single join, reusing fragments when the path and original bytes at that position have stayed the same. After recall the original records keep the bytes needed for Undo, and release their encoded copies. A partial Undo discards the cache for the entire retry list and only regenerates fragments for failed paths. The atomic write still grows with the document.

### Directory creation during capture

In a separate disk probe, a 40-file capture in an existing directory issued 40 reads, 41 writes and 41 renames in the handoff, 905-test checkout and current code, including the initial active-message save. Directory creation requests fell from 41 to zero. The [state writer](../src/host/json-store.js) retries the exclusive temporary-file create once on a missing parent. Permission errors, name collisions and rename errors do not trigger that retry. Final bytes matched both other versions and the object serializer.

The probe rotated the starting version and direction, used two warm-ups and 19 measured sequences per version, and ran in three fresh processes. The final comparison measured 1.13× (1.11–1.15×) relative to the 905-test checkout and 1.12× (1.12–1.15×) relative to the handoff. See `diskCapture.final`. Its three sample arrays correspond to the handoff, 905-test checkout and current implementation in that order. This probe is outside the score.

The manual writer, expert store, connector dialog, 10,000-path manifest and tooltip probes below are historical measurements from the handoff. They were not rerun for this build and have no weight in the suite. The `--catalog` tests, the two persistence cases in the supplemental table and the standalone browser checks were rerun.

An earlier in-memory comparison against `d6cbf5e` isolated the writer change. Each side repeatedly serialized an unchanged store, read a character near the end and compared the whole result with `JSON.stringify(store.serialize())` after each batch. Three runs used two warm-ups and nine alternating samples of at least 20 ms per side. Across seven fixtures the median speedups ranged from 1.18× for 100 empty messages to 2.48× for 100 messages with five 4 KiB originals each. With 40 messages holding five 64 KiB originals each, the 17,485,272-character document took 17.30 → 7.30 ms (2.37×). These measurements exclude disk writes and the first encoding of a new file.

### Expert and skill forms

`--catalog` mounts the expert and skill tabs separately in the React test renderer. The expert fixtures include three Host presets in addition to the experts. Each sample times 12 successive name changes on an open form. The runner verifies the final input and the number of cards, then unmounts the tab. Both versions use the same local responses and labels. Setup, initial rendering, opening the dialog, finding elements, layout, paint and Host calls are excluded. The [shared catalog](../src/hub/catalog.js) keeps the rendered cards while only the form changes. Editing a search query or replacing the list still rebuilds the matching cards.

### Expert storage and registration

A separate local comparison used `4ded527`, immediately before the [expert store](../src/hub/experts.js) changes. Both stores used real temporary files, a simulated configuration editor, one Host preset and an in-memory registry. The registry listed all active entries on each request. After initial registration, the driver repeatedly read the full list, read its last expert or saved that same expert with unchanged fields. Three fresh processes each ran a warm-up and nine alternating pairs per operation. Every batch checked the final response against the previous implementation, allowing only the new `presetCount` field, which had to equal the number of experts plus one. The final file bytes and registration counts matched. The table uses the middle ratio for each row. These local measurements exclude Gateway and UI time and do not enter the nine-workload score.

| Operation | Experts | `4ded527` (ms) | Checkout (ms) | Median speedup | Range |
| --- | ---: | ---: | ---: | ---: | ---: |
| Copy an 11-row composition | — | 0.0018699 | 0.0020845 | 0.90× | 0.88–0.96× |
| Read the full overview | 10 | 0.031940 | 0.031854 | 1.00× | 0.98–1.01× |
| Read the last expert | 10 | 0.043219 | 0.028376 | 1.52× | 1.45–1.53× |
| Save the last expert | 10 | 0.43594 | 0.43208 | 1.01× | 0.93–1.04× |
| Read the full overview | 300 | 0.083545 | 0.084012 | 0.99× | 0.96–1.04× |
| Read the last expert | 300 | 0.10184 | 0.032945 | 3.09× | 3.02–3.19× |
| Save the last expert | 300 | 1.0537 | 0.89887 | 1.17× | 1.15–1.18× |
| Read the full overview | 2,000 | 0.46525 | 0.45483 | 1.02× | 1.02–1.03× |
| Read the last expert | 2,000 | 0.50510 | 0.066817 | 7.56× | 7.52–7.72× |
| Save the last expert | 2,000 | 5.0297 | 3.9869 | 1.26× | 1.04–1.26× |

Reading one expert now builds only that expert’s view. A save still validates the file and writes the complete list. The first read after a save can reuse the validated entries if the full text agrees with the write. The largest detail fixture saved about 0.44 ms. Full-list reads changed little and one small save run slowed down. Copying the base composition took about 0.00021 ms longer in the middle pair. The copy now preserves literal `__proto__` keys and rejects unsupported object types.

The [store tests](../tests/hub-experts.test.js) cover a concurrent save or deletion, a changed file with the same size, a registry replacement and a restart during asynchronous withdrawal. One overlapping read retries once. Continued edits leave an uncertain registration pending. External deletions are inferred only from a complete, valid document. A missing file or incomplete document cannot establish that an entry was intentionally removed.

### Connector dialog

A temporary counter around `ServerCard` measured render work while 20 successive name changes were dispatched in the open add-server dialog. With 30 configured servers, the page before this change rendered 600 cards (all cards for every keystroke). After moving the form state into the dialog component, the same sequence rendered zero cards. The counter was removed after recording the result. This is a count of avoided component work in the React test renderer, not browser wall-clock time, layout time, or a score in the nine-case suite.

The page tests also reproduce duplicate submissions that previously escaped the React state guard within one batch. Two save submissions produced two writes, two probe clicks produced two connection tests, and two import clicks produced four server writes. The current synchronous claim leaves one write, one test and the intended two writes. Replacing the Remote during an in-flight multi-entry import now prevents the next server write. The write already sent to the previous Host cannot be recalled.

### Repeated workspace saves

The sequential case builds eight private file maps with 80 subdirectories and one distinct edit per map. It waits for each atomic save, then reads and parses the last file and checks the eight edits. Both versions must produce exactly the same text. The case excludes filesystem scanning and content capture. The [store](../src/workspace-baseline-store.js) reuses the encoded file list of a private scan until a caller requests its mutable map. Directory names and message metadata are written on each save. Scans with numeric root filenames retain their original map order.

A separate local comparison used `00e05ec` immediately before this change. Each of 20 scans had 10,000 paths, grouped by 24 files per folder, with one changed timestamp per turn. The version 1 document contained 14,407,787 characters. Three runs each used two warm-ups and nine measured pairs, alternating the order. The table shows the pair with the median ratio for each operation.

| Operation | `00e05ec` (ms) | Checkout (ms) | Speedup |
| --- | ---: | ---: | ---: |
| Encode unchanged manifests | 65.33 | 3.79 | 17.23× |
| Replace the newest scan and encode all manifests | 60.10 | 7.10 | 8.46× |
| Resolve existing directories for one scan | 10.21 | 1.12 | 9.13× |
| Parse and load all manifests | 115.26 | 90.04 | 1.28× |
| Parse, load and serialize once | 166.82 | 144.19 | 1.16× |

Keeping just the text of an older scan adds about 3.4 ms the first time recall requests its 10,000 entries. The latest scan remains available directly, with measured access under 0.02 ms in both versions. In three fresh processes per version, adding and serializing the 20 scans one at a time gave median peak Windows working sets of 258.3 and 194.4 MiB. These are process-wide readings, including Node and temporary allocations. File contents were excluded. The original peaks ranged from 257.8 to 325.1 MiB. Run-to-run variation and garbage collection limit the precision of this comparison.

### Session action hints

The [footer check](../e2e/sidebar-footer-spacing.mjs) uses an isolated 900 × 820 Chromium viewport. On the original guard a 32 px tooltip covered 26 px of its button, and a menu with the same text was moved as well. The new guard leaves a 6 px gap and preserves the menu position. The test checks keyboard focus, a 40 px dock shift, a second matching bubble, a button replaced under the pointer, a top-edge flip and cleanup. With a hint visible, 100 unrelated chat updates caused 100 button geometry reads before and zero after.

A separate manual probe used a fixed button at (5, 680), a 32 px high bubble matched by text and a chat region. Each of 100 updates changed its text and width, then yielded one microtask. Timing stopped after reading the final width and checking the text. Both whole-body searches and button geometry reads fell from 100 to zero. With two warm-ups and nine alternating samples per version, three runs gave 5.80–9.17×, with a middle pair of 5.4 → 0.6 ms. The regular benchmark excludes this probe. It measures DOM work in a single burst without displaying each update as a separate frame.

The generated activity-bar stylesheet shrank from 165,426 to 110,475 UTF-8 bytes (−33.22%). Its delegated title selector fell from 3,572 to 1,492 characters. These numbers measure the expanded strings in memory. The code-size table counts source and bundle files separately.

## Incremental changes since the handoff

A direct comparison with `f019584` measured **2.32×, 2.24×, 2.34×** for the same nine scored cases. The median is **2.32×**. Each run paired both versions in a single process. The final seven rows are supplemental. A ratio below 1 means the checkout took longer.

| One operation | Handoff (ms) | Checkout (ms) | Median speedup | Range |
| --- | ---: | ---: | ---: | ---: |
| Resolve eight search rows among 1,000 sessions | 0.13123 | 0.11268 | 1.16× | 1.16–1.26× |
| Reconcile a view with 1,000 sessions | 0.10351 | 0.10198 | 1.01× | 0.98–1.04× |
| Plan recall of the latest message in 30,000 events | 0.00016490 | 0.00012402 | 1.33× | 1.32–1.36× |
| Plan recall halfway through the same log | 0.00014366 | 0.00012762 | 1.13× | 1.10–1.18× |
| Select history and count omitted messages | 0.25224 | 0.00028502 | 884.98× | 874.60–903.74× |
| Merge 100 duplicate profile names | 0.025873 | 0.025939 | 1.00× | 0.99–1.00× |
| Import 100 MCP entries | 0.061295 | 0.056437 | 1.09× | 1.07–1.09× |
| Scan 256 files | 2.5397 | 2.5528 | 0.99× | 0.99–1.00× |
| Persist 20 workspace manifests and read back | 2.4192 | 2.1936 | 1.10× | 0.88–1.12× |
| Assemble prompt context from 30,000 events | 0.0098773 | 0.0032330 | 3.06× | 2.83–3.45× |
| Capture forty snapshot files in one message | 36.401 | 35.582 | 1.02× | 0.96–1.06× |
| Save eight manifests of 2,000 files in sequence and read back | 16.396 | 15.779 | 1.04× | 1.04–1.15× |
| First middle recall, 30,000 events | 4.1379 | 0.10318 | 40.10× | 38.72–41.79× |
| Middle recall after one appended turn | 3.3824 | 0.00068125 | 4,965.05× | 4,132.53–6,206.37× |
| First history selection with exact count | 0.25510 | 0.22689 | 1.12× | 1.12–1.19× |
| History selection after one appended turn | 0.25197 | 0.0057688 | 43.68× | 40.12–47.86× |

The first exact history query took 0.25510 → 0.22689 ms (1.12×). The preceding build had taken 0.24988 → 0.28249 ms in its comparison with the handoff. Two tasks took longer by median ratio in the new comparison.

- Merge 100 duplicate profile names took 0.025873 → 0.025939 ms (0.9975×). The checkout was slower in 3/3 runs.
- Scan 256 files took 2.5397 → 2.5528 ms (0.9949×). The checkout was slower in 3/3 runs.

Both implementations of these two tasks are unchanged from the preceding build. The measurements cannot isolate the cause of small differences.

## DSH Web interactions

The final build and the original ran on 12 disposable Host instances, six per version. All 12 passed the 11 smoke checks and completed nine measured repetitions after warm-up. Times in milliseconds show the original followed by the final build, regardless of launch order.

| Pair | Insert draft → sparkle button | Configure prompt → edit button | Edit button → editor |
| --- | ---: | ---: | ---: |
| 1 | 19.2 → 23.1 | 24.5 → 25.3 | 10.0 → 11.2 |
| 2 | 18.5 → 18.9 | 24.6 → 24.1 | 10.3 → 10.8 |
| 3 | 18.2 → 18.2 | 25.8 → 23.5 | 10.7 → 10.5 |
| 4 | 17.5 → 19.5 | 24.5 → 24.0 | 10.9 → 10.8 |
| 5 | 17.8 → 17.5 | 26.4 → 23.5 | 10.1 → 9.7 |
| 6 | 17.8 → 17.5 | 26.0 → 23.4 | 10.2 → 10.0 |
| **All 54 per version** | **18.00 → 18.40** | **25.45 → 23.95** | **10.25 → 10.45** |
| Ratio of pooled medians | 0.978× | 1.063× | 0.981× |

The checkout took longer in 3/6 draft pairs, 1/6 settings pairs and 2/6 editor pairs. The preceding build gave 18.70 → 19.40, 26.35 → 25.45 and 10.90 → 11.50 ms. Both builds have identical client bytes. Reference timings also vary. These measurements include application work through the first layout read. They cannot isolate the cause of small changes. Earlier samples remain available in the JSON report.

Use a separate empty home, DSH profile, workspace and browser profile for each side of each pair. Keep both the home directory and `DSH_HOME` isolated. On Windows also redirect `USERPROFILE`, `APPDATA`, `LOCALAPPDATA`, `TEMP` and `TMP` before starting the test Host. Use the [first-run patch](../e2e/profile-patch.yml) and set the workspace controller's documents directory to the disposable workspace. Load one linked plugin per instance, using either the archived reference with its committed bundle or the rebuilt checkout. Start a loopback test instance with `dsh web --no-open --port 0`. Follow the [smoke test instructions](../e2e/README.md) and provide that instance's URL through `E2E_DSH_URL` in the test process. Keep the URL private. Run the **current** driver for both versions.

```powershell
npm.cmd run test:e2e -- --timings
```

The [driver](../e2e/smoke.mjs) checks an empty composer, inserts a fixed unsent draft, opens the context menu and settings page, toggles the editor, closes settings, then clears the draft. After the smoke checks, it runs two warm-ups and nine measured repetitions. The browser starts its clock on `beforeinput` or `click` and uses a mutation observer to read the first nonzero height of the target. The settings interval starts after the context menu opens. These measurements include application work and layout through the target's appearance. They exclude display presentation, starting DSH, sign-in, closing the dialog, clearing the draft, saving settings, sending messages, remote model latency and network throughput.

Use the same driver and run six pairs, starting with reference/checkout and reversing order for each subsequent pair. Pool the 54 samples per version for each interaction, taking the average of the two central values. Keep the six individual medians to show variation. Every measured draft uses one browser insert. The driver waits two animation frames and checks the caret in the empty editor before starting the timer. A lost insert fails the run. The usual startup smoke check can retry.

### Why the single insert matters

An earlier run used the smoke helper's retry during the timed interval. Its pooled draft medians were 17.7 ms on the reference and 20.2 ms on the checkout. Two of 27 reference samples and ten of 27 checkout samples exceeded 120 ms. The third pair's checkout median was 154.2 ms. A separate event trace reproduced this on both versions. After a dropped initial insert the editor stayed empty through the driver's 120 ms wait. The fallback input arrived around 137–141 ms, followed by text and layout. A follow-up with 24 measured drafts per version found no lost inserts after verifying the caret. The single-insert figures above describe an already focused, ready editor. They leave the risk of input loss immediately after a dialog closes unquantified. The initial observations are retained here so the difference in procedure is visible.

## Code size

| Group | Files | Lines | Line change | Bytes | Byte change |
| --- | ---: | ---: | ---: | ---: | ---: |
| Handwritten runtime | 106 → 113 | 28,346 → 24,768 | −12.62% | 1,235,248 → 1,132,776 | −8.30% |
| Generated client | 1 → 1 | 2,760 → 2,462 | −10.80% | 623,116 → 514,944 | −17.36% |
| Tests | 55 → 61 | 18,483 → 20,957 | +13.39% | 819,552 → 956,948 | +16.76% |
| Scripts | 5 → 7 | 515 → 866 | +68.16% | 19,518 → 37,772 | +93.52% |
| Browser drivers | 5 → 7 | 1,403 → 1,686 | +20.17% | 69,768 → 85,627 | +22.73% |
| **All JavaScript** | **172 → 189** | **51,507 → 50,739** | **−1.49%** | **2,767,202 → 2,728,067** | **−1.41%** |

The handoff contained 51,127 lines and 2,785,675 bytes. The net decrease since then is 388 lines and 57,608 bytes, including 836 lines and 19,473 bytes of handwritten runtime. The last change saved 158 lines and 3,465 bytes. Against the original, the project has 768 fewer lines and 39,135 fewer bytes. A 90% reduction allows at most 5,150 lines and 276,720 bytes. The remaining gap is **45,589 lines and 2,451,347 bytes**.

The [build](../scripts/build.mjs) retains the same minification and targets. DSH serves client modules as UTF-8. Rebuilding these sources with ASCII escapes gave 562,144 bytes for the client and 2,775,267 for all JavaScript, **+0.29%** relative to the original total. UTF-8 saves 47,200 bytes in the uncompressed artifact. Both encodings gave the same line count. No transfer compression or browser parsing improvement is assumed.

Tests, scripts and browser drivers account for 23,509 lines and 1,080,347 bytes. That subtotal already exceeds both limits. The generated client alone also exceeds the byte budget. Achieving a 90% cut while preserving all behavior, test coverage, bundled delivery and readable sources remains unproven. The count includes all new test helpers. No tests were removed or moved out of the counting scope.

The runner counts `.js`, `.mjs` and `.cjs` paths in the reference Git tree and in the current tracked and non-ignored untracked files. It normalizes CRLF to LF, counts physical lines including comments and blank lines, and records UTF-8 bytes. The complete total includes the generated browser bundle, tests, scripts and browser drivers. The runtime subtotal covers handwritten code under `src` plus the two root Host and Remote entries. Package metadata, documentation, images, vendored dependencies under `node_modules` and ignored local tools are outside the JavaScript counts.

The reproduction package contains three standalone probes outside the project totaling 235 lines and 11,092 bytes. Including these gives 50,974 lines and 2,739,159 bytes. Historical copies and the patch contain duplicates of project code and are excluded from both counts.

### File size after automatic minification

As a separate experiment, esbuild 0.27.7 transformed each LF-normalized JavaScript file independently in memory, with `{ minify: true, charset: 'utf8', legalComments: 'inline' }`. Summing the UTF-8 lengths of the returned `code` fields gave 1,880,068 bytes for the original, 1,894,138 for the handoff and 1,873,705 for this checkout. This last figure is still 6.77 times the 276,720-byte target. The per-group results are in `sizeProbe`. This experiment only estimates how much a mechanical rewrite could save. Its outputs were never written to the project, tested as a replacement, or included in the reported reduction.

## Regression checks

```powershell
npm.cmd run check
npm.cmd run lint
npm.cmd test
npm.cmd run coverage
npm.cmd run test:e2e:workspace
npm.cmd run test:e2e:sidebar-icons
npm.cmd run test:e2e:sidebar-footer
npm.cmd run test:e2e:hub
```

| Local check | Original | Handoff | Rebuilt checkout |
| --- | ---: | ---: | ---: |
| Tests passed | 699 / 699 | 869 / 869 | 916 / 916 |
| Line coverage | 93.39% | 94.70% | 94.61% |
| Branch coverage | 80.20% | 83.89% | 84.42% |
| Function coverage | 88.82% | 91.14% | 91.34% |

The current build passed syntax checks on 190 files, zero-warning lint on 187 files, an independent byte comparison, four standalone browser checks and the coverage floors of 90% lines and 77% branches. No current test failed, skipped or was cancelled. The line coverage difference from the handoff is -0.09 percentage points. Each version has its own files and tests. The [syntax checker](../scripts/check.mjs) walks directories, lint follows its own configuration, and the main benchmark uses the Git file list.

For reference coverage, unpack each `git archive` into its own temporary directory under `dist` so the same root dependencies are available. Run its own coverage command from there. Use a fresh, empty home and workspace for each process, set `HOME`, `USERPROFILE`, `DSH_HOME`, `DSH_PROFILE_DIR`, `APPDATA`, `LOCALAPPDATA`, `TEMP` and `TMP` to disposable paths, and avoid pointing a test at an active profile. Under `node_modules`, a test run can pass with a misleading 100% report containing zero measured files. The [coverage gate](../scripts/coverage.mjs) now rejects that report. The reference values above come from reports with measured files.

### Replaying older tests without edits

Each version above ran its own suite. A separate check paired frozen, unmodified test directories from the original, handoff, 905-test checkout, 915-test intermediate and 916-test build before the budget change with a different implementation under `dist`. Each copy used the implementation’s source, generated client, scripts, package metadata and resources, and inherited the same dependencies. The original tests on the handoff were retained from the previous audit. All five rows against the final build were repeated in disposable environments.

| Frozen tests | Implementation | Passed | Failed |
| --- | --- | ---: | ---: |
| Original | Handoff | 688 / 699 | 11 |
| Original | Final build | 687 / 699 | 12 |
| Handoff | Final build | 868 / 869 | 1 |
| Previous verified checkout | Final build | 904 / 905 | 1 |
| Before directory retry fix | Final build | 915 / 915 | 0 |
| Before budget change | Final build | 916 / 916 | 0 |

The original and handoff suites compare the entire artifact with an in-memory build that uses ASCII escapes. This accounts for the one extra original-suite failure since the handoff. Running the handoff build script over the current sources in separate copies produced a 562,144-byte artifact. Both historical artifact suites then passed 5/5. The UTF-8 artifact passes its own independent byte comparison.

The 905-test checkout’s only failure was `partial restore: failed write`. Its stub rejected before writing any bytes yet expected Undo to rewrite the untouched path. That expectation would overwrite later edits. The updated fixture truncates the file before rejecting to test recovery of partially written data. Four additional tests distinguish unchanged, missing, truncated and unreadable files across a restart.

The other 11 failures have the same names on the handoff and final builds. Six match the old CSS text with regular expressions, four look for an inline `style` in a component that now shares a [document stylesheet](../src/client/stylesheet.js), and the old title mock lacks `button.matches`. These failures remain in the unmodified suites. The following additional checks distinguish implementation changes from visible behavior.

- In Edge, a temporary comparison used the [sidebar fixture](../e2e/sidebar-icon-stability.mjs) with each version's own CSS. All 56 records for seven controls over eight Windows sidebar states agreed, including dimensions, positions, colors, transforms and icon sizes. Focus, disabled states and account click results also agreed.
- With the Windows caption flag removed, the three compact account variants intentionally differ. The old label displayed as a block. The new label is hidden, the avatar’s left edge moved from x = 5 to 11 px to center it, and the button reserves 36 px of flex space with transitions limited to background and text color. These changes predate this round.
- In the same browser, hovering a nested SVG in the wide nav produced its button's label and disposing removed it on both versions. Neither added a native title to a collapsed nav button. The newer guard releases its own title on exit or blur and preserves a Host-supplied title. The original kept the label until disposal and could overwrite the Host's title. Mounting the combined stylesheet added one style element with one PromptCraft settings block. Disposal removed it.

### Additional checks in this round

- [Host declarations](../src/host/manifest.js) reuse the wire schemas for ordinary fields. A comparison against the 905-test build found identical signatures, descriptions and order for all 29 methods. Of 60 named types, only `EnhanceRequest` and `ContextNotes` changed. The missing fields for attached documents, skipped documents, truncation and output expansion now match the [wire definitions](../remote.js).
- [Scenario tests](../tests/enhancer/scenario-matrix.test.js) now enter a real asynchronous iterator and check that it emitted partial text before stalling. The previous timeout fixture spread an async iterator synchronously and accepted a generic provider failure. Previously, all three corrected cases left a pending request. [PromptCraft](../src/enhancer/service.js) now settles cancellation, timeout and unload even when a provider ignores the abort signal. This releases the Host request, but cannot force an external provider to stop its own I/O.
- A separate lifecycle probe used the cleanup callback registered by `init()` with a mock Host context. It suspended context assembly, call preparation and stream consumption in turn. Both caller cancellation and unload settled the tracked request before the suspended operation resumed in all six cases. In the four cases that paused before streaming, no stream started after the abort. In the two cases that paused mid-stream, the iterators closed on resumption. See `audit.lifecycle` in the sample file.

The four latest test refactors share setup for [recall](../tests/client-workflow.test.js), [Host services](../tests/merged-host.test.js), [menus](../tests/workspace-switcher.test.js) and [global state](../tests/client-ui.test.js). The 596 lines beginning with a test declaration or assertion still match the preceding build after trimming indentation. These files shrank by 167 lines. New budget assertions and the planner added nine lines.

The client, dictionary and watcher comparisons below come from the preceding audit. Their implementation and generated client are unchanged.

- Compared 116 client entry exports with the handoff for names, types, function signatures and data values. Across seven modules, 20 existing translation dictionaries and two key arrays serialized identically, including key order. The 2,259 entries include shared entries in composite dictionaries. The slash and chat settings modules also expose their source rows internally to compose the settings page.
- The current 916 tests include all 905 names from the previous verified suite, including all 869 handoff names. Two of the original names changed before the handoff when the [tooltip](../tests/client-ui.test.js) and [schema](../tests/remote-schema-parity.test.js) checks were expanded. No original test file was removed.
- Before the first history loop change, a seeded comparison with `f019584` used 600 generated logs and 10,707 comparisons, including 9,600 history results, after varying budgets, appending turns, adding metadata and switching recall targets. No mismatches were observed. The revised loop separates selection from counting and uses the same text filter for both. A second probe compared its output with the handoff on 500 logs with 18 successive selections each, varying byte limits, message counts, sources and empty turns. All 9,000 comparisons matched. These one-off checks supplement the committed regression tests.
- The [MCP draft tests](../tests/mcp-draft.test.js) cover duplicate diagnostics for one invalid name, unsupported transport values, preserved draft URLs and headers, and literal keys during a round trip. Objects or arrays in a transport field now produce a validation error while other valid entries in the same batch remain readable. The [console tests](../tests/mcp-console.test.js) also check saving and restoring an inherited server.
- With an isolated watch fixture, the handoff compiled without writing a client on startup or after an edit. The new watcher produced the initial artifact, kept it through a syntax error, recovered on a valid edit and matched a fresh one-shot build byte for byte.

### PromptCraft settings

In an isolated React renderer with the built-in default selected, an empty custom-profile list and two shortcut controls, opening the page and toggling the editor 12 times made 60 subscriptions to the shortcut catalog and configuration stores on both earlier versions. This build made four on mount and none on a toggle. Unmounting removed them all. The same probe saw 180 → 12 snapshot reads, 15 → 14 committed renders and 735 → 493 translation calls. The expanded and collapsed trees serialized identically to the handoff. These counts isolate component work. They cannot predict the time to lay out a DSH window.

The [settings tests](../tests/enhancer/settings-ui.test.js) check that subscription counts stay fixed, repeated delivery of one preference change leads to one pending write, and a locale refresh updates the labels even if the translator function is reused. They reproduce a crash for saved IDs `__proto__` and `constructor`, an ignored edit for a custom `default` and a collision between a saved ID and the temporary new-profile option. All four cases now work. A separate [shortcut test](../tests/enhancer/settings-extras.test.js) verifies that renaming a conflicting command during recording changes the displayed conflict name while the keyboard listener remains installed.

### Catalog behavior and layout

An earlier comparison of `4ded527` against `53dc34e` captured 54 rendered states in English and Chinese. It covered filters, empty results, starting a session, opening and closing dialogs, edits, saves and deletion. After replacing handlers with placeholders and mapping the old skill usage label to the actual field ID, the rendered states and the order and arguments of remote calls matched. Both sides used the same translation dictionary. The four page suites retained all 88 original test names and 324 assertion lines in order, then added 15 cases. The [expert](../tests/hub-experts-tab.test.js) and [skill](../tests/hub-skills-tab.test.js) tests separately check duplicate clicks, closed dialogs, late replies, session changes, validation retries and malformed data.

The [isolated browser test](../e2e/hub-dom.mjs) opens both cards when a Host preset and a custom expert share an ID, verifies each document and checks the initial selection when the default is itself an expert. It also covers a long preset ID, search, a narrow path hint, label focus, Chinese and English input, Escape during a pending save, validation focus, return focus and scroll cleanup. In a local 320 px window, the long ID previously extended the scroll area by 111 px. Wrapping kept it inside the card. The filtered search field grew from 29 to 250 px. A separate 280 px English form exposed 7 px of overflow in a file path hint. The test now checks that width as well.

Compared with `4ded527`, the nine edited test suites retained all 209 test declaration lines and 785 assertion lines in order after trimming indentation. Parameterized declarations can cover several test cases. A separate seeded comparison of [field validation](../src/hub/fields.js) against that revision used 10,130 expert inputs and 10,152 skill inputs, including lengths at and around each limit. The results matched, including error and property order and the Markdown rendered for each valid skill.

In the [page tests](../tests/hub-page.test.js), switching tabs and changing the selected session reduced subscription calls from five to one. Replacing the selection store still moves the subscription. Refreshing both catalogs keeps the number of initial summary calls at one, even when that answer arrives last. Replacing the Remote object keeps the selected tab and discards the previous Host’s dialogs, searches and notices. In the [toast test](../tests/toast.test.js), pushing 100 messages in one batch left three timers for the three visible messages, down from 100. No timers remained after unmount and a late reply.

### Hostile input audit

A temporary probe called the exported selectors with `null`, primitives, empty arrays, sparse records and malformed workspace rows. Valid contracts already failed closed. The Host workspace snapshot was the exception: a `null` row crashed ordering, display-name lookup, navigation, the search index and the switcher's own menu/signature work. [workspace-model.js](../src/client/workspace-model.js) now filters non-object rows before those reads, and [workspace-switcher.js](../src/client/workspace-switcher.js) uses the same filter for its menu and change signature. The [switcher tests](../tests/workspace-switcher.test.js) cover selectors and a live controller update with `null`, `undefined` and id-less rows, including the absence of an `workspace:undefined` menu action.

### Recall during a scan or shutdown

The [Host tests](../tests/host-service.test.js) start two claims for one message while its initial scan is pending and recall it immediately. Only one scan starts. A binary file found in that scan survives even if a later capture reports the path absent. A failed scan can retry. Two additional tests pause file deletion during recall and Undo, unload the Host, then release the deletion and inspect the state written to a temporary directory. Recall must have saved the exact recovery bytes and Undo must have consumed its entry.

The [snapshot tests](../tests/file-snapshots.test.js) cancel during the initial capture, the pre-restore read and the first deletion. The first two leave files and snapshots alone. Once the first write attempt starts, recall finishes the plan. Undo retains bytes for changed files and for writes whose outcome could not be verified. These checks cover orderly unload with working storage. A process crash or a failed disk write can still interrupt persistence.

### Workspace manifest compatibility

An earlier local check wrote version 1 manifests in both directions between the then-current checkout and each of `5c2ec8d` and `00e05ec`. For ordinary, numeric and Unicode filenames the readers reproduced the bytes in a fresh file. After loading that copy, the checkout removed a generated file, reported an edited file and a missing file, then restored the generated file on Undo. A separate 100-seed comparison with `00e05ec` checked 10,000 documents after insertions, edits, deletions, reordering and reloads. Every document matched, including the final in-memory path order for each sequence.

The reference writer silently lost a root file named `__proto__` on save. Both newer writers keep it. Version 1 carries no writer identifier, so a missing entry after a restart cannot establish that this particular file was created during a turn. The [Host tests](../tests/host-service.test.js) verify that recall preserves it and reports it for review, including when a later tool saw the path missing. A live scan can still confirm a newly created file and remove it. The [store tests](../tests/workspace-baseline-store.test.js) also cover version 1 bytes, mutable entries, numeric order and reloads.

### Retry and undo semantics

After a partial recall, [snapshot storage](../src/file-snapshots.js) now retains just the failed paths, preserving each message’s own pre-edit version. Successful paths stay untouched if the user edits them and retries. The [workspace restore](../src/host/workspace-restore.js) retires the consumed manifest to prevent a retry from rediscovering those edits. If every file was unreadable, the original snapshot and manifest stay available. Workspace-derived pre-images remain memory-only, including recovered bytes for a tool that reported a file absent. Restarting discards those private pre-images. Ordinary tool captures still persist if enabled.

The Host skips writes and Undo entries for paths that already match their captured bytes, including a file that was never created. The low-level store still returns a complete pre-restore map by default. If a write rejects, the store reads that path again. A proven unchanged result drops the Undo entry. A truncated file, a different result or an unreadable recheck retains recovery data. The missing-path warning survives this filtering. Tests cover a mixed retry where an unrelated later edit must survive. This does not serialize external writes with a recall. A concurrent editor or a move between reads can still change the outcome.

A locked file created outside the file tools could be misclassified as modified on a second attempt. The retry now carries the original directory information in memory only for failed workspace deletions. A regression test blocks two attempts in both an existing and a new folder, removes one output manually, then retries. Only the two remaining outputs are counted, only the new empty directory is pruned and Undo restores exactly those two outputs. This does not extend persistence across a process restart.

For file-backed recalls the optional `requiresFileUndo` field tells the Host to check for retained bytes before unarchiving. An active undo is protected during unarchiving and file writes, so retention can temporarily exceed its idle limit. The [client](../src/client-workflow.js) can retry failed navigation after a successful file restore without replaying the writes. Older requests omitting the field preserve their previous behavior and cannot detect an expired file undo this way. Partial file failures are reported to the caller. Unarchiving the session and writing several files are separate operations, so a write failure may still leave a visible session awaiting a retry.

### Snapshot compatibility

The reproduction package includes a separate compatibility probe. It pairs the current stores with the original, handoff, 905-test, 915-test and previous 916-test sources in both directions. All ten pairs passed on this build. Each pair reads a version 2 snapshot, restores binary, empty and newly created files, reloads the Undo data in the other version, applies and clears it, then checks a version 1 manifest containing numeric and Unicode names. The manifest preserves directory entries and has identical bytes after reload. In-memory pre-images do not cross the restart.

The preceding audit passed 30 bidirectional checks against `5c2ec8d` across version 2 snapshots and version 1 manifests, including Unicode paths, binary data, creation, edits, deletion and reapplying stored undo data after a restart. The disk formats remain unchanged.

An earlier manual check paired the then-current checkout with `5c2ec8d` and separately with `v4.0.7`. Each pair ran in both directions with fresh temporary files. All four readers loaded matching active messages, counters, file records and undo entries, then wrote an identical version 2 document to a second file. Recall restored the original text and binary data and removed a newly created file. After reopening the store, Undo wrote binary data, deleted a file and created an empty file. A final reload verified that the undo entry had been consumed. This replaces an earlier check that only read a checkout-written undo entry in the reference implementation. The [committed tests](../tests/file-snapshots.test.js) check disk output, recall, numeric keys, cache invalidation and partial Undo without requiring a second Git tree.

A separate manual comparison generated 120 seeded sequences of 100 state changes, including key deletion and reinsertion, binary replacement, pending reads and transitions to and from memory-only storage. Keys included numeric strings, escaped characters, Unicode and lone surrogates. All 12,000 generated documents matched the object serializer byte for byte.

The DSH Web run exercises a smaller set of actions. Other operating systems, live model routes, real third-party connector traffic, long-running sessions and all possible Host configurations remain outside these results. Tests cannot establish complete behavioral equivalence or the absence of defects.

## Sidebar navigation and history switching (4.1.0 audit)

The 4.1.0 audit found that switching history Sessions with the toolbox enabled
cost 135.6ms to the last message reaching the viewport against native DSH's
79.2ms, with style recalculation at 84.1ms against 29.4ms and layout at 17.5ms
against 4.8ms. Two separate defects explained it: the wheel switched Workspaces
behind a fixed 260ms lock, and the activity-bar stylesheet was built on
document-wide `:has()` anchors.

### The stylesheet cost was `:has()` in ancestor position

`e2e/nav-performance.mjs` renders one host-shaped page (the exact anchors the
activity bar targets), the real workspace controller and a synthetic
conversation, then measures the same phases the audit used. Only the condition
under test differs between runs. Twelve switches per condition, 1360x900, DPR 1,
headless Edge with the GPU disabled:

| Condition | Stylesheet | Style recalc | Layout | Forced layout p50 |
| --- | ---: | ---: | ---: | ---: |
| native (no sheet) | 0KB | 16.8ms | 26.7ms | 2.3ms |
| before (4.1.0 sheet) | 108KB | 108.1ms | 25.6ms | 4.2ms |
| after (marker sheet) | 79KB | 29.2ms | 25.7ms | 2.5ms |

Style recalculation fell 73% and the forced layout after a switch returned to
the native figure; the two screenshots of the same frame hash identically.
Controls that isolate the mechanism:

| Control | Style recalc | Reading |
| --- | ---: | --- |
| 4.1.0 sheet with a DS Bot shell present (every rule inert) | 104.7ms | the cost is invalidation, not declarations |
| 4.1.0 sheet with the document-wide DS Bot guard stripped | 105.9ms | that one guard was 2% of it |
| 4.1.0 sheet with the host's size/layout containment restored | 108.5ms | containment was not the cause |
| 4.1.0 sheet plus paint containment on the sidebar root | 108.2ms | neither was paint isolation |
| 60 rules with the `:has()` chain | 34.9ms | 2.8x the flat form |
| the same 60 rules with marker attributes | 25.9ms | baseline for the rewrite |

The fix: `src/client/sidebar-markers.js` evaluates the same predicates once per
sidebar change and records them as attributes, and the stylesheet matches on
those. Specificity is preserved one-for-one, so no host CSS module override
changed. The pass ignores mutations inside the conversation, so streaming chat
output never re-runs it. `tests/client-ui.test.js` fails if a structural `:has()`
returns (the account launcher's own wrapper is the one exception).

### The wheel swallowed every notch inside a fixed lock

4.1.0 accumulated 48px, stepped once, then dropped all input for 260ms --
including the reverse direction. Six 100px notches at 60ms, 100ms, 200ms and
300ms moved the Workspace 2, 2, 3 and 6 times. The state machine now steps once
per discrete notch at any speed, accumulates sub-notch (trackpad) deltas to one
step per gesture so a momentum tail cannot ratchet, and drops the opposite
residue on a reversal so a reverse notch answers immediately. `deltaMode` line
and page units are normalized.

Selection and navigation are separate: the title, the selection and the row
visibility land on the next frame, while only the host navigation is merged
behind a running gesture. The wait is 1.3x the observed interval, floored at 90ms
and capped at 180ms, so a single notch reaches the host in the same task. A
navigation whose target is already the main Session is skipped, and an identical
target already loading is not requested twice. Measured in the same isolated
page, six notches per run:

| Input interval | Visible switches | Host navigations |
| --- | ---: | ---: |
| 60ms | 6 | 2 |
| 100ms | 6 | 2 |
| 200ms | 6 | 6 |
| 300ms | 6 | 6 |

A single notch is one navigation; a forward-then-reverse round trip returns to
its starting Workspace in two. `npm run test:e2e:perf` asserts all of it, and
`BENCH_SWITCHER=<preserved 4.1.0 controller>` proves the assertions fail on the
old behaviour (3 of 6 switches at 60ms, 3 navigations at 100ms).

### What the plugin cannot do

Repeated long-session loads stay a host cost. `dsh-session-query` keeps
`preparedSessionCacheSize` (default 5) cold prepared-Session observations keyed by
durable revision, and `dsh-session-persistence-jsonl` keeps a small parsed-log
cache; both are Host `Config` fields a client plugin cannot set, and neither is
reachable through the public client API. The plugin removes the redundant opens
it used to cause (that is most of the audit's extra cost) and stops there.
Enlarging either cache, or a supported preload/retain call, would have to come
from the Host.

### Reproduce

```powershell
npm.cmd run test:e2e:perf                    # gate: wheel + navigation on the shipped build
node e2e/nav-performance.mjs --samples 12 --json docs/navigation-perf.json
node e2e/nav-performance.mjs --scenario wheel --assert --condition after
```

The comparison conditions read the preserved 4.1.0 sheet from `BENCH_BEFORE`
(default: a copy of the tree taken before the optimization). Without it the run
still measures `native`, `after` and the two mechanism probes, and reports no
before column. `--shots <dir>` writes the frame used for the pixel comparison.
The isolated page cannot state a full DSH latency. The plugin's own share of it
was measured on a real host instead — see **Real host: the plugin's own cost**
below — while the host's history-loading share still rests on the audit's numbers.

## Real host: the plugin's own cost

Everything above runs in an isolated page. It cannot say what the plugin costs
inside a real DSH sidebar, so the same three conditions were measured on a live
`dsh web`: native (the plugin row removed from the profile), the preserved 4.1.0
package, and the shipped build. `e2e/real-host-ab.mjs` drives the measurement;
each condition gets its own isolated instance and restart, the host's own markup
(1,290 elements under `[data-slot='sidebar']`), 30 sidebar nodes mutated 30 times
per round, one warm-up plus 9 rounds, median of 9.

**Units.** `Performance.getMetrics` reports durations in seconds, so every
duration below is `delta × 1000` — the same conversion `nav-performance.mjs`
uses. The round's own wall time (`page`) is the cross-check: a style recalc
cannot exceed the round that produced it. An earlier draft of this note
multiplied by 10⁴ and reported every value ten times too large; the corrected
numbers below are the recorded ones in `docs/real-host-ab.json`.

`style` toggles a class and an attribute, so nothing changes geometry and the
delta is style recalculation — the phase the audit blamed. `layout` toggles
inline padding, so every step invalidates layout as well.

| Workload | Metric | native | 4.1.0 | shipped | shipped vs 4.1.0 |
| --- | --- | ---: | ---: | ---: | ---: |
| style mutations | Recalculate Style p50 | 6.47ms | 13.70ms | 6.70ms | −51.1% |
| | Task p50 | 7.51ms | 15.39ms | 8.57ms | −44.3% |
| | Round wall time p50 | 7.10ms | 14.60ms | 7.80ms | −46.6% |
| | Script p50 | 0.00ms | 0.00ms | 0.19ms | +0.19ms |
| geometry mutations | Recalculate Style p50 | 17.55ms | 23.85ms | 16.23ms | −32.0% |
| | Layout p50 | 7.23ms | 8.10ms | 5.69ms | −29.8% |
| | Task p50 | 26.59ms | 33.95ms | 24.27ms | −28.5% |
| | Round wall time p50 | 25.40ms | 32.70ms | 23.00ms | −29.7% |

Read the style row as the answer to the audit's question: on the real host the
4.1.0 sheet costs 7.23ms of extra style recalculation per round over native, and
the shipped build costs 0.23ms — native level. The marker pass is the price:
0.19ms of script per round, 2.7% of what the CSS gave up. The geometry row shows
the same mechanism from the other side: when every step invalidates layout the
sheet is still matched on each invalidation, so the delta shrinks but survives.

The native column is context, not a controlled control: without the plugin's 46px
rail the sidebar subtree is 83 nodes instead of 96, so its 30-node sample comes
from a different tree. The controlled pair is 4.1.0 ↔ shipped, which mutate an
identical node list on an identical 1,290-element page.

The real-host delta (−51%) is smaller than the fixture's (−73%) because the
fixture is unusually dense in the selectors this sheet matches. Both point the
same way — half to three quarters of the audit's extra style recalculation came
from the `:has()` guard chain sitting in the ancestor path — and the shipped build
now sits at native level on the real markup.

### Visual comparison on the same instance

`--shot` writes the full 1360×900 viewport plus a 320×900 sidebar crop per
condition. Documented pair (`e2e/artifacts/perf/host-before.png`,
`host-after.png`): the sidebar crop differs in **0 of 288,000 pixels**, and the
full page differs in 6 of 1,224,000 pixels with a maximum channel delta of 1, all
inside the host's own hero text around x≈905–954, y≈357–369 — subpixel text
antialiasing between browser runs, in a region this stylesheet does not select.
The shipped build exposes 8 markers and the 4.1.0 package 0, which is how each
capture proves which bundle rendered.

The isolated instance has no model credential, so the host draws its own
"开始使用 — 登录 DeepSeek 账号，或添加 API Key" dialog over a dimmed page in every
capture. That is the host's credential gate rather than first-run chrome (the
`e2e/profile-patch.yml` onboarding flags were applied), it covers the
conversation and not the sidebar, and both conditions render it identically.

### What is still not measured

Click → sidebar selection → conversation painted → last message in viewport on a
real host remains unmeasured, and that is the audit's 135.6ms-vs-native-79.2ms
number. It needs a Session that has messages, and every route is closed here:

- no model credential in the isolated profile, so no turn can produce a message;
- hand-writing a `session.v4.jsonl.zstd` is rejected — on the next boot the host
  drops that Session from the Workspace session index and creates an empty one
  instead, reproduced three times with a different Session id each time;
- the supported seeding path is a Host-plugin call, not a file format:
  the host's own `docs/architecture.md` documents
  `ctx.agents.create({ sessionId, seed, inheritedEventCount, meta: { isSeeded: true } })`
  and notes that only agent-loop-published Sessions persist. Measuring this way
  would mean installing a throwaway Host plugin into the isolated profile — not
  done here, and the honest reason the number is missing.

Empty Sessions are hidden from the tree, so with no messages there is no history
row to click. Give the isolated profile a working credential, or build that
seeder, and the same script gains a click-driven scenario.

### Reproduce

```powershell
# per condition: one isolated instance, dsh plugin --profile web add <package>, restart
node e2e/real-host-ab.mjs --url <url> --label before --shot e2e/artifacts/perf/host-before.png
node e2e/real-host-ab.mjs --url <url> --label before --mode layout
```

The native row comes from deleting the plugin's `insert` block from the isolated
profile's `cordis.patch.yml`. `docs/real-host-ab.json` holds the recorded runs,
their deltas and the pixel comparison. The script never swaps bundles and never
writes to the profile.
