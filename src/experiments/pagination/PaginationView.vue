<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useTemplateRef } from 'vue'
import { AlertCircle, LoaderCircle } from 'lucide-vue-next'
import { fetchOrders } from '@/api/orders'
import type { Order } from '@/types/order'
import ExperimentLayout from '@/components/experiments/ExperimentLayout.vue'
import ExperimentControls from '@/components/experiments/ExperimentControls.vue'
import MetricsOverview from '@/components/performance/MetricsOverview.vue'
import OrdersTable from '@/components/orders/OrdersTable.vue'
import OrderPagination from '@/components/orders/OrderPagination.vue'

const PAGE_SIZE = 30
const orders = ref<Order[]>([])
const currentPage = ref(1)
const state = ref<'idle' | 'loading' | 'success' | 'error'>('idle')
const error = ref<string | null>(null)
const table = useTemplateRef<InstanceType<typeof OrdersTable>>('table')
let activeController: AbortController | null = null

const totalPages = computed(() => Math.ceil(orders.value.length / PAGE_SIZE))
const startIndex = computed(() =>
  orders.value.length === 0 ? 0 : (currentPage.value - 1) * PAGE_SIZE,
)
const endIndex = computed(() => Math.min(startIndex.value + PAGE_SIZE, orders.value.length))
const visibleOrders = computed(() => orders.value.slice(startIndex.value, endIndex.value))
const renderedRows = computed(() => (state.value === 'success' ? visibleOrders.value.length : 0))
const ordersStatus = computed(() => {
  if (state.value === 'loading') return 'Loading orders…'
  if (state.value === 'error') return 'Load failed'
  if (state.value === 'success')
    return `${orders.value.length.toLocaleString('en-US')} orders loaded`
  return 'Awaiting experiment'
})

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

function cancelRequest() {
  activeController?.abort()
  activeController = null
}

function reset() {
  cancelRequest()
  orders.value = []
  currentPage.value = 1
  error.value = null
  state.value = 'idle'
}

async function run() {
  if (state.value === 'loading') return

  const controller = new AbortController()
  activeController = controller
  orders.value = []
  currentPage.value = 1
  error.value = null
  state.value = 'loading'

  // Match Baseline: remove old rows before fetching a fresh complete dataset.
  await nextTick()
  if (activeController !== controller || controller.signal.aborted) return

  try {
    const result = await fetchOrders(controller.signal)
    if (activeController !== controller || controller.signal.aborted) return
    orders.value = result
    await nextTick()
    if (activeController !== controller || controller.signal.aborted) return
    state.value = 'success'
  } catch {
    if (activeController !== controller || controller.signal.aborted) return
    error.value = 'We could not load orders. Check your connection and run the experiment again.'
    state.value = 'error'
  } finally {
    if (activeController === controller) activeController = null
  }
}

onBeforeUnmount(cancelRequest)
</script>

<template>
  <ExperimentLayout
    title="Pagination"
    number="02"
    description="Display the shared dataset in pages of 30 orders. Explore how limiting the number of rendered rows affects the interface."
    notice="One request loads all orders. Page changes stay on the client."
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
    <template #metrics><MetricsOverview :rendered-rows="renderedRows" /></template>
    <template #table>
      <OrdersTable
        v-if="orders.length > 0 || state === 'success'"
        key="results"
        ref="table"
        :orders="visibleOrders"
      >
        <template v-if="orders.length === 0" #empty>
          <p class="text-sm font-medium">No orders available.</p>
          <p class="mt-2 text-xs leading-5 text-muted-foreground">
            The dataset contains no orders.
          </p>
        </template>
      </OrdersTable>
      <OrdersTable v-else key="placeholder" :orders="[]" :loading="state === 'loading'">
        <template v-if="state === 'loading'" #empty>
          <div role="status" class="flex flex-col items-center gap-3 text-sm text-muted-foreground">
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
