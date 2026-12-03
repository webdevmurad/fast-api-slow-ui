# Fast API, Slow UI — Frontend Performance Lab

An educational, open-source frontend performance lab exploring why a fast API
response does not guarantee a fast user interface.

## Experiments

- **Baseline (implemented):** render 5,000 records using a standard Vue `v-for` loop.
- **Pagination (implemented):** display the same dataset with client-side pagination, 30 records per page.
- **Virtualization (implemented):** use a custom fixed-height virtual scroller with five overscan rows on either side.

The project contains a shared responsive dashboard, a deterministic dataset, and
all three rendering experiments.
Network, JSON parsing, DOM update, and the timeline remain unmeasured.

## Baseline experiment

Open `/baseline` and click **Run experiment** to load the shared JSON through
`fetchOrders`. No data is fetched on route entry. `BaselineView` owns a normal
`ref<Order[]>([])`, an `idle` / `loading` / `success` / `error` state, and the active
`AbortController`. Errors are displayed in English and Run experiment allows retrying.

Each run clears the old records, waits for `nextTick` to remove the previous results
table, and makes a fresh request. The complete response is assigned at once and
rendered with `v-for` and `:key="order.id"`. The loaded table is a new component
instance on every run. No custom caching, pagination, virtualization, batching,
or skipped row rendering is used.

`OrdersTable` is the shared native HTML table for future experiments. It contains
the five column headers, fixed column widths, USD formatting, and status labels.
Every order occupies one 40 px row inside a 360 px scroll container, with sticky
headers and horizontal scrolling when needed. Cells use plain HTML and CSS. A
single module-level `Intl.NumberFormat` instance is shared by table instances.

Run experiment is disabled during loading; Reset remains available to cancel the
request. Reset clears records, errors, row count, and scroll position by returning
to the idle table. Unmounting cancels any in-flight request. Controller identity
checks prevent late responses or errors from changing state after Reset or route
navigation, even if a transport ignores cancellation.

Rendered rows is populated after Vue's DOM update and matches the number of order
rows, excluding headers and empty states. `nextTick` is used for DOM sequencing;
it is not a measurement of paint or user-visible rendering time. AbortController
cannot interrupt synchronous Vue rendering already executing on the main thread.

Tests cover state transitions, retry, fresh nodes on rerun, cancellation, stale
responses, and the complete 5,000-record dataset. The browser check confirmed
5,000 body rows, 25,000 cells, 40 px sampled row heights, a sticky header, and no
growth in page height after loading. Mobile checks at 390 px found no page-wide
horizontal overflow. jsdom test durations are not browser performance results.

## Client-side pagination experiment

Open `/pagination` and click **Run experiment**. The full dataset is loaded through
one call to the same `fetchOrders` function used by Baseline. The complete array
stays in a normal reactive `ref<Order[]>`; page changes do not make HTTP requests.

The fixed page size is 30. A `ref` holds the current page; `computed` values provide
the page count, start/end indices, and `orders.slice(startIndex, endIndex)` passed
to the existing `OrdersTable`. For 5,000 orders, pages 1–166 contain 30 rows and
page 167 contains 20. Only the current page's rows exist in the DOM. Baseline's
row markup, formatting, 40 px heights, column widths, styles, and 360 px scroll
container are shared without changes.

`OrderPagination` uses existing shadcn-vue Buttons and Lucide icons for first,
previous, next, last, and numbered page controls. At most five numbered buttons
are shown. The active button has `aria-current="page"`; a live summary displays
the current range and page count. Invalid page changes are ignored, boundary
buttons are disabled, and vertical table scrolling resets after a page change.
Horizontal scroll is preserved between pages. Controls wrap on narrow screens.

The request lifecycle follows Baseline: idle/loading/success/error, explicit runs,
retry, AbortController cancellation, and stale-response guards. Reset clears the
dataset, page, errors, scroll, and results. Each rerun clears the previous table,
waits for `nextTick`, refetches all orders, and starts on page 1. An empty successful
response has no pagination controls or invalid ranges; short and exactly divisible
datasets are supported.

Rendered rows is 0 before loading and after Reset, and reflects only the current
page after success (30 or 20 for the standard dataset). Other metrics and the
timeline stay Not measured. Unit tests cover all 167 pages with one fetch call,
empty/short/divisible datasets, navigation bounds, scroll resets, errors, retry,
cancellation, and stale responses. Browser checks at 1440, 768, and 390 px verify
the first/last page DOM counts, keyboard navigation, Reset, reruns, and no
page-wide overflow or console warnings/errors.

## Custom virtual scrolling experiment

Open `/virtualization` and click **Run experiment**. The full 5,000-record dataset
is fetched once through `fetchOrders` and stored in a normal reactive array.
Scrolling changes only the rendered slice and never initiates another request.

- `calculateVirtualRange` in `src/utils/virtual-range.ts` is a pure TypeScript
  function. It clamps the scroll offset, computes the first/last visible indices,
  expands by five rows per side, clamps the render range to the dataset, and
  calculates the two spacer heights. Each data row is 40 px; total virtual row
  height is `totalItems * 40`.
- `useVirtualScroll` owns scroll/viewport state and observes the container and
  header with ResizeObserver. Row viewport height is `clientHeight - headerHeight`,
  accounting for the sticky header and any horizontal scrollbar. Scroll handlers
  read only scrollTop and perform constant-time range calculations; only the
  small rendered slice is copied. There is no full-array scan, animation loop,
  timer, or requestAnimationFrame callback to manage.
- `VirtualizedOrdersTable` uses the existing `OrdersTable` for the same columns,
  currency formatter, status styles, cell markup, fixed row height, and container
  size as Baseline/Pagination. Two `aria-hidden` spacer rows surround the data
  rows in tbody, with colspan 5 and zero padding, borders, and line height. Shared
  `border-collapse: separate` and zero border spacing prevent collapsed neighboring
  borders from giving a nominally zero-height spacer a fractional height.
- Rendered rows reports the actual render-range length after Vue's DOM update,
  excluding both spacers. aria-rowcount and aria-rowindex describe the complete
  logical table to assistive technology. Other metrics and the timeline stay
  Not measured.

The request lifecycle matches Baseline/Pagination. Reset and rerun dispose the
old table, scroll position, observer, and listener; unmount also aborts any active
request. Guards ignore stale responses and errors. A new run waits for old DOM
rows to be removed before fetching again. Empty/short arrays, zero-height or
hidden containers, data shrinkage, partial rows, and viewport/header resizing
are supported. Variable-height rows are outside this implementation's scope.

Tests cover the pure range arithmetic, conserved spacer height, bounded DOM rows,
resizing, latest-position scroll bursts, bounds, cancellation, stale responses,
and observer/listener cleanup. Browser checks at 1440, 768, and 390 px confirmed
40 px data rows, exact spacer heights, access to order 6000, Reset/rerun behavior,
and no page-wide overflow or console warnings/errors. With the current desktop
360 px container and 40 px header, 13 data rows are rendered at an edge and up to
19 at fractional positions in the middle, plus two spacers. These counts describe
DOM structure, not measured rendering speed.

## Shared dashboard

All three experiment routes use the same components:

- `AppLayout` combines `AppHeader`, `AppFooter`, `ExperimentNavigation`, and the
  router view. Active experiment cards use Vue Router state, `aria-current`, a
  checkmark, and a visible Selected label. Comparison and How it works are marked
  Soon and disabled; the GitHub link points to this repository.
- `ExperimentLayout` receives each route's title, description, and number. Named
  `controls`, `metrics`, `table`, and `timeline` slots allow future experiments to
  reuse the shell while supplying their own implementations.
- `ExperimentControls` accepts typed `disabled` and `loading` props and emits
  `run` and `reset` events. All three experiments enable these controls.
  Loading disables Run while keeping Reset available
  when the control group is enabled.
- `MetricsOverview` uses `MetricCard` for Network, JSON parsing, DOM update, and
  Rendered rows. Typed numeric props default to `null`, shown as a dash and
  Not measured. Zero is treated as a measured value.
- `OrdersPanel` supplies the shell and status badge around `OrdersTable`. A default
  slot can replace the table area; the table's `empty` slot supports idle, loading,
  and error messages. `PerformanceTimeline` displays three empty stages.

The dashboard uses the existing light theme tokens, locally bundled Inter,
named Lucide imports, and shadcn-vue Button, Card, Badge, and Separator. All three
experiments fetch orders only on explicit runs. Performance measurements are not collected.

Experiment cards form three columns from 768 px. Metrics use one column on narrow
screens, two from 360 px, and four from 768 px. At 1024 px and above, the orders
panel and timeline sit side by side; below that, the timeline follows the table.
Horizontal scrolling is contained within the table region. Navigation links
support Tab/Enter, visible keyboard focus, and a skip-to-content link.

Browser checks were performed at viewport widths 1440, 768, and 390 px, including
navigation, keyboard focus, table scrolling, and console errors. No page-wide
horizontal overflow or console warnings/errors were observed. Unit tests cover
all three routes without fetching orders, disabled/loading control behavior,
metric zero values, and replacement of the empty table through its slot.

## Shared test data

`public/data/orders.json` is the single source of synthetic orders for all three
experiments. The generated JSON is stored in the repository, so running
the app does not require generation or a separate backend.

Each of the 5,000 records follows `Order` in `src/types/order.ts`:

| Field      | Type                                      | Meaning                                                       |
| ---------- | ----------------------------------------- | ------------------------------------------------------------- |
| `id`       | `number`                                  | Unique sequential ID from 1001 to 6000                        |
| `customer` | `string`                                  | Synthetic English first and last name                         |
| `product`  | `string`                                  | Product name from a fixed catalog                             |
| `amount`   | `number`                                  | Positive amount, generated in integer cents ($1.00–$1,000.00) |
| `status`   | `'completed' \| 'pending' \| 'cancelled'` | Order status                                                  |

Regenerate the checked-in file explicitly:

```sh
pnpm generate:data
```

The dependency-free Node.js script `scripts/generate-orders.mjs` uses a 32-bit
linear congruential generator with seed `0x5eed1234`, fixed name/product lists,
and a fixed record count. It emits UTF-8 JSON with two-space indentation and LF
line endings, preserved on checkout by `.gitattributes`. Repeated runs produce identical bytes. IDs do not depend on the
random sequence. Amounts are generated as integer cents before conversion to
numbers; JSON numbers may omit trailing fractional zeros. Customers may repeat;
order IDs are unique. Changing the seed, catalogs, or algorithm changes the data.

`fetchOrders(signal?: AbortSignal): Promise<Order[]>` in `src/api/orders.ts` loads
the JSON with native Fetch using `${import.meta.env.BASE_URL}data/orders.json`
(normally `/fast-api-slow-ui/data/orders.json`). It checks HTTP status and propagates
network, JSON parsing, and cancellation errors. It performs no transformations,
custom caching, artificial delays, or performance instrumentation. All experiments
should call this function rather than import the JSON into JavaScript.

A static HTTP resource keeps the input identical and avoids introducing a backend
implementation into client-side rendering experiments. This dataset supports
research into **client performance**, not backend performance or throughput. It
does not simulate production API behavior. The HTTP server and browser retain
their normal caching behavior. The loader trusts the checked-in data model;
dataset tests validate every record instead of adding runtime schema validation.

## Stack

Vue 3 with Composition API and `<script setup>`, TypeScript, Vite, Vue Router,
Tailwind CSS 4, shadcn-vue (Reka UI), Lucide Vue Next, Vitest, ESLint, Prettier,
and pnpm. Inter is bundled locally with Fontsource; no font CDN is used.

## Requirements and setup

- Node.js `^22.18.0 || >=24.12.0` (verified with Node.js 22.22.3).
- pnpm 9.7.1, pinned in `packageManager` for reproducible tooling.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL printed by Vite (normally
`http://localhost:5173/fast-api-slow-ui/`).

## Commands

| Command              | Purpose                                                |
| -------------------- | ------------------------------------------------------ |
| `pnpm dev`           | Start the development server                           |
| `pnpm build`         | Check types and build for production                   |
| `pnpm preview`       | Serve the production build locally                     |
| `pnpm generate:data` | Regenerate the deterministic shared order dataset      |
| `pnpm typecheck`     | Check application, tests, and Vite configuration types |
| `pnpm lint`          | Check ESLint rules                                     |
| `pnpm lint:fix`      | Apply ESLint fixes                                     |
| `pnpm format`        | Format source and configuration files                  |
| `pnpm format:check`  | Check formatting                                       |
| `pnpm test`          | Run unit tests in watch mode                           |
| `pnpm test:run`      | Run unit tests once                                    |

## Project layout

```text
public/data/orders.json        Shared dataset of 5,000 synthetic orders
scripts/generate-orders.mjs    Seeded, explicit dataset generation
src/api/orders.ts              Shared HTTP loader with optional cancellation
src/assets/styles/main.css     Light theme tokens and Tailwind 4 integration
src/components/ui/             Button, Card, Badge, Tabs, Tooltip, Separator
src/components/layout/         Shared header, footer, and application layout
src/components/experiments/    Experiment navigation, controls, and layout
src/components/performance/    Metric cards, overview, and empty timeline
src/components/orders/         Shared table, pagination controls, and virtualized wrapper
src/composables/useVirtualScroll.ts  Scroll state, ResizeObserver, and cleanup
src/experiments/
  baseline/BaselineView.vue
  pagination/PaginationView.vue
  virtualization/VirtualizationView.vue
src/lib/utils.ts               Generated class-name utility export
src/router/index.ts            Hash routes and root redirect
src/types/order.ts             Shared Order and OrderStatus model
src/utils/currency.ts          Single shared USD formatter
src/utils/virtual-range.ts     Pure fixed-height range and spacer calculations
src/App.vue                    Shared dashboard entry point
src/main.ts                    Application entry point and local font
tests/app.test.ts              Shell, redirect, navigation, and icon smoke test
tests/orders-data.test.ts      Dataset model and byte-for-byte regeneration
tests/orders-api.test.ts       Mock Fetch success and error paths
tests/dashboard-components.test.ts  Shared component contracts and empty states
tests/baseline.test.ts         Baseline lifecycle, cancellation, reruns, and 5,000 rows
tests/pagination.test.ts       Page navigation, row counts, bounds, and request lifecycle
tests/virtual-range.test.ts    Pure range arithmetic and boundary conditions
tests/virtualization.test.ts   Virtual window, resize, lifecycle, and cleanup
components.json                shadcn-vue configuration
eslint.config.js               Flat ESLint configuration
vite.config.ts                 Vue, Tailwind, alias, base path, and Vitest
tsconfig*.json                 Strict TypeScript configurations
package.json
pnpm-lock.yaml
```

Empty planned directories contain `.gitkeep` files only.

## Technical notes

- The Vite base path is `/fast-api-slow-ui/`. The router uses
  `createWebHashHistory(import.meta.env.BASE_URL)`, with `/` redirecting to
  `/baseline`. The other routes are `/pagination` and `/virtualization`.
  Change Vite's `base` if the future hosting path differs. Deployment and GitHub
  Actions are intentionally outside this task.
- Tailwind 4 uses `@tailwindcss/vite` and CSS-first `@theme inline` tokens, with
  no Tailwind 3 configuration. The theme is light only; component radii are
  8–12 px. Semantic colors are shared with shadcn-vue.
- The six UI families were generated with shadcn-vue 2.9.0 (`reka-nova`). Their
  source is owned by this project. The small set of required Reka state variants
  lives in the global CSS, so the shadcn CLI is not a project dependency.
  Use `pnpm dlx shadcn-vue@2.9.0 add <component>` when adding components, then
  review generated styles for the local light theme and run the checks.
- ESLint handles code quality; `eslint-config-prettier` disables conflicting
  style rules, and Prettier runs separately.
- shadcn-vue is reserved for the shell and supporting controls. Future tables,
  pagination, virtualization, metrics, and result visualization will be implemented
  directly, without specialized third-party libraries or a global store.
- npm marks the requested `lucide-vue-next` package as deprecated in favor of
  `@lucide/vue`. It is retained to match the task; icons use named imports.

Dependency resolutions are recorded in `pnpm-lock.yaml`. Run `pnpm list --depth 0`
to inspect installed direct versions.
