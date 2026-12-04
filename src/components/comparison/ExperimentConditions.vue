<script setup lang="ts">
import type { MeasurementConditions } from '@/types/benchmark'
defineProps<{ items: { label: string; conditions: MeasurementConditions }[]; benchmark: boolean }>()
</script>
<template>
  <section class="rounded-xl border bg-surface p-5" aria-label="Experiment conditions">
    <h3 class="font-semibold">Experiment conditions</h3>
    <p v-if="!items.length" class="mt-3 text-sm text-muted-foreground">
      Conditions will be captured before a run.
    </p>
    <dl
      v-for="item in items"
      :key="item.label"
      class="mt-4 space-y-2 border-t pt-4 text-xs leading-5"
    >
      <dt class="font-semibold">
        {{ item.label }} · {{ new Date(item.conditions.timestamp).toLocaleString('en-US') }}
      </dt>
      <dd>
        Viewport {{ item.conditions.viewport.width }} × {{ item.conditions.viewport.height }} px ·
        Table container {{ item.conditions.container.width }} ×
        {{ item.conditions.container.height }} px
      </dd>
      <dd>
        {{ item.conditions.records.toLocaleString('en-US') }} records · cache:
        {{ item.conditions.cache }} · {{ item.conditions.rowHeight }} px rows
      </dd>
      <dd v-if="benchmark">1 warmup + 5 measured runs per strategy · 18 sequential runs</dd>
      <dd class="break-all text-muted-foreground">
        {{ item.conditions.userAgent }} · App version:
        {{ item.conditions.appVersion ?? 'Unavailable' }}
      </dd>
    </dl>
    <p class="mt-5 text-xs leading-6 text-muted-foreground">
      Use a production build and keep this tab foregrounded with fixed viewport and container
      dimensions. JIT, garbage collection, browser version, hardware, connections, network and
      background load affect runs. No forced garbage collection is used. Profiling settings,
      CPU/network throttling and all environmental conditions cannot be detected automatically. Five
      runs do not establish statistical significance. DOM readiness and approximate frame
      opportunities do not guarantee paint completion.
    </p>
  </section>
</template>
