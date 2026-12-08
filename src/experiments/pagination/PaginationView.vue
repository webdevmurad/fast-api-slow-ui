<script setup lang="ts">
import { useLabI18n } from '@/i18n'
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import { AlertCircle, LoaderCircle } from 'lucide-vue-next'
import type { Order } from '@/types/order'
import ExperimentLayout from '@/components/experiments/ExperimentLayout.vue'
import ExperimentControls from '@/components/experiments/ExperimentControls.vue'
import MetricsOverview from '@/components/performance/MetricsOverview.vue'
import PerformanceTimeline from '@/components/performance/PerformanceTimeline.vue'
import OrdersTable from '@/components/orders/OrdersTable.vue'
import OrderPagination from '@/components/orders/OrderPagination.vue'
import { useExperimentPerformance } from '@/composables/useExperimentPerformance'

const PAGE_SIZE = 30

const props = withDefaults(defineProps<{ benchmark?: boolean }>(), { benchmark: false })

const layout = useTemplateRef<InstanceType<typeof ExperimentLayout>>('layout')
const table = useTemplateRef<InstanceType<typeof OrdersTable>>('table')
const orders = ref<Order[]>([])
const currentPage = ref(1)

const { t, num } = useLabI18n()
const { state, error, result, run, reset } = useExperimentPerformance(
  'pagination',
  {
    getContainer,
    clear: () => {
      orders.value = []
      currentPage.value = 1
    },
    apply: (records) => {
      orders.value = records
    },
    renderedRows: () => visibleOrders.value.length,
  },
  { benchmark: props.benchmark },
)

const totalPages = computed(() => Math.ceil(orders.value.length / PAGE_SIZE))
const startIndex = computed(() =>
  orders.value.length === 0 ? 0 : (currentPage.value - 1) * PAGE_SIZE,
)
const endIndex = computed(() => Math.min(startIndex.value + PAGE_SIZE, orders.value.length))
const visibleOrders = computed(() => orders.value.slice(startIndex.value, endIndex.value))
const renderedRows = computed(() => visibleOrders.value.length)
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

async function goToPage(page: number) {
  if (
    state.value !== 'success' ||
    !Number.isInteger(page) ||
    page < 1 ||
    page > totalPages.value ||
    page === currentPage.value
  )
    return

  currentPage.value = page
  await nextTick()
  table.value?.scrollToTop()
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
    :title="t('experiments.names.pagination')"
    number="02"
    :description="t('experiments.intro.pagination')"
    :notice="t('experiments.notice.pagination')"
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
        <OrdersTable
          v-if="orders.length > 0 || state === 'success'"
          key="results"
          ref="table"
          :orders="visibleOrders"
        >
          <template v-if="orders.length === 0" #empty>
            <p class="text-sm font-medium">{{ t('experiments.empty.noOrders') }}</p>
            <p class="mt-2 text-xs leading-5 text-muted-foreground">
              {{ t('experiments.empty.dataset') }}
            </p>
          </template>
        </OrdersTable>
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
      <OrderPagination
        v-if="state === 'success' && totalPages > 0"
        :current-page="currentPage"
        :total-pages="totalPages"
        :total-orders="orders.length"
        :start-index="startIndex"
        :end-index="endIndex"
        @change="goToPage"
      />
    </template>
  </ExperimentLayout>
</template>
