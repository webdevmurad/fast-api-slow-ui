<script setup lang="ts">
import { computed } from 'vue'
import { useLabI18n } from '@/i18n'
import { RouterLink } from 'vue-router'
import CodeExample from './CodeExample.vue'

const { t, num } = useLabI18n()
const examples = [
  {
    id: 'baseline',
    get title() {
      return t('experiments.names.baseline')
    },
    get text() {
      return t('education.strategies.baseline')
    },
    code: 'const orders = ref<Order[]>([])\n// Shared OrdersTable row template:\n<tr v-for="(order, index) in orders" :key="order.id">\n  <!-- five cells per order -->\n</tr>',
  },
  {
    id: 'pagination',
    get title() {
      return t('experiments.names.pagination')
    },
    get text() {
      return t('education.strategies.pagination')
    },
    code: 'const PAGE_SIZE = 30\nconst visibleOrders = computed(() =>\n  orders.value.slice(startIndex.value, endIndex.value),\n)',
  },
  {
    id: 'virtualization',
    get title() {
      return t('experiments.names.virtualization')
    },
    get text() {
      return t('education.strategies.virtualization')
    },
    code: 'const { range } = useVirtualScroll(\n  totalItems, viewport, header, 40, 5,\n)\nconst visibleOrders = computed(() =>\n  props.orders.slice(range.value.startIndex, range.value.endIndex),\n)',
  },
]
const characteristics = computed(() => [
  [t('performance.labels.records'), num(5000), num(5000), num(5000)],
  [t('education.strategies.requests'), num(1), num(1), num(1)],
  [
    t('education.strategies.rows'),
    num(5000),
    t('education.strategies.pageLimit'),
    t('education.strategies.dynamic'),
  ],
  [
    t('education.strategies.continuous'),
    t('common.yes'),
    t('education.strategies.pageControls'),
    t('common.yes'),
  ],
  [t('education.strategies.additionalRequests'), t('common.no'), t('common.no'), t('common.no')],
])
</script>
<template>
  <div class="space-y-5">
    <article
      v-for="example in examples"
      :key="example.id"
      class="min-w-0 rounded-xl border bg-surface p-4 sm:p-5"
    >
      <h4>{{ example.title }}</h4>
      <p class="my-3">{{ example.text }}</p>
      <CodeExample
        :label="t('education.strategies.extract', { strategy: example.title })"
        :code="example.code"
      />
      <RouterLink
        :to="`/${example.id}`"
        class="mt-3 inline-block rounded-sm text-xs font-medium focus-ring"
        >{{ t('education.strategies.try', { strategy: example.title }) }}</RouterLink
      >
    </article>
    <figure
      class="rounded-xl border bg-surface p-4"
      :aria-label="t('education.strategies.diagramRegion')"
    >
      <figcaption class="mb-4 text-xs font-semibold text-foreground">
        {{ t('education.strategies.diagramTitle') }}
      </figcaption>
      <div class="space-y-1 rounded-lg border bg-background p-3 text-center text-xs">
        <div class="rounded border border-dashed p-4">
          {{ t('education.strategies.topSpacer') }}
        </div>
        <div class="rounded bg-accent p-2 text-primary">
          {{ t('education.strategies.overscanAbove') }}
        </div>
        <div class="rounded border-2 border-primary bg-surface p-5 text-foreground">
          {{ t('education.strategies.viewport') }}
        </div>
        <div class="rounded bg-accent p-2 text-primary">
          {{ t('education.strategies.overscanBelow') }}
        </div>
        <div class="rounded border border-dashed p-4">
          {{ t('education.strategies.bottomSpacer') }}
        </div>
      </div>
      <p class="mt-3 text-xs leading-6">
        {{ t('education.strategies.diagramNote') }}
      </p>
    </figure>
    <div
      class="min-w-0 overflow-x-auto rounded-lg border bg-surface focus-ring"
      tabindex="0"
      role="region"
      :aria-label="t('education.strategies.scrollRegion')"
    >
      <table class="w-full min-w-[620px] text-left text-xs leading-5">
        <caption class="sr-only">
          {{
            t('education.strategies.caption')
          }}
        </caption>
        <thead class="bg-background text-foreground">
          <tr>
            <th
              v-for="label in [
                t('education.strategies.characteristic'),
                t('experiments.names.baseline'),
                t('experiments.names.pagination'),
                t('experiments.names.virtualization'),
              ]"
              :key="label"
              scope="col"
              class="p-3"
            >
              {{ label }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in characteristics" :key="row[0]" class="border-t">
            <th scope="row" class="p-3 font-medium text-foreground">{{ row[0] }}</th>
            <td v-for="(cell, index) in row.slice(1)" :key="index" class="p-3">{{ cell }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <i18n-t scope="global" keypath="education.strategies.scope" tag="p"
      ><template #scope
        ><strong>{{ t('education.strategies.scopeEmphasis') }}</strong></template
      ></i18n-t
    >
  </div>
</template>
