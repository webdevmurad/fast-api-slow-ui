<script setup lang="ts">
import { computed } from 'vue'
import { Braces, Globe2, LayoutList, Rows3, Timer, Activity } from 'lucide-vue-next'
import MetricCard from './MetricCard.vue'
import MetricHelp from './MetricHelp.vue'
import type { ExperimentResult } from '@/types/performance'

const props = withDefaults(
  defineProps<{ result?: ExperimentResult | null; currentRenderedRows?: number | null }>(),
  { result: null, currentRenderedRows: 0 },
)
const cards = computed(() => [
  {
    label: 'Network',
    icon: Globe2,
    value: props.result?.networkDuration ?? null,
    unit: 'ms',
    description:
      'Resource Timing duration for this exact fetch. May reflect caching; not backend processing time. N/A if missing or ambiguous.',
  },
  {
    label: 'JSON parsing',
    icon: Braces,
    value: props.result?.jsonParsingDuration ?? null,
    unit: 'ms',
    description: 'Synchronous JSON.parse of the text body, measured with performance.now().',
  },
  {
    label: 'DOM update',
    icon: LayoutList,
    value: props.result?.domUpdateDuration ?? null,
    unit: 'ms',
    description:
      'From assigning records through the initial Vue DOM patch, including virtual-window initialization. Not exact Vue renderer or paint time.',
  },
  {
    label: 'Time to DOM Ready',
    icon: Timer,
    value: props.result?.timeToDomReady ?? null,
    unit: 'ms',
    description:
      'From fetch start through the initial DOM update. Previous-run removal and final observer collection are excluded.',
  },
  {
    label: 'Rendered rows',
    icon: Rows3,
    value: props.result?.renderedRows ?? null,
    unit: 'rows',
    description:
      'Order rows at completion of the initial DOM update, excluding headers/spacers. This saved count does not change on pagination or scrolling.',
  },
  {
    label: 'Long Tasks',
    icon: Activity,
    value: props.result?.longTaskCount ?? null,
    unit: 'tasks',
    description:
      'Tasks of at least 50 ms overlapping fetch start through the estimated render opportunity (or DOM ready). Whole task durations are counted, not Total Blocking Time.',
  },
])
const details = computed(() => [
  {
    label: 'Fetch & Body Read',
    value: props.result?.fetchAndReadDuration ?? null,
    unit: 'ms',
    description:
      'Fetch start until response.text() finishes. Includes scheduling and body reading, not only network transfer.',
  },
  {
    label: 'Estimated render opportunity',
    value: props.result?.estimatedRenderOpportunity ?? null,
    unit: 'ms',
    approximate: true,
    description:
      'Approximate interval from fetch start to a second requestAnimationFrame callback. Does not guarantee pixel visibility or paint completion; N/A when hidden, cancelled, or timed out.',
  },
  {
    label: 'Total Long Task duration',
    value: props.result?.totalLongTaskDuration ?? null,
    unit: 'ms',
    description:
      'Sum of full durations of overlapping long tasks. Tasks can include unrelated work; this is not Total Blocking Time.',
  },
  {
    label: 'Longest task',
    value: props.result?.longestTaskDuration ?? null,
    unit: 'ms',
    description:
      'Longest overlapping long task; 0 only when observation was supported and finalized without tasks.',
  },
  {
    label: 'Transfer size',
    value: props.result?.transferSize ?? null,
    unit: 'bytes',
    description:
      'Resource Timing transferSize, including response headers. A recorded zero can indicate cached transfer or timing restrictions.',
  },
  {
    label: 'Encoded body size',
    value: props.result?.encodedBodySize ?? null,
    unit: 'bytes',
    description:
      'Resource Timing body size before decoding content encoding. N/A without a matched entry.',
  },
  {
    label: 'Decoded body size',
    value: props.result?.decodedBodySize ?? null,
    unit: 'bytes',
    description:
      'Resource Timing body size after decoding content encoding. N/A without a matched entry.',
  },
])
function display(value: number | null, unit: string) {
  return value === null
    ? props.result
      ? 'N/A'
      : 'Not measured'
    : unit === 'ms'
      ? value.toFixed(2)
      : value.toLocaleString('en-US')
}
</script>

<template>
  <div class="space-y-3">
    <section
      aria-label="Performance metrics"
      class="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 lg:grid-cols-3 sm:gap-4"
    >
      <MetricCard
        v-for="card in cards"
        :key="card.label"
        v-bind="card"
        :measured="result !== null"
      />
    </section>
    <div
      class="flex flex-wrap gap-x-6 gap-y-2 px-1 text-xs text-muted-foreground"
      aria-label="Record counts"
    >
      <p class="flex items-center gap-1.5">
        Received records
        <MetricHelp
          label="Received records"
          description="Complete parsed dataset length from this run's one request."
        />
        <output aria-label="Received records" class="font-medium text-foreground">{{
          result?.receivedRecords ?? '—'
        }}</output>
      </p>
      <p class="flex items-center gap-1.5">
        Initial rendered rows
        <MetricHelp
          label="Initial rendered rows"
          description="Saved order-row count at initial DOM ready; excludes spacers and stays unchanged after navigation."
        />
        <output aria-label="Initial rendered rows" class="font-medium text-foreground">{{
          result?.renderedRows ?? '—'
        }}</output>
      </p>
      <p class="flex items-center gap-1.5">
        Current rendered rows
        <MetricHelp
          label="Current rendered rows"
          description="Live count of current order rows, excluding header and spacer rows. Changes on pagination or virtual scrolling."
        />
        <output aria-label="Current rendered rows" class="font-medium text-foreground">{{
          currentRenderedRows ?? 0
        }}</output>
      </p>
    </div>
    <details class="rounded-xl border bg-surface px-5 py-4 text-xs">
      <summary class="cursor-pointer rounded-sm font-medium focus-ring">
        Measurement details
      </summary>
      <dl class="mt-4 grid gap-3 sm:grid-cols-2">
        <div
          v-for="detail in details"
          :key="detail.label"
          class="flex flex-wrap items-center justify-between gap-2"
        >
          <dt class="flex items-center gap-1.5 text-muted-foreground">
            {{ detail.label }}
            <MetricHelp :label="detail.label" :description="detail.description" />
          </dt>
          <dd class="tabular-nums">
            <span v-if="detail.approximate && detail.value !== null">≈ </span
            >{{ display(detail.value, detail.unit)
            }}<span v-if="detail.value !== null" class="ml-1 text-muted-foreground">{{
              detail.unit
            }}</span>
          </dd>
        </div>
      </dl>
      <p class="mt-4 leading-5 text-muted-foreground">
        The render opportunity is approximate. Browser layout and paint require a separate DevTools
        recording.
      </p>
      <p v-if="result" class="mt-2 break-all font-mono text-[10px] text-muted-foreground">
        Run {{ result.runId }}
      </p>
    </details>
  </div>
</template>
