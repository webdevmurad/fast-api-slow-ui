<script setup lang="ts">
import { useLabI18n } from '@/i18n'
import type { MeasurementConditions } from '@/types/benchmark'

const { t, num, date } = useLabI18n()
defineProps<{ items: { label: string; conditions: MeasurementConditions }[]; benchmark: boolean }>()
</script>
<template>
  <section class="rounded-xl border bg-surface p-5" :aria-label="t('comparison.conditions.title')">
    <h3 class="font-semibold">{{ t('comparison.conditions.title') }}</h3>
    <p v-if="!items.length" class="mt-3 text-sm text-muted-foreground">
      {{ t('comparison.conditions.empty') }}
    </p>
    <dl
      v-for="item in items"
      :key="item.label"
      class="mt-4 space-y-2 border-t pt-4 text-xs leading-5"
    >
      <dt class="font-semibold">{{ item.label }} · {{ date(item.conditions.timestamp) }}</dt>
      <dd>
        {{
          t('comparison.conditions.dimensions', {
            width: num(item.conditions.viewport.width),
            height: num(item.conditions.viewport.height),
            tableWidth: num(item.conditions.container.width, 'dimension'),
            tableHeight: num(item.conditions.container.height, 'dimension'),
          })
        }}
      </dd>
      <dd>
        {{
          t('comparison.conditions.records', {
            count: num(item.conditions.records),
            cache: item.conditions.cache,
            height: num(item.conditions.rowHeight),
          })
        }}
      </dd>
      <dd>
        {{ t('comparison.conditions.locale', { locale: item.conditions.locale.toUpperCase() }) }}
      </dd>
      <dd v-if="benchmark">{{ t('comparison.conditions.schedule') }}</dd>
      <dd class="break-all text-muted-foreground">
        {{
          t('comparison.conditions.version', {
            agent: item.conditions.userAgent,
            version: item.conditions.appVersion ?? t('common.states.unavailable'),
          })
        }}
      </dd>
    </dl>
    <p class="mt-5 text-xs leading-6 text-muted-foreground">
      {{ t('comparison.conditions.limitations') }}
    </p>
  </section>
</template>
