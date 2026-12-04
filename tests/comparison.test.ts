import { mount, flushPromises, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '@/App.vue'
import router from '@/router'
import ComparisonResults from '@/components/comparison/ComparisonResults.vue'
import { useExperimentResults } from '@/composables/useExperimentResults'
import { fetchMock } from './helpers/mock-orders'
import { fixtureConditions, fixtureResult } from './helpers/performance-result'

vi.mock('@/api/orders', async () => ({
  fetchOrders: (await import('./helpers/mock-orders')).timedFetchMock,
}))
let wrapper: VueWrapper
const store = useExperimentResults()
async function app(path = '/comparison') {
  await router.push(path)
  await router.isReady()
  wrapper = mount(App, { global: { plugins: [router] } })
  await flushPromises()
}
const button = (text: string) => wrapper.findAll('button').find((item) => item.text() === text)!
beforeEach(() => {
  store.clearResults()
  fetchMock.mockReset()
  // Reka Tabs uses rAF too; give both the shell and instrumentation deterministic frames.
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    queueMicrotask(() => callback(performance.now()))
    return 1
  })
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
})
afterEach(() => {
  wrapper?.unmount()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('Comparison display and route persistence', () => {
  it('refuses relative Long Task values from legacy results without methodology metadata', () => {
    const baseline = fixtureResult({ totalLongTaskDuration: 100 })
    const legacy = fixtureResult({ totalLongTaskDuration: 25 })
    delete (legacy as Partial<typeof legacy>).longTaskMethodology
    wrapper = mount(ComparisonResults, {
      props: { runs: { baseline: [baseline], pagination: [legacy] }, benchmark: false },
      global: { plugins: [router] },
    })
    const text = wrapper.get('[data-result-cell="totalLongTaskDuration:pagination"]').text()
    expect(text).toContain('25.00 ms')
    expect(text).toContain('incompatible')
    expect(text).not.toContain('% reduction')
  })
  it.each(['version', 'start', 'end', 'inclusion', 'duration', 'delivery'] as const)(
    'blocks relative Long Tasks for incompatible %s while preserving raw numbers',
    (key) => {
      const baseline = fixtureResult({ totalLongTaskDuration: 100, longestTaskDuration: 100 })
      const optimized = fixtureResult({
        totalLongTaskDuration: 50,
        longestTaskDuration: 50,
        longTaskMethodology: { ...baseline.longTaskMethodology, [key]: 'legacy' },
      })
      wrapper = mount(ComparisonResults, {
        props: { runs: { baseline: [baseline], pagination: [optimized] }, benchmark: false },
        global: { plugins: [router] },
      })
      for (const metric of ['totalLongTaskDuration', 'longestTaskDuration']) {
        const text = wrapper.get(`[data-result-cell="${metric}:pagination"]`).text()
        expect(text).toContain('50.00 ms')
        expect(text).toContain('incompatible')
        expect(text).not.toContain('% reduction')
      }
    },
  )
  it('compares matching Long Task rules, handles zero Baseline, and blocks incomplete collection', async () => {
    const baseline = fixtureResult({ totalLongTaskDuration: 100 })
    const optimized = fixtureResult({ totalLongTaskDuration: 50 })
    wrapper = mount(ComparisonResults, {
      props: { runs: { baseline: [baseline], pagination: [optimized] }, benchmark: false },
      global: { plugins: [router] },
    })
    const cell = () => wrapper.get('[data-result-cell="totalLongTaskDuration:pagination"]').text()
    expect(cell()).toContain('50.0% reduction; 2.00× speedup')
    await wrapper.setProps({
      runs: { baseline: [{ ...baseline, totalLongTaskDuration: 0 }], pagination: [optimized] },
    })
    expect(cell()).toContain('Relative comparison N/A')
    await wrapper.setProps({
      runs: { baseline: [baseline], pagination: [{ ...optimized, longTaskStatus: 'incomplete' }] },
    })
    expect(cell()).toContain('incompatible')
    expect(cell()).not.toContain('% reduction')
  })
  it('labels partial rAF availability and refuses relative estimates even when the other series is complete', () => {
    const baseline = [1, 2, 3, 4, 5].map((n) =>
      fixtureResult({ estimatedRenderOpportunity: n <= 3 ? n * 10 : null }),
    )
    const pagination = [1, 2, 3, 4, 5].map(() => fixtureResult({ estimatedRenderOpportunity: 5 }))
    wrapper = mount(ComparisonResults, {
      props: { runs: { baseline, pagination }, benchmark: true },
      global: { plugins: [router] },
    })
    const partial = wrapper.get('[data-result-cell="estimatedRenderOpportunity:baseline"]').text()
    expect(partial).toContain('20.00 ms')
    expect(partial).toContain('3/5 available')
    expect(partial).toContain('Partial availability')
    const comparison = wrapper
      .get('[data-result-cell="estimatedRenderOpportunity:pagination"]')
      .text()
    expect(comparison).toContain('Relative comparison N/A')
    expect(comparison).not.toContain('% reduction')
    expect(baseline[4]!.estimatedRenderOpportunity).toBeNull()
  })
  it('distinguishes never measured, unavailable, and zero metrics', () => {
    wrapper = mount(ComparisonResults, {
      props: { runs: { baseline: [fixtureResult()] }, benchmark: false },
      global: { plugins: [router] },
    })
    expect(wrapper.get('[data-result-cell="networkDuration:baseline"]').text()).toBe('N/A')
    expect(wrapper.get('[data-result-cell="longTaskCount:baseline"]').text()).toBe('0 tasks')
    expect(wrapper.get('[data-result-cell="domUpdateDuration:pagination"]').text()).toBe(
      'Not measured',
    )
    expect(
      wrapper.get('[data-chart-bar="domUpdateDuration:baseline"]').attributes('style'),
    ).toContain('width: 100%')
  })
  it('renders independent metric medians, min/max, available counts, and slower strategies', () => {
    const baseline = [1, 2, 3, 4, 5].map((n) =>
      fixtureResult({
        domUpdateDuration: n,
        timeToDomReady: 100 + n,
        networkDuration: n === 5 ? null : n,
      }),
    )
    wrapper = mount(ComparisonResults, {
      props: {
        runs: { baseline, pagination: [fixtureResult({ domUpdateDuration: 6 })] },
        benchmark: true,
      },
      global: { plugins: [router] },
    })
    expect(wrapper.get('[data-result-cell="networkDuration:baseline"]').text()).toContain(
      '4/5 available',
    )
    expect(wrapper.get('[data-result-cell="domUpdateDuration:baseline"]').text()).toContain(
      '3.00 ms',
    )
    expect(wrapper.get('[data-result-cell="domUpdateDuration:baseline"]').text()).toContain(
      '1.00 ms – 5.00 ms',
    )
    expect(wrapper.get('[data-result-cell="timeToDomReady:baseline"]').text()).toContain(
      '103.00 ms',
    )
    expect(wrapper.get('[data-result-cell="domUpdateDuration:pagination"]').text()).toContain(
      '-100.0% reduction; 0.50× speedup',
    )
  })
  it('preserves a real manual success across Reset/navigation/failure and clears it only explicitly', async () => {
    fetchMock.mockResolvedValueOnce([
      { id: 1001, customer: 'Emma Smith', product: 'Lamp', amount: 20, status: 'completed' },
    ])
    await app('/baseline')
    await button('Run experiment').trigger('click')
    await flushPromises()
    const saved = store.latest.value.baseline!
    expect(saved.result.renderedRows).toBe(1)
    await button('Reset').trigger('click')
    expect(store.latest.value.baseline).toBe(saved)
    await router.push('/comparison')
    await flushPromises()
    expect(wrapper.get('[data-result-cell="renderedRows:baseline"]').text()).toBe('1 rows')
    await router.push('/baseline')
    await flushPromises()
    fetchMock.mockRejectedValueOnce(new Error('offline'))
    await button('Run experiment').trigger('click')
    await flushPromises()
    expect(store.latest.value.baseline).toBe(saved)
    await router.push('/comparison')
    await flushPromises()
    await button('Clear results').trigger('click')
    await flushPromises()
    expect(store.latest.value).toEqual({})
    expect(wrapper.get('[data-result-cell="renderedRows:baseline"]').text()).toBe('Not measured')
    expect(
      wrapper
        .get('nav[aria-label="Primary navigation"] a[href$="#/comparison"]')
        .attributes('aria-current'),
    ).toBe('page')
    expect(
      wrapper.get('nav[aria-label="Primary navigation"] a[href$="#/how-it-works"]').text(),
    ).toBe('How it works')
  })
  it('warns about different known conditions', async () => {
    store.saveManual(fixtureResult(), fixtureConditions())
    store.saveManual(
      fixtureResult({ experiment: 'pagination' }),
      fixtureConditions({ container: { width: 400, height: 360 } }),
    )
    await app()
    expect(wrapper.get('[role="alert"]').text()).toContain('Limited comparability')
    expect(wrapper.get('[aria-label="Experiment conditions"]').text()).toContain('800 × 360 px')
  })
  it('mounts a single real experiment for benchmark and cancels its request without saving manual/partial results', async () => {
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      },
    )
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      width: 800,
      height: 360,
    } as DOMRect)
    const oldScroll = HTMLElement.prototype.scrollIntoView
    HTMLElement.prototype.scrollIntoView = vi.fn()
    let finish!: () => void
    fetchMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = () => resolve([])
        }),
    )
    try {
      await app()
      await button('Run benchmark').trigger('click')
      await flushPromises()
      expect(wrapper.findAll('table.orders-table')).toHaveLength(1)
      expect(wrapper.findAll('[aria-label="Experiment controls"]')).toHaveLength(0)
      expect(wrapper.text()).toContain('Running Baseline — Warmup')
      expect(button('Run benchmark').attributes('disabled')).toBeDefined()
      expect(button('Clear results').attributes('disabled')).toBeDefined()
      await button('Cancel benchmark').trigger('click')
      expect(fetchMock.mock.calls[0]![0]!.aborted).toBe(true)
      finish()
      await flushPromises()
      expect(wrapper.findAll('table.orders-table')).toHaveLength(0)
      expect(store.latest.value).toEqual({})
      expect(store.benchmark.value).toBeNull()
    } finally {
      HTMLElement.prototype.scrollIntoView = oldScroll
    }
  })
})
