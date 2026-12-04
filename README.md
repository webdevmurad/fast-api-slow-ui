# Fast API, Slow UI — Frontend Performance Lab

An educational, open-source lab exploring why a fast API response does not
guarantee a fast user interface. All experiments load the same 5,000 orders and
use a shared measurement lifecycle.

## Run locally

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

The shared native HTML table has 40 px data rows, a 360 px scroll container,
sticky headers, fixed columns, USD formatting, and status labels. Headers and
virtual spacer rows are excluded from order-row counts. Virtualization's existing
size initialization remains part of its initial update; instrumentation does not
add forced layout reads.

The light dashboard includes accessible navigation, keyboard focus, responsive
metric cards, definition tooltips, compact measurement details, and a CSS timeline.
Comparison and How it works remain disabled. No global store, result history,
automatic comparison runs, export, backend, or deployment automation is included.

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
| Long Tasks                            | Count of qualifying observed tasks overlapping the current measurement interval               |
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
The interval is **[fetchStart, estimated render opportunity)**, or **[fetchStart,
domReady)** when the estimate is unavailable. Tasks with duration at least 50 ms
are included when they overlap this interval at all. A task crossing either boundary
contributes its **full duration**, not a clipped duration; duplicates with the same
start/duration are ignored. Totals can therefore exceed the interval length.

Entries arrive asynchronously. Finalization drains takeRecords(), leaves a bounded
100 ms delivery grace period, drains again, and disconnects. That grace is excluded
from DOM update, Time to DOM Ready and estimated render opportunity. Timers cannot
execute while the main thread is blocked, and bounded delivery cannot guarantee
receipt of every future notification. Hidden/aborted finalization returns unavailable
metrics rather than claiming zero. Unsupported observation likewise returns null;
a supported completed collection with no qualifying tasks returns three zeros.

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

## Development and verification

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
states, and timeline geometry. Mock clocks test correctness without asserting
real-time performance thresholds. Browser checks validate actual populated metrics,
row counts, snapshot stability after page/scroll changes, and Reset.

Key implementation locations:

```text
src/api/orders.ts                         HTTP body read and parse timing
src/types/order.ts                        Dataset model
src/types/performance.ts                  Shared measurement contracts
src/utils/performance.ts                  Timing math and browser API helpers
src/composables/useExperimentPerformance.ts Shared run lifecycle
src/composables/useVirtualScroll.ts        Existing virtual scrolling lifecycle
src/utils/virtual-range.ts                Fixed-height range arithmetic
src/components/performance/               Cards, tooltips, details and CSS timeline
src/components/orders/                    Table, pagination and virtual wrapper
src/experiments/                          Three rendering strategies
scripts/generate-orders.mjs               Seeded dataset generator
public/data/orders.json                   Checked-in shared data
```
