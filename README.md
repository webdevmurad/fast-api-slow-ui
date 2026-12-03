# Fast API, Slow UI — Frontend Performance Lab

An educational, open-source frontend performance lab exploring why a fast API
response does not guarantee a fast user interface.

## Experiments

- **Baseline:** render 5,000 records using a standard Vue `v-for` loop.
- **Pagination:** display the same dataset with client-side pagination, 30 records per page.
- **Virtualization:** implement a virtual scroller with fixed-height rows.

These experiments are planned. The project currently contains infrastructure, a
minimal application shell, route placeholders, and a shared deterministic dataset.
No tables, measurements, charts, or performance results are included.

## Shared test data

`public/data/orders.json` is the single source of synthetic orders for all three
future experiments. The generated JSON is stored in the repository, so running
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
src/composables/               Reserved for future composables
src/experiments/
  baseline/BaselineView.vue
  pagination/PaginationView.vue
  virtualization/VirtualizationView.vue
src/lib/utils.ts               Generated class-name utility export
src/router/index.ts            Hash routes and root redirect
src/types/order.ts             Shared Order and OrderStatus model
src/utils/                     Reserved for future utilities
src/App.vue                    Minimal shell
src/main.ts                    Application entry point and local font
tests/app.test.ts              Shell, redirect, navigation, and icon smoke test
tests/orders-data.test.ts      Dataset model and byte-for-byte regeneration
tests/orders-api.test.ts       Mock Fetch success and error paths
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
