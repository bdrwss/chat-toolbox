# Chat toolbox performance and regression checks

The reference is Git commit `5c2ec8d8c91e05b085642f32865af607f7eeaea9`. Three runs against the rebuilt checkout gave a median speedup of 47.15× across nine fixed workloads. In isolated Chromium, sidebar search dropped from 159.9 to 17.2 ms. Eight sequential workspace saves with readback took 29.4 ms on the reference and 15.7 ms on the checkout. Handwritten runtime code shrank by 9.67% in lines and 6.72% in bytes. The complete JavaScript tree lost 0.74% of its lines and grew by 0.67% in bytes. The targets of a 100× overall speedup and 90% less code remain unmet.

Indexing session ownership once for all visible results accounted for the largest absolute saving in the browser fixture. Three earlier DSH Web interactions changed by 1.01–1.36×. The change in median typing time was 0.3 ms and varied in direction across runs. Treat that result as inconclusive.

## Reproduce the comparison

Start at the repository root with the reference commit available locally, dependencies installed from the lockfile, Git and `tar` on the path, and a Chromium browser for the optional layout check. The commands below use Windows PowerShell. The recorded machine ran Windows x64, Node v26.13.1, Edge 158.0.4370.61 and DSH 0.2.2-rc.5 on an Intel Core i5-12400F.

```powershell
npm.cmd run build
npm.cmd run benchmark -- --browser --catalog
```

The [runner](../scripts/benchmark.mjs) extracts a trusted local Git revision into a fresh temporary directory under the checkout's dependency directory. Both implementations load the same dependencies and use the same inputs. It compares return values before timing and checks the final result of every timed batch. It removes its private directory on exit. No DSH profile or model access is required. Omit `--browser` for Node alone. A positional argument selects a different local Git commit. With a clean, rebuilt checkout, `node scripts/benchmark.mjs HEAD --browser` compares two copies of the same code to check measurement noise.

To retain the raw JSON, use `node scripts/benchmark.mjs --browser --catalog` and redirect stdout to a separate file outside the checkout. The scored workloads are in `results`. Additional measurements appear separately under `supplemental`, `snapshotCapture`, `manifestSaves`, `browser` and `catalog`. Each `samplesMs` pair contains the reference measurements followed by the checkout measurements. Run three separate times on an otherwise idle machine. Keep the build and dependency versions fixed.

## Fixed workloads

| One operation | Reference (ms) | Checkout (ms) | Median speedup | Range |
| --- | ---: | ---: | ---: | ---: |
| Resolve eight search rows among 1,000 sessions | 166.91 | 0.12655 | 1,318.92× | 1,287.59–1,381.14× |
| Reconcile a view with 1,000 sessions | 0.15223 | 0.10364 | 1.47× | 1.46–1.49× |
| Plan recall of the latest message in 30,000 events | 0.11421 | 0.00015861 | 720.04× | 719.16–738.18× |
| Plan recall halfway through the same log | 0.12348 | 0.00014181 | 870.74× | 851.30–874.83× |
| Select history and count omitted messages | 1.8099 | 0.25193 | 7.18× | 4.04–7.36× |
| Merge 100 duplicate profile names | 29.204 | 0.024215 | 1,206.00× | 1,158.67–1,211.54× |
| Import 100 MCP entries | 0.10057 | 0.054920 | 1.83× | 1.78–1.83× |
| Scan 256 files | 9.6742 | 1.9149 | 5.05× | 5.02–5.54× |
| Persist 20 workspace manifests and read back | 26.774 | 2.1119 | 12.68× | 12.40–13.91× |

Suite scores in run order were **45.29×, 47.15× and 47.97×**. The same nine workloads scored 25.62×, 24.69× and 25.48× at `53dc34e`, then 24.28×, 23.67× and 23.47× at `4ded527`. The current range overlaps the latter. Reference times also varied between sets. The measurements cannot isolate the cause of that variation. Catalog edits run after the scored workloads. The burst case uses caller-owned, mutable maps. The separate sequential case exercises the reuse of private scans. Workloads have equal weight regardless of how often people use them. Latest-message recall illustrates why the absolute values matter. Skipping a long prefix saves about 0.11 ms in the planner. Forking a session, restoring files and navigating are separate operations. Earlier recalls still need to count messages and check assistant and tool activity after the target.

The middle-recall case now reuses an append-only suffix index in [recall-plan.js](../src/recall-plan.js). It extends from the newest event toward the first target a caller asks about, never reads events before that target, and restarts when the array length changes. The first plan for a newly loaded log still scans its suffix; the warm-up rounds and repeated calls on that same in-memory log are what the timed samples reuse. A Host restart or a replacement event array pays the scan again, and replacing an existing row in place is outside the append-only contract this index assumes. Outputs for latest, middle and earlier targets, including an appended event, were compared against the previous implementation and matched exactly. The [recall tests](../tests/recall-plan.test.js) cover repeated targets, appends and the rule that an old turn is never read.

Each run has two warm-up rounds and nine measured rounds. The reference and checkout alternate which goes first. Each scored sample runs calls for at least 15 ms, awaits asynchronous calls and divides elapsed time by the number of calls. For each workload, divide the reference median by the checkout median. The suite score is the unweighted geometric mean of the nine ratios. The table uses the run with the middle ratio **for each row**, so the two times on a row are paired. Ranges show minimum and maximum ratios across the three runs. Compute each suite score before taking its median. Taking a mean of the displayed rows would use a different mix of runs.

The search fixture uses 20 workspaces, 1,000 sessions and eight results. The new path builds its index inside the timed call. Reconciliation starts without a previous selection. The conversation contains 5,000 turns of six events each, including mixed ASCII, CJK and emoji text. The public history call returns the exact omitted count with limits of 24 messages and 48,000 bytes. The import workloads merge 100 copies of the same name into 100 existing profiles and parse 100 standard-input/output MCP server entries. The scan uses 256 small real files on a warm filesystem. Persistence adds 20 manifests in a burst to a fresh store, waits for the last write, reads it back and checks all 20 entries. These results apply to a burst. Sequential saves separated by user actions have less opportunity for coalescing.

## Supplemental measurements

| Outside the suite score | Reference (ms) | Checkout (ms) | Median speedup | Range |
| --- | ---: | ---: | ---: | ---: |
| Assemble prompt context from 30,000 events | 1.7075 | 0.0076722 | 222.55× | 177.30–248.07× |
| Sidebar input to layout with 1,000 sessions | 159.90 | 17.200 | 9.30× | 9.18–9.53× |
| Capture forty snapshot files in one message | 57.832 | 37.289 | 1.55× | 1.44–1.59× |
| Save eight manifests of 2,000 files in sequence and read back | 29.366 | 15.685 | 1.87× | 1.85–2.01× |
| Edit a name 12 times with 10 experts | 3.1842 | 0.75340 | 4.23× | 3.66–4.65× |
| Edit a name 12 times with 300 experts | 68.126 | 0.71290 | 95.56× | 95.39–111.32× |
| Edit a name 12 times with 10 skills | 1.8013 | 0.54620 | 3.30× | 3.25–3.44× |
| Edit a name 12 times with 300 skills | 50.018 | 0.65150 | 76.77× | 70.88–84.94× |

The context case uses an in-memory session query over the same conversation. The current conversation only needs a bounded suffix. Including this path in the nine-case score would count the same history workload twice. The browser case loads both switchers in one browser against a synthetic 320 px sidebar. It times input dispatch, the scheduled frame, DOM updates and a layout read. The assertion requires exactly one visible result, `Session 903`. Browser launch, bundling, setup, protocol calls and rendering by the DSH shell are outside that measurement.

The snapshot case captures forty files of 12 or 13 KiB into one message and waits for the whole state document to be saved after each capture. The reference re-encoded every earlier pre-image on each save. The checkout assembles the whole document in a single join, reusing fragments when the path and original bytes at that position have stayed the same. After recall the original records keep the bytes needed for Undo, and release their encoded copies. A partial Undo discards the cache for the entire retry list and only regenerates fragments for failed paths. The atomic write still grows with the document.

A manual in-memory comparison against `d6cbf5e` isolated the writer change. Each side repeatedly serialized an unchanged store, read a character near the end and compared the whole result with `JSON.stringify(store.serialize())` after each batch. Three runs used two warm-ups and nine alternating samples of at least 20 ms per side. Across seven fixtures the median speedups ranged from 1.18× for 100 empty messages to 2.48× for 100 messages with five 4 KiB originals each. With 40 messages holding five 64 KiB originals each, the 17,485,272-character document took 17.30 → 7.30 ms (2.37×). These measurements exclude disk writes and the first encoding of a new file.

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

The page tests also reproduce duplicate submissions that previously escaped the React state guard within one batch. Two save submissions produced two writes, two probe clicks produced two connection tests, and two import clicks produced four server writes. The current synchronous claim leaves one write, one test and the intended two writes. Replacing the Remote during an in-flight multi-entry import now prevents the next server write; the write already sent to the previous Host cannot be recalled.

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

## DSH Web interactions

These earlier measurements predate the latest activity-bar, snapshot and catalog changes. Each cell shows the reference and checkout medians in milliseconds, in that order. Six disposable Host instances each passed all 11 smoke checks and completed nine measured repetitions after warm-up. The isolated sidebar checks cover the subsequent UI work.

| Action and target | Pair 1 | Pair 2 | Pair 3 | All 27 per version | Ratio of pooled medians |
| --- | ---: | ---: | ---: | ---: | ---: |
| Insert draft → sparkle button | 22.6 → 25.3 | 22.7 → 22.1 | 21.8 → 21.6 | 22.4 → 22.1 | 1.01× |
| Click Configure prompt → profile edit button | 34.0 → 28.3 | 34.3 → 24.6 | 34.2 → 25.0 | 34.2 → 25.1 | 1.36× |
| Click edit button → editor | 12.7 → 11.5 | 12.1 → 11.4 | 12.5 → 11.3 | 12.5 → 11.5 | 1.09× |

Settings opened faster in all three pairs, with a pooled difference of 9.1 ms. Opening the editor saved 1.0 ms. These are local observations on a single machine. No single end-to-end multiplier can be inferred from them.

Use a separate empty home, DSH profile, workspace and browser profile for each side of each pair. Keep both the home directory and `DSH_HOME` isolated. On Windows also redirect `USERPROFILE`, `APPDATA`, `LOCALAPPDATA`, `TEMP` and `TMP` before starting the test Host. Use the [first-run patch](../e2e/profile-patch.yml) and set the workspace controller's documents directory to the disposable workspace. Load one linked plugin per instance, using either the archived reference with its committed bundle or the rebuilt checkout. Start a loopback test instance with `dsh web --no-open --port 0`. Follow the [smoke test instructions](../e2e/README.md) and provide that instance's URL through `E2E_DSH_URL` in the test process. Keep the URL private. Run the **current** driver for both versions.

```powershell
npm.cmd run test:e2e -- --timings
```

The [driver](../e2e/smoke.mjs) checks an empty composer, inserts a fixed unsent draft, opens the context menu and settings page, toggles the editor, closes settings, then clears the draft. After the smoke checks, it runs two warm-ups and nine measured repetitions. The browser starts its clock on `beforeinput` or `click` and uses a mutation observer to read the first nonzero height of the target. The settings interval starts after the context menu opens. These measurements include application work and layout through the target's appearance. They exclude display presentation, starting DSH, sign-in, closing the dialog, clearing the draft, saving settings, sending messages, remote model latency and network throughput.

Use the same driver and alternate reference/checkout, checkout/reference, reference/checkout. Pool the 27 samples per version for each interaction and retain each pair's medians to show variation. Every measured draft uses one browser insert. The driver waits two animation frames and checks the caret in the empty editor before starting the timer. A lost insert fails the run. The usual startup smoke check can retry.

### Why the single insert matters

An earlier run used the smoke helper's retry during the timed interval. Its pooled draft medians were 17.7 ms on the reference and 20.2 ms on the checkout. Two of 27 reference samples and ten of 27 checkout samples exceeded 120 ms. The third pair's checkout median was 154.2 ms. A separate event trace reproduced this on both versions. After a dropped initial insert the editor stayed empty through the driver's 120 ms wait. The fallback input arrived around 137–141 ms, followed by text and layout. A follow-up with 24 measured drafts per version found no lost inserts after verifying the caret. The single-insert figures above describe an already focused, ready editor. They leave the risk of input loss immediately after a dialog closes unquantified. The initial observations are retained here so the difference in procedure is visible.

## Code size

| Group | Files | Lines | Line change | Bytes | Byte change |
| --- | ---: | ---: | ---: | ---: | ---: |
| Handwritten runtime | 106 → 112 | 28,346 → 25,604 | −9.67% | 1,235,248 → 1,152,249 | −6.72% |
| Generated client | 1 → 1 | 2,760 → 2,462 | −10.80% | 623,116 → 578,398 | −7.18% |
| Tests | 55 → 58 | 18,483 → 20,538 | +11.12% | 819,552 → 933,633 | +13.92% |
| Scripts | 5 → 6 | 515 → 818 | +58.83% | 19,518 → 35,381 | +81.27% |
| Browser drivers | 5 → 7 | 1,403 → 1,705 | +21.53% | 69,768 → 86,014 | +23.29% |
| **All JavaScript** | **172 → 184** | **51,507 → 51,127** | **−0.74%** | **2,767,202 → 2,785,675** | **+0.67%** |

The runtime lost 2,742 lines and the generated client 298. Regression tests, benchmark tooling and browser checks grew by 2,660 lines. The tree contains 380 fewer lines and 18,473 more bytes. A 90% reduction would leave at most 5,150 lines. The reference tests alone occupied 18,483 lines. The comparison retains the tests and their new regression cases and keeps the existing bundling policy.

The runner counts `.js`, `.mjs` and `.cjs` paths in the reference Git tree and in the current tracked and non-ignored untracked files. It normalizes CRLF to LF, counts physical lines including comments and blank lines, and records UTF-8 bytes. The complete total includes the generated browser bundle, tests, scripts and browser drivers. The runtime subtotal covers handwritten code under `src` plus the two root Host and Remote entries. Package metadata, documentation, images, vendored dependencies under `node_modules` and ignored local tools are outside the JavaScript counts.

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

| Local check | Reference | Rebuilt checkout |
| --- | ---: | ---: |
| Tests passed | 699 / 699 | 869 / 869 |
| Line coverage | 93.38% | 94.70% |
| Branch coverage | 80.12% | 83.88% |
| Function coverage | 88.82% | 91.14% |

The checkout passed syntax and lint checks, the build equality test, the four isolated browser checks and the coverage floors of 90% lines and 77% branches. The suite checks the merged Host and Remote contract, persistence failures, partial undo, concurrent operations, settings, translations and sidebar remounts.

### Catalog behavior and layout

An earlier comparison of `4ded527` against `53dc34e` captured 54 rendered states in English and Chinese. It covered filters, empty results, starting a session, opening and closing dialogs, edits, saves and deletion. After replacing handlers with placeholders and mapping the old skill usage label to the actual field ID, the rendered states and the order and arguments of remote calls matched. Both sides used the same translation dictionary. The four page suites retained all 88 original test names and 324 assertion lines in order, then added 15 cases. The [expert](../tests/hub-experts-tab.test.js) and [skill](../tests/hub-skills-tab.test.js) tests separately check duplicate clicks, closed dialogs, late replies, session changes, validation retries and malformed data.

The [isolated browser test](../e2e/hub-dom.mjs) opens both cards when a Host preset and a custom expert share an ID, verifies each document and checks the initial selection when the default is itself an expert. It also covers a long preset ID, search, a narrow path hint, label focus, Chinese and English input, Escape during a pending save, validation focus, return focus and scroll cleanup. In a local 320 px window, the long ID previously extended the scroll area by 111 px. Wrapping kept it inside the card. The filtered search field grew from 29 to 250 px. A separate 280 px English form exposed 7 px of overflow in a file path hint. The test now checks that width as well.

Compared with `4ded527`, the nine edited test suites retained all 209 test declaration lines and 785 assertion lines in order after trimming indentation. Parameterized declarations can cover several test cases. A separate seeded comparison of [field validation](../src/hub/fields.js) against that revision used 10,130 expert inputs and 10,152 skill inputs, including lengths at and around each limit. The results matched, including error and property order and the Markdown rendered for each valid skill.

In the [page tests](../tests/hub-page.test.js), switching tabs and changing the selected session reduced subscription calls from five to one. Replacing the selection store still moves the subscription. Refreshing both catalogs keeps the number of initial summary calls at one, even when that answer arrives last. Replacing the Remote object keeps the selected tab and discards the previous Host’s dialogs, searches and notices. In the [toast test](../tests/toast.test.js), pushing 100 messages in one batch left three timers for the three visible messages, down from 100. No timers remained after unmount and a late reply.

### Hostile input audit

A temporary probe called the exported selectors with `null`, primitives, empty arrays, sparse records and malformed workspace rows. Valid contracts already failed closed. The Host workspace snapshot was the exception: a `null` row crashed ordering, display-name lookup, navigation, the search index and the switcher's own menu/signature work. [workspace-model.js](../src/client/workspace-model.js) now filters non-object rows before those reads, and [workspace-switcher.js](../src/client/workspace-switcher.js) uses the same filter for its menu and change signature. The [switcher tests](../tests/workspace-switcher.test.js) cover selectors and a live controller update with `null`, `undefined` and id-less rows, including the absence of an `workspace:undefined` menu action.

### Recall during a scan or shutdown

The [Host tests](../tests/host-service.test.js) start two claims for one message while its initial scan is pending and recall it immediately. Only one scan starts. A binary file found in that scan survives even if a later capture reports the path absent. A failed scan can retry. Two additional tests pause file deletion during recall and Undo, unload the Host, then release the deletion and inspect the state written to a temporary directory. Recall must have saved the exact recovery bytes and Undo must have consumed its entry.

The [snapshot tests](../tests/file-snapshots.test.js) cancel during the initial capture, the pre-restore read and the first deletion. The first two leave files and snapshots alone. Once the first write attempt starts, recall finishes the plan and retains an Undo entry. These checks cover orderly unload with working storage. A process crash or a failed disk write can still interrupt persistence.

### Workspace manifest compatibility

A local check wrote version 1 manifests in both directions between this checkout and each of `5c2ec8d` and `00e05ec`. For ordinary, numeric and Unicode filenames the readers reproduced the bytes in a fresh file. After loading that copy, the checkout removed a generated file, reported an edited file and a missing file, then restored the generated file on Undo. A separate 100-seed comparison with `00e05ec` checked 10,000 documents after insertions, edits, deletions, reordering and reloads. Every document matched, including the final in-memory path order for each sequence.

The reference writer silently lost a root file named `__proto__` on save. Both newer writers keep it. Version 1 carries no writer identifier, so a missing entry after a restart cannot establish that this particular file was created during a turn. The [Host tests](../tests/host-service.test.js) verify that recall preserves it and reports it for review, including when a later tool saw the path missing. A live scan can still confirm a newly created file and remove it. The [store tests](../tests/workspace-baseline-store.test.js) also cover version 1 bytes, mutable entries, numeric order and reloads.

### Snapshot compatibility

A manual check paired this checkout with `5c2ec8d` and separately with `v4.0.7`. Each pair ran in both directions with fresh temporary files. All four readers loaded matching active messages, counters, file records and undo entries, then wrote an identical version 2 document to a second file. Recall restored the original text and binary data and removed a newly created file. After reopening the store, Undo wrote binary data, deleted a file and created an empty file. A final reload verified that the undo entry had been consumed. This replaces an earlier check that only read a checkout-written undo entry in the reference implementation. The [committed tests](../tests/file-snapshots.test.js) check disk output, recall, numeric keys, cache invalidation and partial Undo without requiring a second Git tree.

A separate manual comparison generated 120 seeded sequences of 100 state changes, including key deletion and reinsertion, binary replacement, pending reads and transitions to and from memory-only storage. Keys included numeric strings, escaped characters, Unicode and lone surrogates. All 12,000 generated documents matched the object serializer byte for byte.

The DSH Web run exercises a smaller set of actions. Other operating systems, live model routes, real third-party connector traffic, long-running sessions and all possible Host configurations remain outside these results. Tests cannot establish complete behavioral equivalence or the absence of defects.
