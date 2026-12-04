# Task 12 — EN/RU localization validation

Date: December 4, 2026. Branch: `feat/en-ru-localization`, based on `688b0b8`
(dev after AUD-01 / PR #11). Changes are local and uncommitted.

## Architecture and coverage

- vue-i18n **11.4.25**, compatible with the project's Vue 3 and Node 22.22.3.
  The lockfile adds only this package and its transitive dependencies; existing
  locked versions are unchanged. No translation service or other languages.
- One typed `createI18n` instance, `legacy: false`, Composition API/global scope.
  `useLabI18n` calls `useI18n` and exposes cached presentation formatters.
- Five matching JSON domains per language: common, experiments, performance,
  comparison, education, with **363 message keys per locale**. Both languages are bundled eagerly and messages compiled
  before app mount. No translation loading is started by Run.
- Full shell, accessible labels, buttons, empty/loading/error states, order table,
  pagination, metrics/help, timeline, comparison, benchmark and educational page.
  Rich educational sentences use scoped component interpolation instead of HTML
  injection or concatenated translated words. Code/API identifiers and source
  extracts keep their original identifiers; explanatory formulas are translated.
- Default/fallback English; no navigator detection, locale prefixes or reload.
  Header EN/RU buttons use the existing Button component, aria-pressed, keyboard
  controls and disabled-state explanation. Valid preferences are saved at
  `fast-api-slow-ui:locale`; storage failure keeps an in-memory selection usable.
  `html.lang` follows the selection. Results never enter localStorage.
- Numbers/dates use en-US/ru-RU. USD is formatted without conversion. Both locales
  have reusable Intl formatters, and status labels are plain prebuilt maps. Row
  rendering never translates each status or creates per-record formatters.

## Measurement integration

Run-owned idempotent lock tokens block locale changes throughout a manual run,
including frame estimation and observer delivery. The benchmark owns an additional
whole-series token so switches remain blocked between runs and during preparation.
Cancellation/reset/unmount/error release the relevant locks without unlocking
another active run. The public setter enforces the same rule as the disabled UI.

Each result and captured conditions store the measurement locale. Snapshot copies
preserve it. A later display switch reformats the UI without requests, reruns,
numeric mutation or rewriting conditions. Different saved locales participate in
the existing limited-comparability warning. Benchmark verifies each result's
locale against its series locale. Text and numeric formatting may change layout
and rendering cost; compare strategies under the same locale and fixed conditions.

Errors and cancellation use typed codes; UI translates them. Unexpected errors
remain in diagnostic refs. Abort/cancel behavior and the AUD-01 v2 policy remain:
fixed [fetchStart, domReady), task-start inclusion/full duration, bounded observer
delivery, compatibility gating and partial-rAF rules. Dataset, generator, HTTP
source, routes, virtual-range algorithm and scroll algorithm are unchanged.

## Automated validation

Typecheck, ESLint and all **204 tests in 18 files** passed. The previous 174 tests
remain, with display assertions updated for grouping/singular forms and typed
error codes. Thirty added cases cover:

- Defaults, supported/invalid stored values, unavailable storage, saving/restoring,
  html.lang and EN → RU → EN switching.
- Dictionary structure, eager compilation of both resources, actual fallback,
  numbers/percent/dates/USD and Russian plural forms including 11/21/22/112.
- Status translation and a constant number of t() calls for small/large tables,
  with no Intl.NumberFormat construction during row rendering.
- All five routes in Russian, no unresolved keys, preserved names/products/raw
  statuses/amounts and locale capture in every strategy.
- Disabled control and guarded setter during a request, after DOM Ready while
  collecting observer records, during a benchmark and between its runs.
- Lock release on cancellation, stale token safety, series/result locale capture,
  immutable saved values after switching and mixed-locale warnings.

`pnpm format:check` and `git diff --check` passed. The complete production build
also passed after the final responsive metric-card wrapping change. The file list
below contains all 71 created/modified files for review.

`pnpm build` also passed using `VITE_APP_VERSION=localization-validation` for the
local verification build. The main bundle contains both translation resources;
no standalone translation JSON files are served or requested during experiments.
Mock timings establish contracts, never browser speed.

## Production browser validation

The local preview used `/fast-api-slow-ui/`, browser Chrome 158 on Windows,
with requested viewports 1440×1000, 768×1000 and 390×1000. These are functional
and geometry checks; hardware/profiling settings were not controlled for article
measurements, and no new publication-grade duration table is claimed.

- All five routes were checked in both languages at all three widths (30 cases).
  The first lazy guide navigation was checked again after its heading became
  visible. No page-wide overflow or unresolved translation keys were found.
- Header/navigation and loaded Russian mobile metric cards were visually inspected.
  Order data rows remained 40 px high; numeric/unit values can wrap in metric
  cards so long translations/unavailable values remain readable on small screens.
- Both languages received 5,000 records. Baseline rendered 5,000 rows, Pagination
  started with 30 and its last page had 20, and Virtualization initially showed
  13 data rows in the observed geometry. These are structural counts, not speed.
- Virtual rows stayed 40 px at all tested widths in both languages. Keyboard
  scrolling reached ID 6000. Names/products/IDs were unchanged; Russian USD and
  order statuses were displayed. Pagination showed localized page/range controls.
- Actual benchmark series completed **18/18** in English and **18/18** in Russian.
  Conditions recorded EN/RU respectively; LanguageSwitcher was disabled during
  active work and enabled after completion. No active orders table remained.
- Displaying completed English results in Russian retained **Measurement locale:
  EN**, reformatted numbers/dates and did not rerun an experiment. A real Russian
  manual result alongside English results produced the mixed-locale warning.
- Cancelling another Russian benchmark preserved the previous completed series and
  unlocked the language controls. Reloading a direct hash comparison URL restored
  Russian and `html.lang=ru`. Console error/warn logs were empty.
- The bounded Long Tasks v2 description/status remained present; rAF availability
  did not change its endpoint. Independent raw entry/DevTools verification is still
  deferred to the repeat audit. No translation HTTP loading is introduced: both
  dictionaries are root-module imports and precompiled before app mount.

Temporary browser viewport changes are reset after verification. No GitHub workflow
or public deployment is run for these uncommitted changes.

## Release limits

No new publication-grade speed numbers are claimed. Earlier timings belong to
the previous app version. A repeat technical audit after localization and an
independent DevTools/raw timing pass under documented hardware/browser/profile
conditions are still required before final article claims and release approval.
No commit, push or public deployment is performed; readiness remains disabled.
Storage is best effort, per browser/origin; cross-tab preference synchronization
and automatic language detection are outside scope.

Official references:
[Composition API](https://vue-i18n.intlify.dev/guide/advanced/composition),
[TypeScript schemas](https://vue-i18n.intlify.dev/guide/advanced/typescript),
[component interpolation](https://vue-i18n.intlify.dev/guide/advanced/component).

## Changed files

- README.md
- README.ru.md
- docs/audit/localization-validation.md
- docs/measurement-methodology.md
- package.json
- pnpm-lock.yaml
- src/comparison/ComparisonView.vue
- src/comparison/metrics.ts
- src/components/comparison/ComparisonResults.vue
- src/components/comparison/ExperimentConditions.vue
- src/components/education/ArticleSection.vue
- src/components/education/MetricExplanation.vue
- src/components/education/ReferenceLinks.vue
- src/components/education/RenderingPipeline.vue
- src/components/education/StrategyComparison.vue
- src/components/education/TableOfContents.vue
- src/components/experiments/ExperimentControls.vue
- src/components/experiments/ExperimentLayout.vue
- src/components/experiments/ExperimentNavigation.vue
- src/components/layout/AppFooter.vue
- src/components/layout/AppHeader.vue
- src/components/layout/AppLayout.vue
- src/components/layout/LanguageSwitcher.vue
- src/components/orders/OrderPagination.vue
- src/components/orders/OrdersPanel.vue
- src/components/orders/OrdersTable.vue
- src/components/orders/VirtualizedOrdersTable.vue
- src/components/performance/MetricCard.vue
- src/components/performance/MetricHelp.vue
- src/components/performance/MetricsOverview.vue
- src/components/performance/PerformanceTimeline.vue
- src/composables/useBenchmark.ts
- src/composables/useExperimentPerformance.ts
- src/composables/useExperimentResults.ts
- src/experiments/baseline/BaselineView.vue
- src/experiments/pagination/PaginationView.vue
- src/experiments/virtualization/VirtualizationView.vue
- src/i18n/format.ts
- src/i18n/index.ts
- src/i18n/locales/en/common.json
- src/i18n/locales/en/comparison.json
- src/i18n/locales/en/education.json
- src/i18n/locales/en/experiments.json
- src/i18n/locales/en/index.ts
- src/i18n/locales/en/performance.json
- src/i18n/locales/ru/common.json
- src/i18n/locales/ru/comparison.json
- src/i18n/locales/ru/education.json
- src/i18n/locales/ru/experiments.json
- src/i18n/locales/ru/index.ts
- src/i18n/locales/ru/performance.json
- src/i18n/measurement-lock.ts
- src/i18n/order-presentation.ts
- src/i18n/types.ts
- src/main.ts
- src/pages/HowItWorksPage.vue
- src/types/benchmark.ts
- src/types/performance.ts
- src/utils/currency.ts
- src/utils/measurement-policy.ts
- src/utils/performance.ts
- tests/baseline.test.ts
- tests/benchmark.test.ts
- tests/comparison.test.ts
- tests/experiment-performance.test.ts
- tests/helpers/performance-result.ts
- tests/localization.test.ts
- tests/pagination.test.ts
- tests/performance-components.test.ts
- tests/setup-i18n.ts
- vite.config.ts
