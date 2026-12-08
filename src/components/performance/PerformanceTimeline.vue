<script setup lang="ts">
import { useLabI18n } from '@/i18n'
import { computed } from 'vue'
import { Braces, ChartNoAxesGantt, Globe2, Info, LayoutList } from 'lucide-vue-next'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import type { ExperimentResult } from '@/types/performance'
import { timelineSegments } from '@/utils/performance'

const { t, num } = useLabI18n()

const props = withDefaults(defineProps<{ result?: ExperimentResult | null }>(), { result: null })
const stages = computed(() => timelineSegments(props.result))
const icons = [Globe2, Braces, LayoutList]
</script>

<template>
  <Card class="gap-0 rounded-xl border p-5 ring-0 sm:p-6">
    <div class="flex items-center gap-2.5">
      <ChartNoAxesGantt class="size-4 text-muted-foreground" aria-hidden="true" />
      <h3 class="text-sm font-semibold">{{ t('performance.timeline.title') }}</h3>
    </div>
    <p class="mt-2 text-xs leading-5 text-muted-foreground">{{ t('performance.timeline.axis') }}</p>
    <div v-if="result" class="mt-4 flex justify-between text-[10px] text-muted-foreground">
      <span>{{ num(0) }} {{ t('common.units.ms') }}</span
      ><span
        >{{ num(result.timing.domReady - result.timing.experimentStart, 'decimal') }}
        {{ t('common.units.ms') }}</span
      >
    </div>
    <ol class="mt-6 space-y-6" :aria-label="t('performance.timeline.stages')">
      <li v-for="(stage, index) in stages" :key="stage.label">
        <div class="flex items-center justify-between gap-3 text-xs">
          <span class="flex items-center gap-2 font-medium"
            ><component
              :is="icons[index]"
              class="size-3.5 text-muted-foreground"
              aria-hidden="true"
            />{{
              t(
                ['performance.labels.body', 'performance.labels.parse', 'performance.labels.dom'][
                  index
                ]!,
              )
            }}</span
          >
          <span
            class="shrink-0 text-muted-foreground"
            :aria-label="stage.duration === null ? t('common.states.unmeasured') : undefined"
            >{{ stage.duration === null ? '—' : num(stage.duration, 'decimal') }}
            <span class="ml-1">{{ t('common.units.ms') }}</span></span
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
        result ? t('performance.timeline.gaps') : t('performance.timeline.empty')
      }}</span>
    </p>
  </Card>
</template>
