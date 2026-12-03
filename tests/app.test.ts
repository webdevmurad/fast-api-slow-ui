import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import App from '@/App.vue'
import router from '@/router'

let wrapper: VueWrapper | undefined

afterEach(() => {
  wrapper?.unmount()
  vi.unstubAllGlobals()
})

describe('application shell and hash routes', () => {
  it('redirects the root and renders each experiment through navigation links', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    await router.push('/')
    await router.isReady()
    wrapper = mount(App, { global: { plugins: [router] } })
    await flushPromises()

    expect(router.currentRoute.value.path).toBe('/baseline')
    expect(window.location.hash).toBe('#/baseline')
    expect(router.options.history.base).toBe(`${import.meta.env.BASE_URL}#`)
    expect(wrapper.find('h1').text()).toBe('Same data. Different rendering.')
    expect(wrapper.find('svg').exists()).toBe(true)

    for (const [path, title] of [
      ['/baseline', 'Baseline'],
      ['/pagination', 'Pagination'],
      ['/virtualization', 'Virtualization'],
    ] as const) {
      const link = wrapper.get(`nav[aria-label="Experiments"] a[href$="#${path}"]`)
      expect(link.attributes('href')).toBe(`#${path}`)
      await link.trigger('click')
      await flushPromises()
      expect(router.currentRoute.value.path).toBe(path)
      expect(window.location.hash).toBe(`#${path}`)
      expect(wrapper.get('main h2').text()).toBe(title)
      expect(link.attributes('aria-current')).toBe('page')
      expect(link.text()).toContain('Selected')
      expect(wrapper.findAll('nav[aria-label="Experiments"] a[aria-current="page"]')).toHaveLength(
        1,
      )
      expect(wrapper.get('main').text()).toContain('No data loaded.')
      expect(wrapper.findAll('tbody tr')).toHaveLength(0)
      expect(
        wrapper.findAll('section[aria-label="Performance metrics"] h3').map((card) => card.text()),
      ).toEqual(['Network', 'JSON parsing', 'DOM update', 'Rendered rows'])
      expect(
        wrapper
          .findAll('section[aria-label="Performance metrics"] p')
          .filter((p) => p.text() === 'Not measured'),
      ).toHaveLength(path === '/pagination' ? 3 : 4)
      for (const control of wrapper.findAll('[aria-label="Experiment controls"] button')) {
        if (path === '/baseline' || path === '/pagination')
          expect(control.attributes('disabled')).toBeUndefined()
        else expect(control.attributes('disabled')).toBeDefined()
      }
    }
    expect(
      wrapper.get('a[aria-label^="View Fast API, Slow UI on GitHub"]').attributes('href'),
    ).toBe('https://github.com/webdevmurad/fast-api-slow-ui')
    expect(wrapper.findAll('thead th').map((header) => header.text())).toEqual([
      'ID',
      'Customer',
      'Product',
      'Amount',
      'Status',
    ])
    expect(wrapper.get('ol[aria-label="Measurement stages"]').text()).not.toMatch(
      /Style|Layout|Paint/,
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
