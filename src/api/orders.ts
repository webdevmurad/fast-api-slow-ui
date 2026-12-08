import type { Order } from '@/types/order'
import type { FetchTiming } from '@/types/performance'

export async function fetchOrders(
  signal?: AbortSignal,
  onTiming?: (timing: FetchTiming) => void,
): Promise<Order[]> {
  const url = `${import.meta.env.BASE_URL}data/orders.json`
  const fetchStart = performance.now()
  const response = await fetch(url, { signal, cache: 'no-store' })

  if (!response.ok) {
    throw new Error(`Failed to fetch orders: HTTP ${response.status} ${response.statusText}`.trim())
  }

  const text = await response.text()
  const bodyReady = performance.now()

  const jsonParsingStart = performance.now()
  const orders = JSON.parse(text) as Order[]
  const jsonParsed = performance.now()

  onTiming?.({
    url: new URL(url, globalThis.location?.href ?? 'http://localhost/').href,
    fetchStart,
    bodyReady,
    jsonParsingStart,
    jsonParsed,
  })

  return orders
}
