# Chat toolbox performance and regression checks

The reference is Git commit `5c2ec8d8c91e05b085642f32865af607f7eeaea9`. Measurements compare that tree with the rebuilt checkout in this change. The three DSH Web interactions changed by 1.01–1.36×. Search in an isolated Chromium sidebar dropped from 199.6 to 17.8 ms. The nine fixed workloads had a median geometric mean speedup of 24.49×, and five later re-runs stayed between 23.2× and 25.8×. A burst of forty snapshot captures fell from 61.2 to 42.9 ms. Handwritten runtime code shrank by 8.11% in lines and the complete JavaScript tree by 0.51%. The results fall short of the targets of a 100× overall speedup and 90% less code.

The largest absolute saving in the browser fixture came from indexing session ownership once for all visible results. For ordinary typing the change in median time was 0.3 ms and varied in direction across runs. Treat that result as inconclusive.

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
| Resolve eight search rows among 1,000 sessions | 227.48 | 0.16115 | 1,411.63× | 1,338.36–1,497.21× |
| Reconcile a view with 1,000 sessions | 0.17158 | 0.10763 | 1.59× | 1.56–1.63× |
| Plan recall of the latest message in 30,000 events | 0.16747 | 0.00016144 | 1,037.36× | 867.82–1,064.12× |
| Plan recall halfway through the same log | 0.17352 | 0.090711 | 1.91× | 1.45–2.25× |
| Select history and count omitted messages | 1.8258 | 0.35929 | 5.08× | 5.00–5.89× |
| Merge 100 duplicate profile names | 47.502 | 0.039119 | 1,214.32× | 880.20–1,371.27× |
| Import 100 MCP entries | 0.21299 | 0.10393 | 2.05× | 1.78–2.29× |
| Scan 256 files | 12.739 | 3.1730 | 4.01× | 3.85–5.32× |
| Persist 20 workspace manifests and read back | 40.261 | 3.1774 | 12.67× | 11.10–13.49× |

Suite scores in run order were **24.49×, 24.93× and 22.81×**. Workloads have equal weight regardless of how often people use them. Latest-message recall illustrates why the absolute values matter. Skipping a long prefix saves about 0.17 ms in the planner. Forking a session, restoring files and navigating are separate operations. Earlier recalls still need to count messages and check assistant and tool activity after the target.

Each run has two warm-up rounds and nine measured rounds. The reference and checkout alternate which goes first. Each Node sample runs calls for at least 15 ms, awaits asynchronous calls and divides elapsed time by the number of calls. For each workload, divide the reference median by the checkout median. The suite score is the unweighted geometric mean of the nine ratios. The table uses the run with the middle ratio **for each row**, so the two times on a row are paired. Ranges show minimum and maximum ratios across the three runs. Compute each suite score before taking its median. Taking a mean of the displayed rows would use a different mix of runs.

The search fixture uses 20 workspaces, 1,000 sessions and eight results. The new path builds its index inside the timed call. Reconciliation starts without a previous selection. The conversation contains 5,000 turns of six events each, including mixed ASCII, CJK and emoji text. The public history call returns the exact omitted count with limits of 24 messages and 48,000 bytes. The import workloads merge 100 copies of the same name into 100 existing profiles and parse 100 standard-input/output MCP server entries. The scan uses 256 small real files on a warm filesystem. Persistence adds 20 manifests in a burst to a fresh store, waits for the last write, reads it back and checks all 20 entries. These results apply to a burst. Sequential saves separated by user actions have less opportunity for coalescing.

## Supplemental measurements

| Outside the suite score | Reference (ms) | Checkout (ms) | Median speedup | Range |
| --- | ---: | ---: | ---: | ---: |
| Assemble prompt context from 30,000 events | 1.9990 | 0.0084434 | 236.75× | 194.75–259.18× |
| Sidebar input to layout with 1,000 sessions | 199.6 | 17.8 | 11.21× | 10.80–11.57× |
| Capture forty snapshot files in one message | 61.19 | 42.86 | 1.43× | 1.21–1.56× |

The context case uses an in-memory session query over the same conversation. The current conversation only needs a bounded suffix. Including this path in the nine-case score would count the same history workload twice. The browser case loads both switchers in one browser against a synthetic 320 px sidebar. It times input dispatch, the scheduled frame, DOM updates and a layout read. The assertion requires exactly one visible result, `Session 903`. Browser launch, bundling, setup, protocol calls and rendering by the DSH shell are outside that measurement.

The snapshot case captures forty 16 KB files into one message and saves a copy of the whole state document after each capture, because a tool must not write a file before its original is on disk. The reference re-encoded and re-serialized every earlier pre-image on each save. The checkout builds that document in one pass and reuses each unchanged fragment, keeping the output byte for byte the same. The remaining time is the atomic rewrite itself, which grows with the file. Only that row was measured after the change; the other rows exercise code it does not touch.

## DSH Web interactions

Each cell shows the reference and checkout medians in milliseconds, in that order. Six fresh Host instances each passed all 11 smoke checks and completed nine measured repetitions after warm-up.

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
| Handwritten runtime | 106 → 110 | 28,346 → 26,048 | −8.11% | 1,235,248 → 1,161,100 | −6.00% |
| Generated client | 1 → 1 | 2,760 → 2,621 | −5.04% | 623,116 → 585,718 | −6.00% |
| Tests | 55 → 57 | 18,483 → 20,283 | +9.74% | 819,552 → 905,075 | +10.44% |
| Scripts | 5 → 6 | 515 → 759 | +47.38% | 19,518 → 31,767 | +62.76% |
| Browser drivers | 5 → 5 | 1,403 → 1,534 | +9.34% | 69,768 → 76,707 | +9.95% |
| **All JavaScript** | **172 → 179** | **51,507 → 51,245** | **−0.51%** | **2,767,202 → 2,760,367** | **−0.25%** |

The runtime lost 2,298 lines and the generated client 139. Regression tests, benchmark tooling and browser checks grew by 2,175 lines. The net reduction across the tree was 262 lines. A 90% reduction would leave at most 5,150 lines. The reference tests alone occupied 18,483 lines. The comparison retains the tests and their new regression cases and keeps the existing bundling policy.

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
| Tests passed | 699 / 699 | 804 / 804 |
| Line coverage | 93.38% | 94.47% |
| Branch coverage | 80.12% | 82.39% |
| Function coverage | 88.82% | 89.66% |

The checkout passed syntax and lint checks, the build equality test, the three isolated sidebar checks and the coverage floors of 90% lines and 77% branches. A cross-version check ran the reference release from its Git tree beside this checkout: a state document written by either side was read into the other with matching records, active message and counter; a recall restored the same bytes and removed the same created file; and each side read the undo record the other wrote. That check needs both trees, so it stays manual, while the committed suite pins the same document format with a fixed fixture. The suite checks the merged Host and Remote contract, persistence failures, partial undo, concurrent operations, settings, translations and sidebar remounts. The real Web run exercises a smaller set of actions. Other operating systems, live model routes, real third-party connector traffic, long-running sessions and all possible Host configurations remain outside these results. Tests cannot establish complete behavioral equivalence or the absence of defects.
