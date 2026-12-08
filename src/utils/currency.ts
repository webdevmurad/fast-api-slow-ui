import { formatters } from '@/i18n/format'
import type { SupportedLocale } from '@/i18n/types'

export const getUsdFormatter = (locale: SupportedLocale) => formatters[locale].numbers.currency
