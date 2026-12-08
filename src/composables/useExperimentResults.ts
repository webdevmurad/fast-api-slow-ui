import { readonly, shallowRef } from 'vue'
import type { BenchmarkResult, MeasurementConditions, SavedExperiment } from '@/types/benchmark'
import type { ExperimentResult, ExperimentType } from '@/types/performance'
import { getLocale } from '@/i18n'

const latest = shallowRef<Partial<Record<ExperimentType, SavedExperiment>>>({})
const benchmark = shallowRef<BenchmarkResult | null>(null)

// Results contain only plain timing metadata, never order arrays or component state.
function snapshot<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

export function captureConditions(container?: HTMLElement | null): MeasurementConditions {
  // Capture before the run. Post-update guards use delivered ResizeObserver sizes.
  const size = container?.getBoundingClientRect()

  return {
    locale: getLocale(),
    timestamp: Date.now(),
    viewport: { width: window.innerWidth, height: window.innerHeight },
    container: { width: size?.width ?? 0, height: size?.height ?? 0 },
    records: 5000,
    cache: 'no-store',
    rowHeight: 40,
    userAgent: navigator.userAgent,
    appVersion: import.meta.env.VITE_APP_VERSION ?? null,
  }
}

export function comparableConditions(a: MeasurementConditions, b: MeasurementConditions) {
  return (
    a.locale === b.locale &&
    a.viewport.width === b.viewport.width &&
    a.viewport.height === b.viewport.height &&
    a.container.width === b.container.width &&
    a.container.height === b.container.height &&
    a.records === b.records &&
    a.cache === b.cache &&
    a.rowHeight === b.rowHeight &&
    a.userAgent === b.userAgent &&
    a.appVersion === b.appVersion
  )
}

export function useExperimentResults() {
  return {
    latest: readonly(latest),
    benchmark: readonly(benchmark),

    saveManual(result: ExperimentResult, conditions: MeasurementConditions) {
      latest.value = { ...latest.value, [result.experiment]: snapshot({ result, conditions }) }
    },

    saveBenchmark(result: BenchmarkResult) {
      benchmark.value = snapshot(result)
    },

    clearResults() {
      latest.value = {}
      benchmark.value = null
    },
  }
}
