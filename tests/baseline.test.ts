/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { mount, flushPromises, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import BaselineView from '@/experiments/baseline/BaselineView.vue'
import { fetchMock } from './helpers/mock-orders'
import type { Order } from '@/types/order'

vi.mock('@/api/orders', async () => {
  const { timedFetchMock } = await import('./helpers/mock-orders')
  return { fetchOrders: timedFetchMock }
})

const mockOrders: Order[] = [
  { id: 1001, customer: 'Emma Smith', product: 'Monitor', amount: 1234.5, status: 'completed' },
  { id: 1002, customer: 'James Brown', product: 'Keyboard', amount: 45, status: 'pending' },
  { id: 1003, customer: 'Olivia Wilson', product: 'Desk Lamp', amount: 19.99, status: 'cancelled' },
]

function deferredOrders() {
  let resolve!: (value: Order[]) => void
  let reject!: (reason: Error) => void
  const promise = new Promise<Order[]>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise
    reject = rejectPromise
  })
  return { promise, resolve, reject }
}

let wrapper: VueWrapper
const runButton = () => wrapper.get('[aria-label="Experiment controls"] button:first-child')
const resetButton = () => wrapper.get('[aria-label="Experiment controls"] button:last-child')
const renderedRowsMetric = () => wrapper.get('output[aria-label="Current rendered rows"]')

afterEach(() => {
  wrapper?.unmount()
  vi.resetAllMocks()
})

describe('Baseline experiment', () => {
  it('starts idle without fetching and keeps controls available', () => {
    wrapper = mount(BaselineView)
    expect(fetchMock).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('No data loaded.')
    expect(wrapper.findAll('tbody tr')).toHaveLength(0)
    expect(runButton().attributes('disabled')).toBeUndefined()
    expect(resetButton().attributes('disabled')).toBeUndefined()
    expect(renderedRowsMetric().text()).toContain('0')
  })

  it('shows loading, prevents duplicate runs, and renders every returned order', async () => {
    const request = deferredOrders()
    fetchMock.mockReturnValueOnce(request.promise)
    wrapper = mount(BaselineView)
    await runButton().trigger('click')

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0]![0]).toBeInstanceOf(AbortSignal)
    expect(wrapper.get('[role="status"]').text()).toBe('Loading orders…')
    expect(runButton().attributes('disabled')).toBeDefined()
    expect(resetButton().attributes('disabled')).toBeUndefined()
    await runButton().trigger('click')
    expect(fetchMock).toHaveBeenCalledTimes(1)

    request.resolve(mockOrders)
    await flushPromises()
    expect(wrapper.find('[role="status"]').exists()).toBe(false)
    expect(wrapper.findAll('tbody tr')).toHaveLength(3)
    expect(wrapper.findAll('tbody td')).toHaveLength(15)
    expect(wrapper.findAll('thead th').map((header) => header.text())).toEqual([
      'ID',
      'Customer',
      'Product',
      'Amount',
      'Status',
    ])
    expect(
      wrapper.findAll('tbody tr').map((row) => row.findAll('td').map((cell) => cell.text())),
    ).toEqual([
      ['1001', 'Emma Smith', 'Monitor', '$1,234.50', 'Completed'],
      ['1002', 'James Brown', 'Keyboard', '$45.00', 'Pending'],
      ['1003', 'Olivia Wilson', 'Desk Lamp', '$19.99', 'Cancelled'],
    ])
    expect(wrapper.text()).toContain('3 orders loaded')
    expect(renderedRowsMetric().text()).toContain('3')
    expect(wrapper.get('output[aria-label="Initial rendered rows"]').text()).toBe('3')
    expect(
      wrapper
        .findAll('[aria-label="Performance metrics"] p')
        .filter((p) => p.text() === 'Not measured'),
    ).toHaveLength(0)
    expect(runButton().attributes('disabled')).toBeUndefined()
  })

  it('shows a useful error and allows retrying', async () => {
    fetchMock.mockRejectedValueOnce(new Error('HTTP 500')).mockResolvedValueOnce(mockOrders)
    wrapper = mount(BaselineView)
    await runButton().trigger('click')
    await flushPromises()
    expect(wrapper.get('[role="alert"]').text()).toContain('Unable to load orders')
    expect(wrapper.text()).toContain('run the experiment again')
    expect(wrapper.findAll('tbody tr')).toHaveLength(0)
    expect(runButton().attributes('disabled')).toBeUndefined()
    await runButton().trigger('click')
    await flushPromises()
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(wrapper.findAll('tbody tr')).toHaveLength(3)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('resets results, scroll position, metrics, and errors to idle', async () => {
    fetchMock.mockResolvedValueOnce(mockOrders).mockRejectedValueOnce(new Error('Offline'))
    wrapper = mount(BaselineView)
    await runButton().trigger('click')
    await flushPromises()
    const resultViewport = wrapper.get('[role="region"]').element
    resultViewport.scrollTop = 100
    resultViewport.scrollLeft = 100
    await resetButton().trigger('click')
    expect(wrapper.findAll('tbody tr')).toHaveLength(0)
    expect(wrapper.text()).toContain('No data loaded.')
    expect(wrapper.get('[role="region"]').element.scrollTop).toBe(0)
    expect(wrapper.get('[role="region"]').element.scrollLeft).toBe(0)
    expect(renderedRowsMetric().text()).toContain('0')
    await runButton().trigger('click')
    await flushPromises()
    expect(wrapper.find('[role="alert"]').exists()).toBe(true)
    await resetButton().trigger('click')
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('Awaiting experiment')
  })

  it('removes previous DOM rows before refetching and creates new nodes on rerun', async () => {
    fetchMock.mockResolvedValueOnce(mockOrders)
    wrapper = mount(BaselineView)
    await runButton().trigger('click')
    await flushPromises()
    const previousTable = wrapper.get('table').element
    const previousRow = wrapper.get('tbody tr').element
    fetchMock.mockImplementationOnce(async () => {
      expect(wrapper.findAll('tbody tr')).toHaveLength(0)
      expect(wrapper.get('table').element).not.toBe(previousTable)
      return mockOrders
    })
    await runButton().trigger('click')
    await flushPromises()
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(wrapper.findAll('tbody tr')).toHaveLength(3)
    expect(wrapper.get('tbody tr').element).not.toBe(previousRow)
  })

  it('aborts on Reset and ignores a late successful response', async () => {
    const request = deferredOrders()
    fetchMock.mockReturnValueOnce(request.promise)
    wrapper = mount(BaselineView)
    await runButton().trigger('click')
    const signal = fetchMock.mock.calls[0]![0]!
    await resetButton().trigger('click')
    expect(signal.aborted).toBe(true)
    request.resolve(mockOrders)
    await flushPromises()
    expect(wrapper.findAll('tbody tr')).toHaveLength(0)
    expect(wrapper.text()).toContain('No data loaded.')
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(runButton().attributes('aria-busy')).toBe('false')
  })

  it('does not let an old request error overwrite a newer loading run', async () => {
    const oldRequest = deferredOrders()
    const currentRequest = deferredOrders()
    fetchMock.mockReturnValueOnce(oldRequest.promise).mockReturnValueOnce(currentRequest.promise)
    wrapper = mount(BaselineView)
    await runButton().trigger('click')
    await resetButton().trigger('click')
    await runButton().trigger('click')
    oldRequest.reject(new Error('Late failure'))
    await flushPromises()
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(runButton().attributes('aria-busy')).toBe('true')
    currentRequest.resolve(mockOrders)
    await flushPromises()
    expect(wrapper.findAll('tbody tr')).toHaveLength(3)
    expect(runButton().attributes('aria-busy')).toBe('false')
  })

  it('aborts on unmount and ignores a late response after leaving the route', async () => {
    const request = deferredOrders()
    fetchMock.mockReturnValueOnce(request.promise)
    wrapper = mount(BaselineView)
    await runButton().trigger('click')
    const signal = fetchMock.mock.calls[0]![0]!
    wrapper.unmount()
    expect(signal.aborted).toBe(true)
    request.resolve(mockOrders)
    await flushPromises()
  })

  it('renders the complete checked-in dataset as 5,000 DOM rows', async () => {
    const dataset = JSON.parse(readFileSync('public/data/orders.json', 'utf8')) as Order[]
    fetchMock.mockResolvedValueOnce(dataset)
    wrapper = mount(BaselineView)
    await runButton().trigger('click')
    await flushPromises()
    const rows = wrapper.findAll('tbody tr')
    expect(rows).toHaveLength(5000)
    expect(wrapper.findAll('tbody td')).toHaveLength(25000)
    expect(rows[0]!.findAll('td')[0]!.text()).toBe('1001')
    expect(rows[4999]!.findAll('td')[0]!.text()).toBe('6000')
    expect(wrapper.text()).toContain('5,000 orders loaded')
    expect(renderedRowsMetric().text()).toContain('5,000')
  }, 30000)
})
