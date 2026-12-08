# Performance research

The study used production builds of revision
[`336fb1b`](https://github.com/webdevmurad/fast-api-slow-ui/tree/336fb1b7776aa427c1b5be45e63ee85bfbd4e0df).
The benchmark compared three strategies on the same 5,000 orders. A separate set
of manual runs profiled the work on Chromium's main thread.

| Document                                                             | Purpose                                                                         |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| [Final benchmark report (RU)](final-benchmark-report.md)             | Environment, three 18-run series, ranges of medians and reproducibility limits. |
| [Final benchmark results](final-benchmark-results.json)              | Structured results for each series, including metric availability.              |
| [Performance profiling report (RU)](performance-profiling-report.md) | Root-cause analysis from nine Chrome DevTools Protocol traces.                  |
| [Performance profiling results](performance-profiling-results.json)  | Structured observations and links between runs, trace events and metrics.       |
| [Measurement validation (RU)](measurement-validation.md)             | Cross-check of UI values against browser entries, User Timing and CDP events.   |
| [Measurement methodology](../measurement-methodology.md)             | Metric boundaries, observer finalization and comparison rules.                  |

The published numbers describe that research revision and its recorded browser
environment. The release runs automated benchmark tables out of view, which can
change the browser's paint work. Use the manual experiments to profile visible
tables, and keep traced timings separate from the benchmark series.

The raw gzip traces are held locally. A downloadable Release asset can provide
them after a privacy review. See the [release report](../release/v1.0.0-release-report.md)
for the proposed distribution and the [AUD-05 validation](../audit/aud-05-validation.md)
for the instrumentation fix that preceded the study.
