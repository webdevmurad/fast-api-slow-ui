<script setup lang="ts">
import { useLabI18n } from '@/i18n'
import { LoaderCircle, Play, RotateCcw } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'

const { t } = useLabI18n()

withDefaults(defineProps<{ disabled?: boolean; loading?: boolean }>(), {
  disabled: true,
  loading: false,
})
defineEmits<{ run: []; reset: [] }>()
</script>

<template>
  <div class="flex flex-wrap gap-2" role="group" :aria-label="t('experiments.controls')">
    <Button
      type="button"
      :disabled="disabled || loading"
      :aria-busy="loading"
      class="h-10 gap-2 px-4"
      @click="$emit('run')"
    >
      <LoaderCircle
        v-if="loading"
        class="size-4 animate-spin motion-reduce:animate-none"
        aria-hidden="true"
      />
      <Play v-else class="size-4" aria-hidden="true" />
      {{ loading ? t('experiments.running') : t('experiments.run') }}
    </Button>
    <Button
      type="button"
      variant="outline"
      :disabled="disabled"
      class="h-10 gap-2 bg-surface px-4"
      @click="$emit('reset')"
    >
      <RotateCcw class="size-4" aria-hidden="true" /> {{ t('experiments.reset') }}
    </Button>
  </div>
</template>
