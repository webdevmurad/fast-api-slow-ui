import type { ExperimentResult, ExperimentType } from '@/types/performance'
export const strategies: {
  id: ExperimentType
  label: string
  color: string
  description: string
}[] = [
  {
    id: 'baseline',
    label: 'Baseline',
    color: '#64748B',
    description: 'All 5,000 rows in the DOM.',
  },
  {
    id: 'pagination',
    label: 'Pagination',
    color: '#2563EB',
    description: '30 rows on the initial page.',
  },
  {
    id: 'virtualization',
    label: 'Virtualization',
    color: '#0D9488',
    description: 'Visible rows with fixed-height overscan.',
  },
]
export type MetricKey =
  | 'receivedRecords'
  | 'networkDuration'
  | 'fetchAndReadDuration'
  | 'jsonParsingDuration'
  | 'domUpdateDuration'
  | 'timeToDomReady'
  | 'estimatedRenderOpportunity'
  | 'renderedRows'
  | 'longTaskCount'
  | 'totalLongTaskDuration'
  | 'longestTaskDuration'
export const metrics: { key: MetricKey; label: string; unit: string; description: string }[] = [
  {
    key: 'receivedRecords',
    label: 'Received records',
    unit: 'records',
    description: 'Complete parsed dataset length.',
  },
  {
    key: 'networkDuration',
    label: 'Network duration',
    unit: 'ms',
    description: 'Matched Resource Timing duration, not backend processing time.',
  },
  {
    key: 'fetchAndReadDuration',
    label: 'Fetch & Body Read',
    unit: 'ms',
    description: 'Fetch start through response.text() completion, excluding JSON.parse.',
  },
  {
    key: 'jsonParsingDuration',
    label: 'JSON parsing',
    unit: 'ms',
    description: 'Synchronous JSON.parse duration.',
  },
  {
    key: 'domUpdateDuration',
    label: 'DOM update',
    unit: 'ms',
    description:
      'Assignment through initial Vue DOM patch and virtual-window readiness, not paint completion.',
  },
  {
    key: 'timeToDomReady',
    label: 'Time to DOM Ready',
    unit: 'ms',
    description: 'Fetch start through initial DOM readiness, measured directly.',
  },
  {
    key: 'estimatedRenderOpportunity',
    label: 'Estimated render opportunity ≈',
    unit: 'ms',
    description: 'Approximate fetch-to-second-rAF interval, not guaranteed pixel visibility.',
  },
  {
    key: 'renderedRows',
    label: 'Rendered rows',
    unit: 'rows',
    description: 'Initial data rows only, excluding headers and spacers.',
  },
  {
    key: 'longTaskCount',
    label: 'Long Task count',
    unit: 'tasks',
    description: 'Observed tasks ≥50 ms overlapping the run interval.',
  },
  {
    key: 'totalLongTaskDuration',
    label: 'Total Long Task duration',
    unit: 'ms',
    description: 'Full durations of overlapping tasks, not Total Blocking Time or Vue-only work.',
  },
  {
    key: 'longestTaskDuration',
    label: 'Longest task',
    unit: 'ms',
    description: 'Longest overlapping task, or zero when supported collection found none.',
  },
]
export type ComparisonRun = Pick<ExperimentResult, MetricKey>
export function displayMetric(value: number | null, unit: string) {
  return value === null
    ? 'N/A'
    : `${unit === 'ms' ? value.toFixed(2) : value.toLocaleString('en-US')} ${unit}`
}
