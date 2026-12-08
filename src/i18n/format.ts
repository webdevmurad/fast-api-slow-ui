import { localeTags, type SupportedLocale } from './types'

const options = {
  integer: { maximumFractionDigits: 0 },
  decimal: { minimumFractionDigits: 2, maximumFractionDigits: 2 },
  dimension: { maximumFractionDigits: 2 },
  ratio: { minimumFractionDigits: 2, maximumFractionDigits: 2 },
  percent: { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 },
  currency: { style: 'currency', currency: 'USD' },
} satisfies Record<string, Intl.NumberFormatOptions>

export type NumberStyle = keyof typeof options

export const formatters = Object.fromEntries(
  Object.entries(localeTags).map(([locale, tag]) => [
    locale,
    {
      numbers: Object.fromEntries(
        Object.entries(options).map(([key, value]) => [key, new Intl.NumberFormat(tag, value)]),
      ) as Record<NumberStyle, Intl.NumberFormat>,
      date: new Intl.DateTimeFormat(tag, { dateStyle: 'short', timeStyle: 'medium' }),
    },
  ]),
) as Record<
  SupportedLocale,
  { numbers: Record<NumberStyle, Intl.NumberFormat>; date: Intl.DateTimeFormat }
>

export const formatNumber = (
  value: number,
  locale: SupportedLocale,
  style: NumberStyle = 'integer',
) => formatters[locale].numbers[style].format(value)
