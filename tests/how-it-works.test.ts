import { mount, flushPromises, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '@/App.vue'
import router from '@/router'
import { useExperimentResults } from '@/composables/useExperimentResults'

let wrapper: VueWrapper
const sections = [
  'The problem',
  'From response to pixels',
  'Rendering strategies',
  'Understanding metrics',
  'Benchmark methodology',
  'Profiling with Chrome DevTools',
  'Limitations',
  'Further reading',
]
async function openGuide() {
  await router.push('/how-it-works')
  await router.isReady()
  wrapper = mount(App, { attachTo: document.body, global: { plugins: [router] } })
  await flushPromises()
}
beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn())
  useExperimentResults().clearResults()
})
afterEach(() => {
  wrapper?.unmount()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('How it works educational route', () => {
  it('renders the complete guide without starting an experiment or modifying results', async () => {
    await openGuide()
    expect(router.currentRoute.value.name).toBe('how-it-works')
    expect(wrapper.get('main h2').text()).toBe('How it works')
    expect(
      wrapper.findAll('article[aria-label="How it works guide"] h3').map((h) => h.text()),
    ).toEqual(sections)
    expect(wrapper.get('nav[aria-label="Primary navigation"] a[aria-current="page"]').text()).toBe(
      'How it works',
    )
    expect(
      wrapper.findAll('nav[aria-label="Primary navigation"] a[aria-current="page"]'),
    ).toHaveLength(1)
    expect(fetch).not.toHaveBeenCalled()
    expect(useExperimentResults().latest.value).toEqual({})
  })
  it('scrolls and focuses every TOC destination without changing the hash route', async () => {
    await openGuide()
    const buttons = wrapper.findAll('nav[aria-label="On this page"] button')
    expect(buttons).toHaveLength(8)
    const previousHash = location.hash
    for (const button of buttons) {
      const target = wrapper.get(`#${button.attributes('aria-controls')}`)
      const scroll = vi.fn()
      Object.defineProperty(target.element, 'scrollIntoView', { configurable: true, value: scroll })
      // Native buttons provide Enter/Space activation; click is their activation event.
      expect(button.attributes('type')).toBe('button')
      await button.trigger('click')
      expect(scroll).toHaveBeenCalledWith({ block: 'start', behavior: 'auto' })
      expect(document.activeElement).toBe(target.element)
      expect(location.hash).toBe(previousHash)
      expect(router.currentRoute.value.path).toBe('/how-it-works')
    }
  })
  it('links directly to Experiments and Comparison and exposes the guide in primary navigation', async () => {
    await openGuide()
    for (const [label, path] of [
      ['Open Experiments', '/baseline'],
      ['Open Comparison', '/comparison'],
    ]) {
      const link = wrapper.findAll('a').find((a) => a.text() === label)!
      expect(link.attributes('href')).toBe(`#${path}`)
      await link.trigger('click')
      await flushPromises()
      expect(router.currentRoute.value.path).toBe(path)
      await wrapper
        .get('nav[aria-label="Primary navigation"] a[href$="#/how-it-works"]')
        .trigger('click')
      await flushPromises()
      expect(router.currentRoute.value.path).toBe('/how-it-works')
    }
  })
  it('provides all twelve official references with safe new-tab behavior', async () => {
    await openGuide()
    const links = wrapper.findAll('[aria-label="Official documentation"] a')
    expect(links).toHaveLength(12)
    for (const link of links) {
      const url = new URL(link.attributes('href')!)
      expect(url.protocol).toBe('https:')
      expect(['vuejs.org', 'developer.mozilla.org', 'web.dev', 'developer.chrome.com']).toContain(
        url.hostname,
      )
      expect(link.attributes('target')).toBe('_blank')
      expect(link.attributes('rel')).toBe('noopener noreferrer')
    }
    expect(links.map((a) => a.attributes('href'))).toContain(
      'https://vuejs.org/api/general.html#nexttick',
    )
    expect(links.map((a) => a.attributes('href'))).toContain(
      'https://developer.chrome.com/docs/devtools/performance/reference/',
    )
  })
  it('renders labelled technical diagrams with text alternatives and an explicitly hypothetical timeline', async () => {
    await openGuide()
    expect(
      wrapper
        .get('figure[aria-label="Simplified response-to-pixels pipeline"]')
        .findAll('[data-pipeline-step]'),
    ).toHaveLength(7)
    const browser = wrapper.get('figure[aria-label="Simplified browser rendering stages"]')
    for (const stage of ['Style', 'Layout', 'Paint', 'Rasterization', 'Composite'])
      expect(browser.text()).toContain(stage)
    expect(browser.text()).toContain('Not every DOM change requires every stage')
    const virtual = wrapper.get(
      'figure[aria-label="Virtual scrolling viewport, buffers and spacers"]',
    )
    for (const label of [
      'Top spacer',
      'Bottom spacer',
      'Viewport',
      'up to 5 rows',
      '40 px',
      '360 px',
    ])
      expect(virtual.text()).toContain(label)
    const timeline = wrapper.get(
      'figure[aria-label="Hypothetical response and visible interface timeline"]',
    )
    expect(timeline.text()).toContain('not Benchmark results')
    expect(timeline.text()).toContain('not drawn to scale')
  })
  it('explains all existing metrics and preserves important methodological distinctions', async () => {
    await openGuide()
    expect(wrapper.findAll('dl[aria-label="Metric definitions"] dt')).toHaveLength(11)
    const text = wrapper.get('article').text()
    for (const statement of [
      'Not measured',
      'N/A',
      'not Total Blocking Time',
      'five measured runs',
      '18 runs',
      '250 ms',
      '100 ms',
      'do not establish statistical significance',
      'does not track reactive dependencies',
      'not the initial download',
    ]) {
      expect(text.toLowerCase()).toContain(statement.toLowerCase())
    }
    expect(
      wrapper.get('[aria-label="Scrollable strategy characteristics"] table').findAll('tbody tr'),
    ).toHaveLength(5)
    expect(wrapper.findAll('pre').every((pre) => pre.attributes('tabindex') === '0')).toBe(true)
  })
})
