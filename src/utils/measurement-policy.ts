import { translate as t } from '@/i18n'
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
  sizeUnavailable: 'experiments.errors.sizeUnavailable' as const,
  resized: 'experiments.errors.resized' as const,

  get incompatible() {
    return t('comparison.policy.incompatible')
  },
  get partial() {
    return t('comparison.policy.partial')
  },
  get incompleteFrames() {
    return t('comparison.policy.incompleteFrames')
  },
  get longTasks() {
    return t('performance.policy.longTasks')
  },
  get collection() {
    return t('performance.policy.collection')
  },
  get guide() {
    return t('education.policy')
  },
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
