export const supportedLocales = ['en', 'ru'] as const
export type SupportedLocale = (typeof supportedLocales)[number]

export const localeTags: Record<SupportedLocale, string> = { en: 'en-US', ru: 'ru-RU' }

export function isSupportedLocale(value: unknown): value is SupportedLocale {
  return value === 'en' || value === 'ru'
}
