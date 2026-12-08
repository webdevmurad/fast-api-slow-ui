import { config } from '@vue/test-utils'
import { beforeEach } from 'vitest'
import { i18n, setLocale } from '@/i18n'

config.global.plugins.push(i18n)
beforeEach(() => {
  setLocale('en')
  try {
    globalThis.localStorage?.clear()
  } catch {
    /* Storage failure is tested separately. */
  }
})
