<script setup lang="ts">
import { ArrowUpRight } from 'lucide-vue-next'
const references = [
  ['Vue — Reactivity in Depth', 'https://vuejs.org/guide/extras/reactivity-in-depth.html'],
  ['Vue — Rendering Mechanism', 'https://vuejs.org/guide/extras/rendering-mechanism.html'],
  ['Vue — Performance', 'https://vuejs.org/guide/best-practices/performance.html'],
  ['Vue — nextTick', 'https://vuejs.org/api/general.html#nexttick'],
  ['MDN — Performance API', 'https://developer.mozilla.org/en-US/docs/Web/API/Performance_API'],
  [
    'MDN — PerformanceResourceTiming',
    'https://developer.mozilla.org/en-US/docs/Web/API/PerformanceResourceTiming',
  ],
  [
    'MDN — PerformanceObserver',
    'https://developer.mozilla.org/en-US/docs/Web/API/PerformanceObserver',
  ],
  [
    'MDN — PerformanceLongTaskTiming',
    'https://developer.mozilla.org/en-US/docs/Web/API/PerformanceLongTaskTiming',
  ],
  [
    'MDN — requestAnimationFrame',
    'https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame',
  ],
  ['web.dev — Rendering performance', 'https://web.dev/articles/rendering-performance'],
  ['web.dev — Optimize long tasks', 'https://web.dev/articles/optimize-long-tasks/'],
  [
    'Chrome DevTools — Performance reference',
    'https://developer.chrome.com/docs/devtools/performance/reference/',
  ],
]
</script>
<template>
  <ul class="grid min-w-0 gap-2 sm:grid-cols-2" aria-label="Official documentation">
    <li v-for="[title, url] in references" :key="url" class="min-w-0">
      <a
        :href="url"
        target="_blank"
        rel="noopener noreferrer"
        class="flex h-full items-start justify-between gap-2 rounded-lg border bg-surface p-3 text-xs leading-5 focus-ring"
        >{{ title }}<ArrowUpRight class="mt-0.5 size-3.5 shrink-0" aria-hidden="true" /><span
          class="sr-only"
        >
          (opens in a new tab)</span
        ></a
      >
    </li>
  </ul>
</template>
