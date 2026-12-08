import en from './locales/en'
import ru from './locales/ru'
import type { OrderStatus } from '@/types/order'
import type { SupportedLocale } from './types'

// Plain, eager dictionaries: the shared row loop never invokes t() for statuses.
export const orderStatusLabels: Record<SupportedLocale, Record<OrderStatus, string>> = {
  en: en.experiments.status,
  ru: ru.experiments.status,
}
