import { acquireMeasurementLock } from '@/i18n/measurement-lock'
import { onBeforeUnmount, ref, shallowRef } from 'vue'
import type { BenchmarkResult, BenchmarkState, ExperimentHandle } from '@/types/benchmark'
import type { ExperimentType } from '@/types/performance'
import {
  captureConditions,
  comparableConditions,
  useExperimentResults,
} from './useExperimentResults'
import { estimateRenderOpportunity } from '@/utils/performance'
import { watchMeasurementSize } from './measurement-size-guard'

export type BenchmarkMessage =
  `comparison.messages.${keyof typeof import('@/i18n/locales/en/comparison.json').messages}`
class BenchmarkFailure extends Error {
  code: BenchmarkMessage
  constructor(code: BenchmarkMessage) {
    super(code)
    this.code = code
  }
}
const order: ExperimentType[] = ['baseline', 'pagination', 'virtualization']
export function benchmarkSchedule() {
  return [
    ...order.map((experiment) => ({ experiment, round: 0, warmup: true })),
    ...Array.from({ length: 5 }, (_, round) =>
      order.map((_, index) => ({
        experiment: order[(index + round) % 3]!,
        round: round + 1,
        warmup: false,
      })),
    ).flat(),
  ]
}
export function useBenchmark(
  mount: (experiment: ExperimentType, signal: AbortSignal) => Promise<ExperimentHandle>,
  unmount: () => Promise<void>,
) {
  const state = ref<BenchmarkState>('idle')
  const message = ref<BenchmarkMessage | ''>('')
  const diagnostic = shallowRef<unknown>(null)
  const completed = ref(0)
  const current = shallowRef<ReturnType<typeof benchmarkSchedule>[number] | null>(null)
  const store = useExperimentResults()
  let active: {
    controller: AbortController
    handle: ExperimentHandle | null
    releaseLocaleLock: () => void
  } | null = null
  let releaseEnvironment = () => {}
  function cancel(reason: BenchmarkMessage = 'comparison.messages.cancelled') {
    if (!active) return
    active.controller.abort()
    active.handle?.reset()
    active.releaseLocaleLock()
    releaseEnvironment()
    state.value = 'cancelled'
    message.value = reason
  }
  async function run() {
    if (active) return
    const context = {
      controller: new AbortController(),
      handle: null as ExperimentHandle | null,
      releaseLocaleLock: acquireMeasurementLock(),
    }
    active = context
    diagnostic.value = null
    const { signal } = context.controller
    state.value = 'running'
    message.value = ''
    completed.value = 0
    let sizeGuard: ReturnType<typeof watchMeasurementSize> | undefined
    let series: BenchmarkResult | null = null
    const check = () => {
      if (signal.aborted) return
      if (document.visibilityState !== 'visible') {
        cancel('comparison.messages.hidden')
      }
    }
    const onResize = () => cancel('comparison.messages.conditionsChanged')
    document.addEventListener('visibilitychange', check)
    window.addEventListener('resize', onResize)
    releaseEnvironment = () => {
      sizeGuard?.stop()
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('resize', onResize)
    }
    try {
      if (document.visibilityState !== 'visible')
        throw new BenchmarkFailure('comparison.messages.visibleRequired')
      if (typeof ResizeObserver === 'undefined')
        throw new BenchmarkFailure('comparison.messages.resizeRequired')
      for (const step of benchmarkSchedule()) {
        if (signal.aborted) return
        current.value = step
        context.handle = await mount(step.experiment, signal)
        if (signal.aborted) return
        const container = context.handle.getContainer()
        if (!container) throw new BenchmarkFailure('comparison.messages.containerMissing')
        // Preparation only: reveal the real table and settle the browser before timing.
        container.scrollIntoView({ block: 'center', behavior: 'instant' })
        await estimateRenderOpportunity(signal)
        if (signal.aborted) return
        const conditions = captureConditions(container)
        if (conditions.container.width <= 0 || conditions.container.height <= 0)
          throw new BenchmarkFailure('comparison.messages.containerEmpty')
        if (!series)
          series = {
            conditions,
            warmups: 1,
            measuredRuns: 5,
            results: { baseline: [], pagination: [], virtualization: [] },
          }
        check()
        if (!comparableConditions(series.conditions, conditions)) onResize()
        if (signal.aborted) return
        sizeGuard = watchMeasurementSize(container, conditions.container, (issue) =>
          cancel(
            issue === 'changed'
              ? 'comparison.messages.conditionsChanged'
              : 'comparison.messages.resizeRequired',
          ),
        )
        const result = await context.handle.run()
        check()
        if (signal.aborted) return
        if (!result) throw new BenchmarkFailure('comparison.messages.experimentFailed')
        if (result.receivedRecords !== 5000)
          throw new BenchmarkFailure('comparison.messages.datasetMismatch')
        if (result.locale !== series.conditions.locale)
          throw new BenchmarkFailure('comparison.messages.localeMismatch')
        await sizeGuard.confirm()
        check()
        if (signal.aborted) return
        if (!step.warmup) series.results[step.experiment].push(result)
        sizeGuard = undefined
        context.handle.reset()
        context.handle = null
        await unmount()
        if (signal.aborted) return
        completed.value++
        // Let accumulated browser work settle outside every measured interval.
        await estimateRenderOpportunity(signal)
      }
      if (signal.aborted || !series) return
      store.saveBenchmark(series)
      state.value = 'completed'
      message.value = 'comparison.messages.completed'
    } catch (error) {
      if (!signal.aborted) {
        state.value = 'error'
        diagnostic.value = error
        message.value =
          error instanceof BenchmarkFailure ? error.code : 'comparison.messages.failed'
      }
    } finally {
      context.releaseLocaleLock()
      releaseEnvironment()
      context.handle?.reset()
      await unmount()
      context.controller.abort()
      if (active === context) {
        active = null
        current.value = null
      }
    }
  }
  onBeforeUnmount(() => cancel('comparison.messages.navigation'))
  return { state, message, diagnostic, completed, current, run, cancel }
}
