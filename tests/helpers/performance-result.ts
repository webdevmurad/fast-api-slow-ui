import { buildExperimentResult } from '@/utils/performance'
import type { ExperimentResult } from '@/types/performance'
import type { MeasurementConditions } from '@/types/benchmark'

// Synthetic timestamps for correctness tests only, never benchmark evidence.
export function fixtureResult(changes: Partial<ExperimentResult> = {}): ExperimentResult {
  return {
    ...buildExperimentResult(
      'baseline',
      'fixture',
      1000,
      {
        url: 'http://localhost/data/orders.json',
        experimentStart: 0,
        fetchStart: 1,
        bodyReady: 21,
        jsonParsingStart: 22,
        jsonParsed: 24,
        domUpdateStart: 25,
        domReady: 35,
        renderOpportunity: 45,
      },
      5000,
      5000,
      null,
      { longTaskCount: 0, totalLongTaskDuration: 0, longestTaskDuration: 0 },
    ),
    ...changes,
  }
}
export function fixtureConditions(
  changes: Partial<MeasurementConditions> = {},
): MeasurementConditions {
  return {
    locale: 'en',
    timestamp: 1000,
    viewport: { width: 1200, height: 900 },
    container: { width: 800, height: 360 },
    records: 5000,
    cache: 'no-store',
    rowHeight: 40,
    userAgent: 'test browser',
    appVersion: null,
    ...changes,
  }
}
