<script setup lang="ts">
import { useLabI18n } from '@/i18n'
import type { Component } from 'vue'
import { Card } from '@/components/ui/card'
import MetricHelp from './MetricHelp.vue'

const { t, num, unit: unitLabel } = useLabI18n()

withDefaults(
  defineProps<{
    label: string
    icon: Component
    value?: number | null
    unit?: string
    measured?: boolean
    description?: string
  }>(),
  { value: null, unit: '', measured: false, description: '' },
)
</script>

<template>
  <Card class="gap-0 rounded-xl border p-5 ring-0">
    <div class="flex items-center justify-between gap-2">
      <div class="flex items-center gap-1.5">
        <h3 class="text-xs font-medium text-muted-foreground">{{ label }}</h3>
        <MetricHelp v-if="description" :label="label" :description="description" />
      </div>
      <component :is="icon" class="size-4 text-muted-foreground" aria-hidden="true" />
    </div>
    <p class="mt-4 flex flex-wrap items-baseline gap-2 tabular-nums">
      <span
        class="min-w-0 max-w-full text-3xl leading-9 font-semibold tracking-tight [overflow-wrap:anywhere]"
        :aria-label="
          value === null
            ? measured
              ? t('common.states.unavailable')
              : t('common.states.noMeasurement')
            : undefined
        "
        >{{
          value === null
            ? measured
              ? t('common.states.na')
              : '—'
            : num(value, unit === 'ms' ? 'decimal' : 'integer')
        }}</span
      >
      <span v-if="unit" class="text-xs text-muted-foreground">{{
        unitLabel(unit, value ?? 0)
      }}</span>
    </p>
    <p class="mt-2 text-xs text-muted-foreground">
      {{
        value === null
          ? measured
            ? t('common.states.unavailable')
            : t('common.states.unmeasured')
          : t('common.states.measured')
      }}
    </p>
  </Card>
</template>
