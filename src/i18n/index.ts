import { createI18n, useI18n } from 'vue-i18n'
import en from './locales/en'
import ru from './locales/ru'
import { isSupportedLocale, type SupportedLocale } from './types'
import { measurementBusy } from './measurement-lock'
import { formatNumber, formatters, type NumberStyle } from './format'

export const localeStorageKey = 'fast-api-slow-ui:locale'

export function readSavedLocale(): SupportedLocale {
  try {
    const saved = globalThis.localStorage?.getItem(localeStorageKey)
    return isSupportedLocale(saved) ? saved : 'en'
  } catch {
    return 'en'
  }
}

// Russian: zero, singular, paucal, plural (including 11–14).
export function russianPlural(choice: number) {
  const count = Math.abs(choice)
  if (count === 0) return 0
  if (count % 10 === 1 && count % 100 !== 11) return 1
  if (count % 10 >= 2 && count % 10 <= 4 && !(count % 100 >= 12 && count % 100 <= 14)) return 2
  return 3
}

export const i18n = createI18n<[typeof en], SupportedLocale, false>({
  legacy: false,
  locale: readSavedLocale(),
  fallbackLocale: 'en',
  messages: { en, ru },
  pluralRules: { ru: russianPlural },
})

export function getLocale(): SupportedLocale {
  return i18n.global.locale.value
}

export function setLocale(locale: SupportedLocale): boolean {
  if (!isSupportedLocale(locale) || measurementBusy.value) return false

  i18n.global.locale.value = locale
  if (globalThis.document) document.documentElement.lang = locale

  try {
    globalThis.localStorage?.setItem(localeStorageKey, locale)
  } catch {
    /* Preference remains usable in memory. */
  }

  return true
}

export function initializeLocale() {
  // Compile eager message resources outside every measured interval.
  function prepare(value: object, prefix = '') {
    for (const [key, entry] of Object.entries(value)) {
      const path = prefix ? `${prefix}.${key}` : key
      if (typeof entry === 'string') {
        i18n.global.t(path, {}, { locale: 'en', missingWarn: false })
        i18n.global.t(path, {}, { locale: 'ru', missingWarn: false })
      } else prepare(entry, path)
    }
  }

  prepare(en)
  if (globalThis.document) document.documentElement.lang = getLocale()
}

export function useLabI18n() {
  const composer = useI18n({ useScope: 'global' })

  return {
    ...composer,
    num: (value: number, style: NumberStyle = 'integer') => formatNumber(value, getLocale(), style),
    date: (value: number) => formatters[getLocale()].date.format(value),
    unit: (value: string, count = 0) =>
      value ? composer.t(`common.units.${value}`, {}, { plural: count }) : '',
  }
}

export const translate = (key: string, values: Record<string, unknown> = {}) =>
  i18n.global.t(key, values)

type MessageSchema = typeof en

declare module 'vue-i18n' {
  export interface DefineLocaleMessage {
    common: MessageSchema['common']
    experiments: MessageSchema['experiments']
    performance: MessageSchema['performance']
    comparison: MessageSchema['comparison']
    education: MessageSchema['education']
  }
}
