import { nextTick, onBeforeUnmount, ref, shallowRef } from 'vue'
import { fetchOrders } from '@/api/orders'
import {
  captureConditions,
  comparableConditions,
  useExperimentResults,
} from './useExperimentResults'
import { measurementText } from '@/utils/measurement-policy'
import { getLocale } from '@/i18n'
import { acquireMeasurementLock } from '@/i18n/measurement-lock'
import type { Order } from '@/types/order'
import type {
  ExperimentType,
  ExperimentState,
  ExperimentResult,
  FetchTiming,
  RunTiming,
} from '@/types/performance'
import {
  buildExperimentResult,
  estimateRenderOpportunity,
  matchResourceTiming,
  newRunId,
  observeLongTasks,
  userTiming,
} from '@/utils/performance'

interface ExperimentBindings {
  clear: () => void
  apply: (orders: Order[]) => void
  renderedRows: () => number
  waitForDom?: () => Promise<void>
  getContainer?: () => HTMLElement | null
}
export type ExperimentIssue =
  'experiments.errors.load' | 'experiments.errors.resized' | 'experiments.errors.sizeUnavailable'

export function useExperimentPerformance(
  experiment: ExperimentType,
  bindings: ExperimentBindings,
  options: { benchmark?: boolean } = {},
) {
  const state = ref<ExperimentState>('idle')
  const error = ref<ExperimentIssue | null>(null)
  const diagnostic = shallowRef<unknown>(null)
  const result = ref<ExperimentResult | null>(null)
  let active: {
    controller: AbortController
    collector: ReturnType<typeof observeLongTasks> | null
    releaseSizeGuard: () => void
    releaseLocaleLock: () => void
  } | null = null

  function cancel() {
    active?.releaseLocaleLock()
    active?.releaseSizeGuard()
    active?.controller.abort()
    active?.collector?.cancel()
    active = null
  }

  function reset() {
    cancel()
    bindings.clear()
    result.value = null
    error.value = null
    diagnostic.value = null
    state.value = 'idle'
  }

  async function run() {
    if (state.value === 'loading') return
    reset()
    const context = {
      controller: new AbortController(),
      collector: null as ReturnType<typeof observeLongTasks> | null,
      releaseSizeGuard: () => {},
      releaseLocaleLock: acquireMeasurementLock(),
    }
    active = context
    const isActive = () => active === context && !context.controller.signal.aborted
    state.value = 'loading'
    await nextTick()
    if (!isActive()) return

    const conditions = options.benchmark ? null : captureConditions(bindings.getContainer?.())
    const runLocale = getLocale()
    // Guard only the measured interval, not frame estimation / observer delivery.
    let sizeObserver: ResizeObserver | null = null
    let guardingSize = true
    const checkSize = () => {
      if (!guardingSize || !isActive() || !conditions) return
      if (!comparableConditions(conditions, captureConditions(bindings.getContainer?.()))) {
        cancel()
        bindings.clear()
        error.value = measurementText.resized
        state.value = 'error'
      }
    }
    if (conditions) {
      window.addEventListener('resize', checkSize)
      context.releaseSizeGuard = () => {
        if (!guardingSize) return
        guardingSize = false
        sizeObserver?.disconnect()
        window.removeEventListener('resize', checkSize)
      }
      const container = bindings.getContainer?.()
      if (container) {
        try {
          if (typeof ResizeObserver === 'undefined') throw new Error('ResizeObserver unavailable')
          sizeObserver = new ResizeObserver(checkSize)
          sizeObserver.observe(container)
        } catch {
          cancel()
          error.value = measurementText.sizeUnavailable
          state.value = 'error'
          return
        }
      }
    }
    context.collector = observeLongTasks()
    const runId = newRunId()
    const timestamp = Date.now()
    const marks = userTiming(experiment, runId)
    const experimentStart = performance.now()
    marks.mark('experiment-start', experimentStart)
    try {
      let fetchTiming: FetchTiming | undefined
      const orders = await fetchOrders(context.controller.signal, (timing) => {
        fetchTiming = timing
      })
      if (!isActive()) return
      if (!fetchTiming) throw new Error('Request timing is unavailable')
      const request: FetchTiming = fetchTiming
      marks.mark('fetch-start', request.fetchStart)
      marks.mark('body-ready', request.bodyReady)
      marks.mark('json-parsed', request.jsonParsed)
      const domUpdateStart = performance.now()
      bindings.apply(orders)
      await nextTick()
      await bindings.waitForDom?.()
      if (!isActive()) return
      const domReady = performance.now()
      checkSize()
      context.releaseSizeGuard()
      if (!isActive()) return
      const initialRows = bindings.renderedRows()
      marks.mark('dom-update-start', domUpdateStart)
      marks.mark('dom-ready', domReady)
      const renderOpportunity = await estimateRenderOpportunity(context.controller.signal)
      if (!isActive()) return
      if (renderOpportunity !== null) marks.mark('estimated-render-opportunity', renderOpportunity)
      const timing: RunTiming = {
        ...request,
        experimentStart,
        domUpdateStart,
        domReady,
        renderOpportunity,
      }
      const longTasks = await context.collector.finish(
        request.fetchStart,
        domReady,
        context.controller.signal,
      )
      if (!isActive()) return
      const entries =
        typeof performance.getEntriesByName === 'function'
          ? (performance.getEntriesByName(request.url, 'resource') as PerformanceResourceTiming[])
          : []
      const resource = matchResourceTiming(entries, request)
      marks.measure('fetch-and-read', request.fetchStart, request.bodyReady)
      marks.measure('json-parsing', request.jsonParsingStart, request.jsonParsed)
      marks.measure('dom-update', domUpdateStart, domReady)
      marks.measure('time-to-dom-ready', request.fetchStart, domReady)
      if (renderOpportunity !== null)
        marks.measure('estimated-render-opportunity', request.fetchStart, renderOpportunity)
      result.value = buildExperimentResult(
        experiment,
        runId,
        timestamp,
        timing,
        orders.length,
        initialRows,
        resource,
        longTasks,
        context.collector.status,
        runLocale,
      )
      state.value = 'success'
      if (conditions)
        useExperimentResults().saveManual(result.value, { ...conditions, records: orders.length })
    } catch (cause) {
      if (!isActive()) return
      diagnostic.value = cause
      error.value = 'experiments.errors.load'
      state.value = 'error'
    } finally {
      context.releaseLocaleLock()
      context.releaseSizeGuard()
      context.collector.cancel()
      if (active === context) active = null
    }
  }

  onBeforeUnmount(cancel)
  return { state, error, diagnostic, result, run, reset }
}
