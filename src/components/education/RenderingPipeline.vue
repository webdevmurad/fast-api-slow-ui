<script setup lang="ts">
import { computed } from 'vue'
import { useLabI18n } from '@/i18n'

const { t } = useLabI18n()
const steps = computed(() => [
  t('education.pipeline.response'),
  t('education.pipeline.body'),
  t('performance.labels.parse'),
  t('education.pipeline.state'),
  t('education.pipeline.scheduler'),
  t('education.pipeline.patch'),
  t('education.pipeline.browser'),
])
const browserSteps = [
  {
    get title() {
      return t('education.pipeline.style')
    },
    get detail() {
      return t('education.pipeline.styleDetail')
    },
  },
  {
    get title() {
      return t('education.pipeline.layout')
    },
    get detail() {
      return t('education.pipeline.layoutDetail')
    },
  },
  {
    get title() {
      return t('education.pipeline.paint')
    },
    get detail() {
      return t('education.pipeline.paintDetail')
    },
  },
  {
    get title() {
      return t('education.pipeline.raster')
    },
    get detail() {
      return t('education.pipeline.rasterDetail')
    },
  },
  {
    get title() {
      return t('education.pipeline.composite')
    },
    get detail() {
      return t('education.pipeline.compositeDetail')
    },
  },
]
</script>
<template>
  <div class="space-y-5">
    <figure class="rounded-xl border bg-surface p-4" :aria-label="t('education.pipeline.region')">
      <figcaption class="mb-4 text-xs font-semibold text-foreground">
        {{ t('education.pipeline.caption') }}
      </figcaption>
      <ol class="grid gap-2 sm:grid-cols-2">
        <li
          v-for="(step, index) in steps"
          :key="step"
          class="flex items-center gap-3 rounded-lg border bg-background p-3 text-xs text-foreground"
          data-pipeline-step
        >
          <span class="font-mono text-primary" aria-hidden="true">{{ index + 1 }} →</span>{{ step }}
        </li>
      </ol>
      <p class="mt-3 text-xs leading-5">
        {{ t('education.pipeline.note') }}
      </p>
    </figure>
    <figure
      :aria-label="t('education.pipeline.browserRegion')"
      class="rounded-xl border bg-surface p-4"
    >
      <figcaption class="mb-4 text-xs font-semibold text-foreground">
        {{ t('education.pipeline.browserCaption') }}
      </figcaption>
      <ol class="space-y-2">
        <li
          v-for="step in browserSteps"
          :key="step.title"
          class="rounded-lg bg-background p-3 text-xs"
        >
          <strong>{{ step.title }}</strong> · {{ step.detail }}
        </li>
      </ol>
      <p class="mt-3 text-xs leading-5">
        {{ t('education.pipeline.browserNote') }}
      </p>
    </figure>
  </div>
</template>
