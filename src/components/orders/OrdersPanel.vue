<script setup lang="ts">
import { Inbox } from 'lucide-vue-next'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
</script>

<template>
  <Card class="min-w-0 gap-0 rounded-xl border py-0 ring-0">
    <div class="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-4 sm:px-6">
      <h3 class="text-sm font-semibold">Orders</h3>
      <Badge variant="secondary" class="text-[10px] font-medium text-muted-foreground"
        >Awaiting experiment</Badge
      >
    </div>
    <slot>
      <div
        class="overflow-x-auto"
        role="region"
        aria-label="Orders table, scroll horizontally if needed"
        tabindex="0"
      >
        <table class="w-full min-w-[560px] border-collapse text-left text-xs">
          <caption class="sr-only">
            Orders — no data loaded
          </caption>
          <thead class="border-b bg-background text-muted-foreground">
            <tr>
              <th scope="col" class="px-5 py-3 font-medium sm:px-6">ID</th>
              <th scope="col" class="px-4 py-3 font-medium">Customer</th>
              <th scope="col" class="px-4 py-3 font-medium">Product</th>
              <th scope="col" class="px-4 py-3 text-right font-medium">Amount</th>
              <th scope="col" class="px-5 py-3 font-medium sm:px-6">Status</th>
            </tr>
          </thead>
          <tbody />
        </table>
      </div>
      <div
        class="flex min-h-64 flex-col items-center justify-center px-5 py-12 text-center sm:min-h-72"
      >
        <span
          class="mb-4 flex size-12 items-center justify-center rounded-xl border bg-background text-muted-foreground"
          ><Inbox class="size-5" aria-hidden="true"
        /></span>
        <p class="text-sm font-medium">No data loaded.</p>
        <p class="mt-2 text-xs leading-5 text-muted-foreground">
          Run the experiment to display orders.
        </p>
      </div>
    </slot>
  </Card>
</template>
