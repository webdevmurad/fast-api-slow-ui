# Fast API, Slow UI — Frontend Performance Lab

[Русский](README.ru.md) · [Live demo](https://webdevmurad.github.io/fast-api-slow-ui/) · [Performance research](docs/research/README.md)

[![CI](https://github.com/webdevmurad/fast-api-slow-ui/actions/workflows/ci-pages.yml/badge.svg?branch=dev)](https://github.com/webdevmurad/fast-api-slow-ui/actions/workflows/ci-pages.yml)
[![Package version](https://img.shields.io/github/package-json/v/webdevmurad/fast-api-slow-ui/dev)](package.json)
[![Vue 3 and TypeScript](https://img.shields.io/badge/Vue%203-TypeScript-35495e)](#technology-stack-and-verification)

**A fast API response does not guarantee a fast user interface.** This lab
compares Baseline, client-side Pagination and Virtualization on the same 5,000
orders. It measures the work between fetching the data and preparing the initial DOM.

## Languages

The entire interface and educational guide are available in English and Russian.
Use **EN / RU** beside GitHub in the header. English is the default and fallback;
browser-language detection and locale route prefixes are intentionally absent.
The validated preference is saved as `fast-api-slow-ui:locale` in localStorage.
Blocked storage falls back safely; results are never stored there. The document's
`lang` follows the selected locale without reloading or navigating.

Localization uses **vue-i18n 11.4.25**, one Composition API instance (`legacy: false`),
typed `en`/`ru` resources and five domains under `src/i18n/locales/<locale>`:
`common`, `experiments`, `performance`, `comparison`, `education`. Both languages
are eagerly bundled. Message compilation and reusable en-US/ru-RU Intl formatters
are prepared at startup, outside measured intervals. The shared OrdersTable uses
an eager status-label map and cached USD formatters; it does not call `t()` for
each row's status. Customer/product names, raw statuses, amounts and dataset bytes
are unchanged. USD is formatted without conversion; data rows remain 40 px high.

Language switching is blocked during an experiment and the whole benchmark series,
including preparation, frame estimates and observer collection. Each run and saved
condition records its measurement locale. Changing language after completion only
reformats the presentation; it never reruns a request, rounds stored values or
rewrites the recorded locale. Comparing latest results from different measurement
locales shows a limited-comparability warning. Keep the **same measurement locale**
when comparing strategies: translated text and numeric formatting can affect layout
and rendering cost. Earlier measurements belong to the previous application version.

Errors/cancellation use typed message codes, translated at presentation time;
unexpected runtime errors remain available through diagnostic refs. Routes and
the AUD-01 v2 boundaries are unchanged. See [localization validation](docs/audit/localization-validation.md).

## Overview

The lab separates response body reading, JSON parsing and initial DOM updates.
Frame callbacks and Long Tasks show how browser scheduling relates to that work.

The [final technical audit](docs/audit/final-release-audit.md), its
[follow-up validation](docs/audit/final-findings-validation.md) and the
[performance research](docs/research/README.md) are complete. Publishing v1.0.0
requires the owner's approval.

## Live demo

[Open the existing published demo](https://webdevmurad.github.io/fast-api-slow-ui/).
The public demo may differ from current `dev`. Check the latest successful
Pages deployment in Actions for its source revision.

![Comparison page with manual smoke-test results for Baseline, Pagination and Virtualization](docs/release/screenshots/comparison.jpg)

The screenshot shows three manual smoke-test runs. The research series is
summarized under [Benchmark results](#benchmark-results).

## Features

- Explicit manual runs, cancellation, Reset and retry for all three strategies.
- Separate request/body, JSON parsing, DOM update and Time to DOM Ready measurements.
- Bounded approximate frame estimation and feature-detected Long Tasks observation.
- Named User Timing marks/measures and a timestamp-based performance timeline.
- In-memory latest-result comparison and a sequential automated benchmark.
- Median/Min–Max/availability, operation-specific relative values and CSS bar charts.
- An English/Russian educational guide with diagrams, definitions and a DevTools workflow.

## Benchmark results

The study used revision `336fb1b7776aa427c1b5be45e63ee85bfbd4e0df` in Chromium.
Three series completed 54 runs, including 45 measured runs. Timing ranges below
span the three **series medians**.

| Metric            |       Baseline |   Pagination | Virtualization |
| ----------------- | -------------: | -----------: | -------------: |
| Received records  |          5,000 |        5,000 |          5,000 |
| Initial DOM rows  |          5,000 |           30 |             13 |
| Network Duration  |   28.3–28.8 ms | 26.0–38.0 ms |   27.8–40.8 ms |
| DOM Update        | 336.9–379.8 ms |   2.9–4.7 ms |     5.6–8.6 ms |
| Time to DOM Ready | 375.2–411.9 ms | 34.8–54.3 ms |   38.9–62.3 ms |

Pagination and Virtualization reduced initial DOM work on the same dataset.
Pagination had a lower median DOM Update than Virtualization in all three series.
A separate profiling study found synchronous geometry reads in Virtualization's
initial update. DOM Ready can precede Layout and Paint. See the [research index](docs/research/README.md)
for the benchmark data, profiling evidence and environment limits.

The v1.0.0 automated benchmark lays out the measurement tables offscreen.
The browser can skip painting them, so use the research revision to reproduce the
published setup and the manual experiments to profile visible tables.

## Getting started

Requirements: Node.js `^22.18.0 || >=24.12.0` and pnpm 9.7.1 (pinned in
`packageManager`).

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the URL printed by Vite, normally
`http://localhost:5173/fast-api-slow-ui/`. For browser performance investigations,
use the production build:

```sh
pnpm build
pnpm preview
```

The Vite base is `/fast-api-slow-ui/`; Vue Router uses hash history and redirects
the root to `/baseline`. The HTTP loader respects `import.meta.env.BASE_URL`.

## Rendering experiments

Each route fetches only after **Run experiment**. Run is disabled while loading;
**Reset** can cancel the run. Network, body-read, HTTP, and JSON errors allow retry.
All experiments retain their original rendering algorithms:

- **Baseline** (`/baseline`): a normal reactive array and keyed `v-for` create all
  5,000 order rows in one update.
- **Pagination** (`/pagination`): one full request; a computed slice displays
  30 records per page. Pages 1–166 have 30 rows, page 167 has 20. Page changes
  make no HTTP requests and reset vertical table scrolling.
- **Virtualization** (`/virtualization`): one full request; a custom fixed-height
  range calculation renders visible rows plus five overscan rows on either side.
  Two aria-hidden spacer rows preserve total height. ResizeObserver tracks the
  container/header; scrolling reads scrollTop and updates only the small slice.
  Variable-height rows are outside this implementation's scope.

| Characteristic                           | Baseline  | Pagination        | Virtualization            |
| ---------------------------------------- | --------- | ----------------- | ------------------------- |
| Received records / requests per run      | 5,000 / 1 | 5,000 / 1         | 5,000 / 1                 |
| Stored array                             | Complete  | Complete          | Complete                  |
| Rendered data rows                       | 5,000     | Up to 30          | Dynamic window + overscan |
| Continuous scrolling through all records | Yes       | No; page controls | Yes                       |
| Additional requests during navigation    | No        | No                | No                        |

The shared native HTML table has 40 px data rows, a 360 px scroll container,
sticky headers, fixed columns, USD formatting, and status labels. Headers and
virtual spacer rows are excluded from order-row counts. Virtualization's existing
size initialization remains part of its initial update; instrumentation does not
add forced layout reads.

The light dashboard includes accessible navigation, keyboard focus, responsive
metric cards, definition tooltips, compact measurement details, and a CSS timeline.
Comparison is available at `/comparison`; the educational guide is at `/how-it-works`.
No Pinia, persistent result history, export or backend is included. CI/Pages
automation is prepared below, with publication blocked until audit clearance.

## How it works guide

The bilingual guide at `/how-it-works` explains the response-to-pixels path, Vue
reactivity and DOM patching, the three actual rendering strategies, all eleven
comparison metrics, benchmark methodology, a practical Chrome DevTools workflow,
limitations, and official further reading. CSS diagrams, source extracts, and a
strategy table describe the current implementation rather than hypothetical
optimizations. The illustrative 100/1,500 ms timeline is explicitly hypothetical,
not a recorded result or a graph to scale.

The responsive table of contents uses native buttons to scroll to and focus
headings without changing the Vue Router hash. Code/table overflow stays inside
keyboard-focusable regions. The page loads lazily and starts no measurements or
experiment data requests; experiment algorithms, instrumentation and benchmark modes are unchanged.
Official Vue, MDN, web.dev and Chrome reference links were checked during this
implementation. No profiling results or fabricated DevTools screenshots are added.

## Comparison: latest results and benchmark

**Latest results** compares the last successful manual run of each strategy.
Snapshots and their recorded conditions survive route navigation in module-level
reactive memory (`useExperimentResults`). Reset clears an experiment's local UI,
not its saved comparison result. Failed and cancelled attempts do not replace a
successful snapshot. **Clear results** removes both latest results and the last
completed benchmark. Reloading loses all saved results; no browser storage or
order arrays are kept in the results store.

Missing experiments show **Not measured**, unavailable fields show **N/A**, and
measured zero stays **0**. Known differences in viewport, container dimensions,
record count, row height, app version or browser produce a limited-comparability
warning. A single manual run is not a statistically robust result. Links in the
strategy cards open the real experiment routes.

**Run benchmark** switches to the Benchmark tab and executes 18 runs sequentially:

| Phase             | Order                                  |
| ----------------- | -------------------------------------- |
| Warmup (excluded) | Baseline → Pagination → Virtualization |
| Round 1           | Baseline → Pagination → Virtualization |
| Round 2           | Pagination → Virtualization → Baseline |
| Round 3           | Virtualization → Baseline → Pagination |
| Round 4           | Baseline → Pagination → Virtualization |
| Round 5           | Pagination → Virtualization → Baseline |

Each strategy gets one warmup and five measured runs. No runs execute in parallel.
`useBenchmark` mounts one existing experiment view at a time through its exposed
run/reset/container interface. These are the same BaselineView, PaginationView,
VirtualizationView, OrdersTable and VirtualizedOrdersTable components used manually,
with the same measurement lifecycle, data, formatting, row styles, 360 px container
height and responsive table-column width. Benchmark mode suppresses local controls,
metric cards and timeline; it does not replace the rendering implementation.

The Comparison page shows progress without scrolling to the measurement table.
The table is laid out at the panel width in a hidden area outside the page flow.
The browser can skip painting that area, so benchmark results reflect this setup.
Use a manual experiment to profile a visible table. Before each measurement the
runner settles through a bounded frame opportunity outside timing intervals, then
starts the existing run lifecycle. On completion of each
run, its metric collection has finalized; the runner disconnects its size observer,
resets/unmounts the view, awaits the DOM removal, and provides another bounded
frame opportunity before continuing. No forced garbage collection or demonstration
delays are used. Cancellation aborts active transport and frame work, resets the
experiment, disconnects observers, and releases resize/visibility listeners.
Navigation cancels the series. Synchronous JavaScript already executing cannot be
interrupted.

Only a completely successful series replaces the saved benchmark. Errors, a
dataset size other than 5,000, cancellation, hidden tabs, or changed viewport/table
dimensions stop the series. A previous complete series remains available and is
explicitly labelled when a new attempt is running or incomplete. Clear results is
disabled while running. The UI distinguishes idle, running, completed, cancelled,
and error states and reports the active strategy, round, and completed count.

### Statistics and relative comparisons

For every displayed metric, `statistics` filters unavailable/non-finite values,
sorts a copy, and computes median, minimum, maximum and available count. An odd
sample uses its middle value; an even sample averages the two middle values. Raw
precision is preserved until display. Null is never replaced with zero; warmups
are excluded and no outliers are discarded. Availability is shown as e.g. **4/5**.
All-null metrics remain N/A. Time to DOM Ready uses its own directly measured
samples, never a sum of per-stage medians.

The median reduces sensitivity to a single unusually high/low observation, but
five runs do **not** establish statistical significance. Min–Max exposes the
observed spread rather than claiming confidence bounds.

The frame estimate has a 250 ms waiting deadline after DOM ready. Available values
can therefore be a load-dependent subset, not a random sample. Do not interpret
partial-availability frame medians as medians of every run. Partial series are
explicitly labelled; relative frame comparisons require five available estimates
in both series. Long Task windows are independent of frame availability in v2.

For each timing metric, Baseline is the reference:

```text
Reduction (%) = (baseline − optimized) / baseline × 100
Speedup ratio = baseline / optimized
```

Benchmark comparisons use the corresponding medians. Missing values or a zero
baseline produce unavailable comparisons; a zero optimized value permits a
100% reduction but no speedup division. Negative reductions and ratios below 1
remain visible when another strategy is slower. These statements concern the
named operation only, not overall application speed. Rendered data-row counts
have a separate graph and are not treated as elapsed time or as all DOM elements.

CSS horizontal bar charts show DOM update, Time to DOM Ready, and rendered rows.
Each chart has a shared linear scale from zero and visible numerical labels,
including for zero/very short bars. The detailed table shows all eleven requested
metrics with definitions; benchmark cells include median, Min–Max and availability.
Text labels accompany strategy colors; the table scrolls horizontally on mobile.

### Measurement conditions and limits

Before a series starts, the first mounted table records date/time, viewport,
actual table container width/height, 5,000 records, no-store policy, 40 px rows,
one warmup and five measured runs per strategy. Browser user agent is recorded;
optional `VITE_APP_VERSION` supplies the application version, otherwise it is
shown as unavailable. Container geometry is read before measurement. A
[ResizeObserver](https://developer.mozilla.org/en-US/docs/Web/API/ResizeObserver)
monitors its wrapper during each run and supplies a fresh size before its result
is accepted. Window resizing and
[visibility changes](https://developer.mozilla.org/en-US/docs/Web/API/Document/visibilitychange_event)
also cancel the series. ResizeObserver support is required for Benchmark.
Manual conditions are captured outside the measured interval as well.

Use the **production build** for final investigation and keep dimensions and
foreground visibility fixed. Alternating strategy order reduces systematic order
bias but does not make samples independent. JIT, garbage collection, browser and
hardware differences, network/server state, connection reuse, system background
load and DevTools/automation overhead can affect every result. The application
cannot detect all profiling settings, throttling or environmental differences.
No-store is not a cold-network guarantee. Benchmark reuses the metric definitions
and limitations below; DOM completion still does not establish paint completion.
No benchmark results are hardcoded or claimed from jsdom tests.

## Measurement architecture and sequence

`src/api/orders.ts` records request/body/parse timestamps. Pure helpers in
`src/utils/performance.ts` compute durations, match resources, collect Long Tasks,
and manage the bounded frame estimate and User Timing entries.
`src/composables/useExperimentPerformance.ts` owns the shared lifecycle;
`src/types/performance.ts` defines the result contract. Each view provides only
clear/apply/count callbacks and, for virtualization, initial-DOM readiness.

Every run follows the same sequence:

1. Cancel previous work, clear records/results/errors, reset pagination or virtual
   state, and enter loading. Await Vue nextTick to remove the previous table.
2. Start a supported Long Tasks observer, create a unique runId, and record
   experiment start. No previous-DOM removal enters the measured request interval.
3. Record fetch start immediately before native fetch. Check response.ok and await
   response.text(). Record body ready, then measure synchronous JSON.parse with
   performance.now() immediately before and after the parse.
4. Record DOM update start immediately before assigning the parsed records. Await
   nextTick and virtual-window readiness, then record DOM ready and the initial
   order-row count.
5. Await two requestAnimationFrame callbacks for an approximate render opportunity.
   Hidden documents, cancellation, unavailable callbacks, or a 250 ms deadline
   after DOM ready produce null. Both callback timestamps and a timeout guard the
   deadline, including when a busy main thread delays timer delivery.
6. Finalize Long Tasks separately, match this request's Resource Timing entry, and
   publish one result snapshot. Intermediate timestamps/entries stay outside Vue
   reactive state. Numerical values retain raw precision; milliseconds are rounded
   to two decimal places only for display.

The DOM interval includes application state assignment, Vue scheduling/patching,
and initial virtual-window preparation. It is not exact Vue renderer CPU time.
[Vue nextTick](https://vuejs.org/api/general.html#nexttick) establishes completion
of the relevant DOM patch, not completion of browser painting. Existing shell
loading/count updates may also participate in that patch.

## Metrics and boundaries

All durations are milliseconds on the performance.now() time origin. Timestamp
identifies the run's wall-clock start; runId distinguishes successive runs.

| Metric                                | Definition                                                                                    |
| ------------------------------------- | --------------------------------------------------------------------------------------------- |
| Network                               | Matched PerformanceResourceTiming.duration; not backend processing time                       |
| Fetch & Body Read                     | bodyReady − fetchStart, including fetch, scheduling and response.text(), excluding JSON.parse |
| JSON parsing                          | jsonParsed − jsonParsingStart, enclosing only synchronous JSON.parse                          |
| DOM update                            | domReady − domUpdateStart, from state assignment through initial DOM readiness                |
| Time to DOM Ready                     | domReady − fetchStart, including gaps between stages                                          |
| Estimated render opportunity          | Second requestAnimationFrame callback time − fetchStart; explicitly approximate, nullable     |
| Received records                      | Length of the complete parsed array from this request                                         |
| Rendered rows / Initial rendered rows | Saved count at initial DOM ready, unaffected by later pagination/scrolling                    |
| Current rendered rows                 | Live count after page or virtual-range changes                                                |
| Long Tasks                            | Count of tasks starting in [fetchStart, domReady), independently of rAF                       |
| Total Long Task duration              | Sum of full durations of those tasks, not Total Blocking Time                                 |
| Longest task                          | Maximum full duration of those tasks                                                          |
| Transfer size                         | Resource Timing transferSize, in bytes, including response headers                            |
| Encoded body size                     | Resource Timing encodedBodySize, before content decoding                                      |
| Decoded body size                     | Resource Timing decodedBodySize, after content decoding                                       |

Before a completed result, metric cards show **Not measured**. An unavailable
field in a completed result shows **N/A**; an actual measured zero stays **0**.
Current rows is a live structural count and starts at zero. Failed/cancelled runs
never publish a completed result. Reset clears results and live rows.

The timeline positions Fetch & Body Read, JSON parsing, and DOM update using their
actual timestamps on one axis from experiment start to DOM ready. It preserves
inter-stage gaps. Network overlaps Fetch & Body Read and is not added as another
sequential stage. There are no fabricated Style/Layout/Paint/Composite segments.

### HTTP and Resource Timing

The shared loader uses native fetch with `cache: 'no-store'`, an optional
AbortSignal, response.ok validation, response.text(), and explicit JSON.parse.
It neither transforms the array nor adds application caching or artificial delays.
The optional timing callback receives timestamps only after parsing, keeping its
work outside the parsing interval. All routes use this same path rather than
importing JSON or calling response.json().

No-store requests do not create a fully cold environment. DNS caches, reused
connections, TLS sessions, server/CDN caching and browser implementation can affect
results. Keep browser version, CPU/network throttling, viewport, DevTools state,
and foreground visibility consistent when investigating runs. Avoid treating one
sample as a reproducible comparative benchmark.

Resource matching requires the exact absolute request URL, initiatorType fetch,
startTime within the current fetch/body interval, and responseEnd within that
interval. Exactly one candidate is required; missing or ambiguous entries return
null rather than selecting a stale/latest request. Matching occurs after collection
finalization to allow entry delivery. The result retains startTime, responseStart,
responseEnd, duration, and all three size fields.

[Resource Timing](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceResourceTiming)
can be absent because of buffering, API support, or browser restrictions. Cross-origin
resources can restrict detailed timings/sizes without appropriate server headers.
A recorded zero size is retained and cannot alone prove a cache hit. The application
does not clear the global resource buffer or change its size, so after many requests
a missing entry is legitimately N/A. Timer precision restrictions also apply.

### Long Tasks and observer finalization

PerformanceObserver is enabled only when supportedEntryTypes includes longtask.
Observation begins before the measured interval, without buffered historical entries.
Methodology v2 always uses **[fetchStart, domReady)** for all three strategies.
Tasks with duration at least 50 ms qualify only if their start is inside this
half-open interval. A task starting before fetchStart is excluded even if it
overlaps the interval. A qualifying task ending after DOM Ready contributes its
**full duration**, without clipping. Starts at/after DOM Ready are excluded.
Duplicates with the same start/duration are ignored. Totals can exceed the interval
length and do not represent exact blocking time within it or all work before paint.

Entries arrive asynchronously. Finalization drains takeRecords(), leaves a bounded
100 ms delivery grace period, drains again, and disconnects. That grace is excluded
from DOM update, Time to DOM Ready and estimated render opportunity. Timers cannot
execute while the main thread is blocked, and bounded delivery cannot guarantee
receipt of every future notification. Hidden/aborted finalization returns unavailable
metrics rather than claiming zero, even if visibility was lost before finalization
and later restored. Failed queue reads also return null. Results record methodology
version, boundaries, inclusion/duration/delivery policy and collection status
(`collected`, `unsupported`, `incomplete`). A supported, uninterrupted bounded
collection with no qualifying tasks returns three zeros; `collected` is not a
guarantee that the browser will never deliver another entry later.

Relative Long Task durations require matching supported v2 methodology and
collected, finite measurements throughout both compared samples. Legacy/mixed or
unavailable measurements show N/A without altering raw values. See the
[measurement policy](docs/measurement-methodology.md) for precise rules.

Manual runs monitor dimensions using resize events and ResizeObserver. At DOM Ready
the run requests a fresh size sample without reading layout synchronously. A resize
reported before confirmation cancels the run, including changes delivered just
after DOM Ready. Unavailable or failed monitoring also rejects the run. A resize
after confirmation leaves saved results intact.

Long Tasks can include unrelated page/browser work and are not exclusively Vue
work. Their full durations are not Total Blocking Time. See the official
[Long Tasks API](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceLongTaskTiming)
and [takeRecords](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceObserver/takeRecords)
documentation.

### Frame estimate and cleanup

Double requestAnimationFrame estimates an opportunity for visual updating; it does
not guarantee that particular pixels reached the display. A busy main thread or
background throttling can make it unavailable. The 250 ms deadline bounds waiting
policy, not synchronous main-thread execution. Read the
[requestAnimationFrame documentation](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame)
for browser callback scheduling behavior.

Reset and route unmount abort the active request, disconnect the observer, cancel
scheduled frames, clear delivery/deadline timers, and remove temporary visibility
and abort listeners. Identity checks reject late responses, errors, and callbacks.
AbortController cannot interrupt synchronous JSON parsing or a Vue patch already
executing on the main thread. Reruns clear previous DOM before starting independent
measurements; later pagination/scrolling changes only the live count.

## Investigate a run in Chrome DevTools

1. Serve the production build and open a route. Keep the document foregrounded.
2. Open Chrome DevTools **Performance**, start recording, click **Run experiment**,
   wait for completion, and stop recording.
3. Inspect the Timings/User Timing track for names such as
   `baseline:<runId>:fetch-start`, `body-ready`, `json-parsed`, `dom-update-start`,
   `dom-ready`, and `estimated-render-opportunity` when available. Run IDs are
   shown in Measurement details. Experiment start is also marked.
4. Inspect measures for fetch-and-read, json-parsing, dom-update, time-to-dom-ready,
   and the optional estimated-render-opportunity. Marks use captured timestamps;
   registering them later does not shift their recorded boundaries.
5. Inspect the Main thread and rendering tracks manually to distinguish **Style,
   Layout, Paint, and Composite**. These require additional DevTools investigation;
   the dashboard does not infer their durations from nextTick or frame callbacks.

Only this lab's last 20 runs of named marks/measures are retained. Cleanup targets
exact owned names, never all application entries. Current entries remain available
for inspection. No result history is persisted. See
[Chrome Performance tooling](https://developer.chrome.com/docs/devtools/performance/extension)
for User Timing and custom tracks. DevTools and automation themselves add overhead;
unit-test mock timestamps and jsdom execution times are never browser benchmarks.

## Shared deterministic data

`public/data/orders.json` is the checked-in source for every experiment. It contains
5,000 synthetic orders matching `src/types/order.ts`:

| Field    | Type                             | Meaning                                                       |
| -------- | -------------------------------- | ------------------------------------------------------------- |
| id       | number                           | Unique sequential ID, 1001–6000                               |
| customer | string                           | English first and last name from fixed lists                  |
| product  | string                           | Product from a fixed catalog                                  |
| amount   | number                           | Positive amount, generated in integer cents ($1.00–$1,000.00) |
| status   | completed, pending, or cancelled | Order status                                                  |

```sh
pnpm generate:data
```

The dependency-free Node script uses a 32-bit linear congruential generator with
seed `0x5eed1234`, fixed catalogs and record count. It emits two-space-indented
UTF-8 JSON with LF line endings, preserved by .gitattributes. Repeated generation
produces identical bytes. IDs are independent of randomness; names can repeat.
JSON numbers can omit trailing fractional zeros. Generation is never automatic
at application startup. Tests validate every record and byte-for-byte regeneration;
the loader trusts this tested model rather than performing runtime schema checks.

Static JSON keeps the input identical and avoids a separate backend implementation.
It supports research into **client performance**, not backend performance or
throughput, and does not simulate production API behavior.

## Limitations

This lab primarily studies initial dataset rendering. Static JSON is not a backend
performance test. All strategies download/store the full array. Fixed-height
virtualization does not establish a general scrolling or memory advantage. The lab
does not separately measure Style, Layout, Paint, Rasterization or Composite, nor
the exact arrival of pixels on a display. API support, timer precision, observer
delivery, JIT, GC, network reuse, background load and profiling overhead limit
reproducibility. The same row-count reduction need not produce a proportional
reduction in total interface latency. Findings in a demonstration do not establish
universal superiority for production applications.

## CI and GitHub Pages

The verified repository default branch is **dev**. `.github/workflows/ci-pages.yml`
runs on pushes and pull requests to dev, with manual dispatch available. The verify
job checks out code, installs pnpm from `packageManager` (9.7.1), sets up Node.js
22.22.3 and a pnpm store cache keyed by `pnpm-lock.yaml`, then runs exactly one
frozen-lockfile installation followed by typecheck, ESLint, Prettier, tests and a
production build. Build also runs its existing typecheck. The workflow supplies
`VITE_APP_VERSION` as the package version followed by `+sha.<GitHub SHA>`.

Actions are pinned to full commit SHAs of stable vendor releases verified on
December 4, 2026: checkout 7.0.1, setup-node 7.2.0, pnpm/action-setup 6.1.1,
configure-pages 6.0.0, upload-pages-artifact 5.0.0, deploy-pages 5.0.1. These Actions
run on current GitHub-hosted Ubuntu runners; their internal Node runtime is
separate from the project's configured Node version. No third-party deployment
package or repository-write permission is used.

### Release gate

`.github/release-readiness.json` keeps publication disabled (`ready: false`).
The audit and follow-up validation are linked in the [release report](docs/release/v1.0.0-release-report.md).
Release approval is pending.
`scripts/check-release-readiness.mjs` exposes that status to the workflow; malformed
or inconsistent records fail closed. While blocked, CI still verifies the project,
and ordinary push/PR runs upload no Pages artifact and skip deployment. Passing CI
does **not** alone establish measurement validity. The gate is a reviewed release
record, not an automatic proof that measurement methodology is valid.

After the owner approves publication, update the readiness record to `ready: true`
with an empty blocker list. PRs and manual
dispatches from feature branches cannot publish. Only a successful push/manual
run on `refs/heads/dev`, with a clear gate, uploads **dist only** using the official
Pages artifact action. The deploy job depends on verification and uses official
configure-pages/deploy-pages with `pages: write`, `id-token: write` and the
`github-pages` environment. CI otherwise has only `contents: read`. Concurrency
keeps dev workflows ordered and serializes Pages deployment jobs.

An owner-requested demo update can use `workflow_dispatch` (**Run workflow**) on
**dev** with `publish_demo: true`, without changing `ready: false`. It still requires successful
checks and an empty blocker list. This single dispatch publishes the demonstration.
The input defaults to false and cannot authorize publication from a feature branch
or pull request. Ordinary future pushes remain gated while release review is pending.

### Actions deployment setup

1. Review the [release report](docs/release/v1.0.0-release-report.md) and obtain
   owner approval before changing the release gate.
2. Push the approved preparation changes through the normal PR process to dev.
3. In repository **Settings → Pages → Build and deployment → Source**, select
   **GitHub Actions**. The previous publication mechanism was legacy
   `gh-pages`/root; Actions deployment uses the checked build artifact instead.
4. Ensure Actions is enabled, vendor actions are allowed, and the `github-pages`
   environment permits dev. Review any existing environment protection rules;
   satisfy required approvals rather than removing them. No personal token is
   required in the workflow.
5. After readiness is clear, push the approved change to dev or run **CI and GitHub
   Pages** manually with **dev** selected. Check the verify, artifact upload and
   deployment outcomes. The environment link is the deployment's authoritative URL.
6. Smoke-test all hash routes, JS/CSS/local fonts, `data/orders.json`, favicon,
   manual runs/Reset, Benchmark/Cancel and the guide at the published base path.
   Inspect console/network for 404s before declaring the new release successful.

Production configuration stays at Vite base `/fast-api-slow-ui/` and Router hash
history. JSON loads via BASE_URL; HTML favicon uses the same base. No guessed
canonical or Open Graph URL is configured. A reachable demo alone does not identify
its source revision; verify the successful deployment run and commit in Actions.

See [Vite's Pages guide](https://vite.dev/guide/static-deploy.html#github-pages) and
[GitHub's custom workflow documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

## Technology stack and verification

Stack: Vue 3, TypeScript, Vite, Vue Router, Tailwind CSS 4, shadcn-vue/Reka UI,
Lucide Vue Next, Vitest, ESLint, Prettier, and pnpm. Inter is bundled locally.
shadcn-vue supports the shell/controls; order cells use plain HTML/CSS. No new
measurement or charting dependencies are required.

| Command                         | Purpose                                          |
| ------------------------------- | ------------------------------------------------ |
| pnpm dev                        | Development server                               |
| pnpm build                      | Typecheck and production build                   |
| pnpm preview                    | Serve production build                           |
| pnpm generate:data              | Explicit dataset regeneration                    |
| pnpm typecheck                  | Application, test, and configuration type checks |
| pnpm lint / pnpm lint:fix       | ESLint check / fixes                             |
| pnpm format / pnpm format:check | Prettier formatting / check                      |
| pnpm test / pnpm test:run       | Vitest watch / single run                        |

The tests cover data generation, Fetch errors/JSON/abort/timestamps, all rendering
lifecycles, stale work, virtual-range arithmetic, resource matching, interval
arithmetic, observer support/delivery/filtering, frame deadlines/cleanup, metric
states, timeline geometry, result snapshots across routes, comparison states,
median/range/relative calculations, sequential benchmark ordering, warmup
exclusion, cancellation, condition changes, and cleanup. Mock clocks test correctness without asserting
real-time performance thresholds. Browser checks validate actual populated metrics,
row counts, snapshot stability after page/scroll changes, and Reset.

Key implementation locations:

```text
src/api/orders.ts                         HTTP body read and parse timing
src/types/order.ts                        Dataset model
src/types/performance.ts                  Shared measurement contracts
src/types/benchmark.ts                    Conditions, snapshots and runner contract
src/utils/performance.ts                  Timing math and browser API helpers
src/utils/statistics.ts                   Pure statistics and relative arithmetic
src/composables/useExperimentPerformance.ts Shared run lifecycle
src/composables/useExperimentResults.ts    In-memory independent result snapshots
src/composables/useBenchmark.ts            Sequential series and condition guards
src/comparison/                           Comparison route and metric definitions
src/components/comparison/                Charts, result table and conditions
src/pages/HowItWorksPage.vue               Educational guide route
src/components/education/                 Article sections, navigation, diagrams and references
src/composables/useVirtualScroll.ts        Existing virtual scrolling lifecycle
src/utils/virtual-range.ts                Fixed-height range arithmetic
src/components/performance/               Cards, tooltips, details and CSS timeline
src/components/orders/                    Table, pagination and virtual wrapper
src/experiments/                          Three rendering strategies
scripts/generate-orders.mjs               Seeded dataset generator
public/data/orders.json                   Checked-in shared data
.github/workflows/                        CI and gated Pages publication
.github/release-readiness.json            Explicit unresolved-release blocker record
docs/audit/                              Technical audit and preliminary verification evidence
```

## Further reading

- [Vue: Reactivity in Depth](https://vuejs.org/guide/extras/reactivity-in-depth.html),
  [Rendering Mechanism](https://vuejs.org/guide/extras/rendering-mechanism.html),
  [Performance](https://vuejs.org/guide/best-practices/performance.html).
- [MDN: Performance APIs](https://developer.mozilla.org/en-US/docs/Web/API/Performance_API),
  [Resource Timing](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceResourceTiming),
  [PerformanceObserver](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceObserver).
- [web.dev: Rendering performance](https://web.dev/articles/rendering-performance),
  [Optimize long tasks](https://web.dev/articles/optimize-long-tasks/).
- [Chrome DevTools: Performance reference](https://developer.chrome.com/docs/devtools/performance/reference/).

## License

Project licensing awaits the owner's decision. MIT would allow use, modification
and redistribution with the license and copyright notices preserved. It also
disclaims warranty and liability. [MIT license terms](https://choosealicense.com/licenses/mit/)

The production build includes bundled dependency notices in
`third-party-licenses.txt` and CSS and UI component notices under `notices/`.
