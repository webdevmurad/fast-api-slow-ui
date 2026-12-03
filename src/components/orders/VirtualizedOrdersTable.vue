<script setup lang="ts">
import { computed, useTemplateRef, watch } from 'vue'
import OrdersTable from './OrdersTable.vue'
import type { Order } from '@/types/order'
import { useVirtualScroll } from '@/composables/useVirtualScroll'

const props = defineProps<{ orders: Order[] }>()
const emit = defineEmits<{ renderedRows: [count: number] }>()
const table = useTemplateRef<InstanceType<typeof OrdersTable>>('table')
const viewport = computed(() => table.value?.viewport ?? null)
const header = computed(() => table.value?.header ?? null)
const totalItems = computed(() => props.orders.length)
const { range } = useVirtualScroll(totalItems, viewport, header, 40, 5)
const visibleOrders = computed(() =>
  props.orders.slice(range.value.startIndex, range.value.endIndex),
)

// Report data rows only, after Vue patches the new window; never count spacers.
watch(
  () => visibleOrders.value.length,
  (count) => emit('renderedRows', count),
  { flush: 'post', immediate: true },
)
</script>

<template>
  <OrdersTable ref="table" :orders="visibleOrders" :virtual-window="range">
    <template v-if="orders.length === 0" #empty>
      <p class="text-sm font-medium">No orders available.</p>
      <p class="mt-2 text-xs leading-5 text-muted-foreground">The dataset contains no orders.</p>
    </template>
  </OrdersTable>
</template>
