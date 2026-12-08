import type { ExperimentResult, ExperimentType } from './performance'
import type { SupportedLocale } from '@/i18n/types'

export interface MeasurementConditions {
  locale: SupportedLocale
  timestamp: number
  viewport: { width: number; height: number }
  container: { width: number; height: number }
  records: number
  cache: 'no-store'
  rowHeight: number
  userAgent: string
  appVersion: string | null
}

export interface SavedExperiment {
  result: ExperimentResult
  conditions: MeasurementConditions
}

export interface BenchmarkResult {
  conditions: MeasurementConditions
  warmups: number
  measuredRuns: number
  results: Record<ExperimentType, ExperimentResult[]>
}

export type BenchmarkState = 'idle' | 'running' | 'completed' | 'cancelled' | 'error'

export interface ExperimentHandle {
  run: () => Promise<ExperimentResult | null>
  reset: () => void
  getContainer: () => HTMLElement | null
}
