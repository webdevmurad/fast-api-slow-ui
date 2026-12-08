# Measurement methodology v2

This policy supersedes the mixed-window Long Tasks policy documented in the
Task 10.1 audit. Previous numbers must not be used as current article evidence.
All three strategies use the same `useExperimentPerformance` lifecycle.

## Long Tasks

- Start: the current request's captured `fetchStart`, inclusive.
- End: captured `domReady`, exclusive, including initial virtual-window readiness.
- Inclusion: entry duration >=50 ms and `fetchStart <= entry.startTime < domReady`.
- Sum and maximum use full recorded durations. An eligible task may end after DOM
  Ready. A task starting before fetchStart or at/after DOM Ready is excluded.
- Duplicate start/duration pairs are counted once. Numeric values remain unrounded
  until presentation. The sum is neither clipped interval occupancy nor TBT and
  does not measure all browser work until paint or exclusively Vue work.
- rAF availability, the second frame callback and its deadline never change these
  boundaries. Frame estimation remains a separate approximate metric.

Observation starts before fetch with `buffered: false`. A collector belongs to one
run; cancellation disconnects it and rejects stale delivery. Finalization drains
`takeRecords()`, allows 100 ms of visible delivery, drains again and disconnects.
This happens after frame estimation; its waiting time is outside the saved DOM
durations. Observer delivery time is not the task's inclusion timestamp.

`longTaskMethodology` records version `2`, start/end names, start-based inclusion,
full-entry duration and bounded delivery policy. `longTaskStatus` is `collected`,
`unsupported` or `incomplete`. Unsupported APIs, observation failures, aborted or
hidden collection and failed queue reads produce null metrics, never measured zero.
Visibility loss is remembered even if the tab becomes visible before finalization.
Only uninterrupted bounded collection can report zero qualifying observed tasks.
No finite grace or takeRecords call guarantees every future observer delivery.

## Comparison and statistics

Relative Long Task duration/longest-task values require the supported v2 policy
on every run in both samples, `collected` status and finite non-null measurements.
Missing metadata, other versions/boundaries/rules, or interrupted collection produce
N/A for relative values. Raw observed numbers are retained. The count is displayed
without percentage/speedup. Zero Baseline has no relative comparison; zero optimized
duration allows a reduction but has no finite speedup.

The approximate render opportunity uses a 250 ms waiting deadline after DOM Ready.
Null values are excluded from statistics and never replaced with zero. A benchmark
with 1–4 available estimates shows **Partial availability**, its available count
out of five, and the median/Min–Max of only those available estimates. Relative rAF
comparison requires all five measured estimates in both samples. Availability can
depend on load; a partial median is not the median of the full series. An all-null
series is N/A. Warmups remain excluded.

## Dimensions and saved results

Manual runs capture dimensions before fetch. The guard listens for window resize
and compares delivered container border-box sizes with the initial dimensions.
At DOM Ready it requests a fresh ResizeObserver sample while keeping the guard
active. ResizeObserver does not timestamp the underlying change, so a change
delivered before confirmation cancels the run even if it may have occurred just
after DOM Ready. The guard also rejects missing confirmation after a one-second
timeout. Both cases preserve earlier saved results. After confirmation, later
resizes do not affect that run's snapshot.

The size check leaves DOM Ready, the rAF estimate and the Long Tasks interval
at their existing boundaries. It uses sizes delivered by the browser's regular
layout and performs no synchronous geometry read after the patch. Benchmark
checks the same observer sizes through each run and confirms them before accepting
the result. It also checks visibility and viewport resize across the series.
See [AUD-05 validation](audit/aud-05-validation.md).

Task 12 adds EN/RU localization with eagerly loaded dictionaries and reusable
formatters. A shared lock blocks switching throughout active experiments and the
whole benchmark series, including preparation and finalization. Each result and
saved conditions include the measurement locale. Changing display locale later
only reformats values; it never changes the saved locale or numeric inputs.
`comparableConditions` includes locale, so mixed-locale latest results trigger the
existing limited-comparability warning. Use a fixed locale for controlled
comparisons: translation length and numeric formatting may change layout and cost.
The shared row loop uses a prebuilt status map and cached USD formatters rather
than calling t() or constructing formatters per record. Errors are typed codes
translated in the presentation layer. See [Task 12 validation](audit/localization-validation.md).

## Validation and release

See [AUD-01 validation](audit/aud-01-validation.md) for tests and browser evidence.
Green unit tests prove contracts, not actual paint timing or browser entry
completeness. Independent raw entries/DevTools traces and controlled hardware,
browser/build, viewport and profiling settings are needed for final article
numbers. Public deployment remains separately gated and requires owner approval.

API references: [MDN takeRecords](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceObserver/takeRecords)
describes draining currently queued entries;
[MDN PerformanceLongTaskTiming](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceLongTaskTiming)
describes task start and full duration. Window selection and comparison policy are
rules of this laboratory, not guarantees of those APIs.
