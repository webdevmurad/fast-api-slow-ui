import { mount } from '@vue/test-utils'
import { describe, expect, it, onTestFinished } from 'vitest'
import { Globe2 } from 'lucide-vue-next'
import ExperimentControls from '@/components/experiments/ExperimentControls.vue'
import MetricCard from '@/components/performance/MetricCard.vue'
import OrdersPanel from '@/components/orders/OrdersPanel.vue'

describe('shared experiment components', () => {
  it('distinguishes an unmeasured metric from a real zero', async () => {
    const wrapper = mount(MetricCard, { props: { label: 'Network', icon: Globe2, unit: 'ms' } })
    onTestFinished(() => wrapper.unmount())
    expect(wrapper.text()).toContain('Not measured')
    expect(wrapper.text()).toContain('—')
    await wrapper.setProps({ value: 0 })
    expect(wrapper.text()).toContain('0')
    expect(wrapper.text()).toContain('Measured')
    expect(wrapper.text()).not.toContain('Not measured')
    expect(wrapper.text()).not.toContain('—')
  })

  it('keeps controls disabled by default and emits actions only when enabled', async () => {
    const wrapper = mount(ExperimentControls)
    onTestFinished(() => wrapper.unmount())
    const [run, reset] = wrapper.findAll('button')
    expect(run!.attributes('disabled')).toBeDefined()
    expect(reset!.attributes('disabled')).toBeDefined()
    await run!.trigger('click')
    await reset!.trigger('click')
    expect(wrapper.emitted('run')).toBeUndefined()
    expect(wrapper.emitted('reset')).toBeUndefined()
    await wrapper.setProps({ disabled: false })
    await run!.trigger('click')
    await reset!.trigger('click')
    expect(wrapper.emitted('run')).toHaveLength(1)
    expect(wrapper.emitted('reset')).toHaveLength(1)
    await wrapper.setProps({ loading: true })
    expect(run!.attributes('aria-busy')).toBe('true')
    expect(run!.text()).toBe('Running…')
    expect(run!.attributes('disabled')).toBeDefined()
    expect(reset!.attributes('disabled')).toBeUndefined()
    await reset!.trigger('click')
    expect(wrapper.emitted('reset')).toHaveLength(2)
  })

  it('allows a future table implementation to replace the entire empty state', () => {
    const wrapper = mount(OrdersPanel, {
      slots: { default: '<div data-test="custom-table">Future table</div>' },
    })
    onTestFinished(() => wrapper.unmount())
    expect(wrapper.get('[data-test="custom-table"]').text()).toBe('Future table')
    expect(wrapper.text()).not.toContain('No data loaded.')
    expect(wrapper.find('table').exists()).toBe(false)
  })
})
