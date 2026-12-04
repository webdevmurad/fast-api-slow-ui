<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import { AlertCircle, LoaderCircle } from 'lucide-vue-next'
import type { Order } from '@/types/order'
import ExperimentLayout from '@/components/experiments/ExperimentLayout.vue'
import ExperimentControls from '@/components/experiments/ExperimentControls.vue'
import MetricsOverview from '@/components/performance/MetricsOverview.vue'
import PerformanceTimeline from '@/components/performance/PerformanceTimeline.vue'
import OrdersTable from '@/components/orders/OrdersTable.vue'
import VirtualizedOrdersTable from '@/components/orders/VirtualizedOrdersTable.vue'
import { useExperimentPerformance } from '@/composables/useExperimentPerformance'

const props = withDefaults(defineProps<{ benchmark?: boolean }>(), { benchmark: false })
const layout = useTemplateRef<InstanceType<typeof ExperimentLayout>>('layout')
const getContainer = () => layout.value?.getContainer() ?? null
const orders = ref<Order[]>([])
const renderedRows = ref(0)
const table = useTemplateRef<InstanceType<typeof VirtualizedOrdersTable>>('virtualTable')
const { state, error, result, run, reset } = useExperimentPerformance(
  'virtualization',
  {
    getContainer,
    clear: () => {
      orders.value = []
      renderedRows.value = 0
    },
    apply: (records) => {
      orders.value = records
    },
    renderedRows: () => renderedRows.value,
    waitForDom: async () => {
      await table.value?.whenReady()
    },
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
    title="Virtualization"
    number="03"
    description="Render a visible window of fixed-height rows from the shared dataset. Explore virtual scrolling without a third-party library."
    notice="Fixed 40 px rows. Five extra rows on each side of the visible window."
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
        <VirtualizedOrdersTable
          v-if="orders.length > 0 || state === 'success'"
          key="results"
          ref="virtualTable"
          :orders="orders"
          @rendered-rows="renderedRows = $event"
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
