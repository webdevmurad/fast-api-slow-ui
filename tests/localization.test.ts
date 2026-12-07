import { defineComponent, h, nextTick } from 'vue'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '@/App.vue'
import router from '@/router'
import OrdersTable from '@/components/orders/OrdersTable.vue'
import LanguageSwitcher from '@/components/layout/LanguageSwitcher.vue'
import MetricExplanation from '@/components/education/MetricExplanation.vue'
import {
  getLocale,
  i18n,
  initializeLocale,
  localeStorageKey,
  readSavedLocale,
  setLocale,
} from '@/i18n'
import { formatNumber, formatters } from '@/i18n/format'
import { acquireMeasurementLock, measurementBusy } from '@/i18n/measurement-lock'
import en from '@/i18n/locales/en'
import ru from '@/i18n/locales/ru'
import { orderStatusLabels } from '@/i18n/order-presentation'
import {
  captureConditions,
  comparableConditions,
  useExperimentResults,
} from '@/composables/useExperimentResults'
import { useBenchmark } from '@/composables/useBenchmark'
import type { Order } from '@/types/order'
import { fetchMock } from './helpers/mock-orders'
import { fixtureConditions, fixtureResult } from './helpers/performance-result'
import * as performanceUtilities from '@/utils/performance'

vi.mock('@/api/orders', async () => ({
  fetchOrders: (await import('./helpers/mock-orders')).timedFetchMock,
}))

let wrapper: VueWrapper | undefined
const records: Order[] = [
  { id: 1001, customer: 'Emma Smith', product: 'Lamp', amount: 1234.5, status: 'completed' },
  { id: 1002, customer: 'Henry Lewis', product: 'Desk', amount: 12.3, status: 'pending' },
  { id: 1003, customer: 'Alice Davis', product: 'Mouse', amount: 50, status: 'cancelled' },
]
async function app(route = '/baseline') {
  await router.push(route)
  await router.isReady()
  wrapper = mount(App, { global: { plugins: [router] } })
  await flushPromises()
  return wrapper
}
const languageButton = (language: 'EN' | 'RU') =>
  wrapper!.findAll('button').find((button) => button.text() === language)!
beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    queueMicrotask(() => callback(performance.now()))
    return 1
  })
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
})
afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  useExperimentResults().clearResults()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  setLocale('en')
})

describe('locale resources, persistence and formatting', () => {
  it('uses English by default, falls back on invalid preferences and never detects navigator language', () => {
    expect(getLocale()).toBe('en')
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('ru-RU')
    expect(readSavedLocale()).toBe('en')
    localStorage.setItem(localeStorageKey, 'de')
    expect(readSavedLocale()).toBe('en')
    localStorage.setItem(localeStorageKey, 'RU')
    expect(readSavedLocale()).toBe('en')
    expect(setLocale('de' as 'en')).toBe(false)
    expect(getLocale()).toBe('en')
  })
  it('persists and restores only a supported preference and updates html lang', () => {
    expect(setLocale('ru')).toBe(true)
    expect(localStorage.getItem(localeStorageKey)).toBe('ru')
    expect(readSavedLocale()).toBe('ru')
    expect(document.documentElement.lang).toBe('ru')
    setLocale('en')
    expect(localStorage.getItem(localeStorageKey)).toBe('en')
    expect(document.documentElement.lang).toBe('en')
    expect(localStorage.length).toBe(1)
  })
  it('remains usable when storage reads and writes throw', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(readSavedLocale()).toBe('en')
    expect(setLocale('ru')).toBe(true)
    expect(getLocale()).toBe('ru')
    expect(document.documentElement.lang).toBe('ru')
  })
  it('has matching dictionary structures and eagerly compiles all messages in both languages', () => {
    function keys(value: object, prefix = ''): string[] {
      return Object.entries(value)
        .flatMap(([key, entry]) =>
          typeof entry === 'string' ? [`${prefix}${key}`] : keys(entry, `${prefix}${key}.`),
        )
        .sort()
    }
    expect(keys(ru)).toEqual(keys(en))
    expect(keys(en).length).toBeGreaterThan(300)
    const warn = vi.spyOn(console, 'warn'),
      error = vi.spyOn(console, 'error')
    initializeLocale()
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
    expect(i18n.mode).toBe('composition')
    expect(i18n.global.fallbackLocale.value).toBe('en')
  })
  it('actually falls back to English for a missing Russian message', () => {
    const saved = i18n.global.getLocaleMessage('ru')
    const messages = { ...saved, common: { ...saved.common } }
    delete (messages.common as Partial<typeof messages.common>).preview
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      i18n.global.setLocaleMessage('ru', messages)
      setLocale('ru')
      expect(i18n.global.t('common.preview')).toBe(en.common.preview)
    } finally {
      i18n.global.setLocaleMessage('ru', saved)
    }
  })
  it('formats numbers, percent, dates and USD without changing numeric input', () => {
    expect(formatNumber(1234.5, 'en', 'decimal')).toBe('1,234.50')
    expect(formatNumber(1234.5, 'ru', 'decimal')).toBe('1\u00a0234,50')
    expect(formatNumber(25.5 / 100, 'ru', 'percent')).toBe('25,5\u00a0%')
    expect(formatNumber(1234.5, 'ru', 'currency')).toBe('1\u00a0234,50\u00a0$')
    expect(formatters.ru.numbers.currency.resolvedOptions().currency).toBe('USD')
    const timestamp = new Date(2026, 11, 4, 12, 30, 0).getTime()
    expect(formatters.ru.date.format(timestamp)).toContain('04.12.2026')
    expect(formatters.en.date.format(timestamp)).toContain('12/4/26')
  })
  it.each([
    [0, 'строк'],
    [1, 'строка'],
    [2, 'строки'],
    [5, 'строк'],
    [11, 'строк'],
    [21, 'строка'],
    [22, 'строки'],
    [112, 'строк'],
  ])('uses Russian plural forms for %i rows', (count, word) => {
    setLocale('ru')
    expect(i18n.global.t('common.units.rows', {}, { plural: Number(count) })).toBe(word)
  })
  it('translates status presentation with no per-row translation or formatter construction', () => {
    setLocale('ru')
    expect(orderStatusLabels.ru).toEqual({
      completed: 'Выполнен',
      pending: 'В ожидании',
      cancelled: 'Отменён',
    })
    const translation = vi.spyOn(i18n.global, 't'),
      numberFormat = vi.spyOn(Intl, 'NumberFormat')
    wrapper = mount(OrdersTable, { props: { orders: records } })
    const smallCalls = translation.mock.calls.length
    expect(wrapper.text()).toContain('В ожидании')
    expect(wrapper.text()).toContain('1\u00a0234,50\u00a0$')
    wrapper.unmount()
    translation.mockClear()
    wrapper = mount(OrdersTable, {
      props: {
        orders: Array.from({ length: 1000 }, (_, i) => ({ ...records[i % 3]!, id: 1001 + i })),
      },
    })
    expect(translation.mock.calls.length).toBe(smallCalls)
    expect(numberFormat).not.toHaveBeenCalled()
    expect(records[0]!.status).toBe('completed')
    expect(records[0]!.amount).toBe(1234.5)
  })
})

describe('localized app and measurement integrity', () => {
  it('updates both Long Tasks definitions through EN → RU → EN without remounting', async () => {
    wrapper = mount(MetricExplanation)
    const instance = wrapper.vm
    const element = wrapper.element

    for (const locale of ['en', 'ru', 'en'] as const) {
      expect(setLocale(locale)).toBe(true)
      await nextTick()
      const messages = locale === 'en' ? en : ru
      const otherMessages = locale === 'en' ? ru : en
      const names = [
        messages.education.metrics.longCount.name,
        messages.education.metrics.longTotal.name,
      ]
      const definitions = wrapper
        .findAll('dl > div')
        .filter((item) => names.includes(item.get('dt').text()))

      expect(definitions).toHaveLength(2)
      for (const definition of definitions) {
        const explanation = definition.findAll('dd')[0]!.text()
        expect(explanation).toContain(messages.performance.policy.longTasks)
        expect(explanation).not.toContain(otherMessages.performance.policy.longTasks)
      }
      expect(wrapper.vm).toBe(instance)
      expect(wrapper.element).toBe(element)
    }
  })

  it.each(['/baseline', '/pagination', '/virtualization'])(
    'captures Russian locale and preserves order data for %s',
    async (route) => {
      setLocale('ru')
      fetchMock.mockResolvedValueOnce(records)
      vi.spyOn(Element.prototype, 'clientHeight', 'get').mockImplementation(function (
        this: Element,
      ) {
        return this.classList.contains('orders-viewport') ? 360 : 0
      })
      vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (
        this: HTMLElement,
      ) {
        return this.tagName === 'THEAD' ? 40 : 0
      })
      await app(route)
      await wrapper!
        .findAll('button')
        .find((button) => button.text() === 'Запустить эксперимент')!
        .trigger('click')
      await flushPromises()
      const saved = useExperimentResults().latest.value[route.slice(1) as 'baseline']!
      expect(saved.conditions.locale).toBe('ru')
      expect(saved.result.locale).toBe('ru')
      expect(saved.result.receivedRecords).toBe(3)
      expect(wrapper!.findAll('tbody tr:not([aria-hidden="true"])')).toHaveLength(3)
      expect(wrapper!.text()).toContain('Emma Smith')
      expect(wrapper!.text()).toContain('В ожидании')
      expect(records[0]!.product).toBe('Lamp')
      expect(records[0]!.amount).toBe(1234.5)
    },
  )
  it('keeps switching blocked after DOM Ready until observer finalization completes', async () => {
    let finish!: () => void
    vi.spyOn(performanceUtilities, 'observeLongTasks').mockReturnValue({
      status: 'collected',
      cancel: vi.fn(),
      finish: () =>
        new Promise((resolve) => {
          finish = () =>
            resolve({ longTaskCount: 0, totalLongTaskDuration: 0, longestTaskDuration: 0 })
        }),
    })
    fetchMock.mockResolvedValueOnce(records)
    await app()
    await wrapper!
      .findAll('button')
      .find((button) => button.text() === 'Run experiment')!
      .trigger('click')
    await flushPromises()
    expect(wrapper!.findAll('tbody tr')).toHaveLength(3)
    expect(setLocale('ru')).toBe(false)
    expect(measurementBusy.value).toBe(true)
    finish()
    await flushPromises()
    expect(measurementBusy.value).toBe(false)
    expect(setLocale('ru')).toBe(true)
  })
  it('switches EN → RU → EN without navigation, fetching or reload', async () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    await app()
    await languageButton('RU').trigger('click')
    expect(wrapper!.get('h1').text()).toBe('Одинаковые данные. Разный рендеринг.')
    expect(wrapper!.get('main h2').text()).toBe('Базовый рендеринг')
    expect(languageButton('RU').attributes('aria-pressed')).toBe('true')
    expect(router.currentRoute.value.path).toBe('/baseline')
    await languageButton('EN').trigger('click')
    expect(wrapper!.get('main h2').text()).toBe('Baseline')
    expect(fetch).not.toHaveBeenCalled()
  })
  it('blocks both the control and the locale setter throughout a manual request, and saves its locale', async () => {
    let done!: (value: Order[]) => void
    fetchMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          done = resolve
        }),
    )
    await app()
    await wrapper!
      .findAll('button')
      .find((button) => button.text() === 'Run experiment')!
      .trigger('click')
    await flushPromises()
    expect(measurementBusy.value).toBe(true)
    expect(languageButton('RU').attributes('disabled')).toBeDefined()
    expect(setLocale('ru')).toBe(false)
    expect(wrapper!.text()).toContain('Language switching is disabled')
    done(records)
    await flushPromises()
    const saved = useExperimentResults().latest.value.baseline!
    expect(saved.conditions.locale).toBe('en')
    expect(saved.result.locale).toBe('en')
    expect(measurementBusy.value).toBe(false)
    const original = JSON.stringify(saved)
    await languageButton('RU').trigger('click')
    expect(JSON.stringify(useExperimentResults().latest.value.baseline)).toBe(original)
    expect(wrapper!.text()).toContain('Выполнен')
    expect(wrapper!.get('output[aria-label="Полученные записи"]').text()).toBe('3')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
  it('keeps the language locked for an entire benchmark and releases it on cancellation', async () => {
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      width: 800,
      height: 360,
    } as DOMRect)
    const scroll = HTMLElement.prototype.scrollIntoView
    HTMLElement.prototype.scrollIntoView = vi.fn()
    fetchMock.mockImplementationOnce(() => new Promise(() => {}))
    try {
      await app('/comparison')
      await wrapper!
        .findAll('button')
        .find((button) => button.text() === 'Run benchmark')!
        .trigger('click')
      await flushPromises()
      expect(measurementBusy.value).toBe(true)
      expect(languageButton('RU').attributes('disabled')).toBeDefined()
      expect(setLocale('ru')).toBe(false)
      await wrapper!
        .findAll('button')
        .find((button) => button.text() === 'Cancel benchmark')!
        .trigger('click')
      await flushPromises()
      expect(measurementBusy.value).toBe(false)
      expect(setLocale('ru')).toBe(true)
      expect(useExperimentResults().benchmark.value).toBeNull()
    } finally {
      HTMLElement.prototype.scrollIntoView = scroll
    }
  })
  it('captures a benchmark locale and locks it even between measured runs', async () => {
    setLocale('ru')
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
    const container = document.createElement('div')
    container.scrollIntoView = vi.fn()
    container.getBoundingClientRect = () => ({ width: 800, height: 360 }) as DOMRect
    let session!: ReturnType<typeof useBenchmark>
    const attempts: boolean[] = []
    wrapper = mount(
      defineComponent({
        setup() {
          session = useBenchmark(
            async (experiment) => {
              attempts.push(setLocale('en'))
              return {
                getContainer: () => container,
                reset: vi.fn(),
                run: async () => fixtureResult({ experiment, locale: getLocale() }),
              }
            },
            async () => {
              attempts.push(setLocale('en'))
            },
          )
          return () => h(LanguageSwitcher)
        },
      }),
    )
    await session.run()
    expect(session.state.value).toBe('completed')
    // The final cleanup follows completion; every mounted run stays locked.
    expect(attempts.slice(0, -1).every((attempt) => attempt === false)).toBe(true)
    const saved = useExperimentResults().benchmark.value!
    expect(saved.conditions.locale).toBe('ru')
    expect(
      Object.values(saved.results)
        .flat()
        .every((result) => result.locale === 'ru'),
    ).toBe(true)
  })
  it('warns about mixed measurement locales and keeps those locales when display changes', async () => {
    const store = useExperimentResults()
    store.saveManual(fixtureResult(), fixtureConditions({ locale: 'en' }))
    store.saveManual(
      fixtureResult({ experiment: 'pagination', locale: 'ru' }),
      fixtureConditions({ locale: 'ru' }),
    )
    expect(comparableConditions(fixtureConditions(), fixtureConditions({ locale: 'ru' }))).toBe(
      false,
    )
    setLocale('ru')
    expect(captureConditions().locale).toBe('ru')
    await app('/comparison')
    expect(wrapper!.get('[role="alert"]').text()).toContain('локаль')
    const conditions = wrapper!.get('[aria-label="Условия измерений"]').text()
    expect(conditions).toContain('Локаль измерения: EN')
    expect(conditions).toContain('Локаль измерения: RU')
    expect(store.latest.value.baseline!.conditions.locale).toBe('en')
  })
  it.each(['/baseline', '/pagination', '/virtualization', '/comparison', '/how-it-works'])(
    'renders %s in Russian without unresolved dictionary keys',
    async (route) => {
      setLocale('ru')
      await app(route)
      expect(wrapper!.text()).not.toMatch(
        /\b(?:common|experiments|performance|comparison|education)\.(?:labels|policy|navigation|states|sections|messages|metrics|conditions|table|strategies)\./,
      )
      expect(wrapper!.get('main h2').text()).not.toMatch(
        /^(?:Baseline|Pagination|Virtualization|Performance comparison|How it works)$/,
      )
      if (route === '/how-it-works') {
        expect(wrapper!.text()).toContain('Профилирование в Chrome DevTools')
        expect(wrapper!.text()).toContain('Главный поток и длительные задачи')
        expect(wrapper!.text()).toContain('fetchStart')
        expect(wrapper!.text()).toContain('Относительное сравнение')
      }
    },
  )
  it('does not release another measurement lock when a stale token is released twice', () => {
    const first = acquireMeasurementLock(),
      second = acquireMeasurementLock()
    first()
    first()
    expect(setLocale('ru')).toBe(false)
    second()
    expect(setLocale('ru')).toBe(true)
  })
})
