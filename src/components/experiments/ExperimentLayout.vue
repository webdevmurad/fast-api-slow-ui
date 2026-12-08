<script setup lang="ts">
import { useLabI18n } from '@/i18n'
import { Database, Info } from 'lucide-vue-next'
import ExperimentControls from './ExperimentControls.vue'
import MetricsOverview from '@/components/performance/MetricsOverview.vue'
import PerformanceTimeline from '@/components/performance/PerformanceTimeline.vue'
import OrdersPanel from '@/components/orders/OrdersPanel.vue'
import { Badge } from '@/components/ui/badge'
import { useTemplateRef } from 'vue'

const { t, num } = useLabI18n()

const root = useTemplateRef<HTMLElement>('root')
function getContainer() {
  return root.value?.querySelector<HTMLElement>('.measurement-container') ?? null
}
defineExpose({ getContainer })

withDefaults(
  defineProps<{
    title: string
    description: string
    number: string
    notice?: string
    ordersStatus?: string
    benchmark?: boolean
  }>(),
  {
    notice: undefined,
    ordersStatus: undefined,
  },
)
</script>

<template>
  <section ref="root" :aria-label="t('experiments.region', { title })">
    <div class="flex flex-wrap items-start justify-between gap-5">
      <div class="max-w-2xl">
        <div class="flex flex-wrap items-center gap-3">
          <h2 class="text-2xl font-semibold tracking-tight">{{ title }}</h2>
          <Badge
            variant="outline"
            class="bg-surface text-[11px] font-medium text-muted-foreground"
            >{{ t('experiments.number', { number }) }}</Badge
          >
        </div>
        <p class="mt-2 text-sm leading-6 text-muted-foreground">{{ description }}</p>
      </div>
      <div v-if="!benchmark">
        <slot name="controls"><ExperimentControls /></slot>
      </div>
    </div>

    <div
      class="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs leading-5 text-muted-foreground"
    >
      <p class="flex items-center gap-1.5">
        <Database class="size-3.5" aria-hidden="true" />
        {{ t('experiments.sharedDataset', { count: num(5000) }) }}
      </p>
      <p class="flex items-center gap-1.5">
        <Info class="size-3.5" aria-hidden="true" /> {{ notice ?? t('experiments.futureControls') }}
      </p>
    </div>

    <div v-if="!benchmark" class="mt-6">
      <slot name="metrics"><MetricsOverview /></slot>
    </div>
    <div class="mt-6 grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <OrdersPanel :status="ordersStatus ?? t('experiments.awaiting')"
        ><slot name="table"
      /></OrdersPanel>
      <slot v-if="!benchmark" name="timeline"><PerformanceTimeline /></slot>
    </div>
  </section>
</template>
