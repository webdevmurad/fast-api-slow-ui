import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'

const base = '/fast-api-slow-ui/'

export default defineConfig({
  base,
  build: {
    license: { fileName: 'third-party-licenses.txt' },
  },
  plugins: [vue(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.ts'],
    clearMocks: true,
    setupFiles: ['tests/setup-i18n.ts'],
    env: { BASE_URL: base },
    environmentOptions: { jsdom: { url: `http://localhost${base}` } },
  },
})
