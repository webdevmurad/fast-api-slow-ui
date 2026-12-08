<script setup lang="ts">
import { useLabI18n } from '@/i18n'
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
const table = useTemplateRef<InstanceType<typeof VirtualizedOrdersTable>>('virtualTable')
const orders = ref<Order[]>([])
const renderedRows = ref(0)

const { t, num } = useLabI18n()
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
  if (state.value === 'loading') return t('experiments.loading')
  if (state.value === 'error') return t('experiments.failed')
  if (state.value === 'success')
    return t(
      'experiments.loaded',
      { count: num(orders.value.length) },
      { plural: orders.value.length },
    )
  return t('experiments.awaiting')
})

function getContainer() {
  return layout.value?.getContainer() ?? null
}

async function runForBenchmark() {
  await run()
  return result.value
}

defineExpose({
  run: runForBenchmark,
  reset,
  getContainer,
})
</script>

<template>
  <ExperimentLayout
    ref="layout"
    :benchmark="benchmark"
    :title="t('experiments.names.virtualization')"
    number="03"
    :description="t('experiments.intro.virtualization')"
    :notice="t('experiments.notice.virtualization')"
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

    <template #metrics>
      <MetricsOverview :result="result" :current-rendered-rows="renderedRows" />
    </template>

    <template #timeline><PerformanceTimeline :result="result" /></template>

    <template #table>
      <div class="measurement-container h-[360px] min-w-0">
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
              <p>{{ t('experiments.loading') }}</p>
            </div>
          </template>

          <template v-else-if="state === 'error'" #empty>
            <div role="alert" class="max-w-sm text-sm">
              <AlertCircle class="mx-auto mb-3 size-5 text-destructive" aria-hidden="true" />
              <p class="font-medium">{{ t('experiments.errorTitle') }}</p>
              <p class="mt-2 text-xs leading-5 text-muted-foreground">
                {{ error ? t(error) : '' }}
              </p>
            </div>
          </template>
        </OrdersTable>
      </div>
    </template>
  </ExperimentLayout>
</template>
