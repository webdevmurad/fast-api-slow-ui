import type {
  FetchTiming,
  LongTaskMetrics,
  ResourceTimingDetails,
  RunTiming,
  ExperimentResult,
  ExperimentType,
} from '@/types/performance'
import { longTaskMethodology } from './measurement-policy'

export function matchResourceTiming(
  entries: PerformanceResourceTiming[],
  timing: FetchTiming,
): ResourceTimingDetails | null {
  const matches = entries.filter(
    (entry) =>
      entry.name === timing.url &&
      entry.initiatorType === 'fetch' &&
      entry.startTime >= timing.fetchStart &&
      entry.startTime <= timing.bodyReady &&
      entry.responseEnd >= entry.startTime &&
      entry.responseEnd <= timing.bodyReady &&
      Number.isFinite(entry.duration) &&
      entry.duration >= 0,
  )

  // Ambiguous concurrent requests are unavailable rather than misattributed.
  if (matches.length !== 1) return null

  const entry = matches[0]!
  return {
    startTime: entry.startTime,
    responseStart: entry.responseStart,
    responseEnd: entry.responseEnd,
    duration: entry.duration,
    transferSize: entry.transferSize,
    encodedBodySize: entry.encodedBodySize,
    decodedBodySize: entry.decodedBodySize,
  }
}

export function summarizeLongTasks(
  entries: Pick<PerformanceEntry, 'startTime' | 'duration'>[],
  start: number,
  end: number,
): LongTaskMetrics {
  const seen = new Set<string>()
  let count = 0,
    total = 0,
    longest = 0

  for (const entry of entries) {
    const key = `${entry.startTime}:${entry.duration}`
    if (
      entry.duration < 50 ||
      entry.startTime >= end ||
      entry.startTime < start ||
      !Number.isFinite(entry.startTime) ||
      !Number.isFinite(entry.duration) ||
      seen.has(key)
    )
      continue

    seen.add(key)
    count++
    total += entry.duration
    longest = Math.max(longest, entry.duration)
  }

  return { longTaskCount: count, totalLongTaskDuration: total, longestTaskDuration: longest }
}

const unavailableLongTasks: LongTaskMetrics = {
  longTaskCount: null,
  totalLongTaskDuration: null,
  longestTaskDuration: null,
}

// Collection grace only: never included in the measured interval. Visibility changes
// finish immediately so background timer/rAF throttling cannot strand a run.
export function waitForDelivery(signal: AbortSignal, duration: number): Promise<boolean> {
  return new Promise((resolve) => {
    const finish = (complete: boolean) => {
      clearTimeout(timer)
      signal.removeEventListener('abort', aborted)
      globalThis.document?.removeEventListener('visibilitychange', hidden)
      resolve(complete)
    }

    const aborted = () => finish(false)
    const hidden = () => {
      if (document.visibilityState !== 'visible') finish(false)
    }
    const timer = setTimeout(() => finish(true), duration)

    if (signal.aborted || (globalThis.document && document.visibilityState !== 'visible')) {
      finish(false)
      return
    }

    signal.addEventListener('abort', aborted, { once: true })
    globalThis.document?.addEventListener('visibilitychange', hidden)
  })
}

export function observeLongTasks() {
  const entries: PerformanceEntry[] = []
  let observer: PerformanceObserver | null = null
  let status: ExperimentResult['longTaskStatus'] = 'unsupported'
  const delivery = new AbortController()

  const hidden = () => {
    if (document.visibilityState !== 'visible') delivery.abort()
  }
  globalThis.document?.addEventListener('visibilitychange', hidden)

  const disconnect = () => {
    observer?.disconnect()
    observer = null
    globalThis.document?.removeEventListener('visibilitychange', hidden)
  }

  try {
    if (
      typeof PerformanceObserver !== 'undefined' &&
      PerformanceObserver.supportedEntryTypes?.includes('longtask')
    ) {
      observer = new PerformanceObserver((list) => {
        if (observer && !delivery.signal.aborted) entries.push(...list.getEntries())
      })
      observer.observe({ type: 'longtask', buffered: false })
      status = 'incomplete'
      hidden()
    }
  } catch {
    observer?.disconnect()
    observer = null
  }

  return {
    get status() {
      return status
    },

    cancel() {
      delivery.abort()
      disconnect()
    },

    async finish(start: number, end: number, signal: AbortSignal): Promise<LongTaskMetrics> {
      const current = observer
      const aborted = () => delivery.abort()
      signal.addEventListener('abort', aborted, { once: true })
      if (signal.aborted) delivery.abort()

      try {
        if (!current) return { ...unavailableLongTasks }
        entries.push(...current.takeRecords())
        const complete = await waitForDelivery(delivery.signal, 100)
        entries.push(...current.takeRecords())
        if (!complete || delivery.signal.aborted || current !== observer)
          return { ...unavailableLongTasks }

        status = 'collected'
        return summarizeLongTasks(entries, start, end)
      } catch {
        status = 'incomplete'
        return { ...unavailableLongTasks }
      } finally {
        signal.removeEventListener('abort', aborted)
        disconnect()
      }
    },
  }
}

export function estimateRenderOpportunity(signal: AbortSignal): Promise<number | null> {
  return new Promise((resolve) => {
    const deadline = performance.now() + 250
    let frame: number | null = null
    let settled = false

    const finish = (time: number | null) => {
      if (settled) return
      settled = true
      if (frame !== null) cancelAnimationFrame(frame)
      clearTimeout(timer)
      signal.removeEventListener('abort', aborted)
      globalThis.document?.removeEventListener('visibilitychange', hidden)
      resolve(time)
    }

    const aborted = () => finish(null)
    const hidden = () => {
      if (document.visibilityState !== 'visible') finish(null)
    }
    const timer = setTimeout(() => finish(null), 250)

    if (
      signal.aborted ||
      !globalThis.document ||
      document.visibilityState !== 'visible' ||
      typeof requestAnimationFrame !== 'function' ||
      typeof cancelAnimationFrame !== 'function'
    ) {
      finish(null)
      return
    }

    signal.addEventListener('abort', aborted, { once: true })
    document.addEventListener('visibilitychange', hidden)

    frame = requestAnimationFrame(() => {
      if (settled || signal.aborted) return
      frame = null
      if (document.visibilityState !== 'visible' || performance.now() >= deadline) {
        finish(null)
        return
      }

      frame = requestAnimationFrame(() => {
        if (settled) return
        frame = null
        const time = performance.now()
        finish(document.visibilityState === 'visible' && time < deadline ? time : null)
      })
    })
  })
}

const retainedRuns: { marks: string[]; measures: string[] }[] = []
let runCounter = 0

export function newRunId() {
  return `${Date.now().toString(36)}-${++runCounter}`
}

export function userTiming(experiment: ExperimentType, runId: string) {
  const names = { marks: [] as string[], measures: [] as string[] }
  retainedRuns.push(names)

  while (retainedRuns.length > 20) {
    const old = retainedRuns.shift()!
    old.marks.forEach((name) => performance.clearMarks?.(name))
    old.measures.forEach((name) => performance.clearMeasures?.(name))
  }

  const prefix = `${experiment}:${runId}`

  return {
    mark(label: string, time: number) {
      const name = `${prefix}:${label}`
      try {
        performance.mark?.(name, { startTime: time })
        names.marks.push(name)
      } catch {
        /* User Timing may be restricted. */
      }
    },

    measure(label: string, start: number, end: number) {
      const name = `${prefix}:${label}`
      try {
        performance.measure?.(name, { start, end })
        names.measures.push(name)
      } catch {
        /* Keep numerical results when User Timing is unavailable. */
      }
    },
  }
}

export function buildExperimentResult(
  experiment: ExperimentType,
  runId: string,
  timestamp: number,
  timing: RunTiming,
  receivedRecords: number,
  renderedRows: number,
  resource: ResourceTimingDetails | null,
  longTasks: LongTaskMetrics,
  longTaskStatus: ExperimentResult['longTaskStatus'] = longTasks.longTaskCount === null
    ? 'unsupported'
    : 'collected',
  locale: ExperimentResult['locale'] = 'en',
): ExperimentResult {
  return {
    locale,
    longTaskMethodology: { ...longTaskMethodology },
    longTaskStatus,
    experiment,
    runId,
    timestamp,
    timing,
    receivedRecords,
    renderedRows,
    resource,
    networkDuration: resource?.duration ?? null,
    fetchAndReadDuration: timing.bodyReady - timing.fetchStart,
    jsonParsingDuration: timing.jsonParsed - timing.jsonParsingStart,
    domUpdateDuration: timing.domReady - timing.domUpdateStart,
    timeToDomReady: timing.domReady - timing.fetchStart,
    estimatedRenderOpportunity:
      timing.renderOpportunity === null ? null : timing.renderOpportunity - timing.fetchStart,
    transferSize: resource?.transferSize ?? null,
    encodedBodySize: resource?.encodedBodySize ?? null,
    decodedBodySize: resource?.decodedBodySize ?? null,
    ...longTasks,
  }
}

export function timelineSegments(result: ExperimentResult | null) {
  const timing = result?.timing
  const origin = timing?.experimentStart ?? 0
  const span = timing ? timing.domReady - origin : 0

  return [
    { label: 'Fetch & Body Read', start: timing?.fetchStart, end: timing?.bodyReady },
    { label: 'JSON parsing', start: timing?.jsonParsingStart, end: timing?.jsonParsed },
    { label: 'DOM update', start: timing?.domUpdateStart, end: timing?.domReady },
  ].map((stage) => ({
    label: stage.label,
    duration: stage.start === undefined || stage.end === undefined ? null : stage.end - stage.start,
    offset: span > 0 && stage.start !== undefined ? ((stage.start - origin) / span) * 100 : 0,
    width:
      span > 0 && stage.start !== undefined && stage.end !== undefined
        ? ((stage.end - stage.start) / span) * 100
        : 0,
  }))
}
