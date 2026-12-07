import { defineComponent, h, nextTick, ref, type Ref } from 'vue'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useExperimentPerformance } from '@/composables/useExperimentPerformance'
import { fetchOrders } from '@/api/orders'
import type { Order } from '@/types/order'
import type { ExperimentType } from '@/types/performance'
import * as utilities from '@/utils/performance'
import { useExperimentResults } from '@/composables/useExperimentResults'
import { resizeEntry } from './helpers/resize-entry'

vi.mock('@/api/orders', () => ({ fetchOrders: vi.fn() }))
const fetchMock = vi.mocked(fetchOrders)
const records: Order[] = [
  { id: 1001, customer: 'Emma Smith', product: 'Lamp', amount: 20, status: 'completed' },
]
let wrapper: VueWrapper
let session: ReturnType<typeof useExperimentPerformance>
let orders: Ref<Order[]>
let now = 100
let receivedSignal: AbortSignal | undefined

function host(
  experiment: ExperimentType = 'baseline',
  waitForDom?: () => Promise<void>,
  getContainer?: () => HTMLElement,
) {
  wrapper = mount(
    defineComponent({
      setup() {
        orders = ref<Order[]>([])
        session = useExperimentPerformance(experiment, {
          clear: () => {
            orders.value = []
          },
          apply: (value) => {
            orders.value = value
            now += 10
          },
          renderedRows: () => {
            expect(wrapper.findAll('p')).toHaveLength(orders.value.length)
            return orders.value.length
          },
          waitForDom,
          getContainer,
        })
        return () =>
          h(
            'div',
            orders.value.map((order) => h('p', { key: order.id }, order.id)),
          )
      },
    }),
  )
}

beforeEach(() => {
  now = 100
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
  vi.stubGlobal('requestAnimationFrame', undefined)
  vi.stubGlobal('PerformanceObserver', undefined)
  fetchMock.mockImplementation(async (signal, onTiming) => {
    receivedSignal = signal
    expect(wrapper.findAll('p')).toHaveLength(0)
    const start = now + 1
    onTiming?.({
      url: 'http://localhost/data/orders.json',
      fetchStart: start,
      bodyReady: start + 20,
      jsonParsingStart: start + 21,
      jsonParsed: start + 23,
    })
    now = start + 24
    return [...records]
  })
})
afterEach(() => {
  wrapper?.unmount()
  vi.restoreAllMocks()
  vi.resetAllMocks()
  vi.unstubAllGlobals()
})

describe('shared experiment measurement lifecycle', () => {
  it('rejects a manual measurement rather than claiming comparable results without container monitoring', async () => {
    vi.stubGlobal('ResizeObserver', undefined)
    host('virtualization', undefined, () => document.createElement('div'))
    await session.run()
    expect(session.state.value).toBe('error')
    expect(session.error.value).toBe('experiments.errors.sizeUnavailable')
    expect(session.result.value).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })
  it.each(['baseline', 'pagination', 'virtualization'] as const)(
    'fixes %s Long Tasks to fetchStart/domReady whether rAF is available or not',
    async (experiment) => {
      host(experiment)
      const finish = vi
        .fn()
        .mockResolvedValue({ longTaskCount: 0, totalLongTaskDuration: 0, longestTaskDuration: 0 })
      vi.spyOn(utilities, 'observeLongTasks').mockImplementation(() => ({
        finish,
        cancel: vi.fn(),
        status: 'collected',
      }))
      const estimate = vi
        .spyOn(utilities, 'estimateRenderOpportunity')
        .mockResolvedValueOnce(900)
        .mockResolvedValueOnce(null)
      for (let i = 0; i < 2; i++) {
        await session.run()
        const result = session.result.value!
        expect(finish).toHaveBeenLastCalledWith(
          result.timing.fetchStart,
          result.timing.domReady,
          expect.any(AbortSignal),
        )
        expect(result.longTaskMethodology).toMatchObject({
          version: '2',
          start: 'fetchStart',
          end: 'domReady',
          inclusion: 'start-inclusive-end-exclusive',
        })
      }
      expect(estimate).toHaveBeenCalledTimes(2)
    },
  )

  it.each(['viewport', 'container'] as const)(
    'rejects a manual virtual run when %s changes before DOM Ready, then allows a retry',
    async (kind) => {
      let width = 800
      let resized!: () => void
      const container = document.createElement('div')
      const disconnected = vi.fn()
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(callback: ResizeObserverCallback) {
            resized = () =>
              callback([resizeEntry(container, width, 360)], this as unknown as ResizeObserver)
          }
          observe() {
            queueMicrotask(resized)
          }
          disconnect = disconnected
        },
      )
      vi.spyOn(container, 'getBoundingClientRect').mockImplementation(
        () => ({ width, height: 360 }) as DOMRect,
      )
      let release!: () => void
      host(
        'virtualization',
        () =>
          new Promise<void>((done) => {
            release = done
          }),
        () => container,
      )
      const pending = session.run()
      await flushPromises()
      if (kind === 'container') {
        width = 900
        resized()
      } else {
        vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(700)
        window.dispatchEvent(new Event('resize'))
      }
      expect(session.error.value).toBe('experiments.errors.resized')
      expect(receivedSignal!.aborted).toBe(true)
      release()
      await pending
      expect(session.result.value).toBeNull()
      expect(orders.value).toHaveLength(0)
      expect(disconnected).toHaveBeenCalled()
      const retry = session.run()
      await flushPromises()
      release()
      await retry
      expect(session.state.value).toBe('success')
    },
  )

  it('does not cancel or mutate a DOM-complete manual result when dimensions change during observer finalization or later', async () => {
    host()
    let release!: () => void
    vi.spyOn(utilities, 'observeLongTasks').mockReturnValue({
      status: 'collected',
      cancel: vi.fn(),
      finish: () =>
        new Promise((done) => {
          release = () =>
            done({ longTaskCount: 0, totalLongTaskDuration: 0, longestTaskDuration: 0 })
        }),
    })
    const pending = session.run()
    await flushPromises()
    vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(700)
    window.dispatchEvent(new Event('resize'))
    release()
    await pending
    expect(session.state.value).toBe('success')
    const saved = JSON.stringify(session.result.value)
    const stored = JSON.stringify(useExperimentResults().latest.value.baseline)
    window.dispatchEvent(new Event('resize'))
    await nextTick()
    expect(JSON.stringify(session.result.value)).toBe(saved)
    expect(JSON.stringify(useExperimentResults().latest.value.baseline)).toBe(stored)
  })

  it.each(['baseline', 'pagination', 'virtualization'] as const)(
    'validates %s with a fresh observer entry without reading layout after the patch',
    async (experiment) => {
      const container = document.createElement('div')
      const rect = vi.spyOn(container, 'getBoundingClientRect').mockReturnValue({
        width: 800,
        height: 360,
      } as DOMRect)
      const callbacks: ResizeObserverCallback[] = []
      const disconnect = vi.fn()
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(callback: ResizeObserverCallback) {
            callbacks.push(callback)
          }
          observe() {}
          disconnect = disconnect
        },
      )
      const deliver = (index: number, width: number) =>
        callbacks[index]!([resizeEntry(container, width, 360)], {} as ResizeObserver)
      host(experiment, undefined, () => container)
      const rejected = session.run()
      await flushPromises()
      expect(callbacks).toHaveLength(2)
      expect(session.state.value).toBe('loading')
      // The DOM patch finished before the browser reported the changed size.
      deliver(1, 900)
      await rejected
      expect(session.error.value).toBe('experiments.errors.resized')
      expect(session.result.value).toBeNull()
      expect(rect).toHaveBeenCalledTimes(1)

      const retry = session.run()
      await flushPromises()
      deliver(0, 900)
      deliver(1, 900)
      const domReady = now
      now += 20
      deliver(3, 800)
      await retry
      expect(session.state.value).toBe('success')
      expect(session.result.value?.timing.domReady).toBe(domReady)
      expect(rect).toHaveBeenCalledTimes(2)
      const saved = useExperimentResults().latest.value[experiment]
      deliver(2, 900)
      window.dispatchEvent(new Event('resize'))
      expect(useExperimentResults().latest.value[experiment]).toBe(saved)
      expect(session.state.value).toBe('success')

      const cancelled = session.run()
      await flushPromises()
      session.reset()
      await cancelled
      deliver(5, 800)
      expect(session.state.value).toBe('idle')
      expect(useExperimentResults().latest.value[experiment]).toBe(saved)
      expect(disconnect).toHaveBeenCalledTimes(6)
    },
  )

  it('rejects a run when the fresh size sample never arrives', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    try {
      vi.stubGlobal(
        'ResizeObserver',
        class {
          observe() {}
          disconnect() {}
        },
      )
      host('baseline', undefined, () => document.createElement('div'))
      const pending = session.run()
      await flushPromises()
      await vi.advanceTimersByTimeAsync(1000)
      await pending
      expect(session.error.value).toBe('experiments.errors.sizeUnavailable')
      expect(session.result.value).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it.each(['baseline', 'pagination', 'virtualization'] as const)(
    'uses the same DOM boundaries for %s and publishes only a completed snapshot',
    async (experiment) => {
      host(experiment)
      expect(session.result.value).toBeNull()
      await session.run()
      expect(session.state.value).toBe('success')
      expect(session.result.value).toMatchObject({
        experiment,
        receivedRecords: 1,
        renderedRows: 1,
        fetchAndReadDuration: 20,
        jsonParsingDuration: 2,
        domUpdateDuration: 10,
        timeToDomReady: 34,
        estimatedRenderOpportunity: null,
        longTaskCount: null,
      })
      expect(receivedSignal).toBeInstanceOf(AbortSignal)
      const snapshot = session.result.value!
      orders.value.push({ ...records[0]!, id: 1002 })
      await nextTick()
      expect(snapshot.renderedRows).toBe(1)
      const firstId = snapshot.runId
      await session.run()
      expect(session.result.value!.runId).not.toBe(firstId)
      expect(fetchMock).toHaveBeenCalledTimes(2)
    },
  )

  it('includes virtual-window readiness in DOM timing without a layout query', async () => {
    host('virtualization', async () => {
      await nextTick()
      now += 5
    })
    await session.run()
    expect(session.result.value!.domUpdateDuration).toBe(15)
    expect(session.result.value!.timeToDomReady).toBe(39)
  })

  it.each([new TypeError('Network failed'), new SyntaxError('Invalid JSON')])(
    'does not publish failed requests: %s',
    async (error) => {
      host()
      fetchMock.mockRejectedValueOnce(error)
      await session.run()
      expect(session.state.value).toBe('error')
      expect(session.result.value).toBeNull()
      expect(session.error.value).toBe('experiments.errors.load')
      expect(session.diagnostic.value).toBe(error)
      session.reset()
      expect(session.error.value).toBeNull()
      expect(session.state.value).toBe('idle')
    },
  )

  it('ignores a late response after Reset and prevents duplicate active requests', async () => {
    host()
    let resolve!: (orders: Order[]) => void
    fetchMock.mockImplementationOnce((signal) => {
      receivedSignal = signal
      return new Promise((done) => {
        resolve = done
      })
    })
    const pending = session.run()
    await flushPromises()
    await session.run()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    session.reset()
    expect(receivedSignal!.aborted).toBe(true)
    resolve(records)
    await pending
    expect(session.result.value).toBeNull()
    expect(session.state.value).toBe('idle')
    expect(wrapper.findAll('p')).toHaveLength(0)
  })

  it('cancels frame callbacks and observers on Reset without publishing stale values', async () => {
    host()
    const cancel = vi.fn()
    vi.spyOn(utilities, 'observeLongTasks').mockReturnValue({
      cancel,
      finish: vi.fn(),
      status: 'incomplete',
    })
    const raf = vi.fn(() => 42),
      caf = vi.fn()
    vi.stubGlobal('requestAnimationFrame', raf)
    vi.stubGlobal('cancelAnimationFrame', caf)
    const pending = session.run()
    await flushPromises()
    expect(raf).toHaveBeenCalledTimes(1)
    expect(session.result.value).toBeNull()
    session.reset()
    await pending
    expect(caf).toHaveBeenCalledWith(42)
    expect(cancel).toHaveBeenCalled()
    expect(session.result.value).toBeNull()
  })

  it('finishes a run with N/A estimate if its tab becomes hidden', async () => {
    host()
    vi.stubGlobal(
      'requestAnimationFrame',
      vi.fn(() => 7),
    )
    vi.stubGlobal('cancelAnimationFrame', vi.fn())
    const pending = session.run()
    await flushPromises()
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    document.dispatchEvent(new Event('visibilitychange'))
    await pending
    expect(session.state.value).toBe('success')
    expect(session.result.value!.estimatedRenderOpportunity).toBeNull()
  })

  it('aborts on unmount and never publishes an old error over a newer run', async () => {
    host()
    let reject!: (error: Error) => void
    fetchMock.mockImplementationOnce((signal) => {
      receivedSignal = signal
      return new Promise((_, fail) => {
        reject = fail
      })
    })
    const pending = session.run()
    await flushPromises()
    wrapper.unmount()
    expect(receivedSignal!.aborted).toBe(true)
    reject(new Error('Late'))
    await pending
    expect(session.result.value).toBeNull()
  })
})
