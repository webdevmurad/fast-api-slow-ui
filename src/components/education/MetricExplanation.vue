<script setup lang="ts">
import { useLabI18n } from '@/i18n'
import { measurementText } from '@/utils/measurement-policy'

const { t } = useLabI18n()
const metrics = [
  {
    get name() {
      return t('education.metrics.network.name')
    },
    get how() {
      return t('education.metrics.network.how')
    },
    get meaning() {
      return t('education.metrics.network.meaning')
    },
  },
  {
    get name() {
      return t('education.metrics.body.name')
    },
    get how() {
      return t('education.metrics.body.how')
    },
    get meaning() {
      return t('education.metrics.body.meaning')
    },
  },
  {
    get name() {
      return t('education.metrics.parse.name')
    },
    get how() {
      return t('education.metrics.parse.how')
    },
    get meaning() {
      return t('education.metrics.parse.meaning')
    },
  },
  {
    get name() {
      return t('education.metrics.dom.name')
    },
    get how() {
      return t('education.metrics.dom.how')
    },
    get meaning() {
      return t('education.metrics.dom.meaning')
    },
  },
  {
    get name() {
      return t('performance.labels.domReady')
    },
    get how() {
      return t('education.metrics.ready.how')
    },
    get meaning() {
      return t('education.metrics.ready.meaning')
    },
  },
  {
    get name() {
      return t('education.metrics.frame.name')
    },
    get how() {
      return t('education.metrics.frame.how')
    },
    get meaning() {
      return t('education.metrics.frame.meaning')
    },
  },
  {
    get name() {
      return t('education.metrics.records.name')
    },
    get how() {
      return t('education.metrics.records.how')
    },
    get meaning() {
      return t('education.metrics.records.meaning')
    },
  },
  {
    get name() {
      return t('education.metrics.rows.name')
    },
    get how() {
      return t('education.metrics.rows.how')
    },
    get meaning() {
      return t('education.metrics.rows.meaning')
    },
  },
  {
    get name() {
      return t('education.metrics.longCount.name')
    },
    get how() {
      return measurementText.longTasks
    },
    get meaning() {
      return t('education.metrics.longCount.meaning')
    },
  },
  {
    get name() {
      return t('education.metrics.longTotal.name')
    },
    get how() {
      return measurementText.longTasks
    },
    get meaning() {
      return t('education.metrics.longTotal.meaning')
    },
  },
  {
    get name() {
      return t('education.metrics.longest.name')
    },
    get how() {
      return t('education.metrics.longest.how')
    },
    get meaning() {
      return t('education.metrics.longest.meaning')
    },
  },
]
</script>
<template>
  <dl class="space-y-3" :aria-label="t('education.metrics.region')">
    <div v-for="metric in metrics" :key="metric.name" class="rounded-xl border bg-surface p-4">
      <dt class="font-semibold text-foreground">{{ metric.name }}</dt>
      <dd class="mt-2 text-xs leading-6">
        <span class="font-medium text-foreground">{{ t('education.metrics.measuredPrefix') }}</span>
        {{ metric.how }}
      </dd>
      <dd class="mt-1 text-xs leading-6">
        <span class="font-medium text-foreground">{{ t('education.metrics.meaningPrefix') }}</span>
        {{ metric.meaning }}
      </dd>
    </div>
  </dl>
</template>
