/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import PaginationView from '@/experiments/pagination/PaginationView.vue'
import OrderPagination from '@/components/orders/OrderPagination.vue'
import { fetchMock } from './helpers/mock-orders'
import type { Order } from '@/types/order'

vi.mock('@/api/orders', async () => {
  const { timedFetchMock } = await import('./helpers/mock-orders')
  return { fetchOrders: timedFetchMock }
})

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

let wrapper: VueWrapper
const runButton = () => wrapper.get('[aria-label="Experiment controls"] button:first-child')
const resetButton = () => wrapper.get('[aria-label="Experiment controls"] button:last-child')
const pageButton = (label: string) =>
  wrapper.get(`nav[aria-label="Order pagination"] button[aria-label="${label}"]`)
const rowsMetric = () => wrapper.get('output[aria-label="Current rendered rows"]')
const rowIds = () => wrapper.findAll('tbody tr').map((row) => Number(row.get('td').text()))

async function load(orders: Order[]) {
  fetchMock.mockResolvedValueOnce(orders)
  wrapper = mount(PaginationView)
  await runButton().trigger('click')
  await flushPromises()
}

afterEach(() => {
  wrapper?.unmount()
  vi.resetAllMocks()
})

describe('client-side pagination experiment', () => {
  it('starts idle with zero rows and no request or invalid page labels', () => {
    wrapper = mount(PaginationView)
    expect(fetchMock).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('No data loaded.')
    expect(rowIds()).toEqual([])
    expect(rowsMetric().text()).toContain('0')
    expect(wrapper.find('[aria-label="Order pagination"]').exists()).toBe(false)
    expect(runButton().attributes('disabled')).toBeUndefined()
  })

  it('loads all 5,000 orders once and navigates to next, previous, first, last, and numbered pages', async () => {
    const orders = JSON.parse(readFileSync('public/data/orders.json', 'utf8')) as Order[]
    await load(orders)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0]![0]).toBeInstanceOf(AbortSignal)
    expect(wrapper.text()).toContain('5,000 orders loaded')
    expect(rowIds()).toEqual(orders.slice(0, 30).map((order) => order.id))
    expect(wrapper.findAll('tbody td')).toHaveLength(150)
    expect(wrapper.text()).toContain('Showing 1–30 of 5,000 orders')
    expect(wrapper.text()).toContain('Page 1 of 167')
    expect(rowsMetric().text()).toContain('30')
    expect(pageButton('First page').attributes('disabled')).toBeDefined()
    expect(pageButton('Previous page').attributes('disabled')).toBeDefined()
    await pageButton('Previous page').trigger('click')
    expect(rowIds()[0]).toBe(1001)

    await pageButton('Next page').trigger('click')
    await flushPromises()
    expect(rowIds()).toEqual(orders.slice(30, 60).map((order) => order.id))
    expect(wrapper.text()).toContain('Showing 31–60 of 5,000 orders')
    expect(pageButton('Go to page 2').attributes('aria-current')).toBe('page')
    await pageButton('Previous page').trigger('click')
    expect(rowIds()[0]).toBe(1001)
    await pageButton('Go to page 5').trigger('click')
    expect(rowIds()[0]).toBe(1121)
    expect(
      wrapper.findAll('button[aria-label^="Go to page"]').map((button) => button.text()),
    ).toEqual(['3', '4', '5', '6', '7'])

    await pageButton('Last page').trigger('click')
    await flushPromises()
    expect(rowIds()).toEqual(orders.slice(4980).map((order) => order.id))
    expect(rowIds()).toHaveLength(20)
    expect(rowsMetric().text()).toContain('20')
    expect(wrapper.get('output[aria-label="Initial rendered rows"]').text()).toBe('30')
    expect(wrapper.get('output[aria-label="Received records"]').text()).toBe('5,000')
    expect(wrapper.text()).toContain('Showing 4,981–5,000 of 5,000 orders')
    expect(wrapper.text()).toContain('Page 167 of 167')
    expect(
      wrapper.findAll('button[aria-label^="Go to page"]').map((button) => button.text()),
    ).toEqual(['163', '164', '165', '166', '167'])
    expect(pageButton('Next page').attributes('disabled')).toBeDefined()
    expect(pageButton('Last page').attributes('disabled')).toBeDefined()
    await pageButton('Next page').trigger('click')
    expect(rowIds()).toHaveLength(20)
    await pageButton('First page').trigger('click')
    expect(rowIds()).toHaveLength(30)
    expect(rowIds()[0]).toBe(1001)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(
      wrapper
        .findAll('[aria-label="Performance metrics"] p')
        .filter((p) => p.text() === 'Not measured'),
    ).toHaveLength(0)
  })

  it('can reach every one of the 167 pages without further requests or hidden DOM rows', async () => {
    await load(makeOrders(5000))
    const visited: number[] = []
    for (let page = 1; page <= 167; page++) {
      const ids = rowIds()
      expect(ids).toHaveLength(page === 167 ? 20 : 30)
      visited.push(...ids)
      expect(wrapper.findAll('button[aria-label^="Go to page"]').length).toBeLessThanOrEqual(5)
      expect(
        wrapper.findAll('nav[aria-label="Order pagination"] button[aria-current="page"]'),
      ).toHaveLength(1)
      if (page < 167) await pageButton('Next page').trigger('click')
    }
    expect(visited).toEqual(Array.from({ length: 5000 }, (_, index) => index + 1001))
    expect(fetchMock).toHaveBeenCalledTimes(1)
  }, 30000)

  it.each([1, 29, 30, 60])(
    'handles %i records with valid ranges and complete pages',
    async (count) => {
      await load(makeOrders(count))
      expect(wrapper.text()).toContain(`Showing 1–${Math.min(30, count)} of ${count} orders`)
      expect(wrapper.text()).toContain(`Page 1 of ${Math.ceil(count / 30)}`)
      await pageButton('Last page').trigger('click')
      expect(rowIds()).toHaveLength(count % 30 || 30)
      expect(pageButton('Next page').attributes('disabled')).toBeDefined()
      expect(fetchMock).toHaveBeenCalledTimes(1)
    },
  )

  it('handles an empty successful response without ranges or Page 1 of 0', async () => {
    await load([])
    expect(wrapper.text()).toContain('No orders available.')
    expect(wrapper.text()).toContain('0 orders loaded')
    expect(rowsMetric().text()).toContain('0')
    expect(rowIds()).toEqual([])
    expect(wrapper.find('[aria-label="Order pagination"]').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('Page 1 of 0')
  })

  it('rejects invalid page changes and resets only vertical scroll on a valid change', async () => {
    await load(makeOrders(95))
    const pagination = wrapper.findComponent(OrderPagination)
    for (const page of [0, -1, 5, 1.5, NaN, Infinity]) {
      pagination.vm.$emit('change', page)
      await flushPromises()
      expect(rowIds()[0]).toBe(1001)
    }
    const viewport = wrapper.get('.orders-viewport').element
    viewport.scrollTop = 100
    viewport.scrollLeft = 80
    await pageButton('Next page').trigger('click')
    await flushPromises()
    expect(viewport.scrollTop).toBe(0)
    expect(viewport.scrollLeft).toBe(80)
    expect(rowIds()[0]).toBe(1031)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('blocks duplicate runs while loading and leaves Reset available', async () => {
    const request = deferredOrders()
    fetchMock.mockReturnValueOnce(request.promise)
    wrapper = mount(PaginationView)
    await runButton().trigger('click')
    expect(wrapper.get('[role="status"]').text()).toBe('Loading orders…')
    expect(runButton().attributes('disabled')).toBeDefined()
    expect(resetButton().attributes('disabled')).toBeUndefined()
    expect(rowsMetric().text()).toContain('0')
    await runButton().trigger('click')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    request.resolve(makeOrders(45))
    await flushPromises()
    expect(rowIds()).toHaveLength(30)
  })

  it('reports an error, supports retry, and clears errors on Reset', async () => {
    fetchMock
      .mockRejectedValueOnce(new Error('Offline'))
      .mockResolvedValueOnce(makeOrders(35))
      .mockRejectedValueOnce(new Error('HTTP 500'))
    wrapper = mount(PaginationView)
    await runButton().trigger('click')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('Unable to load orders')
    expect(runButton().attributes('disabled')).toBeUndefined()
    expect(rowsMetric().text()).toContain('0')
    await runButton().trigger('click')
    await flushPromises()
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(rowIds()).toHaveLength(30)
    await runButton().trigger('click')
    await flushPromises()
    expect(wrapper.find('[role="alert"]').exists()).toBe(true)
    await resetButton().trigger('click')
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('No data loaded.')
  })

  it('resets results and scroll, then refetches only after old DOM rows are removed', async () => {
    await load(makeOrders(90))
    await pageButton('Last page').trigger('click')
    await flushPromises()
    expect(rowIds()[0]).toBe(1061)
    const oldTable = wrapper.get('table').element
    const oldRow = wrapper.get('tbody tr').element
    fetchMock.mockImplementationOnce(async () => {
      expect(rowIds()).toEqual([])
      expect(wrapper.get('table').element).not.toBe(oldTable)
      expect(wrapper.find('[aria-label="Order pagination"]').exists()).toBe(false)
      return makeOrders(35)
    })
    await runButton().trigger('click')
    await flushPromises()
    expect(rowIds()[0]).toBe(1001)
    expect(wrapper.text()).toContain('Page 1 of 2')
    expect(wrapper.get('tbody tr').element).not.toBe(oldRow)
    expect(fetchMock).toHaveBeenCalledTimes(2)
    wrapper.get('.orders-viewport').element.scrollTop = 100
    wrapper.get('.orders-viewport').element.scrollLeft = 80
    await resetButton().trigger('click')
    expect(rowIds()).toEqual([])
    expect(rowsMetric().text()).toContain('0')
    expect(wrapper.get('.orders-viewport').element.scrollTop).toBe(0)
    expect(wrapper.get('.orders-viewport').element.scrollLeft).toBe(0)
    expect(wrapper.find('[aria-label="Order pagination"]').exists()).toBe(false)
  })

  it('aborts on Reset and ignores an old success while a new run is loading', async () => {
    const oldRequest = deferredOrders()
    const newRequest = deferredOrders()
    fetchMock.mockReturnValueOnce(oldRequest.promise).mockReturnValueOnce(newRequest.promise)
    wrapper = mount(PaginationView)
    await runButton().trigger('click')
    const oldSignal = fetchMock.mock.calls[0]![0]!
    await resetButton().trigger('click')
    expect(oldSignal.aborted).toBe(true)
    await runButton().trigger('click')
    oldRequest.resolve(makeOrders(5000))
    await flushPromises()
    expect(rowIds()).toEqual([])
    expect(runButton().attributes('aria-busy')).toBe('true')
    newRequest.resolve(makeOrders(12))
    await flushPromises()
    expect(rowIds()).toHaveLength(12)
    expect(wrapper.text()).toContain('Page 1 of 1')
  })

  it('ignores a stale error after Reset', async () => {
    const request = deferredOrders()
    fetchMock.mockReturnValueOnce(request.promise)
    wrapper = mount(PaginationView)
    await runButton().trigger('click')
    await resetButton().trigger('click')
    request.reject(new Error('Late error'))
    await flushPromises()
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('No data loaded.')
    expect(rowsMetric().text()).toContain('0')
  })

  it('aborts on unmount and discards a late response after leaving the route', async () => {
    const request = deferredOrders()
    fetchMock.mockReturnValueOnce(request.promise)
    wrapper = mount(PaginationView)
    await runButton().trigger('click')
    const signal = fetchMock.mock.calls[0]![0]!
    wrapper.unmount()
    expect(signal.aborted).toBe(true)
    request.resolve(makeOrders(60))
    await flushPromises()
  })
})
