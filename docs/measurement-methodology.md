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

Manual runs capture conditions before fetch. Window resize and ResizeObserver
callbacks compare viewport and container dimensions through DOM Ready; a final
synchronous check catches a changed final size before saving. Detected changes
cancel the run with an explanation, clear its rows and preserve previous saved
successes. Guard listeners disconnect at DOM Ready: subsequent changes during
frame/observer finalization or after success cannot rewrite completed snapshots.
If container monitoring is unsupported or fails, a manual run is rejected with
an explanation rather than saved as an ordinary comparable measurement.
The automated benchmark retains its stricter whole-series guards and cancellation.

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
