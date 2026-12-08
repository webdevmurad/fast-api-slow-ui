<script setup lang="ts">
import { useLabI18n } from '@/i18n'
import { computed } from 'vue'
import { Braces, Globe2, LayoutList, Rows3, Timer, Activity } from 'lucide-vue-next'
import MetricCard from './MetricCard.vue'
import MetricHelp from './MetricHelp.vue'
import type { ExperimentResult } from '@/types/performance'
import { measurementText } from '@/utils/measurement-policy'

const { t, num, unit: unitLabel } = useLabI18n()

const props = withDefaults(
  defineProps<{ result?: ExperimentResult | null; currentRenderedRows?: number | null }>(),
  { result: null, currentRenderedRows: 0 },
)
const cards = computed(() => [
  {
    get label() {
      return t('performance.labels.network')
    },
    icon: Globe2,
    value: props.result?.networkDuration ?? null,
    unit: 'ms',
    get description() {
      return t('performance.descriptions.network')
    },
  },
  {
    get label() {
      return t('performance.labels.parse')
    },
    icon: Braces,
    value: props.result?.jsonParsingDuration ?? null,
    unit: 'ms',
    get description() {
      return t('performance.descriptions.parse')
    },
  },
  {
    get label() {
      return t('performance.labels.dom')
    },
    icon: LayoutList,
    value: props.result?.domUpdateDuration ?? null,
    unit: 'ms',
    get description() {
      return t('performance.descriptions.dom')
    },
  },
  {
    get label() {
      return t('performance.labels.domReady')
    },
    icon: Timer,
    value: props.result?.timeToDomReady ?? null,
    unit: 'ms',
    get description() {
      return t('performance.descriptions.ready')
    },
  },
  {
    get label() {
      return t('performance.labels.rows')
    },
    icon: Rows3,
    value: props.result?.renderedRows ?? null,
    unit: 'rows',
    get description() {
      return t('performance.descriptions.rows')
    },
  },
  {
    get label() {
      return t('performance.labels.longTasks')
    },
    icon: Activity,
    value: props.result?.longTaskCount ?? null,
    unit: 'tasks',
    description: measurementText.longTasks,
  },
])
const details = computed(() => [
  {
    get label() {
      return t('performance.labels.body')
    },
    value: props.result?.fetchAndReadDuration ?? null,
    unit: 'ms',
    get description() {
      return t('performance.descriptions.body')
    },
  },
  {
    get label() {
      return t('performance.labels.frame')
    },
    value: props.result?.estimatedRenderOpportunity ?? null,
    unit: 'ms',
    approximate: true,
    get description() {
      return t('performance.descriptions.frame')
    },
  },
  {
    get label() {
      return t('performance.labels.longTotal')
    },
    value: props.result?.totalLongTaskDuration ?? null,
    unit: 'ms',
    description: measurementText.longTasks,
  },
  {
    get label() {
      return t('performance.labels.longest')
    },
    value: props.result?.longestTaskDuration ?? null,
    unit: 'ms',
    description: measurementText.longTasks,
  },
  {
    get label() {
      return t('performance.labels.transfer')
    },
    value: props.result?.transferSize ?? null,
    unit: 'bytes',
    get description() {
      return t('performance.descriptions.transfer')
    },
  },
  {
    get label() {
      return t('performance.labels.encoded')
    },
    value: props.result?.encodedBodySize ?? null,
    unit: 'bytes',
    get description() {
      return t('performance.descriptions.encoded')
    },
  },
  {
    get label() {
      return t('performance.labels.decoded')
    },
    value: props.result?.decodedBodySize ?? null,
    unit: 'bytes',
    get description() {
      return t('performance.descriptions.decoded')
    },
  },
])
function display(value: number | null, unit: string) {
  return value === null
    ? props.result
      ? t('common.states.na')
      : t('common.states.unmeasured')
    : unit === 'ms'
      ? num(value, 'decimal')
      : num(value)
}
</script>

<template>
  <div class="space-y-3">
    <section
      :aria-label="t('performance.region')"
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
      :aria-label="t('performance.recordCounts')"
    >
      <p class="flex items-center gap-1.5">
        {{ t('performance.labels.records') }}
        <MetricHelp
          :label="t('performance.labels.records')"
          :description="t('performance.descriptions.records')"
        />
        <output :aria-label="t('performance.labels.records')" class="font-medium text-foreground">{{
          result ? num(result.receivedRecords) : '—'
        }}</output>
      </p>
      <p class="flex items-center gap-1.5">
        {{ t('performance.labels.initialRows') }}
        <MetricHelp
          :label="t('performance.labels.initialRows')"
          :description="t('performance.descriptions.initialRows')"
        />
        <output
          :aria-label="t('performance.labels.initialRows')"
          class="font-medium text-foreground"
          >{{ result ? num(result.renderedRows) : '—' }}</output
        >
      </p>
      <p class="flex items-center gap-1.5">
        {{ t('performance.labels.currentRows') }}
        <MetricHelp
          :label="t('performance.labels.currentRows')"
          :description="t('performance.descriptions.currentRows')"
        />
        <output
          :aria-label="t('performance.labels.currentRows')"
          class="font-medium text-foreground"
          >{{ num(currentRenderedRows ?? 0) }}</output
        >
      </p>
    </div>
    <details class="rounded-xl border bg-surface px-5 py-4 text-xs">
      <summary
        class="cursor-pointer rounded-sm font-medium transition-colors hover:text-primary motion-reduce:transition-none focus-ring"
      >
        {{ t('performance.details') }}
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
              unitLabel(detail.unit, detail.value ?? 0)
            }}</span>
          </dd>
        </div>
      </dl>
      <p class="mt-4 leading-5 text-muted-foreground">
        {{ t('performance.frameNote') }}
      </p>
      <p v-if="result" class="mt-2 break-all font-mono text-[10px] text-muted-foreground">
        {{ measurementText.collection }}
        {{ t(`performance.collectionStatus.${result.longTaskStatus}`) }}.
        {{ t('performance.runId', { id: result.runId }) }}
      </p>
    </details>
  </div>
</template>
