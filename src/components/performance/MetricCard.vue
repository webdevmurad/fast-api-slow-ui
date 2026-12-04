<script setup lang="ts">
import type { Component } from 'vue'
import { Card } from '@/components/ui/card'
import MetricHelp from './MetricHelp.vue'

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
    <p class="mt-4 flex items-baseline gap-2 tabular-nums">
      <span
        class="text-3xl leading-9 font-semibold tracking-tight"
        :aria-label="value === null ? (measured ? 'Unavailable' : 'No measurement') : undefined"
        >{{
          value === null ? (measured ? 'N/A' : '—') : unit === 'ms' ? value.toFixed(2) : value
        }}</span
      >
      <span v-if="unit" class="text-xs text-muted-foreground">{{ unit }}</span>
    </p>
    <p class="mt-2 text-xs text-muted-foreground">
      {{ value === null ? (measured ? 'Unavailable' : 'Not measured') : 'Measured' }}
    </p>
  </Card>
</template>
