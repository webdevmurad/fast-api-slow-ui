<script setup lang="ts">
import { RouterLink } from 'vue-router'
import CodeExample from './CodeExample.vue'
const examples = [
  {
    id: 'baseline',
    title: 'Baseline',
    text: 'Keep all 5,000 orders in a normal reactive array. OrdersTable creates every data row with v-for, so the browser manages a large DOM even though most rows are outside the scrollport.',
    code: 'const orders = ref<Order[]>([])\n// Shared OrdersTable row template:\n<tr v-for="(order, index) in orders" :key="order.id">\n  <!-- five cells per order -->\n</tr>',
  },
  {
    id: 'pagination',
    title: 'Pagination',
    text: 'Keep the same complete array, but render only the current page. Page size is 30: the last of 167 pages has 20 rows. Page controls change the slice and reset vertical scroll; they do not request more data.',
    code: 'const PAGE_SIZE = 30\nconst visibleOrders = computed(() =>\n  orders.value.slice(startIndex.value, endIndex.value),\n)',
  },
  {
    id: 'virtualization',
    title: 'Virtualization',
    text: 'Keep all 5,000 orders. Derive a range from scrollTop, the usable viewport height, 40 px rows and five overscan rows on either side. Clamp the range to the dataset. ResizeObserver tracks the container and sticky header.',
    code: 'const { range } = useVirtualScroll(\n  totalItems, viewport, header, 40, 5,\n)\nconst visibleOrders = computed(() =>\n  props.orders.slice(range.value.startIndex, range.value.endIndex),\n)',
  },
]
const characteristics = [
  ['Received records', '5,000', '5,000', '5,000'],
  ['Requests per run', '1', '1', '1'],
  ['Rendered data rows', '5,000', 'Up to 30', 'Dynamic'],
  ['Continuous scrolling through all records', 'Yes', 'No (page controls)', 'Yes'],
  ['Additional requests during navigation', 'No', 'No', 'No'],
]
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
        :label="`${example.title} source extract · surrounding code omitted`"
        :code="example.code"
      />
      <RouterLink
        :to="`/${example.id}`"
        class="mt-3 inline-block rounded-sm text-xs font-medium focus-ring"
        >Try {{ example.title }} →</RouterLink
      >
    </article>
    <figure
      class="rounded-xl border bg-surface p-4"
      aria-label="Virtual scrolling viewport, buffers and spacers"
    >
      <figcaption class="mb-4 text-xs font-semibold text-foreground">
        A small window inside a large logical table
      </figcaption>
      <div class="space-y-1 rounded-lg border bg-background p-3 text-center text-xs">
        <div class="rounded border border-dashed p-4">Top spacer · skipped rows × 40 px</div>
        <div class="rounded bg-accent p-2 text-primary">Overscan above · up to 5 rows</div>
        <div class="rounded border-2 border-primary bg-surface p-5 text-foreground">
          Viewport · visible data rows
        </div>
        <div class="rounded bg-accent p-2 text-primary">Overscan below · up to 5 rows</div>
        <div class="rounded border border-dashed p-4">Bottom spacer · remaining rows × 40 px</div>
      </div>
      <p class="mt-3 text-xs leading-6">
        Schematic, not a screenshot or row-count measurement. Two aria-hidden spacer rows preserve
        the data region's virtual height of 5,000 × 40 px. The 360 px scroll container also contains
        a sticky header; its height and any horizontal scrollbar reduce usable row space.
      </p>
    </figure>
    <div
      class="min-w-0 overflow-x-auto rounded-lg border bg-surface focus-ring"
      tabindex="0"
      role="region"
      aria-label="Scrollable strategy characteristics"
    >
      <table class="w-full min-w-[620px] text-left text-xs leading-5">
        <caption class="sr-only">
          Implementation characteristics for the shared dataset
        </caption>
        <thead class="bg-background text-foreground">
          <tr>
            <th
              v-for="label in ['Characteristic', 'Baseline', 'Pagination', 'Virtualization']"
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
    <p>
      Virtualization reduces rendered rows,
      <strong>not the initial download or stored array</strong>. It is not always faster than
      pagination: range calculations and continuous scrolling introduce different costs. Fewer data
      rows do not imply a proportional reduction in total time to display the interface.
    </p>
  </div>
</template>
