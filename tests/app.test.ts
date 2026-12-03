import { afterEach, describe, expect, it } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import App from '@/App.vue'
import router from '@/router'

let wrapper: VueWrapper | undefined

afterEach(() => {
  wrapper?.unmount()
})

describe('application shell and hash routes', () => {
  it('redirects the root and renders each experiment through navigation links', async () => {
    await router.push('/')
    await router.isReady()
    wrapper = mount(App, { global: { plugins: [router] } })
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/baseline')
    expect(window.location.hash).toBe('#/baseline')
    expect(router.options.history.base).toBe(`${import.meta.env.BASE_URL}#`)
    expect(wrapper.find('h1').text()).toBe('Fast API, Slow UI')
    expect(wrapper.find('svg').exists()).toBe(true)

    for (const [path, title] of [
      ['/baseline', 'Baseline'],
      ['/pagination', 'Pagination'],
      ['/virtualization', 'Virtualization'],
    ] as const) {
      const link = wrapper.get(`nav a[href$="#${path}"]`)
      expect(link.attributes('href')).toBe(`#${path}`)
      await link.trigger('click')
      await flushPromises()
      expect(router.currentRoute.value.path).toBe(path)
      expect(window.location.hash).toBe(`#${path}`)
      expect(wrapper.get('main h2').text()).toBe(title)
      expect(wrapper.get('main').text()).toContain('This experiment is not implemented yet.')
      expect(link.attributes('aria-current')).toBe('page')
    }
  })
})
