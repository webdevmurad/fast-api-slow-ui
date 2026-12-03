<script setup lang="ts">
import { Braces, Globe2, LayoutList, Rows3 } from 'lucide-vue-next'
import MetricCard from './MetricCard.vue'

withDefaults(
  defineProps<{
    network?: number | null
    jsonParsing?: number | null
    domUpdate?: number | null
    renderedRows?: number | null
  }>(),
  { network: null, jsonParsing: null, domUpdate: null, renderedRows: null },
)
</script>

<template>
  <section
    aria-label="Performance metrics"
    class="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 md:grid-cols-4 sm:gap-4"
  >
    <MetricCard label="Network" :icon="Globe2" :value="network" unit="ms" />
    <MetricCard label="JSON parsing" :icon="Braces" :value="jsonParsing" unit="ms" />
    <MetricCard label="DOM update" :icon="LayoutList" :value="domUpdate" unit="ms" />
    <MetricCard label="Rendered rows" :icon="Rows3" :value="renderedRows" unit="rows" />
  </section>
</template>
