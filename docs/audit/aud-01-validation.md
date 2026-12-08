# Task 10.2 — AUD-01 validation

Date: December 4, 2026. Branch: `fix/aud-01-long-task-comparability`.
Base: `eb6dc49` (`dev` after Task 11 / PR #10).

## Root cause and correction

The shared lifecycle passed `renderOpportunity ?? domReady` to the Long Tasks
collector. The summary selected any task overlapping that window, and Comparison
calculated relative values without knowing its policy. A missing Baseline frame
estimate could therefore compare a DOM endpoint with another strategy's frame
endpoint. This confirmed the audit finding directly in source.

All three strategies now pass the captured `fetchStart` and `domReady`, independent
of rAF. Methodology v2 selects starts in the half-open interval and counts full
durations, including eligible tasks that end after DOM Ready. It excludes tasks
starting before fetchStart or at/after DOM Ready. Full duration is not interval
occupancy or TBT. Rendering algorithms and benchmark scheduling are unchanged.

Results carry version, start/end, inclusion, duration and delivery policies plus
collection status. Relative Long Task values reject missing/legacy/mixed policies,
non-collected status and missing/non-finite values. Raw values remain unchanged.
Partial frame series show availability and a median of only available estimates;
relative frame values require 5/5 estimates in both measured series.

Observer delivery is separate from the inclusion endpoint. Per-run collectors use
takeRecords around a bounded visible grace, remember visibility interruption,
handle queue-read failure and cancellation, and ignore stale callbacks. Interrupted
collection is null rather than zero. No finite waiting policy proves every future
entry was delivered.

Manual viewport/container guards cancel detected changes before DOM Ready and
preserve previous saved successes. Size monitoring disconnects at DOM Ready and
does not invalidate the snapshot during later finalization or after completion.
Unavailable/failed ResizeObserver monitoring rejects a manual run. Benchmark keeps
its existing whole-series size/visibility guards.

## Regression evidence

Tests cover all three shared lifecycle callers with present/missing rAF; exact
fetchStart/domReady arguments; start/end boundaries; pre-start/internal/post-end
tasks and a task crossing the endpoint; deduplication; delayed callback and queued
delivery; unsupported, interrupted and failed collection; stale/cancelled collectors;
repeat/reset/unmount; incompatible version/boundary/inclusion/duration/delivery and
missing metadata; raw-value preservation; matching policy and zero Baseline;
partial 3/5 frame estimates; manual viewport/container changes before DOM Ready;
retry; unsupported size monitoring; and unchanged completed/saved snapshots.

Existing virtualization tests now select the table's ResizeObserver by its target,
so the additional measurement guard is not mistaken for the table observer. Their
geometry, scrolling and cleanup assertions remain in place. Shared transport test
setup provides an inert size observer; dedicated lifecycle tests exercise delivery.

## Verification results

- `pnpm typecheck`: passed.
- `pnpm lint`: passed.
- `pnpm format:check`: passed.
- `pnpm test:run`: 174 tests across 17 files passed (154 before the change).
- `pnpm build`: passed with the existing `/fast-api-slow-ui/` base.
- `git diff --check`: passed.

Production preview was exercised in the in-app browser at
`http://127.0.0.1:4173/fast-api-slow-ui/`, initially at 1440×1000 px:

- Baseline received/rendered 5,000 records, Pagination rendered 30, Virtualization
  rendered 13 initial data rows. All three details displayed v2 and `collected`.
- A missing Baseline frame estimate and present optimized estimates were observed
  together; the Long Task descriptions retained the fixed DOM endpoint. Exact
  collector arguments independent of rAF are additionally verified in unit tests.
- Benchmark completed 18/18. Baseline frame availability was 0/5 and the other
  strategies 5/5; relative frame comparisons showed N/A. A real partial 1–4/5 series
  was not forced; deterministic UI tests verify the 3/5 case and raw null values.
- Starting another series then Cancel preserved the previous completed series and
  removed the active table.
- Resizing to 768×1000 during a manual Virtualization run produced the explicit
  cancellation message before DOM Ready, no measurement and zero current rows.
  A separate resize after completed runs left all saved condition text unchanged.
- Reset removed rows; the How it works page displayed the new policy. Error/warn
  console logs were empty. Temporary viewport override was reset after testing.

These are functional checks, not publication-grade speed measurements. Raw
PerformanceObserver/Resource Timing entries and a DevTools trace were not exported.

**AUD-01 status: Resolved in this working branch**, supported by the fixed shared
endpoint, compatibility guards, regression suite and production behavior. This
does not claim the uncommitted changes are already in `dev` or publicly deployed.

## Changed files

- `src/types/performance.ts`
- `src/utils/performance.ts`
- `src/utils/measurement-policy.ts` (new)
- `src/composables/useExperimentPerformance.ts`
- `src/comparison/metrics.ts`
- `src/components/comparison/ComparisonResults.vue`
- `src/components/performance/MetricsOverview.vue`
- `src/components/education/MetricExplanation.vue`
- `src/pages/HowItWorksPage.vue`
- `tests/performance.test.ts`
- `tests/experiment-performance.test.ts`
- `tests/comparison.test.ts`
- `tests/virtualization.test.ts`
- `tests/helpers/mock-orders.ts`
- `README.md`
- `docs/measurement-methodology.md` (new)
- `docs/audit/technical-audit.md`
- `docs/audit/aud-01-validation.md` (new)
- `.github/release-readiness.json`

## Remaining limits and release recommendation

The separate [methodology policy](../measurement-methodology.md) and English guide
describe v2 and its limits. There is no EN/RU localization implementation or Russian
README in this repository; no locale subsystem was added. New measurement copy is
centralized outside components.

The original audit and its preliminary numeric series are historical evidence for
the previous policy, not current article results. Independent Chrome DevTools/raw
entry verification (AUD-04), real background-tab behavior and controlled publication
conditions still need a separate documented profiling pass. A green test suite and
the UI smoke test do not establish exact Paint timing or complete observer delivery.

Publication remains disabled until the owner reviews validation and explicitly
approves release. This task does not commit, push, merge or deploy.
