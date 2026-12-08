// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchOrders } from '@/api/orders'
import type { Order } from '@/types/order'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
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
      { signal: undefined, cache: 'no-store' },
    )
  })

  it.each([404, 500])('rejects HTTP %i before trying to parse JSON', async (status) => {
    const response = new Response('Not JSON', { status })
    const text = vi.spyOn(response, 'text')
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response))

    await expect(fetchOrders()).rejects.toThrow(`Failed to fetch orders: HTTP ${status}`)
    expect(text).not.toHaveBeenCalled()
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
      { signal: controller.signal, cache: 'no-store' },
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

  it('reads text and times JSON.parse separately without response.json', async () => {
    const response = Response.json(orders)
    const json = vi.spyOn(response, 'json')
    const text = vi.spyOn(response, 'text')
    vi.spyOn(performance, 'now')
      .mockReturnValueOnce(10)
      .mockReturnValueOnce(30)
      .mockReturnValueOnce(31)
      .mockReturnValueOnce(34)
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response))
    const onTiming = vi.fn()
    expect(await fetchOrders(undefined, onTiming)).toEqual(orders)
    expect(text).toHaveBeenCalledTimes(1)
    expect(json).not.toHaveBeenCalled()
    expect(onTiming).toHaveBeenCalledExactlyOnceWith({
      url: 'http://localhost/fast-api-slow-ui/data/orders.json',
      fetchStart: 10,
      bodyReady: 30,
      jsonParsingStart: 31,
      jsonParsed: 34,
    })
  })

  it('propagates body-read errors without reporting a completed measurement', async () => {
    const error = new TypeError('Body stream failed')
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, text: vi.fn().mockRejectedValue(error) }),
    )
    const onTiming = vi.fn()
    await expect(fetchOrders(undefined, onTiming)).rejects.toBe(error)
    expect(onTiming).not.toHaveBeenCalled()
  })
})
