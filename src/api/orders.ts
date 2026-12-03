import type { Order } from '@/types/order'

export async function fetchOrders(signal?: AbortSignal): Promise<Order[]> {
  const response = await fetch(`${import.meta.env.BASE_URL}data/orders.json`, { signal })

  if (!response.ok) {
    throw new Error(`Failed to fetch orders: HTTP ${response.status} ${response.statusText}`.trim())
  }

  return response.json()
}
