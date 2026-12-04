<script setup lang="ts">
import { useLabI18n } from '@/i18n'
import { computed, nextTick, useTemplateRef, watch } from 'vue'
import OrdersTable from './OrdersTable.vue'
import type { Order } from '@/types/order'
import { useVirtualScroll } from '@/composables/useVirtualScroll'

const { t } = useLabI18n()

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

// The parent already awaited its first patch. Wait for the post-mount size
// watcher and initial row-window patch too, without forcing any layout for timing.
async function whenReady() {
  await nextTick()
}
defineExpose({ whenReady })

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
      <p class="text-sm font-medium">{{ t('experiments.empty.noOrders') }}</p>
      <p class="mt-2 text-xs leading-5 text-muted-foreground">
        {{ t('experiments.empty.dataset') }}
      </p>
    </template>
  </OrdersTable>
</template>
