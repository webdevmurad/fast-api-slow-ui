<script setup lang="ts">
import { Braces, ChartNoAxesGantt, Globe2, Info, LayoutList } from 'lucide-vue-next'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'

const stages = [
  { label: 'Network', icon: Globe2 },
  { label: 'JSON parsing', icon: Braces },
  { label: 'DOM update', icon: LayoutList },
]
</script>

<template>
  <Card class="gap-0 rounded-xl border p-5 ring-0 sm:p-6">
    <div class="flex items-center gap-2.5">
      <ChartNoAxesGantt class="size-4 text-muted-foreground" aria-hidden="true" />
      <h3 class="text-sm font-semibold">Performance Timeline</h3>
    </div>
    <p class="mt-2 text-xs leading-5 text-muted-foreground">From the request to the interface.</p>
    <ol class="mt-7 space-y-6" aria-label="Measurement stages">
      <li v-for="stage in stages" :key="stage.label">
        <div class="flex items-center justify-between gap-3 text-xs">
          <span class="flex items-center gap-2 font-medium"
            ><component
              :is="stage.icon"
              class="size-3.5 text-muted-foreground"
              aria-hidden="true"
            />{{ stage.label }}</span
          >
          <span class="text-muted-foreground" aria-label="Not measured"
            >— <span class="ml-1">ms</span></span
          >
        </div>
        <div class="mt-3 h-2 rounded-full bg-muted" aria-hidden="true" />
      </li>
    </ol>
    <Separator class="my-6" />
    <p class="flex items-start gap-2 text-xs leading-5 text-muted-foreground">
      <Info class="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
      Run an experiment to collect performance measurements.
    </p>
  </Card>
</template>
