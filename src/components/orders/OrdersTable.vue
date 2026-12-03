<script setup lang="ts">
import { Inbox } from 'lucide-vue-next'
import { useTemplateRef } from 'vue'
import type { Order, OrderStatus } from '@/types/order'
import { usdFormatter } from '@/utils/currency'

withDefaults(defineProps<{ orders: Order[]; loading?: boolean }>(), { loading: false })

const viewport = useTemplateRef<HTMLDivElement>('viewport')

function scrollToTop() {
  if (viewport.value) viewport.value.scrollTop = 0
}

defineExpose({ scrollToTop })

const statusLabels: Record<OrderStatus, string> = {
  completed: 'Completed',
  pending: 'Pending',
  cancelled: 'Cancelled',
}
</script>

<template>
  <div
    ref="viewport"
    class="orders-viewport focus-ring"
    role="region"
    aria-label="Orders table, scroll to view more rows or columns"
    :aria-busy="loading"
    tabindex="0"
  >
    <table class="orders-table">
      <caption class="sr-only">
        Orders
      </caption>
      <colgroup>
        <col style="width: 80px" />
        <col style="width: 180px" />
        <col style="width: 240px" />
        <col style="width: 120px" />
        <col style="width: 120px" />
      </colgroup>
      <thead>
        <tr>
          <th scope="col">ID</th>
          <th scope="col">Customer</th>
          <th scope="col">Product</th>
          <th scope="col" class="amount">Amount</th>
          <th scope="col">Status</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="order in orders" :key="order.id">
          <td>{{ order.id }}</td>
          <td>{{ order.customer }}</td>
          <td>{{ order.product }}</td>
          <td class="amount">{{ usdFormatter.format(order.amount) }}</td>
          <td>
            <span class="order-status" :class="`order-status--${order.status}`">{{
              statusLabels[order.status]
            }}</span>
          </td>
        </tr>
      </tbody>
    </table>
    <div v-if="orders.length === 0" class="orders-empty">
      <slot name="empty">
        <span
          class="mb-4 flex size-12 items-center justify-center rounded-xl border bg-background text-muted-foreground"
          ><Inbox class="size-5" aria-hidden="true"
        /></span>
        <p class="text-sm font-medium">No data loaded.</p>
        <p class="mt-2 text-xs leading-5 text-muted-foreground">
          Run the experiment to display orders.
        </p>
      </slot>
    </div>
  </div>
</template>

<style scoped>
.orders-viewport {
  height: 360px;
  overflow: auto;
}

.orders-table {
  width: 100%;
  min-width: 740px;
  table-layout: fixed;
  border-spacing: 0;
  font-size: 12px;
  text-align: left;
}

.orders-table tr {
  height: 40px;
}

.orders-table th,
.orders-table td {
  box-sizing: border-box;
  height: 40px;
  padding: 0 16px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  border-bottom: 1px solid var(--border);
  line-height: 20px;
}

.orders-table th {
  position: sticky;
  top: 0;
  z-index: 1;
  background: var(--background);
  color: var(--muted-foreground);
  font-weight: 500;
}

.orders-table .amount {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.orders-empty {
  display: flex;
  min-height: 320px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 32px 20px;
  text-align: center;
}

.order-status {
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 8px;
  border-radius: 8px;
  font-size: 11px;
  font-weight: 500;
}

.order-status--completed {
  background: var(--status-completed-background);
  color: var(--status-completed-foreground);
}

.order-status--pending {
  background: var(--status-pending-background);
  color: var(--status-pending-foreground);
}

.order-status--cancelled {
  background: var(--status-cancelled-background);
  color: var(--status-cancelled-foreground);
}
</style>
