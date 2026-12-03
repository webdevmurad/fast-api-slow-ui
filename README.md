# Fast API, Slow UI — Frontend Performance Lab

An educational, open-source frontend performance lab exploring why a fast API
response does not guarantee a fast user interface.

## Experiments

- **Baseline:** render 5,000 records using a standard Vue `v-for` loop.
- **Pagination:** display the same dataset with client-side pagination, 30 records per page.
- **Virtualization:** implement a virtual scroller with fixed-height rows.

These experiments are planned. This initial version contains infrastructure, a
minimal application shell, and route placeholders only. No datasets, tables,
measurements, charts, or performance results are included.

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

| Command             | Purpose                                                |
| ------------------- | ------------------------------------------------------ |
| `pnpm dev`          | Start the development server                           |
| `pnpm build`        | Check types and build for production                   |
| `pnpm preview`      | Serve the production build locally                     |
| `pnpm typecheck`    | Check application, tests, and Vite configuration types |
| `pnpm lint`         | Check ESLint rules                                     |
| `pnpm lint:fix`     | Apply ESLint fixes                                     |
| `pnpm format`       | Format source and configuration files                  |
| `pnpm format:check` | Check formatting                                       |
| `pnpm test`         | Run unit tests in watch mode                           |
| `pnpm test:run`     | Run unit tests once                                    |

## Project layout

```text
public/data/                   Reserved for future shared datasets
src/assets/styles/main.css     Light theme tokens and Tailwind 4 integration
src/components/ui/             Button, Card, Badge, Tabs, Tooltip, Separator
src/composables/               Reserved for future composables
src/experiments/
  baseline/BaselineView.vue
  pagination/PaginationView.vue
  virtualization/VirtualizationView.vue
src/lib/utils.ts               Generated class-name utility export
src/router/index.ts            Hash routes and root redirect
src/types/                     Reserved for shared types
src/utils/                     Reserved for future utilities
src/App.vue                    Minimal shell
src/main.ts                    Application entry point and local font
tests/app.test.ts              Shell, redirect, navigation, and icon smoke test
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
