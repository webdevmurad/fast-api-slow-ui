<script setup lang="ts">
import { useLabI18n } from '@/i18n'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import OrdersTable from './OrdersTable.vue'

const { t } = useLabI18n()

withDefaults(defineProps<{ status?: string }>(), { status: undefined })
</script>

<template>
  <Card class="min-w-0 gap-0 rounded-xl border py-0 ring-0">
    <div class="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-4 sm:px-6">
      <h3 class="text-sm font-semibold">{{ t('experiments.table.title') }}</h3>
      <Badge variant="secondary" class="text-[10px] font-medium text-muted-foreground">{{
        status ?? t('experiments.awaiting')
      }}</Badge>
    </div>
    <slot><OrdersTable :orders="[]" /></slot>
  </Card>
</template>
