# Chat toolbox performance and regression checks

The reference is Git commit `5c2ec8d8c91e05b085642f32865af607f7eeaea9`. Three runs against the rebuilt checkout gave a median speedup of 26.10× across nine fixed workloads. In isolated Chromium, sidebar search dropped from 191.4 to 17.8 ms. Capturing forty files took 75.3 ms on the reference and 44.1 ms on the checkout. Handwritten runtime code shrank by 8.75% in lines and the complete JavaScript tree by 1.11%. The targets of a 100× overall speedup and 90% less code remain unmet.

Indexing session ownership once for all visible results accounted for the largest absolute saving in the browser fixture. Three earlier DSH Web interactions changed by 1.01–1.36×. The change in median typing time was 0.3 ms and varied in direction across runs. Treat that result as inconclusive.

## Reproduce the comparison

Start at the repository root with the reference commit available locally, dependencies installed from the lockfile, Git and `tar` on the path, and a Chromium browser for the optional layout check. The commands below use Windows PowerShell. The recorded machine ran Windows x64, Node v26.13.1, Edge 158.0.4370.61 and DSH 0.2.2-rc.5 on an Intel Core i5-12400F.

```powershell
npm.cmd run build
npm.cmd run benchmark -- --browser
```

The [runner](../scripts/benchmark.mjs) extracts a trusted local Git revision into a fresh temporary directory under the checkout's dependency directory. Both implementations load the same dependencies and use the same inputs. It compares return values before timing and checks the final result of every timed batch. It removes its private directory on exit. No DSH profile or model access is required. Omit `--browser` for Node alone. A positional argument selects a different local Git commit. With a clean, rebuilt checkout, `node scripts/benchmark.mjs HEAD --browser` compares two copies of the same code to check measurement noise.

To retain the raw JSON, use `node scripts/benchmark.mjs --browser` and redirect stdout to a separate file outside the checkout. The scored workloads are in `results`; `supplemental`, `snapshotCapture` and `browser` are reported alone. Each `samplesMs` pair contains the reference measurements followed by the checkout measurements. Run three separate times on an otherwise idle machine. Keep the build and dependency versions fixed.

## Fixed workloads

| One operation | Reference (ms) | Checkout (ms) | Median speedup | Range |
| --- | ---: | ---: | ---: | ---: |
| Resolve eight search rows among 1,000 sessions | 237.16 | 0.16993 | 1,395.65× | 1,346.90–1,417.14× |
| Reconcile a view with 1,000 sessions | 0.23956 | 0.13218 | 1.81× | 1.53–1.95× |
| Plan recall of the latest message in 30,000 events | 0.25973 | 0.00022292 | 1,165.12× | 1,087.09–1,191.83× |
| Plan recall halfway through the same log | 0.21872 | 0.11677 | 1.87× | 1.80–2.07× |
| Select history and count omitted messages | 2.0481 | 0.30815 | 6.65× | 5.71–7.78× |
| Merge 100 duplicate profile names | 39.258 | 0.031076 | 1,263.32× | 1,191.73–1,369.89× |
| Import 100 MCP entries | 0.12674 | 0.063401 | 2.00× | 1.89–2.41× |
| Scan 256 files | 10.500 | 2.6982 | 3.89× | 3.63–4.81× |
| Persist 20 workspace manifests and read back | 42.352 | 3.3410 | 12.68× | 12.54–13.54× |

Suite scores in run order were **26.49×, 24.68× and 26.10×**. The preceding three runs at `d28b7a3` were 23.76×, 23.95× and 23.80×. The latest fixes affect active restores and plugin unloading, which these nine operations do not exercise. Treat the difference between runs as measurement variation. Workloads have equal weight regardless of how often people use them. Latest-message recall illustrates why the absolute values matter. Skipping a long prefix saves about 0.26 ms in the planner. Forking a session, restoring files and navigating are separate operations. Earlier recalls still need to count messages and check assistant and tool activity after the target.

Each run has two warm-up rounds and nine measured rounds. The reference and checkout alternate which goes first. Each Node sample runs calls for at least 15 ms, awaits asynchronous calls and divides elapsed time by the number of calls. For each workload, divide the reference median by the checkout median. The suite score is the unweighted geometric mean of the nine ratios. The table uses the run with the middle ratio **for each row**, so the two times on a row are paired. Ranges show minimum and maximum ratios across the three runs. Compute each suite score before taking its median. Taking a mean of the displayed rows would use a different mix of runs.

The search fixture uses 20 workspaces, 1,000 sessions and eight results. The new path builds its index inside the timed call. Reconciliation starts without a previous selection. The conversation contains 5,000 turns of six events each, including mixed ASCII, CJK and emoji text. The public history call returns the exact omitted count with limits of 24 messages and 48,000 bytes. The import workloads merge 100 copies of the same name into 100 existing profiles and parse 100 standard-input/output MCP server entries. The scan uses 256 small real files on a warm filesystem. Persistence adds 20 manifests in a burst to a fresh store, waits for the last write, reads it back and checks all 20 entries. These results apply to a burst. Sequential saves separated by user actions have less opportunity for coalescing.

## Supplemental measurements

| Outside the suite score | Reference (ms) | Checkout (ms) | Median speedup | Range |
| --- | ---: | ---: | ---: | ---: |
| Assemble prompt context from 30,000 events | 1.8991 | 0.0074020 | 256.57× | 182.17–270.71× |
| Sidebar input to layout with 1,000 sessions | 191.4 | 17.8 | 10.75× | 10.26–11.29× |
| Capture forty snapshot files in one message | 75.339 | 44.113 | 1.71× | 1.59–1.77× |

The context case uses an in-memory session query over the same conversation. The current conversation only needs a bounded suffix. Including this path in the nine-case score would count the same history workload twice. The browser case loads both switchers in one browser against a synthetic 320 px sidebar. It times input dispatch, the scheduled frame, DOM updates and a layout read. The assertion requires exactly one visible result, `Session 903`. Browser launch, bundling, setup, protocol calls and rendering by the DSH shell are outside that measurement.

The snapshot case captures forty files of 12 or 13 KiB into one message and waits for the whole state document to be saved after each capture. The reference re-encoded every earlier pre-image on each save. The checkout assembles the whole document in a single join, reusing fragments when the path and original bytes at that position have stayed the same. After recall the original records keep the bytes needed for Undo, and release their encoded copies. A partial Undo discards the cache for the entire retry list and only regenerates fragments for failed paths. The atomic write still grows with the document.

A manual in-memory comparison against `d6cbf5e` isolated the writer change. Each side repeatedly serialized an unchanged store, read a character near the end and compared the whole result with `JSON.stringify(store.serialize())` after each batch. Three runs used two warm-ups and nine alternating samples of at least 20 ms per side. Across seven fixtures the median speedups ranged from 1.18× for 100 empty messages to 2.48× for 100 messages with five 4 KiB originals each. With 40 messages holding five 64 KiB originals each, the 17,485,272-character document took 17.30 → 7.30 ms (2.37×). These measurements exclude disk writes and the first encoding of a new file.

### Session action hints

The [footer check](../e2e/sidebar-footer-spacing.mjs) uses an isolated 900 × 820 Chromium viewport. On the original guard a 32 px tooltip covered 26 px of its button, and a menu with the same text was moved as well. The new guard leaves a 6 px gap and preserves the menu position. The test checks keyboard focus, a 40 px dock shift, a second matching bubble, a button replaced under the pointer, a top-edge flip and cleanup. With a hint visible, 100 unrelated chat updates caused 100 button geometry reads before and zero after.

A separate manual probe used a fixed button at (5, 680), a 32 px high bubble matched by text and a chat region. Each of 100 updates changed its text and width, then yielded one microtask. Timing stopped after reading the final width and checking the text. Both whole-body searches and button geometry reads fell from 100 to zero. With two warm-ups and nine alternating samples per version, three runs gave 5.80–9.17×, with a middle pair of 5.4 → 0.6 ms. The regular benchmark excludes this probe. It measures DOM work in a single burst without displaying each update as a separate frame.

The generated activity-bar stylesheet shrank from 165,426 to 110,475 UTF-8 bytes (−33.22%). Its delegated title selector fell from 3,572 to 1,492 characters. These numbers measure the expanded strings in memory. The code-size table counts source and bundle files separately.

## DSH Web interactions

These earlier measurements predate the latest activity-bar and snapshot changes. Each cell shows the reference and checkout medians in milliseconds, in that order. Six disposable Host instances each passed all 11 smoke checks and completed nine measured repetitions after warm-up. The isolated sidebar checks cover the subsequent UI work.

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
| Handwritten runtime | 106 → 110 | 28,346 → 25,865 | −8.75% | 1,235,248 → 1,156,127 | −6.41% |
| Generated client | 1 → 1 | 2,760 → 2,453 | −11.12% | 623,116 → 581,593 | −6.66% |
| Tests | 55 → 57 | 18,483 → 20,256 | +9.59% | 819,552 → 909,743 | +11.00% |
| Scripts | 5 → 6 | 515 → 754 | +46.41% | 19,518 → 31,538 | +61.58% |
| Browser drivers | 5 → 5 | 1,403 → 1,608 | +14.61% | 69,768 → 81,174 | +16.35% |
| **All JavaScript** | **172 → 179** | **51,507 → 50,936** | **−1.11%** | **2,767,202 → 2,760,175** | **−0.25%** |

The runtime lost 2,481 lines and the generated client 307. Regression tests, benchmark tooling and browser checks grew by 2,217 lines. The net reduction across the tree was 571 lines. A 90% reduction would leave at most 5,150 lines. The reference tests alone occupied 18,483 lines. The comparison retains the tests and their new regression cases and keeps the existing bundling policy.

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
```

| Local check | Reference | Rebuilt checkout |
| --- | ---: | ---: |
| Tests passed | 699 / 699 | 813 / 813 |
| Line coverage | 93.38% | 94.61% |
| Branch coverage | 80.12% | 82.65% |
| Function coverage | 88.82% | 89.97% |

The checkout passed syntax and lint checks, the build equality test, the three isolated browser checks and the coverage floors of 90% lines and 77% branches. The suite checks the merged Host and Remote contract, persistence failures, partial undo, concurrent operations, settings, translations and sidebar remounts.

### Recall during a scan or shutdown

The [Host tests](../tests/host-service.test.js) start two claims for one message while its initial scan is pending and recall it immediately. Only one scan starts. A binary file found in that scan survives even if a later capture reports the path absent. A failed scan can retry. Two additional tests pause file deletion during recall and Undo, unload the Host, then release the deletion and inspect the state written to a temporary directory. Recall must have saved the exact recovery bytes and Undo must have consumed its entry.

The [snapshot tests](../tests/file-snapshots.test.js) cancel during the initial capture, the pre-restore read and the first deletion. The first two leave files and snapshots alone. Once the first write attempt starts, recall finishes the plan and retains an Undo entry. These checks cover orderly unload with working storage. A process crash or a failed disk write can still interrupt persistence.

### Snapshot compatibility

A manual check paired this checkout with `5c2ec8d` and separately with `v4.0.7`. Each pair ran in both directions with fresh temporary files. All four readers loaded matching active messages, counters, file records and undo entries, then wrote an identical version 2 document to a second file. Recall restored the original text and binary data and removed a newly created file. After reopening the store, Undo wrote binary data, deleted a file and created an empty file. A final reload verified that the undo entry had been consumed. This replaces an earlier check that only read a checkout-written undo entry in the reference implementation. The [committed tests](../tests/file-snapshots.test.js) check disk output, recall, numeric keys, cache invalidation and partial Undo without requiring a second Git tree.

A separate manual comparison generated 120 seeded sequences of 100 state changes, including key deletion and reinsertion, binary replacement, pending reads and transitions to and from memory-only storage. Keys included numeric strings, escaped characters, Unicode and lone surrogates. All 12,000 generated documents matched the object serializer byte for byte.

The DSH Web run exercises a smaller set of actions. Other operating systems, live model routes, real third-party connector traffic, long-running sessions and all possible Host configurations remain outside these results. Tests cannot establish complete behavioral equivalence or the absence of defects.
