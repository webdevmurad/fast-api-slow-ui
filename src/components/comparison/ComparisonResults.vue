<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import {
  strategies,
  metrics,
  displayMetric,
  type ComparisonRun,
  type MetricKey,
} from '@/comparison/metrics'
import type { ExperimentType } from '@/types/performance'
import { statistics, relativeComparison } from '@/utils/statistics'
import MetricHelp from '@/components/performance/MetricHelp.vue'
import { compatibleLongTasks, measurementText } from '@/utils/measurement-policy'

const props = defineProps<{
  runs: Partial<Record<ExperimentType, readonly ComparisonRun[]>>
  benchmark: boolean
}>()
const summaries = computed(() =>
  Object.fromEntries(
    metrics.map((metric) => [
      metric.key,
      Object.fromEntries(
        strategies.map((strategy) => [
          strategy.id,
          statistics((props.runs[strategy.id] ?? []).map((run) => run[metric.key])),
        ]),
      ),
    ]),
  ),
)
function value(id: ExperimentType, key: MetricKey) {
  return summaries.value[key]![id]!.median
}
function label(id: ExperimentType, key: MetricKey, unit: string) {
  return !props.runs[id]?.length ? 'Not measured' : displayMetric(value(id, key), unit)
}
function range(id: ExperimentType, key: MetricKey, unit: string) {
  const s = summaries.value[key]![id]!
  return s.count ? `${displayMetric(s.min, unit)} – ${displayMetric(s.max, unit)}` : 'N/A'
}
function relative(id: ExperimentType, key: MetricKey) {
  const baseline = props.runs.baseline ?? []
  const optimized = props.runs[id] ?? []
  if (key === 'totalLongTaskDuration' || key === 'longestTaskDuration') {
    if (
      !compatibleLongTasks([...baseline, ...optimized]) ||
      [...baseline, ...optimized].some((run) => run[key] === null || !Number.isFinite(run[key])) ||
      !baseline.length ||
      !optimized.length
    )
      return measurementText.incompatible
  }
  if (
    key === 'estimatedRenderOpportunity' &&
    props.benchmark &&
    (baseline.length !== 5 ||
      optimized.length !== 5 ||
      [...baseline, ...optimized].some((run) => run[key] === null || !Number.isFinite(run[key])))
  )
    return measurementText.incompleteFrames
  const comparison = relativeComparison(value('baseline', key), value(id, key))
  if (comparison.reduction === null) return 'Relative comparison N/A'
  return `${comparison.reduction.toFixed(1)}% reduction${comparison.speedup === null ? '; speedup N/A' : `; ${comparison.speedup.toFixed(2)}× speedup`}`
}
function partialEstimate(id: ExperimentType, key: MetricKey) {
  const count = summaries.value[key]![id]!.count
  return props.benchmark && key === 'estimatedRenderOpportunity' && count > 0 && count < 5
}
const charts = metrics.filter((m) =>
  ['domUpdateDuration', 'timeToDomReady', 'renderedRows'].includes(m.key),
)
function width(id: ExperimentType, key: MetricKey) {
  const max = Math.max(...strategies.map((strategy) => value(strategy.id, key) ?? 0))
  return max > 0 ? ((value(id, key) ?? 0) / max) * 100 : 0
}
</script>

<template>
  <div class="space-y-6">
    <p
      v-if="!strategies.some((strategy) => runs[strategy.id]?.length)"
      class="rounded-xl border border-dashed bg-surface p-6 text-sm text-muted-foreground"
    >
      {{
        benchmark
          ? 'No completed benchmark. Run a series to compare medians.'
          : 'No successful manual runs yet. Open an experiment and select Run experiment.'
      }}
    </p>
    <div class="grid gap-4 md:grid-cols-3">
      <article
        v-for="strategy in strategies"
        :key="strategy.id"
        class="min-w-0 rounded-xl border bg-surface p-5"
      >
        <h3 class="flex items-center gap-2 font-semibold">
          <span
            class="size-2 rounded-full"
            :style="{ background: strategy.color }"
            aria-hidden="true"
          />{{ strategy.label }}
        </h3>
        <p class="mt-2 text-xs leading-5 text-muted-foreground">{{ strategy.description }}</p>
        <dl class="mt-4 space-y-3 text-xs">
          <div
            v-for="key in [
              'receivedRecords',
              'renderedRows',
              'domUpdateDuration',
              'timeToDomReady',
            ] as const"
            :key="key"
            class="flex flex-wrap justify-between gap-2"
          >
            <dt class="text-muted-foreground">{{ metrics.find((m) => m.key === key)!.label }}</dt>
            <dd class="font-medium tabular-nums">
              {{
                label(
                  strategy.id,
                  key,
                  key === 'receivedRecords' ? 'records' : key === 'renderedRows' ? 'rows' : 'ms',
                )
              }}
            </dd>
          </div>
        </dl>
        <RouterLink
          :to="`/${strategy.id}`"
          class="mt-5 inline-block rounded-sm text-xs font-medium text-primary underline-offset-4 hover:underline focus-ring"
          >Open {{ strategy.label }}</RouterLink
        >
      </article>
    </div>
    <div class="grid gap-4 lg:grid-cols-3">
      <figure
        v-for="chart in charts"
        :key="chart.key"
        class="min-w-0 rounded-xl border bg-surface p-5"
        :aria-label="`${chart.label} comparison`"
      >
        <figcaption class="mb-5 text-sm font-semibold">
          {{ chart.label }}
          <span v-if="benchmark" class="font-normal text-muted-foreground">· median</span>
        </figcaption>
        <div v-for="strategy in strategies" :key="strategy.id" class="mt-4">
          <div class="mb-2 flex flex-wrap justify-between gap-2 text-xs">
            <span>{{ strategy.label }}</span><span class="tabular-nums">{{
              label(strategy.id, chart.key, chart.unit)
            }}</span>
          </div>
          <div class="h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            <div
              class="h-full rounded-full"
              :data-chart-bar="`${chart.key}:${strategy.id}`"
              :style="{ width: `${width(strategy.id, chart.key)}%`, background: strategy.color }"
            />
          </div>
        </div>
        <p class="mt-4 text-[11px] text-muted-foreground">
          Linear scale from zero.
          {{
            chart.key === 'renderedRows'
              ? 'Data-row count, not rendering time.'
              : 'Duration of this operation only.'
          }}
        </p>
      </figure>
    </div>
    <section class="min-w-0 rounded-xl border bg-surface" aria-label="Detailed results">
      <div class="border-b p-5">
        <h3 class="font-semibold">Detailed results</h3>
        <p class="mt-2 text-xs leading-5 text-muted-foreground">
          {{
            benchmark
              ? 'Median · Min–Max · available measurements / 5. Warmups excluded.'
              : 'Latest successful manual run per strategy. Single samples are not statistically robust.'
          }}
          Relative durations use Baseline; negative reduction means slower. Row counts are separate
          from timing.
        </p>
      </div>
      <div
        class="overflow-x-auto rounded-b-xl focus-ring"
        tabindex="0"
        role="region"
        aria-label="Scrollable detailed comparison"
      >
        <table class="w-full min-w-[700px] text-left text-xs">
          <caption class="sr-only">
            {{
              benchmark ? 'Benchmark medians and ranges' : 'Latest manual results'
            }}
          </caption>
          <thead class="bg-background">
            <tr>
              <th scope="col" class="p-4">Metric</th>
              <th v-for="strategy in strategies" :key="strategy.id" scope="col" class="p-4">
                {{ strategy.label }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="metric in metrics" :key="metric.key" class="border-t align-top">
              <th scope="row" class="p-4 font-medium">
                <span class="flex items-center gap-2"
                  >{{ metric.label
                  }}<MetricHelp :label="metric.label" :description="metric.description"
                /></span>
              </th>
              <td
                v-for="strategy in strategies"
                :key="strategy.id"
                class="p-4 tabular-nums"
                :data-result-cell="`${metric.key}:${strategy.id}`"
              >
                <p class="font-medium">{{ label(strategy.id, metric.key, metric.unit) }}</p>
                <p
                  v-if="partialEstimate(strategy.id, metric.key)"
                  class="mt-1 text-muted-foreground"
                >
                  {{ measurementText.partial }}
                </p>
                <template v-if="benchmark && runs[strategy.id]?.length"
                  ><p class="mt-1 text-[11px] text-muted-foreground">
                    Min–Max: {{ range(strategy.id, metric.key, metric.unit) }}
                  </p>
                  <p class="mt-1 text-muted-foreground">
                    {{ summaries[metric.key]![strategy.id]!.count }}/5 available
                  </p></template
                >
                <p
                  v-if="
                    strategy.id !== 'baseline' && metric.unit === 'ms' && runs[strategy.id]?.length
                  "
                  class="mt-2 text-[11px] text-muted-foreground"
                >
                  {{ relative(strategy.id, metric.key) }}
                </p>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>
