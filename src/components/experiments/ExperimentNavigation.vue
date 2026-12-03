<script setup lang="ts">
import { ArrowUpRight, Check, Layers3, ListFilter, Rows3 } from 'lucide-vue-next'
import { RouterLink } from 'vue-router'

const experiments = [
  {
    path: '/baseline',
    number: '01',
    label: 'Baseline',
    description: 'Full DOM rendering.',
    icon: Rows3,
  },
  {
    path: '/pagination',
    number: '02',
    label: 'Pagination',
    description: 'Client-side pagination.',
    icon: ListFilter,
  },
  {
    path: '/virtualization',
    number: '03',
    label: 'Virtualization',
    description: 'Virtual scrolling.',
    icon: Layers3,
  },
]
</script>

<template>
  <nav aria-label="Experiments" class="grid gap-3 md:grid-cols-3">
    <RouterLink
      v-for="experiment in experiments"
      :key="experiment.path"
      v-slot="{ isExactActive }"
      :to="experiment.path"
      class="group relative min-w-0 rounded-xl border bg-surface p-5 transition-colors hover:border-primary/50 focus-ring"
      exact-active-class="border-primary bg-accent/40 ring-1 ring-primary"
    >
      <div class="flex items-center justify-between gap-3">
        <span
          class="flex size-9 items-center justify-center rounded-lg"
          :class="
            isExactActive ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
          "
        >
          <component :is="experiment.icon" class="size-4.5" aria-hidden="true" />
        </span>
        <span v-if="isExactActive" class="flex items-center gap-1 text-xs font-medium text-primary"
          ><Check class="size-3.5" aria-hidden="true" /> Selected</span
        >
        <ArrowUpRight v-else class="size-4 text-muted-foreground" aria-hidden="true" />
      </div>
      <div class="mt-4 flex items-baseline gap-2">
        <span class="font-mono text-xs text-muted-foreground">{{ experiment.number }}.</span>
        <span class="text-base font-semibold tracking-tight">{{ experiment.label }}</span>
      </div>
      <p class="mt-1 text-sm text-muted-foreground">{{ experiment.description }}</p>
    </RouterLink>
  </nav>
</template>
