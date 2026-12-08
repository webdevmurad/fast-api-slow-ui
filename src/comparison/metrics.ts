import { getLocale, translate as t } from '@/i18n'
import { formatNumber } from '@/i18n/format'
import type { ExperimentResult, ExperimentType } from '@/types/performance'
import { measurementText } from '@/utils/measurement-policy'

export const strategies: {
  id: ExperimentType
  label: string
  color: string
  description: string
}[] = [
  {
    id: 'baseline',
    get label() {
      return t('experiments.names.baseline')
    },
    color: '#64748B',
    get description() {
      return t('comparison.strategies.baseline')
    },
  },
  {
    id: 'pagination',
    get label() {
      return t('experiments.names.pagination')
    },
    color: '#2563EB',
    get description() {
      return t('comparison.strategies.pagination')
    },
  },
  {
    id: 'virtualization',
    get label() {
      return t('experiments.names.virtualization')
    },
    color: '#0D9488',
    get description() {
      return t('comparison.strategies.virtualization')
    },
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
    get label() {
      return t('performance.labels.records')
    },
    unit: 'records',
    get description() {
      return t('comparison.descriptions.records')
    },
  },
  {
    key: 'networkDuration',
    get label() {
      return t('comparison.labels.network')
    },
    unit: 'ms',
    get description() {
      return t('comparison.descriptions.network')
    },
  },
  {
    key: 'fetchAndReadDuration',
    get label() {
      return t('performance.labels.body')
    },
    unit: 'ms',
    get description() {
      return t('comparison.descriptions.body')
    },
  },
  {
    key: 'jsonParsingDuration',
    get label() {
      return t('performance.labels.parse')
    },
    unit: 'ms',
    get description() {
      return t('comparison.descriptions.parse')
    },
  },
  {
    key: 'domUpdateDuration',
    get label() {
      return t('performance.labels.dom')
    },
    unit: 'ms',
    get description() {
      return t('comparison.descriptions.dom')
    },
  },
  {
    key: 'timeToDomReady',
    get label() {
      return t('performance.labels.domReady')
    },
    unit: 'ms',
    get description() {
      return t('comparison.descriptions.ready')
    },
  },
  {
    key: 'estimatedRenderOpportunity',
    get label() {
      return t('comparison.labels.frame')
    },
    unit: 'ms',
    get description() {
      return t('comparison.descriptions.frame')
    },
  },
  {
    key: 'renderedRows',
    get label() {
      return t('performance.labels.rows')
    },
    unit: 'rows',
    get description() {
      return t('comparison.descriptions.rows')
    },
  },
  {
    key: 'longTaskCount',
    get label() {
      return t('comparison.labels.longCount')
    },
    unit: 'tasks',
    get description() {
      return measurementText.longTasks
    },
  },
  {
    key: 'totalLongTaskDuration',
    get label() {
      return t('performance.labels.longTotal')
    },
    unit: 'ms',
    get description() {
      return measurementText.longTasks
    },
  },
  {
    key: 'longestTaskDuration',
    get label() {
      return t('performance.labels.longest')
    },
    unit: 'ms',
    get description() {
      return measurementText.longTasks
    },
  },
]

export type ComparisonRun = Pick<
  ExperimentResult,
  MetricKey | 'longTaskMethodology' | 'longTaskStatus'
>

export function displayMetric(value: number | null, unit: string) {
  return value === null
    ? t('common.states.na')
    : `${formatNumber(value, getLocale(), unit === 'ms' ? 'decimal' : 'integer')} ${t(`common.units.${unit}`, { count: value })}`
}
