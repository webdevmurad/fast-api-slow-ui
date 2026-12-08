import { createApp } from 'vue'
import '@fontsource-variable/inter'
import '@/assets/styles/main.css'

import App from './App.vue'
import router from './router'
import { i18n, initializeLocale } from './i18n'

initializeLocale()
createApp(App).use(i18n).use(router).mount('#app')
