<script setup lang="ts">
import { useLabI18n } from '@/i18n'
import { Code2 } from 'lucide-vue-next'

const { t } = useLabI18n()
</script>

<template>
  <footer class="border-t bg-surface">
    <div
      class="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-5 text-xs text-muted-foreground sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-8"
    >
      <p>
        <span class="font-semibold text-foreground">Fast API, Slow UI</span>
        <span class="mx-2" aria-hidden="true">/</span> {{ t('common.subtitle') }}
      </p>
      <p>{{ t('common.builtWith') }}</p>
      <p class="flex items-center gap-1.5">
        <Code2 class="size-3.5" aria-hidden="true" /> {{ t('common.learningProject') }}
      </p>
    </div>
  </footer>
</template>
