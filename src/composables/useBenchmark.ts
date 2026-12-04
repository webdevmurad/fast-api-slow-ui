import { onBeforeUnmount, ref, shallowRef } from 'vue'
import type { BenchmarkResult, BenchmarkState, ExperimentHandle } from '@/types/benchmark'
import type { ExperimentType } from '@/types/performance'
import {
  captureConditions,
  comparableConditions,
  useExperimentResults,
} from './useExperimentResults'
import { estimateRenderOpportunity } from '@/utils/performance'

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
  const message = ref('')
  const completed = ref(0)
  const current = shallowRef<ReturnType<typeof benchmarkSchedule>[number] | null>(null)
  const store = useExperimentResults()
  let active: { controller: AbortController; handle: ExperimentHandle | null } | null = null
  let releaseEnvironment = () => {}
  function cancel(reason = 'Benchmark cancelled. No partial series was saved.') {
    if (!active) return
    active.controller.abort()
    active.handle?.reset()
    releaseEnvironment()
    state.value = 'cancelled'
    message.value = reason
  }
  async function run() {
    if (active) return
    const context = { controller: new AbortController(), handle: null as ExperimentHandle | null }
    active = context
    const { signal } = context.controller
    state.value = 'running'
    message.value = ''
    completed.value = 0
    let observer: ResizeObserver | null = null
    let series: BenchmarkResult | null = null
    const check = () => {
      if (signal.aborted) return
      if (document.visibilityState !== 'visible') {
        cancel('Benchmark cancelled because the tab became hidden. Keep it foregrounded and retry.')
      } else if (
        series &&
        !comparableConditions(series.conditions, captureConditions(context.handle?.getContainer()))
      ) {
        cancel(
          'Benchmark cancelled because viewport or table container dimensions changed. Retry with fixed dimensions.',
        )
      }
    }
    document.addEventListener('visibilitychange', check)
    window.addEventListener('resize', check)
    releaseEnvironment = () => {
      observer?.disconnect()
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('resize', check)
    }
    try {
      if (document.visibilityState !== 'visible')
        throw new Error('Keep this tab visible before running a benchmark.')
      if (typeof ResizeObserver === 'undefined')
        throw new Error(
          'ResizeObserver is required to monitor benchmark conditions in this browser.',
        )
      for (const step of benchmarkSchedule()) {
        if (signal.aborted) return
        current.value = step
        context.handle = await mount(step.experiment, signal)
        if (signal.aborted) return
        const container = context.handle.getContainer()
        if (!container) throw new Error('The measured table container is unavailable.')
        // Preparation only: reveal the real table and settle the browser before timing.
        container.scrollIntoView({ block: 'center', behavior: 'instant' })
        await estimateRenderOpportunity(signal)
        if (signal.aborted) return
        const conditions = captureConditions(container)
        if (conditions.container.width <= 0 || conditions.container.height <= 0)
          throw new Error('The benchmark requires a visible, non-empty table container.')
        if (!series)
          series = {
            conditions,
            warmups: 1,
            measuredRuns: 5,
            results: { baseline: [], pagination: [], virtualization: [] },
          }
        check()
        if (signal.aborted) return
        observer = new ResizeObserver(check)
        observer.observe(container)
        const result = await context.handle.run()
        check()
        if (signal.aborted) return
        if (!result)
          throw new Error(
            'An experiment failed. Check the connection and retry; no partial series was saved.',
          )
        if (result.receivedRecords !== 5000)
          throw new Error('Expected the shared dataset of 5,000 records. No series was saved.')
        if (!step.warmup) series.results[step.experiment].push(result)
        observer.disconnect()
        observer = null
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
      message.value =
        'Benchmark completed: 18 of 18 runs. Warmups excluded; five measured runs per strategy.'
    } catch (error) {
      if (!signal.aborted) {
        state.value = 'error'
        message.value =
          error instanceof Error ? error.message : 'Benchmark failed. Retry the series.'
      }
    } finally {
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
  onBeforeUnmount(() => cancel('Benchmark cancelled on navigation. No partial series was saved.'))
  return { state, message, completed, current, run, cancel }
}
