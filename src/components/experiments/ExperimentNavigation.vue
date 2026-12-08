<script setup lang="ts">
import { useLabI18n } from '@/i18n'
import { ArrowUpRight, Check, Layers3, ListFilter, Rows3 } from 'lucide-vue-next'
import { RouterLink } from 'vue-router'

const { t } = useLabI18n()

const experiments = [
  {
    path: '/baseline',
    number: '01',
    get label() {
      return t('experiments.names.baseline')
    },
    get description() {
      return t('experiments.descriptions.baseline')
    },
    icon: Rows3,
  },
  {
    path: '/pagination',
    number: '02',
    get label() {
      return t('experiments.names.pagination')
    },
    get description() {
      return t('experiments.descriptions.pagination')
    },
    icon: ListFilter,
  },
  {
    path: '/virtualization',
    number: '03',
    get label() {
      return t('experiments.names.virtualization')
    },
    get description() {
      return t('experiments.descriptions.virtualization')
    },
    icon: Layers3,
  },
]
</script>

<template>
  <nav :aria-label="t('common.navigation.experiments')" class="grid gap-3 md:grid-cols-3">
    <RouterLink
      v-for="experiment in experiments"
      :key="experiment.path"
      v-slot="{ isExactActive }"
      :to="experiment.path"
      class="group relative min-w-0 rounded-xl border bg-surface p-5 transition-colors hover:border-primary/50 focus-ring"
      exact-active-class="border-primary bg-accent/40 ring-1 ring-primary"
    >
      <div class="flex items-center justify-between gap-3">
        <span
          class="flex size-9 items-center justify-center rounded-lg"
          :class="
            isExactActive ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
          "
        >
          <component :is="experiment.icon" class="size-4.5" aria-hidden="true" />
        </span>
        <span v-if="isExactActive" class="flex items-center gap-1 text-xs font-medium text-primary"
          ><Check class="size-3.5" aria-hidden="true" /> {{ t('experiments.selected') }}</span
        >
        <ArrowUpRight v-else class="size-4 text-muted-foreground" aria-hidden="true" />
      </div>
      <div class="mt-4 flex items-baseline gap-2">
        <span class="font-mono text-xs text-muted-foreground">{{ experiment.number }}.</span>
        <span class="text-base font-semibold tracking-tight">{{ experiment.label }}</span>
      </div>
      <p class="mt-1 text-sm text-muted-foreground">{{ experiment.description }}</p>
    </RouterLink>
  </nav>
</template>
