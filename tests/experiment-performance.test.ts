import { defineComponent, h, nextTick, ref, type Ref } from 'vue'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useExperimentPerformance } from '@/composables/useExperimentPerformance'
import { fetchOrders } from '@/api/orders'
import type { Order } from '@/types/order'
import type { ExperimentType } from '@/types/performance'
import * as utilities from '@/utils/performance'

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

function host(experiment: ExperimentType = 'baseline', waitForDom?: () => Promise<void>) {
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
      expect(session.error.value).toContain('could not load')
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
    vi.spyOn(utilities, 'observeLongTasks').mockReturnValue({ cancel, finish: vi.fn() })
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
