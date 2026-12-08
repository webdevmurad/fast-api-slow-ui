import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import VirtualizationView from '@/experiments/virtualization/VirtualizationView.vue'
import VirtualizedOrdersTable from '@/components/orders/VirtualizedOrdersTable.vue'
import { fetchMock } from './helpers/mock-orders'
import type { Order } from '@/types/order'
import { deliverFixtureSize } from './helpers/resize-entry'

vi.mock('@/api/orders', async () => {
  const { timedFetchMock } = await import('./helpers/mock-orders')
  return { fetchOrders: timedFetchMock }
})

class ResizeObserverMock {
  static instances: ResizeObserverMock[] = []
  observe = vi.fn((target: Element, options?: ResizeObserverOptions) => {
    if (options?.box === 'border-box') deliverFixtureSize(this.callback, target)
  })
  disconnect = vi.fn()
  private callback: ResizeObserverCallback
  constructor(callback: ResizeObserverCallback) {
    this.callback = callback
    ResizeObserverMock.instances.push(this)
  }
  resize() {
    this.callback([], this as unknown as ResizeObserver)
  }
}

// Select the table observer by its target, independently of measurement guards.
const tableObserver = () =>
  ResizeObserverMock.instances.find((observer) =>
    observer.observe.mock.calls.some(([target]) => (target as Element).matches('.orders-viewport')),
  )!

let viewportHeight = 360
let headerHeight = 40
let heightReads = 0
let wrapper: VueWrapper

function makeOrders(count: number): Order[] {
  return Array.from({ length: count }, (_, index) => ({
    id: 1001 + index,
    customer: 'Emma Smith',
    product: 'Desk Lamp',
    amount: 39.95,
    status: 'completed',
  }))
}

function deferredOrders() {
  let resolve!: (orders: Order[]) => void
  let reject!: (error: Error) => void
  const promise = new Promise<Order[]>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise
    reject = rejectPromise
  })
  return { promise, resolve, reject }
}

const dataRows = () => wrapper.findAll('tbody tr:not([aria-hidden="true"])')
const rowIds = () => dataRows().map((row) => Number(row.get('td').text()))
const runButton = () => wrapper.get('[aria-label="Experiment controls"] button:first-child')
const resetButton = () => wrapper.get('[aria-label="Experiment controls"] button:last-child')
const rowsMetric = () => wrapper.get('output[aria-label="Current rendered rows"]')

async function load(count = 5000) {
  fetchMock.mockResolvedValueOnce(makeOrders(count))
  wrapper = mount(VirtualizationView)
  await runButton().trigger('click')
  await flushPromises()
}

async function scroll(scrollTop: number) {
  wrapper.get('.orders-viewport').element.scrollTop = scrollTop
  await wrapper.get('.orders-viewport').trigger('scroll')
  await flushPromises()
}

beforeEach(() => {
  viewportHeight = 360
  headerHeight = 40
  heightReads = 0
  ResizeObserverMock.instances = []
  vi.stubGlobal('ResizeObserver', ResizeObserverMock)
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockImplementation(function (this: Element) {
    heightReads++
    return this.classList.contains('orders-viewport') ? viewportHeight : 0
  })
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (
    this: HTMLElement,
  ) {
    heightReads++
    return this.tagName === 'THEAD' ? headerHeight : 0
  })
})

afterEach(() => {
  wrapper?.unmount()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.resetAllMocks()
})

describe('custom virtual scrolling', () => {
  it('starts idle without fetching or creating observers', () => {
    wrapper = mount(VirtualizationView)
    expect(fetchMock).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('No data loaded.')
    expect(dataRows()).toHaveLength(0)
    expect(rowsMetric().text()).toContain('0')
    expect(ResizeObserverMock.instances).toHaveLength(0)
  })

  it('fetches all orders once and renders only the initial window plus two hidden spacers', async () => {
    await load()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(rowIds()).toEqual(Array.from({ length: 13 }, (_, index) => index + 1001))
    expect(wrapper.findAll('tbody tr')).toHaveLength(15)
    expect(wrapper.findAll('tr[aria-hidden="true"]')).toHaveLength(2)
    expect(wrapper.findAll('.virtual-spacer td').map((cell) => cell.attributes('colspan'))).toEqual(
      ['5', '5'],
    )
    expect(wrapper.get('table').attributes('aria-rowcount')).toBe('5001')
    expect(dataRows()[0]!.attributes('aria-rowindex')).toBe('2')
    expect(rowsMetric().text()).toContain('13')
    expect(wrapper.text()).toContain('5,000 orders loaded')
    expect(tableObserver().observe).toHaveBeenCalledTimes(2)
    expect(
      dataRows()[0]!
        .findAll('td')
        .map((cell) => cell.text()),
    ).toEqual(['1001', 'Emma Smith', 'Desk Lamp', '$39.95', 'Completed'])
  })

  it('updates at middle/end/start without network requests or scroll-time layout measurements', async () => {
    await load()
    const previousReads = heightReads
    await scroll(100000)
    expect(dataRows()).toHaveLength(18)
    expect(rowIds()[0]).toBe(3496)
    expect(rowIds().at(-1)).toBe(3513)
    expect(wrapper.findAll('.virtual-spacer')[0]!.attributes('style')).toContain('99800px')
    expect(wrapper.findAll('.virtual-spacer')[1]!.attributes('style')).toContain('99480px')
    expect(rowsMetric().text()).toContain('18')
    expect(wrapper.get('output[aria-label="Initial rendered rows"]').text()).toBe('13')
    await scroll(999999)
    expect(rowIds().at(-1)).toBe(6000)
    expect(dataRows()).toHaveLength(13)
    expect(wrapper.get('.orders-viewport').element.scrollTop).toBe(199680)
    expect(wrapper.findAll('.virtual-spacer')[1]!.attributes('style')).toContain('0px')
    await scroll(-100)
    expect(rowIds()[0]).toBe(1001)
    expect(wrapper.get('.orders-viewport').element.scrollTop).toBe(0)
    expect(heightReads).toBe(previousReads)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('uses the latest scroll position during a burst and covers partial rows', async () => {
    await load()
    const element = wrapper.get('.orders-viewport').element
    for (const top of [40, 10000, 199680, 401]) {
      element.scrollTop = top
      element.dispatchEvent(new Event('scroll'))
    }
    await flushPromises()
    expect(rowIds()).toEqual(Array.from({ length: 19 }, (_, index) => 1006 + index))
    expect(rowsMetric().text()).toContain('19')
  })

  it('reacts to container/header resizing, including a hidden container becoming visible', async () => {
    viewportHeight = 0
    await load()
    expect(dataRows()).toHaveLength(0)
    viewportHeight = 360
    tableObserver().resize()
    await flushPromises()
    expect(dataRows()).toHaveLength(13)
    viewportHeight = 240
    tableObserver().resize()
    await flushPromises()
    expect(dataRows()).toHaveLength(10)
    viewportHeight = 360
    headerHeight = 80
    tableObserver().resize()
    await flushPromises()
    expect(dataRows()).toHaveLength(12)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it.each([0, 1, 3, 8, 13])(
    'handles %i records without invalid spacers or hidden extra data',
    async (count) => {
      await load(count)
      expect(dataRows()).toHaveLength(count)
      expect(wrapper.findAll('.virtual-spacer')).toHaveLength(2)
      expect(rowsMetric().text()).toContain(`${count}`)
      if (count === 0) expect(wrapper.text()).toContain('No orders available.')
    },
  )

  it('clamps the scroll offset when data shrinks', async () => {
    wrapper = mount(VirtualizedOrdersTable, { props: { orders: makeOrders(5000) } })
    await flushPromises()
    await scroll(199680)
    await wrapper.setProps({ orders: makeOrders(3) })
    await flushPromises()
    expect(wrapper.get('.orders-viewport').element.scrollTop).toBe(0)
    expect(rowIds()).toEqual([1001, 1002, 1003])
  })

  it('resets scroll/results and disconnects observers and listeners', async () => {
    await load()
    await scroll(100000)
    const element = wrapper.get('.orders-viewport').element
    const removeListener = vi.spyOn(element, 'removeEventListener')
    const observer = tableObserver()
    await resetButton().trigger('click')
    await flushPromises()
    expect(observer.disconnect).toHaveBeenCalledTimes(1)
    expect(removeListener).toHaveBeenCalledWith('scroll', expect.any(Function))
    expect(wrapper.findAll('tbody tr')).toHaveLength(0)
    expect(wrapper.get('.orders-viewport').element.scrollTop).toBe(0)
    expect(rowsMetric().text()).toContain('0')
    expect(wrapper.text()).toContain('No data loaded.')
  })

  it('recreates the table before refetching and starts the next run at the top', async () => {
    await load()
    await scroll(100000)
    const oldTable = wrapper.get('table').element
    const observer = tableObserver()
    fetchMock.mockImplementationOnce(async () => {
      expect(dataRows()).toHaveLength(0)
      expect(wrapper.get('table').element).not.toBe(oldTable)
      expect(observer.disconnect).toHaveBeenCalledTimes(1)
      return makeOrders(100)
    })
    await runButton().trigger('click')
    await flushPromises()
    expect(rowIds()[0]).toBe(1001)
    expect(dataRows()).toHaveLength(13)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('shows errors and supports retry', async () => {
    fetchMock.mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce(makeOrders(3))
    wrapper = mount(VirtualizationView)
    await runButton().trigger('click')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('Unable to load orders')
    await resetButton().trigger('click')
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    await runButton().trigger('click')
    await flushPromises()
    expect(dataRows()).toHaveLength(3)
  })

  it('aborts on Reset and ignores an old response during a new run', async () => {
    const old = deferredOrders()
    const current = deferredOrders()
    fetchMock.mockReturnValueOnce(old.promise).mockReturnValueOnce(current.promise)
    wrapper = mount(VirtualizationView)
    await runButton().trigger('click')
    await runButton().trigger('click')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(resetButton().attributes('disabled')).toBeUndefined()
    const signal = fetchMock.mock.calls[0]![0]!
    await resetButton().trigger('click')
    expect(signal.aborted).toBe(true)
    await runButton().trigger('click')
    old.resolve(makeOrders(5000))
    await flushPromises()
    expect(dataRows()).toHaveLength(0)
    expect(runButton().attributes('aria-busy')).toBe('true')
    current.resolve(makeOrders(3))
    await flushPromises()
    expect(dataRows()).toHaveLength(3)
  })

  it('ignores a stale error after Reset', async () => {
    const request = deferredOrders()
    fetchMock.mockReturnValueOnce(request.promise)
    wrapper = mount(VirtualizationView)
    await runButton().trigger('click')
    await resetButton().trigger('click')
    request.reject(new Error('Late error'))
    await flushPromises()
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(rowsMetric().text()).toContain('0')
  })

  it('cleans up on unmount and aborts unfinished requests', async () => {
    await load()
    const observer = tableObserver()
    wrapper.unmount()
    expect(observer.disconnect).toHaveBeenCalledTimes(1)
    const request = deferredOrders()
    fetchMock.mockReturnValueOnce(request.promise)
    wrapper = mount(VirtualizationView)
    await runButton().trigger('click')
    const signal = fetchMock.mock.calls.at(-1)![0]!
    wrapper.unmount()
    expect(signal.aborted).toBe(true)
    request.resolve(makeOrders(5000))
    await flushPromises()
  })
})
