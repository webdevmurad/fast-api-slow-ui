import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  buildExperimentResult,
  estimateRenderOpportunity,
  matchResourceTiming,
  observeLongTasks,
  summarizeLongTasks,
  timelineSegments,
  userTiming,
} from '@/utils/performance'
import type { RunTiming } from '@/types/performance'

const timing: RunTiming = {
  url: 'http://localhost/data/orders.json',
  experimentStart: 9,
  fetchStart: 10,
  bodyReady: 30,
  jsonParsingStart: 31,
  jsonParsed: 34,
  domUpdateStart: 35,
  domReady: 50,
  renderOpportunity: 70,
}
const resource = (changes: Partial<PerformanceResourceTiming> = {}) =>
  ({
    name: timing.url,
    initiatorType: 'fetch',
    startTime: 11,
    responseStart: 12,
    responseEnd: 21,
    duration: 10,
    transferSize: 100,
    encodedBodySize: 80,
    decodedBodySize: 120,
    ...changes,
  }) as PerformanceResourceTiming

class ObserverMock {
  static supportedEntryTypes = ['longtask']
  static current: ObserverMock
  callback: PerformanceObserverCallback
  queue: PerformanceEntry[] = []
  observe = vi.fn()
  disconnect = vi.fn()
  takeRecords = vi.fn(() => this.queue.splice(0))
  constructor(callback: PerformanceObserverCallback) {
    this.callback = callback
    ObserverMock.current = this
  }
  deliver(entries: { startTime: number; duration: number }[]) {
    this.callback(
      { getEntries: () => entries } as PerformanceObserverEntryList,
      this as unknown as PerformanceObserver,
    )
  }
}

let now = 100
let frameId = 0
let frames: Map<number, FrameRequestCallback>
let raf: ReturnType<typeof vi.fn>
let caf: ReturnType<typeof vi.fn>

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  now = 100
  frameId = 0
  frames = new Map()
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
  raf = vi.fn((callback: FrameRequestCallback) => {
    frames.set(++frameId, callback)
    return frameId
  })
  caf = vi.fn((id: number) => frames.delete(id))
  vi.stubGlobal('requestAnimationFrame', raf)
  vi.stubGlobal('cancelAnimationFrame', caf)
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('performance interval arithmetic and Resource Timing', () => {
  it('keeps raw precision and computes independent, non-overlapping stage durations', () => {
    const result = buildExperimentResult(
      'baseline',
      'test',
      1000,
      timing,
      5000,
      5000,
      matchResourceTiming([resource()], timing),
      { longTaskCount: 0, totalLongTaskDuration: 0, longestTaskDuration: 0 },
    )
    expect(result).toMatchObject({
      networkDuration: 10,
      fetchAndReadDuration: 20,
      jsonParsingDuration: 3,
      domUpdateDuration: 15,
      timeToDomReady: 40,
      estimatedRenderOpportunity: 60,
      transferSize: 100,
      encodedBodySize: 80,
      decodedBodySize: 120,
    })
    const precise = buildExperimentResult(
      'baseline',
      'p',
      0,
      { ...timing, domReady: 50.123456 },
      1,
      1,
      null,
      { longTaskCount: null, totalLongTaskDuration: null, longestTaskDuration: null },
    )
    expect(precise.domUpdateDuration).toBe(50.123456 - 35)
    expect(precise.networkDuration).toBeNull()
  })
  it('selects by absolute URL, initiator, current start, and completed body interval', () => {
    const matches = [
      resource({ startTime: 1, responseEnd: 9 }),
      resource({ name: 'http://localhost/other.json' }),
      resource({ initiatorType: 'xmlhttprequest' }),
      resource({ responseEnd: 31 }),
      resource(),
    ]
    expect(matchResourceTiming(matches, timing)?.startTime).toBe(11)
  })
  it('returns null for missing or ambiguous entries instead of reusing the latest request', () => {
    expect(matchResourceTiming([], timing)).toBeNull()
    expect(matchResourceTiming([resource({ startTime: 1, responseEnd: 9 })], timing)).toBeNull()
    expect(matchResourceTiming([resource(), resource({ startTime: 12 })], timing)).toBeNull()
    expect(matchResourceTiming([resource({ duration: NaN })], timing)).toBeNull()
  })
  it('keeps a recorded zero size and zero duration distinct from missing entries', () => {
    expect(matchResourceTiming([resource({ duration: 0, transferSize: 0 })], timing)).toMatchObject(
      { duration: 0, transferSize: 0 },
    )
  })
  it('preserves stage offsets and gaps on a common time axis', () => {
    const result = buildExperimentResult('pagination', 'r', 0, timing, 5000, 30, null, {
      longTaskCount: null,
      totalLongTaskDuration: null,
      longestTaskDuration: null,
    })
    const stages = timelineSegments(result)
    expect(stages.map((stage) => stage.duration)).toEqual([20, 3, 15])
    expect(stages[0]!.offset).toBeCloseTo((1 / 41) * 100)
    expect(stages[1]!.offset).toBeCloseTo((22 / 41) * 100)
    expect(stages[2]!.width).toBeCloseTo((15 / 41) * 100)
    expect(timelineSegments(null).every((stage) => stage.duration === null)).toBe(true)
    expect(
      timelineSegments({
        ...result,
        timing: {
          ...timing,
          experimentStart: 50,
          fetchStart: 50,
          bodyReady: 50,
          jsonParsingStart: 50,
          jsonParsed: 50,
          domUpdateStart: 50,
          domReady: 50,
        },
      }).every((stage) => stage.width === 0),
    ).toBe(true)
  })
})

describe('double requestAnimationFrame estimate', () => {
  it('waits for exactly two callbacks and uses the clock at the second', async () => {
    const promise = estimateRenderOpportunity(new AbortController().signal)
    expect(raf).toHaveBeenCalledTimes(1)
    frames.get(1)!(16)
    expect(raf).toHaveBeenCalledTimes(2)
    now = 245.123
    frames.get(2)!(32)
    expect(await promise).toBe(245.123)
    expect(vi.getTimerCount()).toBe(0)
  })
  it('returns null immediately when hidden or unavailable', async () => {
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    expect(await estimateRenderOpportunity(new AbortController().signal)).toBeNull()
    expect(raf).not.toHaveBeenCalled()
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
    vi.stubGlobal('requestAnimationFrame', undefined)
    expect(await estimateRenderOpportunity(new AbortController().signal)).toBeNull()
  })
  it('cancels the outstanding second frame on visibility change', async () => {
    const promise = estimateRenderOpportunity(new AbortController().signal)
    frames.get(1)!(0)
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    document.dispatchEvent(new Event('visibilitychange'))
    expect(await promise).toBeNull()
    expect(caf).toHaveBeenCalledWith(2)
    expect(vi.getTimerCount()).toBe(0)
  })
  it('cancels on abort and ignores an already captured stale callback', async () => {
    const controller = new AbortController()
    const promise = estimateRenderOpportunity(controller.signal)
    const stale = frames.get(1)!
    controller.abort()
    expect(await promise).toBeNull()
    stale(0)
    expect(raf).toHaveBeenCalledTimes(1)
    expect(caf).toHaveBeenCalledWith(1)
    expect(vi.getTimerCount()).toBe(0)
  })
  it('has a bounded deadline even when a visible document never gets a frame', async () => {
    const promise = estimateRenderOpportunity(new AbortController().signal)
    await vi.advanceTimersByTimeAsync(250)
    expect(await promise).toBeNull()
    expect(caf).toHaveBeenCalledWith(1)
  })
  it.each([1, 2])(
    'rejects a late frame %i even if a busy main thread delayed the timeout',
    async (lateFrame) => {
      const promise = estimateRenderOpportunity(new AbortController().signal)
      if (lateFrame === 2) frames.get(1)!(0)
      now = 351
      frames.get(lateFrame)!(0)
      expect(await promise).toBeNull()
      expect(raf).toHaveBeenCalledTimes(lateFrame)
      expect(vi.getTimerCount()).toBe(0)
    },
  )
})

describe('Long Tasks collection', () => {
  it('includes the start boundary and excludes pre-start, end-boundary and later tasks without clipping a crossing task', () => {
    expect(
      summarizeLongTasks(
        [
          { startTime: 9, duration: 200 },
          { startTime: 10, duration: 70 },
          { startTime: 49, duration: 100 },
          { startTime: 50, duration: 90 },
          { startTime: 51, duration: 80 },
        ],
        10,
        50,
      ),
    ).toEqual({ longTaskCount: 2, totalLongTaskDuration: 170, longestTaskDuration: 100 })
  })
  it('does not reuse records or accept stale callbacks from a cancelled run', async () => {
    vi.stubGlobal('PerformanceObserver', ObserverMock)
    const old = observeLongTasks()
    const stale = ObserverMock.current
    old.cancel()
    const current = observeLongTasks()
    stale.deliver([{ startTime: 20, duration: 90 }])
    const pending = current.finish(10, 100, new AbortController().signal)
    await vi.advanceTimersByTimeAsync(100)
    expect((await pending).longTaskCount).toBe(0)
    expect(current.status).toBe('collected')
    expect(old.status).toBe('incomplete')
  })
  it('returns N/A when collection was interrupted before finalization, even after visibility returns', async () => {
    vi.stubGlobal('PerformanceObserver', ObserverMock)
    const collector = observeLongTasks()
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    document.dispatchEvent(new Event('visibilitychange'))
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
    expect((await collector.finish(10, 100, new AbortController().signal)).longTaskCount).toBeNull()
    expect(collector.status).toBe('incomplete')
  })
  it('does not claim zero when takeRecords fails or the collector alone is cancelled during delivery', async () => {
    vi.stubGlobal('PerformanceObserver', ObserverMock)
    const failed = observeLongTasks()
    ObserverMock.current.takeRecords.mockImplementation(() => {
      throw new Error('restricted')
    })
    expect((await failed.finish(10, 100, new AbortController().signal)).longTaskCount).toBeNull()
    expect(failed.status).toBe('incomplete')
    const cancelled = observeLongTasks()
    const pending = cancelled.finish(10, 100, new AbortController().signal)
    cancelled.cancel()
    expect((await pending).longTaskCount).toBeNull()
    expect(cancelled.status).toBe('incomplete')
  })
  it('includes full durations only for starts in [start, end), excludes unrelated/short entries, and deduplicates', () => {
    expect(
      summarizeLongTasks(
        [
          { startTime: 0, duration: 60 },
          { startTime: 20, duration: 70 },
          { startTime: 20, duration: 70 },
          { startTime: 50, duration: 50 },
          { startTime: -100, duration: 60 },
          { startTime: 12, duration: 49 },
        ],
        10,
        50,
      ),
    ).toEqual({ longTaskCount: 1, totalLongTaskDuration: 70, longestTaskDuration: 70 })
  })
  it('reports N/A when unsupported or observation fails', async () => {
    vi.stubGlobal('PerformanceObserver', undefined)
    expect(
      (await observeLongTasks().finish(10, 100, new AbortController().signal)).longTaskCount,
    ).toBeNull()
    vi.stubGlobal(
      'PerformanceObserver',
      class {
        static supportedEntryTypes = ['longtask']
        observe() {
          throw new Error('restricted')
        }
        disconnect() {}
      },
    )
    expect(
      (await observeLongTasks().finish(10, 100, new AbortController().signal)).longTaskCount,
    ).toBeNull()
  })
  it('accepts async delivery during the grace period and drains queued records before disconnect', async () => {
    vi.stubGlobal('PerformanceObserver', ObserverMock)
    const collector = observeLongTasks()
    expect(ObserverMock.current.observe).toHaveBeenCalledWith({ type: 'longtask', buffered: false })
    const promise = collector.finish(10, 100, new AbortController().signal)
    await vi.advanceTimersByTimeAsync(50)
    ObserverMock.current.deliver([
      { startTime: 80, duration: 60 },
      { startTime: 101, duration: 60 },
    ])
    ObserverMock.current.queue.push({ startTime: 20, duration: 70 } as PerformanceEntry)
    await vi.advanceTimersByTimeAsync(50)
    expect(await promise).toEqual({
      longTaskCount: 2,
      totalLongTaskDuration: 130,
      longestTaskDuration: 70,
    })
    expect(ObserverMock.current.takeRecords).toHaveBeenCalledTimes(2)
    expect(ObserverMock.current.disconnect).toHaveBeenCalledTimes(1)
  })
  it('returns measured zeros when supported and no tasks occurred', async () => {
    vi.stubGlobal('PerformanceObserver', ObserverMock)
    const promise = observeLongTasks().finish(10, 100, new AbortController().signal)
    await vi.advanceTimersByTimeAsync(100)
    expect(await promise).toEqual({
      longTaskCount: 0,
      totalLongTaskDuration: 0,
      longestTaskDuration: 0,
    })
  })
  it('aborts finalization without waiting for throttled timers or claiming a measured zero', async () => {
    vi.stubGlobal('PerformanceObserver', ObserverMock)
    const controller = new AbortController()
    const collector = observeLongTasks()
    const promise = collector.finish(10, 100, controller.signal)
    controller.abort()
    collector.cancel()
    expect((await promise).longTaskCount).toBeNull()
    expect(ObserverMock.current.disconnect).toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(0)
  })
  it('finishes hidden-tab collection as unavailable', async () => {
    vi.stubGlobal('PerformanceObserver', ObserverMock)
    const promise = observeLongTasks().finish(10, 100, new AbortController().signal)
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    document.dispatchEvent(new Event('visibilitychange'))
    expect((await promise).longTaskCount).toBeNull()
    expect(vi.getTimerCount()).toBe(0)
  })
})

it('retains only bounded own User Timing entries and never clears all application entries', () => {
  const mark = vi.fn(),
    measure = vi.fn(),
    clearMarks = vi.fn(),
    clearMeasures = vi.fn()
  vi.stubGlobal('performance', { now: () => 100, mark, measure, clearMarks, clearMeasures })
  for (let i = 0; i < 25; i++) {
    const timing = userTiming('baseline', `bounded-${i}`)
    timing.mark('fetch-start', 10)
    timing.measure('fetch', 10, 20)
  }
  expect(mark).toHaveBeenCalledWith('baseline:bounded-24:fetch-start', { startTime: 10 })
  expect(clearMarks).toHaveBeenCalled()
  expect(clearMeasures).toHaveBeenCalled()
  expect(
    clearMarks.mock.calls.every(
      (call) => call.length === 1 && String(call[0]).startsWith('baseline:bounded-'),
    ),
  ).toBe(true)
  expect(
    clearMeasures.mock.calls.every(
      (call) => call.length === 1 && String(call[0]).startsWith('baseline:bounded-'),
    ),
  ).toBe(true)
})
