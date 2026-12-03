// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchOrders } from '@/api/orders'
import type { Order } from '@/types/order'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('fetchOrders', () => {
  const orders: Order[] = [
    { id: 1001, customer: 'Emma Smith', product: 'Desk Lamp', amount: 39.95, status: 'pending' },
    { id: 1002, customer: 'James Brown', product: 'Laptop Stand', amount: 20, status: 'completed' },
  ]

  it('fetches the shared JSON over HTTP with the Vite base path', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json(orders))
    vi.stubGlobal('fetch', fetchMock)

    expect(await fetchOrders()).toEqual(orders)
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
      `${import.meta.env.BASE_URL}data/orders.json`,
      { signal: undefined },
    )
  })

  it.each([404, 500])('rejects HTTP %i before trying to parse JSON', async (status) => {
    const response = new Response('Not JSON', { status })
    const json = vi.spyOn(response, 'json')
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response))

    await expect(fetchOrders()).rejects.toThrow(`Failed to fetch orders: HTTP ${status}`)
    expect(json).not.toHaveBeenCalled()
  })

  it('propagates invalid JSON errors', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{invalid json')))
    await expect(fetchOrders()).rejects.toBeInstanceOf(SyntaxError)
  })

  it('forwards the exact AbortSignal to fetch', async () => {
    const controller = new AbortController()
    const fetchMock = vi.fn().mockResolvedValue(Response.json(orders))
    vi.stubGlobal('fetch', fetchMock)

    await fetchOrders(controller.signal)
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
      `${import.meta.env.BASE_URL}data/orders.json`,
      { signal: controller.signal },
    )
  })

  it('propagates cancellation without wrapping the AbortError', async () => {
    const controller = new AbortController()
    controller.abort()
    const abortError = new DOMException('The operation was aborted', 'AbortError')
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(abortError))

    await expect(fetchOrders(controller.signal)).rejects.toBe(abortError)
  })

  it('propagates network errors', async () => {
    const networkError = new TypeError('Failed to fetch')
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(networkError))
    await expect(fetchOrders()).rejects.toBe(networkError)
  })
})
