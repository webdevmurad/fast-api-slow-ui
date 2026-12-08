<script setup lang="ts">
import { useLabI18n } from '@/i18n'
import { computed, nextTick, ref, shallowRef, useTemplateRef } from 'vue'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import BaselineView from '@/experiments/baseline/BaselineView.vue'
import PaginationView from '@/experiments/pagination/PaginationView.vue'
import VirtualizationView from '@/experiments/virtualization/VirtualizationView.vue'
import ComparisonResults from '@/components/comparison/ComparisonResults.vue'
import ExperimentConditions from '@/components/comparison/ExperimentConditions.vue'
import { useExperimentResults, comparableConditions } from '@/composables/useExperimentResults'
import { useBenchmark } from '@/composables/useBenchmark'
import { strategies } from './metrics'
import type { ExperimentHandle } from '@/types/benchmark'
import type { ExperimentType } from '@/types/performance'

const components = {
  baseline: BaselineView,
  pagination: PaginationView,
  virtualization: VirtualizationView,
}

const mode = ref('latest')
const activeExperiment = shallowRef<ExperimentType | null>(null)
const runner = useTemplateRef<ExperimentHandle>('runner')

const { t, num } = useLabI18n()
const store = useExperimentResults()
const { state, message, completed, current, run, cancel } = useBenchmark(
  mountExperiment,
  unmountExperiment,
)

const running = computed(() => state.value === 'running')
const latestRuns = computed(() =>
  Object.fromEntries(
    strategies.map((s) => [
      s.id,
      store.latest.value[s.id] ? [store.latest.value[s.id]!.result] : [],
    ]),
  ),
)
const latestConditions = computed(() =>
  strategies.flatMap((s) => {
    const saved = store.latest.value[s.id]
    return saved ? [{ label: s.label, conditions: saved.conditions }] : []
  }),
)
const mismatched = computed(() =>
  latestConditions.value.some(
    (item) => !comparableConditions(item.conditions, latestConditions.value[0]!.conditions),
  ),
)

async function mountExperiment(experiment: ExperimentType, signal: AbortSignal) {
  if (signal.aborted) throw new DOMException('Aborted', 'AbortError')
  activeExperiment.value = experiment
  await nextTick()

  if (!runner.value || signal.aborted) throw new DOMException('Aborted', 'AbortError')
  return runner.value
}

async function unmountExperiment() {
  activeExperiment.value = null
  await nextTick()
}

async function start() {
  mode.value = 'benchmark'
  await nextTick()
  await run()
}

function clear() {
  if (running.value) return
  store.clearResults()
  state.value = 'idle'
  message.value = ''
  completed.value = 0
}
</script>

<template>
  <section :aria-label="t('comparison.title')" class="min-w-0 space-y-6">
    <header class="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h2 class="text-2xl font-semibold tracking-tight">{{ t('comparison.title') }}</h2>
        <p class="mt-2 text-sm text-muted-foreground">
          {{ t('comparison.subtitle') }}
        </p>
      </div>

      <div class="flex flex-wrap gap-2">
        <Button :disabled="running" @click="start">{{ t('comparison.run') }}</Button>
        <Button variant="outline" :disabled="running" @click="clear">
          {{ t('comparison.clear') }}
        </Button>
      </div>
    </header>

    <Tabs v-model="mode">
      <TabsList :aria-label="t('comparison.mode')">
        <TabsTrigger value="latest" :disabled="running">{{ t('comparison.latest') }}</TabsTrigger>
        <TabsTrigger value="benchmark">{{ t('comparison.benchmark') }}</TabsTrigger>
      </TabsList>

      <TabsContent value="latest" class="mt-5 space-y-6">
        <p
          v-if="mismatched"
          role="alert"
          class="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"
        >
          {{ t('comparison.conditionsWarning') }}
        </p>
        <ComparisonResults :runs="latestRuns" :benchmark="false" />
        <ExperimentConditions :items="latestConditions" :benchmark="false" />
      </TabsContent>

      <TabsContent value="benchmark" class="benchmark-panel relative mt-5 space-y-6">
        <!-- Give the runner the panel width without adding page height or painting its table. -->
        <div
          v-if="activeExperiment"
          class="invisible absolute inset-x-0 top-0 h-0 overflow-clip"
          inert
        >
          <component
            :is="components[activeExperiment]"
            ref="runner"
            :key="`${activeExperiment}:${completed}`"
            benchmark
          />
        </div>

        <div class="rounded-xl border bg-surface p-5" role="status" aria-live="polite">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <p class="font-medium capitalize">{{ t(`comparison.states.${state}`) }}</p>
            <Button v-if="running" variant="outline" @click="cancel()">
              {{ t('comparison.cancel') }}
            </Button>
          </div>

          <p v-if="running && current && completed < 18" class="mt-2 text-sm">
            {{
              t('comparison.currentRun', {
                strategy: strategies.find((s) => s.id === current!.experiment)!.label,
                phase: current.warmup
                  ? t('comparison.warmup')
                  : t('comparison.round', { round: num(current.round) }),
                run: num(completed + 1),
              })
            }}
          </p>

          <p class="mt-2 text-xs text-muted-foreground">
            {{ t('comparison.completedCount', { count: num(completed) }) }}
          </p>

          <progress
            :value="completed"
            max="18"
            class="mt-3 h-2 w-full accent-primary"
            :aria-label="t('comparison.progress')"
          >
            {{ t('comparison.progressValue', { count: num(completed) }) }}
          </progress>

          <p v-if="message" class="mt-3 text-sm" :role="state === 'error' ? 'alert' : undefined">
            {{ t(message) }}
          </p>

          <p
            v-if="store.benchmark.value && state !== 'completed'"
            class="mt-3 text-xs text-muted-foreground"
          >
            {{ t('comparison.previousSeries') }}
          </p>
        </div>

        <ComparisonResults :runs="store.benchmark.value?.results ?? {}" benchmark />

        <ExperimentConditions
          :items="
            store.benchmark.value
              ? [
                  {
                    get label() {
                      return t('comparison.completedSeries')
                    },
                    conditions: store.benchmark.value.conditions,
                  },
                ]
              : []
          "
          benchmark
        />
      </TabsContent>
    </Tabs>
  </section>
</template>

<style scoped>
/* Keep the page position when progress gives way to the completed results. */
:global(html:has(.benchmark-panel[data-state='active'])) {
  overflow-anchor: none;
}
</style>
