<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import { AlertCircle, LoaderCircle } from 'lucide-vue-next'
import type { Order } from '@/types/order'
import ExperimentLayout from '@/components/experiments/ExperimentLayout.vue'
import ExperimentControls from '@/components/experiments/ExperimentControls.vue'
import MetricsOverview from '@/components/performance/MetricsOverview.vue'
import PerformanceTimeline from '@/components/performance/PerformanceTimeline.vue'
import OrdersTable from '@/components/orders/OrdersTable.vue'
import { useExperimentPerformance } from '@/composables/useExperimentPerformance'

const props = withDefaults(defineProps<{ benchmark?: boolean }>(), { benchmark: false })
const layout = useTemplateRef<InstanceType<typeof ExperimentLayout>>('layout')
const getContainer = () => layout.value?.getContainer() ?? null
const orders = ref<Order[]>([])
const renderedRows = computed(() => orders.value.length)
const { state, error, result, run, reset } = useExperimentPerformance(
  'baseline',
  {
    getContainer,
    clear: () => {
      orders.value = []
    },
    apply: (records) => {
      orders.value = records
    },
    renderedRows: () => orders.value.length,
  },
  { benchmark: props.benchmark },
)
const ordersStatus = computed(() => {
  if (state.value === 'loading') return 'Loading orders…'
  if (state.value === 'error') return 'Load failed'
  if (state.value === 'success')
    return orders.value.length.toLocaleString('en-US') + ' orders loaded'
  return 'Awaiting experiment'
})
defineExpose({
  run: async () => {
    await run()
    return result.value
  },
  reset,
  getContainer,
})
</script>

<template>
  <ExperimentLayout
    ref="layout"
    :benchmark="benchmark"
    title="Baseline"
    number="01"
    description="Render all 5,000 orders with a standard Vue v-for loop. The starting point for exploring the cost of a full DOM update."
    notice="Each run recreates all rows in the table."
    :orders-status="ordersStatus"
  >
    <template #controls>
      <ExperimentControls
        :disabled="false"
        :loading="state === 'loading'"
        @run="run"
        @reset="reset"
      />
    </template>
    <template #metrics
      ><MetricsOverview :result="result" :current-rendered-rows="renderedRows"
    /></template>
    <template #timeline><PerformanceTimeline :result="result" /></template>
    <template #table
      ><div class="measurement-container h-[360px] min-w-0">
        <OrdersTable
          v-if="orders.length > 0 || state === 'success'"
          key="results"
          :orders="orders"
        />
        <OrdersTable v-else key="placeholder" :orders="[]" :loading="state === 'loading'">
          <template v-if="state === 'loading'" #empty>
            <div
              role="status"
              class="flex flex-col items-center gap-3 text-sm text-muted-foreground"
            >
              <LoaderCircle
                class="size-5 animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
              <p>Loading orders…</p>
            </div>
          </template>
          <template v-else-if="state === 'error'" #empty>
            <div role="alert" class="max-w-sm text-sm">
              <AlertCircle class="mx-auto mb-3 size-5 text-destructive" aria-hidden="true" />
              <p class="font-medium">Unable to load orders</p>
              <p class="mt-2 text-xs leading-5 text-muted-foreground">{{ error }}</p>
            </div>
          </template>
        </OrdersTable>
      </div></template
    >
  </ExperimentLayout>
</template>
