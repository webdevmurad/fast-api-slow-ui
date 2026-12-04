import type { ExperimentResult } from '@/types/performance'

export const longTaskMethodology: ExperimentResult['longTaskMethodology'] = Object.freeze({
  version: '2',
  start: 'fetchStart',
  end: 'domReady',
  inclusion: 'start-inclusive-end-exclusive',
  duration: 'full-entry',
  delivery: 'takeRecords-and-100ms-visible-grace',
})

export const measurementText = {
  sizeUnavailable:
    'Measurement cancelled because table size monitoring is unavailable. Use a browser with ResizeObserver support and retry.',
  resized:
    'Measurement cancelled because viewport or table container dimensions changed before DOM Ready. Retry with fixed dimensions.',
  incompatible: 'Relative comparison N/A — incompatible or unavailable measurement methodology.',
  partial: 'Partial availability — median of available estimates only; relative comparison N/A.',
  incompleteFrames: 'Relative comparison N/A — both series require 5/5 available frame estimates.',
  longTasks:
    'Tasks ≥50 ms starting in [fetchStart, domReady). Full durations may extend past DOM Ready. Bounded observer collection; not Total Blocking Time or all work before paint.',
  collection:
    'Long Tasks methodology v2: fetchStart → DOM Ready; task starts inside the interval; full durations. Collection status:',
  guide:
    'Long Tasks methodology v2 uses [fetchStart, domReady), independently of rAF. Tasks starting before fetchStart or at/after DOM Ready are excluded; qualifying tasks count in full even if they end later. A visible 100 ms delivery grace and takeRecords collect asynchronous entries without extending the interval. Interrupted or failed collection is N/A; a bounded grace cannot guarantee every future browser delivery. Only matching methodologies and collected values allow relative Long Task comparisons. Partial rAF series show availability and the median of available estimates only, with no relative improvement. Manual runs are cancelled if viewport or table dimensions change before DOM Ready; later resizing does not rewrite saved results. Earlier audit numbers use a superseded methodology and are unsuitable for the final article.',
}

type ComparableRun = Pick<ExperimentResult, 'longTaskMethodology' | 'longTaskStatus'>
export function compatibleLongTasks(runs: readonly ComparableRun[]) {
  return (
    runs.length > 0 &&
    runs.every(
      (run) =>
        run.longTaskStatus === 'collected' &&
        run.longTaskMethodology &&
        Object.entries(longTaskMethodology).every(
          ([key, value]) =>
            run.longTaskMethodology[key as keyof typeof longTaskMethodology] === value,
        ),
    )
  )
}
