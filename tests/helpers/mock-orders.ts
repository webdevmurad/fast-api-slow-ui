import { afterEach, beforeEach, vi } from 'vitest'
import type { Order } from '@/types/order'
import type { FetchTiming } from '@/types/performance'
import { deliverFixtureSize } from './resize-entry'

// Rendering/lifecycle suites replace only transport data. Instrumentation has its
// own deterministic clock/observer/frame tests; these times are never benchmarks.
export const fetchMock = vi.fn<(signal?: AbortSignal) => Promise<Order[]>>()
export async function timedFetchMock(
  signal?: AbortSignal,
  onTiming?: (timing: FetchTiming) => void,
) {
  const fetchStart = performance.now()
  const orders = await fetchMock(signal)
  const bodyReady = performance.now()
  onTiming?.({
    url: new URL(`${import.meta.env.BASE_URL}data/orders.json`, location.href).href,
    fetchStart,
    bodyReady,
    jsonParsingStart: bodyReady,
    jsonParsed: performance.now(),
  })
  return orders
}
beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', undefined)
  vi.stubGlobal('PerformanceObserver', undefined)
  vi.stubGlobal(
    'ResizeObserver',
    class {
      private callback: ResizeObserverCallback
      constructor(callback: ResizeObserverCallback) {
        this.callback = callback
      }
      observe(target: Element, options?: ResizeObserverOptions) {
        if (options?.box === 'border-box') deliverFixtureSize(this.callback, target)
      }
      disconnect() {}
    },
  )
})
afterEach(() => vi.unstubAllGlobals())
