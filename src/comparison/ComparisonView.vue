<script setup lang="ts">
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

const mode = ref('latest')
const activeExperiment = shallowRef<ExperimentType | null>(null)
const runner = useTemplateRef<ExperimentHandle>('runner')
const components = {
  baseline: BaselineView,
  pagination: PaginationView,
  virtualization: VirtualizationView,
}
const store = useExperimentResults()
const { state, message, completed, current, run, cancel } = useBenchmark(
  async (experiment, signal) => {
    if (signal.aborted) throw new DOMException('Aborted', 'AbortError')
    activeExperiment.value = experiment
    await nextTick()
    if (!runner.value || signal.aborted) throw new DOMException('Aborted', 'AbortError')
    return runner.value
  },
  async () => {
    activeExperiment.value = null
    await nextTick()
  },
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
  <section aria-label="Performance comparison" class="min-w-0 space-y-6">
    <header class="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h2 class="text-2xl font-semibold tracking-tight">Performance comparison</h2>
        <p class="mt-2 text-sm text-muted-foreground">
          Same dataset. Different rendering strategies.
        </p>
      </div>
      <div class="flex flex-wrap gap-2">
        <Button :disabled="running" @click="start">Run benchmark</Button
        ><Button variant="outline" :disabled="running" @click="clear">Clear results</Button>
      </div>
    </header>
    <Tabs v-model="mode">
      <TabsList aria-label="Comparison mode"
        ><TabsTrigger value="latest" :disabled="running">Latest results</TabsTrigger
        ><TabsTrigger value="benchmark">Benchmark</TabsTrigger></TabsList
      >
      <TabsContent value="latest" class="mt-5 space-y-6">
        <p
          v-if="mismatched"
          role="alert"
          class="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"
        >
          Limited comparability: known viewport, table dimensions, or other recorded conditions
          differ. Rerun under matching conditions before interpreting relative values.
        </p>
        <ComparisonResults :runs="latestRuns" :benchmark="false" />
        <ExperimentConditions :items="latestConditions" :benchmark="false" />
      </TabsContent>
      <TabsContent value="benchmark" class="mt-5 space-y-6">
        <div
          class="rounded-xl border bg-surface p-5"
          :class="{ 'sticky top-3 z-20 shadow-sm': running }"
          role="status"
          aria-live="polite"
        >
          <div class="flex flex-wrap items-center justify-between gap-3">
            <p class="font-medium capitalize">{{ state }}</p>
            <Button v-if="running" variant="outline" @click="cancel()">Cancel benchmark</Button>
          </div>
          <p v-if="running && current" class="mt-2 text-sm">
            Running {{ strategies.find((s) => s.id === current!.experiment)!.label }} —
            {{ current.warmup ? 'Warmup (1 of 1)' : `Round ${current.round} of 5` }}. Run
            {{ completed + 1 }} of 18.
          </p>
          <p class="mt-2 text-xs text-muted-foreground">Completed: {{ completed }} of 18 runs.</p>
          <progress
            :value="completed"
            max="18"
            class="mt-3 h-2 w-full accent-primary"
            aria-label="Benchmark progress"
          >
            {{ completed }} of 18
          </progress>
          <p v-if="message" class="mt-3 text-sm" :role="state === 'error' ? 'alert' : undefined">
            {{ message }}
          </p>
          <p
            v-if="store.benchmark.value && state !== 'completed'"
            class="mt-3 text-xs text-muted-foreground"
          >
            Showing the previous completed series below; current or partial work does not replace
            it.
          </p>
        </div>
        <div v-if="activeExperiment" class="min-w-0">
          <component
            :is="components[activeExperiment]"
            ref="runner"
            :key="`${activeExperiment}:${completed}`"
            benchmark
          />
        </div>
        <ComparisonResults :runs="store.benchmark.value?.results ?? {}" benchmark />
        <ExperimentConditions
          :items="
            store.benchmark.value
              ? [{ label: 'Completed benchmark', conditions: store.benchmark.value.conditions }]
              : []
          "
          benchmark
        />
      </TabsContent>
    </Tabs>
  </section>
</template>
