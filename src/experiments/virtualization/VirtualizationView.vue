<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'
import { AlertCircle, LoaderCircle } from 'lucide-vue-next'
import { fetchOrders } from '@/api/orders'
import type { Order } from '@/types/order'
import ExperimentLayout from '@/components/experiments/ExperimentLayout.vue'
import ExperimentControls from '@/components/experiments/ExperimentControls.vue'
import MetricsOverview from '@/components/performance/MetricsOverview.vue'
import OrdersTable from '@/components/orders/OrdersTable.vue'
import VirtualizedOrdersTable from '@/components/orders/VirtualizedOrdersTable.vue'

const orders = ref<Order[]>([])
const state = ref<'idle' | 'loading' | 'success' | 'error'>('idle')
const error = ref<string | null>(null)
const renderedRows = ref(0)
let activeController: AbortController | null = null

const ordersStatus = computed(() => {
  if (state.value === 'loading') return 'Loading orders…'
  if (state.value === 'error') return 'Load failed'
  if (state.value === 'success')
    return `${orders.value.length.toLocaleString('en-US')} orders loaded`
  return 'Awaiting experiment'
})

function cancelRequest() {
  activeController?.abort()
  activeController = null
}

function reset() {
  cancelRequest()
  orders.value = []
  renderedRows.value = 0
  error.value = null
  state.value = 'idle'
}

async function run() {
  if (state.value === 'loading') return
  const controller = new AbortController()
  activeController = controller
  orders.value = []
  renderedRows.value = 0
  error.value = null
  state.value = 'loading'

  // Match Baseline/Pagination: dispose the previous table before refetching.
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
      ><MetricsOverview :rendered-rows="state === 'success' ? renderedRows : 0"
    /></template>
    <template #table>
      <VirtualizedOrdersTable
        v-if="orders.length > 0 || state === 'success'"
        key="results"
        :orders="orders"
        @rendered-rows="renderedRows = $event"
      />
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
    </template>
  </ExperimentLayout>
</template>
