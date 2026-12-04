<script setup lang="ts">
import { useLabI18n } from '@/i18n'
import { Inbox } from 'lucide-vue-next'
import { computed, useTemplateRef } from 'vue'
import type { Order } from '@/types/order'
import { getLocale } from '@/i18n'
import { orderStatusLabels } from '@/i18n/order-presentation'
import { getUsdFormatter } from '@/utils/currency'

const { t } = useLabI18n()

withDefaults(
  defineProps<{
    orders: Order[]
    loading?: boolean
    virtualWindow?: {
      totalItems: number
      startIndex: number
      topSpacerHeight: number
      bottomSpacerHeight: number
    }
  }>(),
  { loading: false, virtualWindow: undefined },
)

const viewport = useTemplateRef<HTMLDivElement>('viewport')
const header = useTemplateRef<HTMLTableSectionElement>('header')

function scrollToTop() {
  if (viewport.value) viewport.value.scrollTop = 0
}

defineExpose({ scrollToTop, viewport, header })

const statusLabels = computed(() => orderStatusLabels[getLocale()])
const usdFormatter = computed(() => getUsdFormatter(getLocale()))
</script>

<template>
  <div
    ref="viewport"
    class="orders-viewport focus-ring"
    role="region"
    :aria-label="t('experiments.table.region')"
    :aria-busy="loading"
    tabindex="0"
  >
    <table
      class="orders-table"
      :aria-rowcount="virtualWindow ? virtualWindow.totalItems + 1 : undefined"
    >
      <caption class="sr-only">
        {{
          t('experiments.table.title')
        }}
      </caption>
      <colgroup>
        <col style="width: 80px" />
        <col style="width: 180px" />
        <col style="width: 240px" />
        <col style="width: 120px" />
        <col style="width: 120px" />
      </colgroup>
      <thead ref="header">
        <tr>
          <th scope="col">ID</th>
          <th scope="col">{{ t('experiments.table.customer') }}</th>
          <th scope="col">{{ t('experiments.table.product') }}</th>
          <th scope="col" class="amount">{{ t('experiments.table.amount') }}</th>
          <th scope="col">{{ t('experiments.table.status') }}</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-if="virtualWindow"
          class="virtual-spacer"
          aria-hidden="true"
          :style="{ height: `${virtualWindow.topSpacerHeight}px` }"
        >
          <td colspan="5" :style="{ height: `${virtualWindow.topSpacerHeight}px` }" />
        </tr>
        <tr
          v-for="(order, index) in orders"
          :key="order.id"
          :aria-rowindex="virtualWindow ? virtualWindow.startIndex + index + 2 : undefined"
        >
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
        <tr
          v-if="virtualWindow"
          class="virtual-spacer"
          aria-hidden="true"
          :style="{ height: `${virtualWindow.bottomSpacerHeight}px` }"
        >
          <td colspan="5" :style="{ height: `${virtualWindow.bottomSpacerHeight}px` }" />
        </tr>
      </tbody>
    </table>
    <div v-if="orders.length === 0" class="orders-empty">
      <slot name="empty">
        <span
          class="mb-4 flex size-12 items-center justify-center rounded-xl border bg-background text-muted-foreground"
          ><Inbox class="size-5" aria-hidden="true"
        /></span>
        <p class="text-sm font-medium">{{ t('experiments.empty.title') }}</p>
        <p class="mt-2 text-xs leading-5 text-muted-foreground">
          {{ t('experiments.empty.hint') }}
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
  /* Collapsed neighboring borders can give zero-height spacers a fractional height. */
  border-collapse: separate;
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

.orders-table .virtual-spacer td {
  padding: 0;
  border: 0;
  line-height: 0;
  font-size: 0;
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
