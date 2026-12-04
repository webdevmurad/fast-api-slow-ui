import { mount } from '@vue/test-utils'
import { describe, expect, it, onTestFinished } from 'vitest'
import { Globe2 } from 'lucide-vue-next'
import MetricCard from '@/components/performance/MetricCard.vue'
import MetricsOverview from '@/components/performance/MetricsOverview.vue'
import PerformanceTimeline from '@/components/performance/PerformanceTimeline.vue'
import { buildExperimentResult } from '@/utils/performance'

function result() {
  return buildExperimentResult(
    'pagination',
    'fixture',
    0,
    {
      url: 'http://localhost/data/orders.json',
      experimentStart: 0,
      fetchStart: 5,
      bodyReady: 25,
      jsonParsingStart: 30,
      jsonParsed: 35,
      domUpdateStart: 45,
      domReady: 60,
      renderOpportunity: 80,
    },
    5000,
    30,
    null,
    { longTaskCount: null, totalLongTaskDuration: null, longestTaskDuration: null },
  )
}

describe('measurement UI', () => {
  it('distinguishes Not measured, N/A, and measured zero, rounding only display values', async () => {
    const wrapper = mount(MetricCard, { props: { label: 'Network', icon: Globe2, unit: 'ms' } })
    onTestFinished(() => wrapper.unmount())
    expect(wrapper.text()).toContain('Not measured')
    expect(wrapper.text()).not.toContain('N/A')
    await wrapper.setProps({ measured: true })
    expect(wrapper.text()).toContain('N/A')
    expect(wrapper.text()).not.toContain('Not measured')
    await wrapper.setProps({ value: 0 })
    expect(wrapper.text()).toContain('0.00')
    expect(wrapper.text()).toContain('Measured')
    await wrapper.setProps({ value: 1.234567 })
    expect(wrapper.text()).toContain('1.23')
  })

  it('preserves initial counts and exposes separate live counts and metric definitions', async () => {
    const snapshot = result()
    const wrapper = mount(MetricsOverview, { props: { result: snapshot, currentRenderedRows: 30 } })
    onTestFinished(() => wrapper.unmount())
    expect(wrapper.get('output[aria-label="Received records"]').text()).toBe('5,000')
    expect(wrapper.get('output[aria-label="Initial rendered rows"]').text()).toBe('30')
    await wrapper.setProps({ currentRenderedRows: 20 })
    expect(wrapper.get('output[aria-label="Current rendered rows"]').text()).toBe('20')
    expect(wrapper.get('output[aria-label="Initial rendered rows"]').text()).toBe('30')
    expect(snapshot.renderedRows).toBe(30)
    expect(wrapper.get('button[aria-label="About Network"]').attributes('title')).toContain(
      'Resource Timing',
    )
    const cards = wrapper.findAll('[aria-label="Performance metrics"] [data-slot="card"]')
    expect(cards[0]!.text()).toContain('N/A')
    expect(cards[5]!.text()).toContain('N/A')
    expect(wrapper.text()).toContain('approximate')
    await wrapper.setProps({ result: null, currentRenderedRows: 0 })
    expect(wrapper.get('output[aria-label="Initial rendered rows"]').text()).toBe('—')
    expect(wrapper.get('output[aria-label="Current rendered rows"]').text()).toBe('0')
    expect(
      wrapper
        .findAll('[aria-label="Performance metrics"] p')
        .filter((p) => p.text() === 'Not measured'),
    ).toHaveLength(6)
  })

  it('places timeline segments by real offsets and durations, not summed card values', async () => {
    const wrapper = mount(PerformanceTimeline)
    onTestFinished(() => wrapper.unmount())
    expect(wrapper.findAll('[data-timeline-segment]')).toHaveLength(0)
    await wrapper.setProps({ result: result() })
    const segments = wrapper.findAll('[data-timeline-segment]')
    expect(segments).toHaveLength(3)
    expect(
      parseFloat(segments[0]!.attributes('style')!.match(/left:\s*([\d.]+)/)![1]!),
    ).toBeCloseTo((5 / 60) * 100)
    expect(
      parseFloat(segments[1]!.attributes('style')!.match(/left:\s*([\d.]+)/)![1]!),
    ).toBeCloseTo(50)
    expect(
      parseFloat(segments[2]!.attributes('style')!.match(/width:\s*([\d.]+)/)![1]!),
    ).toBeCloseTo(25)
    expect(wrapper.get('ol').text()).toContain('Fetch & Body Read')
    expect(wrapper.get('ol').text()).not.toMatch(/Style|Layout|Paint|Composite/)
    await wrapper.setProps({ result: null })
    expect(wrapper.findAll('[data-timeline-segment]')).toHaveLength(0)
  })
})
