<script setup lang="ts">
import { computed } from 'vue'
import { Braces, ChartNoAxesGantt, Globe2, Info, LayoutList } from 'lucide-vue-next'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import type { ExperimentResult } from '@/types/performance'
import { timelineSegments } from '@/utils/performance'

const props = withDefaults(defineProps<{ result?: ExperimentResult | null }>(), { result: null })
const stages = computed(() => timelineSegments(props.result))
const icons = [Globe2, Braces, LayoutList]
</script>

<template>
  <Card class="gap-0 rounded-xl border p-5 ring-0 sm:p-6">
    <div class="flex items-center gap-2.5">
      <ChartNoAxesGantt class="size-4 text-muted-foreground" aria-hidden="true" />
      <h3 class="text-sm font-semibold">Performance Timeline</h3>
    </div>
    <p class="mt-2 text-xs leading-5 text-muted-foreground">One time axis from experiment start.</p>
    <div v-if="result" class="mt-4 flex justify-between text-[10px] text-muted-foreground">
      <span>0 ms</span
      ><span>{{ (result.timing.domReady - result.timing.experimentStart).toFixed(2) }} ms</span>
    </div>
    <ol class="mt-6 space-y-6" aria-label="Measurement stages">
      <li v-for="(stage, index) in stages" :key="stage.label">
        <div class="flex items-center justify-between gap-3 text-xs">
          <span class="flex items-center gap-2 font-medium"
            ><component
              :is="icons[index]"
              class="size-3.5 text-muted-foreground"
              aria-hidden="true"
            />{{ stage.label }}</span
          >
          <span
            class="shrink-0 text-muted-foreground"
            :aria-label="stage.duration === null ? 'Not measured' : undefined"
            >{{ stage.duration === null ? '—' : stage.duration.toFixed(2) }}
            <span class="ml-1">ms</span></span
          >
        </div>
        <div class="relative mt-3 h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
          <div
            v-if="stage.duration !== null"
            data-timeline-segment
            :style="{ left: `${stage.offset}%`, width: `${stage.width}%` }"
            class="absolute inset-y-0 bg-primary"
          />
        </div>
      </li>
    </ol>
    <Separator class="my-6" />
    <p class="flex items-start gap-2 text-xs leading-5 text-muted-foreground">
      <Info class="mt-0.5 size-3.5 shrink-0" aria-hidden="true" /><span>{{
        result
          ? 'Gaps are preserved. Network overlaps Fetch & Body Read; it is not an additional sequential stage.'
          : 'Run an experiment to collect performance measurements.'
      }}</span>
    </p>
  </Card>
</template>
