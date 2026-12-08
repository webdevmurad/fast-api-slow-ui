<script setup lang="ts">
import { computed } from 'vue'
import { useLabI18n } from '@/i18n'
import { ArrowUpRight } from 'lucide-vue-next'

const { t } = useLabI18n()
const references = computed(() => [
  [t('education.references.reactivity'), 'https://vuejs.org/guide/extras/reactivity-in-depth.html'],
  [t('education.references.rendering'), 'https://vuejs.org/guide/extras/rendering-mechanism.html'],
  [
    t('education.references.performance'),
    'https://vuejs.org/guide/best-practices/performance.html',
  ],
  [t('education.references.nextTick'), 'https://vuejs.org/api/general.html#nexttick'],
  [
    t('education.references.performanceApi'),
    'https://developer.mozilla.org/en-US/docs/Web/API/Performance_API',
  ],
  [
    t('education.references.resourceTiming'),
    'https://developer.mozilla.org/en-US/docs/Web/API/PerformanceResourceTiming',
  ],
  [
    t('education.references.observer'),
    'https://developer.mozilla.org/en-US/docs/Web/API/PerformanceObserver',
  ],
  [
    t('education.references.longTiming'),
    'https://developer.mozilla.org/en-US/docs/Web/API/PerformanceLongTaskTiming',
  ],
  [
    t('education.references.raf'),
    'https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame',
  ],
  [
    t('education.references.renderingPerformance'),
    'https://web.dev/articles/rendering-performance',
  ],
  [t('education.references.longTasks'), 'https://web.dev/articles/optimize-long-tasks/'],
  [
    t('education.references.devtools'),
    'https://developer.chrome.com/docs/devtools/performance/reference/',
  ],
])
</script>
<template>
  <ul class="grid min-w-0 gap-2 sm:grid-cols-2" :aria-label="t('education.references.region')">
    <li v-for="[title, url] in references" :key="url" class="min-w-0">
      <a
        :href="url"
        target="_blank"
        rel="noopener noreferrer"
        class="flex h-full items-start justify-between gap-2 rounded-lg border bg-surface p-3 text-xs leading-5 focus-ring"
        >{{ title }}<ArrowUpRight class="mt-0.5 size-3.5 shrink-0" aria-hidden="true" /><span
          class="sr-only"
        >
          {{ t('common.newTab') }}</span
        ></a
      >
    </li>
  </ul>
</template>
